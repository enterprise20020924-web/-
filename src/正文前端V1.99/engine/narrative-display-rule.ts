import definition from './narrative-display-rule.json';
import battleDefinition from '../battle/battle-display-rule.json';
import openingDefinition from '../opening/opening-display-rule.json';
import { getCotBlockRanges, stripCotBlocksForStructure } from './content-blocks';

const definitions = [openingDefinition, battleDefinition, definition];
const displayRules = definitions.map(item => {
  const separator = item.findRegex.lastIndexOf('/');
  return {
    pattern: new RegExp(item.findRegex.slice(1, separator), item.findRegex.slice(separator + 1)),
    replacement: item.replaceString,
  };
});

/** Runs on a display copy before Tavern's formatter; never changes chat or prompt text. */
export function addScriptDisplaySlots(source: string, preservePresetPanels = false) {
  // Thinking can contain incomplete examples of <content> and <option>.
  // The thinking viewer reads the original message; display boundaries use the actual story only.
  const mark = (text: string) => displayRules.reduce((value, rule) => value.replace(rule.pattern, rule.replacement), text);
  if (!preservePresetPanels) return mark(stripCotBlocksForStructure(source));
  // Preset display rules may turn a thinking block into a separate panel.
  let cursor = 0;
  let result = '';
  for (const { start, end } of getCotBlockRanges(source)) {
    if (end <= cursor) continue;
    if (start > cursor) result += mark(source.slice(cursor, start));
    result += source.slice(Math.max(cursor, start), end);
    cursor = end;
  }
  return result + mark(source.slice(cursor));
}

/** Older forks persisted these three rules. The runtime now owns their replacements. */
export async function removeLegacyDisplayRules() {
  const character = SillyTavern.characters[Number(SillyTavern.characterId)];
  if (character === undefined) return;
  const option = { type: 'character' as const, name: character.avatar };
  const regexes = getTavernRegexes(option);
  const ids = new Set(definitions.map(item => item.id));
  if (!regexes.some(item => ids.has(item.id))) return;
  await updateTavernRegexesWith(current => current.filter(item => !ids.has(item.id)), option);
}
