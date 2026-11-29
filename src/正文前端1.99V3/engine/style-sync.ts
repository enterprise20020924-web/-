import { defineAsyncComponent, defineComponent, h, type AsyncComponentLoader, type Component } from 'vue';
import type { DeviceMode } from '../device-mode';

interface IframeStyleTarget {
  head: HTMLHeadElement;
  container: HTMLDivElement;
  layoutMode: DeviceMode;
  synced: WeakSet<HTMLStyleElement>;
}

const targets = new Set<IframeStyleTarget>();
let headObserver: MutationObserver | null = null;

function shouldIncludeStyleForLayout(style: HTMLStyleElement, layoutMode: DeviceMode): boolean {
  const text = style.textContent ?? '';
  if (layoutMode === 'desktop' && (text.startsWith('.bpm-mobile-stack') || text.startsWith('.bpm-app-root'))) {
    return false;
  }
  return true;
}

function syncTarget(target: IframeStyleTarget) {
  if (!target.container.isConnected) return;
  const styles = document.head.querySelectorAll<HTMLStyleElement>('style');
  for (const style of styles) {
    if (target.synced.has(style)) continue;
    target.synced.add(style);
    if (!shouldIncludeStyleForLayout(style, target.layoutMode)) continue;
    target.container.appendChild(style.cloneNode(true));
  }
}

export function syncStylesToAllTargets() {
  for (const target of targets) {
    syncTarget(target);
  }
}

function ensureHeadObserver() {
  if (headObserver !== null || typeof MutationObserver === 'undefined' || !document.head) return;
  headObserver = new MutationObserver(mutations => {
    let hasStyleChange = false;
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === 'STYLE') {
          hasStyleChange = true;
          break;
        }
      }
      if (hasStyleChange) break;
    }
    if (hasStyleChange) syncStylesToAllTargets();
  });
  headObserver.observe(document.head, { childList: true });
}

export function registerIframeStyleTarget(targetHead: HTMLHeadElement, layoutMode: DeviceMode): () => void {
  ensureHeadObserver();
  const container = targetHead.ownerDocument.createElement('div');
  container.setAttribute('script_id', getScriptId());
  targetHead.appendChild(container);
  const target: IframeStyleTarget = {
    head: targetHead,
    container,
    layoutMode,
    synced: new WeakSet(),
  };
  targets.add(target);
  syncTarget(target);
  return () => {
    targets.delete(target);
    container.remove();
  };
}

export function disposeStyleSync() {
  headObserver?.disconnect();
  headObserver = null;
  targets.forEach(target => target.container.remove());
  targets.clear();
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
