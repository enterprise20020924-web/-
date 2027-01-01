import type { PreloadImageAsset } from './image-preload-types';
import type { PersistentImageStore } from './persistent-image-store';

const utf8Encoder = new TextEncoder();
const LARGE_IMAGE_BYTES = 256 * 1024;
const MAX_LIVE_LARGE_URLS = 48;
const MAX_LIVE_LARGE_BYTES = 72 * 1024 * 1024;
const MAX_LIVE_SMALL_URLS = 160;
const PERSIST_IDLE_TIMEOUT_MS = 600;
const CDN_FILE = /^https?:\/\/(?:[\w-]+\.)*jsdelivr\.net\/gh\/([^/]+)\/([^/@]+)@([^/]+)\/([^#]+)/i;
const RAW_FILE = /^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i;
const FORK_RAW = /^https:\/\/raw\.githubusercontent\.com\/enterprise20020924-web\/-\/[^/]+\/llm1\//;
const CAMPUS_IMAGES = new URL('https://img.vinsimage.org/性斗学园/').href;
const RAW_PREFERENCES = 'amami-image-cache.raw-first';
const RAW_PREFERENCES_FLUSH_MS = 2_000;

export function canonicalImageSource(source: string | URL) {
  const href = typeof source === 'string' ? new URL(source).href : source.href;
  const cdn = CDN_FILE.exec(href);
  return cdn ? `https://raw.githubusercontent.com/${cdn[1]}/${cdn[2]}/${cdn[3]}/${cdn[4]}` : href;
}

/** The compact manifest stores the primary URL; its mirror is losslessly derived from the same ref and path. */
function mirrors(href: string, canonical: string): string[] {
  if (href !== canonical) return [href, canonical];
  const raw = RAW_FILE.exec(href);
  return raw ? [href, `https://testingcf.jsdelivr.net/gh/${raw[1]}/${raw[2]}@${raw[3]}/${raw[4]}`] : [href];
}

export function repositoryImageCandidates(source: string): string[] {
  const url = new URL(source);
  return mirrors(url.href, canonicalImageSource(url));
}

function hashImageKey(canonical: string) {
  // Stable 64-bit filename hash, also available on ordinary HTTP installations of ST.
  let hash = 0xcbf29ce484222325n;
  for (const byte of utf8Encoder.encode(canonical)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  const extension = new URL(canonical).pathname.match(/\.(png|jpe?g|webp|gif|svg|avif)$/i)?.[1].toLowerCase() ?? 'png';
  return `image-${hash.toString(16).padStart(16, '0')}.${extension}`;
}

export function persistentImageKey(source: string) {
  return hashImageKey(canonicalImageSource(source));
}

export class ImageHttpError extends Error {
  constructor(readonly status: number) {
    super(`图片下载失败：HTTP ${status}`);
  }
}

type DecodeImage = (url: string) => Promise<void>;
type ImagePriority = 'high' | 'low';
export type ImageAssetWithCandidates = PreloadImageAsset & { candidates?: readonly string[] };

export interface ImageAssetResolver {
  handles(source: string): boolean;
  resolve(source: string, decode?: DecodeImage, priority?: ImagePriority): Promise<string>;
  peek(source: string): string | undefined;
  retain(source: string): () => void;
}

export interface PersistentImageCache extends ImageAssetResolver {
  ready: Promise<void>;
  register(assets: readonly ImageAssetWithCandidates[]): void;
  cachedSources(): Promise<Set<string>>;
  preload(source: string, signal: AbortSignal): Promise<void>;
  foregroundPending(): Promise<void> | undefined;
  dispose(): void;
}

interface CacheDependencies {
  store: Promise<PersistentImageStore>;
  fetchImage(source: string, signal: AbortSignal, priority: RequestPriority): Promise<Blob>;
  validateImage(blob: Blob, signal: AbortSignal, url: string): Promise<void>;
  createObjectUrl(blob: Blob): string;
  revokeObjectUrl(url: string): void;
  rawPreferences?: Pick<Storage, 'getItem' | 'setItem'>;
  release?: string;
  preferRaw?: readonly string[];
}

interface ImageBytes { blob: Blob; url: string }
interface ImageDemand { display: boolean; priority: ImagePriority; decode?: DecodeImage; decodedBy?: DecodeImage }
interface ImageJob { demand: ImageDemand; ready: Promise<ImageBytes>; saved: Promise<void> }
interface ImageEntry {
  canonical: string;
  candidates: string[];
  key?: string;
  refs: number;
  image?: ImageBytes;
  job?: ImageJob;
}

export function createPersistentImageCache(assets: readonly ImageAssetWithCandidates[], deps: CacheDependencies): PersistentImageCache {
  const entries = new Map<string, ImageEntry>();
  const aliases = new Map<string, ImageEntry>();
  const saved = new Set<string>();
  const damaged = new Map<string, unknown>();
  let inventoried = false;
  const idleLargeUrls = new Set<ImageEntry>();
  const idleSmallUrls = new Set<ImageEntry>();
  let liveLargeUrls = 0;
  let liveLargeBytes = 0;
  let liveSmallUrls = 0;
  const abort = new AbortController();
  const { signal } = abort;
  const rawFirst = new Set(deps.preferRaw);
  const learned: Record<string, string> = JSON.parse(deps.rawPreferences?.getItem(RAW_PREFERENCES) ?? '{}');
  let pendingPreferences: ReturnType<typeof setTimeout> | undefined;
  if (deps.rawPreferences) globalThis.window?.addEventListener('pagehide', flushPreferences, { signal });
  let foreground = 0;
  let foregroundChange: Promise<void> | undefined;
  let wake: (() => void) | undefined;

  function flushPreferences() {
    if (pendingPreferences === undefined) return;
    clearTimeout(pendingPreferences);
    pendingPreferences = undefined;
    try {
      deps.rawPreferences?.setItem(RAW_PREFERENCES, JSON.stringify(learned));
    } catch (error) {
      console.warn('[图片缓存] 保存镜像偏好失败', error);
    }
  }

  function changeForeground(delta: number) {
    foreground += delta;
    wake?.();
    foregroundChange = foreground && !signal.aborted ? new Promise(resolve => { wake = resolve; }) : undefined;
  }

  function registerSource(url: URL, candidates?: readonly string[]) {
    const source = url.href;
    const canonical = canonicalImageSource(url);
    let entry = entries.get(canonical);
    if (!entry) {
      entry = { canonical, candidates: [], refs: 0 };
      entries.set(canonical, entry);
    }
    for (const href of candidates ?? mirrors(source, canonical)) {
      if (!entry.candidates.includes(href)) entry.candidates.push(href);
      aliases.set(href, entry);
    }
    aliases.set(source, entry);
    return entry;
  }

  function register(rows: readonly ImageAssetWithCandidates[]) {
    for (const row of rows) registerSource(new URL(row.url), row.candidates);
  }
  register(assets);

  function lookup(source: string) {
    const known = aliases.get(source);
    if (known) return known;
    if (!/^https?:\/\//i.test(source)) return undefined;
    let url: URL;
    try {
      url = new URL(source);
    } catch {
      return undefined;
    }
    const href = url.href;
    const existing = aliases.get(href);
    if (existing) return existing;
    const canonical = canonicalImageSource(url);
    if (!entries.has(canonical) && !(FORK_RAW.test(canonical) || canonical.startsWith(CAMPUS_IMAGES))) return undefined;
    if (!/\.(png|jpe?g|webp|gif|svg|avif)(?:[?#]|$)/i.test(href)) return undefined;
    return registerSource(url);
  }

  const keyOf = (entry: ImageEntry) => (entry.key ??= hashImageKey(entry.canonical));

  const isLargeBlob = (blob: Blob) => blob.size >= LARGE_IMAGE_BYTES;

  function dropImage(entry: ImageEntry) {
    if (!entry.image) return;
    const { url, blob } = entry.image;
    deps.revokeObjectUrl(url);
    entry.image = undefined;
    if (isLargeBlob(blob)) {
      idleLargeUrls.delete(entry);
      liveLargeUrls--;
      liveLargeBytes -= blob.size;
    } else {
      idleSmallUrls.delete(entry);
      liveSmallUrls--;
    }
  }

  function touch(entry: ImageEntry, keepNewest = false) {
    idleLargeUrls.delete(entry);
    idleSmallUrls.delete(entry);
    if (!entry.image) return;
    const large = isLargeBlob(entry.image.blob);
    const pool = large ? idleLargeUrls : idleSmallUrls;
    if (!entry.refs && !entry.job) pool.add(entry);
    const overLimit = () =>
      large
        ? liveLargeUrls > MAX_LIVE_LARGE_URLS || liveLargeBytes > MAX_LIVE_LARGE_BYTES
        : liveSmallUrls > MAX_LIVE_SMALL_URLS;
    while (overLimit() && pool.size) {
      const oldest = pool.values().next().value!;
      if (keepNewest && oldest === entry && pool.size === 1) break;
      dropImage(oldest);
    }
  }

  function waitForPersistSlot() {
    return new Promise<void>(resolve => {
      if (signal.aborted) {
        resolve();
        return;
      }
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let idleId: number | undefined;
      const done = () => {
        if (settled) return;
        settled = true;
        signal.removeEventListener('abort', done);
        if (timer !== undefined) clearTimeout(timer);
        if (idleId !== undefined && typeof globalThis.cancelIdleCallback === 'function') {
          globalThis.cancelIdleCallback(idleId);
        }
        resolve();
      };
      signal.addEventListener('abort', done, { once: true });
      if (typeof globalThis.requestIdleCallback === 'function') {
        idleId = globalThis.requestIdleCallback(done, { timeout: PERSIST_IDLE_TIMEOUT_MS });
      } else {
        timer = setTimeout(done, 0);
      }
    });
  }

  async function decodeBlob(entry: ImageEntry, blob: Blob, demand: ImageDemand) {
    const url = deps.createObjectUrl(blob);
    try {
      demand.decodedBy = demand.decode;
      if (demand.decode) await demand.decode(url);
      else await deps.validateImage(blob, signal, url);
      signal.throwIfAborted();
      entry.image = { url, blob };
      if (isLargeBlob(blob)) {
        liveLargeUrls++;
        liveLargeBytes += blob.size;
      } else {
        liveSmallUrls++;
      }
      touch(entry, true);
      return entry.image;
    } catch (error) {
      deps.revokeObjectUrl(url);
      throw error;
    }
  }

  async function readOrDownload(entry: ImageEntry, source: string, demand: ImageDemand): Promise<ImageBytes> {
    if (entry.image) return entry.image;
    const store = await deps.store;
    const key = keyOf(entry);
    if (saved.has(key) || (!inventoried && !damaged.has(key))) {
      const blob = await store.read(key);
      signal.throwIfAborted();
      if (blob) {
        try {
          if (!blob.size) throw new Error('图片内容为空');
          const image = await decodeBlob(entry, blob, demand);
          saved.add(key);
          return image;
        } catch (error) {
          signal.throwIfAborted();
          damaged.set(key, error);
        }
      }
      saved.delete(key);
    }

    const raw = entry.canonical;
    const version = /^https:\/\/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[a-f\d]{40}\//i.test(raw)
      ? 'commit' : deps.release ?? 'V1.99';
    const first = rawFirst.has(raw) || learned[raw] === version ? raw : source;
    const candidates = new Set([first, source, ...entry.candidates]);
    let forbidden = false;
    const errors: unknown[] = [];
    for (const url of candidates) {
      while (demand.priority === 'low' && foregroundChange) await foregroundChange;
      signal.throwIfAborted();
      let blob: Blob;
      try {
        blob = await deps.fetchImage(url, signal, demand.priority);
      } catch (error) {
        if (error instanceof ImageHttpError && error.status === 403 && CDN_FILE.test(url)) forbidden = true;
        errors.push(error);
        continue;
      }
      try {
        if (!blob.size) throw new Error('图片内容为空');
        const image = await decodeBlob(entry, blob, demand);
        if (forbidden && url === raw && RAW_FILE.test(raw) && learned[raw] !== version) {
          learned[raw] = version;
          if (deps.rawPreferences) pendingPreferences ??= setTimeout(flushPreferences, RAW_PREFERENCES_FLUSH_MS);
        }
        return image;
      } catch (error) {
        errors.push(error);
      }
    }
    signal.throwIfAborted();
    const lastError = errors.at(-1);
    if (damaged.has(key)) {
      throw new AggregateError([damaged.get(key), ...errors], '本地图片损坏，重新下载失败：' + lastError);
    }
    throw lastError;
  }

  function getJob(entry: ImageEntry, source: string, display: boolean, priority: ImagePriority, decode?: DecodeImage) {
    if (entry.job) {
      if (display) {
        entry.job.demand.display = true;
        if (priority === 'high') entry.job.demand.priority = priority;
        entry.job.demand.decode ??= decode;
      }
      return entry.job;
    }
    const demand: ImageDemand = { display, priority, decode };
    const ready = readOrDownload(entry, source, demand);
    const persisted = ready.then(async image => {
      const key = keyOf(entry);
      if (saved.has(key)) return;
      // Let the decoded foreground image paint before IDB cloning or native byte conversion starts.
      if (demand.display) await waitForPersistSlot();
      signal.throwIfAborted();
      await (await deps.store).write(key, image.blob);
      damaged.delete(key);
      saved.add(key);
    });
    const job = { demand, ready, saved: persisted };
    entry.job = job;
    idleLargeUrls.delete(entry);
    idleSmallUrls.delete(entry);
    const done = () => {
      entry.job = undefined;
      if (!demand.display && !entry.refs) dropImage(entry);
      else touch(entry, demand.display);
    };
    void persisted.then(done, done);
    return job;
  }

  return {
    get ready() { return deps.store.then(() => undefined); },
    register,
    foregroundPending: () => foregroundChange,
    handles: source => Boolean(lookup(source)),
    retain(source) {
      const entry = lookup(source)!;
      entry.refs++;
      idleLargeUrls.delete(entry);
      idleSmallUrls.delete(entry);
      return () => { entry.refs--; touch(entry); };
    },
    peek(source) {
      const entry = lookup(source);
      if (!entry?.image) return undefined;
      if (entry.job) entry.job.demand.display = true;
      touch(entry, true);
      return entry.image.url;
    },
    async resolve(source, decode, priority = 'high') {
      const entry = lookup(source);
      if (!entry) return source;
      if (entry.image) {
        if (entry.job) entry.job.demand.display = true;
        touch(entry, true);
        return entry.image.url;
      }
      if (priority === 'high') changeForeground(1);
      try {
        const job = getJob(entry, new URL(source).href, true, priority, decode);
        const { url } = await job.ready;
        if (decode && decode !== job.demand.decodedBy) await decode(url);
        return url;
      } finally {
        if (priority === 'high') changeForeground(-1);
      }
    },
    async cachedSources() {
      if (!inventoried) {
        for (const key of await (await deps.store).keys()) saved.add(key);
        // A corrupt blob still has a disk key until a verified replacement is committed.
        for (const key of damaged.keys()) saved.delete(key);
        inventoried = true;
      }
      const cached = new Set<string>();
      if (saved.size) {
        for (const entry of entries.values()) {
          if (saved.has(keyOf(entry))) for (const href of entry.candidates) cached.add(href);
        }
      }
      return cached;
    },
    async preload(source, ownerSignal) {
      ownerSignal.throwIfAborted();
      const entry = lookup(source);
      if (!entry) throw new Error('图片未在预载清单中');
      if (!saved.has(keyOf(entry))) await getJob(entry, new URL(source).href, false, 'low').saved;
    },
    dispose() {
      flushPreferences();
      abort.abort();
      wake?.();
      foregroundChange = undefined;
      entries.forEach(dropImage);
      aliases.clear();
      entries.clear();
    },
  };
}
