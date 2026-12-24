import type { BonusStats } from '../shared/combatMath';
import { DamageSource, SkillType, type Skill } from './types';

export const MAGIC_GIRL_IDENTITY_ID = 'f_magic_girl';

export const MAGIC_GIRL_TRANSFORM_ID = 'u_magic_girl_transform';
export const MAGIC_GIRL_TRANSFORM_NAME = '魔装显现·塞蕾娜克西娅';
export const MAGIC_GIRL_TRANSFORM_FORM_NAME = '魔装影姬塞蕾娜克西娅';
export const MAGIC_GIRL_TRANSFORM_STATUS_KEY = '魔装影姬·塞蕾娜克西娅';
export const MAGIC_GIRL_TRANSFORM_LOCKED_HIT_RATE = 90;
export const MAGIC_GIRL_TRANSFORM_STAMINA_COST_MULTIPLIER = 0.5;
export const MAGIC_GIRL_TRANSFORM_PLEASURE_GAIN_MULTIPLIER = 0.5;
export const MAGIC_GIRL_TRANSFORM_DISMANTLE_MARGIN = 50;
export const MAGIC_GIRL_BOND_MAX = 100;

export const MAGIC_GIRL_SLASH_SKILL_ID = 'u_moonshadow_mana_slash';
export const MAGIC_GIRL_SLASH_SKILL_NAME = '月影剑魔力斩击';
export const MAGIC_GIRL_SLASH_BASE_STAMINA_COST = 50;
export const MAGIC_GIRL_SLASH_SEX_POWER_COEFF = 200;
export const MAGIC_GIRL_SLASH_STAMINA_TRUE_DAMAGE_DIVISOR = 4;

export const MAGIC_GIRL_TRANSFORM_PORTRAIT_FILE = '小夜月静夜_魔装影姬.png';
const TRANSFORM_PORTRAIT_PATH = ['llm1', '全身立绘', MAGIC_GIRL_TRANSFORM_PORTRAIT_FILE]
  .map(encodeURIComponent)
  .join('/');
export const MAGIC_GIRL_TRANSFORM_PORTRAIT_URL = `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/${TRANSFORM_PORTRAIT_PATH}`;
export const MAGIC_GIRL_TRANSFORM_PORTRAIT_FALLBACK_URL = `https://raw.githubusercontent.com/enterprise20020924-web/-/main/${TRANSFORM_PORTRAIT_PATH}`;

export const MAGIC_GIRL_ULTIMATE_ID = 'u_blazar_starburst';
export const MAGIC_GIRL_ULTIMATE_NAME = '耀变体究极星爆';
export const MAGIC_GIRL_ULTIMATE_SUBTITLE = '魔装影姬专属奥义';
export const MAGIC_GIRL_ULTIMATE_USES_PER_BATTLE = 1;

export const MAGIC_GIRL_TRANSFORM_NARRATION_GUIDE =
  '打个响指变身为塞蕾娜克西娅，短发化作内侧闪烁星芒的银色长发，鬓边别起新月浅蓝发饰，换上流动发光青蓝纹路的黑蓝无袖魔装与纯白裤袜，月影剑凝于掌心';

export const MAGIC_GIRL_SLASH_NARRATION_GUIDE =
  '高举月影剑于头顶并聚焦魔力于剑身，随后劈下释放魔力洪流斩击';

export const MAGIC_GIRL_ULTIMATE_DESCRIPTION =
  '需处于魔装形态。将自身快感推至「最大快感 - 1」（保留 1 点），消耗余量转为等额必中真伤（无视防御、上限与闪避，不触发反弹与共鸣）。每场 1 次，0 体力，施放后解体。';

export const MAGIC_GIRL_ULTIMATE_NARRATION_GUIDE =
  '集结所有储存的魔力并展开光翼快速飞行至目标眼前抓紧目标，随后燃烧所有魔力，如超新星爆发一般扩散冲击目标，会直接导致解体';

export interface MagicGirlTransformBonuses {
  bondValue: number;
  bondMax: number;
  bondTiers: number;
  baseBonus: BonusStats;
  bondBonus: BonusStats;
  totalBonus: BonusStats;
  summaryText: string;
  bondSummaryText: string;
}

export interface MagicGirlTransformPlan {
  canTransform: boolean;
  reason: 'ready' | 'already_transformed' | 'dismantled' | 'bound' | 'low_margin';
  remainingPleasureMargin: number;
  staminaRefillAmount: number;
  lockedHitRate: number;
  staminaCostMultiplier: number;
  pleasureGainMultiplier: number;
  dismantleMargin: number;
  bonuses: MagicGirlTransformBonuses;
}

export interface BlazarStarburstPlan {
  canCast: boolean;
  reason: 'ready' | 'not_transformed' | 'used' | 'bound' | 'no_margin';
  beforePleasure: number;
  maxPleasure: number;
  targetPleasure: number;
  sacrificedPleasure: number;
  trueDamage: number;
}

export interface MagicGirlTransformSkillView {
  id: string;
  name: string;
  formName: string;
  canCast: boolean;
  transformed: boolean;
  dismantled: boolean;
  disabledReason: string;
  remainingPleasureMargin: number;
  dismantleMargin: number;
  lockedHitRate: number;
  staminaCostMultiplier: number;
  pleasureGainMultiplier: number;
  bondValue: number;
  bondMax: number;
  bondTiers: number;
  summaryText: string;
  bondSummaryText: string;
}

export interface MagicGirlUltimateView {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  transformed: boolean;
  dismantled: boolean;
  formName: string;
  transformedPortraitUrl: string;
  transformedPortraitFallbackUrl: string;
  lockedHitRate: number;
  dismantleMargin: number;
  remainingPleasureMargin: number;
  bondValue: number;
  bondMax: number;
  bondTiers: number;
  transformSkill: MagicGirlTransformSkillView;
  remainingUses: number;
  maxUses: number;
  canCast: boolean;
  disabledReason: string;
  beforePleasure: number;
  maxPleasure: number;
  targetPleasure: number;
  sacrificedPleasure: number;
  trueDamage: number;
  willBreak: boolean;
}

function unwrapMvuScalar(value: unknown): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return String(raw ?? '').trim();
}

function normalizeStatusKey(name: string): string {
  return String(name || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim();
}

/** 识别魔装影姬身份（兼容已存身份 ID、角色基础.身份与早期旧档永久状态）。 */
export function isMagicGirlUltimateOwner(params: {
  identityId?: string | null;
  statData?: Record<string, any> | null;
}): boolean {
  const identityId = String(params.identityId ?? '').trim();
  if (identityId === MAGIC_GIRL_IDENTITY_ID) {
    return true;
  }

  const statData = params.statData;
  if (!statData || typeof statData !== 'object') {
    return false;
  }

  const identityName = unwrapMvuScalar(statData.角色基础?.身份);
  if (identityName === '魔装影姬' || identityName === '魔法少女' || identityName === MAGIC_GIRL_IDENTITY_ID) {
    return true;
  }

  const permanentStatusList = statData.永久状态?.状态列表;
  if (permanentStatusList && typeof permanentStatusList === 'object' && !Array.isArray(permanentStatusList)) {
    for (const key of Object.keys(permanentStatusList)) {
      const normalized = normalizeStatusKey(key);
      if (normalized === '魔装影姬' || normalized === '光与暗交融的魔法少女') {
        return true;
      }
    }
  }

  return false;
}

/**
 * 计算「魔装影姬塞蕾娜克西娅」变身形态属性加成：
 * - 基础形态加成：性斗力成算 +25%、忍耐力成算 +25%、暴击率 +10%、闪避率 +8%
 * - 羁绊 [Link] 联动（每 10 点羁绊值 = 1 阶，上限 100 点 / 10 阶）：
 *   每阶额外提供 性斗力成算 +5%、忍耐力成算 +5%、暴击率 +1%、闪避率 +1%、魅力 +3、幸运 +3
 */
export function calculateMagicGirlTransformBonuses(bondValueInput: number): MagicGirlTransformBonuses {
  const rawBond = Number(bondValueInput);
  const bondValue = Math.max(0, Math.min(MAGIC_GIRL_BOND_MAX, Math.floor(Number.isFinite(rawBond) ? rawBond : 0)));
  const bondTiers = Math.floor(bondValue / 10);

  const baseBonus: BonusStats = {
    魅力加成: 0,
    幸运加成: 0,
    基础性斗力加成: 0,
    基础性斗力成算: 25,
    基础忍耐力加成: 0,
    基础忍耐力成算: 25,
    闪避率加成: 8,
    暴击率加成: 10,
  };

  const bondBonus: BonusStats = {
    魅力加成: bondTiers * 3,
    幸运加成: bondTiers * 3,
    基础性斗力加成: 0,
    基础性斗力成算: bondTiers * 5,
    基础忍耐力加成: 0,
    基础忍耐力成算: bondTiers * 5,
    闪避率加成: bondTiers,
    暴击率加成: bondTiers,
  };

  const totalBonus: BonusStats = {
    魅力加成: baseBonus.魅力加成 + bondBonus.魅力加成,
    幸运加成: baseBonus.幸运加成 + bondBonus.幸运加成,
    基础性斗力加成: 0,
    基础性斗力成算: baseBonus.基础性斗力成算 + bondBonus.基础性斗力成算,
    基础忍耐力加成: 0,
    基础忍耐力成算: baseBonus.基础忍耐力成算 + bondBonus.基础忍耐力成算,
    闪避率加成: baseBonus.闪避率加成 + bondBonus.闪避率加成,
    暴击率加成: baseBonus.暴击率加成 + bondBonus.暴击率加成,
  };

  const totalParts = [
    `性斗力成算+${totalBonus.基础性斗力成算}%`,
    `忍耐力成算+${totalBonus.基础忍耐力成算}%`,
    `暴击率+${totalBonus.暴击率加成}%`,
    `闪避率+${totalBonus.闪避率加成}%`,
  ];
  if (totalBonus.魅力加成 > 0) totalParts.push(`魅力+${totalBonus.魅力加成}`);
  if (totalBonus.幸运加成 > 0) totalParts.push(`幸运+${totalBonus.幸运加成}`);

  const bondSummaryText =
    bondTiers > 0
      ? `情感Link（羁绊 ${bondValue}/${MAGIC_GIRL_BOND_MAX}）：额外性斗力/忍耐力成算+${bondBonus.基础性斗力成算}%、暴击/闪避+${bondBonus.暴击率加成}%、魅力/幸运+${bondBonus.魅力加成}`
      : `情感Link（羁绊 0/${MAGIC_GIRL_BOND_MAX}）：暂无额外羁绊加成（每名好感≥80角色提供10羁绊值）`;

  return {
    bondValue,
    bondMax: MAGIC_GIRL_BOND_MAX,
    bondTiers,
    baseBonus,
    bondBonus,
    totalBonus,
    summaryText: totalParts.join('、'),
    bondSummaryText,
  };
}

export function calculateMoonshadowBonusTrueDamage(remainingStamina: number): number {
  const safeStamina = Number(remainingStamina);
  if (!Number.isFinite(safeStamina) || safeStamina <= 0) {
    return 0;
  }
  return Math.floor(safeStamina / MAGIC_GIRL_SLASH_STAMINA_TRUE_DAMAGE_DIVISOR);
}

/** 构造魔装影姬专属 EX 小技能「月影剑魔力斩击」（运行态注入，不污染 MVU 主动技能表）。 */
export function createMoonshadowManaSlashSkill(): Skill {
  const description = '造成 200% 性斗力伤害，附加当前剩余体力 1/4 固定真伤。消耗 50 体力（变身减半）。';
  return {
    id: MAGIC_GIRL_SLASH_SKILL_ID,
    name: MAGIC_GIRL_SLASH_SKILL_NAME,
    description,
    cost: MAGIC_GIRL_SLASH_BASE_STAMINA_COST,
    type: SkillType.ATTACK,
    cooldown: 0,
    currentCooldown: 0,
    data: {
      id: MAGIC_GIRL_SLASH_SKILL_ID,
      name: MAGIC_GIRL_SLASH_SKILL_NAME,
      description,
      effectDescription: '造成 200% 性斗力伤害 + 当前剩余体力 1/4 固定真伤（无视防御与上限）。',
      damageDescription: '200% 性斗力伤害 + 剩余体力 1/4 固定真伤',
      type: SkillType.ATTACK,
      rarity: 'EX',
      staminaCost: MAGIC_GIRL_SLASH_BASE_STAMINA_COST,
      cooldown: 0,
      castTime: 0,
      damageFormula: [
        {
          source: DamageSource.SEX_POWER,
          coefficient: MAGIC_GIRL_SLASH_SEX_POWER_COEFF / 100,
          baseValue: 0,
        },
      ],
      powerCoeff: MAGIC_GIRL_SLASH_SEX_POWER_COEFF,
      damageSource: DamageSource.SEX_POWER,
      accuracy: 100,
      accuracyModifier: 100,
      critModifier: 0,
      buffs: [],
      canBeReflected: false,
      hitCount: 1,
      tags: ['magic_girl', 'ex_slash'],
    },
  };
}

export function shouldDismantleMagicGirlTransform(params: {
  isTransformed: boolean;
  playerCurrentPleasure: number;
  playerMaxPleasure: number;
}): { shouldDismantle: boolean; remainingMargin: number } {
  const maxPleasure = Math.max(1, Math.floor(Number(params.playerMaxPleasure) || 0));
  const currentPleasure = Math.max(0, Math.floor(Number(params.playerCurrentPleasure) || 0));
  const remainingMargin = Math.max(0, maxPleasure - currentPleasure);
  return {
    shouldDismantle: Boolean(params.isTransformed) && remainingMargin < MAGIC_GIRL_TRANSFORM_DISMANTLE_MARGIN,
    remainingMargin,
  };
}

/**
 * 魔装解体后，最大快感上限会因失去变身忍耐力成算加成而回落；
 * 若解体前尚未达到高潮，按距高潮剩余阈值映射到回落后的新上限，
 * 避免解体瞬间把原本的剩余容错或星爆的 1 点保底误判成直接高潮。
 */
export function remapPleasureAfterDismantle(params: {
  beforePleasure: number;
  beforeMaxPleasure: number;
  afterMaxPleasure: number;
}): number {
  const beforeMax = Math.max(1, Math.floor(Number(params.beforeMaxPleasure) || 0));
  const afterMax = Math.max(1, Math.floor(Number(params.afterMaxPleasure) || 0));
  const beforePleasure = Math.max(0, Math.floor(Number(params.beforePleasure) || 0));
  if (beforePleasure >= beforeMax) {
    return afterMax;
  }
  const preservedMargin = Math.max(1, beforeMax - beforePleasure);
  return Math.max(0, Math.min(afterMax - 1, afterMax - preservedMargin, beforePleasure));
}

export function resolveMagicGirlTransformPlan(params: {
  isTransformed: boolean;
  transformUsed?: boolean;
  playerBoundTurns?: number;
  playerCurrentPleasure?: number;
  playerMaxPleasure: number;
  playerCurrentEndurance?: number;
  playerMaxEndurance: number;
  bondValue: number;
}): MagicGirlTransformPlan {
  const maxPleasure = Math.max(1, Math.floor(Number(params.playerMaxPleasure) || 0));
  const currentPleasure = Math.max(0, Math.min(maxPleasure, Math.floor(Number(params.playerCurrentPleasure) || 0)));
  const remainingPleasureMargin = Math.max(0, maxPleasure - currentPleasure);
  const maxEndurance = Math.max(1, Math.floor(Number(params.playerMaxEndurance) || 0));
  const currentEndurance = Math.max(0, Math.min(maxEndurance, Math.floor(Number(params.playerCurrentEndurance ?? maxEndurance) || 0)));
  const staminaRefillAmount = Math.max(0, maxEndurance - currentEndurance);
  const bonuses = calculateMagicGirlTransformBonuses(params.bondValue);
  const boundTurns = Math.max(0, Math.floor(Number(params.playerBoundTurns) || 0));

  const baseResult = {
    remainingPleasureMargin,
    staminaRefillAmount,
    lockedHitRate: MAGIC_GIRL_TRANSFORM_LOCKED_HIT_RATE,
    staminaCostMultiplier: MAGIC_GIRL_TRANSFORM_STAMINA_COST_MULTIPLIER,
    pleasureGainMultiplier: MAGIC_GIRL_TRANSFORM_PLEASURE_GAIN_MULTIPLIER,
    dismantleMargin: MAGIC_GIRL_TRANSFORM_DISMANTLE_MARGIN,
    bonuses,
  };

  if (params.isTransformed) {
    return {
      canTransform: false,
      reason: 'already_transformed',
      ...baseResult,
    };
  }

  if (params.transformUsed) {
    return {
      canTransform: false,
      reason: 'dismantled',
      ...baseResult,
    };
  }

  if (boundTurns > 0) {
    return {
      canTransform: false,
      reason: 'bound',
      ...baseResult,
    };
  }

  if (remainingPleasureMargin < MAGIC_GIRL_TRANSFORM_DISMANTLE_MARGIN) {
    return {
      canTransform: false,
      reason: 'low_margin',
      ...baseResult,
    };
  }

  return {
    canTransform: true,
    reason: 'ready',
    ...baseResult,
  };
}

export function getMagicGirlTransformDisabledReason(plan: MagicGirlTransformPlan): string {
  switch (plan.reason) {
    case 'already_transformed':
      return `已处于【${MAGIC_GIRL_TRANSFORM_FORM_NAME}】形态（锁命 90% · 双减半 · 距高潮 < ${plan.dismantleMargin} 强制解体）`;
    case 'dismantled':
      return '本场魔装已强制解体，无法再次变身';
    case 'bound':
      return '当前处于束缚状态，需先挣脱束缚才能发动变身';
    case 'low_margin':
      return `距高潮阈值仅剩 ${plan.remainingPleasureMargin} 点（低于 ${plan.dismantleMargin} 点），无法维持魔装形态`;
    default:
      return '';
  }
}

/**
 * 计算「耀变体究极星爆」的背水献祭消耗与等额真实伤害：
 * 需先处于「魔装影姬塞蕾娜克西娅」形态；将自身快感直接推升至 maxPleasure - 1（距高潮仅留 1 点保底），
 * 消耗掉的余量 (maxPleasure - 1 - currentPleasure) 等额化作不可回避真实伤害。
 */
export function resolveBlazarStarburstPlan(params: {
  isTransformed: boolean;
  playerCurrentPleasure: number;
  playerMaxPleasure: number;
  remainingUses: number;
  playerBoundTurns?: number;
}): BlazarStarburstPlan {
  const maxPleasure = Math.max(1, Math.floor(Number(params.playerMaxPleasure) || 0));
  const beforePleasure = Math.max(0, Math.min(maxPleasure, Math.floor(Number(params.playerCurrentPleasure) || 0)));
  const reserveTarget = Math.max(0, maxPleasure - 1);
  const sacrificedPleasure = Math.max(0, reserveTarget - beforePleasure);
  const targetPleasure = beforePleasure + sacrificedPleasure;
  const remainingUses = Math.max(0, Math.floor(Number(params.remainingUses) || 0));
  const boundTurns = Math.max(0, Math.floor(Number(params.playerBoundTurns) || 0));

  if (remainingUses <= 0) {
    return {
      canCast: false,
      reason: 'used',
      beforePleasure,
      maxPleasure,
      targetPleasure,
      sacrificedPleasure,
      trueDamage: sacrificedPleasure,
    };
  }

  if (!params.isTransformed) {
    return {
      canCast: false,
      reason: 'not_transformed',
      beforePleasure,
      maxPleasure,
      targetPleasure,
      sacrificedPleasure,
      trueDamage: sacrificedPleasure,
    };
  }

  if (boundTurns > 0) {
    return {
      canCast: false,
      reason: 'bound',
      beforePleasure,
      maxPleasure,
      targetPleasure,
      sacrificedPleasure,
      trueDamage: sacrificedPleasure,
    };
  }

  if (sacrificedPleasure <= 0) {
    return {
      canCast: false,
      reason: 'no_margin',
      beforePleasure,
      maxPleasure,
      targetPleasure,
      sacrificedPleasure: 0,
      trueDamage: 0,
    };
  }

  return {
    canCast: true,
    reason: 'ready',
    beforePleasure,
    maxPleasure,
    targetPleasure,
    sacrificedPleasure,
    trueDamage: sacrificedPleasure,
  };
}

export function getBlazarStarburstDisabledReason(plan: BlazarStarburstPlan): string {
  switch (plan.reason) {
    case 'not_transformed':
      return `需先发动【${MAGIC_GIRL_TRANSFORM_NAME}】进入${MAGIC_GIRL_TRANSFORM_FORM_NAME}形态`;
    case 'used':
      return `本场战斗已施放过【${MAGIC_GIRL_ULTIMATE_NAME}】`;
    case 'bound':
      return '当前处于束缚状态，需先挣脱束缚才能发动奥义';
    case 'no_margin':
      return '自身快感已达保底临界线（距高潮仅剩 1 点），没有可燃烧的余量';
    default:
      return '';
  }
}

export function buildMagicGirlUltimateView(params: {
  unlocked: boolean;
  isTransformed: boolean;
  transformUsed?: boolean;
  bondValue: number;
  playerCurrentPleasure: number;
  playerMaxPleasure: number;
  playerCurrentEndurance?: number;
  playerMaxEndurance: number;
  enemyCurrentPleasure: number;
  enemyMaxPleasure: number;
  remainingUses: number;
  playerBoundTurns: number;
}): MagicGirlUltimateView | null {
  if (!params.unlocked) {
    return null;
  }

  const transformUsed = Boolean(params.transformUsed || params.isTransformed);
  const dismantled = transformUsed && !params.isTransformed;

  const transformPlan = resolveMagicGirlTransformPlan({
    isTransformed: params.isTransformed,
    transformUsed,
    playerBoundTurns: params.playerBoundTurns,
    playerCurrentPleasure: params.playerCurrentPleasure,
    playerMaxPleasure: params.playerMaxPleasure,
    playerCurrentEndurance: params.playerCurrentEndurance,
    playerMaxEndurance: params.playerMaxEndurance,
    bondValue: params.bondValue,
  });

  const ultimatePlan = resolveBlazarStarburstPlan({
    isTransformed: params.isTransformed,
    playerCurrentPleasure: params.playerCurrentPleasure,
    playerMaxPleasure: params.playerMaxPleasure,
    remainingUses: params.remainingUses,
    playerBoundTurns: params.playerBoundTurns,
  });

  const enemyCurrent = Math.max(0, Math.floor(Number(params.enemyCurrentPleasure) || 0));
  const enemyMax = Math.max(1, Math.floor(Number(params.enemyMaxPleasure) || 0));
  const willBreak =
    ultimatePlan.canCast && ultimatePlan.trueDamage > 0 && enemyCurrent + ultimatePlan.trueDamage >= enemyMax;

  return {
    id: MAGIC_GIRL_ULTIMATE_ID,
    name: MAGIC_GIRL_ULTIMATE_NAME,
    subtitle: MAGIC_GIRL_ULTIMATE_SUBTITLE,
    description: MAGIC_GIRL_ULTIMATE_DESCRIPTION,
    transformed: params.isTransformed,
    dismantled,
    formName: MAGIC_GIRL_TRANSFORM_FORM_NAME,
    transformedPortraitUrl: MAGIC_GIRL_TRANSFORM_PORTRAIT_URL,
    transformedPortraitFallbackUrl: MAGIC_GIRL_TRANSFORM_PORTRAIT_FALLBACK_URL,
    lockedHitRate: MAGIC_GIRL_TRANSFORM_LOCKED_HIT_RATE,
    dismantleMargin: MAGIC_GIRL_TRANSFORM_DISMANTLE_MARGIN,
    remainingPleasureMargin: transformPlan.remainingPleasureMargin,
    bondValue: transformPlan.bonuses.bondValue,
    bondMax: transformPlan.bonuses.bondMax,
    bondTiers: transformPlan.bonuses.bondTiers,
    transformSkill: {
      id: MAGIC_GIRL_TRANSFORM_ID,
      name: MAGIC_GIRL_TRANSFORM_NAME,
      formName: MAGIC_GIRL_TRANSFORM_FORM_NAME,
      canCast: transformPlan.canTransform,
      transformed: params.isTransformed,
      dismantled,
      disabledReason: getMagicGirlTransformDisabledReason(transformPlan),
      remainingPleasureMargin: transformPlan.remainingPleasureMargin,
      dismantleMargin: transformPlan.dismantleMargin,
      lockedHitRate: transformPlan.lockedHitRate,
      staminaCostMultiplier: transformPlan.staminaCostMultiplier,
      pleasureGainMultiplier: transformPlan.pleasureGainMultiplier,
      bondValue: transformPlan.bonuses.bondValue,
      bondMax: transformPlan.bonuses.bondMax,
      bondTiers: transformPlan.bonuses.bondTiers,
      summaryText: transformPlan.bonuses.summaryText,
      bondSummaryText: transformPlan.bonuses.bondSummaryText,
    },
    remainingUses: Math.max(0, Math.floor(Number(params.remainingUses) || 0)),
    maxUses: MAGIC_GIRL_ULTIMATE_USES_PER_BATTLE,
    canCast: ultimatePlan.canCast,
    disabledReason: getBlazarStarburstDisabledReason(ultimatePlan),
    beforePleasure: ultimatePlan.beforePleasure,
    maxPleasure: ultimatePlan.maxPleasure,
    targetPleasure: ultimatePlan.targetPleasure,
    sacrificedPleasure: ultimatePlan.sacrificedPleasure,
    trueDamage: ultimatePlan.trueDamage,
    willBreak,
  };
}
