import type { CharacterSkillTuple } from './character-skills';
import type { CharacterBattleStats } from './character-stats';
import { fetchGzipJson } from './compressed-json';
import { CHARACTER_STATS_URL, CHARACTER_SKILLS_URL } from './generated/core-character-data';

export const loadCharacterStats = () => fetchGzipJson<CharacterBattleStats[]>(CHARACTER_STATS_URL);
export const loadCharacterSkills = () => fetchGzipJson<Array<[string, CharacterSkillTuple[]]>>(CHARACTER_SKILLS_URL);
