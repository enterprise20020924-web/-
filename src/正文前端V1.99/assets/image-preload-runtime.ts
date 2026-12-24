import { prepareForkImageAssets } from './image-preload-manifest-runtime';
import { createBrowserImageLoader, createImagePreloader } from './image-preloader';
import type { ImagePreloadController } from './image-preload-types';
import { createPersistentImageCache, ImageHttpError, type PersistentImageCache } from './persistent-image-cache';
import { selectPersistentImageStore, type ImageCacheHost } from './persistent-image-store';
import { bindCachedImages } from './image-cache-bindings';
import { rawFirstRelationshipAvatars } from './relationship-avatar';
import { personalTalentPortraits } from './personal-talent-portraits';

declare const __webpack_hash__: string;

let controller: ImagePreloadController | undefined;
let cache: PersistentImageCache | undefined;
let cacheHost: ImageCacheHost | undefined;
interface WindowBindingEntry {
  document: Document;
  refs: number;
  dispose: () => void;
}
const bindings = new Map<Window, WindowBindingEntry>();

function getForkImageCache(host?: Window): PersistentImageCache {
  if (cache) return cache;
  const owner = (host ?? cacheHost ?? window) as ImageCacheHost;
  cacheHost = owner;
  const store = selectPersistentImageStore(owner);
  const validate = createBrowserImageLoader(owner);
  cache = createPersistentImageCache([], {
    store,
    preferRaw: [...rawFirstRelationshipAvatars, personalTalentPortraits.torako.portraitUrl],
    rawPreferences: owner.localStorage,
    release: __webpack_hash__,
    async fetchImage(source, signal, priority) {
      const request = new AbortController();
      const onAbort = () => request.abort();
      signal.addEventListener('abort', onAbort, { once: true });
      const timer = owner.setTimeout(onAbort, 45_000);
      try {
        if (signal.aborted) request.abort();
        const response = await owner.fetch(source, { signal: request.signal, cache: 'force-cache', priority });
        if (!response.ok) throw new ImageHttpError(response.status);
        return await response.blob();
      } finally {
        owner.clearTimeout(timer);
        signal.removeEventListener('abort', onAbort);
      }
    },
    validateImage: (_image, signal, url) => validate(url, signal),
    createObjectUrl: image => owner.URL.createObjectURL(image),
    revokeObjectUrl: url => owner.URL.revokeObjectURL(url),
  });
  void store.then(value => console.info(`[图片缓存] ${value.kind}: ${value.location}`)).catch(() => undefined);
  return cache;
}

export function bindForkImageCache(target: Window, host?: Window): () => void {
  let entry = bindings.get(target);
  if (entry?.document === target.document) {
    entry.refs++;
  } else {
    entry?.dispose();
    const stopImages = bindCachedImages(target, getForkImageCache(host));
    let disposed = false;
    const next: WindowBindingEntry = {
      document: target.document,
      refs: 1,
      dispose() {
        if (disposed) return;
        disposed = true;
        target.removeEventListener('pagehide', next.dispose);
        stopImages();
        if (bindings.get(target) === next) bindings.delete(target);
      },
    };
    bindings.set(target, next);
    target.addEventListener('pagehide', next.dispose, { once: true });
    entry = next;
  }
  const current = entry;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--current.refs <= 0) current.dispose();
  };
}

export function peekForkCachedImage(source: string): string | undefined {
  return cache?.peek(source);
}

export function retainForkCachedImage(source: string, host?: Window): {
  peek(): string | undefined;
  resolve(): Promise<string>;
  release(): void;
} {
  const images = getForkImageCache(host);
  if (!images.handles(source)) {
    return {
      peek: () => source,
      resolve: () => Promise.resolve(source),
      release: () => undefined,
    };
  }
  let releaseLease: (() => void) | undefined = images.retain(source);
  return {
    peek: () => images.peek(source),
    resolve: () => images.resolve(source, undefined, 'high'),
    release() {
      releaseLease?.();
      releaseLease = undefined;
    },
  };
}
/** The startup hook warms the inventory independently of on-demand display registration. */
export function ensureForkImageManifestReady(): void {
  void prepareForkImageAssets().catch(error => console.warn('[图片预载] 清单预读失败', error));
}

/** Owned by the script, so changing admission steps or unmounting its frame does not stop a run. */
export function getForkImagePreloader(host: Window): ImagePreloadController {
  const images = getForkImageCache(host);
  controller ??= createImagePreloader(async () => {
    const assets = await prepareForkImageAssets();
    images.register(assets);
    return assets;
  }, images.preload, 2, images.cachedSources, images.foregroundPending, host as Window & typeof globalThis);
  return controller;
}

export function disposeForkImagePreloader() {
  controller?.dispose();
  controller = undefined;
  [...bindings.values()].forEach(binding => binding.dispose());
  cache?.dispose();
  cache = undefined;
  cacheHost = undefined;
}
