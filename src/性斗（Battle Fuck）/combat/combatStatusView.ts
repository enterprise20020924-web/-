import type { StatusList, TimedStatusEffect } from '../shared/statusEngine';
import { BuffType, type StatusEffect } from './types';
import { getStatusDisplayName } from './combatSkillEffects';

const BONUS_LABELS: Record<string, string> = {
  魅力加成: '魅力',
  幸运加成: '幸运',
  闪避率加成: '闪避',
  暴击率加成: '暴击',
  基础性斗力加成: '性斗力',
  基础性斗力成算: '性斗力%',
  基础忍耐力加成: '忍耐力',
  基础忍耐力成算: '忍耐力%',
};
const statusIcons = [
  '敏感',
  '乏力',
  '迷离',
  '集中',
  '反弹',
  '吸取',
  '持续快感',
  '持续耐力',
  '束缚',
  '无敌',
  '必暴',
  '嘲讽',
];
const harmfulEffects = new Set(['敏感', '乏力', '迷离']);

const labelsByKey = new Map<string, { name: string; icon?: string }>();
function statusLabels(key: string) {
  let labels = labelsByKey.get(key);
  if (!labels) {
    labels = { name: getStatusDisplayName(key), icon: statusIcons.find(label => key.includes(label)) };
    labelsByKey.set(key, labels);
  }
  return labels;
}

function signed(value: number): string {
  return value > 0 ? '+' + value : String(value);
}

export function statusListToEffects(
  list: StatusList | Record<string, unknown> | null | undefined,
  prefix = '',
): StatusEffect[] {
  const effects: StatusEffect[] = [];
  if (!list) return effects;
  for (const key of Object.keys(list)) {
    const val = list[key];
    const entry = val && typeof val === 'object' ? (val as TimedStatusEffect) : undefined;
    const duration = typeof val === 'number' ? val : Number(entry?.剩余回合) || 0;
    if (duration <= 0) continue;

    const labels = statusLabels(key);
    let name = labels.name;
    let type: StatusEffect['type'] = 'buff';
    const bonuses = entry?.加成 as Record<string, number> | undefined;
    if (bonuses && typeof bonuses === 'object') {
      let text = '';
      const keys = Object.keys(bonuses);
      for (const stat of keys) {
        const value = bonuses[stat];
        if (value === 0) continue;
        if (text) text += ', ';
        text += (BONUS_LABELS[stat] || stat) + signed(value);
        if (value < 0) type = 'debuff';
      }
      if (keys.length) name = text || key;
    }

    const change = entry?.资源变化;
    if (change) {
      const suffix = change.是否为百分比 ? '%' : '';
      const pleasure = Number(change.快感) || 0;
      const endurance = Number(change.耐力) || 0;
      if (pleasure) {
        name = '快感' + signed(pleasure) + suffix;
        type = pleasure > 0 ? 'debuff' : 'buff';
      }
      if (endurance) {
        name = (pleasure ? name + ', ' : '') + '耐力' + signed(endurance) + suffix;
        if (endurance < 0) type = 'debuff';
      }
    }

    const special = entry?.特殊效果;
    if (special?.类型) {
      const value = Number(special.效果值) || 0;
      name = special.类型 + (value ? signed(value) + (special.是否为百分比 ? '%' : '') : '');
      type = harmfulEffects.has(special.类型) ? 'debuff' : 'buff';
    }
    effects.push({
      id: prefix + key,
      specialType: special?.类型,
      name,
      duration,
      type,
      icon: labels.icon ?? (type === 'debuff' ? '减益' : '增益'),
      effect: { type: BuffType.FOCUS, value: 0, isPercent: false, duration, stackable: false },
    });
  }
  return effects;
}

export function indexSpecialStatuses(list: StatusList) {
  const byType = new Map<string, { keys: string[]; total: number; chance: number }>();
  for (const key of Object.keys(list)) {
    const entry = list[key] as TimedStatusEffect;
    const special = entry?.特殊效果;
    if (!special?.类型 || !(Number(entry.剩余回合) > 0)) continue;
    let group = byType.get(special.类型);
    if (!group) {
      group = { keys: [], total: 0, chance: 0 };
      byType.set(special.类型, group);
    }
    const value = Number(special.效果值) || 0;
    group.keys.push(key);
    group.total += value;
    group.chance = Math.max(group.chance, Math.min(100, value));
  }
  return byType;
}
