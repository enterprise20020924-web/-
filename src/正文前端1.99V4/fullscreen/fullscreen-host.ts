import { createLeanScriptIframe } from '../engine/renderer-host';
import { createApp, shallowReactive, shallowRef, type App as VueApp } from 'vue';
import { bindForkImageCache } from '../assets/image-preload-runtime';
import type { DeviceMode } from '../device-mode';
import {
  areChoiceOptionsEqual,
  areDialogueMapsEqual,
  areParallelEventsEqual,
  areStringArraysEqual,
} from '../engine/content-equality';
import { registerIframeStyleTarget } from '../engine/style-sync';
import { findHostInput, writeTextToTavernInput } from './host-input';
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
  isNarrativeMessageId?: (messageId: number) => boolean;
  readPreparedMessage: (messageId: number) => PreparedNarrativePayload;
  readRawMessage: (messageId: number) => string;
  isGenerating: () => boolean;
}

export interface FullscreenWorkspaceHandle {
  sync: () => void;
  warmDocument: () => void;
  bumpVariableRevision: (messageId?: number) => void;
  setGenerating: (generating: boolean) => void;
  resetForChatChange: () => void;
  dispose: () => void;
}

const FULLSCREEN_HOST_ID = 'baipo-fullscreen-workspace';
const BUTTON_NAME = '三分全屏界面';

export function installFullscreenWorkspace(deps: FullscreenWorkspaceDeps): FullscreenWorkspaceHandle {
  const hostDocument = $('#chat')[0]?.ownerDocument ?? window.parent.document;
  const hostWindow = hostDocument.defaultView ?? window;

  let disposed = false;
  let enabled = readNarrativeFullscreenPreference(window);
  let manualSelectedId: number | null = null;
  let lastKnownLatestId: number | null = null;
  let frame: HTMLIFrameElement | undefined;
  let parking: HTMLDivElement | undefined;
  let documentTemplate = '';
  let preparedDocument: Document | undefined;
  let mountedApp: VueApp | null = null;
  let stopStyleTarget: (() => void) | undefined;
  let stopImageBindings: (() => void) | undefined;
  let mirroredInput: ReturnType<typeof findHostInput> = null;
  let sendCheck: number | undefined;
  let orientation: ReturnType<typeof activateOrientation> | undefined;
  let gestureIds: number[] | undefined;
  const rawSource = shallowRef<PreparedNarrativePayload>();

  const rendererData = shallowReactive<ContentRendererContext>({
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

  const controller: FullscreenWorkspaceController = shallowReactive<FullscreenWorkspaceController>({
    floors: [],
    activeMessageId: 0,
    isGenerating: false,
    composerDraft: '',
    get rawMessageText(): string {
      return rawSource.value ? deps.readRawMessage(controller.activeMessageId) : '';
    },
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
      const input = getMirroredInput();
      const draft = input?.value ?? controller.composerDraft;
      const normalized = mode === 'append' && draft ? draft + (draft.endsWith('\n') ? '' : '\n') + text : text;
      controller.composerDraft = normalized;
      if (input) {
        input.value = normalized;
        input.dispatchEvent(new hostWindow.Event('input', { bubbles: true }));
      } else {
        writeTextToTavernInput(normalized, 'replace');
      }
    },
    sendComposer() {
      const input = getMirroredInput();
      const text = (input?.value ?? controller.composerDraft).trim();
      if (!text) return;
      writeTextToTavernInput(text, 'replace', input);
      const sendBtn = hostDocument.querySelector<HTMLElement>('#send_but, .send_but, [data-testid="send-button"]');
      if (sendBtn) {
        sendBtn.click();
        hostWindow.clearTimeout(sendCheck);
        sendCheck = hostWindow.setTimeout(() => {
          const input = getMirroredInput();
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

  function syncFloorEntries(ids: number[]) {
    const current = controller.floors;
    let next: FullscreenFloorEntry[] | undefined;
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const chatEntry = SillyTavern.chat?.[id] as { swipe_id?: number; swipes?: string[] } | undefined;
      const swipeCount = Array.isArray(chatEntry?.swipes) ? Math.max(1, chatEntry.swipes.length) : 1;
      const swipeIndex = Math.min(swipeCount - 1, Math.max(0, Number(chatEntry?.swipe_id ?? 0)));
      const isLatest = i === ids.length - 1;
      const old = current[i];
      if (old?.messageId === id && old.isLatest === isLatest && old.swipeIndex === swipeIndex && old.swipeCount === swipeCount) continue;
      next ??= current.slice(0, ids.length);
      next[i] = { messageId: id, floorNumber: id, isLatest, swipeIndex, swipeCount };
    }
    if (next || current.length !== ids.length) controller.floors = next ?? current.slice(0, ids.length);
  }

  function syncDataOnly(ids = deps.getNarrativeMessageIds()): boolean {
    if (ids.length === 0) return false;

    const latestId = ids[ids.length - 1];
    if (lastKnownLatestId !== null && latestId !== lastKnownLatestId) {
      manualSelectedId = latestId;
    }
    lastKnownLatestId = latestId;

    const targetId = manualSelectedId !== null && (ids.includes(manualSelectedId) || deps.isNarrativeMessageId?.(manualSelectedId))
      ? manualSelectedId : latestId;
    const prepared = deps.readPreparedMessage(targetId);
    if (prepared.content === null) return false;

    syncFloorEntries(ids.length > 4 ? ids.slice(-4) : ids);
    controller.activeMessageId = targetId;
    controller.isGenerating = deps.isGenerating();
    rawSource.value = prepared;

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

  function getMirroredInput() {
    if (!mirroredInput?.isConnected) mirroredInput = findHostInput(hostDocument);
    return mirroredInput;
  }

  function mirrorHostDraft(event: Event) {
    const input = getMirroredInput();
    if (input && input === event.target) controller.composerDraft = input.value;
  }

  function unmountFrame() {
    hostWindow.clearTimeout(sendCheck);
    hostDocument.removeEventListener('input', mirrorHostDraft, true);
    hostDocument.removeEventListener('focusin', mirrorHostDraft, true);
    mirroredInput = null;
    if (mountedApp) {
      mountedApp.unmount();
      mountedApp = null;
    }
    stopStyleTarget?.();
    stopStyleTarget = undefined;
    stopImageBindings?.();
    stopImageBindings = undefined;
    if (frame && parking && frame.parentNode !== parking) {
      frame.removeAttribute('id');
      moveFrame(parking, frame);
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
      const enteredFromPhone = deps.getLayoutMode() === 'phone';
      orientation = activateOrientation(hostDocument, hostWindow, enteredFromPhone,
        state => Object.assign(controller, state), fromGesture);
    }
    return orientation;
  }

  function moveFrame(parent: HTMLElement & { moveBefore?(node: Node, before: Node | null): void }, child: HTMLIFrameElement) {
    if (parent.moveBefore && child.isConnected) parent.moveBefore(child, null);
    else parent.append(child);
  }

  function prepareDocument(child: HTMLIFrameElement) {
    const doc = child.contentDocument!;
    if (preparedDocument !== doc) {
      // 直接初始化同源空文档，移动 iframe 会重载的旧 WebView 也能同步挂载。
      doc.open();
      doc.write(documentTemplate);
      doc.close();
      const base = doc.createElement('base');
      base.href = hostDocument.baseURI;
      doc.head.appendChild(base);
      doc.documentElement.dataset.bpLayout = 'desktop';
      doc.documentElement.style.cssText = 'margin:0;padding:0;width:100%;height:100%;overflow:hidden';
      doc.body.style.cssText = 'margin:0;padding:0;width:100%;height:100%;overflow:hidden';
      preparedDocument = doc;
    }
    return doc;
  }

  function warmDocument() {
    if (!frame) {
      parking = hostDocument.createElement('div');
      parking.hidden = true;
      hostDocument.body.append(parking);
      frame = createLeanScriptIframe().attr('title', '天海学园三分全屏战术界面')[0];
      documentTemplate = frame.srcdoc;
      frame.removeAttribute('srcdoc');
      parking.append(frame);
      prepareDocument(frame);
    }
    return frame;
  }

  function ensureMounted() {
    if (mountedApp && frame?.isConnected) return;
    if (mountedApp) unmountFrame();
    hostDocument.getElementById(FULLSCREEN_HOST_ID)?.remove();
    const child = warmDocument();
    const shell = prepareShell(false);
    setFloatingPhoneSuppressed(true);
    controller.composerDraft = getMirroredInput()?.value ?? controller.composerDraft;
    hostDocument.addEventListener('input', mirrorHostDraft, true);
    hostDocument.addEventListener('focusin', mirrorHostDraft, true);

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

    child.id = FULLSCREEN_HOST_ID;
    moveFrame(shell.stage, child);
    const doc = prepareDocument(child);
    shell.attach(child);
    stopImageBindings = bindForkImageCache(child.contentWindow!, hostWindow);
    stopStyleTarget = registerIframeStyleTarget(doc.head, 'desktop').release;
    mountedApp = createApp(FullscreenRootApp)
      .provide('content_renderer_context', rendererData)
      .provide(FULLSCREEN_WORKSPACE_KEY, controller);

    mountedApp.mount(doc.body);
  }

  function sync() {
    if (disposed) return;
    const canMount = enabled && syncDataOnly(gestureIds);
    gestureIds = undefined;
    if (!canMount) {
      if (mountedApp || orientation) unmountFrame();
      return;
    }
    ensureMounted();
  }

  const gestureHook = {
    requestEnter() {
      gestureIds = deps.getNarrativeMessageIds();
      if (gestureIds.length) prepareShell(true);
    },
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
    warmDocument,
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
      gestureIds = undefined;
      hostWindow.clearTimeout(sendCheck);
      if (mountedApp) controller.composerDraft = getMirroredInput()?.value ?? '';
      sync();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      stopPref();
      if (hostWindow[FULLSCREEN_GESTURE_HOOK_KEY] === gestureHook) delete hostWindow[FULLSCREEN_GESTURE_HOOK_KEY];
      stopButtonEvent?.();
      hostWindow.removeEventListener('keydown', onHostKeydown);
      if (mountedApp || orientation) unmountFrame();
      parking?.remove();
      hostDocument.getElementById('baipo-fullscreen-host-lock')?.remove();
    },
  };
}
