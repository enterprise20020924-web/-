import _ from 'lodash';
import {
  BaseAttributes,
  BonusStats,
  DerivedCombatStats,
  calculateDerivedCombatStats,
  createEmptyBonusStats,
  mergeBonusStats,
  normalizeBonusStats,
} from './combatMath';
import { calculateBonusFromStatusList, StatusList } from './statusEngine';
import { getXiaoyeyueLightDarkDynamicBonusCorrection } from './xiaoyeyueMagicGirl';

export function readNumber(data: any, path: string, fallback: number): number {
  const value = Number(_.get(data, path, fallback));
  return Number.isFinite(value) ? value : fallback;
}

function getFirstTalentBonus(statData: any): BonusStats {
  const talents = _.get(statData, '技能系统.$天赋', {});
  if (!talents || typeof talents !== 'object') {
    return createEmptyBonusStats();
  }

  const firstTalent = Object.values(talents)[0] as any;
  return normalizeBonusStats(firstTalent?.天赋效果);
}

export function calculateEquipmentBonus(statData: any): BonusStats {
  const slots = _.get(statData, '物品系统._装备栏', {});
  if (!slots || typeof slots !== 'object') {
    return createEmptyBonusStats();
  }

  const slotBonuses = Object.values(slots)
    .map((item: any) => normalizeBonusStats(item?.加成属性))
    .filter(bonus => Object.values(bonus).some(value => value !== 0));

  return mergeBonusStats(...slotBonuses);
}

export function getPermanentBonus(statData: any): BonusStats {
  const permanentStatusList = _.get(statData, '永久状态.状态列表', {}) as StatusList;
  return mergeBonusStats(
    calculateBonusFromStatusList(permanentStatusList),
    getXiaoyeyueLightDarkDynamicBonusCorrection(statData, permanentStatusList),
  );
}

export function getTemporaryBonus(statData: any): BonusStats {
  return calculateBonusFromStatusList(_.get(statData, '临时状态.状态列表', {}) as StatusList);
}

function getPlayerBaseAttributes(statData: any): BaseAttributes {
  return {
    charm: readNumber(statData, '基础属性._魅力', 10),
    luck: readNumber(statData, '基础属性._幸运', 10),
    evasion: readNumber(statData, '基础属性._闪避率', 0),
    crit: readNumber(statData, '基础属性._暴击率', 0),
  };
}

export function getPlayerBonusSources(statData: any): BonusStats[] {
  return [
    normalizeBonusStats({
      基础性斗力加成: readNumber(statData, '基础属性._性斗力加成', 0),
      基础性斗力成算: readNumber(statData, '基础属性._性斗力成算', 0),
      基础忍耐力加成: readNumber(statData, '基础属性._忍耐力加成', 0),
      基础忍耐力成算: readNumber(statData, '基础属性._忍耐力成算', 0),
    }),
    getTemporaryBonus(statData),
    getPermanentBonus(statData),
    calculateEquipmentBonus(statData),
    getFirstTalentBonus(statData),
  ];
}

export function getPlayerDerivedStats(statData: any): DerivedCombatStats {
  const statusList = _.get(statData, '临时状态.状态列表', {}) as StatusList;

  return calculateDerivedCombatStats({
    level: readNumber(statData, '角色基础._等级', 1),
    potential: readNumber(statData, '核心状态._潜力', 5),
    baseAttributes: getPlayerBaseAttributes(statData),
    bonusSources: getPlayerBonusSources(statData),
    postOrgasm: '贤者时间' in statusList,
    exhausted: '虚脱' in statusList,
  });
}
