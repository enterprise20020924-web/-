import { createApp, h } from 'vue';
import AdmissionApp from './AdmissionApp.vue';
import type { ImagePreloadController } from '../assets/image-preload-types';

const PRELOAD_MVU_FALLBACK_DELAY_MS = 1500;

function hasOpeningMvuReady(): boolean {
  try {
    const globalAny = window as any;
    const mvu = globalAny.Mvu;
    if (!mvu || typeof mvu.getMvuData !== 'function') return false;
    const data = mvu.getMvuData({ type: 'message', message_id: 'latest' });
    const lorebooks = Object.keys(data?.initialized_lorebooks ?? {});
    const stat = data?.stat_data;
    return lorebooks.includes('性斗学园') || Boolean(stat?.角色基础 || stat?.核心状态);
  } catch {
    return false;
  }
}

export function mountOpeningPage(imagePreloader: ImagePreloadController) {
  const root = document.getElementById('app')!;
  const app = createApp({ render: () => h(AdmissionApp, { imagePreloader }) });
  app.mount(root);

  let mounted = true;
  let preloadStarted = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
  const listenerStops: Array<() => void> = [];

  const cleanupPreloadWaiters = () => {
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    while (listenerStops.length > 0) {
      try {
        listenerStops.pop()?.();
      } catch {
        // Ignore teardown errors.
      }
    }
  };

  const kickPreloader = () => {
    if (!mounted || preloadStarted) return;
    preloadStarted = true;
    cleanupPreloadWaiters();
    if (imagePreloader.snapshot().status === 'idle') {
      void imagePreloader.start();
    }
  };

  // 让出开局前 0~1.5s 带宽与主线程给 MVU 初始变量与 Schema 注册，MVU 一就绪立刻启动图片预载
  if (imagePreloader.snapshot().status === 'idle') {
    if (hasOpeningMvuReady()) {
      fallbackTimer = setTimeout(kickPreloader, 120);
    } else {
      const globalAny = window as any;
      const bindMvuEvents = (mvu: any) => {
        if (!mounted || preloadStarted || typeof globalAny.eventOn !== 'function' || !mvu?.events) return;
        for (const eventName of [mvu.events.VARIABLE_INITIALIZED, mvu.events.VARIABLE_UPDATE_ENDED].filter(Boolean)) {
          const handle = globalAny.eventOn(eventName, () => {
            if (hasOpeningMvuReady()) kickPreloader();
          });
          if (handle && typeof handle.stop === 'function') {
            listenerStops.push(() => handle.stop());
          }
        }
      };

      if (globalAny.Mvu) {
        bindMvuEvents(globalAny.Mvu);
      } else if (typeof globalAny.waitGlobalInitialized === 'function') {
        void globalAny.waitGlobalInitialized('Mvu').then(() => {
          if (!mounted || preloadStarted) return;
          if (hasOpeningMvuReady()) {
            kickPreloader();
          } else {
            bindMvuEvents(globalAny.Mvu);
          }
        }).catch(() => undefined);
      }

      fallbackTimer = setTimeout(kickPreloader, PRELOAD_MVU_FALLBACK_DELAY_MS);
    }
  }

  const unmount = () => {
    if (!mounted) return;
    mounted = false;
    cleanupPreloadWaiters();
    window.removeEventListener('pagehide', unmount);
    app.unmount();
  };
  window.addEventListener('pagehide', unmount, { once: true });
  return { root, unmount };
}
