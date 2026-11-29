import { AMAMI_STATE_KEY } from '../state/model';
import { planAmamiStateCleanup, type MessageSnapshots } from '../state/persistence';

export const planProgressionCleanup = planAmamiStateCleanup;

const LEGACY_ROOT_KEYS = [
  '_amamiExperience',
  '_amamiAttributeGrowth',
  '_amamiMoney',
  '_amamiBank',
  '_amamiProgressionPruned',
  '_amamiEconomyDelta',
];

function rawChatMayNeedCleanup(): boolean {
  const chat = (globalThis as { SillyTavern?: { chat?: Array<{ variables?: Record<string, any>[] }> } }).SillyTavern
    ?.chat;
  if (!Array.isArray(chat)) return true;

  for (let messageId = 0; messageId < chat.length; messageId += 1) {
    const vars = chat[messageId]?.variables;
    if (!Array.isArray(vars)) continue;
    for (const data of vars) {
      if (!data || typeof data !== 'object') continue;
      for (const key of LEGACY_ROOT_KEYS) {
        if (Object.hasOwn(data, key)) return true;
      }
      const state = data[AMAMI_STATE_KEY];
      if (!state || typeof state !== 'object') continue;
      if (state.identity?.meters?.bond) return true;
      if (messageId !== 0 && data.snapshot !== true && !Object.hasOwn(data, 'stat_data')) {
        const keys = Object.keys(state);
        const alreadyCompressed =
          keys.length === 2 &&
          state.version === 1 &&
          state.delta?.messageId === messageId &&
          Array.isArray(state.delta?.changes);
        if (!alreadyCompressed) return true;
      }
    }
  }
  return false;
}

interface CleanupRuntime {
  characterKey: () => string | null;
  chatKey: () => string | null;
  readMessages: () => MessageSnapshots[];
  writeMessages: (updates: MessageSnapshots[]) => Promise<void>;
}

/** 实例绑定启用fork时的角色卡；切聊天可以继续，切到其他卡不清理。 */
export function createProgressionCleanup(runtime: CleanupRuntime) {
  const owner = runtime.characterKey();
  let running = false;
  return async () => {
    if (!owner || running || runtime.characterKey() !== owner) return 0;
    const chat = runtime.chatKey();
    if (!chat) return 0;
    const updates = planProgressionCleanup(runtime.readMessages());
    if (!updates.length || runtime.characterKey() !== owner || runtime.chatKey() !== chat) return 0;
    running = true;
    try {
      // 本轮只提交变量表字段，不提交正文、swipe内容或其他消息信息。
      await runtime.writeMessages(updates);
      return updates.length;
    } finally {
      running = false;
    }
  };
}

export function installProgressionCleanup(): () => void {
  const cleanup = createProgressionCleanup({
    characterKey: () => {
      if (SillyTavern.groupId) return null;
      return SillyTavern.characters[Number(SillyTavern.characterId)]?.avatar ?? null;
    },
    chatKey: () => SillyTavern.getCurrentChatId() || null,
    readMessages: () => getChatMessages('0-{{lastMessageId}}', { include_swipes: true }),
    writeMessages: updates => setChatMessages(updates, { refresh: 'none' }),
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  let forceFullScan = true;

  const schedule = (force = false) => {
    if (disposed) return;
    if (force) forceFullScan = true;
    clearTimeout(timer);
    // MVU 的 MESSAGE_RECEIVED 清理先完成，再观察实际删掉了哪些字段。
    timer = setTimeout(() => {
      const shouldForce = forceFullScan;
      forceFullScan = false;
      if (!shouldForce && !rawChatMayNeedCleanup()) return;
      void cleanup().catch(error => console.error('[学园状态] 配套账本清理失败:', error));
    }, 300);
  };

  const fullScanEvents = new Set<string>([
    tavern_events.MESSAGE_DELETED,
    tavern_events.MESSAGE_SWIPED,
    tavern_events.CHAT_CHANGED,
    'chatLoaded',
  ]);
  const incrementalEvents = new Set<string>([
    tavern_events.MESSAGE_RECEIVED,
    tavern_events.MESSAGE_UPDATED,
    'mag_before_message_update',
    'mag_variable_update_ended',
  ]);
  const subscribe = eventOn as unknown as (event: string, callback: () => void) => { stop: () => void };
  const listeners = [
    ...[...fullScanEvents].map(event => subscribe(event, () => schedule(true))),
    ...[...incrementalEvents].map(event => subscribe(event, () => schedule(false))),
  ];
  schedule(true);
  return () => {
    disposed = true;
    clearTimeout(timer);
    listeners.forEach(listener => listener.stop());
  };
}
