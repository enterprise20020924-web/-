import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../phone/terminal/shared/mvuStore';
import { currentFloorIndex, getCurrentNarrativeFloor, installNarrativeFloorIndex } from './narrative-floor-index';
export { getCurrentNarrativeFloor } from './narrative-floor-index';
import { hydrateAmamiState } from '../state/persistence';
import {
  AMAMI_ALL_PASS_ITEM_NAME,
  STUDENT_ALLOWANCE_PROMPT_CONTENT,
  STUDENT_ALLOWANCE_PROMPT_ID,
  needsStudentAllowance,
  ensureAmamiAllPass,
  settleStudentAllowance,
} from './allowance';

export function installAllowanceRuntime(): () => void {
  const stopIndex = installNarrativeFloorIndex();
  let disposed = false;
  let syncTimer: ReturnType<typeof setTimeout> | undefined;

  const notifyAllPassGranted = () => {
    if (typeof toastr !== 'undefined') {
      toastr.success(`已获得永久道具「${AMAMI_ALL_PASS_ITEM_NAME}」，校内消费全部刷卡免费`, AMAMI_ALL_PASS_ITEM_NAME);
    }
  };

  const syncLatestAllowance = async (mode: 'advance' | 'baseline') => {
    if (disposed) return;
    try {
      await runLatestMvuTransaction('天海学生津贴同步', async () => {
        if (disposed) return;
        const data = await getLatestMvuData();
        if (!data?.stat_data) return;
        const floor = getCurrentNarrativeFloor(undefined, undefined, true);
        if (!needsStudentAllowance(data, floor, mode)) return;
        const result = settleStudentAllowance(data, floor, { mode });
        if (result.changed) {
          await replaceLatestMvuData(data);
        }
        if (result.grantedAllPass) {
          notifyAllPassGranted();
        }
      });
    } catch (error) {
      console.warn('[天海学生津贴] 同步失败:', error);
    }
  };

  const scheduleSync = (mode: 'advance' | 'baseline', delayMs: number) => {
    if (syncTimer !== undefined) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      syncTimer = undefined;
      void syncLatestAllowance(mode);
    }, delayMs);
  };

  const ended = eventOn('mag_variable_update_ended', (data: Mvu.MvuData) => {
    if (ensureAmamiAllPass(data)) {
      notifyAllPassGranted();
    }
  });

  const beforeWrite = eventOn(
    'mag_before_message_update',
    ({ variables, message_content }: { variables: Mvu.MvuData; message_content?: string }) => {
      const index = currentFloorIndex(true);
      const target = typeof message_content === 'string' ? index?.find(message_content) : undefined;
      hydrateAmamiState(variables, target ?? 'latest');
      const mode = target !== undefined && !index!.isNarrativeRole(target) ? 'baseline' : 'advance';
      const floor = index ? index.count(target, message_content) : getCurrentNarrativeFloor();
      const result = settleStudentAllowance(variables, floor, { mode });
      if (result.grantedAllPass) {
        notifyAllPassGranted();
      }
    },
  );

  // 若某个 AI 正文楼层未输出变量更新块，收信后再以同一楼层游标补发一次（已发则跳过）。
  const received = eventOn(tavern_events.MESSAGE_RECEIVED, () => {
    scheduleSync('advance', 350);
  });

  const baselineListeners = [tavern_events.CHAT_CHANGED, 'chatLoaded', tavern_events.MESSAGE_SWIPED].map(event =>
    eventOn(event, () => {
      scheduleSync('baseline', 250);
    }),
  );

  const prompt =
    typeof injectPrompts === 'function'
      ? injectPrompts([
          {
            id: STUDENT_ALLOWANCE_PROMPT_ID,
            position: 'in_chat',
            depth: 0,
            role: 'system',
            should_scan: false,
            content: STUDENT_ALLOWANCE_PROMPT_CONTENT,
          },
        ])
      : null;

  if (typeof waitGlobalInitialized === 'function') {
    void waitGlobalInitialized('Mvu').then(() => {
      if (!disposed) scheduleSync('baseline', 100);
    });
  }

  return () => {
    disposed = true;
    if (syncTimer !== undefined) {
      clearTimeout(syncTimer);
      syncTimer = undefined;
    }
    stopIndex();
    ended.stop();
    beforeWrite.stop();
    received.stop();
    baselineListeners.forEach(listener => listener.stop());
    prompt?.uninject();
  };
}
