import * as roster1 from './skills/roster1';
import * as roster2 from './skills/roster2';
import * as roster3 from './skills/roster3';
import * as roster4 from './skills/roster4';
import * as roster5 from './skills/roster5';
import * as roster6 from './skills/roster6';
import * as roster7 from './skills/roster7';
import * as roster8 from './skills/roster8';
import * as roster9 from './skills/roster9';
import * as christine from './skills/christine';
import * as expansion from './skills/expansion';
import * as exorcism from './skills/exorcism';
import { skills as basicSkills } from './skills/basic';
import { readPool, resolvePoolName } from './skills/poolLookup';
import { packByPool } from './skills/poolRoutes';
import type { SkillData } from './types';

export { getFallbackEnemySkills } from './skills/basic';
export { convertToMvuSkillFormat } from './skills/mvuFormat';

const packs = { roster1, roster2, roster3, roster4, roster5, roster6, roster7, roster8, roster9, christine, expansion, exorcism };
export const ENEMY_SKILL_MAP: Record<string, string[]> = Object.fromEntries(
  Array.from(packByPool, ([name, key]) => [name, packs[key].pools[name]]),
);
export const ENEMY_SKILLS: Record<string, SkillData> = {
  ...roster1.skills,
  ...roster2.skills,
  ...roster3.skills,
  ...roster4.skills,
  ...roster5.skills,
  ...roster6.skills,
  ...roster7.skills,
  ...roster8.skills,
  ...roster9.skills,
  ...basicSkills,
  ...christine.skills,
  ...expansion.skills,
  ...exorcism.skills,
};

export function getEnemySkills(enemyName: string, resolvedName?: string): SkillData[] {
  const name = resolvePoolName(enemyName, resolvedName);
  return name === undefined ? [] : readPool(name, packs[packByPool.get(name)!]).slice();
}
