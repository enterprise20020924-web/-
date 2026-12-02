import { computed, shallowRef } from 'vue';
import { loadCharacterStats } from './compact-data';
import type { CharacterBattleStats } from './character-stats';
import { normalizeCharacterDataName, resolveCharacterDataName } from './character-name-runtime';

export const characterBattleStats = shallowRef<CharacterBattleStats[]>([]);
const statsByName = computed(() =>
  new Map(characterBattleStats.value.map(stats => [normalizeCharacterDataName(stats.name), stats])),
);
let loading: Promise<void> | undefined;

export function resolveCharacterBattleStats(candidates: string[]) {
  const index = statsByName.value;
  if (!index.size) {
    loading ??= loadCharacterStats().then(rows => {
      characterBattleStats.value = rows;
    }).catch(error => {
      loading = undefined;
      console.error('[角色属性] 读取失败', error);
    });
    return null;
  }
  for (const candidate of candidates) {
    const name = resolveCharacterDataName(candidate) ?? candidate;
    const stats = index.get(normalizeCharacterDataName(name));
    if (stats !== undefined) return stats;
  }
  return null;
}
