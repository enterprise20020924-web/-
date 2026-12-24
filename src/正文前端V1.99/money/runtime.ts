import { settleMoney } from './ledger';
import { commitAmamiStateForMessage, hydrateAmamiState } from '../state/persistence';
import { runSharedLatestMvuTransaction } from '../state/mvu-transaction-lock';

export function installMoneyRuntime(): () => void {
  const started = eventOn('mag_variable_update_started', (data: Mvu.MvuData) => {
    settleMoney(data);
  });
  const ended = eventOn('mag_variable_update_ended', (data: Mvu.MvuData, previous: Mvu.MvuData) => {
    settleMoney(data, previous);
  });
  // 兼容仍使用旧字段名的角色卡 ZOD：它不能把新余额字段删掉或写回旧名称。
  const validated = eventMakeLast('mag_variable_update_ended_for_zod', (data: Mvu.MvuData, previous: Mvu.MvuData) => {
    settleMoney(data, previous);
  });
  const writing = eventOn('mag_before_message_update', ({ variables }: { variables: Mvu.MvuData }) => {
    settleMoney(variables);
  });
  let disposed = false;
  void waitGlobalInitialized('Mvu').then(async () => {
    if (disposed) return;
    await runSharedLatestMvuTransaction('初始信用点对齐', async () => {
      if (disposed) return;
      const data = Mvu.getMvuData({ type: 'message', message_id: 'latest' });
      if (!data?.stat_data) return;
      // 从聊天账本恢复到内存本身无需重写楼层。
      hydrateAmamiState(data);
      if (settleMoney(data)) {
        const writePayload = commitAmamiStateForMessage(data, 'latest');
        await Mvu.replaceMvuData(writePayload, { type: 'message', message_id: 'latest' });
      }
    });
  });
  return () => {
    disposed = true;
    started.stop();
    ended.stop();
    validated.stop();
    writing.stop();
  };
}
