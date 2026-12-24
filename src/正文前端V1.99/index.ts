// @no-production-source-map
// @allow-async-chunks
import { shallowReactive } from 'vue';
import RootApp from './RootApp.vue';
import {
  bindForkImageCache,
  disposeForkImagePreloader,
  ensureForkImageManifestReady,
} from './assets/image-preload-runtime';
import { installFloatingPhone, isPhoneGeneration } from './phone/runtime';
import { installFullscreenWorkspace, type FullscreenWorkspaceHandle } from './fullscreen/fullscreen-host';
import { readNarrativeFullscreenPreference, subscribeNarrativeFullscreenPreference } from './fullscreen/fullscreen-mode';
import { installProgressionCleanup } from './progression/retention';
import { installBankRuntime } from './bank/runtime';
import { installAllowanceRuntime } from './money/allowance-runtime';
import { installMoneyRuntime } from './money/runtime';
import { installAmamiStateRuntime } from './state/runtime';
import { readPlayerIdentityId, resolvePlayerIdentityId } from './identity/selection';
import { isOpeningMessageText, mutationTouchesOpeningSlot } from './opening/opening-slot';
import {
  clearInlineCombats,
  discardInlineCombat,
  getInlineCombatMessageIds,
  pruneInlineCombats,
  reconcileInlineCombatIndices,
  refreshInlineCombatPlayers,
} from './battle/inline-session';
import { mutationTouchesBattleSlot } from './battle/battle-slot';
import { disposeStyleSync, registerIframeStyleTarget } from './engine/style-sync';
import { resolveHostDeviceMode, subscribeDeviceModeChanges, type DeviceMode } from './device-mode';
import { RGB_ROLE_OUTPUT_CONTRACT } from './engine/rgb-names';
import {
  DIALOGUE_MAP_DATA_KEY,
  DIALOGUE_MAP_OUTPUT_CONTRACT,
  DIALOGUE_MAP_PROMPT_ID,
  calibrateDialogueMapEntriesForSource,
  createStoredDialogueMap,
  extractDialogueMapFromMessage,
  getCurrentSwipeVariableValue,
  hashDialogueMapSource,
  isDialogueMapCompleteForSource,
  readStoredDialogueMap,
} from './engine/dialogue-map';
import {
  createDialogueMigrationBatch,
  persistDialogueMapToMessageExtra,
  readArchivedDialogueMap,
  readMessageDialogueMapFromExtra,
  unpackDialogueMap,
} from './engine/dialogue-map-store';
import { batchHostSaves, getHostSillyTavernContext, readHostChat } from './state/host-context';
import {
  extractChoiceAnalysis,
  extractChoiceOptions,
  extractContent,
  extractJsonPatchBlocks,
  extractParallelEvents,
  extractThinkingContent,
  getMessageDialogueMapSourceText,
  removeDialogueMapOutsideCot,
  stripCotBlocksForStructure,
  stripGeneratedParagraphLabels,
  stripNarrativeDisplayBlocks,
} from './engine/content-blocks';
import { getNarrativeSlot, mutationTouchesNarrativeSlot } from './engine/content-slot';
import { removeLegacyDisplayRules } from './engine/narrative-display-rule';
import {
  clearScriptMessageDisplays,
  prepareScriptMessageDisplay,
  pruneScriptMessageDisplays,
  releaseScriptMessageDisplay,
} from './engine/message-display';
import {
  areChoiceOptionsEqual,
  areDialogueMapsEqual,
  areParallelEventsEqual,
  areStringArraysEqual,
} from './engine/content-equality';
import {
  createRendererHost,
  getMessageElementFromNode,
  getMessageIdFromElement,
  hasHiddenContentForRenderer,
  hideDisplayedContentForRenderer,
  installRendererHostAutoResize,
  isInternalRendererMutation,
  isNodeConnectedToItsDocument,
  isRenderableMessageElement,
  mutationTouchesMessageList,
  placeRendererHostInContentSlot,
  removeRendererHosts,
  restoreHiddenContent,
  setHiddenContentVisibleForRenderer,
  setRendererHostMinimized,
} from './engine/renderer-host';
import type { RendererState } from './engine/renderer-host';
import {
  SECOND_USER_STORY_LEGACY_PROMPT_IDS,
  SECOND_USER_STORY_SOURCE_MESSAGE_ID,
  buildSecondUserStoryInput,
  isBattleLogStoryMessage,
  resolveSecondUserStoryGenerationMessage,
  usesSecondUserStoryInput,
} from './engine/second-user-story-prompt';
import { readCanonicalUserVariableName } from './engine/tavern-variable-runtime';
import type { DialogueMapEntry } from './types/narrative';
import type { ChoiceOption, ContentRendererContext, ParallelEvent } from './types/content-renderer';
import './baipo-narrative-embed.css';

const VARIABLE_REFRESH_POLL_INTERVAL_MS = 1500;
const MAX_RENDERED_AI_MESSAGE_COUNT = 3;
const AI_MESSAGE_SELECTOR = ".mes[is_user='false'][is_system='false']";
let inlineLayoutMode = resolveHostDeviceMode(window);
function resolveRendererLayoutMode() {
  return readNarrativeFullscreenPreference(window) ? inlineLayoutMode : resolveHostDeviceMode(window);
}

function errorCatched<T extends unknown[], U>(fn: (...args: T) => U): (...args: T) => U | undefined {
  return (...args: T) => {
    try {
      const result = fn(...args);
      if (result instanceof Promise) {
        void result.catch(error => console.error('[content-chat-renderer]', error));
      }
      return result;
    } catch (error) {
      console.error('[content-chat-renderer]', error);
      return undefined;
    }
  };
}

const states = new Map<number, RendererState>();
const openingEligibilityCache = new Map<number, { raw: string; isOpening: boolean }>();
const fullscreenNarrativeCache = new Map<number, { raw: string; swipeId: number; eligible: boolean }>();
const dialogueMapMemoryCache = new Map<number, ReturnType<typeof createStoredDialogueMap>>();
const dialogueMapArchivePending = new Set<string>();
const preparedMessageCache = new Map<
  number,
  { source: string; swipeId: number; value: ReturnType<typeof prepareRendererMessage> }
>();
interface FloorSnapshot {
  elements: Map<number, HTMLElement>;
  recent: Set<number>;
  allowed: Set<number>;
}
let floorSnapshot: FloorSnapshot | undefined;
let renderQueue: ReturnType<typeof createRenderQueue>;
let chatRevision = 0;
const pendingDialogueMigrations = new Set<number>();
let dialogueMigrationTimer: number | undefined;
let progressionCleanup: ReturnType<typeof installProgressionCleanup>;
const postVariableRevisionTimers = new Map<string, number[]>();
const stopList: Array<() => void> = [];
let hasStopped = false;
let generationStartIndex: number | null = null;
let rendererChatId = SillyTavern.getCurrentChatId();
let chatObserver: MutationObserver | null = null;
let dialogueMapPromptInjection: { uninject: () => void } | null = null;
let fullscreenWorkspace: FullscreenWorkspaceHandle | null = null;
let refreshTimer: number | undefined;

function clearPostVariableRevisionTimers(key?: string) {
  if (key !== undefined) {
    const timers = postVariableRevisionTimers.get(key);
    if (timers !== undefined) {
      timers.forEach(timerId => window.clearTimeout(timerId));
      postVariableRevisionTimers.delete(key);
    }
    return;
  }
  postVariableRevisionTimers.forEach(timers => timers.forEach(timerId => window.clearTimeout(timerId)));
  postVariableRevisionTimers.clear();
}

type OpeningRendererModule = typeof import('./opening/opening-renderer');
type BattleRendererModule = typeof import('./battle/battle-renderer');
let openingRendererModule: OpeningRendererModule | null = null;
let openingRendererPromise: Promise<OpeningRendererModule> | null = null;
let battleRendererModule: BattleRendererModule | null = null;
let battleRendererPromise: Promise<BattleRendererModule> | null = null;

function loadOpeningRendererModule(): Promise<OpeningRendererModule> {
  if (openingRendererModule) return Promise.resolve(openingRendererModule);
  openingRendererPromise ??= import(/* webpackChunkName: "opening-renderer" */ './opening/opening-renderer').then(
    mod => {
      openingRendererModule = mod;
      return mod;
    },
    error => {
      openingRendererPromise = null;
      throw error;
    },
  );
  return openingRendererPromise;
}

function loadBattleRendererModule(): Promise<BattleRendererModule> {
  if (battleRendererModule) return Promise.resolve(battleRendererModule);
  battleRendererPromise ??= import(/* webpackChunkName: "battle-renderer" */ './battle/battle-renderer').then(
    mod => {
      battleRendererModule = mod;
      return mod;
    },
    error => {
      battleRendererPromise = null;
      throw error;
    },
  );
  return battleRendererPromise;
}

function destroyOpeningRenderer(messageId: number) {
  openingRendererModule?.destroyOpeningRenderer(messageId);
}
function destroyAllOpeningRenderers() {
  openingRendererModule?.destroyAllOpeningRenderers();
}
function pruneOpeningRenderers(allowedMessageIds: Set<number>) {
  openingRendererModule?.pruneOpeningRenderers(allowedMessageIds);
}
function renderOpeningMessage(messageId: number, mesText: HTMLElement, source: string, swipeId: number) {
  if (openingRendererModule) {
    openingRendererModule.renderOpeningMessage(messageId, mesText, source, swipeId);
    return;
  }
  void loadOpeningRendererModule()
    .then(mod => {
      if (!hasStopped && mesText.isConnected) mod.renderOpeningMessage(messageId, mesText, source, swipeId);
    })
    .catch(error => console.error('[content-chat-renderer] failed to load opening renderer', error));
}

function destroyBattleRenderer(messageId: number) {
  battleRendererModule?.destroyBattleRenderer(messageId);
}
function destroyAllBattleRenderers() {
  battleRendererModule?.destroyAllBattleRenderers();
}
function pruneBattleRenderers(allowedMessageIds: Set<number>) {
  battleRendererModule?.pruneBattleRenderers(allowedMessageIds);
}
function renderBattleMessage(messageId: number, mesText: HTMLElement, source: string, swipeId: number) {
  if (battleRendererModule) {
    battleRendererModule.renderBattleMessage(messageId, mesText, source, swipeId);
    return;
  }
  void loadBattleRendererModule()
    .then(mod => {
      if (!hasStopped && mesText.isConnected) mod.renderBattleMessage(messageId, mesText, source, swipeId);
    })
    .catch(error => console.error('[content-chat-renderer] failed to load battle renderer', error));
}

type LegacyStoryPromptHost = typeof globalThis & {
  __bpSecondUserStoryPromptRuntimeV1?: { injection: { uninject: () => void } };
};

type TavernHelperRuntime = {
  injectPrompts?: typeof injectPrompts;
  uninjectPrompts?: typeof uninjectPrompts;
  getChatMessages?: typeof getChatMessages;
  getVariables?: typeof getVariables;
  setChatMessages?: typeof setChatMessages;
};

function getTavernHelperRuntime(): TavernHelperRuntime {
  return (globalThis as typeof globalThis & { TavernHelper?: TavernHelperRuntime }).TavernHelper ?? {};
}

function getInjectPromptsRuntime() {
  if (typeof injectPrompts === 'function') {
    return injectPrompts;
  }

  return getTavernHelperRuntime().injectPrompts;
}

function getUninjectPromptsRuntime() {
  if (typeof uninjectPrompts === 'function') {
    return uninjectPrompts;
  }

  return getTavernHelperRuntime().uninjectPrompts;
}

function getLegacyStoryPromptHost(): LegacyStoryPromptHost {
  try {
    if (typeof window !== 'undefined' && window.parent !== window) {
      const parent = window.parent as unknown as LegacyStoryPromptHost;
      if (parent.__bpSecondUserStoryPromptRuntimeV1) return parent;
    }
  } catch {
    // 跨域预览只能清理当前窗口保存的句柄。
  }

  return globalThis as LegacyStoryPromptHost;
}

function getSetChatMessagesRuntime() {
  if (typeof setChatMessages === 'function') {
    return setChatMessages;
  }

  return getTavernHelperRuntime().setChatMessages;
}

function getChatMessagesRuntime() {
  if (typeof getChatMessages === 'function') {
    return getChatMessages;
  }

  return getTavernHelperRuntime().getChatMessages;
}

function getVariablesRuntime() {
  if (typeof getVariables === 'function') {
    return getVariables;
  }

  return getTavernHelperRuntime().getVariables;
}

function getMessageVariableValue(messageId: number, key: string) {
  const readVariables = getVariablesRuntime();
  if (typeof readVariables !== 'function') {
    return undefined;
  }

  try {
    return readVariables({ type: 'message', message_id: messageId })?.[key];
  } catch (error) {
    console.warn(`[content-chat-renderer] failed to read message variables for message ${messageId}`, error);
    return undefined;
  }
}

function destroyState(messageId: number) {
  states.get(messageId)?.destroy();
}

function updateRendererStateData(
  state: RendererState,
  content: string,
  thinkingContent: string,
  parallelEvents: ParallelEvent[],
  choiceOptions: ChoiceOption[],
  choiceAnalysis: string,
  jsonPatchBlocks: string[],
  duringStreaming: boolean,
  dialogueMap: DialogueMapEntry[],
) {
  if (state.data.content !== content) {
    state.data.content = content;
  }

  if (state.data.thinking_content !== thinkingContent) {
    state.data.thinking_content = thinkingContent;
  }

  if (!areParallelEventsEqual(state.data.parallel_events, parallelEvents)) {
    state.data.parallel_events = parallelEvents;
  }

  if (!areChoiceOptionsEqual(state.data.choice_options, choiceOptions)) {
    state.data.choice_options = choiceOptions;
  }
  if (state.data.choice_analysis !== choiceAnalysis) {
    state.data.choice_analysis = choiceAnalysis;
  }

  if (!areStringArraysEqual(state.data.json_patch_blocks, jsonPatchBlocks)) {
    state.data.json_patch_blocks = jsonPatchBlocks;
  }

  if (state.data.during_streaming !== duringStreaming) {
    state.data.during_streaming = duringStreaming;
  }

  state.data.dialogue_map = dialogueMap;
}

function bumpRendererVariableRevision(messageId?: number) {
  states.forEach((state, stateMessageId) => {
    if (messageId !== undefined && stateMessageId !== messageId) {
      return;
    }

    state.data.variable_revision += 1;
  });
  fullscreenWorkspace?.bumpVariableRevision(messageId);
}

function setVariableRefreshNeededForRenderer(messageId: number, needed: boolean) {
  const state = states.get(messageId);
  if (state !== undefined && state.data.variable_refresh_needed !== needed) {
    state.data.variable_refresh_needed = needed;
    syncVariableRefreshTimer();
  }
}

function syncVariableRefreshTimer() {
  const latest = states.get(SillyTavern.chat.length - 1);
  if (hasStopped || generationStartIndex !== null || !latest?.data.variable_refresh_needed ||
      latest.host.ownerDocument.hidden) {
    if (refreshTimer !== undefined) window.clearInterval(refreshTimer);
    refreshTimer = undefined;
    return;
  }
  refreshTimer ??= window.setInterval(() => {
    const id = SillyTavern.chat.length - 1;
    if (states.get(id)?.data.variable_refresh_needed) scheduleVariableRevisionBump(id);
    else syncVariableRefreshTimer();
  }, VARIABLE_REFRESH_POLL_INTERVAL_MS);
}

function scheduleVariableRevisionBump(messageId?: number) {
  renderQueue.variables(messageId);
}

const lastVariableFingerprints = new Map<number, string>();

function readVariableFingerprint(messageId: number): string {
  try {
    const row = SillyTavern.chat[messageId];
    const readVariables = getVariablesRuntime();
    const vars = row?.variables?.[row.swipe_id ?? 0] ??
      (typeof readVariables === 'function' ? readVariables({ type: 'message', message_id: messageId }) : null);
    const stat = vars?.stat_data;
    if (!stat || typeof stat !== 'object') return '';
    const base = stat.角色基础;
    const identity = Array.isArray(base?.身份) ? base.身份[0] : base?.身份;
    const time = stat.时间系统;
    const rel = stat.关系系统;
    return JSON.stringify([
      base?._姓名,
      base?.姓名,
      base?.性别,
      base?.身份,
      base?._等级,
      base?.等级,
      time?.日期,
      time?.时间,
      time?.当前地点,
      stat.位置系统?.地点名称,
      stat.地点,
      stat.当前地点,
      stat.物品系统?._天海信用点,
      rel ? Object.keys(rel).length : 0,
      resolvePlayerIdentityId(vars!, String(identity ?? '').trim() || !readVariables ? {} : readVariables({ type: 'chat' })),
    ]);
  } catch {
    return String(Date.now());
  }
}

function bumpIfVariablesChanged(messageId?: number) {
  let anyChanged = false;
  states.forEach((_state, stateMessageId) => {
    if (messageId !== undefined && stateMessageId !== messageId) return;
    const nextFp = readVariableFingerprint(stateMessageId);
    if (lastVariableFingerprints.get(stateMessageId) !== nextFp) {
      lastVariableFingerprints.set(stateMessageId, nextFp);
      scheduleVariableRevisionBump(stateMessageId);
      anyChanged = true;
    }
  });
  return anyChanged;
}

function schedulePostVariableRevisionBump(messageId?: number) {
  const key = messageId === undefined ? 'all' : String(messageId);
  clearPostVariableRevisionTimers(key);
  const timers = [0, 250, 900].map((delay, idx) =>
    window.setTimeout(() => {
      if (idx === 2) postVariableRevisionTimers.delete(key);
      if (hasStopped) return;
      if (idx === 0) {
        states.forEach((_state, id) => {
          if (messageId === undefined || id === messageId) {
            lastVariableFingerprints.set(id, readVariableFingerprint(id));
          }
        });
        scheduleVariableRevisionBump(messageId);
        refreshInlineCombatPlayers(messageId);
      } else if (bumpIfVariablesChanged(messageId)) {
        refreshInlineCombatPlayers(messageId);
      }
    }, delay),
  );
  postVariableRevisionTimers.set(key, timers);
}

function isMessageEditing($messageElement: JQuery<HTMLElement>) {
  return $messageElement.find('#curEditTextarea').length > 0;
}

function prepareRendererMessage(
  messageId: number,
  message: string,
  chatMessage: ChatMessage | undefined,
  structureMessage = stripCotBlocksForStructure(message),
) {
  const extractedDialogueMap = extractDialogueMapFromMessage(structureMessage);
  const cleanedMessage = extractedDialogueMap.cleanedMessage;
  const sourceText = getMessageDialogueMapSourceText(cleanedMessage);
  const renderExtractedDialogueMap = calibrateDialogueMapEntriesForSource(extractedDialogueMap.entries, sourceText);
  const hasCompleteExtractedDialogueMap = isDialogueMapCompleteForSource(extractedDialogueMap.entries, sourceText);
  const extractedStoredMap =
    extractedDialogueMap.found && extractedDialogueMap.entries.length > 0
      ? createStoredDialogueMap(extractedDialogueMap.entries, sourceText)
      : null;

  const hostChatMessage = readHostChat()?.[messageId] ?? SillyTavern.chat?.[messageId];
  const swipeId = hostChatMessage?.swipe_id ?? 0;
  const extraDialogueMapValue = unpackDialogueMap(
    readMessageDialogueMapFromExtra(hostChatMessage, swipeId) ?? readMessageDialogueMapFromExtra(chatMessage, swipeId),
  );
  const helperDialogueMapValue = chatMessage?.data?.[DIALOGUE_MAP_DATA_KEY];
  const helperSwipeDialogueMapValue = getCurrentSwipeVariableValue(chatMessage, DIALOGUE_MAP_DATA_KEY);
  const swipeDialogueMapValue = getCurrentSwipeVariableValue(hostChatMessage, DIALOGUE_MAP_DATA_KEY);
  const mergedMessageDialogueMapValue = hostChatMessage?.variables === undefined
    ? getMessageVariableValue(messageId, DIALOGUE_MAP_DATA_KEY) : undefined;
  const hasLegacyVariableMap =
    helperDialogueMapValue !== undefined ||
    helperSwipeDialogueMapValue !== undefined ||
    swipeDialogueMapValue !== undefined ||
    mergedMessageDialogueMapValue !== undefined;

  const storedDialogueMap =
    readStoredDialogueMap(extraDialogueMapValue, sourceText, true) ??
    readStoredDialogueMap(dialogueMapMemoryCache.get(messageId), sourceText) ??
    readStoredDialogueMap(unpackDialogueMap(helperSwipeDialogueMapValue), sourceText, true) ??
    readStoredDialogueMap(unpackDialogueMap(swipeDialogueMapValue), sourceText, true) ??
    readStoredDialogueMap(unpackDialogueMap(mergedMessageDialogueMapValue), sourceText, true) ??
    readStoredDialogueMap(unpackDialogueMap(helperDialogueMapValue), sourceText, true);

  const normalizedStoredDialogueMap =
    storedDialogueMap === null ? null : createStoredDialogueMap(storedDialogueMap.entries, sourceText);
  if (normalizedStoredDialogueMap !== null) {
    dialogueMapMemoryCache.set(messageId, normalizedStoredDialogueMap);
  } else if (!extractedDialogueMap.found && sourceText.length > 0) {
    const sourceHash = hashDialogueMapSource(sourceText);
    const pendingKey = `${messageId}:${swipeId}:${sourceHash}`;
    if (!dialogueMapArchivePending.has(pendingKey)) {
      dialogueMapArchivePending.add(pendingKey);
      const revision = chatRevision;
      const raw = hostChatMessage?.mes;
      void readArchivedDialogueMap(sourceHash)
        .then(archived => {
          const valid = archived ? readStoredDialogueMap(archived, sourceText, true) : null;
          if (!valid || hasStopped || revision !== chatRevision) return;
          const live = readHostChat()?.[messageId] ?? SillyTavern.chat?.[messageId];
          if (live !== hostChatMessage || live?.mes !== raw || (live?.swipe_id ?? 0) !== swipeId) {
            dialogueMapArchivePending.delete(pendingKey);
            return;
          }
          dialogueMapMemoryCache.set(messageId, createStoredDialogueMap(valid.entries, sourceText));
          preparedMessageCache.delete(messageId);
          queueObservedMessageRender(messageId);
        })
        .catch(error => console.warn('[台词归档] 读取失败', error))
        .finally(() => {
          if (revision === chatRevision) dialogueMapArchivePending.delete(pendingKey);
        });
    }
  }

  const renderStoredDialogueMap =
    normalizedStoredDialogueMap === null
      ? []
      : calibrateDialogueMapEntriesForSource(normalizedStoredDialogueMap.entries, sourceText);
  const dialogueMap = extractedDialogueMap.found ? renderExtractedDialogueMap : renderStoredDialogueMap;
  if (extractedDialogueMap.found && !hasCompleteExtractedDialogueMap) {
    console.warn(
      `[content-chat-renderer] incomplete dialogue_map for message ${messageId}; available P entries retained`,
    );
  }
  if (!extractedDialogueMap.found && storedDialogueMap === null && (extraDialogueMapValue !== null || hasLegacyVariableMap)) {
    console.warn(`[content-chat-renderer] cached dialogue_map rejected for message ${messageId}`);
  }

  const messageWithoutDialogueMap = extractedDialogueMap.found ? removeDialogueMapOutsideCot(message) : undefined;
  const shouldPersistExtracted =
    (hostChatMessage !== undefined || chatMessage !== undefined) &&
    extractedDialogueMap.found &&
    (extractedStoredMap !== null || messageWithoutDialogueMap !== message);
  const shouldMigrateLegacyToExtra =
    !extractedDialogueMap.found &&
    hasLegacyVariableMap &&
    normalizedStoredDialogueMap !== null &&
    extraDialogueMapValue === null;

  if (shouldPersistExtracted || shouldMigrateLegacyToExtra) {
    const mapToSave = shouldPersistExtracted ? extractedStoredMap : normalizedStoredDialogueMap;
    if (mapToSave !== null) {
      dialogueMapMemoryCache.set(messageId, mapToSave);
    }
    // 写入 message.extra（绝不触碰 message.variables），避免与 MVU / 账本写盘产生覆盖竞态。
    const savedDirectly = persistDialogueMapToMessageExtra(
      messageId,
      mapToSave,
      messageWithoutDialogueMap,
      swipeId,
    );
    if (!savedDirectly && messageWithoutDialogueMap !== undefined && messageWithoutDialogueMap !== message) {
      const setMessages = getSetChatMessagesRuntime();
      if (typeof setMessages === 'function') {
        // 隔离测试环境无宿主 chat 时仅更新正文文本，不传 data 以保护楼层变量。
        void setMessages([{ message_id: messageId, message: messageWithoutDialogueMap }], {
          refresh: 'none',
        }).catch(error => {
          console.warn('[content-chat-renderer] failed to strip dialogue_map tags', error);
        });
      }
    }
  }

  const extractedContent = extractContent(cleanedMessage);

  return {
    content:
      extractedContent === null ? null : stripGeneratedParagraphLabels(stripNarrativeDisplayBlocks(extractedContent)),
    thinkingContent: extractThinkingContent(message),
    parallelEvents: extractParallelEvents(cleanedMessage),
    choiceOptions: extractChoiceOptions(cleanedMessage),
    choiceAnalysis: extractChoiceAnalysis(cleanedMessage),
    jsonPatchBlocks: extractJsonPatchBlocks(cleanedMessage),
    dialogueMap,
  };
}

function readPreparedRendererMessage(messageId: number, chatMessage?: ChatMessage, structure?: string) {
  pendingDialogueMigrations.delete(messageId);
  const row = SillyTavern.chat[messageId];
  if (row?.mes == null) chatMessage ??= getChatMessages(messageId)[0];
  const source = row?.mes ?? chatMessage?.message ?? '';
  const swipeId = row?.swipe_id ?? 0;
  const cached = preparedMessageCache.get(messageId);
  if (cached?.source === source && cached.swipeId === swipeId) return cached.value;
  const value = prepareRendererMessage(messageId, source, chatMessage, structure);
  const displayed = states.get(messageId)?.data.dialogue_map;
  if (displayed && areDialogueMapsEqual(displayed, value.dialogueMap)) value.dialogueMap = displayed;
  preparedMessageCache.set(messageId, { source: row?.mes ?? source, swipeId, value });
  return value;
}

function isFightMessageText(message: string) {
  return /<fight\b[^>]*>|<\/fight>/i.test(message);
}

function isFightGenerationContext() {
  const latestMessage = getChatMessagesRuntime()?.(-1)[0]?.message ?? '';
  return isFightMessageText(latestMessage);
}

function installDialogueMapPromptInjection() {
  const inject = getInjectPromptsRuntime();
  if (typeof inject !== 'function') {
    return;
  }

  dialogueMapPromptInjection?.uninject();
  dialogueMapPromptInjection = inject([
    {
      id: DIALOGUE_MAP_PROMPT_ID,
      position: 'in_chat',
      depth: 0,
      role: 'system',
      content: `${DIALOGUE_MAP_OUTPUT_CONTRACT}\n\n${RGB_ROLE_OUTPUT_CONTRACT}`,
      should_scan: false,
      filter: () => !isFightGenerationContext() && !isPhoneGeneration(),
    },
  ]);
}

function uninstallDialogueMapPromptInjection() {
  dialogueMapPromptInjection?.uninject();
  dialogueMapPromptInjection = null;
}

function getChatHistoryForSecondUserStoryInput() {
  const getMessages = getChatMessagesRuntime();
  if (typeof getMessages !== 'function') {
    return [];
  }

  try {
    return getMessages('0-{{lastMessageId}}', { hide_state: 'all' }) as ChatMessage[];
  } catch (error) {
    console.warn('[content-chat-renderer] failed to read chat history for the identity story input', error);
    return [];
  }
}

function clearLegacySecondUserStoryPrompts() {
  const runtimeHost = getLegacyStoryPromptHost();
  runtimeHost.__bpSecondUserStoryPromptRuntimeV1?.injection.uninject();
  delete runtimeHost.__bpSecondUserStoryPromptRuntimeV1;
  getUninjectPromptsRuntime()?.([...SECOND_USER_STORY_LEGACY_PROMPT_IDS]);
}

async function appendSecondUserStoryInput(sourceUserMessage: {
  message_id: number;
  message?: string;
  extra?: Record<string, unknown>;
}) {
  const messageId = sourceUserMessage.message_id;
  if (isBattleLogStoryMessage(sourceUserMessage) || isBattleLogStoryMessage(SillyTavern.chat[messageId])) return;
  const identityId = readPlayerIdentityId(messageId);
  if (!usesSecondUserStoryInput(identityId)) return;
  const chatId = SillyTavern.getCurrentChatId();
  const originalText = SillyTavern.chat[messageId]?.mes;
  const message = await buildSecondUserStoryInput(
    sourceUserMessage.message ?? '',
    readCanonicalUserVariableName(messageId, 0),
    identityId,
  );
  if (message === null) return;
  if (SillyTavern.getCurrentChatId() !== chatId || SillyTavern.chat[messageId]?.mes !== originalText) return;
  const setMessages = getSetChatMessagesRuntime();
  if (typeof setMessages !== 'function') return;
  await setMessages([{ message_id: messageId, message }], { refresh: 'affected' });
}

function syncSecondUserStoryInputForChat() {
  const getMessages = getChatMessagesRuntime();
  if (typeof getMessages !== 'function') return;
  let sourceUserMessage: ChatMessage | undefined;
  try {
    const candidates = getMessages(SECOND_USER_STORY_SOURCE_MESSAGE_ID, { hide_state: 'all' }) as ChatMessage[];
    sourceUserMessage = candidates.find(
      message =>
        message.message_id === SECOND_USER_STORY_SOURCE_MESSAGE_ID &&
        message.role === 'user' &&
        !message.is_hidden &&
        !isBattleLogStoryMessage(message),
    );
  } catch {
    return;
  }
  if (sourceUserMessage) {
    void appendSecondUserStoryInput(sourceUserMessage).catch(error => {
      console.warn('[content-chat-renderer] failed to append the identity story to user input', error);
    });
  }
}

function isCurrentRendererRuntimeConnected() {
  if (hasStopped) {
    return false;
  }

  try {
    return window.frameElement === null || window.frameElement.isConnected;
  } catch {
    return true;
  }
}

const scheduleSecondUserStoryInputSync = _.debounce(() => {
  if (isCurrentRendererRuntimeConnected()) {
    syncSecondUserStoryInputForChat();
  }
}, 0);

function syncSecondUserStoryInputForGeneration(type: string, dryRun: boolean) {
  const generationType = String(type ?? '')
    .trim()
    .toLowerCase();
  if (dryRun || generationType === 'quiet' || generationType === 'impersonate' || isPhoneGeneration()) return;
  const chat = SillyTavern.chat;
  if (Array.isArray(chat) && chat.length > SECOND_USER_STORY_SOURCE_MESSAGE_ID + 2) {
    const tail = chat[chat.length - 1];
    if (tail && !tail.is_system) return;
  }
  const sourceUserMessage = resolveSecondUserStoryGenerationMessage(getChatHistoryForSecondUserStoryInput());
  return sourceUserMessage ? appendSecondUserStoryInput(sourceUserMessage) : undefined;
}

function destroyEditedMessageStates() {
  $('#chat')
    .find('#curEditTextarea')
    .closest('.mes')
    .each((_index, node) => {
      const messageId = Number($(node).attr('mesid') ?? 'NaN');
      if (!Number.isNaN(messageId)) {
        destroyState(messageId);
        destroyBattleRenderer(messageId);
        destroyOpeningRenderer(messageId);
      }
    });
}

function getAiMessageElements() {
  return $('#chat').children(AI_MESSAGE_SELECTOR).toArray() as HTMLElement[];
}

function getMessageIdFromAiElement(element: HTMLElement) {
  return Number(element.getAttribute('mesid') ?? 'NaN');
}

function getGeneratingMessageId(): number | null {
  const { chat, streamingProcessor } = SillyTavern;
  const streamingId = streamingProcessor?.messageId;
  if (
    typeof streamingId === 'number' &&
    streamingId >= (generationStartIndex ?? 0) &&
    !streamingProcessor.isStopped &&
    !streamingProcessor.isFinished &&
    !isPhoneGeneration()
  ) {
    return streamingId;
  }

  if (generationStartIndex === null || chat.length <= generationStartIndex) return null;
  const messageId = chat.length - 1;
  const message = chat[messageId];
  return message.is_user || message.is_system ? null : messageId;
}

const INLINE_DIALOGUE_MARKERS = /<(?:台词\d+\b|dialogue_map\b)|<\/(?:content|maintext)>\s*\[/i;

function isOpeningFloor(messageId: number) {
  const raw = SillyTavern.chat[messageId]?.mes ?? '';
  const cached = openingEligibilityCache.get(messageId);
  if (cached?.raw === raw) return cached.isOpening;
  const isOpening = raw.includes('【【】】') && isOpeningMessageText(stripCotBlocksForStructure(raw));
  openingEligibilityCache.set(messageId, { raw, isOpening });
  if (!isOpening && INLINE_DIALOGUE_MARKERS.test(raw)) {
    pendingDialogueMigrations.add(messageId);
  }
  return isOpening;
}

function readFloorSnapshot(generatingId: number | null): FloorSnapshot {
  const elements = new Map<number, HTMLElement>();
  const completed: number[] = [];
  for (const element of getAiMessageElements()) {
    const id = getMessageIdFromAiElement(element);
    if (!SillyTavern.chat[id]) continue;
    elements.set(id, element);
    if (id !== generatingId) completed.push(id);
  }
  const recent = new Set(completed.slice(-MAX_RENDERED_AI_MESSAGE_COUNT));
  if (generatingId !== null && elements.has(generatingId)) recent.add(generatingId);
  const allowed = new Set(recent);
  for (const id of getInlineCombatMessageIds()) if (elements.has(id)) allowed.add(id);
  for (const id of elements.keys()) if (id !== generatingId && isOpeningFloor(id)) allowed.add(id);
  return { elements, recent, allowed };
}

function removeRendererForMessage(messageId: number) {
  preparedMessageCache.delete(messageId);
  destroyState(messageId);
  destroyBattleRenderer(messageId);
  destroyOpeningRenderer(messageId);

  const $messageElement = $(`.mes[mesid='${messageId}']`) as JQuery<HTMLElement>;
  const mesText = $messageElement.find('.mes_text').first()[0];
  if (mesText !== undefined) {
    restoreHiddenContent(messageId, mesText);
  }
  if ($messageElement.length > 0) {
    removeRendererHosts($messageElement, messageId);
  }
  releaseScriptMessageDisplay(messageId);
}

function pruneRenderersToLatestAiMessages(allowedMessageIds: Set<number>) {
  pruneBattleRenderers(allowedMessageIds);
  pruneOpeningRenderers(allowedMessageIds);
  states.forEach((_state, messageId) => {
    if (!allowedMessageIds.has(messageId)) {
      removeRendererForMessage(messageId);
    }
  });

  const chatElement = $('#chat')[0];
  if (chatElement !== undefined) {
    const orphanIds = new Set<number>();
    chatElement
      .querySelectorAll<HTMLElement>('iframe[id^="baipo-content-renderer-"], [data-baipo-content-renderer-hidden]')
      .forEach(node => {
        const messageId = getMessageIdFromElement(getMessageElementFromNode(node));
        if (!Number.isNaN(messageId) && !allowedMessageIds.has(messageId)) {
          orphanIds.add(messageId);
        }
      });
    orphanIds.forEach(removeRendererForMessage);
  }
  pruneScriptMessageDisplays(allowedMessageIds);
}

function setOriginalContentVisibleForRenderer(messageId: number, visible: boolean) {
  const state = states.get(messageId);
  if (state === undefined || state.originalContentVisible === visible || !isNodeConnectedToItsDocument(state.mesText)) {
    return;
  }

  state.originalContentVisible = visible;
  setHiddenContentVisibleForRenderer(messageId, state.mesText, visible);
  setRendererHostMinimized(state, visible);
}

function renderOneMessage(messageId: number, element: HTMLElement, layoutMode: DeviceMode) {
  const $messageElement = $(element);
  const $mesText = $messageElement.find('.mes_text').first() as JQuery<HTMLElement>;
  const mesText = $mesText[0];
  const existingState = states.get(messageId);

  if (isMessageEditing($messageElement)) {
    if (mesText !== undefined) {
      restoreHiddenContent(messageId, mesText);
    }
    destroyState(messageId);
    destroyBattleRenderer(messageId);
    destroyOpeningRenderer(messageId);
    removeRendererHosts($messageElement, messageId);
    releaseScriptMessageDisplay(messageId, false);
    return;
  }

  const row = SillyTavern.chat[messageId];
  const chatMessage = row?.mes == null ? getChatMessages(messageId)[0] : undefined;
  const rawMessage = row?.mes ?? chatMessage?.message ?? '';
  const swipeId = row?.swipe_id ?? 0;
  const structure = stripCotBlocksForStructure(rawMessage);
  // 先迁出行内标记，显示副本与宿主使用同一份正文，下一次生成时可保留当前阅读位置。
  const migrated = mesText && INLINE_DIALOGUE_MARKERS.test(structure) && /<\/(?:content|maintext)\s*>/i.test(structure)
    ? readPreparedRendererMessage(messageId, chatMessage, structure)
    : undefined;
  if (mesText !== undefined) {
    prepareScriptMessageDisplay(messageId, mesText, row?.mes ?? rawMessage, swipeId);
  }
  if (mesText !== undefined && isOpeningMessageText(structure)) {
    renderOpeningMessage(messageId, mesText, rawMessage, swipeId);
  } else {
    destroyOpeningRenderer(messageId);
  }
  if (mesText !== undefined && isFightMessageText(structure)) {
    renderBattleMessage(messageId, mesText, rawMessage, swipeId);
  } else {
    destroyBattleRenderer(messageId);
  }

  if (mesText === undefined || getNarrativeSlot(mesText) === null) {
    if (mesText !== undefined) {
      restoreHiddenContent(messageId, mesText);
    }
    destroyState(messageId);
    removeRendererHosts($messageElement, messageId);
    return;
  }

  const preparedMessage = migrated ?? readPreparedRendererMessage(messageId, chatMessage, structure);
  const content = preparedMessage.content;
  if (content === null) {
    destroyState(messageId);
    return;
  }

  if (existingState !== undefined && existingState.layoutMode !== layoutMode) {
    destroyState(messageId);
  } else if (existingState !== undefined) {
    if (isNodeConnectedToItsDocument(existingState.host) && mesText.contains(existingState.host)) {
      const shouldRefreshHiddenContent =
        existingState.mesText !== mesText || !hasHiddenContentForRenderer(messageId, mesText);
      if (shouldRefreshHiddenContent) {
        if (!hideDisplayedContentForRenderer(messageId, mesText)) return;
        existingState.mesText = mesText;
        setHiddenContentVisibleForRenderer(messageId, mesText, existingState.originalContentVisible);
      }
      updateRendererStateData(
        existingState,
        content,
        preparedMessage.thinkingContent,
        preparedMessage.parallelEvents,
        preparedMessage.choiceOptions,
        preparedMessage.choiceAnalysis,
        preparedMessage.jsonPatchBlocks,
        false,
        preparedMessage.dialogueMap,
      );
      return;
    }

    destroyState(messageId);
  }

  removeRendererHosts($messageElement, messageId);

  if (!hideDisplayedContentForRenderer(messageId, mesText)) return;

  const $host = createRendererHost(messageId, layoutMode);

  const data = shallowReactive<ContentRendererContext>({
    layout_mode: layoutMode,
    message_id: messageId,
    content,
    thinking_content: preparedMessage.thinkingContent,
    parallel_events: preparedMessage.parallelEvents,
    choice_options: preparedMessage.choiceOptions,
    choice_analysis: preparedMessage.choiceAnalysis,
    json_patch_blocks: preparedMessage.jsonPatchBlocks,
    during_streaming: false,
    dialogue_map: preparedMessage.dialogueMap,
    variable_revision: 0,
    variable_refresh_needed: false,
    set_original_content_visible: visible => setOriginalContentVisibleForRenderer(messageId, visible),
    set_variable_refresh_needed: needed => setVariableRefreshNeededForRenderer(messageId, needed),
  });

  let styles: ReturnType<typeof registerIframeStyleTarget> | undefined;
  const app = createApp(RootApp, { onReady: () => styles!.ready.then(scheduleBackgroundStartup) })
    .provide('content_renderer_context', data);
  let stopImageBindings: (() => void) | undefined;
  $host.on('load', function (this: HTMLIFrameElement) {
    stopImageBindings = bindForkImageCache(this.contentWindow!);
    this.contentDocument!.documentElement.dataset.bpLayout = layoutMode;
    styles = registerIframeStyleTarget(this.contentDocument!.head, layoutMode);
    app.mount(this.contentDocument!.body);
    const state = states.get(messageId);
    if (state !== undefined) {
      installRendererHostAutoResize(state);
    }
  });

  states.set(messageId, {
    app,
    data,
    host: $host[0],
    layoutMode,
    mesText,
    originalContentVisible: false,
    resizeObserver: null,
    resizeFrame: null,
    destroy: () => {
      const state = states.get(messageId);
      state?.resizeObserver?.disconnect();
      if (state?.resizeFrame !== null && state?.resizeFrame !== undefined) {
        window.cancelAnimationFrame(state.resizeFrame);
      }
      app.unmount();
      styles?.release();
      stopImageBindings?.();
      if (state !== undefined && isNodeConnectedToItsDocument(state.mesText)) {
        restoreHiddenContent(messageId, state.mesText);
      }
      if (isNodeConnectedToItsDocument($host[0])) {
        $host[0].remove();
      }
      lastVariableFingerprints.delete(messageId);
      states.delete(messageId);
      if (state?.data.variable_refresh_needed) syncVariableRefreshTimer();
    },
  });
  // Register the load handler and state before insertion can start loading the iframe.
  if (!placeRendererHostInContentSlot($host[0], mesText)) destroyState(messageId);
}

function isFullscreenNarrativeFloor(messageId: number) {
  const entry = SillyTavern.chat[messageId];
  const cached = fullscreenNarrativeCache.get(messageId);
  const swipeId = entry?.swipe_id ?? 0;
  if (cached && cached.raw === entry?.mes && cached.swipeId === swipeId) return cached.eligible;
  const source = entry?.mes ?? getChatMessages(messageId)[0]?.message ?? '';
  const structure = stripCotBlocksForStructure(source);
  const prepared = preparedMessageCache.get(messageId);
  const eligible = !isOpeningMessageText(structure) && !isFightMessageText(structure) &&
    (prepared?.source === source && prepared.swipeId === swipeId
      ? prepared.value.content !== null
      : extractContent(extractDialogueMapFromMessage(structure).cleanedMessage) !== null);
  fullscreenNarrativeCache.set(messageId, { raw: entry?.mes ?? source, swipeId, eligible });
  return eligible;
}

function getFullscreenNarrativeMessageIds() {
  const ids: number[] = [];
  const generatingId = getGeneratingMessageId();
  for (let el = $('#chat')[0]?.lastElementChild; el && ids.length < 4; el = el.previousElementSibling) {
    if (!el.matches(AI_MESSAGE_SELECTOR)) continue;
    const id = getMessageIdFromElement(el);
    if (Number.isInteger(id) && id !== generatingId && isFullscreenNarrativeFloor(id)) ids.push(id);
  }
  return ids.reverse();
}

// 历史正文仍需把行内台词标签迁入 extra，每次让出主线程后处理一小批。
function scheduleDialogueMigrations() {
  if (!pendingDialogueMigrations.size || dialogueMigrationTimer !== undefined) return;
  const revision = chatRevision;
  const batch = createDialogueMigrationBatch();
  function processSlice() {
    dialogueMigrationTimer = undefined;
    if (hasStopped || revision !== chatRevision) {
      scheduleDialogueMigrations();
      return;
    }
    const deadline = performance.now() + 2;
    const generatingId = getGeneratingMessageId();
    for (const id of pendingDialogueMigrations) {
      pendingDialogueMigrations.delete(id);
      if (id !== generatingId && floorSnapshot?.elements.get(id)?.isConnected) batch.prepare(id);
      if (performance.now() >= deadline) break;
    }
    if (pendingDialogueMigrations.size) dialogueMigrationTimer = window.setTimeout(processSlice, 16);
    else if (batch.commit()) progressionCleanup.schedule();
  }
  dialogueMigrationTimer = window.setTimeout(processSlice, 16);
}

function publishRenderBatch(structure: boolean, ids: Set<number>, allVariables: boolean, variables: Set<number>) {
  if (hasStopped) return;
  if (structure || ids.size) {
    const generatingId = getGeneratingMessageId();
    const layoutMode = resolveRendererLayoutMode();
    let targets: Set<number>;
    pruneInlineCombats();
    if (structure || !floorSnapshot) {
      destroyEditedMessageStates();
      floorSnapshot = readFloorSnapshot(generatingId);
      pruneRenderersToLatestAiMessages(floorSnapshot.allowed);
      targets = floorSnapshot.allowed;
    } else {
      targets = ids;
      const battles = new Set(getInlineCombatMessageIds());
      for (const id of ids) {
        if (!floorSnapshot.elements.has(id) || id === generatingId) continue;
        if (floorSnapshot.recent.has(id) || battles.has(id) || isOpeningFloor(id)) floorSnapshot.allowed.add(id);
        else if (floorSnapshot.allowed.delete(id)) removeRendererForMessage(id);
      }
    }
    const { elements, allowed } = floorSnapshot;
    const render = () => {
      for (const id of targets) {
        const el = elements.get(id);
        if (el && id !== generatingId && allowed.has(id)) renderOneMessage(id, el, layoutMode);
      }
    };
    const owner = targets.size > 1 ? getHostSillyTavernContext() : undefined;
    if (owner) batchHostSaves(owner, render);
    else render();
    if (!states.size) scheduleBackgroundStartup();
    fullscreenWorkspace?.sync();
    syncVariableRefreshTimer();
    scheduleDialogueMigrations();
  }
  if (allVariables) bumpRendererVariableRevision();
  else variables.forEach(id => bumpRendererVariableRevision(id));
}

function createRenderQueue(host: Window, publish: typeof publishRenderBatch) {
  let frame: number | undefined;
  let structure = false;
  let ids = new Set<number>();
  let allVariables = false;
  let variables = new Set<number>();
  function schedule() {
    frame ??= host.requestAnimationFrame(() => {
      const batch = [structure, ids, allVariables, variables] as const;
      frame = undefined;
      structure = allVariables = false;
      ids = new Set();
      variables = new Set();
      publish(...batch);
    });
  }
  return {
    add(id?: number) {
      if (id === undefined) structure = true;
      else ids.add(id);
      schedule();
    },
    variables(id?: number) {
      if (id === undefined) allVariables = true;
      else variables.add(id);
      schedule();
    },
    cancel() {
      if (frame !== undefined) host.cancelAnimationFrame(frame);
      frame = undefined;
      structure = allVariables = false;
      ids.clear();
      variables.clear();
    },
  };
}

function scopedEventOn<T extends EventType>(event: T, listener: ListenerType[T], first?: true) {
  stopList.push(
    first ? eventMakeFirst(event, errorCatched(listener)).stop : eventOn(event, errorCatched(listener)).stop,
  );
}

function scopedDynamicEventOn(event: string, listener: (...args: any[]) => void) {
  const subscribe = eventOn as unknown as (
    eventType: string,
    eventListener: (...args: any[]) => void,
  ) => { stop: () => void };
  stopList.push(subscribe(event, errorCatched(listener)).stop);
}

function installVariableRefreshSync() {
  const mvuEvents = (globalThis as { Mvu?: { events?: Record<string, string> } }).Mvu?.events;
  const eventNames = [
    mvuEvents?.VARIABLE_INITIALIZED ?? 'mag_variable_initiailized',
    mvuEvents?.BEFORE_MESSAGE_UPDATE ?? 'mag_before_message_update',
    mvuEvents?.VARIABLE_UPDATE_ENDED ?? 'mag_variable_update_ended',
  ];
  const seenEventNames = new Set<string>();

  eventNames.forEach(eventName => {
    if (seenEventNames.has(eventName)) {
      return;
    }

    seenEventNames.add(eventName);
    scopedDynamicEventOn(eventName, () => {
      schedulePostVariableRevisionBump();
    });
  });

  [
    tavern_events.MESSAGE_UPDATED,
    tavern_events.USER_MESSAGE_RENDERED,
    tavern_events.CHARACTER_MESSAGE_RENDERED,
  ].forEach(event =>
    scopedEventOn(event, (messageId: number) => {
      if (messageId === getGeneratingMessageId()) return;
      schedulePostVariableRevisionBump(messageId);
    }),
  );

  const host = $('#chat')[0].ownerDocument;
  host.addEventListener('visibilitychange', syncVariableRefreshTimer);
  stopList.push(() => {
    host.removeEventListener('visibilitychange', syncVariableRefreshTimer);
    window.clearInterval(refreshTimer);
  });
}

function installRendererLayoutModeSync() {
  const hostWindow = window.parent;
  const scheduleLayoutModeSync = () => {
    if (readNarrativeFullscreenPreference(window)) return;
    const nextLayoutMode = resolveHostDeviceMode(window);
    if (nextLayoutMode === inlineLayoutMode) return;
    inlineLayoutMode = nextLayoutMode;
    renderQueue.add();
  };

  stopList.push(subscribeDeviceModeChanges(hostWindow, scheduleLayoutModeSync));
  stopList.push(subscribeNarrativeFullscreenPreference(active => {
    if (!active) scheduleLayoutModeSync();
  }));
}

function queueObservedMessageRender(messageId: number) {
  if (Number.isNaN(messageId) || messageId === getGeneratingMessageId()) {
    return;
  }

  renderQueue.add(messageId);
}

function hasElementNode(nodes: NodeList) {
  for (let i = 0; i < nodes.length; i++) if (nodes[i].nodeType === 1) return true;
  return false;
}

function attachChatObserver() {
  const chatElement = $('#chat')[0];
  if (chatElement === undefined) {
    setTimeout(errorCatched(attachChatObserver), 500);
    return;
  }

  chatObserver?.disconnect();
  const ChatMutationObserver = chatElement.ownerDocument.defaultView?.MutationObserver ?? MutationObserver;
  chatObserver = new ChatMutationObserver(mutations => {
    if (hasStopped) {
      return;
    }

    const generatingId = getGeneratingMessageId();
    for (const mutation of mutations) {
      if (mutation.target === chatElement) {
        renderQueue.add();
        return;
      }
      const messageElement = getMessageElementFromNode(mutation.target);
      const messageId = getMessageIdFromElement(messageElement);
      if (messageId === generatingId && (mutation.target as Element).closest?.('.mes_text')) continue;
      if (isInternalRendererMutation(mutation)) continue;
      if ((hasElementNode(mutation.addedNodes) || hasElementNode(mutation.removedNodes)) && mutationTouchesMessageList(mutation)) {
        renderQueue.add();
        return;
      }
      if (
        messageId !== generatingId && isRenderableMessageElement(messageElement) &&
        (mutationTouchesNarrativeSlot(mutation) ||
          mutationTouchesBattleSlot(mutation) ||
          mutationTouchesOpeningSlot(mutation))
      ) {
        renderQueue.add(messageId);
      }
    }
  });
  chatObserver.observe(chatElement, {
    childList: true,
    subtree: true,
  });
  stopList.push(() => {
    chatObserver?.disconnect();
    chatObserver = null;
  });
}

// A chat with ordinary floors starts background work after the first styled layout has painted.
const scheduleBackgroundStartup = _.once(() => {
  const host = $('#chat')[0].ownerDocument.defaultView!;
  host.requestAnimationFrame(() => host.requestAnimationFrame(() => {
    if (hasStopped) return;
    ensureForkImageManifestReady();
    void import(/* webpackChunkName: "amami-maintenance-installer" */ './progression/maintenance-installer')
      .then(mod => mod.installExperienceMaintenance())
      .then(stopMaintenance => {
        if (hasStopped) stopMaintenance();
        else stopList.push(stopMaintenance);
      })
      .catch(error => console.error('[成长与状态结算] 启动内置维护运行时失败', error));
    fullscreenWorkspace?.warmDocument();
  }));
});

function init() {
  clearLegacySecondUserStoryPrompts();
  // Register the bundled MVU schema asynchronously off the first-render chunk group so opening does not wait on remote mvu_zod.js.
  void import(/* webpackChunkName: "amami-mvu-schema" */ './engine/mvu-schema-registrar')
    .then(mod => {
      const stopSchema = mod.ensureV199MvuSchemaRegistered();
      if (hasStopped) stopSchema();
      else stopList.push(stopSchema);
    })
    .catch(error => console.warn('[性斗学园] 本地 MVU Schema 注册跳过:', error));
  // Warm up only the active device layout chunk in parallel with startup checks.
  void (resolveRendererLayoutMode() === 'desktop'
    ? import(/* webpackChunkName: "desktop-app" */ './App.vue')
    : import(/* webpackChunkName: "mobile-app" */ './mobile/MobileApp.vue')
  ).catch(() => undefined);
  stopList.push(installAmamiStateRuntime());
  progressionCleanup = installProgressionCleanup();
  stopList.push(progressionCleanup.stop);
  stopList.push(installAllowanceRuntime());
  stopList.push(installBankRuntime());
  stopList.push(installMoneyRuntime());
  uninjectPrompts(['amami-cumulative-experience-v1']);
  const imageHost = $('#chat')[0].ownerDocument.defaultView!;
  renderQueue = createRenderQueue(imageHost, publishRenderBatch);
  // Script entries use the host's Vue renderer; its images are created in the host realm.
  bindForkImageCache(imageHost, imageHost);
  bindForkImageCache(window, imageHost);
  stopList.push(installFloatingPhone());
  fullscreenWorkspace = installFullscreenWorkspace({
    getLayoutMode: resolveRendererLayoutMode,
    getNarrativeMessageIds: getFullscreenNarrativeMessageIds,
    isNarrativeMessageId: id => id !== getGeneratingMessageId() &&
      Boolean($('#chat')[0]?.querySelector(`${AI_MESSAGE_SELECTOR}[mesid='${id}']`)) && isFullscreenNarrativeFloor(id),
    readPreparedMessage: readPreparedRendererMessage,
    readRawMessage: messageId => SillyTavern.chat[messageId]?.mes ?? getChatMessages(messageId)[0]?.message ?? '',
    isGenerating: () => generationStartIndex !== null || getGeneratingMessageId() !== null,
  });
  stopList.push(() => {
    fullscreenWorkspace?.dispose();
    fullscreenWorkspace = null;
  });
  const migrateDisplayRules = errorCatched(async (initial = false) => {
    await removeLegacyDisplayRules();
    if (hasStopped) return;
    if (initial) publishRenderBatch(true, new Set(), false, new Set());
    else renderQueue.add();
  });
  installDialogueMapPromptInjection();
  syncSecondUserStoryInputForChat();
  stopList.push(uninstallDialogueMapPromptInjection);
  installVariableRefreshSync();
  installRendererLayoutModeSync();
  const resetChat = () => {
    chatRevision++;
    renderQueue.cancel();
    clearPostVariableRevisionTimers();
    pendingDialogueMigrations.clear();
    floorSnapshot = undefined;
    openingEligibilityCache.clear();
    fullscreenNarrativeCache.clear();
    clearLegacySecondUserStoryPrompts();
    if (rendererChatId !== SillyTavern.getCurrentChatId()) {
      clearInlineCombats();
      rendererChatId = SillyTavern.getCurrentChatId();
    }
    generationStartIndex = null;
    preparedMessageCache.clear();
    dialogueMapMemoryCache.clear();
    dialogueMapArchivePending.clear();
    states.forEach(({ destroy }) => destroy());
    destroyAllBattleRenderers();
    destroyAllOpeningRenderers();
    clearScriptMessageDisplays();
    fullscreenWorkspace?.resetForChatChange();
    installDialogueMapPromptInjection();
    syncSecondUserStoryInputForChat();
    migrateDisplayRules();
  };
  scopedEventOn('chatLoaded', resetChat);
  scopedEventOn(tavern_events.CHAT_CHANGED, resetChat);
  scopedEventOn(tavern_events.GENERATION_STARTED, (type, _options, dryRun) => {
    if (dryRun || type === 'quiet' || type === 'impersonate' || isPhoneGeneration()) return;
    const { chat } = SillyTavern;
    const reusesLastFloor = ['regenerate', 'swipe', 'continue', 'append', 'appendFinal'].includes(type);
    generationStartIndex = reusesLastFloor && chat.length > 0 && !chat.at(-1)?.is_user ? chat.length - 1 : chat.length;
    fullscreenWorkspace?.setGenerating(true);
    renderQueue.add();
  });
  const finishGeneration = () => {
    if (isPhoneGeneration()) return;
    const finishedId = generationStartIndex !== null && SillyTavern.chat.length > generationStartIndex
      ? SillyTavern.chat.length - 1 : undefined;
    generationStartIndex = null;
    fullscreenWorkspace?.setGenerating(false);
    renderQueue.add();
    if (finishedId !== undefined) {
      preparedMessageCache.delete(finishedId);
      fullscreenNarrativeCache.delete(finishedId);
      schedulePostVariableRevisionBump(finishedId);
    }
  };
  scopedEventOn(tavern_events.GENERATION_ENDED, finishGeneration);
  scopedEventOn(tavern_events.GENERATION_STOPPED, finishGeneration);
  scopedEventOn(tavern_events.USER_MESSAGE_RENDERED, messageId => {
    return messageId === SECOND_USER_STORY_SOURCE_MESSAGE_ID ? syncSecondUserStoryInputForGeneration('normal', false) : undefined;
  });
  scopedEventOn(
    tavern_events.GENERATION_AFTER_COMMANDS,
    (type, _option, dryRun) => syncSecondUserStoryInputForGeneration(type, dryRun),
    true,
  );
  scopedEventOn(tavern_events.CHARACTER_MESSAGE_RENDERED, messageId => {
    if (messageId === getGeneratingMessageId()) return;
    queueObservedMessageRender(messageId);
  });
  [tavern_events.MESSAGE_EDITED, tavern_events.MESSAGE_DELETED, tavern_events.MESSAGE_SWIPED].forEach(event =>
    scopedEventOn(event, messageId => {
      if (event === tavern_events.MESSAGE_DELETED) {
        // Deletion can renumber all subsequent floors.
        chatRevision++;
        renderQueue.cancel();
        renderQueue.variables();
        clearPostVariableRevisionTimers();
        lastVariableFingerprints.clear();
        pendingDialogueMigrations.clear();
        openingEligibilityCache.clear();
        fullscreenNarrativeCache.clear();
        preparedMessageCache.clear();
        dialogueMapMemoryCache.clear();
        dialogueMapArchivePending.clear();
      } else {
        openingEligibilityCache.delete(messageId);
        fullscreenNarrativeCache.delete(messageId);
        if (event === tavern_events.MESSAGE_SWIPED) dialogueMapMemoryCache.delete(messageId);
      }
      if (event === tavern_events.MESSAGE_DELETED) {
        reconcileInlineCombatIndices();
      } else if (event === tavern_events.MESSAGE_SWIPED) {
        discardInlineCombat(messageId);
        schedulePostVariableRevisionBump(messageId);
      }
      preparedMessageCache.delete(messageId);
      destroyState(messageId);
      destroyBattleRenderer(messageId);
      destroyOpeningRenderer(messageId);
      queueObservedMessageRender(messageId);
    }),
  );
  scopedEventOn(tavern_events.MESSAGE_UPDATED, messageId => {
    if (messageId === getGeneratingMessageId()) return;
    openingEligibilityCache.delete(messageId);
    fullscreenNarrativeCache.delete(messageId);
    preparedMessageCache.delete(messageId);
    queueObservedMessageRender(messageId);
  });
  [tavern_events.MORE_MESSAGES_LOADED, tavern_events.MESSAGE_DELETED].forEach(event =>
    scopedEventOn(event, () => renderQueue.add()),
  );
  scopedEventOn(tavern_events.MESSAGE_DELETED, () => scheduleSecondUserStoryInputSync());

  attachChatObserver();
  migrateDisplayRules(true);
  console.info('[content-chat-renderer] V1.99 + 性斗（Battle Fuck） + SKYLINK + 入学档案 mounted');

  $(window).on('pagehide.content-chat-renderer', () => {
    openingEligibilityCache.clear();
    fullscreenNarrativeCache.clear();
    disposeForkImagePreloader();
    hasStopped = true;
    window.clearTimeout(dialogueMigrationTimer);
    pendingDialogueMigrations.clear();
    clearPostVariableRevisionTimers();
    renderQueue.cancel();
    scheduleSecondUserStoryInputSync.cancel();
    preparedMessageCache.clear();
    lastVariableFingerprints.clear();
    states.forEach(({ destroy }) => destroy());
    destroyAllBattleRenderers();
    destroyAllOpeningRenderers();
    clearScriptMessageDisplays(true);
    stopList.forEach(stop => stop());
    disposeStyleSync();
    clearInlineCombats();
    console.info('[content-chat-renderer] unmounted');
  });
}

$(() => {
  errorCatched(init)();
});
