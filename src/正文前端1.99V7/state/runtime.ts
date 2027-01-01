import { batchHostSaves, getHostSillyTavernContext, type HostChatMessage } from './host-context';
import {
  commitLedgerStateAt,
  invalidateLedgerFrom,
  migrateLegacyFloorStateToV2,
  pruneOrphanLedgerEntries,
  refreshLegacyShittimWorldbookNeed,
  removeLedgerSwipe,
  syncShittimChestState,
  trackLedgerChat,
} from './ledger-store';
import { readAmamiState } from './model';
import { hydrateAmamiState, inheritAmamiState } from './persistence';

function findTargetMessageForMvuCommit(chat: HostChatMessage[] | undefined, messageContent: string) {
  if (!chat || chat.length === 0) return null;
  for (let messageId = chat.length - 1; messageId >= 0; messageId -= 1) {
    const entry = chat[messageId];
    if (!entry) continue;
    const swipeId = entry.swipe_id ?? 0;
    const activeText =
      Array.isArray(entry.swipes) && typeof entry.swipes[swipeId] === 'string'
        ? entry.swipes[swipeId]
        : (entry.mes ?? '');
    if (activeText === messageContent) {
      return { messageId, swipeId };
    }
  }
  return null;
}

export function installAmamiStateRuntime(): () => void {
  // 1. 变量更新开始前先从 chatMetadata.amami_ledger_v2 注入内存账本，供 money/bank/progression 使用。
  const started = eventMakeFirst('mag_variable_update_started', (data: Mvu.MvuData) => {
    hydrateAmamiState(data);
  });

  // 2. 变量更新结束时确保候选对象先继承前态内存账本。
  const ended = eventMakeFirst('mag_variable_update_ended', (data: Mvu.MvuData, previous: Mvu.MvuData) => {
    inheritAmamiState(data, previous);
  });

  // 3. 在其他模块的 BEFORE_MESSAGE_UPDATE（如 bank 计息、money 结算、经验结算）全部完成后，
  //    把最终账本直接以稀疏差量提交到 chatMetadata.amami_ledger_v2。
  //    MVU 本身不写入外部根字段，因此楼层变量天然不背重型账本，也无需渲染后二次补写。
  const writing = eventMakeLast('mag_before_message_update', ({ variables, message_content }) => {
    const ctx = getHostSillyTavernContext();
    const target = findTargetMessageForMvuCommit(ctx?.chat, message_content);
    if (!ctx || !target) return;
    batchHostSaves(ctx, () => {
      hydrateAmamiState(variables, target.messageId, target.swipeId, ctx);
      commitLedgerStateAt(readAmamiState(variables), target.messageId, target.swipeId, ctx);
    });
  });

  let loadRevision = 0;
  const loadChat = () => {
    const revision = ++loadRevision;
    const ctx = getHostSillyTavernContext();
    trackLedgerChat(ctx);
    if (!ctx) return;
    batchHostSaves(ctx, () => {
      const store = migrateLegacyFloorStateToV2(ctx);
      pruneOrphanLedgerEntries(ctx, true, store);
      syncShittimChestState(ctx, store);
    });
    void refreshLegacyShittimWorldbookNeed(false).then(() => {
      if (loadRevision === revision) syncShittimChestState();
    });
  };

  const listeners = [
    ...[tavern_events.MESSAGE_SENT, tavern_events.MESSAGE_RECEIVED, tavern_events.MESSAGE_UPDATED, tavern_events.MESSAGE_EDITED]
      .map(event => eventMakeFirst(event, (id: number) => invalidateLedgerFrom(id))),
    ...[tavern_events.CHARACTER_MESSAGE_RENDERED, tavern_events.USER_MESSAGE_RENDERED, tavern_events.MESSAGE_SWIPED]
      .map(event => eventMakeFirst(event, (id: number) => {
        const ctx = getHostSillyTavernContext();
        invalidateLedgerFrom(id, ctx?.chat);
        syncShittimChestState(ctx);
      })),
    eventMakeFirst(tavern_events.MESSAGE_SWIPE_DELETED ?? 'message_swipe_deleted', ({ messageId, swipeId }) => {
      const ctx = getHostSillyTavernContext();
      if (!ctx) return;
      batchHostSaves(ctx, () => {
        removeLedgerSwipe(messageId, swipeId, ctx);
        syncShittimChestState(ctx);
      });
    }),
    eventMakeFirst(tavern_events.MESSAGE_DELETED, () => {
      const ctx = getHostSillyTavernContext();
      if (!ctx) return;
      batchHostSaves(ctx, () => {
        // 部分宿主只报告删楼后的长度，中间楼也可能已经移动。
        invalidateLedgerFrom(0, ctx.chat);
        pruneOrphanLedgerEntries(ctx, true);
        syncShittimChestState(ctx);
      });
    }),
    eventMakeFirst(tavern_events.CHAT_CHANGED, loadChat),
    eventMakeFirst(tavern_events.MORE_MESSAGES_LOADED, () => trackLedgerChat(getHostSillyTavernContext())),
    eventMakeFirst('chatLoaded', loadChat),
  ];

  loadChat();

  return () => {
    started.stop();
    ended.stop();
    writing.stop();
    listeners.forEach(listener => listener.stop());
    loadRevision++;
    trackLedgerChat(undefined);
  };
}
