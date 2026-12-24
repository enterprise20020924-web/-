import {
  defineAsyncComponent,
  defineComponent,
  getCurrentInstance,
  h,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  type AsyncComponentLoader,
  type Component,
} from 'vue';
import type { DeviceMode } from '../device-mode';

type StyleRoot = Document | ShadowRoot;
type SheetTable = Record<string, { name: string; files: string[] }>;
declare const __webpack_require__: {
  narrativeSheets: SheetTable;
  p: string;
  f: Record<string, (chunk: string, promises: Promise<unknown>[]) => void>;
};

const linkLoads = new WeakMap<HTMLLinkElement, Promise<void>>();

export function loadStylesheets(
  root: StyleRoot,
  urls: string[],
  container: HTMLElement | ShadowRoot = 'head' in root ? root.head : root,
  anchor: Node | null = null,
) {
  const doc = 'head' in root ? root : root.ownerDocument;
  const existing = Array.from(container.children).filter(
    (node): node is HTMLLinkElement => node.localName === 'link' && node.getAttribute('rel') === 'stylesheet',
  );
  const links = new Map(existing.map(link => [link.href, link]));
  // Insert before the next known sheet, even when a shared chunk arrived on an earlier route.
  let next = anchor;
  const jobs: Array<Promise<void> | undefined> = [];
  for (const href of [...urls].reverse()) {
    let link = links.get(href);
    if (!link) {
      const element = doc.createElement('link');
      element.rel = 'stylesheet';
      element.href = href;
      const loaded = new Promise<void>((resolve, reject) => {
        element.onload = () => resolve();
        element.onerror = () => {
          element.remove();
          reject(new Error('样式加载失败 ' + href));
        };
      });
      linkLoads.set(element, loaded);
      links.set(href, element);
      container.insertBefore(element, next);
      link = element;
    }
    next = link;
    jobs.push(linkLoads.get(link));
  }
  return Promise.all(jobs);
}

interface StyleTarget {
  root: StyleRoot;
  host: HTMLElement | ShadowRoot;
  layout?: DeviceMode;
  anchor: Comment;
  early?: Comment;
  workspaceLink?: HTMLLinkElement;
  closed: Promise<void>;
}

const requested = new Set<string>();
const targets = new Set<StyleTarget>();
const sheets = __webpack_require__.narrativeSheets;

function loadChunkStyles(target: StyleTarget, id: string) {
  const group = sheets[id];
  if (!group) return;
  if (target.layout === 'phone' && group.name === 'desktop-app') return;
  if (target.layout === 'desktop' && group.name === 'mobile-app') return;
  if (
    group.name.startsWith('fullscreen-') &&
    target.layout &&
    (!('defaultView' in target.root) || target.root.defaultView?.frameElement?.id !== 'baipo-fullscreen-workspace')
  )
    return;
  const urls = group.files.map(file => __webpack_require__.p + file);
  const jobs = [];
  if (target.early && group.name === 'mobile-app') {
    const href = urls.shift()!;
    const earlyHost = target.early.parentNode as HTMLElement | ShadowRoot;
    jobs.push(loadStylesheets(target.root, [href], earlyHost, target.early));
    target.workspaceLink = target.early.previousSibling as HTMLLinkElement;
  }
  jobs.push(loadStylesheets(target.root, urls, target.host, target.anchor));
  return Promise.race([Promise.all(jobs), target.closed]);
}
__webpack_require__.f.narrativeStyles = (id, promises) => {
  if (!sheets[id]) return;
  requested.add(id);
  for (const target of targets) {
    const job = loadChunkStyles(target, id);
    if (job) promises.push(job);
  }
};

export function registerStyleRoot(root: StyleRoot, host: HTMLElement | ShadowRoot, layout?: DeviceMode) {
  const doc = 'head' in root ? root : root.ownerDocument;
  const anchor = doc.createComment('narrative styles');
  host.append(anchor);
  const early = layout === 'phone' ? doc.createComment('workspace styles') : undefined;
  if (early) ('head' in root ? doc.head : host).prepend(early);
  let detached!: () => void;
  const closed = new Promise<void>(resolve => {
    detached = resolve;
  });
  const target: StyleTarget = { root, host, layout, anchor, early, closed };
  targets.add(target);
  const initial = Object.keys(sheets).filter(id => ['main', 'phone'].includes(sheets[id].name));
  return {
    ready: Promise.all([...initial, ...requested].map(id => loadChunkStyles(target, id))),
    dispose() {
      targets.delete(target);
      detached();
      anchor.remove();
      target.workspaceLink?.remove();
      early?.remove();
    },
  };
}

// Slot content is teleported to the host document. Bind sheets to its actual root before mounting observers.
const StyledPanelContent = defineComponent({
  setup(_, { slots }) {
    const instance = getCurrentInstance()!;
    const ready = shallowRef(false);
    const error = shallowRef(false);
    let binding: ReturnType<typeof registerStyleRoot> | undefined;
    onMounted(async () => {
      const shadow = (instance.vnode.el as Node).getRootNode() as ShadowRoot;
      const host = shadow.host as HTMLElement;
      host.style.visibility = 'hidden';
      binding = registerStyleRoot(shadow, shadow, host.dataset.bpLayout as DeviceMode);
      try {
        await binding.ready;
        ready.value = true;
      } catch (cause) {
        console.error('[正文前端] 独立面板样式加载失败', cause);
        error.value = true;
      } finally {
        host.style.visibility = '';
      }
    });
    onBeforeUnmount(() => binding?.dispose());
    return () =>
      ready.value
        ? slots.default?.()
        : error.value
          ? h('button', { onClick: reloadTavernHost }, '样式加载失败，刷新酒馆')
          : null;
  },
});

export function withPanelStyles(panel: Component) {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      return () => h(panel, attrs, { default: () => h(StyledPanelContent, null, slots) });
    },
  });
}

interface FrameTarget {
  container: HTMLElement;
  layout: DeviceMode;
  styles: WeakSet<HTMLStyleElement>;
  dispose(): void;
}
const frames = new Set<FrameTarget>();
let headObserver: MutationObserver | undefined;

function copyHostStyles(target: Pick<FrameTarget, 'container' | 'styles' | 'layout'>) {
  for (const style of document.head.querySelectorAll('style')) {
    if (target.styles.has(style)) continue;
    target.styles.add(style);
    if (target.layout === 'desktop' && /^\.bpm-(?:mobile-stack|app-root)/.test(style.textContent ?? '')) continue;
    target.container.appendChild(style.cloneNode(true));
  }
}

export function syncStylesToAllTargets() {
  for (const frame of frames) copyHostStyles(frame);
}

const frameRegistrations = new WeakMap<HTMLHeadElement, { count: number; ready: Promise<void>; release(): void }>();
export function registerIframeStyleTarget(head: HTMLHeadElement, layout: DeviceMode) {
  const current = frameRegistrations.get(head);
  if (current) {
    current.count++;
    return current;
  }
  const doc = head.ownerDocument;
  const container = doc.createElement('div');
  container.setAttribute('script_id', getScriptId());
  head.append(container);
  const styles = new WeakSet<HTMLStyleElement>();
  copyHostStyles({ container, layout, styles });
  const binding = registerStyleRoot(doc, container, layout);
  const target: FrameTarget = { container, layout, styles, dispose: binding.dispose };
  frames.add(target);
  headObserver ??= new MutationObserver(syncStylesToAllTargets);
  headObserver.observe(document.head, { childList: true });

  const body = doc.body;
  const previous = body.style.visibility;
  body.style.visibility = 'hidden';
  const ready = binding.ready.then(
    () => {
      body.style.visibility = previous;
    },
    error => {
      console.error('[正文前端] 样式加载失败', error);
      const retry = doc.createElement('button');
      retry.textContent = '样式加载失败，刷新酒馆';
      retry.style.visibility = 'visible';
      retry.onclick = reloadTavernHost;
      body.append(retry);
    },
  );
  const registration = {
    count: 1,
    ready,
    release() {
      if (--registration.count) return;
      frameRegistrations.delete(head);
      target.dispose();
      frames.delete(target);
      container.remove();
    },
  };
  frameRegistrations.set(head, registration);
  return registration;
}

export function disposeStyleSync() {
  headObserver?.disconnect();
  headObserver = undefined;
  for (const target of frames) {
    frameRegistrations.delete(target.container.ownerDocument.head);
    target.dispose();
    target.container.remove();
  }
  frames.clear();
}

export interface SyncedAsyncComponentOptions {
  label?: string;
  fallbackClass?: string;
  onError?: (error: unknown) => void;
}

function reloadTavernHost() {
  try {
    (window.top ?? window.parent ?? window).location.reload();
  } catch {
    window.location.reload();
  }
}

export function defineSyncedAsyncComponent<T extends Component = Component>(
  loader: AsyncComponentLoader<T>,
  options?: SyncedAsyncComponentOptions,
) {
  const label = options?.label ?? '当前功能';
  const errorComponent = defineComponent({
    name: 'SyncedAsyncErrorFallback',
    setup() {
      return () =>
        h(
          'div',
          {
            class: ['bp-async-error-fallback', options?.fallbackClass].filter(Boolean),
            role: 'alert',
            style: {
              position: 'absolute',
              inset: '0',
              zIndex: '70',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              padding: '24px',
              background: 'rgba(8, 20, 48, 0.94)',
              color: '#eaf6ff',
              textAlign: 'center',
              visibility: 'visible',
            },
          },
          [
            h('strong', { style: { fontSize: '16px', fontWeight: '700' } }, `${label}暂时无法打开`),
            h(
              'p',
              { style: { margin: '0', fontSize: '13px', color: '#a8cbe8', maxWidth: '380px', lineHeight: '1.6' } },
              '如果刚刚更新过界面，请刷新酒馆页面后重新进入。',
            ),
            h(
              'button',
              {
                type: 'button',
                onClick: reloadTavernHost,
                style: {
                  padding: '8px 18px',
                  border: '1px solid #38bdf8',
                  background: '#0ea5e9',
                  color: '#06142e',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                },
              },
              '刷新酒馆页面',
            ),
          ],
        );
    },
  });

  return defineAsyncComponent({
    loader: async () => {
      try {
        const resolved = await loader();
        syncStylesToAllTargets();
        return resolved;
      } catch (error) {
        console.error(`[正文前端] 加载「${label}」失败:`, error);
        try {
          options?.onError?.(error);
        } catch (callbackError) {
          console.error(`[正文前端] 处理「${label}」加载失败回调出错:`, callbackError);
        }
        throw error;
      }
    },
    errorComponent,
  });
}
