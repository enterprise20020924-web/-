import { createApp } from 'vue';
import App from './combat/app.vue';
import './combat/index.scss';
import './combat/inline-stage.scss';
import './combat/arena39/match.css';
import './combat/arena39/court.css';
import './combat/arena39/orbit.css';
import './combat/arena39/stellar.scss';
import './combat/announcer/broadcast.css';
import {
  getEmbeddedCombatContext,
  releaseCombatImageCache,
  type CombatPageApi,
  type EmbeddedCombatContext,
} from './integration/embedded-context';

export function mountCombatPage(onReady?: EmbeddedCombatContext['ready']) {
  const context = getEmbeddedCombatContext();
  const application = createApp(App);
  let mounted = false;
  const unmount = () => {
    if (!mounted) return;
    mounted = false;
    application.unmount();
    releaseCombatImageCache();
  };
  const mount = () => {
    const root = document.getElementById('app')!;
    const api = application.mount(root) as unknown as CombatPageApi;
    mounted = true;
    context?.mounted?.(unmount, api);
    void api.ready.then(() => {
      if (mounted) onReady?.(root, unmount, api);
    });
    console.info('[性斗（Battle Fuck）] 正式战斗界面已加载');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  window.addEventListener('pagehide', unmount, { once: true });
}
