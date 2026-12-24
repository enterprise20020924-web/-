/**
 * 性斗学园无界面持久变量维护核心
 *
 * 监听 MVU 变量变化，维护需要持久化的事实：
 * - 快感达到上限时触发高潮与贤者时间
 * - 按累计经验阈值计算等级、升级奖励及满级溢出天海信用点
 * - 段位独立保留，由进阶内容更新
 * - 好感度满时解锁对应角色全部 CG 与头像差分
 * - 角色名规范化、背包装备去重与 50 级退魔隐藏任务解锁
 *
 * 可由 V1.99 正文前端直接内嵌运行（零额外 iframe），也供独立兼容维护脚本复用。
 */

import { get, isEqual, set } from 'lodash';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction, waitForMvu } from '../shared/mvuStore';
import { migrateLegacyPermanentNumericBonuses } from '../shared/permanentNumericBonuses';
import { syncCurrentChatUserInfoToPersona } from '../shared/userWorldbookSync';
import { syncXiaoyeyueLightDarkStatusBonus } from '../shared/xiaoyeyueMagicGirl';
import { settleExperience } from '../../src/正文前端V1.99/progression/experience';
import { createAiExperienceSettlement } from '../../src/正文前端V1.99/progression/ai-experience';
import { capFirstEntryRelationshipAffection } from '../../src/正文前端V1.99/progression/initial-affection';
import { syncPlayerIdentityVariable } from '../../src/正文前端V1.99/identity/selection';

export interface MaintenanceUnlockMutationResult {
  changed: boolean;
  unlockedCount: number;
  characters: string[];
}

export interface MaintenanceCGUnlockAdapter {
  migrateLegacyCGUnlocksToCharacterVariables: (
    mvuData?: Mvu.MvuData | null,
  ) => Promise<MaintenanceUnlockMutationResult>;
  unlockMaxFavorCharacterCGsFromMvuData: (mvuData: Mvu.MvuData) => Promise<MaintenanceUnlockMutationResult>;
}

export interface MaintenanceAvatarUnlockAdapter {
  unlockAvatarVariationsFromMvuData: (mvuData: Mvu.MvuData) => Promise<MaintenanceUnlockMutationResult>;
}

export interface HeadlessMaintenanceOptions {
  isForkMaintenance: boolean;
  takeoverExisting?: boolean;
  showLifecycleToasts?: boolean;
  /** V1.99 已同步注册核心经验/身份 MVU 监听时置为 true，避免重复绑定。 */
  skipCoreExperienceListeners?: boolean;
  cgUnlocks: MaintenanceCGUnlockAdapter;
  avatarUnlocks: MaintenanceAvatarUnlockAdapter;
}

export interface HeadlessMaintenanceHandle {
  isPrimary: boolean;
  scriptHostWindow: Record<string, unknown>;
  stop: () => void;
}

const DIALOGUE_STAMINA_DOUBLE_TALENT_ID = 'talent_daily_dialogue_stamina_double';
const DIALOGUE_PLEASURE_DOUBLE_TALENT_ID = 'talent_daily_dialogue_pleasure_double';

function shouldTriggerOrgasm(lust: number, maxLust: number): boolean {
  return Number(lust) >= Number(maxLust);
}

function getDialogueRecoveryMultiplier(
  talentId: string | undefined,
  effectName: 'stamina_recovery_double' | 'pleasure_reduce_double',
): number {
  if (!talentId) return 1;
  if (effectName === 'stamina_recovery_double' && talentId === DIALOGUE_STAMINA_DOUBLE_TALENT_ID) return 2;
  if (effectName === 'pleasure_reduce_double' && talentId === DIALOGUE_PLEASURE_DOUBLE_TALENT_ID) return 2;
  return 1;
}

function normalizeName(name: string): string {
  return String(name || '')
    .trim()
    .replace(/[·・‧•\s\u3000._\-\u2014]/g, '');
}

type CharacterAliasTarget = string | string[];

const CANONICAL_CHARACTER_NAMES = [
  '伊甸阿斯莫德',
  '白石响子',
  '弗洛拉梅斯梅尔',
  '布伦希尔德',
  '维多利亚戈德温',
  '艾丽卡施耐德',
  '雪莉克里姆希尔德',
  '白川千夏',
  '艾米丽威廉姆斯',
  '安娜科兹洛娃',
  '克劳迪娅威斯特',
  '中岛诗织',
  '黑塔小姐',
  '露娜拉克缇丝',
  '伊丽莎白夜羽',
  '樱岛麻衣',
  '潘多拉小姐',
  '阿米莉亚安斯华斯',
  '森莉花',
  '如月诗乃',
  '樱井结衣',
  '角楯花凛',
  '月城遥',
  '上杉亚衣',
  '天宫院抚子',
  '索亚伊万诺娃',
  '九条凛音',
  '赤城朱音',
  '蓝原结衣',
  '橘美玲',
  '克里奥佩特拉七世',
  '星野光',
  '望月静',
  '早坂蕾娜',
  '伊尼亚德瓦卢瓦',
  '小鸟游雏子',
  '猫宫宁宁',
  '犬饲真子',
  '娜塔莎斯迈尔',
  '铃木惠美',
  '山田花子',
  '佐藤幸子',
  '沐芯兰',
  '伊甸芙宁',
  '艾格妮丝',
  '绫濑川',
  '维纳斯',
  '索菲亚',
  '莉莉安',
  '加藤鹰',
  '佐藤健',
  '艾琳海德',
  '神崎凛',
  '爱丽丝温特',
  '莎拉斯通',
  '明日香',
  '赵婷婷',
  '李小云',
  '月下香',
  '蝶',
  '雪',
  '风',
  '田中勇',
  '李强',
  '安琪',
  '美咲绫',
  '零',
  '桃乃爱',
  '风音',
  '铃音',
  '凰天羽',
  '娜拉',
  '芙莲',
  '克莉丝汀',
  '伽拉娜',
  '露美',
  '墨柒',
  '缪斯',
  '响木天音',
  '维斯伊尔',
  '米莉',
  '梅朵',
  '玄霜',
  '青鸢',
  '云溪',
  '梅菲丝',
  '贝阿切丝特',
  '特蕾莎',
  '玛利亚',
  '赛莲',
  '夏洛特',
  '柳烟霞',
  '菲奥娜',
  '贝尔芬格',
  '淫蛇女妖',
  '淫虎娘',
  '女吊',
  '夜叉娘',
  '霜凝',
  '无常',
  '堕落人偶',
  '狼娘',
  '恶灵娘',
  '南瓜头娘',
  '希思',
  '阿曼达',
  '薇尔',
  '僵尸天羽',
  '阿娜温',
  '黑暗史莱姆',
  '石像鬼娘',
  '暗精灵娘',
  '八尺夫人',
  '克洛伊',
  '万魔之母',
  '鬼巫女椿',
  '鬼樱',
  '玉藻前',
  '灵樱',
  '猫又',
  '天狗',
  '络新妇',
  '雪女',
] as const;

const CHARACTER_NAME_ALIASES: Record<string, CharacterAliasTarget> = {
  阿斯莫德: '伊甸阿斯莫德',
  白石: '白石响子',
  响子: '白石响子',
  弗洛拉: '弗洛拉梅斯梅尔',
  梅斯梅尔: '弗洛拉梅斯梅尔',
  布伦: '布伦希尔德',
  女武神: '布伦希尔德',
  维多利亚: '维多利亚戈德温',
  戈德温: '维多利亚戈德温',
  艾丽卡: '艾丽卡施耐德',
  施耐德: '艾丽卡施耐德',
  雪莉: '雪莉克里姆希尔德',
  克里姆: '雪莉克里姆希尔德',
  希尔德: '雪莉克里姆希尔德',
  克里姆希尔德: '雪莉克里姆希尔德',
  白川: '白川千夏',
  千夏: '白川千夏',
  艾米丽: '艾米丽威廉姆斯',
  威廉姆斯: '艾米丽威廉姆斯',
  安娜: '安娜科兹洛娃',
  科兹洛娃: '安娜科兹洛娃',
  克劳迪娅: '克劳迪娅威斯特',
  威斯特: '克劳迪娅威斯特',
  中岛: '中岛诗织',
  诗织: '中岛诗织',
  黑塔: '黑塔小姐',
  露娜: '露娜拉克缇丝',
  拉克缇丝: '露娜拉克缇丝',
  伊丽莎白: '伊丽莎白夜羽',
  夜羽: '伊丽莎白夜羽',
  樱岛: '樱岛麻衣',
  麻衣: '樱岛麻衣',
  潘多拉: '潘多拉小姐',
  阿米莉亚: '阿米莉亚安斯华斯',
  安斯华斯: '阿米莉亚安斯华斯',
  森: '森莉花',
  莉花: '森莉花',
  如月: '如月诗乃',
  诗乃: '如月诗乃',
  樱井: '樱井结衣',
  结衣: '樱井结衣',
  角楯: '角楯花凛',
  花凛: '角楯花凛',
  月城: '月城遥',
  遥: '月城遥',
  上杉: '上杉亚衣',
  亚衣: '上杉亚衣',
  天宫院: '天宫院抚子',
  抚子: '天宫院抚子',
  索亚: '索亚伊万诺娃',
  伊万诺娃: '索亚伊万诺娃',
  九条: '九条凛音',
  凛音: '九条凛音',
  赤城: '赤城朱音',
  朱音: '赤城朱音',
  蓝原: '蓝原结衣',
  橘: '橘美玲',
  美玲: '橘美玲',
  克里奥: '克里奥佩特拉七世',
  克里奥佩特拉: '克里奥佩特拉七世',
  佩特拉: '克里奥佩特拉七世',
  七世: '克里奥佩特拉七世',
  星野: '星野光',
  望月: '望月静',
  静: '望月静',
  早坂: '早坂蕾娜',
  蕾娜: '早坂蕾娜',
  伊尼亚: '伊尼亚德瓦卢瓦',
  德瓦卢瓦: '伊尼亚德瓦卢瓦',
  小鸟游: '小鸟游雏子',
  雏子: '小鸟游雏子',
  猫宫: '猫宫宁宁',
  宁宁: '猫宫宁宁',
  犬饲: '犬饲真子',
  真子: '犬饲真子',
  娜塔莎: '娜塔莎斯迈尔',
  斯迈尔: '娜塔莎斯迈尔',
  铃木: '铃木惠美',
  惠美: '铃木惠美',
  山田: '山田花子',
  花子: '山田花子',
  茉莉: '沐芯兰',
  祸星茉莉: '沐芯兰',
  芙宁: '伊甸芙宁',
  蔷薇: '艾格妮丝',
  神崎: '神崎凛',
  莎拉: '莎拉斯通',
  斯通: '莎拉斯通',
  爱丽丝: '爱丽丝温特',
  温特: '爱丽丝温特',
  美咲: '美咲绫',
  晴雯: '黑崎晴雯',
  黑崎: '黑崎晴雯',
  龙魔女: '黑崎晴雯',
  精灵老师: '芙莲',
  森林的腐蚀者: '芙莲',
  Vespera: '薇丝佩菈',
  灵音: '铃音',
  桃乃: '桃乃爱',
  天羽: '凰天羽',
  风音和铃音: ['风音', '铃音'],
  风音与铃音: ['风音', '铃音'],
  双子巫女: ['风音', '铃音'],
  无常姐妹: '无常',
  黑白无常: '无常',
  黑无常: '无常',
  白无常: '无常',
  无常_小黑: '无常',
  无常_小白: '无常',
  无常_双人: '无常',
  鬼童子: '夜叉娘',
  蛛娘: '络新妇',
};

export const MAINTENANCE_CHARACTER_ALIASES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CHARACTER_NAME_ALIASES).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
);

const COMBAT_ENEMY_NAME_ALIASES: Record<string, string> = {
  无常: '无常',
  无常姐妹: '无常',
  黑白无常: '无常',
  黑无常: '无常_小黑',
  白无常: '无常_小白',
  无常_小黑: '无常_小黑',
  无常_小白: '无常_小白',
  无常_双人: '无常',
};

const CANONICAL_CHARACTER_NAME_MAP = new Map(CANONICAL_CHARACTER_NAMES.map(name => [normalizeName(name), name]));
const CHARACTER_ALIAS_MAP = new Map(
  Object.entries(CHARACTER_NAME_ALIASES).map(([alias, target]) => [normalizeName(alias), target] as const),
);
const COMBAT_ENEMY_ALIAS_MAP = new Map(
  Object.entries(COMBAT_ENEMY_NAME_ALIASES).map(([alias, target]) => [normalizeName(alias), target] as const),
);

function splitCharacterNameList(value: unknown): string[] {
  const rawItems = Array.isArray(value) ? value : [value];
  return rawItems
    .flatMap(item => String(item || '').split(/[，,、|/；;]+/))
    .map(item => item.trim())
    .filter(Boolean);
}

function resolveCanonicalCharacterTargets(name: unknown): string[] {
  const normalizedName = normalizeName(String(name || ''));
  if (!normalizedName) return [];

  const canonicalName = CANONICAL_CHARACTER_NAME_MAP.get(normalizedName);
  if (canonicalName) return [canonicalName];

  const aliasTarget = CHARACTER_ALIAS_MAP.get(normalizedName);
  if (!aliasTarget) return [String(name || '').trim()].filter(Boolean);

  return Array.isArray(aliasTarget) ? aliasTarget : [aliasTarget];
}

function resolveCanonicalCharacterName(name: unknown): string {
  return resolveCanonicalCharacterTargets(name)[0] || String(name || '').trim();
}

function resolveCanonicalCombatEnemyName(name: unknown): string {
  const normalizedName = normalizeName(String(name || ''));
  if (!normalizedName) return '';

  return COMBAT_ENEMY_ALIAS_MAP.get(normalizedName) || resolveCanonicalCharacterName(name);
}

function uniqueCharacterNames(names: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const name of names) {
    if (!name || seen.has(name)) continue;
    seen.add(name);
    result.push(name);
  }

  return result;
}

function areStringArraysEqual(lhs: string[], rhs: string[]): boolean {
  return lhs.length === rhs.length && lhs.every((value, index) => value === rhs[index]);
}

function pickStrongerDominance(existingValue: unknown, incomingValue: unknown): number {
  const existingDominance = Number(existingValue || 0);
  const incomingDominance = Number(incomingValue || 0);
  if (!Number.isFinite(existingDominance)) return Number.isFinite(incomingDominance) ? incomingDominance : 0;
  if (!Number.isFinite(incomingDominance)) return existingDominance;
  return Math.abs(incomingDominance) > Math.abs(existingDominance) ? incomingDominance : existingDominance;
}

function mergeOathValue(existingValue: unknown, incomingValue: unknown): string {
  const existingOath = String(existingValue || '无');
  const incomingOath = String(incomingValue || '无');
  if (existingOath && existingOath !== '无') return existingOath;
  if (incomingOath && incomingOath !== '无') return incomingOath;
  return '无';
}

function mergeRelationshipData(existingData: any, incomingData: any): any {
  if (!existingData || typeof existingData !== 'object') return incomingData;
  if (!incomingData || typeof incomingData !== 'object') return existingData;

  const merged = { ...existingData, ...incomingData };
  merged.好感度 = Math.max(Number(existingData.好感度 || 0), Number(incomingData.好感度 || 0));
  merged.支配度 = pickStrongerDominance(existingData.支配度, incomingData.支配度);
  merged.誓约 = mergeOathValue(existingData.誓约, incomingData.誓约);
  return merged;
}

export function isMvuStatDataInitialized(mvuData: Mvu.MvuData | null | undefined): boolean {
  const statData = mvuData?.stat_data as Record<string, any> | undefined;
  if (!statData || typeof statData !== 'object') return false;
  const initializedLorebooks = (mvuData as Record<string, any>)?.initialized_lorebooks;
  if (
    initializedLorebooks &&
    typeof initializedLorebooks === 'object' &&
    Object.prototype.hasOwnProperty.call(initializedLorebooks, '性斗学园')
  ) {
    return true;
  }
  return Boolean(statData.角色基础 && statData.核心状态);
}

function normalizeCharacterNamesInMvuData(mvuData: Mvu.MvuData): { changed: boolean; logs: string[] } {
  const statData = mvuData?.stat_data as Record<string, any> | undefined;
  if (!statData || !isMvuStatDataInitialized(mvuData)) return { changed: false, logs: [] };

  let changed = false;
  const logs: string[] = [];
  const relationships = get(statData, '关系系统', {}) as Record<string, any>;

  if (relationships && typeof relationships === 'object') {
    for (const key of Object.keys(relationships)) {
      if (key === '在场人物') continue;

      const canonicalKey = resolveCanonicalCharacterName(key);
      if (canonicalKey && canonicalKey !== key) {
        relationships[canonicalKey] = mergeRelationshipData(relationships[canonicalKey], relationships[key]);
        delete relationships[key];
        changed = true;
        logs.push(`关系系统 "${key}" -> "${canonicalKey}"`);
      }
    }

    const presentCharacters = relationships['在场人物'];
    if (presentCharacters !== undefined) {
      const normalizedCharacters = uniqueCharacterNames(
        splitCharacterNameList(presentCharacters).flatMap(name => resolveCanonicalCharacterTargets(name)),
      );

      if (!Array.isArray(presentCharacters) || !areStringArraysEqual(presentCharacters, normalizedCharacters)) {
        relationships['在场人物'] = normalizedCharacters;
        changed = true;
        logs.push(`在场人物 -> ${normalizedCharacters.join(', ') || '空'}`);
      }
    }

    if (changed) {
      set(statData, '关系系统', relationships);
    }
  }

  const enemyName = get(statData, '性斗系统.对手名称', '');
  if (typeof enemyName === 'string' && enemyName.trim()) {
    const canonicalEnemyName = resolveCanonicalCombatEnemyName(enemyName);
    if (canonicalEnemyName && canonicalEnemyName !== enemyName) {
      set(statData, '性斗系统.对手名称', canonicalEnemyName);
      changed = true;
      logs.push(`对手名称 "${enemyName}" -> "${canonicalEnemyName}"`);
    }
  }

  return { changed, logs };
}

function clonePlainData<T>(value: T): T {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function isBackpackEquipmentItem(item: any): boolean {
  return !!item && typeof item === 'object' && item.类型 === '装备';
}

function collectEquippedEquipmentNames(statData: Record<string, any>): Set<string> {
  const equippedNames = new Set<string>();
  const slots = get(statData, '物品系统._装备栏', {}) as Record<string, any>;

  if (!slots || typeof slots !== 'object') {
    return equippedNames;
  }

  for (const slot of Object.values(slots)) {
    const equipmentName = String((slot as any)?.名称 || '').trim();
    if (equipmentName) {
      equippedNames.add(equipmentName);
    }
  }

  return equippedNames;
}

function normalizeBackpackEquipmentsInMvuData(
  mvuData: Mvu.MvuData,
  previousMvuData?: Mvu.MvuData | null,
): { changed: boolean; logs: string[] } {
  const statData = mvuData?.stat_data as Record<string, any> | undefined;
  if (!statData) return { changed: false, logs: [] };

  const backpack = get(statData, '物品系统.背包', {}) as Record<string, any>;
  if (!backpack || typeof backpack !== 'object') {
    return { changed: false, logs: [] };
  }

  const previousBackpack = get(previousMvuData?.stat_data, '物品系统.背包', {}) as Record<string, any>;
  const equippedNames = collectEquippedEquipmentNames(statData);
  let changed = false;
  const logs: string[] = [];

  for (const [itemName, item] of Object.entries(backpack)) {
    if (!isBackpackEquipmentItem(item)) continue;

    const previousItem = previousBackpack?.[itemName];
    if (isBackpackEquipmentItem(previousItem)) {
      if (!isEqual(item, previousItem)) {
        backpack[itemName] = clonePlainData(previousItem);
        changed = true;
        logs.push(`重复装备 "${itemName}" 已还原`);
      }
      continue;
    }

    if (equippedNames.has(itemName)) {
      delete backpack[itemName];
      changed = true;
      logs.push(`已装备的重复装备 "${itemName}" 已忽略`);
      continue;
    }

    if ((item as any).数量 !== 1) {
      (item as any).数量 = 1;
      changed = true;
      logs.push(`装备 "${itemName}" 数量已固定为 1`);
    }
  }

  const shittimChest = backpack['什亭之匣'];
  if (shittimChest && shittimChest.等级 !== 'EX') {
    shittimChest.等级 = 'EX';
    changed = true;
    logs.push('什亭之匣的稀有度已固定为 EX');
  }

  if (changed) {
    set(statData, '物品系统.背包', backpack);
  }

  return { changed, logs };
}

const SCRIPT_INSTANCE_REGISTRY_KEY = '__fatriaSexBattleAcademyScriptInstances';
type ScriptInstance = {
  token: string;
  requestTakeover?: () => void;
  stop?: () => void;
  isBuiltIn?: boolean;
};

export function getScriptHostWindow(): Record<string, unknown> {
  const currentWindow = (typeof window !== 'undefined' ? window : globalThis) as unknown as Record<string, unknown>;
  try {
    if (typeof window !== 'undefined' && window.parent && window.parent !== window && window.parent.document) {
      return window.parent as unknown as Record<string, unknown>;
    }
  } catch {
    return currentWindow;
  }
  return currentWindow;
}

function getCurrentCharacterInstanceKey(hostWindow: Record<string, unknown>): string {
  const context = (hostWindow.SillyTavern as any)?.getContext?.();
  const characterKey =
    context?.characterId ??
    context?.characterFilename ??
    context?.character?.avatar ??
    context?.name2 ??
    (hostWindow.SillyTavern as any)?.getCurrentChatId?.() ??
    'unknown';
  return String(characterKey);
}

function isScriptInstanceRegistry(value: unknown): value is Map<string, ScriptInstance> {
  const registry = value as Partial<Map<string, ScriptInstance>> | null;
  return (
    !!registry &&
    typeof registry.get === 'function' &&
    typeof registry.set === 'function' &&
    typeof registry.delete === 'function'
  );
}

function getScriptInstanceRegistry(hostWindow: Record<string, unknown>): Map<string, ScriptInstance> {
  const registry = hostWindow[SCRIPT_INSTANCE_REGISTRY_KEY];
  if (isScriptInstanceRegistry(registry)) return registry;

  const nextRegistry = new Map<string, ScriptInstance>();
  hostWindow[SCRIPT_INSTANCE_REGISTRY_KEY] = nextRegistry;
  return nextRegistry;
}

const EXORCISM_MAZE_UNLOCK_LEVEL = 50;
const EXORCISM_MAZE_QUEST_NAME = '事件-EX 隐藏副本·驱魔迷宫';
const EXORCISM_MAZE_UNLOCK_FLAG = '性斗学园_驱魔迷宫_首次达到50级已解锁';
const STARTUP_MAINTENANCE_DEDUPE_MS = 1500;

export function startHeadlessAcademyMaintenance(options: HeadlessMaintenanceOptions): HeadlessMaintenanceHandle {
  const globalAny = (typeof window !== 'undefined' ? window : globalThis) as any;
  const scriptHostWindow = getScriptHostWindow();
  const scriptCharacterInstanceKey = getCurrentCharacterInstanceKey(scriptHostWindow);
  const scriptInstanceRegistry = getScriptInstanceRegistry(scriptHostWindow);
  const scriptInstanceToken = `fatria_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  const existingInstance = scriptInstanceRegistry.get(scriptCharacterInstanceKey);
  const isBuiltIn = Boolean(options.takeoverExisting);

  let stopped = false;
  const disposers: Array<() => void> = [];
  const pendingTimers = new Set<ReturnType<typeof setTimeout>>();
  let syncUserInfoTimers: ReturnType<typeof setTimeout>[] = [];
  let periodicUpdateTimer: ReturnType<typeof setInterval> | null = null;

  const trackEvent = (eventName: string, listener: (...args: any[]) => void) => {
    if (typeof eventOn !== 'function') return;
    const handle = eventOn(eventName, listener) as { stop?: () => void } | undefined;
    if (handle && typeof handle.stop === 'function') {
      disposers.push(() => handle.stop?.());
    }
  };

  const scheduleManagedTimeout = (fn: () => void, delayMs: number) => {
    if (stopped) return;
    const timer = setTimeout(() => {
      pendingTimers.delete(timer);
      if (!stopped) fn();
    }, delayMs);
    pendingTimers.add(timer);
  };

  const clearUserInfoSyncTimers = () => {
    for (const timer of syncUserInfoTimers) {
      clearTimeout(timer);
    }
    syncUserInfoTimers = [];
  };

  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearUserInfoSyncTimers();
    for (const timer of pendingTimers) {
      clearTimeout(timer);
    }
    pendingTimers.clear();
    if (periodicUpdateTimer) {
      clearInterval(periodicUpdateTimer);
      periodicUpdateTimer = null;
    }
    while (disposers.length > 0) {
      const dispose = disposers.pop();
      try {
        dispose?.();
      } catch {
        // Ignore teardown errors when the frame is already closing.
      }
    }

    const activeInstance = scriptInstanceRegistry.get(scriptCharacterInstanceKey);
    if (activeInstance?.token === scriptInstanceToken) {
      scriptInstanceRegistry.delete(scriptCharacterInstanceKey);
      if (!isBuiltIn) {
        try {
          activeInstance.requestTakeover?.();
        } catch (error) {
          console.warn('[性斗学园脚本] 后备实例接管失败:', error);
        }
      }
    }
  };

  if (existingInstance && !isBuiltIn) {
    const requestTakeover = () => {
      if (typeof window !== 'undefined' && typeof window.location?.reload === 'function') {
        window.location.reload();
      }
    };
    existingInstance.requestTakeover = requestTakeover;
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const onPageHide = () => {
        const activeInstance = scriptInstanceRegistry.get(scriptCharacterInstanceKey);
        if (activeInstance?.requestTakeover === requestTakeover) {
          delete activeInstance.requestTakeover;
        }
      };
      window.addEventListener('pagehide', onPageHide, { once: true });
      disposers.push(() => window.removeEventListener('pagehide', onPageHide));
    }
    console.warn('[性斗学园脚本] 已阻止同一角色重复加载脚本，保留先加载的实例。', {
      character: scriptCharacterInstanceKey,
    });
    return { isPrimary: false, scriptHostWindow, stop };
  }

  if (existingInstance && isBuiltIn && typeof existingInstance.stop === 'function') {
    try {
      existingInstance.stop();
    } catch {
      // Ignore cleanup errors from a prior built-in instance.
    }
  }

  scriptInstanceRegistry.set(scriptCharacterInstanceKey, {
    token: scriptInstanceToken,
    stop,
    isBuiltIn,
  });

  function enforcePotentialCapInPlace(mvuData: Mvu.MvuData): boolean {
    if (!mvuData?.stat_data) {
      return false;
    }

    let hasChanges = false;
    let hasNegative = false;
    const warnings: string[] = [];

    const rawPotential = get(mvuData.stat_data, '核心状态._潜力', 0);
    const potential = Number(rawPotential);
    if (Number.isFinite(potential) && potential > 10) {
      console.warn(`[性斗学园脚本] 检测到潜力异常：${potential} (> 10)。自动修正为 10。`);
      warnings.push(`潜力异常：${potential}（>10）`);
      set(mvuData.stat_data, '核心状态._潜力', 10);
      hasChanges = true;
    }

    const rawAttrPoints = get(mvuData.stat_data, '核心状态.$属性点', 0);
    const attrPoints = Number(rawAttrPoints);
    if (Number.isFinite(attrPoints) && attrPoints < 0) {
      console.warn(`[性斗学园脚本] 检测到属性点为负数：${attrPoints}。已重置为 0。`);
      warnings.push(`属性点为负数：${attrPoints}`);
      set(mvuData.stat_data, '核心状态.$属性点', 0);
      hasChanges = true;
      hasNegative = true;
    }

    const rawSkillPoints = get(mvuData.stat_data, '核心状态.$技能点', 0);
    const skillPoints = Number(rawSkillPoints);
    if (Number.isFinite(skillPoints) && skillPoints < 0) {
      console.warn(`[性斗学园脚本] 检测到技能点为负数：${skillPoints}。已重置为 0。`);
      warnings.push(`技能点为负数：${skillPoints}`);
      set(mvuData.stat_data, '核心状态.$技能点', 0);
      hasChanges = true;
      hasNegative = true;
    }

    if (hasChanges && warnings.length > 0 && typeof toastr !== 'undefined') {
      const message = hasNegative
        ? `不要点那么快！\n${warnings.join('\n')}\n已重置为 0。`
        : `检测到数值越界异常：\n${warnings.join('\n')}\n已自动修正。`;
      toastr.warning(message, hasNegative ? '数值校验提示' : '数值异常修正', { timeOut: 8000 });
    }

    return hasChanges;
  }

  let isUpdating = false;
  let lastStartupMaintenanceKey = '';
  let lastStartupMaintenanceAt = 0;

  function getCurrentChatIdForLog(): string {
    return String(globalAny.SillyTavern?.getCurrentChatId?.() || 'unknown');
  }

  function buildStartupMaintenanceKey(): string {
    const chatId = getCurrentChatIdForLog();
    const chatLen = Array.isArray((globalAny.SillyTavern?.getContext?.() ?? globalAny)?.chat)
      ? (globalAny.SillyTavern?.getContext?.() ?? globalAny).chat.length
      : -1;
    return `${chatId}#${chatLen}`;
  }

  function getValue(data: any, path: string, defaultValue: any = 0): any {
    return get(data, `stat_data.${path}`, defaultValue);
  }

  function readAllVariables(): Record<string, any> {
    try {
      return typeof globalAny.getAllVariables === 'function' ? globalAny.getAllVariables() || {} : {};
    } catch (error) {
      console.warn('[性斗学园脚本] 读取聊天变量失败:', error);
      return {};
    }
  }

  function isExorcismMazeUnlockRecorded(): boolean {
    return readAllVariables()[EXORCISM_MAZE_UNLOCK_FLAG] === true;
  }

  function markExorcismMazeUnlockRecorded() {
    try {
      if (typeof globalAny.insertOrAssignVariables === 'function') {
        globalAny.insertOrAssignVariables({ [EXORCISM_MAZE_UNLOCK_FLAG]: true }, { type: 'chat' });
      } else {
        console.warn('[性斗学园脚本] insertOrAssignVariables 不可用，无法写入驱魔迷宫首次解锁聊天变量');
      }
    } catch (error) {
      console.warn('[性斗学园脚本] 写入驱魔迷宫首次解锁聊天变量失败:', error);
    }
  }

  function isQuestInactive(status: unknown): boolean {
    return ['已完成', '已失败', '已放弃'].includes(String(status || ''));
  }

  function prepareExorcismMazeQuestUnlock(mvuData: Mvu.MvuData): { changed: boolean; shouldRecord: boolean } {
    const statData = mvuData?.stat_data as Record<string, any> | undefined;
    if (!statData) return { changed: false, shouldRecord: false };

    const level = Number(get(statData, '角色基础._等级', 1));
    if (!Number.isFinite(level) || level < EXORCISM_MAZE_UNLOCK_LEVEL) {
      return { changed: false, shouldRecord: false };
    }

    if (!statData.任务系统 || typeof statData.任务系统 !== 'object') {
      statData.任务系统 = {};
    }
    const taskSystem = statData.任务系统 as Record<string, any>;
    if (!taskSystem.支线任务 || typeof taskSystem.支线任务 !== 'object') {
      taskSystem.支线任务 = {};
    }

    const sideQuests = taskSystem.支线任务 as Record<string, any>;
    const existingQuest = sideQuests[EXORCISM_MAZE_QUEST_NAME];
    const mainQuestName = String(taskSystem.主线任务?.名称 || '');
    const mainQuestStatus = taskSystem.主线任务?.状态;
    const hasQuest = !!existingQuest || (mainQuestName.includes('驱魔迷宫') && !isQuestInactive(mainQuestStatus));
    const hasRecorded = isExorcismMazeUnlockRecorded();

    if (hasQuest) {
      return { changed: false, shouldRecord: !hasRecorded };
    }
    if (hasRecorded) {
      return { changed: false, shouldRecord: false };
    }

    sideQuests[EXORCISM_MAZE_QUEST_NAME] = {
      描述: '风音与铃音神社下方的古老封印出现异动。协助双子巫女深入地下五层迷宫，阻止“万魔之母”苏醒。',
      类型: '隐藏',
      状态: '进行中',
      目标: {
        解锁条件: '角色首次达到50级',
        当前阶段: '前往神社确认封印异动',
        地下层数: 5,
      },
      奖励: '封印回廊高阶奖励、稀有装备、隐藏剧情解锁',
      期限: '无',
    };

    console.info('[性斗学园脚本] 首次达到50级，已解锁隐藏任务：事件-EX 隐藏副本·驱魔迷宫');
    return { changed: true, shouldRecord: true };
  }

  function notifyCGUnlockRecordsUpdated(characters: string[], unlockedCount: number) {
    if (unlockedCount <= 0) {
      return;
    }

    const payload = { detail: { characters, unlockedCount } };
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('cg-unlock-records-updated', payload));
    }
    if (
      scriptHostWindow &&
      scriptHostWindow !== (typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null) &&
      typeof (scriptHostWindow as any).dispatchEvent === 'function'
    ) {
      try {
        (scriptHostWindow as any).dispatchEvent(new CustomEvent('cg-unlock-records-updated', payload));
      } catch {
        // Ignore cross-frame dispatch failures.
      }
    }
  }

  function applyDependentVariablesInPlace(mvuData: Mvu.MvuData): {
    changed: boolean;
    shouldRecordExorcismUnlock: boolean;
  } {
    const statData = mvuData.stat_data;
    const identityChanged = syncPlayerIdentityVariable(mvuData, getVariables({ type: 'chat' }));
    const experienceResult = settleExperience(mvuData);
    const updates: Record<string, any> = {};
    const xiaoyeyueBonusChanged = syncXiaoyeyueLightDarkStatusBonus(statData);
    if (xiaoyeyueBonusChanged) {
      console.info('[性斗学园脚本] 已同步光与暗交融的魔法少女动态加成');
    }

    const currentLust = Number(getValue(mvuData, '核心状态.$快感', 0) as any);
    const maxLust = Number(getValue(mvuData, '核心状态.$最大快感', 100) as any);

    if (shouldTriggerOrgasm(currentLust, maxLust)) {
      const currentTempStates = statData.临时状态?.状态列表 || {};
      updates['核心状态.$快感'] = 0;
      updates['临时状态.状态列表'] = {
        ...currentTempStates,
        贤者时间: {
          加成: {
            基础性斗力成算: -20,
            基础忍耐力成算: 10,
          },
          剩余回合: 3,
          描述: '高潮后的短暂状态',
        },
      };
    }

    if (Object.keys(updates).length > 0) {
      for (const [path, value] of Object.entries(updates)) {
        set(mvuData.stat_data, path, value);
      }
    }

    const exorcismMazeUnlock = prepareExorcismMazeQuestUnlock(mvuData);

    return {
      changed:
        Object.keys(updates).length > 0 ||
        experienceResult.changed ||
        exorcismMazeUnlock.changed ||
        identityChanged ||
        xiaoyeyueBonusChanged,
      shouldRecordExorcismUnlock: exorcismMazeUnlock.shouldRecord,
    };
  }

  async function syncCharacterUnlocksAfterMvu(mvuData: Mvu.MvuData) {
    if (stopped) return;
    const legacyCGMigration = await options.cgUnlocks.migrateLegacyCGUnlocksToCharacterVariables(mvuData);
    const maxFavorCGUnlock = await options.cgUnlocks.unlockMaxFavorCharacterCGsFromMvuData(mvuData);
    const avatarVariationUnlock = await options.avatarUnlocks.unlockAvatarVariationsFromMvuData(mvuData);

    if (legacyCGMigration.changed) {
      console.info(`[性斗学园脚本] 已将旧版本地CG记录迁移至角色变量：${legacyCGMigration.unlockedCount} 张`);
      notifyCGUnlockRecordsUpdated(legacyCGMigration.characters, legacyCGMigration.unlockedCount);
    }
    if (maxFavorCGUnlock.changed) {
      console.info(
        `[性斗学园脚本] 好感度已满，自动解锁角色CG：${maxFavorCGUnlock.characters.join('、')}，新增 ${maxFavorCGUnlock.unlockedCount} 张`,
      );
      notifyCGUnlockRecordsUpdated(maxFavorCGUnlock.characters, maxFavorCGUnlock.unlockedCount);
    }
    if (avatarVariationUnlock.changed) {
      console.info(
        `[性斗学园脚本] 自动解锁头像差分：${avatarVariationUnlock.characters.join('、')}，新增 ${avatarVariationUnlock.unlockedCount} 张`,
      );
    }
  }

  async function runUnifiedStartupMaintenance(reason: string, runOptions?: { force?: boolean }) {
    if (stopped) return;
    const key = buildStartupMaintenanceKey();
    const now = Date.now();
    if (
      !runOptions?.force &&
      key === lastStartupMaintenanceKey &&
      now - lastStartupMaintenanceAt < STARTUP_MAINTENANCE_DEDUPE_MS
    ) {
      return;
    }

    if (isUpdating) {
      return;
    }

    try {
      isUpdating = true;
      await runLatestMvuTransaction(`启动统一维护：${reason}`, async () => {
        if (stopped) return;
        const mvuData = await getLatestMvuData();
        if (!isMvuStatDataInitialized(mvuData)) {
          return;
        }

        const capChanged = enforcePotentialCapInPlace(mvuData!);
        const migratedBonuses = migrateLegacyPermanentNumericBonuses(mvuData!.stat_data);
        const nameResult = normalizeCharacterNamesInMvuData(mvuData!);
        const equipResult = normalizeBackpackEquipmentsInMvuData(mvuData!);
        const dependentResult = applyDependentVariablesInPlace(mvuData!);

        if (migratedBonuses.length > 0) {
          console.info(`[性斗学园脚本] 已迁移 ${migratedBonuses.length} 条旧永久数值记录（${reason}）`);
        }
        if (nameResult.changed) {
          console.info(`[性斗学园脚本] 角色名规范化完成（${reason}）：${nameResult.logs.join('；')}`);
        }
        if (equipResult.changed) {
          console.info(`[性斗学园脚本] 背包装备去重完成（${reason}）：${equipResult.logs.join('；')}`);
        }

        if (
          capChanged ||
          migratedBonuses.length > 0 ||
          nameResult.changed ||
          equipResult.changed ||
          dependentResult.changed
        ) {
          await replaceLatestMvuData(mvuData!);
        }
        if (dependentResult.shouldRecordExorcismUnlock) {
          markExorcismMazeUnlockRecorded();
        }
        await syncCharacterUnlocksAfterMvu(mvuData!);
        lastStartupMaintenanceKey = buildStartupMaintenanceKey();
        lastStartupMaintenanceAt = Date.now();
      });
    } catch (error) {
      console.error(`[性斗学园脚本] 启动统一维护出错（${reason}）:`, error);
    } finally {
      isUpdating = false;
    }
  }

  async function updateDependentVariables() {
    if (stopped || isUpdating) {
      return;
    }

    try {
      isUpdating = true;
      await runLatestMvuTransaction('派生状态同步', async () => {
        if (stopped) return;
        const mvuData = await getLatestMvuData();
        if (!mvuData || !mvuData.stat_data) {
          console.warn('[性斗学园脚本] 无法获取 MVU 数据，跳过更新');
          return;
        }

        const result = applyDependentVariablesInPlace(mvuData);
        if (result.changed) {
          await replaceLatestMvuData(mvuData);
        }
        if (result.shouldRecordExorcismUnlock) {
          markExorcismMazeUnlockRecorded();
        }
        await syncCharacterUnlocksAfterMvu(mvuData);
      });
    } catch (error) {
      console.error('[性斗学园脚本] 更新持久变量时出错:', error);
      if (typeof toastr !== 'undefined') {
        toastr.error('数值更新出错，请查看控制台', '脚本错误', { timeOut: 5000 });
      }
    } finally {
      isUpdating = false;
    }
  }

  function applyConversationRecoveryInPlace(mvuData: Mvu.MvuData): boolean {
    const statData = mvuData.stat_data;
    const talents = statData.技能系统?.$天赋;
    const currentTalentId = talents && Object.keys(talents).length > 0 ? Object.keys(talents)[0] : undefined;

    const staminaMultiplier = getDialogueRecoveryMultiplier(currentTalentId, 'stamina_recovery_double');
    const pleasureMultiplier = getDialogueRecoveryMultiplier(currentTalentId, 'pleasure_reduce_double');

    const currentStamina = getValue(mvuData, '核心状态.$耐力', 0);
    const maxStamina = getValue(mvuData, '核心状态.$最大耐力', 100);
    const currentLust = getValue(mvuData, '核心状态.$快感', 0);
    const maxLust = getValue(mvuData, '核心状态.$最大快感', 100);

    const staminaRecover = Math.floor(maxStamina * 0.1 * staminaMultiplier);
    const lustReduce = Math.floor(maxLust * 0.1 * pleasureMultiplier);

    const newStamina = Math.min(maxStamina, Math.max(0, currentStamina + staminaRecover));
    const newLust = Math.max(0, currentLust - lustReduce);

    if (newStamina === currentStamina && newLust === currentLust) {
      return false;
    }

    set(statData, '核心状态.$耐力', newStamina);
    set(statData, '核心状态.$快感', newLust);

    console.info(
      `[性斗学园脚本] 对话后更新：耐力 ${currentStamina} -> ${newStamina} (+${staminaRecover}), 快感 ${currentLust} -> ${newLust} (-${lustReduce})`,
    );
    return true;
  }

  async function handlePostReplyMaintenance() {
    if (stopped || isUpdating) return;
    try {
      isUpdating = true;
      await runLatestMvuTransaction('AI回复后统一维护', async () => {
        if (stopped) return;
        const mvuData = await getLatestMvuData();
        if (!mvuData || !mvuData.stat_data) {
          console.warn('[性斗学园脚本] 无法获取 MVU 数据，跳过对话后维护');
          return;
        }

        const nameResult = normalizeCharacterNamesInMvuData(mvuData);
        if (nameResult.changed) {
          console.info(`[性斗学园脚本] 角色名规范化完成（AI回复后）：${nameResult.logs.join('；')}`);
        }
        const recovered = applyConversationRecoveryInPlace(mvuData);
        const dependentResult = applyDependentVariablesInPlace(mvuData);

        if (nameResult.changed || recovered || dependentResult.changed) {
          await replaceLatestMvuData(mvuData);
        }
        if (dependentResult.shouldRecordExorcismUnlock) {
          markExorcismMazeUnlockRecorded();
        }
        await syncCharacterUnlocksAfterMvu(mvuData);
      });
    } catch (error) {
      console.error('[性斗学园脚本] AI回复后统一维护出错:', error);
    } finally {
      isUpdating = false;
    }
  }

  function scheduleCurrentChatUserInfoSync(reason: string, delays: number[] = [300, 1000, 2500, 5000, 8000]) {
    if (stopped) return;
    clearUserInfoSyncTimers();

    const scheduledChatId = getCurrentChatIdForLog();
    syncUserInfoTimers = delays.map((delay, index) =>
      setTimeout(() => {
        if (stopped) return;
        const run = async () => {
          if (stopped) return;
          const currentChatId = getCurrentChatIdForLog();
          console.info(
            `[性斗学园脚本] ${reason}：第 ${index + 1}/${delays.length} 次同步当前聊天用户信息到酒馆用户人设`,
            { scheduledChatId, currentChatId, delay },
          );

          const synced = await syncCurrentChatUserInfoToPersona('[性斗学园脚本]');
          if (synced) {
            clearUserInfoSyncTimers();
          }
        };
        if (typeof errorCatched === 'function') {
          void errorCatched(run)();
        } else {
          void run().catch(error => console.warn('[性斗学园脚本] 同步用户人设出错:', error));
        }
      }, delay),
    );
  }

  let mvuEventListenersRegistered = false;

  function registerMvuEventListeners(): boolean {
    if (stopped || mvuEventListenersRegistered) return mvuEventListenersRegistered;
    if (typeof Mvu === 'undefined' || !Mvu) {
      console.warn('[性斗学园脚本] Mvu 不存在，无法注册事件监听器');
      return false;
    }

    try {
      const bindCoreExperience = !options.skipCoreExperienceListeners;
      const aiExperience = bindCoreExperience ? createAiExperienceSettlement() : null;
      if (aiExperience) {
        trackEvent(Mvu.events.COMMAND_PARSED, (variables, commands) => {
          if (stopped) return;
          aiExperience.capture(variables, commands);
        });
      }

      trackEvent(Mvu.events.VARIABLE_UPDATE_ENDED, (variables, variables_before_update) => {
        if (stopped) return;
        if (aiExperience) {
          syncPlayerIdentityVariable(variables, getVariables({ type: 'chat' }));
          aiExperience.settle(variables, variables_before_update);
        }
        console.info('[性斗学园脚本] 检测到 MVU 变量更新事件');

        migrateLegacyPermanentNumericBonuses(variables.stat_data);

        const normalizePreview = normalizeCharacterNamesInMvuData(variables);
        if (normalizePreview.changed) {
          console.info(`[性斗学园脚本] 检测到角色名需要规范化：${normalizePreview.logs.join('；')}`);
        }

        const firstEntryAffectionPreview = capFirstEntryRelationshipAffection(
          variables?.stat_data as Record<string, any> | undefined,
          variables_before_update?.stat_data as Record<string, any> | undefined,
          resolveCanonicalCharacterName,
        );
        if (firstEntryAffectionPreview.changed) {
          console.info(`[性斗学园脚本] 已按初见上限校准新角色好感度：${firstEntryAffectionPreview.logs.join('；')}`);
        }

        const backpackEquipmentPreview = normalizeBackpackEquipmentsInMvuData(variables, variables_before_update);
        if (backpackEquipmentPreview.changed) {
          console.info(`[性斗学园脚本] 检测到重复装备需要忽略：${backpackEquipmentPreview.logs.join('；')}`);
        }
      });

      if (bindCoreExperience) {
        trackEvent(Mvu.events.BEFORE_MESSAGE_UPDATE, context => {
          if (stopped) return;
          syncPlayerIdentityVariable(context.variables, getVariables({ type: 'chat' }));
          settleExperience(context.variables);
        });
      }

      trackEvent(Mvu.events.VARIABLE_INITIALIZED, async variables => {
        if (stopped) return;
        settleExperience(variables);
        scheduleCurrentChatUserInfoSync('变量初始化', [200, 1200, 3500]);
        await runUnifiedStartupMaintenance('变量初始化', { force: true });
      });

      mvuEventListenersRegistered = true;
      console.info('[性斗学园脚本] MVU 事件监听器注册成功');
      return true;
    } catch (error) {
      console.error('[性斗学园脚本] 注册 MVU 事件监听器失败:', error);
      return false;
    }
  }

  if (!registerMvuEventListeners() && typeof globalAny.waitGlobalInitialized === 'function') {
    void globalAny
      .waitGlobalInitialized('Mvu')
      .then(() => {
        if (stopped) return;
        registerMvuEventListeners();
        void runUnifiedStartupMaintenance('MVU就绪');
      })
      .catch((error: unknown) => {
        console.warn('[性斗学园脚本] 等待 MVU 初始化异常:', error);
      });
  }

  if (typeof tavern_events !== 'undefined' && tavern_events.MESSAGE_RECEIVED) {
    trackEvent(tavern_events.MESSAGE_RECEIVED, () => {
      console.info('[性斗学园脚本] 检测到消息接收事件，准备执行合并维护');
      scheduleManagedTimeout(() => {
        void handlePostReplyMaintenance();
      }, 200);
    });
    console.info('[性斗学园脚本] 已注册对话后统一维护监听器');
  } else {
    console.warn('[性斗学园脚本] tavern_events.MESSAGE_RECEIVED 不可用，无法监听对话事件');
  }

  if (options.isForkMaintenance && typeof tavern_events !== 'undefined') {
    if (tavern_events.MESSAGE_SWIPED) {
      trackEvent(tavern_events.MESSAGE_SWIPED, () => {
        scheduleManagedTimeout(() => void updateDependentVariables(), 150);
      });
    }
    if (tavern_events.MESSAGE_DELETED) {
      trackEvent(tavern_events.MESSAGE_DELETED, () => {
        scheduleManagedTimeout(() => void updateDependentVariables(), 150);
      });
    }
  }

  if (typeof tavern_events !== 'undefined' && tavern_events.CHAT_CHANGED) {
    trackEvent(tavern_events.CHAT_CHANGED, () => {
      lastStartupMaintenanceKey = '';
      scheduleCurrentChatUserInfoSync('聊天切换', [300, 1200, 3500]);
      scheduleManagedTimeout(() => {
        void runUnifiedStartupMaintenance('聊天切换');
      }, 300);
    });
    console.info('[性斗学园脚本] 已注册聊天切换用户人设同步监听器');
  } else {
    console.warn('[性斗学园脚本] tavern_events.CHAT_CHANGED 不可用，无法监听聊天切换同步用户人设');
  }

  async function waitForMvuReady(maxRetries = 20, interval = 500): Promise<boolean> {
    for (let i = 0; i < maxRetries; i++) {
      if (stopped) return false;
      if (await waitForMvu()) {
        console.info(`[性斗学园脚本] MVU 已就绪 (第 ${i + 1} 次检查)`);
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    console.error('[性斗学园脚本] 等待 MVU 初始化超时');
    return false;
  }

  const runInitialMaintenance = () => {
    if (stopped) return;
    if (options.showLifecycleToasts && typeof toastr !== 'undefined') {
      toastr.success('性斗学园数值计算脚本已启动', '脚本加载成功', {
        timeOut: 3000,
        progressBar: true,
      });
    }

    const startTask = async () => {
      const mvuReady = await waitForMvuReady();
      if (stopped) return;
      if (!mvuReady) {
        if (options.showLifecycleToasts && typeof toastr !== 'undefined') {
          toastr.error('MVU 初始化超时，脚本功能可能受限', '初始化警告', { timeOut: 5000 });
        }
        return;
      }

      registerMvuEventListeners();
      console.info('[性斗学园脚本] 初始化：开始首次合并维护');
      scheduleCurrentChatUserInfoSync('脚本初始化', [150, 1200, 3500]);
      await runUnifiedStartupMaintenance('脚本初始化');
    };

    if (typeof errorCatched === 'function') {
      void errorCatched(startTask)();
    } else {
      void startTask().catch(error => console.error('[性斗学园脚本] 初始化失败:', error));
    }

    if (!options.isForkMaintenance) {
      periodicUpdateTimer = setInterval(async () => {
        if (!stopped && !isUpdating) {
          await updateDependentVariables();
        }
      }, 10000);
    }
  };

  if (isBuiltIn) {
    runInitialMaintenance();
    console.info('[性斗学园维护运行时] 已内置接管（零 iframe 模式）');
  } else if (typeof $ === 'function') {
    $(runInitialMaintenance);
  } else {
    runInitialMaintenance();
  }

  return { isPrimary: true, scriptHostWindow, stop };
}
