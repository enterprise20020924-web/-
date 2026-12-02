import { shallowRef } from 'vue';
import { loadCharacterSkills } from './compact-data';
import { createCharacterSkillResolver } from './character-skills-runtime';

const resolver = shallowRef<ReturnType<typeof createCharacterSkillResolver>>();
let loading: Promise<void> | undefined;

export function resolveCharacterSkillEntries(candidates: string[]) {
  if (resolver.value) return resolver.value(candidates);
  loading ??= loadCharacterSkills().then(groups => {
    resolver.value = createCharacterSkillResolver(groups);
  }).catch(error => {
    loading = undefined;
    console.error('[角色技能] 读取失败', error);
  });
  return [];
}
