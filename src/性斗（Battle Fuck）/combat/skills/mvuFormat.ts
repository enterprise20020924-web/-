import { BuffType, DamageSource, type SkillData } from '../types';

const sourceMap: Record<string, '性斗力' | '魅力' | '幸运' | '固定值' | '目标快感'> = {
  [DamageSource.SEX_POWER]: '性斗力',
  [DamageSource.CHARM]: '魅力',
  [DamageSource.LUCK]: '幸运',
  [DamageSource.FIXED]: '固定值',
  [DamageSource.TARGET_PLEASURE]: '目标快感',
};

const enemyDebuffTypes = new Set<BuffType>([
  BuffType.BIND,
  BuffType.SENSITIVE,
  BuffType.ATK_DOWN,
  BuffType.DEF_DOWN,
  BuffType.DODGE_DOWN,
  BuffType.CRIT_DOWN,
  BuffType.LUCK_DOWN,
  BuffType.CHARM_DOWN,
  BuffType.FATIGUE,
  BuffType.DOT_LUST,
]);

const buffTypeMap: Partial<
  Record<
    string,
    | '性斗力'
    | '忍耐力'
    | '魅力'
    | '幸运'
    | '闪避率'
    | '暴击率'
    | '束缚'
    | '持续快感'
    | '持续耐力'
    | '敏感'
    | '乏力'
    | '集中'
  >
> = {
  [BuffType.BIND]: '束缚',
  [BuffType.SENSITIVE]: '敏感',
  [BuffType.DODGE_UP]: '闪避率',
  [BuffType.DODGE_DOWN]: '闪避率',
  [BuffType.ATK_UP]: '性斗力',
  [BuffType.ATK_DOWN]: '性斗力',
  [BuffType.CRIT_UP]: '暴击率',
  [BuffType.CRIT_DOWN]: '暴击率',
  [BuffType.LUCK_DOWN]: '幸运',
  [BuffType.CHARM_DOWN]: '魅力',
  [BuffType.DEF_UP]: '忍耐力',
  [BuffType.DEF_DOWN]: '忍耐力',
  [BuffType.FATIGUE]: '乏力',
  [BuffType.FOCUS]: '集中',
  [BuffType.DOT_LUST]: '持续快感',
  [BuffType.REGEN]: '持续耐力',
};

/**
 * 将技能数据转换为MVU Schema格式
 */
export function convertToMvuSkillFormat(skill: SkillData) {
  const damageSource = sourceMap[skill.damageFormula[0]?.source] || '性斗力';

  // 构建效果列表
  const effectList: Record<string, any> = {};
  if (skill.buffs && skill.buffs.length > 0) {
    skill.buffs.forEach((buff, index) => {
      const effectType = buffTypeMap[buff.type];
      if (!effectType) {
        return;
      }
      let effectValue = buff.value;

      // 束缚效果值为0，持续回合数决定束缚时长；debuff使用负值
      if (buff.type === BuffType.BIND) {
        effectValue = 0; // 束缚效果值为0，通过持续回合数来控制
      } else if (
        buff.type === BuffType.DODGE_DOWN ||
        buff.type === BuffType.ATK_DOWN ||
        buff.type === BuffType.DEF_DOWN ||
        buff.type === BuffType.LUCK_DOWN ||
        buff.type === BuffType.CHARM_DOWN ||
        buff.type === BuffType.CRIT_DOWN
      ) {
        effectValue = -Math.abs(buff.value);
      }

      // 敌人技能：debuff 默认作用于玩家；buff 默认作用于敌人自身
      const isEnemyDebuff = enemyDebuffTypes.has(buff.type);
      effectList[`效果${index + 1}_${effectType}`] = {
        效果类型: effectType,
        效果值: effectValue,
        是否为百分比: buff.isPercent,
        持续回合数: buff.duration,
        是否作用敌人: isEnemyDebuff,
      };
    });
  }

  return {
    基本信息: {
      技能名称: skill.name,
      技能描述: skill.description,
      技能等级: 1,
      稀有度: 'B' as const,
    },
    冷却与消耗: {
      耐力消耗: skill.staminaCost,
      冷却回合数: skill.cooldown,
    },
    伤害与效果: {
      伤害来源: damageSource,
      系数: Math.round((skill.damageFormula[0]?.coefficient || 1) * 100),
      基础命中率: skill.accuracy,
      效果列表: effectList,
    },
    特殊机制: {
      是否忽视防御: false,
      是否可被闪避: true,
    },
  };
}
