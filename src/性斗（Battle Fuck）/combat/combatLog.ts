import type { CombatLogEntry } from './types';
import { buildCombatSkillReferenceBlock, type PlayerSkillSummary } from './combatSkillNarration';

export type CombatNarrationOutcome = 'victory' | 'defeat' | 'draw_escape';

const TURN_HEADER_PATTERN = /^---\s*第\s*\d+\s*回合\s*---$/;
const MAX_FULL_TURNS_BEFORE_COMPACT = 12;
const MAX_NARRATION_LOG_CHARS = 2800;

const KEY_EVENT_PATTERNS: ReadonlyArray<RegExp> = [
  /达到高潮|达到快感上限|高潮次数/,
  /【阶段切换】|【离座亲征】|【逆鳞解放】|【龙渊倒灌】|【驱魔|【伊甸|【艾格妮丝|【伊丽莎白|【黑崎晴雯/,
  /发动装备技|发动变身|发动奥义|魔装显现|魔装解体|塞蕾娜克西娅|月影剑魔力斩击|耀变体究极星爆|【净心】|【七宗罪】|【七美德】|【驱魔净化】|【首胜经验】|【复战经验】|【等级提升】|获得道具：/,
  /先行撤离|逃离了战场|选择了投降|不能逃跑|败北|胜利|崩溃|不屈/,
];

function isKeyNarrationEvent(message: string): boolean {
  return KEY_EVENT_PATTERNS.some(pattern => pattern.test(message));
}

export function shouldKeepNarrationLog(log: CombatLogEntry): boolean {
  if (log.narrationKeep === true) return true;
  if (log.narrationKeep === false) return false;

  const message = String(log.message || '').trim();
  if (!message) return false;

  // 剔除逐段重复数值噪音（整段结算行与快感伤害行已经覆盖结果）。
  if (message.includes('的快感从') && message.includes('增加到')) return false;
  if (message === '完全闪避了攻击!' || message === '完全闪避了攻击！') return false;
  if (
    message.includes('进入了贤者时间状态') ||
    message.includes('进入虚脱状态') ||
    message.includes('性斗力降低') ||
    message.includes('性斗力提升') ||
    message.includes('忍耐力降低') ||
    message.includes('忍耐力提升') ||
    message.includes('耐力降低') ||
    message.includes('耐力提升')
  ) {
    return false;
  }

  if (TURN_HEADER_PATTERN.test(message)) return true;
  if (isKeyNarrationEvent(message)) return true;
  if ((log.source === 'player' || log.source === 'enemy') && message.includes('使用了')) return true;
  if (message.includes('暴击！') || message.includes('暴击!')) return true;
  if (
    (message.includes('造成') || message.includes('承受')) &&
    (message.includes('快感') || message.includes('伤害'))
  ) {
    return true;
  }
  if (message.includes('闪避了所有攻击') || message.includes('闪避了')) return true;
  if (message.includes('使用了') || message.includes('剩余数量')) return true;
  if (message.includes('挣脱') && (message.includes('成功') || message.includes('失败'))) return true;
  if (message.includes('被束缚了') && message.includes('无法行动')) return true;
  if (message.includes('自慰') || message.includes('上贡') || message.includes('诱惑')) return true;
  if (log.source === 'enemy' && message.startsWith('“') && message.endsWith('”')) return true;

  return false;
}

function formatSingleLogLine(log: CombatLogEntry, playerName: string, enemyName: string): string {
  if (log.source === 'player') return `${playerName}: ${log.message}`;
  if (log.source === 'enemy') return `${enemyName}: ${log.message}`;
  return log.message;
}

interface TurnBucket {
  header: string | null;
  lines: Array<{ text: string; keyEvent: boolean }>;
}

function compactLongTurnBuckets(buckets: TurnBucket[]): string[] {
  const turnBuckets = buckets.filter(bucket => bucket.header !== null);
  const needsCompact =
    turnBuckets.length > MAX_FULL_TURNS_BEFORE_COMPACT ||
    buckets.reduce(
      (sum, b) => sum + (b.header ? b.header.length + 1 : 0) + b.lines.reduce((s, l) => s + l.text.length + 1, 0),
      0,
    ) > MAX_NARRATION_LOG_CHARS;

  if (!needsCompact) {
    const out: string[] = [];
    for (const bucket of buckets) {
      if (bucket.header) out.push(bucket.header);
      for (const line of bucket.lines) out.push(line.text);
    }
    return out;
  }

  // 保留开场段、第 1 回合、最近 5 个回合以及中间回合的关键节点（高潮/Boss转阶段/装备技/撤离/奖品）。
  const recentThreshold = Math.max(1, turnBuckets.length - 5);
  let turnIndex = 0;
  let skippedTurns = 0;
  const out: string[] = [];

  const flushSkipped = () => {
    if (skippedTurns > 0) {
      out.push(`（中间 ${skippedTurns} 个普通拉锯回合已省略常规攻防细节）`);
      skippedTurns = 0;
    }
  };

  for (const bucket of buckets) {
    if (bucket.header === null) {
      flushSkipped();
      for (const line of bucket.lines) out.push(line.text);
      continue;
    }

    const isFirstTurn = turnIndex === 0;
    const isRecentTurn = turnIndex >= recentThreshold;
    turnIndex += 1;

    if (isFirstTurn || isRecentTurn) {
      flushSkipped();
      out.push(bucket.header);
      for (const line of bucket.lines) out.push(line.text);
      continue;
    }

    const keyLines = bucket.lines.filter(line => line.keyEvent);
    if (keyLines.length > 0) {
      flushSkipped();
      out.push(bucket.header);
      for (const line of keyLines) out.push(line.text);
    } else {
      skippedTurns += 1;
    }
  }
  flushSkipped();

  const joined = out.join('\n');
  if (joined.length <= MAX_NARRATION_LOG_CHARS) {
    return out;
  }

  // 超长极限兜底：按行保留头部概要与尾部收官，确保整段战报受控。
  const headLines = out.slice(0, 6);
  const tailLines: string[] = [];
  let budget = MAX_NARRATION_LOG_CHARS - headLines.join('\n').length - 40;
  for (let i = out.length - 1; i >= headLines.length; i -= 1) {
    const line = out[i];
    if (budget - line.length - 1 < 0) break;
    tailLines.unshift(line);
    budget -= line.length + 1;
  }
  return [...headLines, '（中段常规回合日志已自动压缩）', ...tailLines];
}

export function collectCombatLogText(logs: CombatLogEntry[], playerName: string, enemyName: string): string {
  const filteredLogs = logs.filter(shouldKeepNarrationLog);
  const buckets: TurnBucket[] = [{ header: null, lines: [] }];
  let lastTurnHeader: string | null = null;

  for (const log of filteredLogs) {
    const message = String(log.message || '').trim();
    if (log.source !== 'player' && log.source !== 'enemy' && TURN_HEADER_PATTERN.test(message)) {
      if (lastTurnHeader === message) continue;
      lastTurnHeader = message;
      buckets.push({ header: message, lines: [] });
      continue;
    }

    lastTurnHeader = null;
    const text = formatSingleLogLine(log, playerName, enemyName);
    const currentBucket = buckets[buckets.length - 1];
    currentBucket.lines.push({
      text,
      keyEvent: log.narrationKeep === true || isKeyNarrationEvent(message),
    });
  }

  // 清除空回合分隔头（防止出现只有回合头没有有效动作的空段）。
  const nonEmptyBuckets = buckets.filter(bucket => bucket.lines.length > 0);
  return compactLongTurnBuckets(nonEmptyBuckets).join('\n');
}

export function resolveCombatOutcome(params: {
  outcome?: CombatNarrationOutcome;
  isVictory?: boolean;
}): CombatNarrationOutcome {
  if (params.outcome) return params.outcome;
  return params.isVictory ? 'victory' : 'defeat';
}

export type CombatTriggerOrigin = 'manual' | 'choice_e';
import { momentum, decisiveFrame, summaryText, type MatchReport } from './arena39/record';

export interface BuildCombatNarrationPromptParams {
  match?: MatchReport;
  logs: CombatLogEntry[];
  playerName: string;
  enemyName: string;
  canonicalEnemyName?: string;
  playerLevel: number;
  enemyLevel: number;
  enemySpecialty?: string;
  totalTurns: number;
  isVictory?: boolean;
  outcome?: CombatNarrationOutcome;
  cgDescription?: string;
  formatForV199Stage?: boolean;
  origin?: CombatTriggerOrigin;
  wasPresent?: boolean;
  preBattleLocation?: string;
  preBattleTime?: string;
  presentCharacters?: string[];
  challengeNote?: string;
  playerSkills?: ReadonlyArray<PlayerSkillSummary>;
  playerClimaxCount?: number;
  enemyClimaxCount?: number;
}

export function buildBattleMomentumLine(outcome: CombatNarrationOutcome, match?: MatchReport): string {
  const moment = match && decisiveFrame(match);
  return [
    '【战局态势】' + momentum(outcome, match),
    moment ? '【关键一手】' + summaryText(moment) : '',
    ...(match?.speech ?? []).map(s => '【场上对白】' + s.speaker + '　' + s.text),
    match?.stance ? '【战后态度】主角选择「' + match.stance + '」，用接下来的言行表现这一选择。' : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function stripStageSuffix(name: string): string {
  return String(name || '')
    .trim()
    .replace(/_\d+$/g, '')
    .trim();
}

export function buildCombatNarrationPrompt(params: BuildCombatNarrationPromptParams): string {
  const outcome = resolveCombatOutcome(params);
  const rawEnemyName = String(params.enemyName || '对手').trim() || '对手';
  const canonicalEnemyName =
    String(params.canonicalEnemyName || '').trim() || stripStageSuffix(rawEnemyName) || rawEnemyName;
  const combatLogText = collectCombatLogText(params.logs, params.playerName, rawEnemyName);
  const specialtyText = params.enemySpecialty ? `（擅长：${params.enemySpecialty}）` : '';
  const stageAliasNote =
    rawEnemyName !== canonicalEnemyName ? `（日志中的「${rawEnemyName}」即「${canonicalEnemyName}」）` : '';
  const openingText = `战斗开始：玩家「${params.playerName}」Lv.${params.playerLevel} vs 对手「${canonicalEnemyName}」Lv.${params.enemyLevel}${specialtyText}${stageAliasNote}`;

  let resultText = '战败';
  let contextInstruction = '请根据以上性斗过程，生成一段性斗时的剧情描写（被调教场景）';
  if (outcome === 'victory') {
    resultText = '胜利';
    contextInstruction = '请根据以上性斗过程，生成一段性斗时的剧情描写（调教/羞辱场景）';
  } else if (outcome === 'draw_escape') {
    resultText = '平局撤离';
    contextInstruction =
      '对手在不敌之际先行撤离了现场，本场以平局收场。请根据以上交锋过程，生成对峙拉锯与对手仓促脱身撤离的剧情描写，严格承接其逃离现场的事实';
  }

  const trimmedCg = String(params.cgDescription || '').trim();
  const stageOptionTag = '<option>';
  const skillReferenceBlock = buildCombatSkillReferenceBlock({
    canonicalEnemyName,
    playerName: params.playerName,
    logs: params.logs,
    playerSkills: params.playerSkills,
  });
  const momentumLine = buildBattleMomentumLine(outcome, params.match);
  if (params.match?.stopped) {
    return [
      openingText,
      combatLogText,
      momentumLine,
      '本次交锋已中止。沿用中止原因、双方位置和已有对白继续书写。',
      params.formatForV199Stage ? '正文写入 <content>...</content>，末尾给出 <option> 行动选项。' : '',
    ]
      .filter(Boolean)
      .join('\n');
  }
  const tacticalDuelGuide = skillReferenceBlock
    ? '交锋过程请直接当作「性术回战」来写：紧扣上方[招式描写参考]把每一招写活，重点写出起手预判、距离拉扯、拆招解缚、借力反制与一闪而过的战局读心；命中与暴击写出直击要害的感官压迫，闪避与挣脱写出电光火石间看穿破绽的精彩化解，严格按战局态势与胜负决定每招得手还是被反制，把数值与系统词全融进动作画面里。'
    : '交锋过程请直接当作「性术回战」来写：紧扣上方回合日志写出起手预判、距离拉扯、拆招解缚、借力反制与一闪而过的战局读心；命中与暴击写出直击要害的感官压迫，闪避与挣脱写出电光火石间看穿破绽的精彩化解，严格按战局态势与胜负把握主动权，把数值与系统词全融进动作画面里。';

  // 仅手动发起的性斗附带轻量战前背景与约 500/350 字起因承接指令；选项 E 保持原样直接承接前文。
  if (params.origin === 'manual') {
    const presentList = (params.presentCharacters ?? [])
      .map(name => String(name || '').trim())
      .filter(name => Boolean(name) && name !== params.playerName);
    const wasPresent =
      params.wasPresent ??
      (presentList.length > 0 ? presentList.includes(canonicalEnemyName) || presentList.includes(rawEnemyName) : false);
    const bystanders = presentList.filter(name => name !== canonicalEnemyName && name !== rawEnemyName);
    const scenePrefix = [String(params.preBattleTime || '').trim(), String(params.preBattleLocation || '').trim()]
      .filter(Boolean)
      .join(' · ');
    const presentText = presentList.length > 0 ? `（原在场：${presentList.join('、')}）` : '';
    const challengeNote = String(params.challengeNote || '').trim();
    const noteBgSuffix = challengeNote ? `；玩家战前放话/起因：「${challengeNote}」` : '';
    const duelModeBg = wasPresent
      ? `手动向在场的「${canonicalEnemyName}」当面发起性斗`
      : `手动向不在场的「${canonicalEnemyName}」发起线上决斗`;
    const bgLine = `[战前背景] ${scenePrefix ? `${scenePrefix}${presentText}｜` : presentText ? `${presentText}｜` : ''}${duelModeBg}${noteBgSuffix}`;

    const noteIntegrate = challengeNote ? `，并将「${challengeNote}」自然融进开战对话或起因` : '';
    const outcomeSummary =
      outcome === 'victory'
        ? `胜利后的调教余波${challengeNote ? '（并回应战前放话/起因）' : ''}`
        : outcome === 'defeat'
          ? `战败后的被调教余波${challengeNote ? '（并呼应战前放话/起因）' : ''}`
          : `「${canonicalEnemyName}」不敌先行脱身撤离的收尾`;
    const cgClause = outcome !== 'draw_escape' && trimmedCg ? `，并衔接事件：${trimmedCg}` : '';
    const stageClause =
      params.formatForV199Stage === true
        ? `正文写进 <content>...</content> 并在末尾给出承接战后局面的 ${stageOptionTag} 行动选项。`
        : '';

    const openingGuide = wasPresent
      ? `开篇先用约 350 字紧接上一楼画面，写清「${params.playerName}」当面提出性斗${noteIntegrate}与「${canonicalEnemyName}」接战${bystanders.length > 0 ? `（带过同场的${bystanders.join('、')}反应）` : ''}的气氛转折`
      : `开篇先用约 500 字连贯写清「${params.playerName}」从原场景抽身${bystanders.length > 0 ? `（向同场的${bystanders.join('、')}自然道别或脱身）` : ''}、经学园决斗系统向「${canonicalEnemyName}」终端发出约战并碰面交锋的起因${noteIntegrate}`;

    const manualGuidance = `写作要求：${openingGuide}，再按上方日志完整描写性斗过程与${outcomeSummary}${cgClause}，勿用小标题切段。${tacticalDuelGuide}${stageClause}耐力、快感、经验、信用点与背包已由系统结算，变量只更新时间、地点、在场人物与好感。`;

    return [
      `请根据以下战前背景与战斗日志生成${resultText}剧情`,
      bgLine,
      '[战斗日志]',
      openingText,
      combatLogText,
      `共${params.totalTurns}回合。`,
      skillReferenceBlock,
      momentumLine,
      manualGuidance,
    ]
      .filter(Boolean)
      .join('\n');
  }

  const cgText = outcome !== 'draw_escape' && trimmedCg ? `，并在性斗过程后开始以下事件的描写：${trimmedCg}` : '。';

  const stageProtocolInstruction =
    params.formatForV199Stage === true
      ? `\n输出格式要求：请沿用正文标准格式，将完整剧情正文包裹在 <content>...</content> 标签内，并在末尾输出承接战后剧情的 ${stageOptionTag} 行动选项（若角色对话适用台词标记协议，按原协议正常标注）。耐力、快感、经验、信用点与背包已由系统结算，变量只更新时间、地点、在场人物与好感。`
      : '';

  return [
    `请根据以下战斗日志生成${resultText}剧情`,
    '[战斗日志]',
    openingText,
    combatLogText,
    `共${params.totalTurns}回合。`,
    skillReferenceBlock,
    momentumLine,
    `${contextInstruction}${cgText}${tacticalDuelGuide ? `\n${tacticalDuelGuide}` : ''}${stageProtocolInstruction}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function formatCombatAssistantMessage(
  generatedText: string,
  options?: { formatForV199Stage?: boolean },
): string {
  const trimmed = String(generatedText || '').trim();
  if (!trimmed) return '';
  if (options?.formatForV199Stage !== true) {
    return trimmed;
  }

  const hasContentBlock = /<(?:content|maintext)\b[^>]*>[\s\S]*?<\/(?:content|maintext)>/i.test(trimmed);
  if (hasContentBlock) {
    return trimmed;
  }
  return `<content>\n${trimmed}\n</content>`;
}
