import {
  archiveColdDialogueRows, HOT_DIALOGUE_MAP_AI_FLOOR_COUNT, migrateAndArchiveChatDialogueMaps, migrateMessageDialogueMaps,
} from '../engine/dialogue-map-store';
import { getHostCharacterKey, getHostChatId, readHostChat, scheduleHostChatSave, type HostChatMessage } from '../state/host-context';
import {
  migrateLegacyFloorStateToV2,
  pruneOrphanLedgerEntries,
  syncShittimChestState,
} from '../state/ledger-store';
import { planAmamiStateCleanup, type MessageSnapshots } from '../state/persistence';

export const planProgressionCleanup = planAmamiStateCleanup;

interface CleanupRuntime {
  characterKey: () => string | null;
  chatKey: () => string | null;
  readMessages?: () => MessageSnapshots[];
  writeMessages?: (updates: MessageSnapshots[]) => Promise<void>;
}

const isAiFloor = (row: HostChatMessage) => row.is_user !== true && row.is_system !== true;

interface ArchiveCursor {
  rows: HostChatMessage[];
  chatId: string;
  length: number;
  last?: HostChatMessage;
  hot: HostChatMessage[];
  retry: Set<HostChatMessage>;
}

async function cleanAppend(cursor: ArchiveCursor, end: number) {
  const cold = new Set<HostChatMessage>();
  const retry = cursor.retry.values().next().value;
  if (retry) cold.add(retry);
  let changed = 0;
  for (let i = cursor.length; i < end; i++) {
    const row = cursor.rows[i];
    if (!row) continue;
    changed += migrateMessageDialogueMaps(row);
    if (isAiFloor(row)) {
      cursor.hot.push(row);
      if (cursor.hot.length > HOT_DIALOGUE_MAP_AI_FLOOR_COUNT) cold.add(cursor.hot.shift()!);
    } else if (!row.is_user) cold.add(row);
  }
  changed += await archiveColdDialogueRows(cold, cursor.rows, cursor.chatId, cursor.retry);
  if (changed && readHostChat() === cursor.rows && getHostChatId() === cursor.chatId) scheduleHostChatSave();
  return changed;
}

export function createProgressionCleanup(runtime: CleanupRuntime) {
  const owner = runtime.characterKey();
  let cursor: ArchiveCursor | undefined;
  let pending: Promise<number> | undefined;

  async function clean(firstAppended?: number) {
    const key = runtime.chatKey();
    if (!owner || runtime.characterKey() !== owner || !key) return 0;
    if (runtime.readMessages && runtime.writeMessages) {
      const updates = planProgressionCleanup(runtime.readMessages());
      if (!updates.length || runtime.characterKey() !== owner || runtime.chatKey() !== key) return 0;
      await runtime.writeMessages(updates);
      return updates.length;
    }
    const rows = readHostChat();
    if (!rows) return 0;
    const end = rows.length, last = rows[end - 1];
    let changed = 0;
    if (cursor && cursor.rows === rows && cursor.chatId === key && firstAppended !== undefined &&
        firstAppended >= cursor.length && end >= cursor.length && rows[cursor.length - 1] === cursor.last) {
      changed = await cleanAppend(cursor, end);
    } else {
      migrateLegacyFloorStateToV2();
      changed += pruneOrphanLedgerEntries();
      const retry = new Set<HostChatMessage>();
      const maps = await migrateAndArchiveChatDialogueMaps(HOT_DIALOGUE_MAP_AI_FLOOR_COUNT, retry);
      changed += maps.migrated + maps.removedUserCopies + maps.archived;
      if (runtime.chatKey() !== key || readHostChat() !== rows) return changed;
      const hot: HostChatMessage[] = [];
      for (let i = end - 1; i >= 0 && hot.length < HOT_DIALOGUE_MAP_AI_FLOOR_COUNT; i--) {
        const row = rows[i];
        if (!row) continue;
        if (isAiFloor(row)) hot.push(row);
      }
      cursor = { rows, chatId: key, hot: hot.reverse(), retry, length: end, last };
    }
    cursor.length = end;
    cursor.last = last;
    if (runtime.chatKey() === key && syncShittimChestState()) changed++;
    return changed;
  }

  return (firstAppended?: number) => {
    const run = async () => {
      try {
        return await clean(firstAppended);
      } catch (error) {
        cursor = undefined;
        throw error;
      }
    };
    const result = pending ? pending.then(run, run) : run();
    pending = result;
    return result.finally(() => { if (pending === result) pending = undefined; });
  };
}

/**
 * V2 存储整理器：
 * - 不再往历史楼层变量写入 `_amamiState.delta`；
 * - 切聊天 / 删楼 / 接收新消息后执行轻量化整理：一次性迁出老存档、清理孤儿账本、删除用户楼误克隆的台词映射，
 *   并把超出热窗口的旧台词映射沉降到 TT extension.store / IndexedDB。
 */
export function installProgressionCleanup() {
  const cleanup = createProgressionCleanup({
    characterKey: () => getHostCharacterKey(),
    chatKey: () => getHostChatId() || null,
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  let full = true;
  let firstAppended = Infinity;
  const schedule = (delayMs = 350, messageId?: number) => {
    if (disposed) return;
    if (messageId === undefined) full = true;
    else firstAppended = Math.min(firstAppended, messageId);
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (disposed) return;
      const start = full ? undefined : firstAppended;
      full = false;
      firstAppended = Infinity;
      void cleanup(start).catch(error => console.error('[学园状态] V2 存储整理失败:', error));
    }, delayMs);
  };

  const listeners = [
    ...[tavern_events.MESSAGE_SENT, tavern_events.MESSAGE_RECEIVED].map(event => eventOn(event, (id: number) => schedule(350, id))),
    ...[tavern_events.MESSAGE_DELETED, tavern_events.MESSAGE_SWIPED, tavern_events.MESSAGE_SWIPE_DELETED,
      tavern_events.MESSAGE_EDITED, tavern_events.CHAT_CHANGED, 'chatLoaded'].map(event => eventOn(event, () => schedule())),
  ];
  schedule(150);

  return {
    schedule,
    stop() {
      disposed = true;
      clearTimeout(timer);
      listeners.forEach(listener => listener.stop());
    },
  };
}
