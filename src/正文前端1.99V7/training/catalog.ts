import { sparringPartner, trainingTiers } from './roster';

export type TrainingMode = 'training' | 'special';
export type TrainingEmblem = 'luna' | 'terra' | 'sol';

export interface TrainingStageVisualPreset {
  planetEuler: readonly [number, number, number];
  astrolabeTilts: readonly [number, number, number, number];
  orbitSpeedScale: number;
  accentOverride?: readonly [string, string];
}

export const bodies = [
  { id: 'luna', title: '月球', emblem: 'luna', grade: trainingTiers.luna.grade },
  { id: 'terra', title: '地球', emblem: 'terra', grade: '中级' },
  { id: 'sol', title: '太阳', emblem: 'sol', grade: '高级' },
] as const;

export const trainingDisplayCharacter = {
  name: sparringPartner,
  fullbodyUrl:
    'https://raw.githubusercontent.com/enterprise20020924-web/-/c51f864b1a8a37a7f45fd1892d2d41d681f2a320/llm1/全身立绘/欧鲸鲸4K.png',
};
