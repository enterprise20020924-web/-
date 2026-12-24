import { computed, ref } from 'vue';
import { DIFFICULTY_POINTS, MAINLINE_TIMELINE_TALENT_BONUS, MAX_STATS } from './constants';
import { getIdentityById } from './data/identityDatabase';
import type { CharacterAttributes, CharacterData } from './types';
import { getIdentityFixedStart, getIdentityInitialAttributes, getIdentityStartingRank } from './utils/identityStartingAttributes';
import { updateLatestStatData } from '../shared/mvuStore';

export interface AttributeAllocationProps {
  data: CharacterData;
  cheatMode?: boolean;
}

export type AttributeAllocationEmit = (event: 'update-data', fields: Partial<CharacterData>) => void;

/** 入学能力评估的六项可分配属性，路径与 MVU 变量一致。 */
export const ADMISSION_STATS = [
  {
    path: '角色基础._等级',
    label: '初始等级',
    icon: 'fa-arrow-trend-up',
    color: 'text-yellow-400',
    costText: '1点 = 1级',
  },
  { path: '核心状态._潜力', label: '潜力资质', icon: 'fa-star', color: 'text-purple-400', costText: '2点 = 0.1潜力' },
  {
    path: '核心状态.$最大耐力',
    label: '最大耐力',
    icon: 'fa-shield-halved',
    color: 'text-green-400',
    costText: '1点 = 5耐力',
  },
  { path: '核心状态.$最大快感', label: '最大快感', icon: 'fa-heart', color: 'text-pink-400', costText: '1点 = 5快感' },
  {
    path: '基础属性._魅力',
    label: '基础魅力',
    icon: 'fa-face-grin-hearts',
    color: 'text-rose-400',
    costText: '1点 = 1魅力',
  },
  { path: '基础属性._幸运', label: '基础幸运', icon: 'fa-clover', color: 'text-cyan-400', costText: '1点 = 1幸运' },
] as const;

const statFields = new Map(
  ADMISSION_STATS.map(({ path }) => {
    const [category, key] = path.split('.');
    return [path, [category as keyof CharacterAttributes, key]] as const;
  }),
);

const statMeterVisualCeiling: Record<string, number> = {
  '角色基础._等级': 40,
  '核心状态._潜力': 10,
  '核心状态.$最大耐力': 400,
  '核心状态.$最大快感': 400,
  '基础属性._魅力': 60,
  '基础属性._幸运': 60,
};

/** 点数预算、属性增减与实时写回 MVU 的全部规则。 */
export function useAttributeAllocation(props: AttributeAllocationProps, emit: AttributeAllocationEmit) {
  const isUpdating = ref(false);
  const x10Mode = ref(false);
  const identity = computed(() => getIdentityById(props.data.archetypeId));
  const fixedStart = computed(() => getIdentityFixedStart(props.data));
  const startingRank = computed(() => getIdentityStartingRank(props.data));
  const initialAttributes = computed(() => getIdentityInitialAttributes(props.data));
  const isStatLocked = (path: string) =>
    Boolean(fixedStart.value) && (path === '角色基础._等级' || path === '核心状态._潜力');

  const timelineTalentBonus = computed(() => MAINLINE_TIMELINE_TALENT_BONUS[props.data.mainlineTimeline] ?? 0);

  const totalPointsAvailable = computed(() => {
    const basePoints =
      identity.value?.startingAttributePoints ?? (props.cheatMode ? 999 : DIFFICULTY_POINTS[props.data.difficulty]);
    return basePoints + timelineTalentBonus.value;
  });

  // 根据路径获取当前值
  const getCurrentValue = (path: string): number => {
    const [category, key] = statFields.get(path)!;
    return (props.data.attributes[category] as any)?.[key] || 0;
  };

  // 根据路径获取初始值
  const getInitialValue = (path: string): number => {
    const [category, key] = statFields.get(path)!;
    return (initialAttributes.value[category] as any)?.[key] || 0;
  };

  // 计算已使用的点数（只计算可分配的6个属性）
  const pointsUsed = computed(() => {
    const attrs = props.data.attributes;
    const init = initialAttributes.value;
    const potentialDiff = (attrs.核心状态?._潜力 ?? 5) - init.核心状态._潜力;
    let used = (attrs.角色基础?._等级 ?? 1) - init.角色基础._等级;
    used += Math.round(potentialDiff * 10) * 2;
    used += (attrs.基础属性?._魅力 ?? 10) - init.基础属性._魅力;
    used += (attrs.基础属性?._幸运 ?? 10) - init.基础属性._幸运;
    used += ((attrs.核心状态?.$最大耐力 ?? 100) - init.核心状态.$最大耐力) / 5;
    used += ((attrs.核心状态?.$最大快感 ?? 100) - init.核心状态.$最大快感) / 5;

    return Math.max(0, Math.ceil(used));
  });

  const remaining = computed(() => totalPointsAvailable.value - pointsUsed.value);

  const handleStatChange = async (path: string, delta: number) => {
    if (isUpdating.value || isStatLocked(path)) return;

    const [category, key] = statFields.get(path)!;

    // 计算实际的变化倍数
    const multiplier = x10Mode.value ? 10 : 1;
    const actualDelta = delta * multiplier;

    let cost = 1;
    let valueChange = actualDelta;

    // 根据属性类型计算成本和变化值
    if (path === '核心状态.$最大耐力' || path === '核心状态.$最大快感') {
      cost = 1;
      valueChange = actualDelta * 5;
    } else if (path === '核心状态._潜力') {
      cost = 2;
      valueChange = actualDelta * 0.1;
    }

    // 计算总成本
    const totalCost = cost * multiplier;

    // 检查剩余点数是否足够
    if (delta > 0 && remaining.value < totalCost) return;

    const currentVal = getCurrentValue(path);
    const maxVal = MAX_STATS[path as keyof typeof MAX_STATS] || 9999;
    const minVal = getInitialValue(path);

    // 计算新值
    let newVal = Math.max(minVal, Math.min(maxVal, currentVal + valueChange));
    if (path === '核心状态._潜力') newVal = parseFloat(newVal.toFixed(1));

    if (newVal <= maxVal && newVal >= minVal) {
      isUpdating.value = true;

      try {
        // 更新本地状态
        const newAttributes = { ...props.data.attributes };
        const categoryObj = { ...newAttributes[category] } as any;
        categoryObj[key] = newVal;
        newAttributes[category] = categoryObj;

        // 先更新本地状态（立即反馈）
        emit('update-data', {
          attributes: newAttributes,
        });

        // 然后实时更新 MVU 变量（调整初始等级时同步写入经验门槛，不重复叠加属性成长）
        await updateLatestStatData(
          { [path]: newVal },
          path === '角色基础._等级' ? { initialLevel: newVal, seedExperienceOnly: true } : undefined,
        );
      } catch (error) {
        console.error('更新失败:', error);
      } finally {
        isUpdating.value = false;
      }
    }
  };

  const getStatMeterStyle = (path: string) => {
    const cur = getCurrentValue(path);
    const base = getInitialValue(path);
    const ceiling = Math.max(statMeterVisualCeiling[path] ?? 100, cur, base + 1);
    const basePct = Math.max(4, Math.min(100, Math.round((base / ceiling) * 100)));
    const curPct = Math.max(basePct, Math.min(100, Math.round((cur / ceiling) * 100)));
    return {
      '--stat-base-pct': `${basePct}%`,
      '--stat-cur-pct': `${curPct}%`,
    };
  };

  const getStatDeltaLabel = (path: string): string => {
    const diff = getCurrentValue(path) - getInitialValue(path);
    if (diff <= 0) return '';
    if (path === '核心状态._潜力') return `+${diff.toFixed(1)}`;
    return `+${Math.round(diff)}`;
  };

  const handleResetStats = async () => {
    if (isUpdating.value || pointsUsed.value <= 0) return;
    isUpdating.value = true;
    try {
      const init = initialAttributes.value;
      const newAttributes: CharacterAttributes = {
        ...props.data.attributes,
        角色基础: { ...props.data.attributes.角色基础 },
        核心状态: { ...props.data.attributes.核心状态 },
        基础属性: { ...props.data.attributes.基础属性 },
      };
      const updates: Record<string, number> = {};
      for (const stat of ADMISSION_STATS) {
        if (isStatLocked(stat.path)) continue;
        const [category, key] = statFields.get(stat.path)!;
        const initVal = (init[category] as any)?.[key];
        if (initVal !== undefined) {
          (newAttributes[category] as any)[key] = initVal;
          updates[stat.path] = initVal;
        }
      }
      emit('update-data', { attributes: newAttributes });
      if (Object.keys(updates).length > 0) {
        const resetLevel = updates['角色基础._等级'];
        await updateLatestStatData(
          updates,
          resetLevel !== undefined ? { initialLevel: resetLevel, seedExperienceOnly: true } : undefined,
        );
      }
    } catch (error) {
      console.error('重置属性失败:', error);
    } finally {
      isUpdating.value = false;
    }
  };

  return {
    stats: ADMISSION_STATS,
    isUpdating,
    x10Mode,
    identity,
    fixedStart,
    startingRank,
    initialAttributes,
    timelineTalentBonus,
    totalPointsAvailable,
    pointsUsed,
    remaining,
    isStatLocked,
    getCurrentValue,
    getInitialValue,
    getStatMeterStyle,
    getStatDeltaLabel,
    handleStatChange,
    handleResetStats,
  };
}
