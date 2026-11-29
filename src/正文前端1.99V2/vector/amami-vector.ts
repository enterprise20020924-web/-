import { shallowRef, type ShallowRef } from 'vue';
import { decodeGzipJson } from '../compressed-json';
import { AMAMI_VECTOR_DATA_GZIP } from './generated/amami-vector-data';

export interface AmamiVectorData {
  maskDataUrl?: string;
  transform?: string;
  layers?: Array<{ opacity: number; d: string }>;
}

type AmamiVectorHost = typeof globalThis & {
  __AMAMI_VECTOR_DATA_PROMISE__?: Promise<AmamiVectorData>;
  __AMAMI_VECTOR_DATA_GZIP__?: string;
};

type AmamiVectorFrame = Element & {
  __amamiLoadVector?: () => Promise<AmamiVectorData>;
};

function resolveInlineMaskPayload(): string {
  const payload = AMAMI_VECTOR_DATA_GZIP || (globalThis as AmamiVectorHost).__AMAMI_VECTOR_DATA_GZIP__ || '';
  return payload.startsWith('data:image/') ? payload : '';
}

const initialMaskUrl = resolveInlineMaskPayload();
export const amamiVectorRef: ShallowRef<AmamiVectorData | null> = shallowRef(
  initialMaskUrl ? { maskDataUrl: initialMaskUrl } : null,
);

let vectorPromise: Promise<AmamiVectorData> | null = initialMaskUrl
  ? Promise.resolve(amamiVectorRef.value!)
  : null;

function readExternalVectorPromise(): Promise<AmamiVectorData> | undefined {
  const host = globalThis as AmamiVectorHost;
  if (host.__AMAMI_VECTOR_DATA_PROMISE__) return host.__AMAMI_VECTOR_DATA_PROMISE__;
  try {
    const frame = typeof window !== 'undefined' ? (window.frameElement as AmamiVectorFrame | null) : null;
    if (typeof frame?.__amamiLoadVector === 'function') {
      return frame.__amamiLoadVector();
    }
  } catch {
    // Cross-origin frame access falls back to local payload.
  }
  return undefined;
}

/** Resolve emblem mask once; luminance WebP resolves synchronously without decompression overhead. */
export function loadAmamiVector(): Promise<AmamiVectorData> {
  if (vectorPromise === null) {
    const external = readExternalVectorPromise();
    const rawPromise =
      external ??
      (() => {
        const payload = AMAMI_VECTOR_DATA_GZIP || (globalThis as AmamiVectorHost).__AMAMI_VECTOR_DATA_GZIP__ || '';
        if (payload.startsWith('data:image/')) {
          return Promise.resolve<AmamiVectorData>({ maskDataUrl: payload });
        }
        return decodeGzipJson<AmamiVectorData>(payload);
      })();

    vectorPromise = rawPromise.then(
      data => {
        amamiVectorRef.value = data;
        return data;
      },
      error => {
        vectorPromise = null;
        throw error;
      },
    );
  }
  return vectorPromise;
}

export function getAmamiVectorGzip(): string {
  return AMAMI_VECTOR_DATA_GZIP || (globalThis as AmamiVectorHost).__AMAMI_VECTOR_DATA_GZIP__ || '';
}

const SVG_NS = 'http://www.w3.org/2000/svg';
interface SharedMaskEntry {
  id: string;
  host: SVGSVGElement;
  count: number;
}
const sharedMasks = new WeakMap<Node, SharedMaskEntry>();
let sharedMaskSequence = 0;

function createSharedMaskSvg(doc: Document, maskId: string, data: AmamiVectorData): SVGSVGElement {
  const svg = doc.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;overflow:hidden;pointer-events:none';

  const defs = doc.createElementNS(SVG_NS, 'defs');
  const mask = doc.createElementNS(SVG_NS, 'mask');
  mask.setAttribute('id', maskId);
  mask.setAttribute('x', '245');
  mask.setAttribute('y', '237');
  mask.setAttribute('width', '3620');
  mask.setAttribute('height', '2188');
  mask.setAttribute('maskUnits', 'userSpaceOnUse');
  if (data.maskDataUrl) {
    mask.style.setProperty('mask-type', 'luminance');
    const image = doc.createElementNS(SVG_NS, 'image');
    image.setAttribute('href', data.maskDataUrl);
    image.setAttribute('x', '245');
    image.setAttribute('y', '237');
    image.setAttribute('width', '3620');
    image.setAttribute('height', '2188');
    image.setAttribute('preserveAspectRatio', 'none');
    mask.appendChild(image);
  } else if (data.layers) {
    mask.style.setProperty('mask-type', 'alpha');
    const group = doc.createElementNS(SVG_NS, 'g');
    if (data.transform) group.setAttribute('transform', data.transform);
    group.setAttribute('fill', '#fff');
    group.style.isolation = 'isolate';

    for (const layer of data.layers) {
      const path = doc.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', layer.d);
      path.setAttribute('opacity', String(layer.opacity));
      path.style.mixBlendMode = 'plus-lighter';
      group.appendChild(path);
    }

    mask.appendChild(group);
  }
  defs.appendChild(mask);
  svg.appendChild(defs);
  return svg;
}

/** Share one pure-vector alpha mask per Document/ShadowRoot to avoid duplicating 1MB of SVG paths per badge. */
export function acquireSharedAmamiMask(element: Element, data: AmamiVectorData): { root: Node; id: string } | null {
  const root = element.getRootNode();
  const isDoc = root.nodeType === 9; // DOCUMENT_NODE
  const isShadow = typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot;
  if (!isDoc && !isShadow) return null;

  const existing = sharedMasks.get(root);
  if (existing && existing.host.isConnected) {
    existing.count += 1;
    return { root, id: existing.id };
  }

  const doc = element.ownerDocument;
  const container = isShadow ? (root as ShadowRoot) : ((root as Document).body ?? (root as Document).documentElement);
  if (!container) return null;

  sharedMaskSequence += 1;
  const id = `amami-vector-shared-${sharedMaskSequence}`;
  const host = createSharedMaskSvg(doc, id, data);
  container.appendChild(host);
  sharedMasks.set(root, { id, host, count: 1 });
  return { root, id };
}

export function releaseSharedAmamiMask(root: Node): void {
  const entry = sharedMasks.get(root);
  if (!entry) return;
  entry.count -= 1;
  if (entry.count <= 0) {
    entry.host.remove();
    sharedMasks.delete(root);
  }
}
