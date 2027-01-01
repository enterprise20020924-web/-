import type { DialogueMapEntry } from '../types/narrative';
import type { ChoiceOption, ContentRendererContext, ParallelEvent, PreparedNarrativePayload } from '../types/content-renderer';

export function applyNarrativePayload(data: ContentRendererContext, next: PreparedNarrativePayload) {
  data.content = next.content!;
  data.thinking_content = next.thinkingContent;
  data.choice_analysis = next.choiceAnalysis;
  if (!areParallelEventsEqual(data.parallel_events, next.parallelEvents)) data.parallel_events = next.parallelEvents;
  if (!areChoiceOptionsEqual(data.choice_options, next.choiceOptions)) data.choice_options = next.choiceOptions;
  if (!areStringArraysEqual(data.json_patch_blocks, next.jsonPatchBlocks)) data.json_patch_blocks = next.jsonPatchBlocks;
  data.dialogue_map = next.dialogueMap;
}

export function areDialogueMapsEqual(left: DialogueMapEntry[], right: DialogueMapEntry[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((entry, index) => {
    const nextEntry = right[index];
    return (
      nextEntry !== undefined &&
      entry.i === nextEntry.i &&
      entry.p === nextEntry.p &&
      entry.line_start === nextEntry.line_start &&
      entry.line_end === nextEntry.line_end &&
      entry.anchor === nextEntry.anchor &&
      entry.speaker === nextEntry.speaker &&
      entry.focus === nextEntry.focus &&
      entry.mood === nextEntry.mood &&
      entry.kind === nextEntry.kind
    );
  });
}

export function areParallelEventsEqual(left: ParallelEvent[], right: ParallelEvent[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((entry, index) => {
    const nextEntry = right[index];
    return (
      nextEntry !== undefined && entry.character === nextEntry.character && entry.description === nextEntry.description
    );
  });
}

export function areChoiceOptionsEqual(left: ChoiceOption[], right: ChoiceOption[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((entry, index) => {
    const nextEntry = right[index];
    return nextEntry !== undefined && entry.label === nextEntry.label && entry.text === nextEntry.text;
  });
}

export function areStringArraysEqual(left: string[], right: string[]) {
  if (left === right) {
    return true;
  }

  if (left.length !== right.length) {
    return false;
  }

  return left.every((entry, index) => entry === right[index]);
}
