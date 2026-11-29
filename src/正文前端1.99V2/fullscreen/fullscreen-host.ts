import { createScriptIdIframe } from '@util/script';
import { createApp, reactive, type App as VueApp } from 'vue';
import { bindForkImageCache } from '../assets/image-preload-runtime';
import type { DeviceMode } from '../device-mode';
import {
  areChoiceOptionsEqual,
  areDialogueMapsEqual,
  areParallelEventsEqual,
  areStringArraysEqual,
} from '../engine/content-equality';
import { registerIframeStyleTarget } from '../engine/style-sync';
import { writeTextToTavernInput } from '../mobile/relationship-runtime';
import { setFloatingPhoneSuppressed } from '../phone/runtime';
import type { ChoiceOption, ContentRendererContext, ParallelEvent } from '../types/content-renderer';
import type { DialogueMapEntry } from '../types/narrative';
import FullscreenRootApp from './FullscreenRootApp.vue';
import { activateOrientation } from './mobile-landscape-shell';
import {
  FULLSCREEN_WORKSPACE_KEY,
  type FullscreenFloorEntry,
  type FullscreenWorkspaceController,
} from './fullscreen-controller';
import {
  FULLSCREEN_GESTURE_HOOK_KEY,
  readNarrativeFullscreenPreference,
  setNarrativeFullscreenPreference,
  subscribeNarrativeFullscreenPreference,
} from './fullscreen-mode';

export interface PreparedNarrativePayload {
  content: string | null;
  thinkingContent: string;
  parallelEvents: ParallelEvent[];
  choiceOptions: ChoiceOption[];
  choiceAnalysis: string;
  jsonPatchBlocks: string[];
  dialogueMap: DialogueMapEntry[];
}

export interface FullscreenWorkspaceDeps {
  getLayoutMode: () => DeviceMode;
  getNarrativeMessageIds: () => number[];
  readPreparedMessage: (messageId: number) => PreparedNarrativePayload;
  readRawMessage: (messageId: number) => string;
  isGenerating: () => boolean;
}

export interface FullscreenWorkspaceHandle {
  sync: () => void;
  bumpVariableRevision: (messageId?: number) => void;
  setGenerating: (generating: boolean) => void;
  resetForChatChange: () => void;
  dispose: () => void;
}

const FULLSCREEN_HOST_ID = 'baipo-fullscreen-workspace';
const BUTTON_NAME = '三分全屏界面';

const INPUT_SELECTORS = [
  '#send_textarea',
  'textarea[name="send_textarea"]',
  '.send_textarea',
  '.chat-input textarea',
  '#chat-input textarea',
];

function findHostInput(hostDoc: Document): HTMLTextAreaElement | null {
  for (const selector of INPUT_SELECTORS) {
    const el = hostDoc.querySelector(selector);
    if (el && el.tagName === 'TEXTAREA') return el as HTMLTextAreaElement;
  }
  return null;
}

export function installFullscreenWorkspace(deps: FullscreenWorkspaceDeps): FullscreenWorkspaceHandle {
  const hostDocument = $('#chat')[0]?.ownerDocument ?? window.parent.document;
  const hostWindow = hostDocument.defaultView ?? window;

  let disposed = false;
  let enabled = readNarrativeFullscreenPreference(window);
  let manualSelectedId: number | null = null;
  let lastKnownLatestId: number | null = null;
  let mountedFrame: HTMLIFrameElement | null = null;
  let mountedApp: VueApp | null = null;
  let stopStyleTarget: (() => void) | undefined;
  let stopImageBindings: (() => void) | undefined;
  let stopInputMirror: (() => void) | undefined;
  let orientation: ReturnType<typeof activateOrientation> | undefined;
  let enteredFromPhone = false;

  const rendererData = reactive<ContentRendererContext>({
    layout_mode: 'desktop',
    message_id: 0,
    content: '',
    thinking_content: '',
    parallel_events: [],
    choice_options: [],
    choice_analysis: '',
    json_patch_blocks: [],
    during_streaming: false,
    dialogue_map: [],
    variable_revision: 0,
    variable_refresh_needed: false,
    set_original_content_visible: () => undefined,
    set_variable_refresh_needed: needed => {
      rendererData.variable_refresh_needed = needed;
    },
  });

  const controller = reactive<FullscreenWorkspaceController>({
    floors: [],
    activeMessageId: 0,
    isGenerating: false,
    composerDraft: '',
    rawMessageText: '',
    isCompactLandscape: false,
    orientationMode: 'native',
    isNativeFullscreen: false,
    isKeyboardOpen: false,
    isPhoneOverlayOpen: false,
    openMobilePhoneOverlay() {
      if (!orientation || !controller.isCompactLandscape || controller.isPhoneOverlayOpen) return;
      orientation.setPortraitHold(true);
      controller.isPhoneOverlayOpen = true;
    },
    closeMobilePhoneOverlay() {
      if (!controller.isPhoneOverlayOpen) return;
      orientation?.setPortraitHold(false);
      controller.isPhoneOverlayOpen = false;
    },
    flipVirtualLandscape() { orientation?.flipVirtualLandscape(); },
    selectFloor(messageId: number) {
      manualSelectedId = messageId;
      syncDataOnly();
    },
    switchSwipe(delta: -1 | 1) {
      const selector = delta < 0 ? '.swipe_left' : '.swipe_right';
      const btn = hostDocument.querySelector<HTMLElement>(`.mes[mesid='${controller.activeMessageId}'] ${selector}`);
      btn?.click();
    },
    setComposerDraft(text: string, mode: 'replace' | 'append' = 'replace') {
      const normalized = mode === 'replace' ? text : controller.composerDraft ? `${controller.composerDraft}${controller.composerDraft.endsWith('\n') ? '' : '\n'}${text}` : text;
      controller.composerDraft = normalized;
      const input = findHostInput(hostDocument);
      if (input) {
        input.value = normalized;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        writeTextToTavernInput(normalized, 'replace');
      }
    },
    sendComposer() {
      const text = controller.composerDraft.trim();
      if (!text) return;
      writeTextToTavernInput(text, 'replace');
      const sendBtn = hostDocument.querySelector<HTMLElement>('#send_but, .send_but, [data-testid="send-button"]');
      if (sendBtn) {
        sendBtn.click();
        window.setTimeout(() => {
          const input = findHostInput(hostDocument);
          if (!input || input.value.trim() === '') {
            controller.composerDraft = '';
          }
        }, 60);
        return;
      }
      if (typeof generate === 'function') {
        controller.composerDraft = '';
        void generate({ user_input: text, should_stream: true });
      }
    },
    triggerContinue() {
      const continueBtn = hostDocument.querySelector<HTMLElement>('#option_continue, [data-action="continue"]');
      continueBtn?.click();
    },
    triggerRegenerate() {
      const regenBtn = hostDocument.querySelector<HTMLElement>('#option_regenerate, [data-action="regenerate"]');
      regenBtn?.click();
    },
    stopGeneration() {
      if (typeof stopAllGeneration === 'function') {
        stopAllGeneration();
      }
      hostDocument.querySelector<HTMLElement>('#mes_stop')?.click();
    },
    exitFullscreen() {
      setNarrativeFullscreenPreference(false, window);
    },
  });

  function readFloorEntries(ids: number[]): FullscreenFloorEntry[] {
    const latestId = ids.at(-1) ?? -1;
    return ids.slice(-4).map(id => {
      const chatEntry = SillyTavern.chat?.[id] as { swipe_id?: number; swipes?: string[] } | undefined;
      const swipeCount = Array.isArray(chatEntry?.swipes) ? Math.max(1, chatEntry.swipes.length) : 1;
      const swipeIndex = Math.min(swipeCount - 1, Math.max(0, Number(chatEntry?.swipe_id ?? 0)));
      return {
        messageId: id,
        floorNumber: id,
        isLatest: id === latestId,
        swipeIndex,
        swipeCount,
      };
    });
  }

  function syncDataOnly(): boolean {
    const ids = deps.getNarrativeMessageIds();
    if (ids.length === 0) return false;

    const latestId = ids[ids.length - 1];
    if (lastKnownLatestId !== null && latestId !== lastKnownLatestId) {
      manualSelectedId = latestId;
    }
    lastKnownLatestId = latestId;

    const targetId = manualSelectedId !== null && ids.includes(manualSelectedId) ? manualSelectedId : latestId;
    const prepared = deps.readPreparedMessage(targetId);
    if (prepared.content === null) return false;

    controller.floors = readFloorEntries(ids);
    controller.activeMessageId = targetId;
    controller.isGenerating = deps.isGenerating();
    controller.rawMessageText = deps.readRawMessage(targetId);

    if (rendererData.message_id !== targetId) {
      rendererData.message_id = targetId;
      rendererData.variable_revision += 1;
    }
    if (rendererData.content !== prepared.content) {
      rendererData.content = prepared.content;
    }
    if (rendererData.thinking_content !== prepared.thinkingContent) {
      rendererData.thinking_content = prepared.thinkingContent;
    }
    if (!areParallelEventsEqual(rendererData.parallel_events, prepared.parallelEvents)) {
      rendererData.parallel_events = prepared.parallelEvents;
    }
    if (!areChoiceOptionsEqual(rendererData.choice_options, prepared.choiceOptions)) {
      rendererData.choice_options = prepared.choiceOptions;
    }
    if (rendererData.choice_analysis !== prepared.choiceAnalysis) {
      rendererData.choice_analysis = prepared.choiceAnalysis;
    }
    if (!areStringArraysEqual(rendererData.json_patch_blocks, prepared.jsonPatchBlocks)) {
      rendererData.json_patch_blocks = prepared.jsonPatchBlocks;
    }
    if (!areDialogueMapsEqual(rendererData.dialogue_map, prepared.dialogueMap)) {
      rendererData.dialogue_map = prepared.dialogueMap;
    }
    rendererData.during_streaming = controller.isGenerating && targetId === latestId;
    return true;
  }

  function installHostInputMirror() {
    stopInputMirror?.();
    const input = findHostInput(hostDocument);
    if (!input) return;
    controller.composerDraft = input.value;
    const onInput = () => {
      if (controller.composerDraft !== input.value) {
        controller.composerDraft = input.value;
      }
    };
    input.addEventListener('input', onInput);
    stopInputMirror = () => input.removeEventListener('input', onInput);
  }

  function unmountFrame() {
    stopInputMirror?.();
    stopInputMirror = undefined;
    if (mountedApp) {
      mountedApp.unmount();
      mountedApp = null;
    }
    stopStyleTarget?.();
    stopStyleTarget = undefined;
    stopImageBindings?.();
    stopImageBindings = undefined;
    if (mountedFrame) {
      mountedFrame.remove();
      mountedFrame = null;
    }
    releaseOrientation();
    setFloatingPhoneSuppressed(false);
  }

  function releaseOrientation() {
    controller.isPhoneOverlayOpen = false;
    orientation?.deactivateOrientation();
    orientation = undefined;
  }

  function prepareShell(fromGesture: boolean) {
    if (!orientation) {
      enteredFromPhone = deps.getLayoutMode() === 'phone';
      orientation = activateOrientation(hostDocument, hostWindow, enteredFromPhone,
        state => Object.assign(controller, state), fromGesture);
    }
    return orientation;
  }

  function ensureMounted() {
    if (mountedFrame && mountedFrame.isConnected) return;
    if (mountedFrame) unmountFrame();
    hostDocument.querySelectorAll(`iframe#${FULLSCREEN_HOST_ID}`).forEach(node => node.remove());

    const shell = prepareShell(false);
    setFloatingPhoneSuppressed(true);
    installHostInputMirror();

    const hostStyleId = 'baipo-fullscreen-host-lock';
    if (!hostDocument.getElementById(hostStyleId)) {
      const lockStyle = hostDocument.createElement('style');
      lockStyle.id = hostStyleId;
      lockStyle.setAttribute('script_id', getScriptId());
      lockStyle.textContent = `
        iframe#${FULLSCREEN_HOST_ID} {
          position: fixed !important;
          border: 0 !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          z-index: 99980 !important;
          background: #eef7ff !important;
        }
      `;
      hostDocument.head.appendChild(lockStyle);
    }

    const $frame = createScriptIdIframe()
      .attr('id', FULLSCREEN_HOST_ID)
      .attr('title', '天海学园三分全屏战术界面');
    // 楼层模板的自动量高会用旋转后的物理边长覆盖工作台的逻辑高度。
    const template = new DOMParser().parseFromString($frame[0].srcdoc, 'text/html');
    template.querySelector('script[src$="/adjust_iframe_height.js"]')?.remove();
    $frame[0].srcdoc = '<!DOCTYPE html>' + template.documentElement.outerHTML;

    const app = createApp(FullscreenRootApp)
      .provide('content_renderer_context', rendererData)
      .provide(FULLSCREEN_WORKSPACE_KEY, controller);

    mountedFrame = $frame[0];
    mountedApp = app;

    $frame.on('load', function (this: HTMLIFrameElement) {
      if (disposed || mountedFrame !== this || !this.contentDocument || !this.contentWindow) return;
      this.contentDocument.documentElement.dataset.bpLayout = 'desktop';
      this.contentDocument.documentElement.style.cssText = 'margin:0;padding:0;width:100%;height:100%;overflow:hidden';
      this.contentDocument.body.style.cssText = 'margin:0;padding:0;width:100%;height:100%;overflow:hidden';
      shell.attach(this);
      stopImageBindings = bindForkImageCache(this.contentWindow, hostWindow);
      stopStyleTarget = registerIframeStyleTarget(this.contentDocument.head, 'desktop');
      app.mount(this.contentDocument.body);
    });

    shell.stage.append(mountedFrame);
    shell.attach(mountedFrame);
  }

  function sync() {
    if (disposed) return;
    const canMount = enabled && syncDataOnly();
    if (!canMount) {
      unmountFrame();
      return;
    }
    ensureMounted();
  }

  const gestureHook = {
    requestEnter() { if (deps.getNarrativeMessageIds().length) prepareShell(true); },
    requestExit: releaseOrientation,
  };
  hostWindow[FULLSCREEN_GESTURE_HOOK_KEY] = gestureHook;
  const stopPref = subscribeNarrativeFullscreenPreference(next => {
    enabled = next;
    sync();
  }, window);

  const onHostKeydown = (event: KeyboardEvent) => {
    if (event.altKey && event.key === 'Enter') {
      event.preventDefault();
      setNarrativeFullscreenPreference(!enabled, window);
    }
  };
  hostWindow.addEventListener('keydown', onHostKeydown);

  let stopButtonEvent: (() => void) | undefined;
  try {
    if (typeof appendInexistentScriptButtons === 'function') {
      appendInexistentScriptButtons([{ name: BUTTON_NAME, visible: true }]);
    }
    if (typeof getButtonEvent === 'function' && typeof eventOn === 'function') {
      stopButtonEvent = eventOn(getButtonEvent(BUTTON_NAME), () => {
        setNarrativeFullscreenPreference(!enabled, window);
      }).stop;
    }
  } catch {
    // Optional script toolbar button registration may be absent in standalone test hosts.
  }

  return {
    sync,
    bumpVariableRevision(messageId?: number) {
      if (messageId === undefined || messageId === rendererData.message_id) {
        rendererData.variable_revision += 1;
      }
    },
    setGenerating(generating: boolean) {
      controller.isGenerating = generating;
      rendererData.during_streaming = generating;
    },
    resetForChatChange() {
      manualSelectedId = null;
      lastKnownLatestId = null;
      sync();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopPref();
      if (hostWindow[FULLSCREEN_GESTURE_HOOK_KEY] === gestureHook) delete hostWindow[FULLSCREEN_GESTURE_HOOK_KEY];
      stopButtonEvent?.();
      hostWindow.removeEventListener('keydown', onHostKeydown);
      unmountFrame();
      hostDocument.getElementById('baipo-fullscreen-host-lock')?.remove();
    },
  };
}
