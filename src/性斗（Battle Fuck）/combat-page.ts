import { createApp } from 'vue';
import App from './combat/app.vue';
import './combat/index.scss';
import './shared/skylink.scss';
import './combat/styles/p3r-coliseum.scss';
import {
  getEmbeddedCombatContext,
  type CombatPageApi,
  type EmbeddedCombatContext,
} from './integration/embedded-context';

export function mountCombatPage(onReady?: EmbeddedCombatContext['ready']) {
  const application = createApp(App);
  let mounted = false;
  const unmount = () => {
    if (!mounted) return;
    mounted = false;
    application.unmount();
  };
  const mount = () => {
    const root = document.getElementById('app')!;
    const api = application.mount(root) as unknown as CombatPageApi;
    mounted = true;
    getEmbeddedCombatContext()?.mounted?.(unmount);
    void api.ready.then(() => {
      if (mounted) onReady?.(root, unmount, api);
    });
    console.info('[性斗（Battle Fuck）] 正式战斗界面已加载');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
  window.addEventListener('pagehide', unmount, { once: true });
}
