import type { FullscreenOrientationMode, FullscreenWorkspaceController } from './fullscreen-controller';

const DIRECTION_KEY = 'bp-fs-virtual-dir:v1';
const SHELL_ID = 'baipo-fullscreen-stage-shell';
type OrientationState = Pick<
  FullscreenWorkspaceController,
  'isCompactLandscape' | 'orientationMode' | 'isNativeFullscreen' | 'isKeyboardOpen'
>;
type OrientationLock = { lock?(direction: 'landscape' | 'landscape-primary' | 'portrait-primary'): Promise<void>; unlock?(): void };
type FullscreenTarget = HTMLElement & { webkitRequestFullscreen?(): void };
type HostDocument = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?(): void };

function fullscreenElement(doc: HostDocument) {
  return doc.fullscreenElement ?? doc.webkitFullscreenElement;
}

async function requestNative(target: FullscreenTarget) {
  if (target.requestFullscreen) {
    try {
      await target.requestFullscreen({ navigationUI: 'hide' });
      return;
    } catch {
      try {
        await target.requestFullscreen();
        return;
      } catch {
        /* 旧 WebKit 只提供前缀接口。 */
      }
    }
  }
  await target.webkitRequestFullscreen?.();
}

async function exitNative(doc: HostDocument) {
  if (!fullscreenElement(doc)) return;
  try {
    if (doc.exitFullscreen) await doc.exitFullscreen();
    else await doc.webkitExitFullscreen?.();
  } catch {
    /* 系统可能已结束全屏。 */
  }
}

export function activateOrientation(
  hostDoc: HostDocument,
  hostWin: Window,
  preferLandscape: boolean,
  update: (state: OrientationState) => void,
  fromGesture: boolean,
) {
  const stage = hostDoc.createElement('div');
  stage.id = SHELL_ID;
  stage.style.cssText =
    'position:fixed!important;inset:0!important;z-index:99980!important;background:#030b1e!important;overflow:hidden!important';
  const probe = hostDoc.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  const html = hostDoc.documentElement.style;
  const overflow = html.getPropertyValue('overflow');
  const overflowPriority = html.getPropertyPriority('overflow');
  html.setProperty('overflow', 'hidden', 'important');
  hostDoc.body.append(stage, probe);

  let direction: 'cw' | 'ccw' = 'cw';
  try {
    if (hostWin.localStorage.getItem(DIRECTION_KEY) === 'ccw') direction = 'ccw';
  } catch {
    /* 本次会话使用顺时针。 */
  }
  const lock = hostWin.screen?.orientation as OrientationLock | undefined;
  const baselinePhysH = { portrait: 0, landscape: 0 };
  let frame: HTMLIFrameElement | null = null;
  let lastGeometry: Record<string, string> | undefined;
  let focusDoc: Document | null = null;
  let live = true;
  let pending = 0;
  let mode: FullscreenOrientationMode = 'native';
  let lastState: OrientationState | undefined;
  let portraitHold = false;
  let lockRevision = 0;
  let landscapeLockRequested = false;
  const wanted = preferLandscape || hostWin.innerHeight > hostWin.innerWidth;
  const bridge = (
    hostWin as Window & { __TAURI__?: { core?: { invoke?: (cmd: string, args: object) => Promise<unknown> } } }
  ).__TAURI__?.core;
  let bridgeLandscapeRequested = false;
  async function setBridgeOrientation(orientation: 'landscape' | 'auto') {
    if (!bridge?.invoke) return;
    bridgeLandscapeRequested = orientation === 'landscape';
    try {
      await bridge.invoke('set_screen_orientation', { orientation });
      if (orientation === 'landscape' && !live && !hostDoc.getElementById(SHELL_ID)) await setBridgeOrientation('auto');
    } catch {
      /* 未注册方向命令的宿主使用浏览器方向控制。 */
    }
  }

  function readSafeInsets() {
    const { paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left } = hostWin.getComputedStyle(probe);
    return mode === 'native'
      ? [top, right, bottom, left]
      : mode === 'virtual-cw'
        ? [right, bottom, left, top]
        : [left, top, right, bottom];
  }

  function syncViewportGeometry() {
    if (!live) return;
    const vv = hostWin.visualViewport;
    const physW = Math.round(vv?.width || hostWin.innerWidth);
    const physH = Math.round(vv?.height || hostWin.innerHeight);
    const offsetLeft = Math.round(vv?.offsetLeft || 0);
    const offsetTop = Math.round(vv?.offsetTop || 0);
    const baselineKey = hostWin.innerHeight > hostWin.innerWidth ? 'portrait' : 'landscape';
    let field = frame?.contentDocument?.activeElement;
    while (field?.shadowRoot?.activeElement) field = field.shadowRoot.activeElement;
    const editing = /^(TEXTAREA|INPUT)$/.test(field?.tagName ?? '');
    if (!editing) baselinePhysH[baselineKey] = Math.max(baselinePhysH[baselineKey], physH);
    const isKeyboardOpen = editing && physH < baselinePhysH[baselineKey] - 140;
    // A keyboard can make a portrait visual viewport wider than it is tall.
    const rotate = !portraitHold && (isKeyboardOpen ? mode !== 'native' : physH > physW);
    const logicalW = rotate ? physH : physW;
    const logicalH = rotate ? physW : physH;
    const isCompactLandscape = portraitHold || preferLandscape || (logicalW <= 1024 && logicalH <= 540);
    mode = rotate ? (direction === 'cw' ? 'virtual-cw' : 'virtual-ccw') : 'native';
    const root = frame?.contentDocument?.documentElement;
    const insets = root && readSafeInsets();
    const touchAction = rotate ? 'none' : 'auto';
    if (stage.style.touchAction !== touchAction) stage.style.setProperty('touch-action', touchAction, 'important');

    if (frame) {
      const transform = !rotate
        ? 'none'
        : direction === 'cw'
          ? `translateX(${physW}px) rotate(90deg)`
          : `translateY(${physH}px) rotate(-90deg)`;
      const geometry = {
        position: 'fixed',
        top: `${offsetTop}px`,
        left: `${offsetLeft}px`,
        bottom: 'auto',
        right: 'auto',
        width: `${logicalW}px`,
        height: `${logicalH}px`,
        'max-width': 'none',
        'max-height': 'none',
        'min-height': '0',
        'transform-origin': '0 0',
        transform,
      };
      for (const [name, value] of Object.entries(geometry)) {
        if (lastGeometry?.[name] !== value) frame.style.setProperty(name, value, 'important');
      }
      lastGeometry = geometry;
      if (root && insets) {
        const compact = isCompactLandscape ? '1' : '0';
        if (root.dataset.bpFsCompact !== compact) root.dataset.bpFsCompact = compact;
        if (root.dataset.bpFsOrientation !== mode) root.dataset.bpFsOrientation = mode;
        if (portraitHold && !root.dataset.bpFsPhoneHold) root.dataset.bpFsPhoneHold = '1';
        if (!portraitHold && root.dataset.bpFsPhoneHold) delete root.dataset.bpFsPhoneHold;
        ['top', 'right', 'bottom', 'left'].forEach((side, i) => {
          const name = `--bp-safe-${side}`;
          if (root.style.getPropertyValue(name) !== insets[i]) root.style.setProperty(name, insets[i]);
        });
      }
    }
    const isNativeFullscreen = Boolean(fullscreenElement(hostDoc));
    if (
      lastState?.orientationMode !== mode ||
      lastState.isCompactLandscape !== isCompactLandscape ||
      lastState.isKeyboardOpen !== isKeyboardOpen ||
      lastState.isNativeFullscreen !== isNativeFullscreen
    ) {
      lastState = { orientationMode: mode, isCompactLandscape, isKeyboardOpen, isNativeFullscreen };
      update(lastState);
    }
  }

  function scheduleGeometry() {
    if (!live || pending) return;
    pending = hostWin.requestAnimationFrame(() => {
      pending = 0;
      syncViewportGeometry();
    });
  }
  const listeners: Array<[EventTarget | null, string]> = [
    [hostWin, 'resize'],
    [hostWin, 'orientationchange'],
    [hostWin, 'fullscreenchange'],
    [hostWin, 'webkitfullscreenchange'],
    [hostDoc, 'fullscreenchange'],
    [hostDoc, 'webkitfullscreenchange'],
    [hostWin.visualViewport, 'resize'],
    [hostWin.visualViewport, 'scroll'],
  ];
  for (const [target, event] of listeners) target?.addEventListener(event, scheduleGeometry);
  syncViewportGeometry();

  async function tryLock() {
    if (!live || portraitHold || !lock?.lock) return false;
    const revision = lockRevision;
    landscapeLockRequested = true;
    for (const orientation of ['landscape', 'landscape-primary'] as const) {
      if (!live || revision !== lockRevision) return false;
      try {
        await lock.lock(orientation);
        if (!live && !hostDoc.getElementById(SHELL_ID)) unlockDirection();
        return true;
      } catch {
        /* 浏览器可要求先进入原生全屏。 */
      }
    }
    if (revision === lockRevision) landscapeLockRequested = false;
    return false;
  }

  function unlockDirection() {
    try {
      lock?.unlock?.();
    } catch {
      /* 宿主可拒绝方向控制。 */
    }
  }

  async function holdNativePortrait(revision: number) {
    try {
      await lock?.lock?.('portrait-primary');
      if (!live && !hostDoc.getElementById(SHELL_ID)) unlockDirection();
    } catch {
      if (live && portraitHold && revision === lockRevision) unlockDirection();
    }
  }
  if (wanted && fromGesture) {
    const native = requestNative(stage.isConnected ? stage : hostDoc.documentElement).catch(() => undefined);
    const earlyLock = tryLock();
    void setBridgeOrientation('landscape');
    void native.then(async () => {
      if (!live) {
        if (fullscreenElement(hostDoc) === stage) await exitNative(hostDoc);
        return;
      }
      if (!(await earlyLock) && lockRevision === 0) await tryLock();
      scheduleGeometry();
    });
  }

  return {
    stage,
    setPortraitHold(hold: boolean) {
      if (!live || portraitHold === hold) return;
      portraitHold = hold;
      lockRevision++;
      if (hold) {
        if (landscapeLockRequested) void holdNativePortrait(lockRevision);
        if (bridgeLandscapeRequested) void setBridgeOrientation('auto');
      } else if (wanted || hostWin.innerHeight > hostWin.innerWidth) {
        void tryLock();
        void setBridgeOrientation('landscape');
      }
      syncViewportGeometry();
    },
    attach(next: HTMLIFrameElement) {
      if (frame !== next) lastGeometry = undefined;
      frame = next;
      const doc = frame.contentDocument;
      if (focusDoc !== doc) {
        focusDoc?.removeEventListener('focusin', scheduleGeometry);
        focusDoc?.removeEventListener('focusout', scheduleGeometry);
        focusDoc = doc;
        doc?.addEventListener('focusin', scheduleGeometry);
        doc?.addEventListener('focusout', scheduleGeometry);
      }
      syncViewportGeometry();
    },
    flipVirtualLandscape() {
      if (mode === 'native') return;
      direction = direction === 'cw' ? 'ccw' : 'cw';
      try {
        hostWin.localStorage.setItem(DIRECTION_KEY, direction);
      } catch {
        /* 翻转仍在当前会话生效。 */
      }
      syncViewportGeometry();
    },
    deactivateOrientation() {
      if (!live) return;
      live = false;
      portraitHold = false;
      lockRevision++;
      if (focusDoc) delete focusDoc.documentElement.dataset.bpFsPhoneHold;
      hostWin.cancelAnimationFrame(pending);
      for (const [target, event] of listeners) target?.removeEventListener(event, scheduleGeometry);
      focusDoc?.removeEventListener('focusin', scheduleGeometry);
      focusDoc?.removeEventListener('focusout', scheduleGeometry);
      if (wanted || landscapeLockRequested) unlockDirection();
      if (bridgeLandscapeRequested) void setBridgeOrientation('auto');
      if (wanted) void exitNative(hostDoc);
      stage.remove();
      probe.remove();
      html.setProperty('overflow', overflow, overflowPriority);
    },
  };
}
