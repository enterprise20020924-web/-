export const DEFAULT_COMBAT_CLIMAX_LIMIT = 1;

/** 兼容旧存档字段，但不再让变量控制轮数；多阶段战由阶段切换延续。 */
export function normalizeCombatClimaxLimit(_value: unknown): number {
  return DEFAULT_COMBAT_CLIMAX_LIMIT;
}
