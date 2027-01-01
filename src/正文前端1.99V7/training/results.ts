import { isTrainingTier, trainingTiers, type ChallengeId, type SeatId, type TrainingTier } from './roster';

const trainingReward = { cap: 150, defeatRate: 0.5 } as const;

/** 只有结算过的场次进入楼层账本。保留最佳表现，改门槛时无需重打。 */
export interface TrialProgress {
  escaped?: true;
  recoveryTurns?: number;
  met?: string[];
  rematch?: true;
  peakWin?: number;
  cleanWin?: true;
  skipChain?: number;
  quickestWin?: number;
  differentSkills?: number;
  victories?: SeatId[];
  trainingWins?: number;
  bestOutput?: number;
}

export interface TrialResult {
  won: boolean;
  turns: number;
  escaped: boolean;
  recoveryTurns: number;
  usedItem: boolean;
  peak: number;
  skipChain: number;
  differentSkills: number;
  output: number;
  firstWin: boolean;
}

export function trainingExperience(tier: TrainingTier, output: number, won: boolean, multiplier = 1) {
  const { pleasure, experience } = trainingTiers[tier];
  const effective = Math.min(pleasure, Math.max(0, output));
  const full = Math.min(trainingReward.cap, effective * experience * multiplier / pleasure);
  return Math.floor(full * (won ? 1 : trainingReward.defeatRate));
}

export function applyTrialResult(
  progress: TrialProgress,
  result: TrialResult,
  challenge: ChallengeId | undefined,
  campusName?: string,
  previouslyWon = false,
) {
  if (isTrainingTier(challenge)) {
    if (result.skipChain > (progress.skipChain ?? 0)) progress.skipChain = result.skipChain;
    if (result.differentSkills > (progress.differentSkills ?? 0)) progress.differentSkills = result.differentSkills;
    if (result.output > (progress.bestOutput ?? 0)) progress.bestOutput = result.output;
    if (result.won) progress.trainingWins = (progress.trainingWins ?? 0) + 1;
    return;
  }
  if (challenge) {
    if (result.won && !progress.victories?.includes(challenge)) (progress.victories ??= []).push(challenge);
    return;
  }
  if (!campusName) return;
  if (!progress.rematch) {
    if (progress.met?.includes(campusName) || (previouslyWon && !result.firstWin)) {
      progress.rematch = true;
      delete progress.met;
    } else {
      (progress.met ??= []).push(campusName);
    }
  }
  if (result.escaped) progress.escaped = true;
  if (result.recoveryTurns > (progress.recoveryTurns ?? 0)) progress.recoveryTurns = result.recoveryTurns;
  if (!result.won) return;
  if (result.peak > (progress.peakWin ?? 0)) progress.peakWin = result.peak;
  if (!result.usedItem && !result.skipChain) progress.cleanWin = true;
  if (result.turns > 0 && result.turns < (progress.quickestWin ?? Infinity)) progress.quickestWin = result.turns;
}
