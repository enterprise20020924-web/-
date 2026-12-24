/**
 * 战斗计算系统
 * 实现伤害计算、闪避暴击判定等核心战斗逻辑
 */

import { toRaw } from 'vue';
import { BuffType, Character, DamageSource, SkillData, StatusEffect } from './types';

/**
 * 战斗结果
 */
export interface CombatResult {
  damage: number;
  isCritical: boolean;
  isDodged: boolean;
  actualDamage: number;
  logs: string[];
  hitCount: number; // 实际命中次数
  totalDamage: number; // 连击总伤害
  hits: {
    damage: number;
    isCritical: boolean;
    isDodged: boolean;
    /** 部分闪避：本次命中只造成 50% 快感伤害。 */
    isPartiallyDodged?: boolean;
  }[]; // 每次攻击的详情
}

/**
 * 计算技能基础伤害
 * @param attacker 攻击者
 * @param target 目标
 * @param skill 技能数据
 * @returns 基础伤害值
 */
export function calculateBaseDamage(attacker: Character, target: Character, skill: SkillData): number {
  let totalDamage = 0;

  for (const component of skill.damageFormula) {
    let sourceValue = 0;

    switch (component.source) {
      case DamageSource.SEX_POWER:
        sourceValue = attacker.stats.sexPower;
        break;
      case DamageSource.CHARM:
        sourceValue = attacker.stats.charm;
        break;
      case DamageSource.LUCK:
        sourceValue = attacker.stats.luck;
        break;
      case DamageSource.FIXED:
        sourceValue = 1;
        break;
      case DamageSource.TARGET_PLEASURE:
        sourceValue = target.stats.currentPleasure;
        break;
    }

    const componentDamage = sourceValue * component.coefficient + component.baseValue;
    totalDamage += componentDamage;
  }

  return Math.max(0, Math.floor(totalDamage));
}

/**
 * 应用非线性减伤模型（支持等级压制）
 *
 * 玩家攻击敌人时（isPlayerAttacking=true）：
 *   公式: 最终伤害 = 基础伤害 * 40 / (忍耐力 + 100 + 5 * max(0, 对方等级 - 我方等级))
 *   等级压制：敌人等级高于玩家时，额外增加减伤
 *
 * 敌人攻击玩家时（isPlayerAttacking=false）：
 *   公式: 最终伤害 = 基础伤害 * 40 / (忍耐力 + 100)
 *   无等级压制
 *
 * @param baseDamage 基础伤害
 * @param targetEndurance 目标的忍耐力
 * @param isPlayerAttacking 是否是玩家在攻击（true=玩家攻击敌人，false=敌人攻击玩家）
 * @param attackerLevel 攻击者等级
 * @param targetLevel 目标等级
 * @returns 减伤后的伤害
 */
export function applyDefenseReduction(
  baseDamage: number,
  targetEndurance: number,
  isPlayerAttacking: boolean = false,
  attackerLevel: number = 1,
  targetLevel: number = 1,
): number {
  // 计算等级压制加成（仅玩家攻击敌人时生效）
  let levelSuppression = 0;
  if (isPlayerAttacking) {
    levelSuppression = 5 * Math.max(0, targetLevel - attackerLevel);
  }

  // 非线性减伤公式：最终伤害 = 基础伤害 * 40 / (忍耐力 + 100 + 等级压制)
  const denominator = targetEndurance + 100 + levelSuppression;
  const finalDamage = (baseDamage * 40) / denominator;
  return Math.max(1, Math.floor(finalDamage));
}

/**
 * 判定闪避结果（未闪避、部分闪避或完全闪避）。
 * @param attackerLuck 攻击者幸运
 * @param targetEvasion 目标闪避率
 * @param skillAccuracy 技能命中率
 */
export type DodgeOutcome = 'none' | 'partial' | 'full';

export interface DodgeCheckResult {
  outcome: DodgeOutcome;
  /** 本次攻击最终使用的总闪避概率（0-70）。 */
  dodgeChance: number;
  partialDodgeChance: number;
  fullDodgeChance: number;
}

export interface DodgeChances {
  dodgeChance: number;
  partialDodgeChance: number;
  fullDodgeChance: number;
}

/**
 * 先由当前闪避率、技能命中和攻击者幸运算出有效总闪避率，再按开战时的构成比例拆分。
 * 因此命中修正会同比缩放部分闪避和完全闪避，不会优先消耗完全闪避区间。
 */
export function calculateDodgeChances(
  attackerLuck: number,
  targetEvasion: number,
  skillAccuracy: number,
  dodgeProfileEvasion: number = targetEvasion,
): DodgeChances {
  const finalAccuracy = skillAccuracy - targetEvasion + attackerLuck / 8;
  const clampedAccuracy = Math.max(10, Math.min(95, finalAccuracy));
  const dodgeChance = Math.max(0, Math.min(70, 100 - clampedAccuracy));

  const profileEvasion = Math.max(0, Math.min(70, dodgeProfileEvasion));
  const profilePartialChance = Math.min(60, profileEvasion);
  const profileFullChance = Math.max(0, profileEvasion - 60);

  // 开战闪避为 0 时没有可继承的构成；后续获得的闪避全部视为部分闪避。
  if (profileEvasion === 0) {
    return { dodgeChance, partialDodgeChance: dodgeChance, fullDodgeChance: 0 };
  }

  const partialDodgeChance = dodgeChance * (profilePartialChance / profileEvasion);
  const fullDodgeChance = dodgeChance * (profileFullChance / profileEvasion);
  return {
    dodgeChance,
    partialDodgeChance,
    fullDodgeChance,
  };
}

/**
 * 按一次随机投掷同时判定部分闪避和完全闪避。
 * 开战时前 60 个百分点对应“闪避 50% 快感”，60-70 的部分对应完全闪避；
 * 两个区间互斥，并在命中修正后保持开战时的比例。
 */
export function checkDodgeResult(
  attackerLuck: number,
  targetEvasion: number,
  skillAccuracy: number,
  dodgeProfileEvasion: number = targetEvasion,
): DodgeCheckResult {
  const chances = calculateDodgeChances(attackerLuck, targetEvasion, skillAccuracy, dodgeProfileEvasion);
  return { outcome: rollDodge(chances), ...chances };
}

function rollDodge(chances: DodgeChances): DodgeOutcome {
  const roll = Math.random() * 100;
  if (roll < chances.partialDodgeChance) return 'partial';
  return roll < chances.partialDodgeChance + chances.fullDodgeChance ? 'full' : 'none';
}

/** 兼容旧调用：仅将完全闪避视为 true，部分闪避仍属于命中。 */
export function checkDodge(
  attackerLuck: number,
  targetEvasion: number,
  skillAccuracy: number,
  dodgeProfileEvasion: number = targetEvasion,
): boolean {
  return checkDodgeResult(attackerLuck, targetEvasion, skillAccuracy, dodgeProfileEvasion).outcome === 'full';
}

/**
 * 判定是否暴击
 * @param attackerCrit 攻击者暴击率
 * @param attackerLuck 攻击者幸运
 * @param skillCritModifier 技能暴击修正
 * @returns 是否暴击
 */
export function checkCritical(
  attackerCrit: number,
  attackerLuck: number,
  skillCritModifier: number,
  critRateBonus = 0,
): boolean {
  return Math.random() * 100 < criticalChance(attackerCrit, attackerLuck, skillCritModifier, critRateBonus);
}

function criticalChance(crit: number, luck: number, skillBonus: number, bonus = 0) {
  return Math.max(0, Math.min(100, crit + luck / 8 + skillBonus + bonus));
}

/**
 * 应用buff效果到伤害
 * @param damage 原始伤害
 * @param attacker 攻击者
 * @param target 目标
 * @returns 修正后的伤害
 */
export function applyBuffModifiers(damage: number, attacker: Character, target: Character): number {
  return Math.max(1, Math.floor(damage * getDamageModifier(attacker, target)));
}

function getDamageModifier(attacker: Character, target: Character): number {
  let modifier = 1;

  // 检查攻击者的攻击力buff
  for (const effect of attacker.statusEffects) {
    if (effect.effect.type === BuffType.ATK_UP && effect.effect.isPercent) {
      modifier += effect.effect.value / 100;
    } else if (effect.effect.type === BuffType.ATK_DOWN && effect.effect.isPercent) {
      modifier -= effect.effect.value / 100;
    }
  }

  // 检查目标的防御力buff
  for (const effect of target.statusEffects) {
    if (effect.effect.type === BuffType.DEF_UP && effect.effect.isPercent) {
      modifier -= effect.effect.value / 100;
    } else if (effect.effect.type === BuffType.DEF_DOWN && effect.effect.isPercent) {
      modifier += effect.effect.value / 100;
    } else if (effect.effect.type === BuffType.SENSITIVE && effect.effect.isPercent) {
      modifier += effect.effect.value / 100;
    }
  }

  return modifier;
}

export type AttackModifiers = {
  guaranteedHit?: boolean;
  lockedHitRate?: number;
  guaranteedCrit?: boolean;
  damageMultiplier?: number;
  critDamageBoost?: number;
  extraHitCount?: number;
  critRateBonus?: number;
  attackerLevelOverride?: number;
  targetLevelOverride?: number;
};

function hitValues(
  attacker: Character,
  target: Character,
  base: number,
  isPlayer: boolean,
  mods: AttackModifiers | undefined,
  modifier: number,
  cap: number,
  critical: boolean,
  partial: boolean,
) {
  const criticalScale = 1.5 + (mods?.critDamageBoost || 0) / 100;
  let value = critical ? Math.floor(base * criticalScale) : base;
  const factor = mods?.damageMultiplier;
  if (factor && factor > 0 && factor !== 1) value = Math.floor(value * factor);
  const reduced = applyDefenseReduction(
    value,
    target.stats.baseEndurance,
    isPlayer,
    mods?.attackerLevelOverride ?? attacker.stats.level,
    mods?.targetLevelOverride ?? target.stats.level,
  );
  const beforeCap = Math.max(1, Math.floor(reduced * modifier));
  const bounded = Math.min(cap, beforeCap);
  return { damage: partial ? Math.floor(bounded * 0.5) : bounded, beforeCap, criticalScale };
}

function hitCountFor(skill: SkillData, mods?: AttackModifiers) {
  const raw = Number(skill.hitCount ?? 1);
  return (Number.isFinite(raw) ? Math.max(0, Math.floor(raw)) : 1) + (mods?.extraHitCount || 0);
}
function evadeFor(attacker: Character, target: Character, skill: SkillData, mods?: AttackModifiers) {
  const rate = mods?.lockedHitRate;
  const lockedHitRate = typeof rate === 'number' && Number.isFinite(rate) ? Math.min(100, Math.max(0, rate)) : null;
  const dodge =
    lockedHitRate !== null
      ? { dodgeChance: 100 - lockedHitRate, partialDodgeChance: 0, fullDodgeChance: 100 - lockedHitRate }
      : mods?.guaranteedHit
        ? null
        : calculateDodgeChances(
            attacker.stats.luck,
            target.stats.evasion,
            skill.accuracy,
            target.stats.dodgeProfileEvasion,
          );
  return { lockedHitRate, dodge };
}
export function forecastAttack(attacker: Character, target: Character, skill: SkillData, mods?: AttackModifiers) {
  const base = calculateBaseDamage(attacker, target, skill);
  const count = skill.damageFormula.length ? Math.max(0, hitCountFor(skill, mods)) : 0;
  const modifier = getDamageModifier(attacker, target),
    cap = Math.floor(target.stats.maxPleasure * 0.4);
  const hit = (critical: boolean, partial = false) =>
    hitValues(attacker, target, base, true, mods, modifier, cap, critical, partial).damage * count;
  const crit = mods?.guaranteedCrit
    ? 100
    : criticalChance(attacker.stats.crit, attacker.stats.luck, skill.critModifier, mods?.critRateBonus);
  const dodge = evadeFor(attacker, target, skill, mods).dodge ?? { partialDodgeChance: 0, fullDodgeChance: 0 };
  const normal = hit(crit >= 100);
  const high = crit > 0 ? hit(true) : normal;
  return {
    normal,
    high,
    low: dodge.fullDodgeChance > 0 ? 0 : dodge.partialDodgeChance > 0 ? hit(crit >= 100, true) : normal,
    count,
    crit,
    ...dodge,
  };
}

/**
 * 执行完整的战斗计算
 * @param attacker 攻击者
 * @param target 目标
 * @param skill 技能数据
 * @param isPlayerAttacking 是否是玩家在攻击（用于等级压制计算）
 * @returns 战斗结果
 */
export function executeAttack(
  attacker: Character,
  target: Character,
  skill: SkillData,
  isPlayerAttacking: boolean = false,
  talentModifiers?: AttackModifiers,
): CombatResult {
  attacker = toRaw(attacker);
  target = toRaw(target);
  skill = toRaw(skill);
  const logs: string[] = [];
  const hits: {
    damage: number;
    isCritical: boolean;
    isDodged: boolean;
    isPartiallyDodged?: boolean;
  }[] = [];

  // 获取连击次数，默认为1。hitCount=0 是纯支援/控制技能，不能被 || 误判为1段攻击。
  const extraHits = talentModifiers?.extraHitCount || 0;
  const hitCount = hitCountFor(skill, talentModifiers);

  if (extraHits > 0) {
    logs.push(`【天赋效果】连击+${extraHits}`);
  }
  let totalActualDamage = 0;
  let successfulHits = 0;
  let criticalHits = 0;

  if (hitCount <= 0 || skill.damageFormula.length === 0) {
    logs.push('技能无直接伤害');
    return {
      damage: 0,
      isCritical: false,
      isDodged: false,
      actualDamage: 0,
      logs,
      hitCount: 0,
      totalDamage: 0,
      hits,
    };
  }

  // 1. 计算基础伤害（每次攻击相同）
  const baseDamage = calculateBaseDamage(attacker, target, skill);

  if (hitCount > 1) {
    logs.push(`【${hitCount}连击技能】`);
  }
  logs.push(`单次基础伤害: ${baseDamage}`);

  const modifier = getDamageModifier(attacker, target);
  const maxPleasureCap = Math.floor(target.stats.maxPleasure * 0.4);
  const { dodge, lockedHitRate } = evadeFor(attacker, target, skill, talentModifiers);
  if (lockedHitRate !== null) {
    logs.push(`【魔装锁命】绝对命中率锁定为 ${lockedHitRate}%（无视双方增减益）`);
  }
  // 对每次攻击进行独立判定
  for (let i = 0; i < hitCount; i++) {
    if (hitCount > 1) {
      logs.push(`--- 第${i + 1}击 ---`);
    }

    // 2. 判定闪避（每次攻击独立判定，天赋可保证命中）
    const dodgeOutcome = dodge ? rollDodge(dodge) : 'none';
    if (dodgeOutcome === 'full') {
      hits.push({ damage: 0, isCritical: false, isDodged: true });
      logs.push(`${target.name} 完全闪避了攻击!`);
      if (hitCount > 1) {
        logs.push(`本次伤害: 0 (被完全闪避)`);
      }
      continue;
    }

    successfulHits++;
    const isPartiallyDodged = dodgeOutcome === 'partial';
    if (isPartiallyDodged) {
      logs.push(`${target.name} 部分闪避，本次快感伤害降低 50%`);
    }

    // 3. 判定暴击（每次攻击独立判定，天赋可保证暴击）
    const critical = talentModifiers?.guaranteedCrit
      ? true
      : checkCritical(
          attacker.stats.crit,
          attacker.stats.luck,
          skill.critModifier,
          talentModifiers?.critRateBonus || 0,
        );
    if (critical) criticalHits++;

    const {
      damage: finalDamage,
      beforeCap: damageBeforeCapAfterModifiers,
      criticalScale: critMultiplier,
    } = hitValues(
      attacker,
      target,
      baseDamage,
      isPlayerAttacking,
      talentModifiers,
      modifier,
      maxPleasureCap,
      critical,
      isPartiallyDodged,
    );

    if (critical) {
      if (talentModifiers?.critDamageBoost) {
        logs.push(`暴击! 伤害提升${Math.floor(critMultiplier * 100)}%（含天赋加成）`);
      } else {
        logs.push(`暴击! 伤害提升50%`);
      }
    } else {
      logs.push(`普通命中`);
    }

    // 应用外部伤害倍率（天赋、Boss机制等）
    if (
      talentModifiers?.damageMultiplier &&
      talentModifiers.damageMultiplier > 0 &&
      talentModifiers.damageMultiplier !== 1
    ) {
      logs.push(`伤害倍率: x${talentModifiers.damageMultiplier}`);
    }

    const cappedByLimit = damageBeforeCapAfterModifiers > maxPleasureCap;

    hits.push({ damage: finalDamage, isCritical: critical, isDodged: false, isPartiallyDodged });
    totalActualDamage += finalDamage;

    // 详细的伤害日志
    if (cappedByLimit) {
      logs.push(`伤害计算: ${damageBeforeCapAfterModifiers} → ${finalDamage} (受40%上限限制)`);
    } else {
      logs.push(`本次伤害: ${finalDamage}`);
    }
  }

  // 汇总日志
  if (hitCount > 1) {
    logs.push(`--- 连击汇总 ---`);
    logs.push(`命中: ${successfulHits}/${hitCount}次`);
    if (criticalHits > 0) {
      logs.push(`暴击: ${criticalHits}次`);
    }
    logs.push(`总伤害: ${totalActualDamage}`);
  }

  const result: CombatResult = {
    damage: baseDamage,
    isCritical: criticalHits > 0,
    isDodged: successfulHits === 0,
    actualDamage: totalActualDamage,
    logs: logs,
    hitCount: successfulHits,
    totalDamage: totalActualDamage,
    hits: hits,
  };

  return result;
}

/**
 * 应用技能的buff效果
 * @param target 目标角色
 * @param skill 技能数据
 */
export function applySkillBuffs(target: Character, skill: SkillData): string[] {
  const logs: string[] = [];

  if (!skill.buffs.length) return logs;
  const stacks = new Map<BuffType, { first: StatusEffect; count: number }>();
  for (const entry of target.statusEffects) {
    const stack = stacks.get(entry.effect.type);
    if (stack) stack.count++;
    else stacks.set(entry.effect.type, { first: entry, count: 1 });
  }
  for (const buff of skill.buffs) {
    const stack = stacks.get(buff.type);
    const name = getBuffName(buff.type);
    if (stack && !buff.stackable) {
      stack.first.duration = buff.duration;
      logs.push(`刷新了 ${stack.first.name} 的持续时间`);
    } else if (stack && buff.maxStacks && stack.count >= buff.maxStacks) {
      logs.push(`${name} 已达最大层数`);
    } else {
      const debuff = isDebuff(buff.type);
      const entry: StatusEffect = {
        id: `${buff.type}_${Date.now()}`,
        name,
        duration: buff.duration,
        icon: debuff ? '减益' : '增益',
        effect: buff,
        type: debuff ? 'debuff' : 'buff',
      };
      target.statusEffects.push(entry);
      if (stack) stack.count++;
      else stacks.set(buff.type, { first: entry, count: 1 });
      logs.push(stack ? `添加了 ${name} (${stack.count}层)` : `添加了 ${name}`);
    }
  }

  return logs;
}

/**
 * 更新所有状态效果的持续时间
 * @param character 角色
 */
export function updateStatusEffects(character: Character): string[] {
  const logs: string[] = [];

  // 减少持续时间并移除过期的效果
  character.statusEffects = character.statusEffects.filter(effect => {
    effect.duration--;
    if (effect.duration <= 0) {
      logs.push(`${character.name} 的 ${effect.name} 效果消失了`);
      return false;
    }
    return true;
  });

  // 处理持续伤害/回复效果
  for (const effect of character.statusEffects) {
    if (effect.effect.type === BuffType.DOT_LUST) {
      const lustChange = effect.effect.isPercent
        ? Math.floor((character.stats.currentPleasure * effect.effect.value) / 100)
        : effect.effect.value;
      character.stats.currentPleasure = Math.min(
        character.stats.maxPleasure,
        character.stats.currentPleasure + lustChange,
      );
      logs.push(`${character.name} 受到持续快感影响 (${lustChange > 0 ? '+' : ''}${lustChange})`);
    } else if (effect.effect.type === BuffType.REGEN) {
      const regenValue = effect.effect.isPercent
        ? Math.floor((character.stats.maxEndurance * effect.effect.value) / 100)
        : effect.effect.value;
      character.stats.currentEndurance = Math.min(
        character.stats.maxEndurance,
        character.stats.currentEndurance + regenValue,
      );
      logs.push(`${character.name} 回复了 ${regenValue} 点耐力`);
    }
  }

  return logs;
}

/**
 * 获取buff的中文名称
 */
const buffNames: Record<BuffType, string> = {
  [BuffType.ATK_UP]: '攻击提升',
  [BuffType.DEF_UP]: '防御提升',
  [BuffType.ATK_DOWN]: '攻击下降',
  [BuffType.DEF_DOWN]: '防御下降',
  [BuffType.SENSITIVE]: '敏感',
  [BuffType.BIND]: '束缚',
  [BuffType.DODGE_UP]: '闪避提升',
  [BuffType.DODGE_DOWN]: '闪避下降',
  [BuffType.CRIT_UP]: '暴击提升',
  [BuffType.CRIT_DOWN]: '暴击下降',
  [BuffType.LUCK_DOWN]: '幸运下降',
  [BuffType.CHARM_DOWN]: '魅力下降',
  [BuffType.FOCUS]: '集中',
  [BuffType.FATIGUE]: '乏力',
  [BuffType.DOT_LUST]: '持续快感',
  [BuffType.REGEN]: '持续回复',
};

function getBuffName(type: BuffType): string {
  return buffNames[type] || '未知效果';
}

/**
 * 判断是否为debuff
 */
const debuffs = new Set<BuffType>([
  BuffType.ATK_DOWN,
  BuffType.DEF_DOWN,
  BuffType.SENSITIVE,
  BuffType.BIND,
  BuffType.DODGE_DOWN,
  BuffType.CRIT_DOWN,
  BuffType.LUCK_DOWN,
  BuffType.CHARM_DOWN,
  BuffType.FATIGUE,
  BuffType.DOT_LUST,
]);

function isDebuff(type: BuffType): boolean {
  return debuffs.has(type);
}
