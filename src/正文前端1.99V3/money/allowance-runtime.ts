import { klona } from 'klona';
import { countNarrativeFloors } from '../bank/loan';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../phone/terminal/shared/mvuStore';
import { readHostChat } from '../state/host-context';
import { hydrateAmamiState } from '../state/persistence';
import {
  AMAMI_ALL_PASS_ITEM_NAME,
  STUDENT_ALLOWANCE_PROMPT_CONTENT,
  STUDENT_ALLOWANCE_PROMPT_ID,
  countNarrativeFloorsFromHostChat,
  ensureAmamiAllPass,
  settleStudentAllowance,
} from './allowance';

function findTargetMessageByContent(messageContent: string): { messageId: number; isAssistantNarrative: boolean } | null {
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
      return {
        messageId,
        isAssistantNarrative: messageId > 0 && !entry.is_user && !entry.is_system,
      };
    }
  }
  return null;
}

export function getCurrentNarrativeFloor(upToMessageId?: number, overrideContent?: string): number {
  const chat = readHostChat();
  if (chat) {
    return countNarrativeFloorsFromHostChat(chat, upToMessageId, overrideContent);
  }
  if (typeof getChatMessages === 'function') {
    const end = upToMessageId === undefined ? '{{lastMessageId}}' : String(Math.max(0, upToMessageId));
    return countNarrativeFloors(getChatMessages(`0-${end}`, { role: 'assistant' }));
  }
  return 0;
}

export function installAllowanceRuntime(): () => void {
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
        const source = await getLatestMvuData();
        if (!source?.stat_data) return;
        const data = klona(source);
        hydrateAmamiState(data);
        const result = settleStudentAllowance(data, getCurrentNarrativeFloor(), { mode });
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
      hydrateAmamiState(variables);
      const target = typeof message_content === 'string' ? findTargetMessageByContent(message_content) : null;
      if (target && !target.isAssistantNarrative) {
        settleStudentAllowance(variables, getCurrentNarrativeFloor(target.messageId), { mode: 'baseline' });
        return;
      }
      const floor = target
        ? getCurrentNarrativeFloor(target.messageId, message_content)
        : getCurrentNarrativeFloor();
      const result = settleStudentAllowance(variables, floor, { mode: 'advance' });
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
    ended.stop();
    beforeWrite.stop();
    received.stop();
    baselineListeners.forEach(listener => listener.stop());
    prompt?.uninject();
  };
}
