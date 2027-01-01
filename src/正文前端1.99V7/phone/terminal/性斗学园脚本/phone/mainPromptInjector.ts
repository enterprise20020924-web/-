import { backstreetService } from './backstreetService';
import { MOMOTALK_STORE_UPDATED_EVENT, momoChatStore } from '../momotalk/store/momoStorage';
import { getHostChatId } from '../../../../state/host-context';
import {
  MOMOTALK_INVITATIONS_UPDATED_EVENT,
  momoInvitationStore,
} from '../momotalk/store/invitationStore';
import {
  MOMOTALK_INVITATION_INJECTION_HEADER,
  settleActiveInvitationAfterFloorRender,
} from '../momotalk/services/invitationBridge';

const INJECTION_MESSAGE_NAME = 'SYSTEM (MomoTalk记忆与邀约)';
const MAIN_EXTENSION_PROMPT_KEY = 'fatria_backstreet_main_bridge';
const MAIN_EXTENSION_PROMPT_POSITION = 1;
const MAIN_EXTENSION_PROMPT_DEPTH = 1;
const MAIN_EXTENSION_PROMPT_ROLE = 0;
const EJS_BRIDGE_FUNCTION_NAME = '__fatriaBackstreetMainInjection';
const INTERNAL_PROMPT_MARKERS = ['后街单聊生成协议', '后街群聊生成协议', '<backstreet>', '<phone_memory_query>'];
const MAIN_INJECTION_MARKERS = ['【本轮固定后街聊天记录】', MOMOTALK_INVITATION_INJECTION_HEADER];
const BLOCKED_WORLD_INFO_PATTERNS = [
  /\[?mvu_(?:plot|update)\]?/i,
  /正文格式|变量输出格式|变量更新格式|输出格式要求/i,
  /Force_Structured_Output|<UpdateVariable>|<parallel_events>/i,
  /COT/i,
];

function getHostWindow(): any {
  const current = window as any;
  try {
    if (current.parent && current.parent !== current && current.parent.document) return current.parent;
  } catch {
    // ignore cross-frame boundary
  }
  return current;
}

function exposeEjsInjectionBridge(): () => void {
  const bridge = async (promptMessages?: unknown[]): Promise<string> => {
    if (isInternalGeneration()) return '';
    return currentInjection(promptMessages);
  };
  const localAny = window as any;
  const hostAny = getHostWindow();
  const previousLocal = localAny[EJS_BRIDGE_FUNCTION_NAME];
  const previousHost = hostAny[EJS_BRIDGE_FUNCTION_NAME];
  localAny[EJS_BRIDGE_FUNCTION_NAME] = bridge;
  hostAny[EJS_BRIDGE_FUNCTION_NAME] = bridge;
  (globalThis as any)[EJS_BRIDGE_FUNCTION_NAME] = bridge;
  return () => {
    if (localAny[EJS_BRIDGE_FUNCTION_NAME] === bridge) localAny[EJS_BRIDGE_FUNCTION_NAME] = previousLocal;
    if (hostAny[EJS_BRIDGE_FUNCTION_NAME] === bridge) hostAny[EJS_BRIDGE_FUNCTION_NAME] = previousHost;
  };
}

function isInternalGeneration(): boolean {
  const localAny = window as any;
  const hostAny = getHostWindow();
  return Boolean(localAny.__fatriaBackstreetInternalGeneration || hostAny.__fatriaBackstreetInternalGeneration);
}

function setInstalledFlag(value: boolean): void {
  const localAny = window as any;
  const hostAny = getHostWindow();
  localAny.__fatriaBackstreetPromptInjectorInstalled = value;
  hostAny.__fatriaBackstreetPromptInjectorInstalled = value;
}

function isInstalled(): boolean {
  const localAny = window as any;
  const hostAny = getHostWindow();
  return Boolean(
    localAny.__fatriaBackstreetPromptInjectorInstalled || hostAny.__fatriaBackstreetPromptInjectorInstalled,
  );
}

function getSillyTavernContext(): any {
  return getHostWindow().SillyTavern?.getContext?.();
}

function safeText(value: unknown): string {
  return String(value ?? '').trim();
}

function readPromptContent(source: Record<string, unknown>): string {
  const value = source.content ?? source.mes ?? source.text ?? source.prompt;
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value
      .map(item => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') return safeText((item as Record<string, unknown>).text);
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }
  try {
    return JSON.stringify(source);
  } catch {
    return '';
  }
}

function isBlockedWorldInfoLike(source: Record<string, unknown>): boolean {
  const title = safeText(source.comment || source.name || source.title || source.identifier);
  const content = safeText(readPromptContent(source));
  return BLOCKED_WORLD_INFO_PATTERNS.some(pattern => pattern.test(title) || pattern.test(content));
}

const NON_MAIN_PROMPT = /<UpdateVariable>|<tableEdit>|<JSONPatch>|当前表格数据|填表任务/i;
let promptRevision = 0;

async function currentInjection(messages?: unknown[]): Promise<string> {
  const revision = promptRevision;
  const chat = getHostChatId();
  const text = await backstreetService.buildMainChatInjection(messages);
  return revision === promptRevision && chat === getHostChatId() ? text : '';
}

function filterBackstreetWorldInfoEntries(entries: any[]): void {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry && typeof entry === 'object' && isBlockedWorldInfoLike(entry as Record<string, unknown>)) {
      entries.splice(index, 1);
    }
  }
}

function isPromptMessagesArray(value: unknown): value is any[] {
  return (
    Array.isArray(value) &&
    value.some(item => {
      if (!item || typeof item !== 'object') return false;
      const source = item as Record<string, unknown>;
      return 'content' in source || 'mes' in source || 'text' in source;
    })
  );
}

function collectPromptMessageArrays(source: unknown, result: any[][] = [], seen = new Set<object>()): any[][] {
  if (!source || typeof source !== 'object') return result;
  if (seen.has(source)) return result;
  seen.add(source);

  if (isPromptMessagesArray(source)) {
    result.push(source);
    return result;
  }
  if (Array.isArray(source)) {
    for (const item of source) collectPromptMessageArrays(item, result, seen);
    return result;
  }
  const record = source as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (!/chat|message|prompt|request|body|data/i.test(key)) continue;
    collectPromptMessageArrays(value, result, seen);
  }
  return result;
}

function setMainExtensionPrompt(content: string, context = getSillyTavernContext()): void {
  if (typeof context?.setExtensionPrompt !== 'function') return;
  context.setExtensionPrompt(
    MAIN_EXTENSION_PROMPT_KEY,
    content,
    MAIN_EXTENSION_PROMPT_POSITION,
    MAIN_EXTENSION_PROMPT_DEPTH,
    false,
    MAIN_EXTENSION_PROMPT_ROLE,
  );
}

async function refreshMainExtensionPrompt(messages?: any[]): Promise<string> {
  const revision = promptRevision;
  const chat = getHostChatId();
  const context = getSillyTavernContext();
  if (isInternalGeneration()) {
    setMainExtensionPrompt('', context);
    return '';
  }

  try {
    const injection = await backstreetService.buildMainChatInjection(messages);
    if (revision !== promptRevision || chat !== getHostChatId() || isInternalGeneration()) return '';
    setMainExtensionPrompt(injection, context);
    return injection;
  } catch (error) {
    console.warn('[MomoTalk] 主线扩展提示词刷新失败:', error);
    if (revision === promptRevision && chat === getHostChatId()) setMainExtensionPrompt('', context);
    return '';
  }
}

async function injectIntoPrompt(messages: any[]): Promise<any[]> {
  if (isInternalGeneration()) {
    filterBackstreetWorldInfoEntries(messages);
    return messages;
  }
  const marked: number[] = [];
  let lastUser = -1;
  let hasEmbedded = false;
  let nonMain = false;
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    const content = safeText(message?.content);
    if (message?.role === 'user') lastUser = i;
    if (!nonMain) nonMain = NON_MAIN_PROMPT.test(content) || INTERNAL_PROMPT_MARKERS.some(marker => content.includes(marker));
    const named = message?.name === INJECTION_MESSAGE_NAME;
    if (named || MAIN_INJECTION_MARKERS.some(marker => content.includes(marker))) {
      marked.push(i);
      if (!named) hasEmbedded = true;
    }
  }
  if (nonMain) setMainExtensionPrompt('');
  const injection = nonMain || hasEmbedded ? '' : await refreshMainExtensionPrompt(messages);
  let insertAt = lastUser < 0 ? messages.length : lastUser;
  for (let i = marked.length - 1; i >= 0; i--) {
    const index = marked[i];
    if (nonMain || messages[index]?.name === INJECTION_MESSAGE_NAME) {
      messages.splice(index, 1);
      if (index < insertAt) insertAt--;
    }
  }
  if (injection) messages.splice(insertAt, 0, { role: 'system', content: injection, name: INJECTION_MESSAGE_NAME, isPhoneMessage: true });
  return messages;
}

async function injectIntoPromptEventData(eventData: any): Promise<void> {
  if (Array.isArray(eventData?.chat) && (!eventData.chat.length || isPromptMessagesArray(eventData.chat))) {
    await injectIntoPrompt(eventData.chat);
  } else if (isPromptMessagesArray(eventData)) {
    await injectIntoPrompt(eventData);
  } else {
    for (const messages of collectPromptMessageArrays(eventData)) await injectIntoPrompt(messages);
  }
}

export function installBackstreetMainPromptInjector(): () => void {
  const globalAny = getHostWindow();
  if (isInstalled()) return () => {};
  const releaseBridge = exposeEjsInjectionBridge();
  const stops: Array<() => void> = [];
  let active = true;
  const context = getSillyTavernContext();
  const listen = (event: string | undefined, handler: (...args: any[]) => any) => {
    if (!event || !context?.eventSource) return false;
    const owned = (...args: any[]) => (active ? handler(...args) : undefined);
    context.eventSource.on(event, owned);
    stops.push(() => context.eventSource.off(event, owned));
    return true;
  };
  setInstalledFlag(true);
  // 开聊时准备当前楼层的扩展提示并接收旧档。
  void refreshMainExtensionPrompt();

  let registeredPromptHook = false;

  if (!context?.event_types?.CHAT_COMPLETION_PROMPT_READY && globalAny.hooks?.addFilter) {
    const hook = (chat: any[]) => {
      if (!active || !Array.isArray(chat)) return chat;
      return injectIntoPrompt([...chat]);
    };
    globalAny.hooks.addFilter('chat_completion_prompt_ready', hook);
    stops.push(() => globalAny.hooks.removeFilter?.('chat_completion_prompt_ready', hook));
    registeredPromptHook = true;
  }

  if (context?.eventSource && context?.event_types?.GENERATE_BEFORE_COMBINE_PROMPTS) {
    listen(context.event_types.GENERATE_BEFORE_COMBINE_PROMPTS, () => refreshMainExtensionPrompt());
    registeredPromptHook = true;
  }

  if (context?.eventSource && context?.event_types?.CHAT_COMPLETION_PROMPT_READY) {
    listen(context.event_types.CHAT_COMPLETION_PROMPT_READY, async (eventData: any) => {
      await injectIntoPromptEventData(eventData);
    });
    registeredPromptHook = true;
  }

  const invalidateScene = () => {
    promptRevision++;
    backstreetService.invalidateMainScene();
  };
  const refreshScene = () => {
    invalidateScene();
    void refreshMainExtensionPrompt();
  };
  listen(context?.event_types?.CHAT_CHANGED, () => {
    invalidateScene();
    setMainExtensionPrompt('');
    momoChatStore.resetCache();
    momoInvitationStore.scanLatestAssistantMessageForDoneMarker();
    void refreshMainExtensionPrompt();
  });
  const handleFloorSettled = () => {
    backstreetService.invalidateMainScene();
    settleActiveInvitationAfterFloorRender();
    momoInvitationStore.scanLatestAssistantMessageForDoneMarker();
  };
  listen(context?.event_types?.CHARACTER_MESSAGE_RENDERED, handleFloorSettled);
  listen(context?.event_types?.GENERATION_ENDED, handleFloorSettled);
  listen(context?.event_types?.MESSAGE_SWIPED, () => {
    momoInvitationStore.scanLatestAssistantMessageForDoneMarker();
    refreshScene();
  });
  // 宿主向多个手机窗口派发同一个删除事件，后续 swipe 的编号只能前移一次。
  const removedSwipes = globalAny.__amamiMomoRemovedSwipes ??= new WeakSet<object>();
  listen(context?.event_types?.MESSAGE_SWIPE_DELETED ?? 'message_swipe_deleted', event => {
    if (removedSwipes.has(event)) return;
    removedSwipes.add(event);
    momoInvitationStore.removeSwipe(event.messageId, event.swipeId);
    momoInvitationStore.scanLatestAssistantMessageForDoneMarker();
    refreshScene();
  });
  listen(context?.event_types?.MESSAGE_DELETED, () => {
    momoInvitationStore.pruneDeletedFloors();
    momoInvitationStore.scanLatestAssistantMessageForDoneMarker();
    refreshScene();
  });
  listen(context?.event_types?.WORLD_INFO_ACTIVATED, (entries: any[]) => {
    if (isInternalGeneration() && Array.isArray(entries)) filterBackstreetWorldInfoEntries(entries);
  });

  let lastHandledVersion = 0;
  let lastUpdateSource: unknown;
  const handleInvitationsUpdated = (evt: Event) => {
    if (!active) return;
    const detail = (evt as CustomEvent)?.detail;
    const reason = String(detail?.reason || '');
    if (reason === '检测结案标记' || reason === '偏好变更' || reason === '标记邀约已读' || reason === '清理已删楼层') return;
    const version = detail?.version || 0;
    const source = detail?.source ?? detail;
    if (source && source === lastUpdateSource && version === lastHandledVersion) return;
    lastHandledVersion = version;
    lastUpdateSource = source;
    promptRevision++;
    void refreshMainExtensionPrompt();
  };
  const eventTargets: Window[] = [window];
  if (globalAny && globalAny !== window && typeof globalAny.addEventListener === 'function') {
    eventTargets.push(globalAny);
  }
  const handleMemoryUpdate = () => {
    promptRevision++;
    void refreshMainExtensionPrompt();
  };
  const mvu = (window as any).Mvu;
  const onMvu = (window as any).eventOn;
  if (mvu?.events?.VARIABLE_UPDATE_ENDED && typeof onMvu === 'function') {
    const listener = onMvu(mvu.events.VARIABLE_UPDATE_ENDED, refreshScene);
    stops.push(() => listener.stop());
  }
  for (const targetWin of eventTargets) {
    targetWin.addEventListener('mvu-data-updated', refreshScene);
    targetWin.addEventListener(MOMOTALK_STORE_UPDATED_EVENT, handleMemoryUpdate);
    targetWin.addEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, handleInvitationsUpdated);
    stops.push(() => {
      targetWin.removeEventListener('mvu-data-updated', refreshScene);
      targetWin.removeEventListener(MOMOTALK_STORE_UPDATED_EVENT, handleMemoryUpdate);
      targetWin.removeEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, handleInvitationsUpdated);
    });
  }

  if (!registeredPromptHook) {
    setInstalledFlag(false);
    console.warn('[MomoTalk] 暂未找到可用的主线生成前 hook');
  }

  return () => {
    active = false;
    invalidateScene();
    stops.forEach(stop => stop());
    releaseBridge();
    setInstalledFlag(false);
    setMainExtensionPrompt('');
  };
}
