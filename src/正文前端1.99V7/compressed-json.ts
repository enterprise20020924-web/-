import workerUrl from './json-data-worker.ts?asset-url';

declare global {
  var __webpack_public_path__: string;
}

function decodeBase64(payload: string): Uint8Array {
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

export async function decodeGzipJson<T>(payload: string): Promise<T> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('当前浏览器不支持正文数据解压，请使用新版 Chrome 或 Edge。');
  }

  const compressed = decodeBase64(payload);
  const stream = new Blob([compressed as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return JSON.parse(await new Response(stream).text()) as T;
}

const JSDELIVR_MIRROR_HOSTS = ['testingcf.jsdelivr.net', 'fastly.jsdelivr.net', 'cdn.jsdelivr.net'] as const;
const JSDELIVR_HOST_PATTERN = /^(?:cdn|testingcf|fastly|gcore)\.jsdelivr\.net$/i;

function buildFetchCandidateUrls(url: string): string[] {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !JSDELIVR_HOST_PATTERN.test(parsed.hostname)) {
      return [url];
    }
    const candidates = [url];
    for (const host of JSDELIVR_MIRROR_HOSTS) {
      if (host.toLowerCase() === parsed.hostname.toLowerCase()) continue;
      const fallback = new URL(url);
      fallback.hostname = host;
      candidates.push(fallback.href);
    }
    return candidates;
  } catch {
    return [url];
  }
}

let worker: Worker | undefined;
let sequence = 0;
const pending = new Map<number, { resolve(value: unknown): void; reject(error: Error): void }>();
const requests = new Map<string, Promise<unknown>>();

function stopWorker(error: Error) {
  worker?.terminate();
  worker = undefined;
  for (const job of pending.values()) job.reject(error);
  pending.clear();
}

function getDataWorker() {
  if (worker) return worker;
  const source = new URL(workerUrl, document.baseURI);
  const crossOrigin = source.origin !== self.origin;
  const url = crossOrigin
    ? URL.createObjectURL(new Blob([`import ${JSON.stringify(source.href)}`], { type: 'text/javascript' }))
    : source.href;
  try {
    worker = new Worker(url, { type: 'module', name: 'narrative-json' });
  } finally {
    if (crossOrigin) URL.revokeObjectURL(url);
  }
  worker.onmessage = ({ data }) => {
    const job = pending.get(data.id)!;
    pending.delete(data.id);
    if (data.error) job.reject(new Error(data.error));
    else job.resolve(data.value);
  };
  worker.onerror = event => stopWorker(new Error(event.message || '正文数据读取线程启动失败'));
  return worker;
}

export function fetchGzipJson<T>(url: string): Promise<T> {
  const href = new URL(url, document.baseURI).href;
  let request = requests.get(href);
  if (!request) {
    request = new Promise((resolve, reject) => {
      const target = getDataWorker();
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      target.postMessage({ id, urls: buildFetchCandidateUrls(href) });
    }).finally(() => requests.delete(href));
    requests.set(href, request);
  }
  return request as Promise<T>;
}

window.addEventListener('pagehide', () => stopWorker(new Error('正文页面已关闭')));
