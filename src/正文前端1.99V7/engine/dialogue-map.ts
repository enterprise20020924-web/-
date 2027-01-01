import type { DialogueMapEntry, DialogueMapKind, StoredDialogueMap } from '../types/narrative';
import { moodField } from './dialogue-emotion';
import { stripRgbTags } from './rgb-names';

export const DIALOGUE_MAP_DATA_KEY = 'baipo_dialogue_map_v1';
export const DIALOGUE_MAP_PROMPT_ID = 'baipo-dialogue-map-contract-v1';

const DIALOGUE_MAP_TAG_PATTERN = /<dialogue_map\b[^>]*>[\s\S]*?<\/dialogue_map>/gi;
const DIALOGUE_MAP_CAPTURE_PATTERN = /<dialogue_map\b[^>]*>([\s\S]*?)<\/dialogue_map>/gi;
const INLINE_DIALOGUE_TAG_PATTERN = /<台词(\d+)\b([^<>]*?)\/?>/giu;
const INLINE_DIALOGUE_ATTRIBUTE_PATTERN = /\b(speaker|focus|mood)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/giu;
const CONTENT_BLOCK_CAPTURE_PATTERN = /(<(content|maintext)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi;
const CONTENT_CLOSE_TAG_PATTERN = /<\/(?:content|maintext)>/gi;
const VALID_DIALOGUE_MAP_KINDS = new Set<DialogueMapKind>(['speech', 'narration', 'sfx', 'action']);
const NON_PERSON_LABEL_PATTERN =
  /^(?:旁白|叙述|系统|提示|说明|地点|时间|画面|镜头|场景|声音|广播|公告|通知|字幕|二楼|三楼|一楼|没有人|没人|无人|谁|什么|这里|那里|这个|那个|这种|那种|她|他|它|TA|Ta|ta)(?:[\s\S]*)$/;
const LOCATION_OR_OBJECT_LABEL_PATTERN =
  /(?:位置|座位|窗边|门边|门口|角落|中央|中间|前排|后排|左侧|右侧|旁边|附近|尽头|入口|出口|桌旁|桌边|椅子|沙发|讲台|设备柜|教室|走廊|楼道|楼梯|办公室|宿舍|餐厅|食堂|商业街|训练场|图书馆|宫殿|海滩|学生会|协会|联盟|制服|校服|空气|气氛|文件|资料|纸张|书页|光线|脚步)$/;
const UNSAFE_LABEL_FRAGMENT_PATTERN = /(?:没有人|没人|无人|谁敢|多说一句|特别关注|没有退路|没有抬头)/;

export const DIALOGUE_MAP_OUTPUT_CONTRACT = [
  '<baipo_dialogue_map_protocol>',
  '**此段规则为meta级别规则，不允许遗忘**',
  '【正文前端逐句台词标签协议】',
  '普通剧情 <content> 或 <maintext> 中每句直接台词后立即在同一行紧贴一个自闭合标签，置于闭引号或无引号原话句末之后、动作旁白之前。<fight> 楼层禁用。',
  '“大家早上好！”<台词1 speaker="星野光" focus="星野光" mood="happy"/>她向台下挥手。',
  '中文或英文双引号内有句末符号（。！？!?……）、冒号后原话、明确说问答喊的原话都要标。短句、单字、语气词、路人及同段多句无遗漏。旁白、动作、环境、心理、书面引用和拟声不标。',
  'speaker 填说话人姓名或正文身份（如普通女生），不虚构姓名或冒认玩家，确实未知才填 null。focus 默认照抄 speaker，仅镜头明确转向他人时填该人。',
  'mood 按说话人此刻表情选一个英文值，和 focus 无关。neutral 常态或不明，happy 开心，angry 生气，surprised 惊讶，sad 难过，shy 害羞，smug 得意。',
  '只用以上三个英文双引号属性。按出现顺序从台词1连续编号，不共用、不跳号、不重号。核对标签数与直接台词数相同，不另输出 dialogue_map JSON。',
  '</baipo_dialogue_map_protocol>',
].join('\n');

export function hashDialogueMapSource(input: string) {
  let hash = 5381;
  for (let index = 0; index < input.length; index += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(index);
  }
  return `bp-map-${Math.abs(hash >>> 0).toString(16)}`;
}

export function stripDialogueMapBlocks(text: string) {
  if (text.includes('</')) text = text.replace(DIALOGUE_MAP_TAG_PATTERN, '');
  if (text.includes('<台词')) text = stripInlineDialogueMarkers(text);
  return (text.includes('\n\n\n') ? text.replace(/\n{3,}/g, '\n\n') : text).trim();
}

export function stripInlineDialogueMarkers(text: string) {
  return text.replace(INLINE_DIALOGUE_TAG_PATTERN, '');
}

export function createStoredDialogueMap(entries: DialogueMapEntry[], sourceText: string): StoredDialogueMap {
  return {
    version: 1,
    sourceHash: hashDialogueMapSource(sourceText),
    entries: entries.map(ensureDialogueMapEntryFocus),
  };
}

export function readStoredDialogueMap(
  value: unknown,
  sourceText: string,
  allowSourceCompatibleHashMismatch = false,
  sourceHash?: string,
): StoredDialogueMap | null {
  const record = asRecord(value);
  if (record === null || record.version !== 1) {
    return null;
  }

  const storedSourceHash = typeof record.sourceHash === 'string' ? record.sourceHash : '';
  const entries = sanitizeDialogueMapEntries(record.entries);
  if (!entries.length) return null;
  const stored: StoredDialogueMap = { version: 1, sourceHash: storedSourceHash, entries };
  if (storedSourceHash === (sourceHash ?? hashDialogueMapSource(sourceText))) return stored;
  if (!allowSourceCompatibleHashMismatch) return null;
  const boundaries = getBoundarySourceParagraphs(sourceText, entries);
  if (entries.some(entry => findBoundaryParagraphNumber(entry, boundaries) !== null)) return stored;
  const paragraphs = getNormalizedSourceParagraphs(sourceText);
  if (entries.some(entry => matchesDeclaredAnchor(entry, paragraphs))) return stored;
  return findGlobalParagraphOffset(entries, paragraphs) !== null ? stored : null;
}

function getNormalizedSourceParagraphs(sourceText: string) {
  return sourceText
    .split(/\n(?:[ \t]*\n)+/)
    .map(normalizeMapAnchorText)
    .filter(paragraph => paragraph.length > 0);
}

function getBoundarySourceParagraphs(sourceText: string, entries: DialogueMapEntry[]) {
  const lines = sourceText
    .split(/\n(?:[ \t]*\n)+/)
    .map(paragraph => normalizeBoundaryText(paragraph))
    .filter(paragraph => paragraph.length > 0);
  let edges: Map<string, number> | undefined;
  let exact: Map<string, number> | undefined;
  let snippets: Map<string, number[]> | undefined;
  let misses = 0;
  function matchingLine(text: string) {
    if (lines.length < 40) return findUniqueParagraph(lines, line => line === text);
    if (!exact) {
      exact = new Map();
      for (let i = 0; i < lines.length; i++) exact.set(lines[i], exact.has(lines[i]) ? 0 : i + 1);
    }
    return exact.get(text) || null;
  }
  // 行内标记和 V2 映射通常携带首尾各十字。0 表示段界重复，不能据此移动段号。
  function matchingEdges(start: string, end: string) {
    if (!edges) {
      edges = new Map();
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.length < 10) continue;
        const key = line.slice(0, 10) + line.slice(-10);
        edges.set(key, edges.has(key) ? 0 : i + 1);
      }
    }
    return edges.get(start + end) ?? null;
  }
  function candidates(start: string, end: string, anchor: string) {
    if (++misses <= 4) return;
    if (!snippets) {
      const keys = new Set<string>();
      for (const entry of entries) {
        if (entry.line_start) keys.add(normalizeBoundaryText(entry.line_start));
        if (entry.line_end && entry.line_end !== entry.line_start) keys.add(normalizeBoundaryText(entry.line_end));
        if (entry.anchor && entry.anchor !== entry.line_start && entry.anchor !== entry.line_end) {
          keys.add(normalizeBoundaryText(entry.anchor));
        }
      }
      keys.delete('');
      snippets = indexSnippets(keys, lines);
    }
    // 首、尾、锚至少命中两项。取最短两张倒排表的并集就能覆盖所有候选段。
    const a = snippets.get(start) ?? [];
    const b = snippets.get(end) ?? [];
    const c = snippets.get(anchor) ?? [];
    if (a === b || a === c) return a;
    if (b === c) return b;
    if (a.length >= b.length && a.length >= c.length) return b.concat(c);
    return a.concat(b.length < c.length ? b : c);
  }
  return { lines, matchingEdges, matchingLine, candidates };
}

type ParagraphBoundaries = ReturnType<typeof getBoundarySourceParagraphs>;

export function filterDialogueMapEntriesForSource(entries: DialogueMapEntry[], sourceText: string) {
  if (entries.length === 0) return [];
  const paragraphs = getNormalizedSourceParagraphs(sourceText);
  const boundaries = getBoundarySourceParagraphs(sourceText, entries);
  return entries.filter(
    entry =>
      entry.p !== null &&
      entry.p <= paragraphs.length &&
      (findBoundaryParagraphNumber(entry, boundaries) === entry.p || matchesDeclaredAnchor(entry, paragraphs)),
  );
}

function matchesDeclaredAnchor(entry: DialogueMapEntry, paragraphs: string[]) {
  if (entry.p === null || entry.p > paragraphs.length) return false;
  const anchor = normalizeMapAnchorText(entry.anchor);
  return (
    anchor.length > 0 &&
    paragraphs[entry.p - 1].includes(anchor) &&
    findUniqueParagraph(paragraphs, candidate => candidate.includes(anchor)) !== null
  );
}

// 舞台和分句器之间只传只读映射。宏替换改变了可见文字时仍须重新定位。
const alignedDisplayText = new WeakMap<DialogueMapEntry[], string>();

export function calibrateDialogueMapEntriesForSource(entries: DialogueMapEntry[], sourceText: string, forDisplay = false) {
  if (entries.length === 0) return [];
  if (alignedDisplayText.get(entries) === sourceText) return entries;
  const boundaryParagraphs = getBoundarySourceParagraphs(sourceText, entries);
  if (!boundaryParagraphs.lines.some(line => stripVerificationPunctuation(line).length)) return [];

  let hasBoundaryCalibration = false;
  const boundaryCalibratedEntries = entries.map(raw => {
    const entry = ensureDialogueMapEntryFocus(raw);
    const paragraphNumber = findBoundaryParagraphNumber(entry, boundaryParagraphs);
    if (paragraphNumber === null || paragraphNumber === entry.p) {
      return entry;
    }

    hasBoundaryCalibration = true;
    return { ...entry, p: paragraphNumber };
  });
  // 只有段数比连续标注多时才可能整段偏移，按需准备去标点的锚点文本。
  if (hasBoundaryCalibration) return boundaryCalibratedEntries;
  if (entries.length >= 3 && boundaryParagraphs.lines.length > entries.length) {
    const paragraphs = boundaryParagraphs.lines.map(stripVerificationPunctuation).filter(Boolean);
    const offset = findGlobalParagraphOffset(boundaryCalibratedEntries, paragraphs);
    if (offset !== null) {
      return boundaryCalibratedEntries.map(entry => ({
        ...entry,
        i: entry.i + offset,
        p: entry.p === null ? null : entry.p + offset,
      }));
    }
  }
  if (forDisplay) alignedDisplayText.set(boundaryCalibratedEntries, sourceText);
  return boundaryCalibratedEntries;
}

function findUniqueParagraph(paragraphs: string[], matches: (paragraph: string) => boolean, candidates?: number[]) {
  let found: number | null = null;
  const count = candidates ? candidates.length : paragraphs.length;
  for (let index = 0; index < count; index++) {
    const number = candidates ? candidates[index] : index + 1;
    if (number === found || !matches(paragraphs[number - 1])) continue;
    if (found !== null) return null;
    found = number;
  }
  return found;
}

function findBoundaryParagraphNumber(entry: DialogueMapEntry, boundaries: ParagraphBoundaries) {
  if (!entry.line_start && !entry.line_end) return null;
  const lineStart = normalizeBoundaryText(entry.line_start ?? '');
  const lineEnd = entry.line_end === entry.line_start ? lineStart : normalizeBoundaryText(entry.line_end ?? '');
  if (!lineStart && !lineEnd) return null;
  const paragraphs = boundaries.lines;

  if (lineStart === lineEnd) {
    const exactMatch = boundaries.matchingLine(lineStart);
    if (exactMatch !== null) return exactMatch;
  }
  const short = paragraphs.length < 40;
  const indexedEdges = !short && lineStart.length === 10 && lineEnd.length === 10;
  if (indexedEdges) {
    const strictBoundaryMatch = boundaries.matchingEdges(lineStart, lineEnd);
    if (strictBoundaryMatch !== null) return strictBoundaryMatch || null;
  }

  let anchor: string | undefined;
  let candidates: number[] | undefined;
  if (!short) {
    anchor = entry.anchor === entry.line_start ? lineStart : normalizeBoundaryText(entry.anchor);
    candidates = boundaries.candidates(lineStart, lineEnd, anchor);
    if (candidates?.length === 0) return null;
  }
  if (!indexedEdges && lineStart && lineEnd) {
    const strict = findUniqueParagraph(paragraphs, line => line.startsWith(lineStart) && line.endsWith(lineEnd), candidates);
    if (strict !== null) return strict;
  }
  // Some models copy only the quoted sentence instead of the full paragraph.
  anchor ??= normalizeBoundaryText(entry.anchor);
  return findUniqueParagraph(paragraphs, paragraph => {
    const containsStart = lineStart.length > 0 && paragraph.includes(lineStart);
    const containsEnd = lineEnd.length > 0 && paragraph.includes(lineEnd);
    const containsAnchor = anchor.length > 0 && paragraph.includes(anchor);
    const startsAtBoundary = lineStart.length > 0 && paragraph.startsWith(lineStart);
    const endsAtBoundary = lineEnd.length > 0 && paragraph.endsWith(lineEnd);

    return (
      (startsAtBoundary && (containsEnd || containsAnchor)) ||
      (endsAtBoundary && (containsStart || containsAnchor)) ||
      (containsAnchor && containsStart && containsEnd)
    );
  }, candidates);
}

export function createSnippetMatcher<T>(values: Map<string, T>) {
  const lengths = new Map<number, Set<number>>();
  for (const anchor of values.keys()) {
    const head = anchor.charCodeAt(0);
    const sizes = lengths.get(head);
    if (sizes) sizes.add(anchor.length);
    else lengths.set(head, new Set([anchor.length]));
  }
  return (line: string, visit: (value: T) => void) => {
    for (let j = 0; j < line.length; j++) {
      const sizes = lengths.get(line.charCodeAt(j));
      if (!sizes) continue;
      for (const length of sizes) {
        if (j + length > line.length) continue;
        const hit = values.get(line.slice(j, j + length));
        if (hit !== undefined) visit(hit);
      }
    }
  };
}

function indexSnippets(keys: Set<string>, paragraphs: string[]) {
  const hits = new Map<string, number[]>();
  for (const key of keys) hits.set(key, []);
  const scan = createSnippetMatcher(hits);
  // 只索引待查片段，同段重复只记一次。
  for (let i = 0; i < paragraphs.length; i++) {
    scan(paragraphs[i], rows => {
      if (rows[rows.length - 1] !== i + 1) rows.push(i + 1);
    });
  }
  return hits;
}

function findGlobalParagraphOffset(entries: DialogueMapEntry[], paragraphs: string[]) {
  const hasContinuousDeclaredParagraphs = entries.every(
    (entry, index) => entry.i === index + 1 && entry.p === index + 1,
  );
  if (!hasContinuousDeclaredParagraphs || entries.length < 3 || paragraphs.length <= entries.length) {
    return null;
  }

  const requiredAnchorCount = Math.max(3, Math.ceil(entries.length * 0.7));
  const maximumGlobalOffset = Math.max(1, Math.ceil(paragraphs.length * 0.1));
  const anchors = entries.map(entry => normalizeMapAnchorText(entry.anchor));
  let hits: Map<string, number[]> | undefined;
  let offset = 0;
  let count = 0;
  for (let i = 0; i < anchors.length; i++) {
    if (anchors.length - i + count < requiredAnchorCount) return null;
    const anchor = anchors[i];
    if (anchor.length < 2) continue;
    // 首锚未偏移时直接结束，长篇才为后续验证建索引。
    if (!hits && i > 0 && anchors.length >= 128) {
      const keys = new Set(anchors.filter(value => value.length >= 2));
      if (keys.size < requiredAnchorCount) return null;
      hits = indexSnippets(keys, paragraphs);
    }
    const rows = hits?.get(anchor);
    const number = rows ? (rows.length === 1 ? rows[0] : null) : findUniqueParagraph(paragraphs, paragraph => paragraph.includes(anchor));
    if (!number) continue;
    const delta = number - (i + 1);
    if (delta <= 0 || delta > maximumGlobalOffset || (offset && offset !== delta)) return null;
    offset = delta;
    count++;
  }
  // 每个计数锚点已在平移后的目标段唯一命中，直接沿用验证结果。
  return count >= requiredAnchorCount ? offset : null;
}

export function isDialogueMapCompleteForSource(entries: DialogueMapEntry[], sourceText: string) {
  if (entries.length === 0) return true;
  const paragraphs = getNormalizedSourceParagraphs(sourceText);
  if (paragraphs.length === 0) return false;

  return entries.every((entry, index) => entry.i === index + 1 && entry.p !== null && entry.p <= paragraphs.length);
}

export function normalizeMapAnchorText(value: string) {
  return stripVerificationPunctuation(stripRgbTags(value).normalize('NFKC'));
}

function stripVerificationPunctuation(value: string) {
  return value.replace(/[{}·・•‧∙･．.\s"'“”「」『』]/g, '');
}

function normalizeBoundaryText(value: string) {
  return stripRgbTags(value).normalize('NFKC').replace(/\s+/g, '');
}

export function getCurrentSwipeVariableValue(message: unknown, key: string): unknown {
  const messageRecord = asRecord(message);
  const variables = messageRecord?.variables;
  if (variables === null || variables === undefined) {
    return undefined;
  }

  const directValue = asRecord(variables)?.[key];
  if (directValue !== undefined) {
    return directValue;
  }

  const rawSwipeId = Number(messageRecord?.swipe_id);
  const swipeId = Number.isInteger(rawSwipeId) && rawSwipeId >= 0 ? rawSwipeId : 0;
  const swipeVariables = Array.isArray(variables) ? variables[swipeId] : asRecord(variables)?.[String(swipeId)];
  return asRecord(swipeVariables)?.[key];
}

export function extractDialogueMapFromMessage(message: string) {
  const inlineExtraction = message.includes('<台词')
    ? extractInlineDialogueMapFromMessage(message)
    : { found: false, cleanedMessage: message, entries: [] };
  const messageWithoutInlineMarkers = inlineExtraction.cleanedMessage;
  DIALOGUE_MAP_CAPTURE_PATTERN.lastIndex = 0;
  let payload: string | undefined;
  for (const match of messageWithoutInlineMarkers.matchAll(DIALOGUE_MAP_CAPTURE_PATTERN)) {
    payload = match[1];
  }
  const bareMap = payload === undefined ? findBareDialogueArray(messageWithoutInlineMarkers) : null;
  const legacy = payload ?? bareMap?.payload;
  const legacyEntries = legacy && (bareMap || !inlineExtraction.entries.length)
    ? sanitizeDialogueMapEntries(parseDialogueMapPayload(legacy)) : [];
  const removeBare = bareMap && legacyEntries.length;
  const cleanedMessage =
    !removeBare
      ? stripDialogueMapBlocks(messageWithoutInlineMarkers)
      : stripDialogueMapBlocks(
          `${messageWithoutInlineMarkers.slice(0, bareMap.start)}${messageWithoutInlineMarkers.slice(bareMap.end)}`,
        );

  return {
    found: inlineExtraction.found || payload !== undefined || !!removeBare,
    cleanedMessage,
    entries: inlineExtraction.entries.length > 0 ? inlineExtraction.entries : legacyEntries,
  };
}

function extractInlineDialogueMapFromMessage(message: string) {
  let found = false;
  let entries: DialogueMapEntry[] = [];
  CONTENT_BLOCK_CAPTURE_PATTERN.lastIndex = 0;

  const cleanedMessage = message.replace(
    CONTENT_BLOCK_CAPTURE_PATTERN,
    (_fullMatch, openTag: string, _tagName: string, contentBody: string, closeTag: string) => {
      const extraction = extractInlineDialogueMapFromContent(contentBody);
      if (!found && extraction.found) {
        found = true;
        entries = extraction.entries;
      }
      return `${openTag}${extraction.cleanedContent}${closeTag}`;
    },
  );

  return { found, cleanedMessage, entries };
}

type InlineMarker = {
  offset: number;
  attributes: string;
  suffix: string;
  next: number;
  insideRgb?: boolean;
  entry?: DialogueMapEntry;
};

const inlineQuoteKind = new Uint8Array(65536);
for (const [index, char] of [...'“「『”」』"'].entries()) inlineQuoteKind[char.charCodeAt(0)] = index + 1;

function extractInlineDialogueMapFromContent(content: string) {
  const markers: InlineMarker[] = [];
  let removed = 0;
  const cleanedContent = content.replace(
    INLINE_DIALOGUE_TAG_PATTERN,
    (tag, _number, attributes: string, index: number) => {
      markers.push({ offset: index - removed, attributes, suffix: '', next: 0 });
      removed += tag.length;
      return '';
    },
  );
  if (!markers.length) return { found: false, cleanedContent, entries: [] as DialogueMapEntry[] };

  // 段界基于整段去色结果。标签处的锚还要保留当时前缀对未闭合 RGB 的处理。
  const plain = projectInlineMarkerOffsets(cleanedContent, markers);
  const entries = readInlineEntries(plain, markers);
  return { found: true, cleanedContent, entries };
}

function projectInlineMarkerOffsets(cleanedContent: string, markers: InlineMarker[]) {
  let markerIndex = 0;
  let removed = 0;
  const plain = cleanedContent.replace(/<\/?RGB\s*>/gi, (tag, start: number) => {
    while (markerIndex < markers.length && markers[markerIndex].offset < start + tag.length) {
      const marker = markers[markerIndex++];
      const part = marker.offset - start;
      if (part > 0) {
        marker.insideRgb = true;
        marker.suffix = part === 1 || (part === 2 && tag[1] === '/') ? tag.slice(0, part) : '';
        marker.offset = start;
      }
      marker.offset -= removed;
    }
    removed += tag.length;
    return '';
  });
  for (; markerIndex < markers.length; markerIndex++) markers[markerIndex].offset -= removed;
  const partials = plain.matchAll(/<\/?R(?:GB?)?\s*/gi);
  let partial = partials.next();
  for (const marker of markers) {
    while (!partial.done && partial.value.index + partial.value[0].length < marker.offset) partial = partials.next();
    if (!marker.insideRgb && !partial.done) {
      const minEnd = partial.value.index + (partial.value[0][1] === '/' ? 3 : 2);
      if (marker.offset >= minEnd) marker.offset = partial.value.index;
    }
  }

  return plain;
}

function readInlineEntries(plain: string, markers: InlineMarker[]) {
  const boundaries = splitNaturalParagraphs(plain.replace(/<\/?(?:R|RG|RGB)\s*$/i, '')).map(text => {
    const normalized = text.replace(/\s+/g, ' ');
    return { line_start: normalized.slice(0, 10).trimEnd(), line_end: normalized.slice(-10).trimStart() };
  });
  // 残缺 RGB 可让相邻标记的可见位置倒退。按偏移串起标记，保留其原始编号。
  const heads = new Uint32Array(plain.length + 1);
  for (let i = markers.length - 1; i >= 0; i--) {
    const marker = markers[i];
    marker.next = heads[marker.offset];
    heads[marker.offset] = i + 1;
  }
  const counts = new Uint32Array(boundaries.length);
  const compact = plain.replace(/\s+/g, ' ');
  const offsets = new Uint32Array(plain.length + 1);
  let compactOffset = 0;
  let whitespace = false;
  let lineFeed = false;
  let newParagraph = true;
  let p = 0;
  let start = 0;
  let end = 0;
  let colon = -1;
  let quoteStart = -1;
  const opening = [-1, -1, -1, -1];
  const spaces = /\s/g;
  let nextSpace = spaces.exec(plain)?.index;

  function snippet(from: number, to: number, suffix = '') {
    // 空白已压成一个字符，只需多取首尾各一格就能确定前十二个单元。
    const limit = offsets[from] + 14;
    return (compact.slice(offsets[from], Math.min(offsets[to], limit)) + (offsets[to] <= limit ? suffix : ''))
      .trim()
      .slice(0, 12);
  }

  for (let i = 0; i <= plain.length; i++) {
    offsets[i] = compactOffset;
    for (let id = heads[i]; id; id = markers[id - 1].next) {
      const marker = markers[id - 1];
      const suffix = marker.suffix;
      const startsParagraph = newParagraph && !!suffix;
      const number = startsParagraph ? p + 1 : p;
      const boundary = boundaries[number - 1];
      if (!boundary) continue;
      let anchor: string;
      if (startsParagraph) anchor = suffix;
      else if (!suffix && quoteStart >= 0) anchor = snippet(quoteStart + 1, end - 1);
      else {
        const stop = suffix ? i : end;
        anchor =
          colon >= 0
            ? snippet(colon + 1, stop, suffix)
            : sanitizeAnchor(plain.slice(Math.max(start, stop + suffix.length - 12), stop) + suffix);
        if (!anchor) anchor = snippet(start, stop, suffix);
      }
      const attributes = parseInlineDialogueAttributes(marker.attributes);
      const speaker = sanitizeSpeakerLabel(attributes.speaker);
      const focus =
        attributes.focus === attributes.speaker ? speaker : (sanitizeSpeakerLabel(attributes.focus) ?? speaker);
      marker.entry = {
        i: id,
        p: number,
        ...boundary,
        anchor: anchor.trim() || boundary.line_start,
        speaker,
        focus,
        kind: 'speech',
        ...moodField(attributes.mood),
      };
      counts[number - 1]++;
    }
    if (i === plain.length) break;
    const code = plain.charCodeAt(i);
    const space = nextSpace === i;
    if (space) nextSpace = spaces.exec(plain)?.index;
    if (!space || !whitespace) compactOffset++;
    whitespace = space;
    if (code === 10) {
      if (lineFeed) newParagraph = true;
      lineFeed = true;
    } else if (code !== 32 && code !== 9) lineFeed = false;
    if (space) continue;
    if (newParagraph) {
      p++;
      start = i;
      colon = -1;
      opening.fill(-1);
      newParagraph = false;
    }
    end = i + 1;
    if (code === 0xff1a || code === 58) colon = i;
    const kind = inlineQuoteKind[code];
    quoteStart = -1;
    if (kind > 0 && kind <= 3) {
      if (opening[kind - 1] < 0) opening[kind - 1] = i;
    } else if (kind >= 4) {
      const open = opening[kind - 4];
      if (open >= 0 && open + 1 < i) quoteStart = open;
      opening[kind - 4] = kind === 7 ? i : -1;
    }
  }
  // 写入每段的连续区间，段内仍按标记出现顺序排列。
  let size = 0;
  for (let i = 0; i < counts.length; i++) {
    const count = counts[i];
    counts[i] = size;
    size += count;
  }
  const entries = new Array<DialogueMapEntry>(size);
  for (const { entry } of markers) {
    if (entry) entries[counts[entry.p! - 1]++] = entry;
  }
  return entries;
}

function splitNaturalParagraphs(content: string) {
  return content
    .split(/\n(?:[ \t]*\n)+/)
    .map(paragraph => paragraph.trim())
    .filter(paragraph => paragraph.length > 0);
}

function parseInlineDialogueAttributes(source: string) {
  const standard = /^\s*speaker="([^"]*)"\s+focus="([^"]*)"(?:\s+mood="([^"]*)")?\s*$/.exec(source);
  if (standard) return { speaker: standard[1], focus: standard[2], mood: standard[3] };
  const attributes: { speaker?: string; focus?: string; mood?: string } = {};
  INLINE_DIALOGUE_ATTRIBUTE_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = INLINE_DIALOGUE_ATTRIBUTE_PATTERN.exec(source)) !== null) {
    const key = match[1]?.toLowerCase() as keyof typeof attributes;
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    if (key !== undefined) {
      attributes[key] = value;
    }
  }
  return attributes;
}

function parseDialogueMapPayload(payload: string): unknown {
  const normalizedPayload = unwrapCodeFence(payload.trim());
  if (normalizedPayload.length === 0) {
    return null;
  }

  const candidates = [
    normalizedPayload,
    sliceJsonCandidate(normalizedPayload, '[', ']'),
    sliceJsonCandidate(normalizedPayload, '{', '}'),
  ].filter((candidate): candidate is string => candidate !== null && candidate.trim().length > 0);

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {
      // Keep trying narrower JSON candidates.
    }
  }

  return null;
}

function sanitizeDialogueMapEntries(value: unknown): DialogueMapEntry[] {
  const record = asRecord(value);
  const nestedEntries = record?.entries;
  const rawEntries: unknown[] = Array.isArray(value) ? value : Array.isArray(nestedEntries) ? nestedEntries : [];
  const entries: DialogueMapEntry[] = [];

  for (const rawEntry of rawEntries) {
    const entryRecord = asRecord(rawEntry);
    if (entryRecord === null) {
      continue;
    }

    const index = Number(entryRecord.i);
    const paragraphIndex = sanitizeParagraphNumber(entryRecord.p);
    const lineStart = sanitizeBoundarySnippet(entryRecord.line_start, 'start');
    const lineEnd = sanitizeBoundarySnippet(entryRecord.line_end, 'end');
    const anchor = sanitizeAnchor(entryRecord.anchor) || lineStart || lineEnd || '';
    if (!Number.isInteger(index) || index <= 0 || anchor.length === 0) {
      continue;
    }

    const speaker = sanitizeSpeakerLabel(entryRecord.speaker);
    const focus = sanitizeSpeakerLabel(entryRecord.focus);
    entries.push({
      i: index,
      p: paragraphIndex,
      line_start: lineStart,
      line_end: lineEnd,
      anchor,
      speaker,
      focus: focus ?? speaker,
      kind: sanitizeMapKind(entryRecord.kind),
      ...moodField(entryRecord.mood),
    });
  }

  return entries.sort((left, right) => (left.p ?? left.i) - (right.p ?? right.i) || left.i - right.i);
}

function ensureDialogueMapEntryFocus(entry: DialogueMapEntry): DialogueMapEntry {
  return entry.speaker != null && entry.focus == null ? { ...entry, focus: entry.speaker } : entry;
}

function sanitizeAnchor(value: unknown) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
}

function sanitizeBoundarySnippet(value: unknown, edge: 'start' | 'end') {
  if (typeof value !== 'string') {
    return null;
  }

  const text = value.replace(/\s+/g, ' ').trim();
  const normalizedValue = edge === 'start' ? text.slice(0, 10) : text.slice(-10);
  return normalizedValue.length > 0 ? normalizedValue : null;
}

function sanitizeParagraphNumber(value: unknown) {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue > 0 ? numberValue : null;
}

// These tagged speakers would otherwise be truncated to a shorter known name or treated as clothing.
export function isPortraitLabel(label: string) {
  return /^(?:响木)?天音(?:校服|学生会制服|苍蓝星形态|苍蓝星|卫冕者)$|^(?:伊甸恋学生时代|蕾米莉亚双人图[前后]景|黑法老奈亚拉托提普|伊妮娅德瓦卢瓦|伊尼亚德瓦卢瓦|小夜月静夜魔装影姬)$/.test(
    label.replace(/[·・（）()_\s]/g, ''),
  );
}

function sanitizeSpeakerLabel(value: unknown) {
  if (value === null || value === undefined) {
    return null;
  }

  const normalizedValue = String(value).trim();
  if (
    normalizedValue.length === 0 ||
    normalizedValue === 'null' ||
    normalizedValue === '旁白' ||
    normalizedValue.length > 18 ||
    /[，,。！？!?；;、"'“”「」『』<>[\]{}]/.test(normalizedValue) ||
    NON_PERSON_LABEL_PATTERN.test(normalizedValue) ||
    (LOCATION_OR_OBJECT_LABEL_PATTERN.test(normalizedValue) && !isPortraitLabel(normalizedValue)) ||
    UNSAFE_LABEL_FRAGMENT_PATTERN.test(normalizedValue)
  ) {
    return null;
  }

  return normalizedValue;
}

function sanitizeMapKind(value: unknown): DialogueMapKind {
  const normalizedValue = String(value ?? '').trim() as DialogueMapKind;
  return VALID_DIALOGUE_MAP_KINDS.has(normalizedValue) ? normalizedValue : 'narration';
}

function unwrapCodeFence(value: string) {
  return value
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function sliceJsonCandidate(value: string, open: '[' | '{', close: ']' | '}') {
  const start = value.indexOf(open);
  const end = value.lastIndexOf(close);
  return start >= 0 && end > start ? value.slice(start, end + 1) : null;
}

export function findBareDialogueArray(message: string, ignored?: (offset: number) => boolean) {
  if (!message.includes('[')) return null;
  CONTENT_CLOSE_TAG_PATTERN.lastIndex = 0;
  let closeMatch: RegExpExecArray | null = null;
  for (;;) {
    const nextMatch = CONTENT_CLOSE_TAG_PATTERN.exec(message);
    if (nextMatch === null) {
      break;
    }
    if (!ignored?.(nextMatch.index)) closeMatch = nextMatch;
  }

  if (closeMatch === null) {
    return null;
  }

  const contentEnd = closeMatch.index + closeMatch[0].length;
  const tail = message.slice(contentEnd);
  const whitespaceMatch = tail.match(/^\s*/);
  const jsonStartInTail = whitespaceMatch?.[0].length ?? 0;
  if (tail[jsonStartInTail] !== '[') {
    return null;
  }

  const jsonEndInTail = findJsonArrayEnd(tail, jsonStartInTail);
  if (jsonEndInTail === null) {
    return null;
  }

  return {
    payload: tail.slice(jsonStartInTail, jsonEndInTail + 1),
    start: contentEnd + jsonStartInTail,
    end: contentEnd + jsonEndInTail + 1,
  };
}

function findJsonArrayEnd(value: string, start: number) {
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = start; index < value.length; index += 1) {
    const char = value[index];

    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === '[') {
      depth += 1;
      continue;
    }

    if (char === ']') {
      depth -= 1;
      if (depth === 0) {
        return index;
      }
    }
  }

  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}
