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
  first?: HostChatMessage;
  last?: HostChatMessage;
  hot: number[];
  retry: Set<HostChatMessage>;
}

function canUpdate(cursor: ArchiveCursor, ids: ReadonlySet<number>, end: number) {
  const { rows, length, first, last, hot } = cursor;
  if (end < length || (length && rows[0] !== first && !ids.has(0))) return false;
  if (rows[length - 1] !== last && !ids.has(length - 1)) return false;
  const start = hot.length === HOT_DIALOGUE_MAP_AI_FLOOR_COUNT ? hot[0] : 0;
  for (const id of ids) {
    if (!Number.isInteger(id) || !rows[id]) return false;
    if (id >= start && id < length && hot.includes(id) !== isAiFloor(rows[id])) return false;
  }
  return true;
}

async function cleanChanges(cursor: ArchiveCursor, ids: ReadonlySet<number>, end: number) {
  const cold = new Set<HostChatMessage>();
  const retry = cursor.retry.values().next().value;
  if (retry) cold.add(retry);
  let changed = 0;
  for (const id of ids) {
    if (id >= cursor.length) continue;
    const row = cursor.rows[id];
    changed += migrateMessageDialogueMaps(row);
    if (!row.is_user && !cursor.hot.includes(id)) cold.add(row);
  }
  for (let i = cursor.length; i < end; i++) {
    const row = cursor.rows[i];
    if (!row) continue;
    changed += migrateMessageDialogueMaps(row);
    if (isAiFloor(row)) {
      cursor.hot.push(i);
      if (cursor.hot.length > HOT_DIALOGUE_MAP_AI_FLOOR_COUNT) cold.add(cursor.rows[cursor.hot.shift()!]);
    } else if (!row.is_user) cold.add(row);
  }
  return changed + await archiveColdDialogueRows(cold, cursor.rows, cursor.chatId, cursor.retry);
}

export function createProgressionCleanup(runtime: CleanupRuntime) {
  const owner = runtime.characterKey();
  let cursor: ArchiveCursor | undefined;
  let pending: Promise<number> | undefined;

  async function clean(ids?: ReadonlySet<number>) {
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
    const isCurrent = () => runtime.characterKey() === owner && runtime.chatKey() === key && readHostChat() === rows;
    const end = rows.length, first = rows[0], last = rows[end - 1];
    let changed = 0;
    if (cursor && cursor.rows === rows && cursor.chatId === key && ids && canUpdate(cursor, ids, end)) {
      changed = await cleanChanges(cursor, ids, end);
      if (!isCurrent()) return changed;
      if (changed) scheduleHostChatSave();
    } else {
      migrateLegacyFloorStateToV2();
      changed += pruneOrphanLedgerEntries();
      const retry = new Set<HostChatMessage>();
      const maps = await migrateAndArchiveChatDialogueMaps(HOT_DIALOGUE_MAP_AI_FLOOR_COUNT, retry);
      changed += maps.migrated + maps.removedUserCopies + maps.archived;
      if (!isCurrent()) return changed;
      const hot: number[] = [];
      for (let i = end - 1; i >= 0 && hot.length < HOT_DIALOGUE_MAP_AI_FLOOR_COUNT; i--) {
        const row = rows[i];
        if (!row) continue;
        if (isAiFloor(row)) hot.push(i);
      }
      cursor = { rows, chatId: key, hot: hot.reverse(), retry, length: end, first, last };
    }
    cursor.length = end;
    cursor.first = first;
    cursor.last = last;
    if (syncShittimChestState()) changed++;
    return changed;
  }

  return (changes?: number | ReadonlySet<number>) => {
    const run = async () => {
      try {
        return await clean(typeof changes === 'number' ? new Set([changes]) : changes);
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

  // 无楼号的结构事件优先，合并窗口内其余事件交给整档整理。
  let dirty: Set<number> | undefined;
  const schedule = (delayMs = 350, messageId?: number) => {
    if (disposed) return;
    if (messageId === undefined) dirty = undefined;
    else dirty?.add(messageId);
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (disposed) return;
      const ids = dirty;
      dirty = new Set();
      void cleanup(ids).catch(error => console.error('[学园状态] V2 存储整理失败:', error));
    }, delayMs);
  };

  const listeners = [
    ...[tavern_events.MESSAGE_SENT, tavern_events.MESSAGE_RECEIVED, tavern_events.MESSAGE_EDITED,
      tavern_events.MESSAGE_SWIPED].map(event => eventOn(event, (id: number) => schedule(350, id))),
    ...[tavern_events.MESSAGE_DELETED, tavern_events.MESSAGE_SWIPE_DELETED, tavern_events.CHAT_CHANGED,
      'chatLoaded'].map(event => eventOn(event, () => schedule())),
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
