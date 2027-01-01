import { computed, shallowReactive, toValue, type MaybeRefOrGetter } from 'vue';
import { klona } from 'klona';
import { ensureMoney } from '../money/ledger';
import { AMAMI_STATE_KEY } from '../state/model';
import { hydrateAmamiState } from '../state/persistence';
import { captureHostChatGuard, readHostChat, scheduleHostChatSave } from '../state/host-context';
import { isPlainObject } from '../state/compact';
import { resolveHostDeviceMode } from '../device-mode';
import { resolveOrdinaryDuel } from './duel-access';
import { isTrainingTier, type ChallengeId } from '../training/roster';
import type { CombatDesign, CombatNarrationMeta, CombatPageApi } from '../../性斗（Battle Fuck）/integration/embedded-context';

const EXTRA_KEY = 'bp_inline_battle_v198';
export const PLAYER_KEYS = ['角色基础', '基础属性', '核心状态', '技能系统', '物品系统', '永久状态', '临时状态'];
const sessions = shallowReactive(new Map<number, InlineCombatSession>());
let combatNarrationDepth = 0;

export interface InlineCombatSession {
  id: string;
  sourceMessageId: number;
  variableMessageId: number;
  swipeId: number;
  enemyName: string;
  challengeId?: ChallengeId;
  narrationMeta?: CombatNarrationMeta;
  visible: boolean;
  opened: boolean;
  entrancePending: boolean;
  design?: CombatDesign;
  data: Mvu.MvuData;
  playerData: Record<string, unknown>;
  writing: number;
  playerRefreshPending: boolean;
  api?: CombatPageApi;
  dispose?: () => void;
}

export function readPlayerData(data: Mvu.MvuData) {
  return _.pick(data.stat_data, PLAYER_KEYS);
}

function makeSession(
  sourceMessageId: number,
  data: Mvu.MvuData,
  id: string,
  opened: boolean,
  narrationMeta?: CombatNarrationMeta,
  challengeId?: ChallengeId,
) {
  hydrateAmamiState(data, sourceMessageId);
  ensureMoney(data);
  return shallowReactive<InlineCombatSession>({
    id,
    sourceMessageId,
    variableMessageId: sourceMessageId,
    swipeId: SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0,
    enemyName: data.stat_data.性斗系统.对手名称,
    challengeId,
    narrationMeta,
    visible: opened,
    opened,
    entrancePending: opened,
    data,
    playerData: readPlayerData(data),
    writing: 0,
    playerRefreshPending: false,
  });
}

export function useInlineCombat(messageId: MaybeRefOrGetter<number>) {
  return computed(() => sessions.get(toValue(messageId)));
}

export function attachInlineCombatView(session: InlineCombatSession, disposeFrame: () => void) {
  const phone = resolveHostDeviceMode() === 'phone';
  const playEntrance = session.entrancePending && !phone;
  session.entrancePending = false;
  session.dispose = disposeFrame;
  return {
    playEntrance,
    phone,
    setApi(api: CombatPageApi | undefined) {
      if (session.dispose === disposeFrame) session.api = api;
    },
    setDesign(design: CombatDesign) {
      if (session.dispose === disposeFrame) session.design = design;
    },
    detach() {
      if (session.dispose !== disposeFrame) return;
      session.dispose = undefined;
      session.api = undefined;
    },
  };
}

function normalizeBattleCharacterKey(name: string): string {
  return String(name || '')
    .replace(/[\s·・•\-_()（）【】[\]]+/g, '')
    .trim();
}

function buildManualNarrationMeta(data: Mvu.MvuData, enemyName: string, challengeNote?: string): CombatNarrationMeta {
  const presentRaw = data?.stat_data?.关系系统?.在场人物;
  const presentCharacters = Array.isArray(presentRaw)
    ? presentRaw.map(item => String(item || '').trim()).filter(Boolean)
    : [];
  const enemyKey = normalizeBattleCharacterKey(enemyName);
  const wasPresent = presentCharacters.some(name => normalizeBattleCharacterKey(name) === enemyKey);
  const preBattleLocation = String(data?.stat_data?.位置系统?.地点名称 ?? '').trim() || undefined;
  const preBattleTime = String(data?.stat_data?.时间系统?.时间 ?? '').trim() || undefined;
  const trimmedNote = String(challengeNote || '').trim().slice(0, 200) || undefined;
  return {
    origin: 'manual',
    canonicalEnemyName: enemyName,
    wasPresent,
    preBattleLocation,
    preBattleTime,
    presentCharacters,
    challengeNote: trimmedNote,
  };
}

export async function startInlineCombat(
  sourceMessageId: number,
  selectedEnemyName?: string,
  optionText?: string,
  challengeNote?: string,
) {
  await waitGlobalInitialized('Mvu');
  const source = Mvu.getMvuData({ type: 'message', message_id: sourceMessageId });
  const { enemyName, duelLock } = resolveOrdinaryDuel(source.stat_data, selectedEnemyName, optionText);
  if (duelLock) throw new Error(duelLock);
  if (!enemyName) throw new Error('当前楼层未指定对手，请从什亭之匣选择人物。');
  const data = klona(source);
  data.stat_data.性斗系统 = { ...data.stat_data.性斗系统, 对手名称: enemyName };
  const narrationMeta =
    selectedEnemyName !== undefined ? buildManualNarrationMeta(data, enemyName, challengeNote) : undefined;
  return openCombat(sourceMessageId, data, narrationMeta);
}

export async function startCampusChallenge(sourceMessageId: number, challengeId: ChallengeId) {
  const assertChat = captureHostChatGuard();
  const floor = readHostChat()?.[sourceMessageId];
  const swipeId = floor?.swipe_id ?? 0;
  const [{ resolveChallengeTarget }] = await Promise.all([
    import(/* webpackChunkName: "campus-challenge-access" */ '../training/access'),
    waitGlobalInitialized('Mvu'),
  ]);
  assertChat();
  if (floor !== readHostChat()?.[sourceMessageId] || swipeId !== (floor?.swipe_id ?? 0)) {
    throw new Error('楼层或回复已切换，请重新选择对手');
  }
  const source = Mvu.getMvuData({ type: 'message', message_id: sourceMessageId });
  const enemyName = resolveChallengeTarget(challengeId, sourceMessageId, source);
  const data = klona(source);
  data.stat_data.性斗系统 = {
    对手名称: enemyName,
    性斗类型: isTrainingTier(challengeId) ? '日常切磋' : '决斗',
    胜负规则: { 高潮次数上限: 1, 允许认输: true },
  };
  return openCombat(sourceMessageId, data, undefined, challengeId);
}

async function openCombat(
  sourceMessageId: number, data: Mvu.MvuData, narrationMeta?: CombatNarrationMeta, challengeId?: ChallengeId,
) {
  const enemyName = data.stat_data.性斗系统.对手名称 as string;
  const previous = sessions.get(sourceMessageId);
  const id = crypto.randomUUID();
  const swipeId = SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0;
  const battleExtraRecord = {
    id,
    swipeId,
    config: klona(data.stat_data.性斗系统),
    narrationMeta,
    challengeId,
    preBattleSnapshot: {
      stamina: Number(data.stat_data.核心状态?.$耐力 ?? 0) || 0,
      pleasure: Number(data.stat_data.核心状态?.$快感 ?? 0) || 0,
    },
  };
  const hostMsg = readHostChat()?.[sourceMessageId];
  if (hostMsg) {
    if (!isPlainObject(hostMsg.extra)) hostMsg.extra = {};
    hostMsg.extra[EXTRA_KEY] = battleExtraRecord;
    if (Array.isArray(hostMsg.swipe_info) && isPlainObject(hostMsg.swipe_info[swipeId])) {
      if (!isPlainObject(hostMsg.swipe_info[swipeId]!.extra)) hostMsg.swipe_info[swipeId]!.extra = {};
      hostMsg.swipe_info[swipeId]!.extra![EXTRA_KEY] = battleExtraRecord;
    }
    scheduleHostChatSave();
  } else {
    const message = getChatMessages(sourceMessageId)[0];
    await setChatMessages(
      [{ message_id: sourceMessageId, extra: { ...message.extra, [EXTRA_KEY]: battleExtraRecord } }],
      { refresh: 'none' },
    );
  }
  previous?.dispose?.();
  sessions.set(sourceMessageId, makeSession(sourceMessageId, data, id, true, narrationMeta, challengeId));
  return enemyName;
}

export function currentBattleRecord(session: InlineCombatSession) {
  const message = readHostChat()?.[session.sourceMessageId];
  if (sessions.get(session.sourceMessageId) !== session || !message || (message.swipe_id ?? 0) !== session.swipeId) return;
  const record = message.swipe_info?.[session.swipeId]?.extra?.[EXTRA_KEY] ?? message.extra?.[EXTRA_KEY];
  if (record?.id === session.id) return record;
}

export function markBattleSettled(session: InlineCombatSession) {
  const message = readHostChat()?.[session.sourceMessageId];
  for (const extra of [message?.extra, message?.swipe_info?.[session.swipeId]?.extra]) {
    const record = extra?.[EXTRA_KEY];
    if (record?.id === session.id) record.settled = true;
  }
  scheduleHostChatSave();
}

export async function restoreInlineCombat(sourceMessageId: number) {
  if (sessions.has(sourceMessageId)) return;
  const hostMsg = readHostChat()?.[sourceMessageId];
  const swipeId = hostMsg?.swipe_id ?? SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0;
  const record =
    hostMsg?.swipe_info?.[swipeId]?.extra?.[EXTRA_KEY] ??
    (hostMsg ? hostMsg.extra?.[EXTRA_KEY] : getChatMessages(sourceMessageId)[0]?.extra?.[EXTRA_KEY]);
  if (!record?.config?.对手名称 || record.swipeId !== swipeId || (record.challengeId && record.settled)) return;
  await waitGlobalInitialized('Mvu');
  if (sessions.has(sourceMessageId)) return;
  const data = klona(Mvu.getMvuData({ type: 'message', message_id: sourceMessageId }));
  data.stat_data.性斗系统 = klona(record.config);
  const narrationMeta = isPlainObject(record.narrationMeta)
    ? (klona(record.narrationMeta) as CombatNarrationMeta)
    : undefined;
  sessions.set(sourceMessageId, makeSession(sourceMessageId, data, record.id, false, narrationMeta, record.challengeId));
}

export function showInlineCombat(messageId: number) {
  const session = sessions.get(messageId);
  if (!session) return;
  session.opened = true;
  session.visible = true;
}

export function hideInlineCombat(messageId: number) {
  const session = sessions.get(messageId);
  if (session) session.visible = false;
}

export function discardInlineCombat(messageId: number) {
  sessions.get(messageId)?.dispose?.();
  sessions.delete(messageId);
}

export function clearInlineCombats() {
  [...sessions.keys()].forEach(discardInlineCombat);
}

export function getInlineCombatMessageIds() {
  return [...sessions.values()].filter(session => session.opened).map(session => session.sourceMessageId);
}

/** 只沿改动路径复制对象；数组是一个值，缺少的键表示删除。 */
export function mergeFields(
  target: Record<string, any>,
  before: Record<string, any>,
  after: Record<string, any>,
  exclusions?: Map<string, Set<string>>,
  group = '',
  inventoryMerger?: (live: Record<string, any>, before: Record<string, any>, after: Record<string, any>) => Record<string, any>,
) {
  let result = target;
  const excluded = exclusions?.get(group);
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (excluded?.has(key)) continue;
    const had = Object.hasOwn(before, key),
      has = Object.hasOwn(after, key);
    if (had === has && _.isEqual(before[key], after[key])) continue;
    const exists = Object.hasOwn(target, key);
    if (exists === has && _.isEqual(target[key], after[key])) continue;
    const childExclusions = group === '' && exclusions?.has(key) ? exclusions : undefined;
    const objects = _.isPlainObject(before[key]) && _.isPlainObject(after[key]);
    if (
      objects ||
      (childExclusions && (had ? _.isPlainObject(before[key]) : true) && (has ? _.isPlainObject(after[key]) : true))
    ) {
      const current = _.isPlainObject(target[key]) ? target[key] : {};
      const branch =
        inventoryMerger && group === '物品系统' && key === '背包' && objects
          ? inventoryMerger(current, before[key], after[key])
          : mergeFields(current, before[key] ?? {}, after[key] ?? {}, childExclusions, key, inventoryMerger);
      if (branch === current && (exists || !has)) continue;
      if (result === target) result = { ...target };
      if (!has && !Object.keys(branch).length) delete result[key];
      else result[key] = branch;
    } else {
      if (result === target) result = { ...target };
      if (!has) delete result[key];
      else result[key] = typeof after[key] === 'object' && after[key] !== null ? klona(after[key]) : after[key];
    }
  }
  return result;
}

export function syncSessionPlayer(session: InlineCombatSession, latest: Mvu.MvuData, base = session.data) {
  const player = readPlayerData(latest);
  const stats = mergeFields(base.stat_data, session.playerData, player);
  const oldLedger = base[AMAMI_STATE_KEY];
  const ledger = latest[AMAMI_STATE_KEY];
  const envelope = oldLedger && ledger ? mergeFields(oldLedger, oldLedger, ledger) : ledger;
  if (stats !== base.stat_data) session.playerData = _.pick(stats, PLAYER_KEYS);
  if (stats !== base.stat_data || envelope !== oldLedger) {
    session.data = { ...base, stat_data: stats, [AMAMI_STATE_KEY]: envelope };
  } else if (base !== session.data) session.data = base;
}

export function refreshInlineCombatPlayers(messageId?: number) {
  sessions.forEach(session => {
    if (session.writing || (messageId !== undefined && messageId !== session.variableMessageId)) return;
    const latest = Mvu.getMvuData({ type: 'message', message_id: session.variableMessageId });
    hydrateAmamiState(latest, session.variableMessageId);
    ensureMoney(latest);
    const previousPlayer = session.playerData;
    syncSessionPlayer(session, latest);
    if (session.playerData !== previousPlayer) requestPlayerRefresh(session);
  });
}

export function requestPlayerRefresh(session: InlineCombatSession) {
  session.playerRefreshPending = session.api === undefined;
  void session.api?.refreshPlayer();
}

/**
 * 删掉前序楼层会导致后续消息下标前移。按不可变会话 id 重新定位存活楼层，
 * 平滑迁移 sessions 键与 variableMessageId，只销毁真正已被删除的会话。
 */
export function reconcileInlineCombatIndices() {
  if (sessions.size === 0) return;
  const chat = readHostChat() ?? SillyTavern.chat;
  if (!Array.isArray(chat)) {
    pruneInlineCombats();
    return;
  }

  const locatedById = new Map<string, { messageId: number; swipeId: number }>();
  for (let i = 0; i < chat.length; i += 1) {
    const msg = chat[i];
    if (!msg) continue;
    const swipeId = msg.swipe_id ?? 0;
    const record = msg.swipe_info?.[swipeId]?.extra?.[EXTRA_KEY] ?? msg.extra?.[EXTRA_KEY];
    if (record?.id && record.swipeId === swipeId) locatedById.set(String(record.id), { messageId: i, swipeId });
  }

  const remapped: Array<[number, InlineCombatSession]> = [];
  for (const [oldMessageId, session] of [...sessions.entries()]) {
    const located = locatedById.get(session.id);
    if (!located || located.swipeId !== session.swipeId) {
      session.dispose?.();
      sessions.delete(oldMessageId);
      continue;
    }
    const delta = located.messageId - session.sourceMessageId;
    session.sourceMessageId = located.messageId;
    if (delta !== 0) {
      session.variableMessageId = Math.max(0, Math.min(chat.length - 1, session.variableMessageId + delta));
    }
    if (located.messageId !== oldMessageId) {
      sessions.delete(oldMessageId);
      remapped.push([located.messageId, session]);
    }
  }
  for (const [newMessageId, session] of remapped) sessions.set(newMessageId, session);
}

export function pruneInlineCombats() {
  reconcileInlineCombatIndices();
}

export async function generateCombatNarration(...args: Parameters<typeof generate>) {
  combatNarrationDepth += 1;
  try {
    return await generate(...args);
  } finally {
    combatNarrationDepth -= 1;
  }
}

export function isCombatNarrationInProgress() {
  return combatNarrationDepth > 0;
}
