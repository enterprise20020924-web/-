import { BONUS_KEYS, BonusStats, createEmptyBonusStats, normalizeBonusStats } from './combatMath';

export interface TimedStatusEffect {
  加成?: Partial<BonusStats>;
  剩余回合?: number;
  描述?: string;
  资源变化?: {
    快感?: number;
    耐力?: number;
    是否为百分比?: boolean;
  };
  特殊效果?: {
    类型?: string;
    效果值?: number;
    是否为百分比?: boolean;
  };
}

export interface PermanentStatusEffect {
  加成?: Partial<BonusStats>;
  描述?: string;
  资源变化?: {
    快感?: number;
    耐力?: number;
    是否为百分比?: boolean;
  };
  特殊效果?: {
    类型?: string;
    效果值?: number;
    是否为百分比?: boolean;
  };
}

export type StatusEntry = TimedStatusEffect | PermanentStatusEffect | number;
export type StatusList = Record<string, StatusEntry>;

export interface TickStatusResult {
  状态列表: Record<string, TimedStatusEffect>;
  过期状态: string[];
}

export function calculateBonusFromStatusList(statusList: StatusList | undefined | null): BonusStats {
  const total = createEmptyBonusStats();
  for (const key of Object.keys(statusList ?? {})) {
    const bonuses = (statusList![key] as TimedStatusEffect)?.加成;
    if (!bonuses) continue;
    for (const stat of BONUS_KEYS) {
      const value = Number(bonuses[stat]);
      if (Number.isFinite(value)) total[stat] += value;
    }
  }
  return total;
}

function normalizeEntry(entry: StatusEntry, turns: number): TimedStatusEffect {
  if (typeof entry === 'number') return { 剩余回合: turns, 加成: createEmptyBonusStats() };
  const resource = entry.资源变化;
  const effect = entry.特殊效果;
  return {
    加成: normalizeBonusStats(entry.加成),
    剩余回合: turns,
    描述: entry.描述 || '',
    资源变化:
      resource && typeof resource === 'object'
        ? {
            快感: Number(resource.快感) || 0,
            耐力: Number(resource.耐力) || 0,
            是否为百分比: Boolean(resource.是否为百分比),
          }
        : undefined,
    特殊效果:
      effect && typeof effect === 'object'
        ? {
            类型: effect.类型 || '',
            效果值: Number(effect.效果值) || 0,
            是否为百分比: Boolean(effect.是否为百分比),
          }
        : undefined,
  };
}

function durationOf(entry: StatusEntry): number {
  return Math.max(0, typeof entry === 'number' ? entry : Number((entry as TimedStatusEffect).剩余回合) || 0);
}

export function normalizeTimedStatusList(statusList: StatusList | undefined | null): Record<string, TimedStatusEffect> {
  const normalized: Record<string, TimedStatusEffect> = {};
  for (const name of Object.keys(statusList ?? {})) {
    const entry = statusList![name];
    if (typeof entry === 'number' || (entry && typeof entry === 'object')) {
      normalized[name] = normalizeEntry(entry, durationOf(entry));
    }
  }
  return normalized;
}

export function tickStatusList(statusList: StatusList | undefined | null): TickStatusResult {
  const next: Record<string, TimedStatusEffect> = {};
  const expired: string[] = [];
  for (const name of Object.keys(statusList ?? {})) {
    const entry = statusList![name];
    if (typeof entry !== 'number' && (!entry || typeof entry !== 'object')) continue;
    const remaining = durationOf(entry) - 1;
    if (remaining > 0) next[name] = normalizeEntry(entry, remaining);
    else expired.push(name);
  }
  return { 状态列表: next, 过期状态: expired };
}

export function upsertStatusEffect(
  statusList: StatusList | undefined | null,
  name: string,
  effect: TimedStatusEffect,
): Record<string, TimedStatusEffect> {
  const normalized = normalizeTimedStatusList(statusList);
  normalized[name] = {
    加成: normalizeBonusStats(effect.加成),
    剩余回合: Math.max(0, Number(effect.剩余回合) || 0),
    描述: effect.描述 || '',
    资源变化: effect.资源变化,
    特殊效果: effect.特殊效果,
  };
  return normalized;
}

export function removeStatusEffect(
  statusList: StatusList | undefined | null,
  name: string,
): Record<string, TimedStatusEffect> {
  const normalized = normalizeTimedStatusList(statusList);
  delete normalized[name];
  return normalized;
}

export function pickNonZeroBonus(input: Partial<BonusStats> | undefined | null): Partial<BonusStats> {
  const normalized = normalizeBonusStats(input);
  const output: Partial<BonusStats> = {};
  for (const key of BONUS_KEYS) {
    if (normalized[key] !== 0) {
      output[key] = normalized[key];
    }
  }
  return output;
}
