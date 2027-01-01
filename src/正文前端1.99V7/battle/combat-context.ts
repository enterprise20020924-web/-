import { klona } from 'klona';
import { commitInlineCombatData } from './inline-commit';
import { generateCombatNarration, type InlineCombatSession } from './inline-session';
import { commitAmamiStateForMessage } from '../state/persistence';
import { prepareDataForMessageWrite } from '../state/ledger-store';

/** Each frame starts from its own fight floor and follows only its own appended narration. */
export async function createCombatGlobals(sourceMessageId: number, session?: InlineCombatSession) {
  await waitGlobalInitialized('Mvu');
  let variableMessageId = session?.variableMessageId ?? sourceMessageId;
  const readSnapshots = new WeakMap<Mvu.MvuData, Mvu.MvuData>();

  const resolveOption = (option: VariableOption): VariableOption =>
    option.type === 'message' &&
    (option.message_id === undefined || option.message_id === 'latest' || option.message_id === -1)
      ? { ...option, message_id: variableMessageId }
      : option;

  const scopedMvu: typeof Mvu = {
    ...Mvu,
    getMvuData: option => {
      const resolved = resolveOption(option);
      if (session && resolved.type === 'message' && resolved.message_id === variableMessageId) {
        const data = klona(session.data);
        readSnapshots.set(data, session.data);
        return data;
      }
      return Mvu.getMvuData(resolved);
    },
    replaceMvuData: (data, option) => {
      const resolved = resolveOption(option);
      return session && resolved.type === 'message' && resolved.message_id === variableMessageId
        ? commitInlineCombatData(session, data, readSnapshots.get(data), readSnapshots)
        : Mvu.replaceMvuData(data, resolved);
    },
  };

  const normalizeName = (name: string) =>
    String(name || '')
      .replace(/[\s·・•\-_()（）【】[\]]+/g, '')
      .trim();

  const sanitizeDataForAppendedFloor = (sourceData: Mvu.MvuData, battleOutcome?: string) => {
    const cleaned = prepareDataForMessageWrite(klona(sourceData), 'latest');
    if (cleaned?.stat_data?.性斗系统 && typeof cleaned.stat_data.性斗系统 === 'object') {
      // 新建战后楼层清空对手名，避免下楼 AI 漏填时点 E 误拉起旧对手或 Boss 阶段名。
      cleaned.stat_data.性斗系统 = {
        ...cleaned.stat_data.性斗系统,
        对手名称: '',
      };
    }
    const meta = session?.narrationMeta;
    if (
      meta?.origin === 'manual' &&
      meta.canonicalEnemyName &&
      battleOutcome !== 'draw_escape' &&
      cleaned?.stat_data?.关系系统 &&
      typeof cleaned.stat_data.关系系统 === 'object'
    ) {
      const present = Array.isArray(cleaned.stat_data.关系系统.在场人物)
        ? cleaned.stat_data.关系系统.在场人物.map((item: unknown) => String(item || '').trim()).filter(Boolean)
        : [];
      const targetKey = normalizeName(meta.canonicalEnemyName);
      if (targetKey && !present.some((name: string) => normalizeName(name) === targetKey)) {
        cleaned.stat_data.关系系统 = {
          ...cleaned.stat_data.关系系统,
          在场人物: [...present, meta.canonicalEnemyName],
        };
      }
    }
    return cleaned;
  };

  const appendCombatMessages: typeof createChatMessages = async (messages, options) => {
    if (messages.length === 0) return;
    const data = scopedMvu.getMvuData({ type: 'message', message_id: 'latest' });
    const battleOutcome = messages.find(message => typeof (message.extra as any)?.bp_battle_outcome === 'string')
      ?.extra?.bp_battle_outcome as string | undefined;
    const cleanedData = sanitizeDataForAppendedFloor(data, battleOutcome);
    const appendsToEnd = options?.insert_before === undefined || options.insert_before === 'end';
    const beforeCount = appendsToEnd ? SillyTavern.chat.length : 0;

    await createChatMessages(
      messages.map(message => ({
        ...message,
        data: message.data
          ? sanitizeDataForAppendedFloor(message.data as Mvu.MvuData, battleOutcome)
          : klona(cleanedData),
      })),
      options,
    );

    if (appendsToEnd) {
      const latestMsg = getChatMessages(-1)[0];
      const endMessageId = latestMsg?.message_id ?? Math.max(0, SillyTavern.chat.length - 1);
      const startMessageId = Math.max(beforeCount, endMessageId - messages.length + 1);
      for (let floorId = startMessageId; floorId <= endMessageId; floorId += 1) {
        commitAmamiStateForMessage(data, floorId);
      }
      variableMessageId = endMessageId;
      if (session) session.variableMessageId = variableMessageId;
    }
  };

  const helper = {
    getVariables: (option: VariableOption) => getVariables(resolveOption(option)),
    replaceVariables: (data: Record<string, any>, option: VariableOption) =>
      replaceVariables(data, resolveOption(option)),
    insertOrAssignVariables: (data: Record<string, any>, option: VariableOption) =>
      insertOrAssignVariables(data, resolveOption(option)),
    getChatMessages,
    createChatMessages: appendCombatMessages,
    deleteChatMessages,
    generate: generateCombatNarration,
    triggerSlash,
  };

  return {
    ...helper,
    TavernHelper: helper,
    Mvu: scopedMvu,
    waitGlobalInitialized,
    getCurrentMessageId: () => sourceMessageId,
    getScriptId,
    SillyTavern,
    _,
    toastr,
  };
}
