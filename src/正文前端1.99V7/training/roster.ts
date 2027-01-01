export const sparringPartner = '欧鲸鲸';
export const specialOpponents = {
  lust: '薇丝佩菈',
  gluttony: '艾格妮丝',
  envy: '沐芯兰',
  wrath: '克莉丝汀',
  greed: '黑崎晴雯',
  pride: '伊丽莎白夜羽',
  sloth: '伊甸芙宁',
  amane: '响木天音',
  erin: '艾琳海德',
  alice: '爱丽丝温特',
} as const;
export type SeatId = keyof typeof specialOpponents;
export const trainingTiers = {
  luna: {
    grade: '初级', experience: 100,
    level: 15, power: 80, defense: 26, stamina: 145, pleasure: 200,
    charm: 18, luck: 6, evasion: 0, crit: 4,
  },
} as const;
export type TrainingTier = keyof typeof trainingTiers;
export type ChallengeId = TrainingTier | SeatId;

export function isTrainingTier(id?: string): id is TrainingTier {
  return !!id && Object.hasOwn(trainingTiers, id);
}
