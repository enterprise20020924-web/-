import { canonicalImageSource } from './persistent-image-cache';
import type {
  ImageAssetGroup,
  ImagePreloadController,
  ImagePreloadProgress,
  ImagePreloadStatus,
  PreloadImageAsset,
} from './image-preload-types';

const GROUP_LABELS: Record<ImageAssetGroup, string> = {
  portraits: '角色立绘',
  avatars: '人物头像',
  scenes: '校园场景',
  cg: '战斗 CG',
};
export type ImageAssetLoader = (url: string, signal: AbortSignal) => Promise<void>;

/** Warm normal <img> requests, so all existing frames reuse the HTTP image cache. */
export function createBrowserImageLoader(host: Window & typeof globalThis, timeoutMs = 45_000): ImageAssetLoader {
  return (url, signal) =>
    new Promise<void>((resolve, reject) => {
      const image = new host.Image();
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        host.clearTimeout(timer);
        signal.removeEventListener('abort', abort);
        image.onload = null;
        image.onerror = null;
        if (error) {
          image.removeAttribute('src');
          reject(error);
          return;
        }
        resolve();
      };
      const abort = () => finish(new Error('预载已停止'));
      const timer = host.setTimeout(() => finish(new Error('加载超时')), timeoutMs);
      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      image.decoding = 'async';
      image.loading = 'eager';
      image.onload = async () => {
        if (!image.naturalWidth) return finish(new Error('图片无法读取'));
        try {
          await image.decode();
          finish();
        } catch {
          finish(new Error('图片解码失败'));
        }
      };
      image.onerror = () => finish(new Error('图片地址暂时无法加载'));
      image.src = url;
    });
}

type ProgressGroup = ImagePreloadProgress['groups'][number];
type WorkItem = { rows: PreloadImageAsset[] };
type AssetList = PreloadImageAsset[] | (() => Promise<PreloadImageAsset[]>);

export function createImagePreloader(
  assets: AssetList,
  load: ImageAssetLoader,
  concurrency = 2,
  restore?: () => Promise<Set<string>>,
  foregroundPending?: () => Promise<void> | undefined,
  host: typeof globalThis = globalThis,
): ImagePreloadController {
  const limit = Math.min(2, Math.max(1, concurrency));
  const listeners = new Set<(progress: ImagePreloadProgress) => void>();
  const groups = new Map<ImageAssetGroup, ProgressGroup>(
    (Object.keys(GROUP_LABELS) as ImageAssetGroup[]).map(id => [id, { id, label: GROUP_LABELS[id], total: 0, loaded: 0 }]),
  );
  const failures = new Map<WorkItem, string>();
  const abort = new AbortController();
  let queue: WorkItem[] = [];
  let cursor = 0;
  let total = 0, loaded = 0, failed = 0, active = 0, workers = 0;
  let indexed = false, restored = !restore, restoring = false;
  let framePending = false, scheduled = false;
  let status: ImagePreloadStatus = 'idle';
  let run: { promise: Promise<void>; finish(): void } | undefined;

  function index(rows: PreloadImageAsset[]) {
    const unique = new Map<string, WorkItem>();
    const seen = new Set<string>();
    for (const row of rows) {
      const url = new URL(row.url);
      const href = url.href;
      if (seen.has(href)) continue;
      seen.add(href);
      const key = canonicalImageSource(url);
      const asset = row.url === href ? row : { ...row, url: href };
      const item = unique.get(key);
      if (item) item.rows.push(asset);
      else unique.set(key, { rows: [asset] });
      groups.get(row.group)!.total++;
    }
    queue = [...unique.values()];
    total = seen.size;
    indexed = true;
  }
  if (Array.isArray(assets)) index(assets);

  const snapshot = (): ImagePreloadProgress => ({
    status, total, loaded, failed, active,
    groups: Array.from(groups.values(), group => ({ ...group })),
    failures: Array.from(failures, ([item, reason]) => item.rows.map(row => ({ ...row, reason }))).flat(),
  });
  function publish() {
    if (framePending || !listeners.size) return;
    framePending = true;
    const frame = () => {
      framePending = false;
      if (!listeners.size) return;
      const progress = snapshot();
      listeners.forEach(listener => listener(progress));
    };
    if (host.requestAnimationFrame) host.requestAnimationFrame(frame);
    else host.setTimeout(frame, 16);
  }
  function complete(item: WorkItem) {
    loaded += item.rows.length;
    for (const row of item.rows) groups.get(row.group)!.loaded++;
  }
  function fail(item: WorkItem, error: unknown) {
    failed += item.rows.length;
    failures.set(item, error instanceof Error ? error.message : String(error));
  }
  function finish() {
    run?.finish();
    run = undefined;
    publish();
  }

  async function execute(item: WorkItem) {
    workers++;
    active += item.rows.length;
    publish();
    try {
      await load(item.rows[0].url, abort.signal);
      complete(item);
    } catch (error) {
      fail(item, error);
    } finally {
      workers--;
      active -= item.rows.length;
      publish();
      schedule();
    }
  }

  function dispatch() {
    scheduled = false;
    while (status === 'running' && workers < limit && cursor < queue.length && !foregroundPending?.()) {
      void execute(queue[cursor++]);
    }
    schedule();
  }

  function schedule() {
    if (!run || restoring) return;
    if (status === 'paused' || cursor === queue.length) {
      if (!workers) {
        if (status !== 'paused') status = failed ? 'partial' : 'complete';
        finish();
      }
      return;
    }
    if (scheduled || workers >= limit) return;
    scheduled = true;
    const busy = foregroundPending?.();
    if (busy) {
      void busy.then(() => { scheduled = false; schedule(); });
    } else if (host.requestIdleCallback) {
      host.requestIdleCallback(dispatch, { timeout: 250 });
    } else {
      // WebKit gets a new task between batches. Node has no rendering loop.
      if (host.document) host.setTimeout(dispatch, 0);
      else queueMicrotask(dispatch);
    }
  }

  async function restoreQueue() {
    restoring = true;
    try {
      if (!indexed && typeof assets === 'function') index(await assets());
      if (!restored) {
        const cached = await restore!();
        if (cached.size) {
          queue = queue.filter(item => {
            if (!item.rows.some(row => cached.has(row.url))) return true;
            complete(item);
            return false;
          });
        }
        restored = true;
      }
    } catch (error) {
      while (cursor < queue.length) fail(queue[cursor++], error);
      if (!abort.signal.aborted) status = 'partial';
      finish();
      return;
    } finally {
      restoring = false;
    }
    if (status === 'restoring') status = 'running';
    publish();
    schedule();
  }

  return {
    snapshot,
    subscribe(listener) {
      if (abort.signal.aborted) return () => {};
      listeners.add(listener);
      listener(snapshot());
      return () => listeners.delete(listener);
    },
    start() {
      if (abort.signal.aborted || status === 'complete') return Promise.resolve();
      if (run && status !== 'paused') return run.promise;
      if (failures.size) {
        queue = queue.slice(cursor).concat([...failures.keys()]);
        cursor = 0;
        failures.clear();
        failed = 0;
      }
      const needsRestore = !indexed || !restored;
      status = needsRestore ? 'restoring' : 'running';
      if (!run) {
        let finishRun!: () => void;
        const promise = new Promise<void>(resolve => { finishRun = resolve; });
        run = { promise, finish: finishRun };
      }
      const { promise } = run;
      publish();
      if (needsRestore && !restoring) void restoreQueue();
      else schedule();
      return promise;
    },
    pause() {
      if (!run) return;
      status = 'paused';
      publish();
      schedule();
    },
    dispose() {
      listeners.clear();
      status = 'paused';
      abort.abort();
      finish();
    },
  };
}
