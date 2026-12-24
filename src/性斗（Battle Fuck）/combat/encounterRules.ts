/** Battle resolution and the arena read the same encounter parameters. */
export const EDEN = {
  turns: 6,
  turnCost: 1,
  bindCost: 2,
  criticalCharge: 4,
  cooldown: 3,
  stamina: 2,
  sleepingDefense: -70,
  awakeningDefense: 100,
  defenseDecay: 15,
  criticalPenalty: -8,
  criticalDamageBonus: 150,
  finishPower: 5,
  finishHits: 5,
} as const;
export const HEISAKI = { price: 4, interest: 0.3 } as const;
export const TIDE = { limit: 3, impact: 0.22 } as const;
export const accrual = (debt: number) => Math.floor(debt * HEISAKI.interest);
export function highTier(grade?: string) {
  return grade === 'A' || grade === 'S' || grade === 'SS';
}
export const afterEdenTurn = (time: number, bound: boolean) =>
  Math.max(0, time - EDEN.turnCost - (bound ? EDEN.bindCost : 0));
export const afterEdenCritical = (time: number) => Math.min(EDEN.turns, time + EDEN.criticalCharge);
