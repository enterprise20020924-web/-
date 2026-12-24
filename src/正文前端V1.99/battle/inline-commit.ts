import { klona } from 'klona';
import { getLevelSkillPointReward, settleExperience } from '../progression/experience';
import { mergeMoneyChanges } from '../money/ledger';
import { MONEY_FIELD, LEGACY_MONEY_FIELDS } from '../money/currency';
import { runLatestMvuTransaction } from '../phone/terminal/shared/mvuStore';
import { AMAMI_STATE_KEY, getAmamiState, readAmamiState } from '../state/model';
import { commitAmamiStateForMessage, hydrateAmamiState } from '../state/persistence';
import {
  ATTRIBUTE_POINT_RULES,
  getAttributeGrowthState,
  type AllocatableAttribute,
  type GrowthAttribute,
} from '../progression/attribute-growth';
import {
  mergeFields,
  PLAYER_KEYS,
  readPlayerData,
  requestPlayerRefresh,
  syncSessionPlayer,
  type InlineCombatSession,
} from './inline-session';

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
  const quantity = (item: any) => (item === undefined ? 0 : Number(item.数量 ?? 1));
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const old = before[name],
      incoming = after[name],
      current = live[name];
    if (old === incoming || [old, incoming, current].some(item => item !== undefined && !_.isPlainObject(item))) continue;
    const initial = quantity(old),
      final = quantity(incoming),
      held = quantity(current);
    if (initial === final || held === initial) continue;
    const count = held + final - initial;
    if (!Number.isFinite(count) || Math.max(0, count) === quantity(patched[name])) continue;
    if (result === patched) result = { ...patched };
    if (count <= 0) delete result[name];
    else result[name] = { ...(patched[name] ?? current ?? incoming), 数量: count };
  }
  return result;
}

export function commitInlineCombatData(
  session: InlineCombatSession,
  next: Mvu.MvuData,
  previous = session.data,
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

async function commitBattleChanges(
  session: InlineCombatSession,
  messageId: number,
  next: Mvu.MvuData,
  previous: Mvu.MvuData,
) {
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
  let mergedStats = mergeFields(latest.stat_data, previous.stat_data, next.stat_data, statExclusions, '', mergeBattleInventory);
  const oldSkills = Number(previous.stat_data.核心状态?.$技能点 ?? 0);
  const liveSkills = Number(latest.stat_data.核心状态?.$技能点 ?? 0);
  const nextSkills = Number(next.stat_data.核心状态?.$技能点);
  if (Number.isFinite(nextSkills) && nextSkills !== oldSkills && liveSkills !== oldSkills) {
    const oldLevel = oldExp?.rewardedLevel ?? 0;
    const commonLevels = Math.max(
      0,
      Math.min(incomingExp?.rewardedLevel ?? 0, envelope.experience?.rewardedLevel ?? 0) - oldLevel,
    );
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
        merged.firstWinOpponents = [
          ...new Set([...(current?.firstWinOpponents ?? []), ...(incomingExp.firstWinOpponents ?? [])]),
        ].sort();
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

export { klona };
