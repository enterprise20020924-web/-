import type { DialogueSegment } from '../types/narrative';
import type { RgbNameSpan } from './rgb-names';

export type NarrativeChatSide = 'left' | 'right' | 'center';
export type NarrativeChatAvatarKind = 'avatar' | 'portrait';

export interface NarrativeChatAvatarCandidate {
  url: string;
  kind: NarrativeChatAvatarKind;
}

interface NarrativeChatParagraph {
  rgbSpans?: RgbNameSpan[];
  id: string;
  text: string;
  sourceIndex: number;
}

export interface NarrativeChatNarrationRow extends NarrativeChatParagraph {
  kind: 'narration';
}

export interface NarrativeChatDialogueRow extends NarrativeChatParagraph {
  kind: 'dialogue';
  expression?: DialogueSegment;
  segmentKind: 'user' | 'npc';
  side: NarrativeChatSide;
  speaker: string;
  affiliation: string | null;
  avatarCandidates: NarrativeChatAvatarCandidate[];
  startsGroup: boolean;
  endsGroup: boolean;
}

export type NarrativeChatRow = NarrativeChatNarrationRow | NarrativeChatDialogueRow;
export type NarrativeChatAppendAction = 'none' | 'follow' | 'notify';

export interface NarrativeChatResolvers {
  resolveSpeakerName(segment: DialogueSegment): string;
  resolveAffiliation(segment: DialogueSegment): string | null;
  resolveAvatarCandidates(segment: DialogueSegment): NarrativeChatAvatarCandidate[];
}

export function buildNarrativeChatRows(
  paragraphs: DialogueSegment[],
  resolvers: NarrativeChatResolvers,
): NarrativeChatRow[] {
  const rows = paragraphs.map<NarrativeChatRow>((paragraph, index) => {
    const { text, rgbSpans, sourceIndex } = paragraph;
    const rowId = paragraph.id?.startsWith('chat-') ? paragraph.id : `chat:paragraph:${sourceIndex}:${index}`;
    const row = { id: rowId, sourceIndex, text, rgbSpans };
    if (paragraph.kind === 'narration') return { ...row, kind: 'narration' };

    return {
      ...row,
      kind: 'dialogue',
      expression: paragraph.kind === 'npc' && paragraph.mood !== 'neutral' ? paragraph : undefined,
      segmentKind: paragraph.kind,
      side: paragraph.presentation === 'cameo' ? 'center' : paragraph.kind === 'npc' ? 'left' : 'right',
      speaker: resolvers.resolveSpeakerName(paragraph).trim() || (paragraph.kind === 'user' ? '你' : '角色'),
      affiliation: resolvers.resolveAffiliation(paragraph)?.trim() || null,
      avatarCandidates: uniqueAvatarCandidates(resolvers.resolveAvatarCandidates(paragraph)),
      startsGroup: true,
      endsGroup: true,
    };
  });
  rows.forEach((row, index) => {
    if (row.kind !== 'dialogue') return;
    row.startsGroup = !isSameDialogueGroup(rows[index - 1], row);
    row.endsGroup = !isSameDialogueGroup(row, rows[index + 1]);
  });
  return rows;
}

export function resolveNarrativeChatAppendAction(options: {
  isStreaming: boolean;
  isNearLatest: boolean;
  previousRowCount: number;
  rowCount: number;
}): NarrativeChatAppendAction {
  if (!options.isStreaming || options.rowCount <= options.previousRowCount) {
    return 'none';
  }

  return options.isNearLatest || options.previousRowCount === 0 ? 'follow' : 'notify';
}

function isSameDialogueGroup(left: NarrativeChatRow | undefined, right: NarrativeChatRow | undefined) {
  if (left?.kind !== 'dialogue' || right?.kind !== 'dialogue') {
    return false;
  }

  return left.side === right.side && normalizeSpeakerKey(left.speaker) === normalizeSpeakerKey(right.speaker);
}

function normalizeSpeakerKey(value: string) {
  return value.replace(/[\s{}【】[\]（）()]/g, '').toLocaleLowerCase();
}

function uniqueAvatarCandidates(candidates: NarrativeChatAvatarCandidate[]) {
  const seen = new Set<string>();
  const result: NarrativeChatAvatarCandidate[] = [];

  for (const candidate of candidates) {
    const url = candidate.url.trim();
    if (url.length === 0 || seen.has(url)) continue;
    seen.add(url);
    result.push({ url, kind: candidate.kind });
  }

  return result;
}
