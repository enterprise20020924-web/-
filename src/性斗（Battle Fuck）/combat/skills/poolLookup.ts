import { packByPool } from './poolRoutes';
import type { SkillData } from '../types';

export interface EnemySkillPack {
  pools: Record<string, string[]>;
  skills: Record<string, SkillData>;
}

export function numberedSkillIds(owner: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) => `${owner}_${i + 1}`);
}

const namesByLength = [...packByPool.keys()].sort((a, b) => b.length - a.length);
const matchedNames = new Map<string, string | undefined>();
const orderedSkills = new Map<string, SkillData[]>();

export function resolvePoolName(name: string, resolved?: string): string | undefined {
  if (resolved && packByPool.has(resolved)) return resolved;
  if (packByPool.has(name)) return name;
  if (!matchedNames.has(name))
    matchedNames.set(
      name,
      namesByLength.find(candidate => name.includes(candidate)),
    );
  return matchedNames.get(name);
}

export function readPool(name: string, pack: EnemySkillPack): SkillData[] {
  let result = orderedSkills.get(name);
  if (!result) {
    result = pack.pools[name].map(id => pack.skills[id]);
    orderedSkills.set(name, result);
  }
  return result;
}
