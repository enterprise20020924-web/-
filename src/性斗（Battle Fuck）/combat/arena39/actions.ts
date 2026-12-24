import { equipmentSkillConsumesTurn, tributeRange, validateMuxinlanHonorMedalUse } from '../combatPlayerActions';
import { bossState, getHeisakiSkillCostMultiplier } from '../bossSystem';
import { MAGIC_GIRL_SLASH_SKILL_ID, calculateMoonshadowBonusTrueDamage } from '../magicGirlUltimate';
import type { ActionView, StageProps, Tab } from './stage-types';
import { skillEmblem } from './skillEmblem';
export const tabs: Record<Tab, string> = {
  skills: '招式',
  equipment: '装备技',
  items: '道具',
  standby: '待机',
  special: '特殊回应',
  ultimate: '魔装',
};
const initial = { cost: 0, remaining: 0, cooldown: 0, disables: '', turn: '结束行动' };
export function choices(tab: Tab, p: StageProps): ActionView[] {
  if (tab === 'skills') {
    if (p.playerBoundTurns > 0)
      return p.escapeActions.map(action => ({
        ...initial,
        id: action.id,
        name: action.name,
        note: action.description,
        cost: action.staminaCost,
        disables: p.isEscapeActionDisabled(action) ? '耐力不足' : '',
        mark: '成功率 ' + action.chance + '%',
        command: { kind: 'escape', value: action },
      }));
    return p.player.skills.map(skill => {
      const cost = p.getDisplaySkillCost(skill);
      const remaining = skill.currentCooldown;
      const note =
        skill.id === MAGIC_GIRL_SLASH_SKILL_ID
          ? '200% 性斗力伤害，附加 ' +
            calculateMoonshadowBonusTrueDamage(p.player.stats.currentEndurance) +
            ' 点固定伤害。'
          : skill.data?.effectDescription || skill.data?.damageDescription || skill.description;
      return {
        ...initial,
        id: skill.id,
        name: skill.name,
        emblem: skillEmblem(skill, p),
        note,
        cost,
        cooldown: p.getSkillCooldown(skill),
        remaining,
        multiplier: bossState.bossId === 'heisaki' ? getHeisakiSkillCostMultiplier(skill.id) : 1,
        disables: !p.isSkillDisabled(skill)
          ? ''
          : remaining > 0
            ? '冷却 ' + remaining + ' 回合'
            : p.player.stats.currentEndurance < cost
              ? '耐力不足'
              : '已封印',
        command: { kind: 'skill', value: skill },
      };
    });
  }
  if (tab === 'equipment')
    return p.equippedEquipmentSkills.map(skill => {
      const remaining = p.getEquipmentSkillCooldown(skill),
        uses = p.getEquipmentSkillRemainingUses(skill);
      return {
        ...initial,
        id: skill.id,
        name: skill.name,
        note: skill.equipmentName + ' · ' + skill.description,
        remaining,
        cooldown: Math.max(skill.cooldown, skill.sharedCooldown ?? 0),
        mark: '余 ' + uses + ' 次',
        cost: skill.id === 'equipment_smiling_blade_strike' ? p.player.stats.currentEndurance : 0,
        disables: !p.isEquipmentSkillDisabled(skill)
          ? ''
          : remaining
            ? '冷却 ' + remaining + ' 回合'
            : !uses
              ? '次数用尽'
              : p.itemsDisabledReason,
        turn: equipmentSkillConsumesTurn(skill) ? '结束行动' : skill.usesItemAction ? '占用道具次数' : '自由行动',
        command: { kind: 'gear', value: skill },
      };
    });
  if (tab === 'items')
    return p.player.items
      .filter(item => item.quantity > 0)
      .map(item => ({
        ...initial,
        id: item.id,
        name: item.name,
        note: item.description,
        mark: '持有 ' + item.quantity,
        turn: '占用道具次数',
        disables: p.isItemsDisabled
          ? p.itemsDisabledReason
          : p.hasReachedItemBattleLimit(item.id)
            ? '使用已达上限'
            : item.id === 'honor_medal_muxinlan' && !validateMuxinlanHonorMedalUse(bossState).allowed
              ? '无法使用'
              : '',
        command: { kind: 'item', value: item },
      }));
  if (tab === 'ultimate') {
    const art = p.magicGirlUltimate;
    if (!art) return [];
    const form = art.transformed ? art : art.transformSkill;
    return [
      {
        ...initial,
        id: 'form',
        name: form.name,
        disables: form.canCast ? '' : form.disabledReason,
        note: art.transformed
          ? '消耗余量，保留 1 点。造成 ' + art.trueDamage + ' 点必中真伤，之后解体。'
          : art.transformSkill.summaryText + ' ' + art.transformSkill.bondSummaryText,
        turn: art.transformed ? '结束行动' : '自由行动',
        command: { kind: art.transformed ? 'ultimate' : 'transform' },
      },
    ];
  }
  if (tab === 'standby') {
    const stamina = p.player.stats;
    const gain = Math.min(Math.ceil(3 + stamina.maxEndurance * 0.03), stamina.maxEndurance - stamina.currentEndurance);
    return [
      {
        ...initial,
        id: 'wait',
        name: '待机',
        cost: -gain,
        note: '恢复 ' + gain + ' 点耐力，交给对手行动。',
        command: { kind: 'wait' },
      },
    ];
  }
  const locked = p.isSurrenderDisabled ? p.surrenderDisabledReason : '';
  return [
    {
      ...initial,
      id: 'self',
      name: '自我刺激',
      note: '自身快感增加上限的 30%。',
      disables: locked,
      command: { kind: 'self' },
    },
    {
      ...initial,
      id: 'tempted',
      name: '接受诱惑',
      note: '全属性降低，持续 2 回合。',
      disables: locked,
      command: { kind: 'tempted' },
    },
    {
      ...initial,
      id: 'tribute',
      name: '上贡',
      note:
        '永久扣除 ' +
        tributeRange.experience.join('～') +
        ' 点经验和 ' +
        tributeRange.credit.join('～') +
        ' 天海信用点。经验最多扣至本级起点，信用点最多扣至余额为零。',
      disables: locked,
      command: { kind: 'tribute' },
    },
    {
      ...initial,
      id: 'surrender',
      name: '投降',
      note: '放弃本场对战，按败北结算。',
      turn: '结束对战',
      disables: locked || (p.allowSurrender ? '本场禁止投降' : ''),
      command: { kind: 'surrender' },
    },
  ];
}
