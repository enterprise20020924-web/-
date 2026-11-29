import { readHostChat } from './host-context';
import {
  commitLedgerStateAt,
  migrateLegacyFloorStateToV2,
  pruneOrphanLedgerEntries,
  refreshLegacyShittimWorldbookNeed,
  syncShittimChestState,
} from './ledger-store';
import { readAmamiState } from './model';
import { hydrateAmamiState, inheritAmamiState } from './persistence';

function findTargetMessageForMvuCommit(messageContent: string): { messageId: number; swipeId: number } | null {
  const chat = readHostChat();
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
    hydrateAmamiState(variables);
    const target = findTargetMessageForMvuCommit(message_content);
    if (!target) return;
    commitLedgerStateAt(readAmamiState(variables), target.messageId, target.swipeId);
  });

  const syncRuntimeState = () => {
    migrateLegacyFloorStateToV2();
    pruneOrphanLedgerEntries();
    syncShittimChestState();
  };

  const renderedListeners = [tavern_events.CHARACTER_MESSAGE_RENDERED, tavern_events.USER_MESSAGE_RENDERED].map(event =>
    eventOn(event, () => {
      syncShittimChestState();
    }),
  );

  const lifecycleListeners = [
    tavern_events.MESSAGE_DELETED,
    tavern_events.MESSAGE_SWIPED,
    tavern_events.CHAT_CHANGED,
    'chatLoaded',
  ].map(event =>
    eventOn(event, () => {
      syncRuntimeState();
      if (event === tavern_events.CHAT_CHANGED || event === 'chatLoaded') {
        void refreshLegacyShittimWorldbookNeed(true).then(() => syncShittimChestState());
      }
    }),
  );

  syncRuntimeState();
  void refreshLegacyShittimWorldbookNeed(true).then(() => syncShittimChestState());

  return () => {
    started.stop();
    ended.stop();
    writing.stop();
    renderedListeners.forEach(listener => listener.stop());
    lifecycleListeners.forEach(listener => listener.stop());
  };
}
