import { CAREER_PROFILE, CAREER_STORAGE_KEY } from './career-data.mjs';
import { CAREER_PORTRAITS } from './career-portrait';

export interface CareerProfile {
  id: string;
  archetypeId: string;
  name: string;
  romanName: string;
  profession: string;
  subtitle: string;
  portraitUrl: string;
  fallbackPortraitUrl: string;
  storageKey: string;
  pending: boolean;
}

export const CAREER_PROFILES: CareerProfile[] = [
  {
    ...CAREER_PROFILE,
    ...CAREER_PORTRAITS.shizuya,
    archetypeId: 'f_magic_girl',
    storageKey: CAREER_STORAGE_KEY,
    pending: false,
  },
  {
    id: 'torako',
    archetypeId: 'f_gyaru',
    ...CAREER_PORTRAITS.torako,
    romanName: 'EGUCHI TORAKO / AMAMI',
    profession: '黑皮辣妹',
    subtitle: '健康的小麦色皮肤，性格豪爽。',
    storageKey: 'amami:career-talents:torako:v1',
    pending: true,
  },
];
