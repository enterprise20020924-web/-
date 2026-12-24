export type TrainingMode = 'training' | 'special';
export type TrainingEmblem = 'luna' | 'terra' | 'sol';

export interface TrainingStageVisualPreset {
  planetEuler: readonly [number, number, number];
  astrolabeTilts: readonly [number, number, number, number];
  orbitSpeedScale: number;
  accentOverride?: readonly [string, string];
}

export interface TrainingStage {
  id: string;
  title: string;
  emblem: TrainingEmblem;
  subtitle?: string;
  visualPreset?: TrainingStageVisualPreset;
  opponentName?: string;
  displayPortraitUrl?: string;
  difficultyStars?: 1 | 2 | 3 | 4 | 5;
  affixBadges?: readonly string[];
  unlocked?: boolean;
  lockReason?: string;
  battleTriggerId?: string;
}

/** 毛胚展示位，后续在此编排关卡名称、对手与机制。 */
export const trainingStages: Record<TrainingMode, TrainingStage[]> = {
  training: [
    { id: 'training-01', title: '第一特训', emblem: 'luna' },
    { id: 'training-02', title: '第二特训', emblem: 'terra' },
    { id: 'training-03', title: '第三特训', emblem: 'sol' },
  ],
  special: [
    { id: 'special-01', title: '特殊战Ⅰ', emblem: 'luna' },
    { id: 'special-02', title: '特殊战Ⅱ', emblem: 'terra' },
    { id: 'special-03', title: '特殊战Ⅲ', emblem: 'sol' },
  ],
};

export const trainingDisplayCharacter = {
  name: '欧鲸鲸',
  fullbodyUrl:
    'https://raw.githubusercontent.com/enterprise20020924-web/-/c51f864b1a8a37a7f45fd1892d2d41d681f2a320/llm1/全身立绘/欧鲸鲸4K.png',
};
