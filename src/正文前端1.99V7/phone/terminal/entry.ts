// @no-production-source-map
import './shared/skylink.scss';
import './shared/skylink-phone.scss';
import './shared/skylink-contrast.scss';
import './shared/skylink-shittim.scss';
import './shared/handset-shell.scss';
import { createApp, h, ref, shallowRef } from 'vue';
import DockedStatusBarHost from './性斗学园脚本/components/DockedStatusBarHost.vue';
import StatusBarWrapper from './性斗学园脚本/components/StatusBarWrapper.vue';
import { installBackstreetMainPromptInjector } from './性斗学园脚本/phone/mainPromptInjector';
import type { ShittimSubscreenAssets } from '../subscreen-assets';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../personal-info-bridge';

export function mountPhone(target: HTMLElement, assets: ShittimSubscreenAssets) {
  const app = createApp(StatusBarWrapper, { assets });
  const globalAny = window as any;
  const host = target.ownerDocument.defaultView as Window & { __statusBarState?: any };
  const previousHostState = host.__statusBarState;
  app.mount(target);
  const state = globalAny.__statusBarState;
  if (previousHostState?.isVisible?.value) state.open();
  const stopPromptBridge = installBackstreetMainPromptInjector();
  let disposed = false;
  return {
    open: () => state.open(),
    close: () => state.close(),
    toggle: () => state.toggle(),
    dispose() {
      if (disposed) return;
      disposed = true;
      stopPromptBridge();
      app.unmount();
      if (host.__statusBarState === state) host.__statusBarState = previousHostState;
      if (globalAny.__statusBarState === state) delete globalAny.__statusBarState;
    },
  };
}

export function mountDockedPhone(
  target: HTMLElement,
  options?: {
    onClose?: () => void;
    handheld?: boolean;
    handsetBar?: HTMLElement;
    active?: boolean;
    suspended?: boolean;
    assets?: ShittimSubscreenAssets;
    personalInfo?: ShittimPersonalInfoSnapshot;
    personalInfoActions?: ShittimPersonalInfoActions;
  },
) {
  const activeRef = ref(options?.active ?? true);
  const suspendedRef = ref(options?.suspended ?? false);
  const personalInfo = shallowRef<ShittimPersonalInfoSnapshot | undefined>(options?.personalInfo);
  const app = createApp({
    render() {
      return h(DockedStatusBarHost, {
        onClose: options?.onClose,
        handheld: options?.handheld,
        handsetBar: options?.handsetBar,
        active: activeRef.value,
        suspended: suspendedRef.value,
        assets: options?.assets,
        personalInfo: personalInfo.value,
        personalInfoActions: options?.personalInfoActions,
      });
    },
  });
  app.mount(target);
  const stopPromptBridge = installBackstreetMainPromptInjector();
  let disposed = false;
  return {
    setActive(next: boolean) {
      if (!disposed) activeRef.value = next;
    },
    setSuspended(next: boolean) {
      if (!disposed) suspendedRef.value = next;
    },
    setPersonalInfo(next: ShittimPersonalInfoSnapshot | undefined) {
      if (!disposed) personalInfo.value = next;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopPromptBridge();
      app.unmount();
    },
  };
}
