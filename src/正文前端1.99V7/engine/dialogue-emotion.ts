import { dialogueMoods, type DialogueMapEntry, type DialogueMood } from '../types/narrative';

// Only the speaking character's tag carries intent. Untagged legacy entries stay compact.
export function moodField(value: unknown): Pick<DialogueMapEntry, 'mood'> {
  const mood = typeof value === 'string' ? value.trim().toLowerCase() as DialogueMood : undefined;
  return mood && dialogueMoods.includes(mood) ? { mood } : {};
}
