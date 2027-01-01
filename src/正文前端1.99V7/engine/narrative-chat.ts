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
  resolveAvatarCandidates(segment: DialogueSegment, speaker: string): NarrativeChatAvatarCandidate[];
}

export interface NarrativeTranscript extends NarrativeChatResolvers {
  paragraphs: DialogueSegment[];
}

export function buildNarrativeChatRows(
  paragraphs: DialogueSegment[],
  resolvers: NarrativeChatResolvers,
): NarrativeChatRow[] {
  const avatars = new Map<string, NarrativeChatAvatarCandidate[]>();
  let previous: NarrativeChatDialogueRow | undefined;
  let previousKey: string;
  return paragraphs.map<NarrativeChatRow>((paragraph, index) => {
    const { text, rgbSpans, sourceIndex } = paragraph;
    const rowId = paragraph.id?.startsWith('chat-') ? paragraph.id : `chat:paragraph:${sourceIndex}:${index}`;
    const row = { id: rowId, sourceIndex, text, rgbSpans };
    if (paragraph.kind === 'narration') {
      previous = undefined;
      return { ...row, kind: 'narration' };
    }
    const side = paragraph.presentation === 'cameo' ? 'center' : paragraph.kind === 'npc' ? 'left' : 'right';
    const speaker = resolvers.resolveSpeakerName(paragraph).trim() || (paragraph.kind === 'user' ? '你' : '角色');
    const key = normalizeSpeakerKey(speaker);
    const startsGroup = previous?.side !== side || previousKey !== key;
    if (previous) previous.endsGroup = startsGroup;
    // 同名的主角、NPC 和客串分别使用自己的头像。
    const portrait = side + ':' + speaker;
    let avatarCandidates = avatars.get(portrait);
    if (!avatarCandidates) {
      avatarCandidates = uniqueAvatarCandidates(resolvers.resolveAvatarCandidates(paragraph, speaker));
      avatars.set(portrait, avatarCandidates);
    }
    previousKey = key;
    previous = {
      ...row,
      kind: 'dialogue',
      expression: paragraph.kind === 'npc' && paragraph.mood !== 'neutral' ? paragraph : undefined,
      segmentKind: paragraph.kind,
      side,
      speaker,
      affiliation: resolvers.resolveAffiliation(paragraph)?.trim() || null,
      avatarCandidates,
      startsGroup,
      endsGroup: true,
    };
    return previous;
  });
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
