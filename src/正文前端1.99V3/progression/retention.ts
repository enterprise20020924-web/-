import { migrateAndArchiveChatDialogueMaps } from '../engine/dialogue-map-store';
import { getHostCharacterKey, getHostChatId } from '../state/host-context';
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

/** 保留旧版离线单测接口，供显式传入 readMessages/writeMessages 的用例使用。 */
export function createProgressionCleanup(runtime: CleanupRuntime) {
  const owner = runtime.characterKey();
  let running = false;
  return async () => {
    if (!owner || running || runtime.characterKey() !== owner) return 0;
    const chat = runtime.chatKey();
    if (!chat) return 0;
    if (runtime.readMessages && runtime.writeMessages) {
      const updates = planProgressionCleanup(runtime.readMessages());
      if (!updates.length || runtime.characterKey() !== owner || runtime.chatKey() !== chat) return 0;
      running = true;
      try {
        await runtime.writeMessages(updates);
        return updates.length;
      } finally {
        running = false;
      }
    }
    running = true;
    try {
      migrateLegacyFloorStateToV2();
      const pruned = pruneOrphanLedgerEntries();
      const shittimChanged = syncShittimChestState();
      const mapResult = await migrateAndArchiveChatDialogueMaps();
      return pruned + (shittimChanged ? 1 : 0) + mapResult.migrated + mapResult.removedUserCopies + mapResult.archived;
    } finally {
      running = false;
    }
  };
}

/**
 * V2 存储整理器：
 * - 不再往历史楼层变量写入 `_amamiState.delta`；
 * - 切聊天 / 删楼 / 接收新消息后执行轻量化整理：一次性迁出老存档、清理孤儿账本、删除用户楼误克隆的台词映射，
 *   并把超出热窗口的旧台词映射沉降到 TT extension.store / IndexedDB。
 */
export function installProgressionCleanup(): () => void {
  const cleanup = createProgressionCleanup({
    characterKey: () => getHostCharacterKey(),
    chatKey: () => getHostChatId() || null,
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;

  const schedule = (delayMs = 350) => {
    if (disposed) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (disposed) return;
      void cleanup().catch(error => console.error('[学园状态] V2 存储整理失败:', error));
    }, delayMs);
  };

  const events = [
    tavern_events.MESSAGE_DELETED,
    tavern_events.MESSAGE_SWIPED,
    tavern_events.MESSAGE_RECEIVED,
    tavern_events.CHAT_CHANGED,
    'chatLoaded',
  ];
  const subscribe = eventOn as unknown as (event: string, callback: () => void) => { stop: () => void };
  const listeners = events.map(event => subscribe(event, () => schedule(350)));
  schedule(150);

  return () => {
    disposed = true;
    clearTimeout(timer);
    listeners.forEach(listener => listener.stop());
  };
}
