import type { CharacterSkillTuple } from './character-skills';
import type { CharacterBattleStats } from './character-stats';
import { fetchGzipJson } from './compressed-json';
import { CORE_CHARACTER_DATA_URL } from './generated/core-character-data';
interface CoreCharacterData {
  characterSkills: Array<[string, CharacterSkillTuple[]]>;
  characterStats: CharacterBattleStats[];
}

export const coreCharacterData = await fetchGzipJson<CoreCharacterData>(CORE_CHARACTER_DATA_URL);
