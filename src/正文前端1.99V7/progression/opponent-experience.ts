import {
  EXPERIENCE_CURVE_VERSION,
  EXPERIENCE_STATE_KEY,
  getExperienceGainMultiplier,
  getLevelFromExperience,
  grantExperience,
  settleExperience,
  type ExperienceData,
  type ExperienceState,
} from './experience';
import { getAmamiState, readAmamiState } from '../state/model';

/** 复战经验为首胜经验的 30%，按 5 的倍数四舍五入。 */
export const REPEAT_VICTORY_EXPERIENCE_RATIO = 0.3;

export interface OpponentExperienceEntry {
  /** 规范对手名（与战斗数据库主 key 一致） */
  readonly name: string;
  /** 静态设计等级（不随动态补正缩放） */
  readonly level: number;
  /** 战斗力参考值（多阶段角色取终战参考值） */
  readonly power: number;
  /** 所属班级或校内势力 */
  readonly faction: string;
  /** 本聊天首次击败获得的基础经验 */
  readonly firstWinXp: number;
  /** 重复击败获得的基础经验（首胜的 30%，取 5 的倍数） */
  readonly repeatXp: number;
  /** 兼容的简称、本名或形态别名 */
  readonly aliases?: readonly string[];
  /** 特殊说明（如多阶段真身） */
  readonly note?: string;
}

export interface OpponentVictoryExperiencePreview {
  readonly entry: OpponentExperienceEntry;
  readonly isFirstWin: boolean;
  readonly baseExperience: number;
  readonly effectiveExperience: number;
}

export interface OpponentVictoryExperienceResult {
  readonly entry: OpponentExperienceEntry | null;
  readonly granted: boolean;
  readonly isFirstWin: boolean;
  readonly baseExperience: number;
  readonly actualExperience: number;
  readonly multiplier: number;
  readonly levelsGained: number;
  readonly levelAfter: number;
  readonly goldEarned: number;
  readonly requiresInitialization?: boolean;
}

export function calculateRepeatVictoryExperience(firstWinXp: number): number {
  return Math.max(5, Math.round((firstWinXp * REPEAT_VICTORY_EXPERIENCE_RATIO) / 5) * 5);
}

interface OpponentExperienceSeed {
  readonly name: string;
  readonly level: number;
  readonly power: number;
  readonly faction: string;
  readonly firstWinXp: number;
  readonly aliases?: readonly string[];
  readonly note?: string;
}

const RAW_CAMPUS_OPPONENT_EXPERIENCE: readonly OpponentExperienceSeed[] = [
  // Lv 10-19 (3人, 小计 330 XP)
  { name: '佐藤幸子', level: 10, power: 75, faction: '一年级D班', firstWinXp: 100 },
  { name: '铃木惠美', level: 15, power: 82, faction: '一年级D班', firstWinXp: 110, aliases: ['铃木', '惠美'] },
  { name: '犬饲真子', level: 18, power: 153, faction: '一年级C班', firstWinXp: 120, aliases: ['犬饲', '真子'] },

  // Lv 20-29 (7人, 小计 1,010 XP)
  { name: '米莉', level: 20, power: 170, faction: '一年级D班', firstWinXp: 130, aliases: ['啦啦队'] },
  { name: '猫宫宁宁', level: 20, power: 196, faction: '一年级C班', firstWinXp: 135, aliases: ['猫宫', '宁宁'] },
  { name: '小鸟游雏子', level: 22, power: 211, faction: '一年级C班', firstWinXp: 140, aliases: ['小鸟游', '雏子'] },
  {
    name: '娜塔莎斯迈尔',
    level: 24,
    power: 220,
    faction: '一年级D班',
    firstWinXp: 145,
    aliases: ['娜塔莎', '斯迈尔'],
  },
  { name: '李强', level: 25, power: 180, faction: '男性自保联盟', firstWinXp: 145 },
  { name: '娜拉', level: 27, power: 245, faction: '一年级C班', firstWinXp: 155 },
  { name: '樱井结衣', level: 28, power: 246, faction: '服务中心', firstWinXp: 160, aliases: ['樱井'] },

  // Lv 30-39 (10人, 小计 1,875 XP)
  { name: '田中勇', level: 30, power: 227, faction: '男性自保联盟', firstWinXp: 165 },
  { name: '星野光', level: 30, power: 267, faction: '一年级B班', firstWinXp: 170, aliases: ['星野'] },
  {
    name: '阿米莉亚安斯华斯',
    level: 30,
    power: 279,
    faction: '服务中心',
    firstWinXp: 175,
    aliases: ['阿米莉亚', '安斯华斯', '艾米莉亚', '艾米莉亚安斯华斯'],
  },
  { name: '桃乃爱', level: 30, power: 370, faction: '独立势力', firstWinXp: 195, aliases: ['桃乃'] },
  { name: '上杉亚衣', level: 32, power: 272, faction: '独立势力', firstWinXp: 180, aliases: ['上杉', '亚衣'] },
  {
    name: '伊尼亚德瓦卢瓦',
    level: 33,
    power: 310,
    faction: '一年级C班',
    firstWinXp: 185,
    aliases: ['伊尼亚', '德瓦卢瓦'],
  },
  { name: '早坂蕾娜', level: 36, power: 327, faction: '一年级B班', firstWinXp: 195, aliases: ['早坂', '蕾娜'] },
  {
    name: '克里奥佩特拉七世',
    level: 37,
    power: 344,
    faction: '一年级B班',
    firstWinXp: 200,
    aliases: ['克里奥', '佩特拉', '七世', '克里奥佩特拉'],
  },
  { name: '望月静', level: 38, power: 342, faction: '一年级B班', firstWinXp: 205, aliases: ['望月'] },
  { name: '蓝原结衣', level: 38, power: 349, faction: '一年级A班', firstWinXp: 205, aliases: ['蓝原'] },

  // Lv 40-49 (10人, 小计 2,370 XP)
  { name: '白川千夏', level: 40, power: 430, faction: '女权协会', firstWinXp: 215, aliases: ['白川', '千夏'] },
  { name: '赤城朱音', level: 40, power: 445, faction: '一年级A班', firstWinXp: 220, aliases: ['赤城', '朱音'] },
  { name: '橘美玲', level: 40, power: 450, faction: '一年级A班', firstWinXp: 220 },
  { name: '露美', level: 42, power: 450, faction: '艺术社', firstWinXp: 225, aliases: ['摄影部长', '闪光灯下的偷窥狂'] },
  { name: '黑塔小姐', level: 45, power: 450, faction: '研究会', firstWinXp: 235, aliases: ['黑塔'] },
  { name: '水无月澪', level: 45, power: 495, faction: '体育联盟', firstWinXp: 240, aliases: ['水无月'] },
  { name: '九条凛音', level: 45, power: 520, faction: '一年级S班', firstWinXp: 245, aliases: ['九条', '凛音'] },
  { name: '凰天羽', level: 45, power: 485, faction: '一年级A班', firstWinXp: 250, aliases: ['天羽'] },
  {
    name: '索亚伊万诺娃',
    level: 46,
    power: 545,
    faction: '一年级S班',
    firstWinXp: 255,
    aliases: ['索亚', '伊万诺娃'],
  },
  { name: '天宫院抚子', level: 48, power: 580, faction: '一年级S班', firstWinXp: 265, aliases: ['天宫院', '抚子'] },

  // Lv 50-59 (10人, 小计 3,025 XP)
  { name: '辣妹子阳菜', level: 50, power: 380, faction: '一年级A班', firstWinXp: 260, aliases: ['辣妹子', '阳菜'] },
  { name: '风', level: 50, power: 520, faction: '雌堕会', firstWinXp: 275 },
  {
    name: '维斯伊尔',
    level: 50,
    power: 535,
    faction: '艺术社',
    firstWinXp: 280,
    aliases: ['艺术社社长', '冰之绘画圣女'],
  },
  {
    name: '雪莉克里姆希尔德',
    level: 50,
    power: 545,
    faction: '女权协会',
    firstWinXp: 280,
    aliases: ['雪莉', '克里姆', '希尔德'],
  },
  { name: '伊莉雅', level: 50, power: 605, faction: '一年级B班 · 转学生', firstWinXp: 290 },
  { name: '赵婷婷', level: 50, power: 655, faction: '体育联盟', firstWinXp: 310 },
  { name: '森莉花', level: 52, power: 610, faction: '服务中心', firstWinXp: 305 },
  { name: '句星兰熙', level: 55, power: 625, faction: '一年级A班 · 园艺社', firstWinXp: 330 },
  { name: '如月诗乃', level: 55, power: 635, faction: '服务中心', firstWinXp: 335 },
  { name: '伽拉娜', level: 58, power: 660, faction: '艺术社', firstWinXp: 360, aliases: ['雕塑部长', '肉体重塑者'] },

  // Lv 60-69 (12人, 小计 5,260 XP)
  { name: '零', level: 60, power: 1750, faction: '独立势力', firstWinXp: 380 },
  { name: '雪', level: 60, power: 1620, faction: '雌堕会', firstWinXp: 390 },
  { name: '月下香', level: 60, power: 1705, faction: '研究会', firstWinXp: 390, aliases: ['月下'] },
  { name: '佐藤健', level: 60, power: 1785, faction: '教职人员', firstWinXp: 395 },
  { name: '缪斯', level: 60, power: 1230, faction: '艺术社', firstWinXp: 400, aliases: ['声乐部长', '声学魔女'] },
  { name: '墨柒', level: 62, power: 1330, faction: '艺术社', firstWinXp: 420, aliases: ['墨染', '书法部长'] },
  {
    name: '艾丽卡施耐德',
    level: 65,
    power: 1670,
    faction: '女权协会',
    firstWinXp: 450,
    aliases: ['艾丽卡', '施耐德'],
  },
  {
    name: '梅朵',
    level: 65,
    power: 1770,
    faction: '广播社',
    firstWinXp: 455,
    aliases: ['广播社社长', '竞技场解说员'],
  },
  { name: '月城遥', level: 68, power: 1810, faction: '独立势力', firstWinXp: 470, aliases: ['月城'] },
  { name: '莉莉安', level: 68, power: 1750, faction: '教职人员', firstWinXp: 490 },
  { name: '美咲绫', level: 68, power: 1660, faction: '独立势力', firstWinXp: 505, aliases: ['美咲'] },
  { name: '安琪', level: 69, power: 1655, faction: '独立势力', firstWinXp: 515 },

  // Lv 70-79 (19人, 小计 12,600 XP)
  { name: '中岛诗织', level: 70, power: 1720, faction: '研究会', firstWinXp: 530, aliases: ['中岛', '诗织'] },
  {
    name: '安娜科兹洛娃',
    level: 70,
    power: 1695,
    faction: '体育联盟',
    firstWinXp: 540,
    aliases: ['安娜', '科兹洛娃'],
  },
  { name: '蝶', level: 70, power: 1860, faction: '雌堕会', firstWinXp: 545 },
  {
    name: '艾米丽威廉姆斯',
    level: 70,
    power: 1760,
    faction: 'BF社',
    firstWinXp: 545,
    aliases: ['艾米丽', '威廉姆斯'],
  },
  { name: '芙莲', level: 70, power: 1590, faction: '教职人员', firstWinXp: 555, aliases: ['精灵老师', '森林的腐蚀者'] },
  { name: '索菲亚', level: 70, power: 1780, faction: '教职人员', firstWinXp: 565 },
  { name: '樱岛麻衣', level: 70, power: 1800, faction: '地下联盟', firstWinXp: 565, aliases: ['樱岛', '麻衣'] },
  { name: '神崎凛', level: 72, power: 1710, faction: '学生会', firstWinXp: 610, aliases: ['神崎'] },
  { name: '铃音', level: 72, power: 1820, faction: '独立势力', firstWinXp: 615, aliases: ['灵音'] },
  { name: '花火', level: 72, power: 1545, faction: '一年级A班 · 转学生', firstWinXp: 620 },
  {
    name: '维多利亚戈德温',
    level: 73,
    power: 1795,
    faction: '女权协会',
    firstWinXp: 650,
    aliases: ['维多利亚', '戈德温'],
  },
  { name: '李小云', level: 75, power: 1785, faction: '体育联盟', firstWinXp: 680 },
  { name: '角楯花凛', level: 75, power: 1860, faction: '独立势力', firstWinXp: 710, aliases: ['角楯', '花凛'] },
  { name: '风音', level: 75, power: 1840, faction: '独立势力', firstWinXp: 725 },
  { name: '莎拉斯通', level: 75, power: 1855, faction: '女权协会', firstWinXp: 725, aliases: ['莎拉', '斯通'] },
  {
    name: '山田花子',
    level: 75,
    power: 1510,
    faction: '一年级D班',
    firstWinXp: 850,
    aliases: ['西园寺辉夜', '山田花子_解放', '西园寺辉夜解放', '西园寺辉夜（解放形态）', '辉夜'],
    note: '真身西园寺辉夜（仅击败真身发放，伪装逃脱不发放）',
  },
  {
    name: '弗洛拉梅斯梅尔',
    level: 78,
    power: 1735,
    faction: '教职人员',
    firstWinXp: 840,
    aliases: ['弗洛拉', '梅斯梅尔'],
  },
  { name: '维纳斯', level: 78, power: 1860, faction: '教职人员', firstWinXp: 860 },
  { name: '潘多拉小姐', level: 78, power: 1700, faction: '地下联盟', firstWinXp: 870, aliases: ['潘多拉'] },

  // Lv 80-90 (6人, 小计 8,700 XP; 全校 77 人总计 35,170 XP)
  { name: '布伦希尔德', level: 80, power: 1510, faction: '教职人员', firstWinXp: 1050, aliases: ['布伦', '女武神'] },
  {
    name: '克劳迪娅威斯特',
    level: 82,
    power: 1800,
    faction: '研究会',
    firstWinXp: 1200,
    aliases: ['克劳迪娅', '威斯特'],
  },
  { name: '白石响子', level: 85, power: 1990, faction: '教职人员', firstWinXp: 1450, aliases: ['白石', '响子'] },
  {
    name: '露娜拉克缇丝',
    level: 85,
    power: 1700,
    faction: '地下联盟',
    firstWinXp: 1450,
    aliases: ['露娜', '拉克缇丝'],
  },
  { name: '明日香', level: 88, power: 1880, faction: 'BF社', firstWinXp: 1650 },
  { name: '绫濑川', level: 90, power: 1870, faction: '教职人员', firstWinXp: 1900 },
];

export const OPPONENT_EXPERIENCE_LIST: readonly OpponentExperienceEntry[] = Object.freeze(
  RAW_CAMPUS_OPPONENT_EXPERIENCE.map(seed =>
    Object.freeze({
      ...seed,
      repeatXp: calculateRepeatVictoryExperience(seed.firstWinXp),
    }),
  ),
);

/** 明确不进入本经验映射表的特殊对手、伪装形态、顶点 Boss 与七宗罪 Boss。 */
export const EXCLUDED_OPPONENT_NAMES: readonly string[] = Object.freeze([
  // 伪装逃脱阶段
  '山田花子_伪装',
  '山田花子伪装',
  '花子伪装',
  // 顶点与特殊角色
  '响木天音',
  '塞拉斯芙妮亚奥尔特',
  '塞拉斯芙妮亚',
  '艾琳海德',
  '爱丽丝温特',
  '爱丽丝',
  '温特',
  '伊甸阿斯莫德',
  '伊甸',
  '阿斯莫德',
  '加藤鹰',
  '加藤',
  // 七宗罪 Boss
  '薇丝佩菈',
  'Vespera',
  '艾格妮丝',
  '沐芯兰',
  '沐芯兰_1',
  '沐芯兰_2',
  '沐芯兰_3',
  '茉莉',
  '克莉丝汀',
  '克莉丝汀_1',
  '克莉丝汀_2',
  '黑崎晴雯',
  '伊丽莎白夜羽',
  '伊丽莎白',
  '伊甸芙宁',
  '芙宁',
]);

function normalizeOpponentKey(raw: string): string {
  return String(raw ?? '')
    .trim()
    .replace(/[\s·・‧•]/g, '')
    .toLowerCase();
}

const EXCLUDED_KEY_SET = new Set<string>(EXCLUDED_OPPONENT_NAMES.map(normalizeOpponentKey));
const OPPONENT_LOOKUP = new Map<string, OpponentExperienceEntry>();

for (const entry of OPPONENT_EXPERIENCE_LIST) {
  OPPONENT_LOOKUP.set(normalizeOpponentKey(entry.name), entry);
  for (const alias of entry.aliases ?? []) {
    OPPONENT_LOOKUP.set(normalizeOpponentKey(alias), entry);
  }
}

/**
 * 解析对手的校内胜场经验配置。
 * 仅对已登记的 77 名校内可选对手返回配置，排除顶点/七罪/外校/副本与山田花子伪装形态。
 */
export function resolveOpponentExperienceEntry(enemyName: string | undefined | null): OpponentExperienceEntry | null {
  if (!enemyName) return null;
  const directKey = normalizeOpponentKey(enemyName);
  if (!directKey || EXCLUDED_KEY_SET.has(directKey)) return null;

  const directHit = OPPONENT_LOOKUP.get(directKey);
  if (directHit) return directHit;

  const strippedStage = directKey
    .replace(/_\d+$/g, '')
    .replace(/[（(][^）)]*[）)]$/g, '');
  if (!strippedStage || EXCLUDED_KEY_SET.has(strippedStage)) return null;

  return OPPONENT_LOOKUP.get(strippedStage) ?? null;
}

function readExperienceState(data?: ExperienceData): ExperienceState | undefined {
  const state = readAmamiState(data)?.[EXPERIENCE_STATE_KEY];
  return state?.version === EXPERIENCE_CURVE_VERSION ? state : undefined;
}

export function getFirstWinOpponents(data?: ExperienceData): readonly string[] {
  return readExperienceState(data)?.firstWinOpponents ?? [];
}

export function hasDefeatedOpponentFirstWin(data: ExperienceData | undefined, enemyName: string): boolean {
  const entry = resolveOpponentExperienceEntry(enemyName);
  if (!entry) return false;
  return getFirstWinOpponents(data).includes(entry.name);
}

/** 预览击败该对手预计可获得的经验（支持结合当前存档判断是否首胜与天赋倍率）。 */
export function previewOpponentVictoryExperience(
  enemyName: string,
  data?: ExperienceData,
): OpponentVictoryExperiencePreview | null {
  const entry = resolveOpponentExperienceEntry(enemyName);
  if (!entry) return null;
  const isFirstWin = data ? !hasDefeatedOpponentFirstWin(data, entry.name) : true;
  const baseExperience = isFirstWin ? entry.firstWinXp : entry.repeatXp;
  const multiplier = data ? getExperienceGainMultiplier(data) : 1;
  return {
    entry,
    isFirstWin,
    baseExperience,
    effectiveExperience: Math.round(baseExperience * multiplier * 100) / 100,
  };
}

/**
 * 结算击败校内可选对手的经验奖励：
 * - 首胜按映射表全额发放，并把规范名记入经验账本 firstWinOpponents（随 V2 账本删楼/切 swipe 自动回退）；
 * - 复战按 30% 发放；
 * - 统一走 grantExperience，自动应用「经验丰富 ×1.25」天赋与满级溢出 1 XP = 200 CP 折算。
 */
export function grantOpponentVictoryExperience(
  data: ExperienceData,
  enemyName: string,
): OpponentVictoryExperienceResult {
  const entry = resolveOpponentExperienceEntry(enemyName);
  if (!entry) {
    return {
      entry: null,
      granted: false,
      isFirstWin: false,
      baseExperience: 0,
      actualExperience: 0,
      multiplier: 1,
      levelsGained: 0,
      levelAfter: Number(data?.stat_data?.角色基础?._等级 ?? 1) || 1,
      goldEarned: 0,
    };
  }

  const prepared = settleExperience(data);
  const state = readExperienceState(data);
  if (!state) {
    return {
      entry,
      granted: false,
      isFirstWin: false,
      baseExperience: 0,
      actualExperience: 0,
      multiplier: 1,
      levelsGained: 0,
      levelAfter: Number(data?.stat_data?.角色基础?._等级 ?? 1) || 1,
      goldEarned: 0,
      requiresInitialization: prepared.requiresInitialization ?? true,
    };
  }

  const existing = state.firstWinOpponents ?? [];
  const isFirstWin = !existing.includes(entry.name);
  const baseExperience = isFirstWin ? entry.firstWinXp : entry.repeatXp;
  const multiplier = getExperienceGainMultiplier(data);
  const actualExperience = Math.round(baseExperience * multiplier * 100) / 100;

  if (isFirstWin) {
    const nextFirstWins = [...existing, entry.name].sort();
    getAmamiState(data)[EXPERIENCE_STATE_KEY] = {
      ...state,
      firstWinOpponents: nextFirstWins,
    };
  }

  const settlement = grantExperience(data, baseExperience, prepared);
  const latestState = readExperienceState(data);
  const levelAfter = latestState
    ? getLevelFromExperience(latestState.settledExperience)
    : Number(data?.stat_data?.角色基础?._等级 ?? 1) || 1;

  return {
    entry,
    granted: true,
    isFirstWin,
    baseExperience,
    actualExperience,
    multiplier,
    levelsGained: settlement.levelsGained,
    levelAfter,
    goldEarned: settlement.goldEarned,
  };
}
