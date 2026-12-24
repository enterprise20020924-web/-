/**
 * 性斗学园持久变量维护脚本入口（独立脚本兼容外壳）
 *
 * 无界面 MVU 维护核心已抽离至 `./headlessMaintenance.ts`，供正文前端 V1.99 零 iframe 内置复用；
 * 本文件保留独立模式下的状态栏悬浮窗、旧按钮兼容与更新检查。
 */

import { createScriptIdDiv, teleportStyle as createScriptStyle } from '../../util/script';
import {
  migrateLegacyCGUnlocksToCharacterVariables,
  unlockMaxFavorCharacterCGsFromMvuData,
} from '../shared/cgUnlockStore';
import { unlockAvatarVariationsFromMvuData } from '../shared/avatarVariationStore';
import StatusBarWrapper from './components/StatusBarWrapper.vue';
import { startHeadlessAcademyMaintenance } from './headlessMaintenance';
import { installBackstreetMainPromptInjector } from './phone/mainPromptInjector';
import { registerScriptUpdateGlobals, scheduleScriptUpdateCheck } from './scriptUpdater';

declare const __AMAMI_FORK_MAINTENANCE__: boolean;
const isForkMaintenance = typeof __AMAMI_FORK_MAINTENANCE__ !== 'undefined' && __AMAMI_FORK_MAINTENANCE__;

const globalAny = window as any;
let stopScriptStyle: (() => void) | undefined;
function teleportStyle() {
  stopScriptStyle ??= createScriptStyle().destroy;
}
function deteleportStyle() {
  stopScriptStyle?.();
  stopScriptStyle = undefined;
}

let statusBarApp: any = null;
let statusBarContainer: JQuery<HTMLDivElement> | null = null;
let destroyStatusBarStyles: (() => void) | null = null;
let statusBarVisible = false;

const maintenanceHandle = startHeadlessAcademyMaintenance({
  isForkMaintenance,
  takeoverExisting: false,
  showLifecycleToasts: true,
  cgUnlocks: {
    migrateLegacyCGUnlocksToCharacterVariables,
    unlockMaxFavorCharacterCGsFromMvuData,
  },
  avatarUnlocks: {
    unlockAvatarVariationsFromMvuData,
  },
});

if (maintenanceHandle.isPrimary && !isForkMaintenance) {
  installBackstreetMainPromptInjector();
}

if (maintenanceHandle.isPrimary) {
  $(() => {
    if (!isForkMaintenance) {
      initStatusBar();
      removeLegacyStatusBarButton();
      installBackstreetMainPromptInjector();
      registerScriptUpdateGlobals();
      scheduleScriptUpdateCheck();
    }

    eventOn(getButtonEvent('打开状态栏'), () => {
      console.info('[性斗学园脚本] 旧状态栏按钮被点击，转为打开悬浮窗');
      toggleStatusBar();
    });
  });

  $(window).on('pagehide', () => {
    toastr.info('性斗学园数值计算脚本已关闭', '脚本卸载', {
      timeOut: 2000,
      progressBar: true,
    });

    if (statusBarApp) {
      statusBarApp.unmount();
      statusBarApp = null;
    }
    destroyStatusBarStyles?.();
    destroyStatusBarStyles = null;
    if (statusBarContainer) {
      statusBarContainer.remove();
      statusBarContainer = null;
    }
    deteleportStyle();
    maintenanceHandle.stop();
  });

  console.info('性斗学园数值计算脚本已加载');
}

function initStatusBar() {
  if (statusBarApp) return;

  try {
    teleportStyle();
    statusBarContainer = createScriptIdDiv();
    statusBarContainer.css({
      position: 'fixed',
      top: '0',
      left: '0',
      right: '0',
      bottom: '0',
      width: '100%',
      height: '100%',
      zIndex: '99999',
      pointerEvents: 'none',
      touchAction: 'none',
      WebkitOverflowScrolling: 'touch',
      margin: '0',
      padding: '0',
      overflow: 'visible',
    });

    $('body').append(statusBarContainer);

    const shadowRoot = statusBarContainer[0].attachShadow({ mode: 'open' });
    const iframeStylesheetLinks = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'));
    const hostFontAwesomeLinks = Array.from(
      window.parent.document.head.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
    ).filter(link => /fontawesome|fortawesome/i.test(link.href));
    const copiedStylesheetHrefs = new Set<string>();
    const stylesheetLinks = [...iframeStylesheetLinks, ...hostFontAwesomeLinks].flatMap(link => {
      if (!link.href || copiedStylesheetHrefs.has(link.href)) {
        return [];
      }
      copiedStylesheetHrefs.add(link.href);
      const clonedLink = link.cloneNode(true) as HTMLLinkElement;
      shadowRoot.append(clonedLink);
      return [clonedLink];
    });
    const stylesheetNodes = Array.from(document.head.querySelectorAll<HTMLStyleElement>('style')).map(style => {
      const clonedStyle = style.cloneNode(true) as HTMLStyleElement;
      shadowRoot.append(clonedStyle);
      return clonedStyle;
    });
    destroyStatusBarStyles = () => {
      stylesheetLinks.forEach(link => link.remove());
      stylesheetNodes.forEach(style => style.remove());
    };

    const appMountPoint = shadowRoot.ownerDocument.createElement('div');
    shadowRoot.append(appMountPoint);
    const app = createApp(StatusBarWrapper);

    statusBarApp = app;
    app.mount(appMountPoint);

    console.info('[性斗学园脚本] 状态栏已初始化');
  } catch (error) {
    destroyStatusBarStyles?.();
    destroyStatusBarStyles = null;
    statusBarContainer?.remove();
    statusBarContainer = null;
    console.error('[性斗学园脚本] 初始化状态栏失败:', error);
    deteleportStyle();
    statusBarContainer?.remove();
    statusBarContainer = null;
    statusBarApp = null;
  }
}

function removeLegacyStatusBarButton() {
  try {
    const updateButtons = globalAny.updateScriptButtonsWith;
    const getButtons = globalAny.getScriptButtons;
    const replaceButtons = globalAny.replaceScriptButtons;
    const removeButton = (buttons: any[]) => buttons.filter(button => button?.name !== '打开状态栏');

    if (typeof updateButtons === 'function') {
      updateButtons(removeButton);
      console.info('[性斗学园脚本] 已隐藏旧状态栏按钮，改用悬浮小手机入口');
      return;
    }

    if (typeof getButtons === 'function' && typeof replaceButtons === 'function') {
      replaceButtons(removeButton(getButtons()));
      console.info('[性斗学园脚本] 已隐藏旧状态栏按钮，改用悬浮小手机入口');
    }
  } catch (error) {
    console.warn('[性斗学园脚本] 隐藏旧状态栏按钮失败，将保留兼容入口:', error);
  }
}

function toggleStatusBar() {
  if (isForkMaintenance) {
    const hostState =
      (maintenanceHandle.scriptHostWindow as Record<string, any>).__statusBarState ??
      (window as Record<string, any>).__statusBarState;
    if (typeof hostState?.toggle === 'function') {
      hostState.toggle();
    } else if (typeof (maintenanceHandle.scriptHostWindow as Record<string, any>).__bpSkylinkPhoneV198?.open === 'function') {
      (maintenanceHandle.scriptHostWindow as Record<string, any>).__bpSkylinkPhoneV198.open();
    }
    return;
  }
  console.info('[性斗学园脚本] 切换状态栏，当前状态:', statusBarVisible);
  if (!statusBarApp) {
    console.info('[性斗学园脚本] 状态栏未初始化，开始初始化...');
    initStatusBar();
    setTimeout(() => {
      const state = (window as any).__statusBarState;
      if (state && state.toggle) {
        state.toggle();
        statusBarVisible = state.isVisible.value;
      } else {
        statusBarVisible = !statusBarVisible;
      }
      console.info('[性斗学园脚本] 状态栏已切换为:', statusBarVisible);
    }, 300);
    return;
  }

  const state = (window as any).__statusBarState;
  if (state && state.toggle) {
    state.toggle();
    statusBarVisible = state.isVisible.value;
  } else {
    statusBarVisible = !statusBarVisible;
  }
  console.info('[性斗学园脚本] 状态栏已切换为:', statusBarVisible);
}
