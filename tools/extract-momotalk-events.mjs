import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(root, '性斗学园旧版_人物技能与事件');
const MOMOTALK_DATA_DIR = path.join(root, 'src/正文前端V1.99/phone/terminal/性斗学园脚本/momotalk/data');
const EVENTS_SOURCE_JSON = path.join(MOMOTALK_DATA_DIR, 'events-source.json');
const GENERATED_EVENTS_TS = path.join(MOMOTALK_DATA_DIR, 'generated-events.ts');

const CANONICAL_CHARACTER_ALIASES = {
  '上杉 亚衣': '上杉亚衣',
  '爱丽丝': '爱丽丝温特',
  '艾琳': '艾琳海德',
  '伊甸': '伊甸阿斯莫德',
  '潘多拉': '潘多拉小姐',
  '黑塔': '黑塔小姐',
  '莎拉': '莎拉斯通',
  '维多利亚': '维多利亚戈德温',
  '艾格妮丝': '艾格妮丝蔷薇',
  '雪莉': '雪莉克里姆希尔德',
  '艾米丽': '艾米丽威廉姆斯',
  '安娜': '安娜科兹洛娃',
  '克劳迪娅': '克劳迪娅威斯特',
  '艾丽卡': '艾丽卡施耐德',
  '露娜': '露娜拉克缇丝',
  '弗洛拉': '弗洛拉梅斯梅尔',
  '娜塔莎': '娜塔莎斯迈尔',
  '阿米莉亚': '阿米莉亚安斯华斯',
  '索亚': '索亚伊万诺娃',
  '伊尼亚': '伊尼亚德瓦卢瓦',
  '墨染': '墨柒',
  '克里奥佩特拉': '克里奥佩特拉七世',
};

const RUMOR_KEYWORDS = [
  '偶遇',
  '夜袭',
  '陷阱',
  '钓鱼执法',
  '废弃',
  '偶然发现',
  '极低概率',
  '遗落',
  '违规',
  '抓获',
  '卡住',
  '故障声',
  '偷看',
  '偷偷',
  '突发',
  '被发现',
  '撞见',
  '暗处',
  '路过',
  '探索',
  '散步时',
];

const TIME_KEYWORDS = [
  '周末晚上',
  '周末下午',
  '周末',
  '深夜',
  '夜晚',
  '晚上',
  '傍晚',
  '放学后',
  '放学',
  '午休',
  '中午',
  '早餐',
  '早晨',
  '清晨',
  '上午',
  '下午',
];

const LOCATION_REGEX =
  /(?:权力之塔|学生会(?:总部|办公室)?|会长办公室|女权协会(?:总部|生活区)?|女王宫殿|博览图书馆|图书馆|综合训练场|器械训练部|武术部|游泳部|体育馆(?:休息室|器材室)?|中央广场|中心广场|综合商业街|商业街|中央食堂|食堂|中心湖畔?|后山温泉|温泉(?:更衣室)?|更衣室|宿舍|自己的房间|房间|教室|S班特别教室|纪律室|医务室|学校医院|高危实验区|BF社|实验室|神社|天台|地下黑市|黑市|礼堂|欲望竞技场|夕阳岬灯塔|工坊|储藏室|仓库)/g;

function cleanText(raw) {
  return String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/<%[\s\S]*?%>/g, '')
    .replace(/学园金币/g, '天海信用点')
    .replace(/(\d+)\s*金币/g, '$1天海信用点')
    .replace(/金币/g, '天海信用点')
    .replace(/\{\{\s*user\s*\}\}/gi, '<user>')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function normalizeCharacterName(rawName) {
  const trimmed = String(rawName ?? '').replace(/\.md$/i, '').trim();
  return CANONICAL_CHARACTER_ALIASES[trimmed] || trimmed;
}

function slugifyId(character, index) {
  // Deterministic readable ASCII/Unicode safe ID: charName::ev1
  return `${character}::ev${index}`;
}

function extractSections(markdown) {
  const sections = [];
  const parts = markdown.split(/\n(?=##\s+)/);
  for (const part of parts) {
    const firstLine = part.split('\n')[0] || '';
    if (!firstLine.startsWith('## ')) continue;
    const heading = firstLine.replace(/^##\s+/, '').trim();
    if (!/事件/.test(heading)) continue;
    // Skip dungeon/exorcism arc boss events already handled by 驱魔_EJS_一层~五层
    if (/^驱魔_/.test(heading)) continue;
    const body = part.slice(firstLine.length).trim();
    const fence = body.match(/```[^\n]*\n([\s\S]*?)```/);
    const content = cleanText(fence ? fence[1] : body);
    if (!content) continue;
    sections.push({ heading, content });
  }
  return sections;
}

function parseSingleLineArrowEvents(content) {
  const items = [];
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim();
    const match = line.match(
      /^-\s*事件\s*[-\s]*(\d+)?\s*[:：]\s*([^(（→]+?)\s*[（(]\s*触发(?:条件)?\s*[:：]\s*([^)）]+)[)）]\s*→\s*(.+)$/,
    );
    if (!match) continue;
    const [, num, title, conditionText, rest] = match;
    items.push({
      seq: Number(num) || items.length + 1,
      rawHeader: line,
      title: title.trim(),
      conditionText: conditionText.trim(),
      bodyText: rest.trim(),
    });
  }
  return items;
}

function parseStandardEvents(content, sectionHeading) {
  // First check single-line arrow style (e.g. 艾琳海德.md)
  const arrowEvents = parseSingleLineArrowEvents(content);
  if (arrowEvents.length > 0) return arrowEvents;

  const lines = content.split('\n');
  const blocks = [];
  let current = null;

  const headerPattern =
    /^\s*(?:-\s*)?(?:事件|特殊事件|专属事件)\s*(?:[-\s]*([0-9一二三四五六七八九十]+)|-)?\s*(?:[（(]([^)）]{1,30})[)）])?\s*[:：]\s*(.*)$/;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      if (current) current.lines.push('');
      continue;
    }
    // Skip top wrapper header like "特殊事件:" or "特殊事件 (制作人路线):"
    if (/^(?:特殊事件|事件列表|专属事件)(?:\s*[（(][^)）]+[)）])?\s*[:：]\s*$/.test(trimmed)) {
      continue;
    }
    // Skip field lines that happen to start with 事件描述/事件内容/事件效果/事件名称
    const isFieldLine =
      /^(?:-\s*)?(?:事件描述|事件内容|事件效果|事件名称|事件分支|事件触发|事件类型|事件结果)\s*[:：]/.test(trimmed);

    const match = !isFieldLine ? rawLine.match(headerPattern) : null;
    if (match) {
      const [, numText, parenTag, trailingTitleRaw] = match;
      let trailingTitle = (trailingTitleRaw || '').trim();
      let inlineTail = '';
      // Handle compact single-line entries where "-触发条件:" was concatenated onto the title line
      const inlineCondIdx = trailingTitle.search(/\s*-\s*触发(?:条件)?\s*[:：]/);
      if (inlineCondIdx > 0) {
        inlineTail = trailingTitle.slice(inlineCondIdx).trim();
        trailingTitle = trailingTitle.slice(0, inlineCondIdx).trim();
      }
      const titleCandidate = (trailingTitle || parenTag || '').trim();
      if (titleCandidate) {
        if (current) blocks.push(current);
        current = {
          seq: Number(numText) || blocks.length + 1,
          rawHeader: trimmed,
          parenTag: (parenTag || '').trim(),
          title: trailingTitle ? trailingTitle.trim() : (parenTag || '').trim(),
          lines: inlineTail ? [inlineTail] : [],
        };
        continue;
      }
    }

    if (current) {
      current.lines.push(rawLine);
    } else if (/^-\s*触发条件\s*[:：]/.test(trimmed)) {
      // Standalone block without explicit "事件-N:" header (e.g. 夏洛特好感事件)
      current = {
        seq: blocks.length + 1,
        rawHeader: sectionHeading,
        parenTag: '',
        title: sectionHeading.replace(/好感事件$/, '专属羁绊事件').trim() || '专属事件',
        lines: [rawLine],
      };
    }
  }
  if (current) blocks.push(current);

  return blocks.map(block => {
    const joined = block.lines.join('\n').trim();
    const condMatch = joined.match(/(?:^|\n)\s*(?:-\s*)?触发(?:条件)?\s*[:：]\s*([^\n]+)/);
    let conditionText = condMatch ? condMatch[1].trim() : '';
    const inlineDescIdx = conditionText.search(/\s*-\s*事件描述\s*[:：]/);
    if (inlineDescIdx > 0) {
      conditionText = conditionText.slice(0, inlineDescIdx).trim();
    }
    return {
      seq: block.seq,
      rawHeader: block.rawHeader,
      parenTag: block.parenTag || '',
      title: block.title.replace(/[:：]\s*$/, '').trim(),
      conditionText,
      bodyText: joined,
    };
  });
}

function parseGender(header, parenTag, conditionText) {
  const combined = `${header} ${parenTag} ${conditionText}`;
  const isMale =
    /(?:^|[（(\s])男(?:性)?(?:\s*user|u)?(?:[)）\s,，]|$)/i.test(combined) ||
    /男性\s*(?:<user>|user|玩家)/i.test(combined) ||
    /(?:<user>|user|玩家)\s*(?:为|是)\s*男(?:性)?/i.test(combined);
  const isFemale =
    /(?:^|[（(\s])女(?:性)?(?:\s*user|u)?(?:[)）\s,，]|$)/i.test(combined) ||
    /女性\s*(?:<user>|user|玩家)/i.test(combined) ||
    /(?:<user>|user|玩家)\s*(?:为|是)\s*女(?:性)?/i.test(combined);
  if (isMale && !isFemale) return 'male';
  if (isFemale && !isMale) return 'female';
  return undefined;
}

function parseMinAffection(conditionText, bodyText) {
  const target = conditionText || bodyText;
  const patterns = [
    /好感度?\s*(?:达到|大于等于|大于|高于|超过|>=|≥|>)\s*(\d+)/,
    /好感度?\s*(\d+)\s*以上/,
    /好感度?\s*[:：]?\s*(\d+)\+/,
  ];
  for (const pattern of patterns) {
    const match = target.match(pattern);
    if (match) return Math.min(100, Math.max(0, Number(match[1])));
  }
  return undefined;
}

function parseMinRank(conditionText) {
  const match = conditionText.match(/段位(?:达到|>=|≥|为)?\s*([A-Z]{1,3})\s*段/);
  if (!match) return undefined;
  const rank = match[1].toUpperCase();
  return ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'].includes(rank) ? rank : undefined;
}

function parsePrereq(conditionText, bodyText, character, seq, previousCharEvents = []) {
  const source = `${conditionText}\n${bodyText.slice(0, 240)}`;
  const explicitEvent = source.match(/完成(?:前置)?事件\s*[-\s]*(\d+)(?:[^。\n]{0,16}?选择(?:分支)?\s*([A-C]))?/);
  if (explicitEvent) {
    return {
      id: slugifyId(character, Number(explicitEvent[1])),
      branch: explicitEvent[2] || undefined,
    };
  }
  const byTitle = source.match(/完成[“"「]([^”"」]{2,30})[”"」]事件(?:[^。\n]{0,16}?选择(?:分支)?\s*([A-C]))?/);
  if (byTitle) {
    const targetTitle = byTitle[1].trim();
    const matched = previousCharEvents.find(ev => ev.title.includes(targetTitle) || targetTitle.includes(ev.title));
    if (matched) {
      return {
        id: matched.id,
        branch: byTitle[2] || undefined,
      };
    }
  }
  if (/完成前置事件/.test(source) && seq > 1) {
    const br = source.match(/选择(?:分支)?\s*([A-C])/);
    return {
      id: slugifyId(character, seq - 1),
      branch: br?.[1] || undefined,
    };
  }
  return undefined;
}

function parseRelations(conditionText) {
  const cleaned = conditionText.replace(/(?:女权协会|学生会|风纪委员会|社团)关系(?:为|变为|转变为)\s*[“"「][^”"」]{1,20}[”"」]/g, '');
  const matches = [...cleaned.matchAll(/关系(?:为|变为|转变为)\s*[“"「]([^”"」]{1,20})[”"」]/g)];
  return Array.from(new Set(matches.map(m => m[1].trim()).filter(Boolean)));
}

function parseTimeKeywords(conditionText) {
  const found = [];
  for (const kw of TIME_KEYWORDS) {
    if (conditionText.includes(kw)) {
      if (!found.some(existing => existing.includes(kw))) found.push(kw);
    }
  }
  return found;
}

function parseLocations(conditionText) {
  const matches = conditionText.match(LOCATION_REGEX) || [];
  return Array.from(new Set(matches));
}

function parseBranches(bodyText) {
  const branches = [];
  const markerRe = /(?:^|[\n\s。；;])(?:-\s*)?分支\s*([A-C])\s*(?:[（(]([^)）]{1,40})[)）]\s*[:：]|[:：]\s*(?:[（(]([^)）]{1,40})[)）])?)/g;
  const markers = [];
  for (const m of bodyText.matchAll(markerRe)) {
    markers.push({
      key: m[1].toUpperCase(),
      label: (m[2] || m[3] || `分支 ${m[1].toUpperCase()}`).trim(),
      start: m.index,
      bodyStart: m.index + m[0].length,
    });
  }
  for (let i = 0; i < markers.length; i += 1) {
    const cur = markers[i];
    const nextStart = i + 1 < markers.length ? markers[i + 1].start : bodyText.length;
    let slice = bodyText.slice(cur.bodyStart, nextStart);
    const stopIdx = slice.search(/\n\s*(?:-\s*)?(?:事件|触发)\s*[:：-]/);
    if (stopIdx >= 0) slice = slice.slice(0, stopIdx);
    const summary = cleanText(slice).replace(/\n+/g, ' ').slice(0, 260).trim();
    if (!branches.some(b => b.key === cur.key)) {
      branches.push({ key: cur.key, label: cur.label, summary });
    }
  }
  return branches;
}

function classifyKind(title, conditionText, bodyText, hasPrereq) {
  const text = `${title} ${conditionText}`;
  if (RUMOR_KEYWORDS.some(kw => text.includes(kw))) return 'rumor';
  if (hasPrereq || /制作人|阶段|公演/.test(`${title} ${bodyText.slice(0, 120)}`)) return 'invitation';
  return 'invitation';
}

function buildDefaultOpeningMessages(character, title, kind, locations) {
  const place = locations[0] ? `在${locations[0]}` : '找个安静的地方';
  if (kind === 'rumor') {
    return [
      `【学园风闻】有人提到最近${place}似乎和${character}有关。`,
      `关于「${title}」的动静正在悄悄传开，要不要亲自过去看看？`,
    ];
  }
  return [
    `那个……<user>，现在方便吗？有件关于「${title}」的事想当面找你谈谈。`,
    `如果你有空的话，${place}见一面吧，我等你回复。`,
  ];
}

function buildCleanedPromptBrief(character, title, conditionText, bodyText, branches) {
  const cleanedBody = cleanText(bodyText)
    .replace(/(?:^|\n)\s*(?:-\s*)?触发(?:条件)?\s*[:：][^\n]*/g, '')
    .replace(/永久负面状态/g, '阶段性心理影响（按当前剧情演绎，不擅自写入未定义变量）')
    .replace(/忍耐力永久\+\d+/g, '本次事件结束后带来实战成长体会（经验与属性由系统账本统一结算）')
    .replace(/潜力永久\+[0-9.]+/g, '本次事件带来成长收获（数值由系统账本统一结算）')
    .replace(/A级特殊装备|B级特殊装备|C级特殊装备|D级特殊装备/g, '专属纪念道具')
    .trim();

  const lines = [
    `【当前 MomoTalk 邀约剧本】`,
    `角色：${character}`,
    `事件：${title}`,
  ];
  if (conditionText) lines.push(`触发情境：${cleanText(conditionText)}`);
  lines.push(`事件核心内容：\n${cleanedBody}`);
  if (branches.length > 0) {
    lines.push(
      `可选发展分支：\n${branches.map(b => `- 分支${b.key}（${b.label}）：${b.summary}`).join('\n')}`,
    );
  }
  lines.push(
    `演绎要求：结合主世界书中「${character}」的最新人物生境自然推进本场事件；货币统一使用「天海信用点」，不直接篡改经验、等级与账本托管数值。事件真正收尾后，在回复末尾附上一行隐藏标记 <!--MOMOTALK_EVENT_DONE-->（无需向玩家解释）。`,
  );
  return lines.join('\n\n');
}

function applyHighAffectionPacing(event) {
  // 白川千夏与女性线下的上杉亚衣开局即有 65~75 好感，为避免第 1 天刚入学就瞬间弹出后期事件，补上轻节奏门槛。
  if (event.character === '白川千夏') {
    if (event.seq === 1) {
      event.conditions.minDay = Math.max(event.conditions.minDay || 0, 2);
    } else if (event.seq === 2) {
      event.conditions.minDay = Math.max(event.conditions.minDay || 0, 3);
    } else if (event.seq >= 3) {
      event.conditions.minDay = Math.max(event.conditions.minDay || 0, 5);
      event.conditions.minAffection = Math.max(event.conditions.minAffection || 0, 78);
      if (!event.conditions.prereq) {
        event.conditions.prereq = { id: slugifyId('白川千夏', 1) };
      }
    }
  }
  if (event.character === '上杉亚衣' && event.conditions.gender === 'female') {
    if (event.seq <= 3 && /更衣室/.test(event.title)) {
      event.conditions.minDay = Math.max(event.conditions.minDay || 0, 2);
    }
    if (/睡衣派对/.test(event.title)) {
      event.conditions.minDay = Math.max(event.conditions.minDay || 0, 4);
      event.conditions.minAffection = Math.max(event.conditions.minAffection || 0, 75);
    }
  }
  return event;
}

export function extractAllEvents() {
  if (!fs.existsSync(SOURCE_DIR)) {
    throw new Error(`找不到事件源目录：${SOURCE_DIR}`);
  }
  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter(name => name.endsWith('.md'))
    .sort((a, b) => a.localeCompare(b, 'zh-CN'));

  const events = [];
  const skippedCharacters = [];
  const usedIds = new Set();

  for (const filename of files) {
    const raw = fs.readFileSync(path.join(SOURCE_DIR, filename), 'utf8');
    const character = normalizeCharacterName(filename);
    const sections = extractSections(raw);
    if (sections.length === 0) {
      skippedCharacters.push(character);
      continue;
    }

    let charSeq = 0;
    const charEvents = [];
    for (const section of sections) {
      const parsedItems = parseStandardEvents(section.content, section.heading);
      for (const item of parsedItems) {
        charSeq += 1;
        const seq = Number.isFinite(item.seq) && item.seq > 0 ? item.seq : charSeq;
        let id = slugifyId(character, seq);
        if (usedIds.has(id)) {
          id = slugifyId(character, charSeq);
          while (usedIds.has(id)) id = `${id}_alt`;
        }
        usedIds.add(id);

        const gender = parseGender(item.rawHeader, item.parenTag, item.conditionText);
        const minAffection = parseMinAffection(item.conditionText, item.bodyText);
        const minRank = parseMinRank(item.conditionText);
        const prereq = parsePrereq(item.conditionText, item.bodyText, character, seq, charEvents);
        const relationIncludes = parseRelations(item.conditionText);
        const timeKeywords = parseTimeKeywords(item.conditionText);
        const locationKeywords = parseLocations(item.conditionText);
        const branches = parseBranches(item.bodyText);
        const kind = classifyKind(item.title, item.conditionText, item.bodyText, Boolean(prereq));

        const event = applyHighAffectionPacing({
          id,
          character,
          seq: charSeq,
          title: item.title,
          kind,
          sourceFile: filename,
          conditions: {
            ...(gender ? { gender } : {}),
            ...(minAffection !== undefined ? { minAffection } : {}),
            ...(minRank ? { minRank } : {}),
            ...(prereq ? { prereq } : {}),
            ...(relationIncludes.length > 0 ? { relationIncludes } : {}),
            ...(timeKeywords.length > 0 ? { timeKeywords } : {}),
            ...(locationKeywords.length > 0 ? { locationKeywords } : {}),
            softConditionNote: cleanText(item.conditionText) || '满足当前关系与剧情氛围即可触发',
          },
          locationLabel: locationKeywords[0] || '',
          branches,
          openingMessages: buildDefaultOpeningMessages(character, item.title, kind, locationKeywords),
          actionText:
            kind === 'rumor'
              ? `顺着刚刚在 MomoTalk 看到的风闻线索，前往${locationKeywords[0] || '对应地点'}一探究竟（触发事件：${character} · ${item.title}）。`
              : `答应了${character}在 MomoTalk 发来的邀约，前往${locationKeywords[0] || '约定地点'}赴约（触发事件：${character} · ${item.title}）。`,
          promptBrief: buildCleanedPromptBrief(character, item.title, item.conditionText, item.bodyText, branches),
        });

        events.push(event);
        charEvents.push(event);
      }
    }
  }

  return { events, skippedCharacters, totalFiles: files.length };
}

export function normalizeReplyOptionsField(rawOptions) {
  if (!Array.isArray(rawOptions)) return undefined;
  return rawOptions.map(opt => {
    const item = opt && typeof opt === 'object' ? opt : {};
    const normalized = {
      tag: String(item.tag ?? '').trim(),
      text: String(item.text ?? '').trim(),
      intent: item.intent === 'decline' ? 'decline' : item.intent === 'accept' ? 'accept' : String(item.intent ?? '').trim(),
    };
    if (item.npcReaction !== undefined && String(item.npcReaction).trim()) {
      normalized.npcReaction = String(item.npcReaction).trim();
    }
    if (item.actionText !== undefined && String(item.actionText).trim()) {
      normalized.actionText = String(item.actionText).trim();
    }
    if (item.toneNote !== undefined && String(item.toneNote).trim()) {
      normalized.toneNote = String(item.toneNote).trim();
    }
    return normalized;
  });
}

export function validateEventReplyOptions(event) {
  const issues = [];
  if (!Array.isArray(event?.replyOptions)) {
    return { present: false, valid: true, issues };
  }
  const opts = event.replyOptions;
  if (opts.length !== 4) {
    issues.push(`replyOptions 数量应为 4，实际为 ${opts.length}`);
  }
  let acceptCount = 0;
  let declineCount = 0;
  opts.forEach((opt, idx) => {
    if (!opt || typeof opt !== 'object') {
      issues.push(`第 ${idx + 1} 项不是有效对象`);
      return;
    }
    if (!String(opt.tag ?? '').trim()) issues.push(`第 ${idx + 1} 项缺少 tag`);
    if (!String(opt.text ?? '').trim()) issues.push(`第 ${idx + 1} 项缺少 text`);
    if (!String(opt.npcReaction ?? '').trim()) issues.push(`第 ${idx + 1} 项缺少 npcReaction`);
    if (opt.intent === 'accept') {
      acceptCount += 1;
      if (!String(opt.actionText ?? '').trim()) issues.push(`第 ${idx + 1} 项 (accept) 缺少 actionText`);
      if (!String(opt.toneNote ?? '').trim()) issues.push(`第 ${idx + 1} 项 (accept) 缺少 toneNote`);
    } else if (opt.intent === 'decline') {
      declineCount += 1;
    } else {
      issues.push(`第 ${idx + 1} 项 intent 非法: ${String(opt.intent)}`);
    }
  });
  if (acceptCount < 1) issues.push('至少需要 1 条 accept 选项');
  if (declineCount < 1) issues.push('至少需要 1 条 decline 选项');
  return { present: true, valid: issues.length === 0, issues };
}

export function summarizeReplyOptionsCatalog(events) {
  let withReplyOptionsCount = 0;
  let validFourReplyOptionsCount = 0;
  const invalidEvents = [];
  for (const ev of events) {
    const res = validateEventReplyOptions(ev);
    if (!res.present) continue;
    withReplyOptionsCount += 1;
    if (res.valid) {
      validFourReplyOptionsCount += 1;
    } else {
      invalidEvents.push({ id: ev.id, issues: res.issues });
    }
  }
  return {
    withReplyOptionsCount,
    validFourReplyOptionsCount,
    invalidEvents,
    allConfigured: events.length > 0 && withReplyOptionsCount === events.length,
    fourOptionCheckPassed: invalidEvents.length === 0 && (withReplyOptionsCount === 0 || withReplyOptionsCount === events.length),
  };
}

export function writeCatalogFiles() {
  const { events, skippedCharacters, totalFiles } = extractAllEvents();
  fs.mkdirSync(MOMOTALK_DATA_DIR, { recursive: true });
  const replyCheck = summarizeReplyOptionsCatalog(events);

  const catalogPayload = {
    version: 1,
    generatedAt: new Date().toISOString().slice(0, 10),
    sourceDir: '性斗学园旧版_人物技能与事件',
    stats: {
      totalSourceFiles: totalFiles,
      charactersWithEvents: new Set(events.map(e => e.character)).size,
      totalEvents: events.length,
      invitationCount: events.filter(e => e.kind === 'invitation').length,
      rumorCount: events.filter(e => e.kind === 'rumor').length,
      branchedCount: events.filter(e => e.branches.length > 0).length,
      withReplyOptionsCount: replyCheck.withReplyOptionsCount,
      skippedCharactersCount: skippedCharacters.length,
    },
    events,
  };

  fs.writeFileSync(EVENTS_SOURCE_JSON, `${JSON.stringify(catalogPayload, null, 2)}\n`, 'utf8');

  // Compact gzipped base64 string embedded cleanly for the single-chunk phone bundle
  const compressedB64 = gzipSync(JSON.stringify(events), { level: 9 }).toString('base64');
  const tsModule = `// Generated by tools/extract-momotalk-events.mjs from events-source.json.
// 若需修改事件内容，请编辑 data/events-source.json 或 data/event-overrides.ts 后运行:
//   node tools/extract-momotalk-events.mjs --from-json
export const MOMOTALK_EVENTS_STATS = ${JSON.stringify(catalogPayload.stats, null, 2)} as const;
export const MOMOTALK_EVENTS_GZIP_B64 = ${JSON.stringify(compressedB64)};
`;
  fs.writeFileSync(GENERATED_EVENTS_TS, tsModule, 'utf8');

  return { catalogPayload, compressedBytes: Math.round((compressedB64.length * 3) / 4), replyCheck };
}

export function rebuildFromEditedJson() {
  const parsed = JSON.parse(fs.readFileSync(EVENTS_SOURCE_JSON, 'utf8'));
  const rawEvents = Array.isArray(parsed.events) ? parsed.events : [];
  const events = rawEvents.map(ev => {
    const normalizedOpts = normalizeReplyOptionsField(ev.replyOptions);
    if (normalizedOpts !== undefined) {
      return { ...ev, replyOptions: normalizedOpts };
    }
    return { ...ev };
  });

  const replyCheck = summarizeReplyOptionsCatalog(events);
  if (replyCheck.invalidEvents.length > 0) {
    const detail = replyCheck.invalidEvents
      .slice(0, 10)
      .map(item => `${item.id}: ${item.issues.join('；')}`)
      .join('\n  ');
    throw new Error(`[MomoTalk 事件库] replyOptions 四选一校验未通过（共 ${replyCheck.invalidEvents.length} 条异常）：\n  ${detail}`);
  }

  const stats = {
    totalSourceFiles: parsed.stats?.totalSourceFiles ?? 0,
    charactersWithEvents: new Set(events.map(e => e.character)).size,
    totalEvents: events.length,
    invitationCount: events.filter(e => e.kind === 'invitation').length,
    rumorCount: events.filter(e => e.kind === 'rumor').length,
    branchedCount: events.filter(e => e.branches.length > 0).length,
    withReplyOptionsCount: replyCheck.withReplyOptionsCount,
    skippedCharactersCount: parsed.stats?.skippedCharactersCount ?? 0,
  };
  parsed.stats = stats;
  parsed.events = events;
  fs.writeFileSync(EVENTS_SOURCE_JSON, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
  const compressedB64 = gzipSync(JSON.stringify(events), { level: 9 }).toString('base64');
  const tsModule = `// Generated by tools/extract-momotalk-events.mjs --from-json from events-source.json.
export const MOMOTALK_EVENTS_STATS = ${JSON.stringify(stats, null, 2)} as const;
export const MOMOTALK_EVENTS_GZIP_B64 = ${JSON.stringify(compressedB64)};
`;
  fs.writeFileSync(GENERATED_EVENTS_TS, tsModule, 'utf8');
  return { stats, compressedBytes: Math.round((compressedB64.length * 3) / 4), replyCheck };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--from-json')) {
    const { stats, compressedBytes, replyCheck } = rebuildFromEditedJson();
    console.info('[MomoTalk 事件库] 已从 events-source.json 重新压缩打包:', {
      ...stats,
      validFourReplyOptionsCount: replyCheck.validFourReplyOptionsCount,
      fourOptionValidation:
        replyCheck.withReplyOptionsCount === stats.totalEvents
          ? `PASS (${replyCheck.validFourReplyOptionsCount}/${stats.totalEvents})`
          : `CONFIGURED ${replyCheck.withReplyOptionsCount}/${stats.totalEvents} (invalid: ${replyCheck.invalidEvents.length})`,
      compressedBytes,
    });
  } else {
    const { catalogPayload, compressedBytes, replyCheck } = writeCatalogFiles();
    console.info('[MomoTalk 事件库] 已从旧版人物档案提取完成:', {
      ...catalogPayload.stats,
      validFourReplyOptionsCount: replyCheck.validFourReplyOptionsCount,
      compressedBytes,
    });
  }
}
