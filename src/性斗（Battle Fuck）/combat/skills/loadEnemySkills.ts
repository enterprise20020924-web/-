import type { SkillData } from '../types';
import { readPool, resolvePoolName, type EnemySkillPack } from './poolLookup';
import { packByPool, type SkillPackName } from './poolRoutes';

const loaders = {
  roster1: () => import(/* webpackChunkName: "battle-skills-roster1" */ './roster1'),
  roster2: () => import(/* webpackChunkName: "battle-skills-roster2" */ './roster2'),
  roster3: () => import(/* webpackChunkName: "battle-skills-roster3" */ './roster3'),
  roster4: () => import(/* webpackChunkName: "battle-skills-roster4" */ './roster4'),
  roster5: () => import(/* webpackChunkName: "battle-skills-roster5" */ './roster5'),
  roster6: () => import(/* webpackChunkName: "battle-skills-roster6" */ './roster6'),
  roster7: () => import(/* webpackChunkName: "battle-skills-roster7" */ './roster7'),
  roster8: () => import(/* webpackChunkName: "battle-skills-roster8" */ './roster8'),
  roster9: () => import(/* webpackChunkName: "battle-skills-roster9" */ './roster9'),
  christine: () => import(/* webpackChunkName: "battle-skills-christine" */ './christine'),
  expansion: () => import(/* webpackChunkName: "battle-skills-expansion" */ './expansion'),
  exorcism: () => import(/* webpackChunkName: "battle-skills-exorcism" */ './exorcism'),
} satisfies Record<SkillPackName, () => Promise<EnemySkillPack>>;

const packByOwner = new Map<string, SkillPackName>();
for (const [name, pack] of packByPool) packByOwner.set(name.split('_', 1)[0], pack);
packByOwner.set('赤城 朱音', 'roster5');
packByOwner.set('驱魔', 'exorcism');

const loaded = new Map<SkillPackName, EnemySkillPack>();

function getPack(key: SkillPackName) {
  return (
    loaded.get(key) ??
    loaders[key]().then(pack => {
      loaded.set(key, pack);
      return pack;
    })
  );
}

export async function loadEnemySkills(name: string, resolved?: string): Promise<SkillData[]> {
  const pool = resolvePoolName(name, resolved);
  if (pool === undefined) return [];
  const key = packByPool.get(pool)!;
  return readPool(pool, await getPack(key));
}

export async function loadEnemySkill(id: string): Promise<SkillData | undefined> {
  if (id.startsWith('e_basic_'))
    return (await import(/* webpackChunkName: "battle-skills-basic" */ './basic')).skills[id];
  const key = packByOwner.get(id.split('_', 1)[0]);
  return key && (await getPack(key)).skills[id];
}

export async function loadFallbackEnemySkills(name: string) {
  return (await import(/* webpackChunkName: "battle-skills-basic" */ './basic')).getFallbackEnemySkills(name);
}
