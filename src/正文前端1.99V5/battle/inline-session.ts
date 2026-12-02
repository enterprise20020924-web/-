import { computed, shallowReactive, toValue, type MaybeRefOrGetter } from 'vue';
import { klona } from 'klona';
import { getLevelSkillPointReward, settleExperience } from '../progression/experience';
import { ensureMoney, mergeMoneyChanges } from '../money/ledger';
import { MONEY_FIELD, LEGACY_MONEY_FIELDS } from '../money/currency';
import { runLatestMvuTransaction } from '../phone/terminal/shared/mvuStore';
import { AMAMI_STATE_KEY, getAmamiState, readAmamiState } from '../state/model';
import { commitAmamiStateForMessage, hydrateAmamiState } from '../state/persistence';
import { readHostChat, scheduleHostChatSave } from '../state/host-context';
import { isPlainObject } from '../state/compact';
import {
  ATTRIBUTE_POINT_RULES,
  getAttributeGrowthState,
  type AllocatableAttribute,
  type GrowthAttribute,
} from '../progression/attribute-growth';
import type { CombatPageApi } from '../../性斗（Battle Fuck）/integration/embedded-context';

const EXTRA_KEY = 'bp_inline_battle_v198';
const PLAYER_KEYS = ['角色基础', '基础属性', '核心状态', '技能系统', '物品系统', '永久状态', '临时状态'];
const sessions = shallowReactive(new Map<number, InlineCombatSession>());
let combatNarrationDepth = 0;

export interface InlineCombatSession {
  id: string;
  sourceMessageId: number;
  variableMessageId: number;
  swipeId: number;
  enemyName: string;
  visible: boolean;
  opened: boolean;
  entrancePending: boolean;
  data: Mvu.MvuData;
  playerData: Record<string, unknown>;
  writing: number;
  playerRefreshPending: boolean;
  api?: CombatPageApi;
  dispose?: () => void;
}

function readPlayerData(data: Mvu.MvuData) {
  return _.pick(data.stat_data, PLAYER_KEYS);
}

function makeSession(sourceMessageId: number, data: Mvu.MvuData, id: string, opened: boolean) {
  hydrateAmamiState(data, sourceMessageId);
  ensureMoney(data);
  return shallowReactive<InlineCombatSession>({
    id,
    sourceMessageId,
    variableMessageId: sourceMessageId,
    swipeId: SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0,
    enemyName: data.stat_data.性斗系统.对手名称,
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
  const playEntrance = session.entrancePending;
  session.entrancePending = false;
  session.dispose = disposeFrame;
  return {
    playEntrance,
    setApi(api: CombatPageApi | undefined) {
      if (session.dispose === disposeFrame) session.api = api;
    },
    detach() {
      if (session.dispose !== disposeFrame) return;
      session.dispose = undefined;
      session.api = undefined;
    },
  };
}

export async function startInlineCombat(sourceMessageId: number, selectedEnemyName?: string) {
  await waitGlobalInitialized('Mvu');
  const data = klona(Mvu.getMvuData({ type: 'message', message_id: sourceMessageId }));
  const enemyName = (selectedEnemyName ?? data.stat_data.性斗系统?.对手名称 ?? '').trim();
  if (!enemyName) throw new Error('当前楼层未指定对手，请从什亭之匣选择人物。');
  data.stat_data.性斗系统 = { ...data.stat_data.性斗系统, 对手名称: enemyName };

  const previous = sessions.get(sourceMessageId);
  const id = crypto.randomUUID();
  const swipeId = SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0;
  const battleExtraRecord = {
    id,
    swipeId,
    config: klona(data.stat_data.性斗系统),
  };
  // 战斗发起记录属于消息元数据（extra），与 MVU 变量物理隔离。
  // 优先直接写入宿主 chat[sourceMessageId].extra（避免某些版本 setChatMessages 未传 message/data 时忽略 extra）。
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
      [
        {
          message_id: sourceMessageId,
          extra: {
            ...message.extra,
            [EXTRA_KEY]: battleExtraRecord,
          },
        },
      ],
      { refresh: 'none' },
    );
  }
  previous?.dispose?.();
  sessions.set(sourceMessageId, makeSession(sourceMessageId, data, id, true));
  return enemyName;
}

export async function restoreInlineCombat(sourceMessageId: number) {
  if (sessions.has(sourceMessageId)) return;
  const hostMsg = readHostChat()?.[sourceMessageId];
  const swipeId = hostMsg?.swipe_id ?? SillyTavern.chat[sourceMessageId]?.swipe_id ?? 0;
  const record =
    hostMsg?.swipe_info?.[swipeId]?.extra?.[EXTRA_KEY] ??
    hostMsg?.extra?.[EXTRA_KEY] ??
    getChatMessages(sourceMessageId)[0]?.extra?.[EXTRA_KEY];
  if (!record?.config?.对手名称 || record.swipeId !== swipeId) return;
  await waitGlobalInitialized('Mvu');
  if (sessions.has(sourceMessageId)) return;
  const data = klona(Mvu.getMvuData({ type: 'message', message_id: sourceMessageId }));
  data.stat_data.性斗系统 = klona(record.config);
  sessions.set(sourceMessageId, makeSession(sourceMessageId, data, record.id, false));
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

const attributePaths = Object.keys(ATTRIBUTE_POINT_RULES) as AllocatableAttribute[];
const statExclusions = new Map<string, Set<string>>([
  ['', new Set(['性斗系统'])],
  ['物品系统', new Set([MONEY_FIELD, ...LEGACY_MONEY_FIELDS])],
  ['核心状态', new Set(['$属性点'])],
  ['基础属性', new Set()],
]);
for (const path of attributePaths) {
  const [group, key] = path.split('.');
  statExclusions.get(group)!.add(key);
}
const sessionExclusions = new Map([
  ['', new Set([AMAMI_STATE_KEY as string])],
  ['stat_data', new Set(PLAYER_KEYS)],
]);

function mergeBattleInventory(live: Record<string, any>, before: Record<string, any>, after: Record<string, any>) {
  const patched = mergeFields(live, before, after);
  let result = patched;
  const quantity = (item: any) => item === undefined ? 0 : Number(item.数量 ?? 1);
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const old = before[name], incoming = after[name], current = live[name];
    if (old === incoming || [old, incoming, current].some(item => item !== undefined && !_.isPlainObject(item))) continue;
    const initial = quantity(old), final = quantity(incoming), held = quantity(current);
    if (initial === final || held === initial) continue;
    const count = held + final - initial;
    if (!Number.isFinite(count) || Math.max(0, count) === quantity(patched[name])) continue;
    if (result === patched) result = { ...patched };
    if (count <= 0) delete result[name];
    else result[name] = { ...(patched[name] ?? current ?? incoming), 数量: count };
  }
  return result;
}

/** 只沿改动路径复制对象；数组是一个值，缺少的键表示删除。 */
function mergeFields(
  target: Record<string, any>, before: Record<string, any>, after: Record<string, any>,
  exclusions?: Map<string, Set<string>>, group = '',
) {
  let result = target;
  const excluded = exclusions?.get(group);
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (excluded?.has(key)) continue;
    const had = Object.hasOwn(before, key), has = Object.hasOwn(after, key);
    if (had === has && _.isEqual(before[key], after[key])) continue;
    const exists = Object.hasOwn(target, key);
    if (exists === has && _.isEqual(target[key], after[key])) continue;
    const childExclusions = group === '' && exclusions?.has(key) ? exclusions : undefined;
    const objects = _.isPlainObject(before[key]) && _.isPlainObject(after[key]);
    if (objects || (childExclusions && (had ? _.isPlainObject(before[key]) : true) &&
        (has ? _.isPlainObject(after[key]) : true))) {
      const current = _.isPlainObject(target[key]) ? target[key] : {};
      const branch = exclusions === statExclusions && group === '物品系统' && key === '背包' && objects
        ? mergeBattleInventory(current, before[key], after[key])
        : mergeFields(current, before[key] ?? {}, after[key] ?? {}, childExclusions, key);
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

function syncSessionPlayer(session: InlineCombatSession, latest: Mvu.MvuData, base = session.data) {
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

export function commitInlineCombatData(
  session: InlineCombatSession, next: Mvu.MvuData, previous = session.data,
  reads?: WeakMap<Mvu.MvuData, Mvu.MvuData>,
) {
  const messageId = session.variableMessageId;
  const submitted = mergeFields(previous, previous, next) as Mvu.MvuData;
  return runLatestMvuTransaction('楼层战斗结算', async () => {
    // 同一份可写草稿可以重复提交；排队期间只认上一笔成功写入的基线。
    const accepted = reads?.get(next) ?? previous;
    if (submitted === accepted || (accepted !== previous && _.isEqual(submitted, accepted))) return;
    await commitBattleChanges(session, messageId, submitted, accepted);
    reads?.set(next, submitted);
  });
}

async function commitBattleChanges(session: InlineCombatSession, messageId: number, next: Mvu.MvuData, previous: Mvu.MvuData) {
  const latest = Mvu.getMvuData({ type: 'message', message_id: messageId });
  hydrateAmamiState(latest, messageId);
  const externalPlayerChange = !_.isEqual(readPlayerData(latest), session.playerData);
  hydrateAmamiState(next, messageId);
  const base = mergeFields(session.data, previous, next, sessionExclusions) as Mvu.MvuData;
  let changed = settleExperience(latest).changed;
  changed = mergeMoneyChanges(latest, next, previous) || changed;
  // 战斗可能已结算成长，而手机又在这期间加过点。按来源合并差额，不能用旧战斗面板覆盖新加点。
  const ledger = getAttributeGrowthState(latest);
  const beforeLedger = getAttributeGrowthState(previous);
  const afterLedger = getAttributeGrowthState(next);
  const rounded = (value: number) => Math.round(value * 100) / 100;
  for (const path of attributePaths) {
    const rule = ATTRIBUTE_POINT_RULES[path];
    const beforeValue = Number(_.get(previous.stat_data, path, rule.initial));
    const afterValue = Number(_.get(next.stat_data, path, rule.initial));
    const currentValue = Number(_.get(latest.stat_data, path, rule.initial));
    const incomingGrowth =
      (afterLedger?.appliedGrowth[path as GrowthAttribute] ?? 0) -
      (beforeLedger?.appliedGrowth[path as GrowthAttribute] ?? 0);
    const incomingSpent = (afterLedger?.spentPoints[path] ?? 0) - (beforeLedger?.spentPoints[path] ?? 0);
    const delta = rounded(afterValue - beforeValue - incomingGrowth);
    if (!delta && !incomingSpent) continue;
    if (currentValue !== afterValue || !_.isEqual(ledger, afterLedger)) {
      _.set(latest.stat_data, path, rounded(currentValue + delta));
      if (ledger) ledger.spentPoints[path] += incomingSpent;
      changed = true;
    }
  }
  const incomingAwards = (afterLedger?.awardedLevelPoints ?? 0) - (beforeLedger?.awardedLevelPoints ?? 0);
  const pendingAwards = ledger ? Math.max(0, (afterLedger?.awardedLevelPoints ?? 0) - ledger.awardedLevelPoints) : 0;
  const pointDelta = rounded(
    Number(next.stat_data.核心状态?.$属性点 ?? 0) -
      Number(previous.stat_data.核心状态?.$属性点 ?? 0) -
      incomingAwards +
      pendingAwards,
  );
  if (pointDelta) {
    latest.stat_data.核心状态.$属性点 = rounded(Number(latest.stat_data.核心状态.$属性点 ?? 0) + pointDelta);
    changed = true;
  }
  if (ledger && pendingAwards) {
    ledger.awardedLevelPoints += pendingAwards;
    changed = true;
  }
  const oldExp = readAmamiState(previous)?.experience;
  const incomingExp = readAmamiState(next)?.experience;
  const envelope = getAmamiState(latest);
  let mergedStats = mergeFields(latest.stat_data, previous.stat_data, next.stat_data, statExclusions);
  const oldSkills = Number(previous.stat_data.核心状态?.$技能点 ?? 0);
  const liveSkills = Number(latest.stat_data.核心状态?.$技能点 ?? 0);
  const nextSkills = Number(next.stat_data.核心状态?.$技能点);
  if (Number.isFinite(nextSkills) && nextSkills !== oldSkills && liveSkills !== oldSkills) {
    const oldLevel = oldExp?.rewardedLevel ?? 0;
    const commonLevels = Math.max(0, Math.min(incomingExp?.rewardedLevel ?? 0, envelope.experience?.rewardedLevel ?? 0) - oldLevel);
    const skillPoints = rounded(liveSkills + nextSkills - oldSkills - commonLevels * getLevelSkillPointReward(next));
    if (skillPoints !== mergedStats.核心状态?.$技能点) {
      mergedStats = { ...mergedStats, 核心状态: { ...mergedStats.核心状态, $技能点: skillPoints } };
    }
  }
  if (mergedStats !== latest.stat_data) {
    latest.stat_data = mergedStats;
    changed = true;
  }
  if (!_.isEqual(incomingExp, oldExp) && !_.isEqual(envelope.experience, incomingExp)) {
    if (incomingExp) {
      const current = envelope.experience;
      const merged = { ...incomingExp };
      if (current && oldExp) {
        merged.settledExperience = current.settledExperience + incomingExp.settledExperience - oldExp.settledExperience;
        merged.rewardedLevel = Math.max(current.rewardedLevel, incomingExp.rewardedLevel);
      }
      if (current?.firstWinOpponents?.length || incomingExp.firstWinOpponents?.length) {
        merged.firstWinOpponents = [...new Set([...(current?.firstWinOpponents ?? []), ...(incomingExp.firstWinOpponents ?? [])])].sort();
      }
      envelope.experience = merged;
    } else delete envelope.experience;
    changed = true;
  }
  if (changed) settleExperience(latest);
  syncSessionPlayer(session, latest, base);
  if (externalPlayerChange) requestPlayerRefresh(session);
  if (!changed) return;
  session.writing += 1;
  try {
    const writePayload = commitAmamiStateForMessage(latest, messageId);
    await Mvu.replaceMvuData(writePayload, { type: 'message', message_id: messageId });
  } finally {
    session.writing -= 1;
  }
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

export function pruneInlineCombats() {
  sessions.forEach((session, messageId) => {
    const hostMsg = readHostChat()?.[messageId];
    const message = hostMsg ?? SillyTavern.chat[messageId];
    const swipeId = message?.swipe_id ?? 0;
    const savedId =
      hostMsg?.swipe_info?.[swipeId]?.extra?.[EXTRA_KEY]?.id ??
      hostMsg?.extra?.[EXTRA_KEY]?.id ??
      getChatMessages(messageId)[0]?.extra?.[EXTRA_KEY]?.id;
    if (!message || swipeId !== session.swipeId || savedId !== session.id) {
      discardInlineCombat(messageId);
    }
  });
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
