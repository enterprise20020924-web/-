/**
 * 战斗数值辅助函数。
 *
 * v2 变量结构只持久化事实；性斗力、忍耐力等派生数值统一交给 shared selector 计算。
 */

import { getPlayerDerivedStats } from '../../shared/statSelectors';

export const POST_ORGASM_SEX_POWER_REDUCTION = 0.2;
export const POST_ORGASM_ENDURANCE_BOOST = 0.1;
export const EXHAUSTION_STAMINA_REDUCTION = 0.3;

export interface MvuCombatData {
  角色基础: {
    _等级: number;
    经验值?: number;
  };
  核心状态: {
    _潜力: number;
    $最大耐力: number;
    $最大快感: number;
    $快感: number;
    $耐力: number;
  };
  基础属性?: {
    _魅力?: number;
    _幸运?: number;
    _闪避率?: number;
    _暴击率?: number;
  };
  物品系统?: any;
  永久状态?: any;
  临时状态?: any;
  性斗系统?: any;
  技能系统?: any;
}

export function calculateSexualCombatPower(data: MvuCombatData): number {
  return getPlayerDerivedStats(data).sexPower;
}

export function calculateEndurance(data: MvuCombatData): number {
  return getPlayerDerivedStats(data).endurance;
}

export function shouldTriggerOrgasm(lust: number, maxLust: number): boolean {
  return Number(lust) >= Number(maxLust);
}

export function handleOrgasm(data: MvuCombatData): any {
  return {
    核心状态: {
      $快感: 0,
    },
    临时状态: {
      状态列表: {
        ...(data.临时状态?.状态列表 || {}),
        贤者时间: {
          加成: {
            基础性斗力成算: -20,
            基础忍耐力成算: 10,
          },
          剩余回合: 3,
          描述: '高潮后的短暂状态',
        },
      },
    },
  };
}

export function isExhausted(orgasmCount: number, maxOrgasmCount: number): boolean {
  return Number(orgasmCount) >= Number(maxOrgasmCount);
}

export function extractCombatData(mvuData: any): MvuCombatData {
  const statData = mvuData?.stat_data || {};

  return {
    角色基础: {
      _等级: statData.角色基础?._等级 || 1,
      经验值: statData.角色基础?.经验值 || 0,
    },
    核心状态: {
      _潜力: statData.核心状态?._潜力 || 5,
      $最大耐力: statData.核心状态?.$最大耐力 || 100,
      $最大快感: statData.核心状态?.$最大快感 || 100,
      $快感: statData.核心状态?.$快感 || 0,
      $耐力: statData.核心状态?.$耐力 || 100,
    },
    基础属性: statData.基础属性,
    物品系统: statData.物品系统,
    永久状态: statData.永久状态,
    临时状态: statData.临时状态,
    性斗系统: statData.性斗系统,
    技能系统: statData.技能系统,
  };
}
