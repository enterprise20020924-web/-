import { ref } from 'vue';
import { resolveDeviceMode } from '../device-mode';
import { bindForkImageCache } from '../assets/image-preload-runtime';
import { fetchGzipJson } from '../compressed-json';
import { getAmamiVectorGzip, loadAmamiVector } from '../vector/amami-vector';
import { readNarrativeChatMidnightMode, subscribeNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { PHONE_LAUNCHER_PORTRAITS, type PhoneLauncherTheme } from './terminal/shared/launcher-portraits';
import type { configureMomoEvents } from './terminal/性斗学园脚本/momotalk/data/eventCatalog';
import type { registerStyleRoot } from '../engine/style-sync';
import type { ShittimSubscreenAssets } from './subscreen-assets';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from './personal-info-bridge';

declare const __PHONE_PAGE__: { entry: string };
declare const __PHONE_INDEX__: string;

interface PhoneApi {
  open(): void;
  close(): void;
  toggle(): void;
  dispose(): void;
}
interface DockedPhoneOptions {
  onClose?: () => void;
  active?: boolean;
  suspended?: boolean;
  assets?: ShittimSubscreenAssets;
  personalInfo?: ShittimPersonalInfoSnapshot;
  personalInfoActions?: ShittimPersonalInfoActions;
}
interface DockedPhoneApi {
  setActive?(active: boolean): void;
  setSuspended?(suspended: boolean): void;
  setPersonalInfo?(next: ShittimPersonalInfoSnapshot | undefined): void;
  dispose(): void;
}
interface PhoneModule {
  configureMomoEvents: typeof configureMomoEvents;
  registerStyleRoot: typeof registerStyleRoot;
  mountPhone(target: HTMLElement, assets: ShittimSubscreenAssets): PhoneApi;
  mountDockedPhone?(target: HTMLElement, options?: DockedPhoneOptions): DockedPhoneApi;
}

const OWNER_KEY = '__bpSkylinkPhoneV198';
const POSITION_STORAGE_KEY = 'fatria-status-launcher-position-v2';
const PHONE_PREFS_STORAGE_KEY = 'fatria-status-phone-preferences-v1';
const EJS_BRIDGE_FUNCTION_NAME = '__fatriaBackstreetMainInjection';
const LAUNCHER_SIZE = 256;
const MOBILE_LAUNCHER_SIZE = 120;
const VIEWPORT_PADDING = 12;
const DRAG_THRESHOLD = 6;

let sharedBundlePromise: Promise<PhoneModule> | undefined;
let activeFloatingSuppressionSetter: ((suppressed: boolean) => void) | null = null;
let floatingSuppressedState = false;
const fullscreenSuppression = Symbol('fullscreen');
const floatingSuppressionOwners = new Set<symbol>();

const SHELL_LAUNCHER_CSS = `
.bp-phone-lite-shell{position:fixed;inset:0;pointer-events:none;z-index:99999}
.bp-phone-lite-launcher{position:fixed;width:256px;height:256px;border:0;border-radius:10px;padding:0;display:grid;place-items:center;background:transparent;box-shadow:none;cursor:grab;pointer-events:auto;touch-action:none;user-select:none;z-index:100000;transition:transform .18s ease}
.bp-phone-lite-launcher:hover{transform:translateY(-2px) scale(1.03)}
.bp-phone-lite-launcher:focus-visible{outline:2px solid #65b7ff;outline-offset:3px}
.bp-phone-lite-launcher:active,.bp-phone-lite-launcher.dragging{cursor:grabbing;transform:scale(.96)}
.bp-phone-lite-launcher.is-loading{opacity:.82;cursor:wait}
.bp-phone-lite-launcher img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;user-select:none;-webkit-user-drag:none;filter:drop-shadow(0 2px 2px rgba(8,20,42,.42))}
@media (max-width:480px){.bp-phone-lite-launcher{width:120px;height:120px}}
@media (prefers-reduced-motion:reduce){.bp-phone-lite-launcher{transition:none}}
`;

export function isPhoneGeneration() {
  return Boolean(
    (window as any).__fatriaBackstreetInternalGeneration || (window.parent as any).__fatriaBackstreetInternalGeneration,
  );
}

export function setFloatingPhoneSuppressed(suppressed: boolean, owner = fullscreenSuppression) {
  if (suppressed) floatingSuppressionOwners.add(owner);
  else floatingSuppressionOwners.delete(owner);
  floatingSuppressedState = floatingSuppressionOwners.size > 0;
  activeFloatingSuppressionSetter?.(floatingSuppressedState);
}

async function loadSharedPhoneBundle() {
  sharedBundlePromise ??= (async () => {
    await waitGlobalInitialized('Mvu');
    const vectorHost = globalThis as typeof globalThis & {
      __AMAMI_VECTOR_DATA_PROMISE__?: ReturnType<typeof loadAmamiVector>;
      __AMAMI_VECTOR_DATA_GZIP__?: string;
    };
    vectorHost.__AMAMI_VECTOR_DATA_PROMISE__ = loadAmamiVector();
    vectorHost.__AMAMI_VECTOR_DATA_GZIP__ = getAmamiVectorGzip();
    const module: PhoneModule = await import(/* webpackIgnore: true */ __webpack_public_path__ + __PHONE_PAGE__.entry);
    const indexUrl = new URL(__PHONE_INDEX__, __webpack_public_path__);
    module.configureMomoEvents({
      async index() {
        const response = await fetch(indexUrl);
        if (!response.ok) throw new Error(`MomoTalk HTTP ${response.status}`);
        return new Uint8Array(await response.arrayBuffer());
      },
      role: id => fetchGzipJson(new URL(`roles/${id}.bin`, indexUrl).href),
    });
    return module;
  })().catch(error => { sharedBundlePromise = undefined; throw error; });
  return sharedBundlePromise;
}

function appendFontAwesomeToShadow(shadow: ShadowRoot, doc: Document) {
  const source = $('#chat')[0]?.ownerDocument ?? doc;
  const urls = Array.from(source.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
    .map(link => link.href)
    .filter(href => /fontawesome|fortawesome|font-awesome|\/css\/(?:solid|regular|brands|v4-shims)(?:\.min)?\.css/i.test(href));
  if (!urls.length) urls.push('https://testingcf.jsdelivr.net/npm/@fortawesome/fontawesome-free/css/all.min.css');
  for (const target of [doc.head, shadow]) {
    const existing = new Set(Array.from(target.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'), link => link.href));
    for (const href of urls) {
      if (existing.has(href)) continue;
      existing.add(href);
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      target.append(link);
    }
  }
}

export async function mountDockedSkylinkPhone(
  hostContainer: HTMLElement,
  options?: DockedPhoneOptions,
): Promise<DockedPhoneApi | undefined> {
  const ownerDoc = hostContainer.ownerDocument;
  const ownerWin = ownerDoc.defaultView;
  if (!ownerWin) return undefined;

  const module = await loadSharedPhoneBundle();
  if (!hostContainer.isConnected || typeof module.mountDockedPhone !== 'function') {
    return undefined;
  }

  const imageSourceWin = $('#chat')[0]?.ownerDocument?.defaultView ?? ownerWin;


  const shell = ownerDoc.createElement('div');
  shell.dataset.bpSkylinkDocked = 'v199';
  shell.style.cssText =
    'width:100%;height:100%;min-width:0;min-height:0;display:flex;align-items:stretch;justify-content:stretch;color-scheme:light';
  const shadow = shell.attachShadow({ mode: 'open' });

  const styles = module.registerStyleRoot(shadow, shadow);
  const style = ownerDoc.createElement('style');
  style.textContent =
    ':host{width:100%;height:100%;display:flex;align-items:stretch;justify-content:stretch}' +
    '\n.docked-mount-root{width:100%;height:100%;min-width:0;min-height:0;display:flex;align-items:stretch;justify-content:stretch}';
  shadow.append(style);
  appendFontAwesomeToShadow(shadow, ownerDoc);

  const mountPoint = ownerDoc.createElement('div');
  mountPoint.className = 'docked-mount-root';
  shadow.append(mountPoint);
  hostContainer.replaceChildren(shell);

  try { await styles.ready; }
  catch (error) { styles.dispose(); shell.remove(); throw error; }
  if (!shell.isConnected) { styles.dispose(); return undefined; }
  const stopImageCache = bindForkImageCache(ownerWin, imageSourceWin);
  const dockedApi = module.mountDockedPhone(mountPoint, options);
  let disposed = false;
  return {
    setActive(active: boolean) {
      if (!disposed) dockedApi.setActive?.(active);
    },
    setSuspended(suspended: boolean) {
      if (!disposed) dockedApi.setSuspended?.(suspended);
    },
    setPersonalInfo(next) {
      if (!disposed) dockedApi.setPersonalInfo?.(next);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      dockedApi.dispose();
      styles.dispose();
      stopImageCache();
      shell.remove();
    },
  };
}

function readLauncherTheme(hostWindow: Window): PhoneLauncherTheme {
  if (readNarrativeChatMidnightMode()) return 'midnight';
  if (resolveDeviceMode(hostWindow) === 'phone') return 'aqua';
  try {
    const raw = (hostWindow.localStorage ?? window.localStorage)?.getItem(PHONE_PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.theme === 'midnight') return 'midnight';
    }
  } catch {
    // Ignore storage read failures.
  }
  return 'aqua';
}

function chatMayHaveBackstreetMemory(hostWindow: Window & Record<string, any>): boolean {
  try {
    const metadata = hostWindow.SillyTavern?.getContext?.()?.chatMetadata ?? hostWindow.chat_metadata;
    if (metadata?.amami_momotalk_v1 || metadata?.amami_momotalk_events_v1) return true;
    if (metadata?.fatria_backstreet_groups_v1) return true;
    if (String(metadata?.world_info ?? '').trim().startsWith('后街-')) return true;
    const getChatWb = (globalThis as any).getChatWorldbookName ?? hostWindow.TavernHelper?.getChatWorldbookName;
    if (typeof getChatWb === 'function' && String(getChatWb('current') ?? '').trim().startsWith('后街-')) {
      return true;
    }
  } catch {
    // Ignore metadata access errors.
  }
  return false;
}

export function installFloatingPhone(): () => void {
  const hostDocument = $('#chat')[0]?.ownerDocument ?? window.parent.document;
  const hostWindow = hostDocument.defaultView! as Window & Record<string, any>;
  hostWindow[OWNER_KEY]?.dispose();
  hostDocument.body.querySelectorAll(':scope > [data-bp-skylink-phone="v198-fork"]').forEach(node => node.remove());

  const container = hostDocument.createElement('div');
  container.setAttribute('script_id', getScriptId());
  container.dataset.bpSkylinkPhone = 'v198-fork';
  container.style.cssText =
    'position:fixed;inset:0;z-index:99999;pointer-events:none;margin:0;padding:0;overflow:visible;color-scheme:light';
  const shadow = container.attachShadow({ mode: 'open' });
  let api: PhoneApi | undefined;
  let loadPromise: Promise<PhoneApi | undefined> | undefined;
  let stopped = false;
  const legacySurfaces = new Map<HTMLElement, { display: string; priority: string }>();
  const bridgeStops: Array<() => void> = [];

  const applyFloatingSuppression = (suppressed: boolean) => {
    if (suppressed) {
      api?.close();
      container.style.display = 'none';
    } else {
      container.style.display = '';
    }
  };
  activeFloatingSuppressionSetter = applyFloatingSuppression;

  function suppressLegacyPhones() {
    for (const element of hostDocument.body.children) {
      const node = element as HTMLElement;
      if (node === container || node.dataset.bpSkylinkPhone || legacySurfaces.has(node)) continue;
      if (!node.hasAttribute('script_id') || !node.shadowRoot?.querySelector('.status-bar-shell')) continue;
      legacySurfaces.set(node, {
        display: node.style.getPropertyValue('display'),
        priority: node.style.getPropertyPriority('display'),
      });
      node.style.setProperty('display', 'none', 'important');
    }
    if (api) hostWindow.__statusBarState = (window as any).__statusBarState;
  }

  const liteStyle = hostDocument.createElement('style');
  liteStyle.textContent = SHELL_LAUNCHER_CSS;
  shadow.append(liteStyle);

  const liteShell = hostDocument.createElement('div');
  liteShell.className = 'bp-phone-lite-shell';
  const launcherBtn = hostDocument.createElement('button');
  launcherBtn.type = 'button';
  launcherBtn.className = 'bp-phone-lite-launcher';
  const launcherImg = hostDocument.createElement('img');
  launcherImg.alt = '';
  launcherImg.draggable = false;
  launcherBtn.append(launcherImg);
  liteShell.append(launcherBtn);
  shadow.append(liteShell);
  hostDocument.body.append(container);
  applyFloatingSuppression(floatingSuppressedState);

  const applyLauncherTheme = (theme: PhoneLauncherTheme) => {
    const portrait = PHONE_LAUNCHER_PORTRAITS[theme];
    launcherBtn.title = `${portrait.name} · 打开小手机`;
    launcherBtn.setAttribute('aria-label', `${portrait.name} · 打开小手机`);
    if (launcherImg.src !== portrait.url) launcherImg.src = portrait.url;
  };
  applyLauncherTheme(readLauncherTheme(hostWindow));
  const stopThemeSync = subscribeNarrativeChatTheme(midnight => {
    if (!api) applyLauncherTheme(midnight ? 'midnight' : 'aqua');
  });
  bridgeStops.push(stopThemeSync);

  const getLauncherSize = () =>
    hostWindow.matchMedia('(max-width: 480px)').matches ? MOBILE_LAUNCHER_SIZE : LAUNCHER_SIZE;

  const getViewport = () => {
    const size = getLauncherSize();
    const width = Math.max(
      Number(hostWindow.innerWidth) || 0,
      Number(hostDocument.documentElement?.clientWidth) || 0,
      Number(hostDocument.body?.clientWidth) || 0,
      Number(hostWindow.visualViewport?.width) || 0,
    );
    const height = Math.max(
      Number(hostWindow.innerHeight) || 0,
      Number(hostDocument.documentElement?.clientHeight) || 0,
      Number(hostDocument.body?.clientHeight) || 0,
      Number(hostWindow.visualViewport?.height) || 0,
    );
    return {
      width: Math.max(width, size + VIEWPORT_PADDING * 2),
      height: Math.max(height, size + VIEWPORT_PADDING * 2),
    };
  };

  const clampPos = (x: number, y: number) => {
    const vp = getViewport();
    const size = getLauncherSize();
    return {
      x: Math.min(Math.max(x, VIEWPORT_PADDING), Math.max(VIEWPORT_PADDING, vp.width - size - VIEWPORT_PADDING)),
      y: Math.min(Math.max(y, VIEWPORT_PADDING), Math.max(VIEWPORT_PADDING, vp.height - size - VIEWPORT_PADDING)),
    };
  };

  const loadPos = () => {
    const vp = getViewport();
    const size = getLauncherSize();
    const fallback = {
      x: Math.max(VIEWPORT_PADDING, vp.width - size - 18),
      y: Math.max(VIEWPORT_PADDING, vp.height - size - 88),
    };
    try {
      const raw = (hostWindow.localStorage ?? window.localStorage)?.getItem(POSITION_STORAGE_KEY);
      if (!raw) return clampPos(fallback.x, fallback.y);
      const parsed = JSON.parse(raw);
      return clampPos(Number(parsed?.x ?? fallback.x), Number(parsed?.y ?? fallback.y));
    } catch {
      return clampPos(fallback.x, fallback.y);
    }
  };

  let pos = loadPos();
  const applyPos = (x: number, y: number, save = false) => {
    pos = clampPos(x, y);
    launcherBtn.style.left = `${pos.x}px`;
    launcherBtn.style.top = `${pos.y}px`;
    if (save) {
      try {
        (hostWindow.localStorage ?? window.localStorage)?.setItem(POSITION_STORAGE_KEY, JSON.stringify(pos));
      } catch {
        // Ignore storage write errors.
      }
    }
  };
  applyPos(pos.x, pos.y);

  let drag: { startX: number; startY: number; originX: number; originY: number; moved: boolean; id?: number } | null =
    null;
  let lastDragEndedAt = 0;

  const onPointerMove = (event: PointerEvent) => {
    if (!drag || (drag.id !== undefined && drag.id !== event.pointerId)) return;
    event.preventDefault();
    event.stopPropagation();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) + Math.abs(dy) > DRAG_THRESHOLD) {
      drag.moved = true;
      launcherBtn.classList.add('dragging');
    }
    applyPos(drag.originX + dx, drag.originY + dy);
  };

  const finishDrag = (shouldOpen: boolean, pointerId?: number) => {
    if (!drag) return;
    if (pointerId !== undefined) {
      try {
        if (launcherBtn.hasPointerCapture(pointerId)) launcherBtn.releasePointerCapture(pointerId);
      } catch {
        // Ignore capture release errors.
      }
    }
    hostWindow.removeEventListener('pointermove', onPointerMove, true);
    hostWindow.removeEventListener('pointerup', onPointerUp, true);
    hostWindow.removeEventListener('pointercancel', onPointerCancel, true);
    const moved = drag.moved;
    drag = null;
    launcherBtn.classList.remove('dragging');
    if (moved) {
      applyPos(pos.x, pos.y, true);
      lastDragEndedAt = Date.now();
    } else if (shouldOpen) {
      void openPhone();
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (!drag || (drag.id !== undefined && drag.id !== event.pointerId)) return;
    event.preventDefault();
    event.stopPropagation();
    finishDrag(true, event.pointerId);
  };

  const onPointerCancel = (event: PointerEvent) => {
    if (!drag || (drag.id !== undefined && drag.id !== event.pointerId)) return;
    event.preventDefault();
    event.stopPropagation();
    finishDrag(false, event.pointerId);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = launcherBtn.getBoundingClientRect();
    drag = {
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
      id: event.pointerId,
    };
    hostWindow.addEventListener('pointermove', onPointerMove, true);
    hostWindow.addEventListener('pointerup', onPointerUp, true);
    hostWindow.addEventListener('pointercancel', onPointerCancel, true);
    try {
      launcherBtn.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors in embedded webviews.
    }
  };

  const onLauncherClick = (event: MouseEvent) => {
    event.preventDefault();
    if (Date.now() - lastDragEndedAt < 350 || drag) return;
    void openPhone();
  };

  const onLauncherKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      void openPhone();
    }
  };

  let prewarmTimer: number | undefined;
  const cancelPhonePrewarm = () => {
    if (prewarmTimer !== undefined) {
      hostWindow.clearTimeout(prewarmTimer);
      prewarmTimer = undefined;
    }
  };
  const armPhonePrewarm = () => {
    if (stopped || api || loadPromise || drag || prewarmTimer !== undefined) return;
    prewarmTimer = hostWindow.setTimeout(() => {
      prewarmTimer = undefined;
      if (!stopped && !api && !loadPromise && !drag) {
        void loadSharedPhoneBundle().catch(() => undefined);
      }
    }, 130);
  };

  const onHostResize = () => applyPos(pos.x, pos.y);

  launcherBtn.addEventListener('pointerenter', armPhonePrewarm);
  launcherBtn.addEventListener('pointerleave', cancelPhonePrewarm);
  launcherBtn.addEventListener('focus', armPhonePrewarm);
  launcherBtn.addEventListener('blur', cancelPhonePrewarm);
  launcherBtn.addEventListener('pointerdown', onPointerDown);
  launcherBtn.addEventListener('click', onLauncherClick);
  launcherBtn.addEventListener('keydown', onLauncherKeydown);
  hostWindow.addEventListener('resize', onHostResize);
  bridgeStops.push(() => {
    cancelPhonePrewarm();
    launcherBtn.removeEventListener('pointerenter', armPhonePrewarm);
    launcherBtn.removeEventListener('pointerleave', cancelPhonePrewarm);
    launcherBtn.removeEventListener('focus', armPhonePrewarm);
    launcherBtn.removeEventListener('blur', cancelPhonePrewarm);
    launcherBtn.removeEventListener('pointerdown', onPointerDown);
    launcherBtn.removeEventListener('click', onLauncherClick);
    launcherBtn.removeEventListener('keydown', onLauncherKeydown);
    hostWindow.removeEventListener('resize', onHostResize);
    hostWindow.removeEventListener('pointermove', onPointerMove, true);
    hostWindow.removeEventListener('pointerup', onPointerUp, true);
    hostWindow.removeEventListener('pointercancel', onPointerCancel, true);
  });

  let floatingStyles: ReturnType<typeof registerStyleRoot> | undefined;
  async function ensurePhoneLoaded(): Promise<PhoneApi | undefined> {
    if (stopped) return undefined;
    if (api) return api;
    loadPromise ??= (async () => {
      launcherBtn.classList.add('is-loading');
      try {
        const [module, { SHITTIM_SUBSCREEN_ASSETS }] = await Promise.all([
          loadSharedPhoneBundle(),
          import('./subscreen-assets'),
        ]);
        if (stopped) return undefined;

        floatingStyles = module.registerStyleRoot(shadow, shadow);
        await floatingStyles.ready;
        if (stopped) return undefined;
        appendFontAwesomeToShadow(shadow, hostDocument);

        const mountPoint = hostDocument.createElement('div');
        shadow.append(mountPoint);

        liteShell.remove();
        liteStyle.remove();
        api = module.mountPhone(mountPoint, SHITTIM_SUBSCREEN_ASSETS);
        suppressLegacyPhones();
        applyFloatingSuppression(floatingSuppressedState);
        console.info('[正文前端] SKYLINK 悬浮手机已按需挂载');
        return api;
      } catch (error) {
        floatingStyles?.dispose();
        loadPromise = undefined;
        launcherBtn.classList.remove('is-loading');
        console.error('[正文前端] SKYLINK 手机按需加载失败', error);
        return undefined;
      }
    })();
    return loadPromise;
  }

  const placeholderVisible = ref(false);
  const openPhone = async () => {
    const loaded = await ensurePhoneLoaded();
    loaded?.open();
  };
  const closePhone = () => {
    placeholderVisible.value = false;
    api?.close();
  };
  const togglePhone = () => {
    if (!api) {
      void openPhone();
      return;
    }
    api.toggle();
  };

  const stubState = {
    isVisible: placeholderVisible,
    open: () => {
      void openPhone();
    },
    close: closePhone,
    toggle: togglePhone,
  };
  if (!hostWindow.__statusBarState) hostWindow.__statusBarState = stubState;
  if (!(window as any).__statusBarState) (window as any).__statusBarState = stubState;

  const localAny = window as any;
  const previousLocalEjs = localAny[EJS_BRIDGE_FUNCTION_NAME];
  const previousHostEjs = hostWindow[EJS_BRIDGE_FUNCTION_NAME];
  const lazyEjsBridge = async (promptMessages?: unknown[]): Promise<string> => {
    if (stopped || isPhoneGeneration()) return '';
    await ensurePhoneLoaded();
    const realFn = localAny[EJS_BRIDGE_FUNCTION_NAME] ?? hostWindow[EJS_BRIDGE_FUNCTION_NAME];
    if (typeof realFn === 'function' && realFn !== lazyEjsBridge) {
      return realFn(promptMessages);
    }
    return '';
  };
  if (typeof localAny[EJS_BRIDGE_FUNCTION_NAME] !== 'function') localAny[EJS_BRIDGE_FUNCTION_NAME] = lazyEjsBridge;
  if (typeof hostWindow[EJS_BRIDGE_FUNCTION_NAME] !== 'function') hostWindow[EJS_BRIDGE_FUNCTION_NAME] = lazyEjsBridge;
  bridgeStops.push(() => {
    if (localAny[EJS_BRIDGE_FUNCTION_NAME] === lazyEjsBridge) localAny[EJS_BRIDGE_FUNCTION_NAME] = previousLocalEjs;
    if (hostWindow[EJS_BRIDGE_FUNCTION_NAME] === lazyEjsBridge) hostWindow[EJS_BRIDGE_FUNCTION_NAME] = previousHostEjs;
  });

  const hydrateIfBackstreetActive = () => {
    if (stopped || api || loadPromise) return;
    if (chatMayHaveBackstreetMemory(hostWindow)) {
      void ensurePhoneLoaded();
    }
  };
  void waitGlobalInitialized('Mvu').then(hydrateIfBackstreetActive).catch(() => undefined);

  suppressLegacyPhones();
  const observer = new hostWindow.MutationObserver(suppressLegacyPhones);
  observer.observe(hostDocument.body, { childList: true });

  const onChatChanged = () => {
    api?.close();
    if (api) window.dispatchEvent(new CustomEvent('mvu-data-updated'));
    else hydrateIfBackstreetActive();
  };
  const chatListener = eventOn(tavern_events.CHAT_CHANGED, onChatChanged);
  bridgeStops.push(() => chatListener.stop());

  const owner = {
    open: () => {
      void openPhone();
    },
    dispose() {
      if (stopped) return;
      stopped = true;
      if (activeFloatingSuppressionSetter === applyFloatingSuppression) {
        activeFloatingSuppressionSetter = null;
      }
      window.removeEventListener('pagehide', owner.dispose);
      container.remove();
      observer?.disconnect();
      bridgeStops.forEach(stop => stop());
      api?.dispose();
      api = undefined;
      legacySurfaces.forEach((previous, node) => {
        if (previous.display) node.style.setProperty('display', previous.display, previous.priority);
        else node.style.removeProperty('display');
      });
      legacySurfaces.clear();
      floatingStyles?.dispose();
      if (hostWindow[OWNER_KEY] === owner) delete hostWindow[OWNER_KEY];
      if (hostWindow.__statusBarState === stubState) delete hostWindow.__statusBarState;
      if ((window as any).__statusBarState === stubState) delete (window as any).__statusBarState;
    },
  };
  hostWindow[OWNER_KEY] = owner;
  window.addEventListener('pagehide', owner.dispose);

  return owner.dispose;
}
