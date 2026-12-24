import { computed, ref, watch } from 'vue';
import type { PlayerPresetSummary } from '../shared/playerPresetStore';
import { XIAOYEYUE_LIGHT_DARK_CONSTITUTION_ID, calculateXiaoyeyueLightDarkBonus } from '../shared/xiaoyeyueMagicGirl';
import {
  canSelectConstitution,
  ConstitutionRarity,
  getConstitutionById,
  getConstitutionsForCharacter,
} from './data/constitutions';
import { DamageSource, SkillRarity } from './data/skill-types';
import { getStarterSkillById, STARTER_SKILLS } from './data/starterSkills';
import type { CharacterData } from './types';

export const MAX_ACTIVE_SKILLS = 5;
export const MAX_PASSIVE_SKILLS = 2;

interface DisplayModifier {
  stat: string;
  value: number;
  isPercent: boolean;
}

export interface SkillLoadoutProps {
  data: CharacterData;
  isLifeSimMode?: boolean;
  playerPresets: PlayerPresetSummary[];
  selectedPlayerPresetName?: string;
}

export type SkillLoadoutEmit = (event: any, payload?: any) => void;

/** 主动技能与特殊体质的槽位、筛选、标签和人物预设草稿。 */
export function useSkillLoadout(props: SkillLoadoutProps, emit: SkillLoadoutEmit) {
  const presetName = ref(props.data.name.trim());
  const editingPresetName = ref('');

  const normalizedPresetName = computed(() => presetName.value.trim() || props.data.name.trim() || '默认预设');
  const normalizedEditingPresetName = computed(
    () => editingPresetName.value.trim() || props.selectedPlayerPresetName || '默认预设',
  );

  watch(
    () => props.selectedPlayerPresetName,
    name => {
      editingPresetName.value = name || '';
    },
    { immediate: true },
  );

  const activeSkillIds = computed(() => new Set(props.data.initialActiveSkills));
  const passiveSkillIds = computed(() => new Set(props.data.initialPassiveSkills));
  const currentConstitutions = computed(() => getConstitutionsForCharacter(props.data));
  const getAvailableConstitution = (id: string) => {
    const item = getConstitutionById(id);
    return item && canSelectConstitution(item, props.data) ? item : undefined;
  };

  const selectedActiveSkillObjects = computed(() =>
    props.data.initialActiveSkills
      .map(getStarterSkillById)
      .filter((skill): skill is (typeof STARTER_SKILLS)[number] => Boolean(skill)),
  );

  const selectedConstitutionObjects = computed(() =>
    props.data.initialPassiveSkills
      .map(getAvailableConstitution)
      .filter((item): item is (typeof currentConstitutions.value)[number] => Boolean(item)),
  );
  const getConstitutionDisplayModifiers = (constitution: { id: string; permanentModifiers: DisplayModifier[] }) => {
    if (constitution.id !== XIAOYEYUE_LIGHT_DARK_CONSTITUTION_ID) {
      return constitution.permanentModifiers;
    }

    const bonus = calculateXiaoyeyueLightDarkBonus(props.data.attributes?.核心状态?.堕落度 ?? 0);
    return Object.entries(bonus)
      .filter(([, value]) => Number(value) !== 0)
      .map(([stat, value]) => ({
        stat,
        value: Number(value),
        isPercent: stat.endsWith('成算'),
      }));
  };

  // 获取技能稀有度样式
  const getRarityClass = (rarity: SkillRarity): string => {
    switch (rarity) {
      case SkillRarity.COMMON:
        return 'bg-gray-500/20 text-gray-400';
      case SkillRarity.RARE:
        return 'bg-blue-500/20 text-blue-400';
      case SkillRarity.EPIC:
        return 'bg-purple-500/20 text-purple-400';
      case SkillRarity.LEGENDARY:
        return 'bg-orange-500/20 text-orange-400';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  // 获取体质稀有度样式
  const getConstitutionRarityClass = (rarity: ConstitutionRarity): string => {
    switch (rarity) {
      case ConstitutionRarity.COMMON:
        return 'bg-gray-500/20 text-gray-400';
      case ConstitutionRarity.RARE:
        return 'bg-blue-500/20 text-blue-400';
      case ConstitutionRarity.EPIC:
        return 'bg-purple-500/20 text-purple-400';
      case ConstitutionRarity.LEGENDARY:
        return 'bg-orange-500/20 text-orange-400';
      case ConstitutionRarity.MYTHIC:
        return 'bg-pink-500/20 text-pink-400';
      case ConstitutionRarity.EX:
        return 'bg-cyan-300/20 text-cyan-200';
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  // 获取属性修正标签
  const getModifierLabel = (stat: string): string => {
    const map: Record<string, string> = {
      魅力加成: '魅力',
      幸运加成: '幸运',
      基础性斗力加成: '性斗力',
      基础性斗力成算: '性斗力乘算',
      基础忍耐力加成: '忍耐力',
      基础忍耐力成算: '忍耐力乘算',
      闪避率加成: '闪避率',
      暴击率加成: '暴击率',
      最大耐力加成: '最大耐力',
      最大快感加成: '最大快感',
    };
    return map[stat] || stat;
  };

  // 获取伤害来源名称
  const getDamageSourceName = (source: DamageSource): string => {
    switch (source) {
      case DamageSource.SEX_POWER:
        return '性斗力';
      case DamageSource.CHARM:
        return '魅力';
      case DamageSource.LEVEL:
        return '等级';
      case DamageSource.TARGET_LUST:
        return '目标快感';
      case DamageSource.TARGET_MISSING_STAMINA:
        return '目标已损耐力';
      case DamageSource.LUCK:
        return '幸运';
      case DamageSource.POTENTIAL:
        return '潜力';
      case DamageSource.SELF_LUST:
        return '自身快感';
      default:
        return '未知';
    }
  };

  const toggleActiveSkill = (skillId: string) => {
    const current = [...props.data.initialActiveSkills];
    const index = current.indexOf(skillId);
    if (index >= 0) {
      current.splice(index, 1);
    } else if (current.length < MAX_ACTIVE_SKILLS) {
      current.push(skillId);
    }
    emit('update-data', { initialActiveSkills: current });
  };

  const toggleConstitution = (constitutionId: string) => {
    if (!getAvailableConstitution(constitutionId)) {
      return;
    }

    const current = [...props.data.initialPassiveSkills];
    const index = current.indexOf(constitutionId);
    if (index >= 0) {
      current.splice(index, 1);
    } else if (current.length < MAX_PASSIVE_SKILLS) {
      current.push(constitutionId);
    }
    emit('update-data', { initialPassiveSkills: current });
  };

  return {
    MAX_ACTIVE_SKILLS,
    MAX_PASSIVE_SKILLS,
    STARTER_SKILLS,
    presetName,
    editingPresetName,
    normalizedPresetName,
    normalizedEditingPresetName,
    activeSkillIds,
    passiveSkillIds,
    currentConstitutions,
    selectedActiveSkillObjects,
    selectedConstitutionObjects,
    getConstitutionDisplayModifiers,
    getRarityClass,
    getConstitutionRarityClass,
    getModifierLabel,
    getDamageSourceName,
    toggleActiveSkill,
    toggleConstitution,
  };
}
