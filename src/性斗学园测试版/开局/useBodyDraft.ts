import { computed, ref } from 'vue';
import { CharacterData, Gender } from './types';
import { CUP_SIZES, GENITAL_TYPES, getAvailableArchetypes } from './constants';
import { getSelectedIdentity } from './data/identityDatabase';
import { updateLatestStatData } from '../shared/mvuStore';

export interface BodyDraftProps {
  data: CharacterData;
  allowIdentitySelection?: boolean;
}

export type BodyDraftEmit = (event: 'update-data', fields: Partial<CharacterData>) => void;

/** 校园身份选择与身体数据定制；身份切换时同步写入永久状态。 */
export function useBodyDraft(props: BodyDraftProps, emit: BodyDraftEmit) {
  const isUpdating = ref(false);
  const archetypeQuery = ref('');

  const currentArchetypes = computed(() => getAvailableArchetypes(props.data));
  const filteredArchetypes = computed(() => {
    const q = archetypeQuery.value.toLowerCase();
    if (!q) return currentArchetypes.value;
    return currentArchetypes.value.filter(
      item => item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q),
    );
  });
  const isMale = computed(() => props.data.gender === Gender.MALE);
  const isFemale = computed(() => props.data.gender === Gender.FEMALE);
  const isOther = computed(() => props.data.gender === Gender.OTHER);

  const showBreasts = computed(() => isFemale.value || (isOther.value && props.data.configFeatures.hasBreasts));
  const showPenis = computed(() => isMale.value || (isOther.value && props.data.configFeatures.hasPenis));

  const selectedArchetype = computed(() => getSelectedIdentity(props.data));

  const getBonusLabel = (key: string): string => {
    const map: Record<string, string> = {
      魅力加成: '魅力加成',
      幸运加成: '幸运加成',
      基础性斗力加成: '基础性斗力加成',
      基础性斗力成算: '基础性斗力成算',
      基础忍耐力加成: '基础忍耐力加成',
      基础忍耐力成算: '基础忍耐力成算',
      闪避率加成: '闪避率加成',
      暴击率加成: '暴击率加成',
    };
    return map[key] || key;
  };

  const getBonusUnit = (key: string): string => {
    if (key.includes('成算')) {
      return '%';
    }
    if (key.includes('闪避率') || key.includes('暴击率')) {
      return '%';
    }
    return '';
  };

  const updateData = (fields: Partial<CharacterData>) => {
    emit('update-data', fields);
  };

  const handleArchetypeSelect = async (archetypeId: string) => {
    if (isUpdating.value) return;

    // 先更新本地状态
    updateData({ archetypeId });

    // 然后实时更新 MVU 变量（只更新永久状态）
    const archetype = getSelectedIdentity({ gender: props.data.gender, archetypeId });
    if (archetype && archetype.permanentState) {
      isUpdating.value = true;
      try {
        const updates: Record<string, any> = {};

        // 只设置永久状态（永久状态是持续生效的加成）
        // 使用被动技能的名字作为永久状态名字，与UI显示一致
        updates['永久状态.状态列表'] = {
          [archetype.passiveSkill.name]: {
            加成: archetype.permanentState.bonus,
            描述: archetype.passiveSkill.effectDescription || archetype.passiveSkill.description,
          },
        };

        await updateLatestStatData(updates);
      } catch (error) {
        console.error('更新角色类型到 MVU 失败:', error);
      } finally {
        isUpdating.value = false;
      }
    }
  };

  const toggleFeature = (feature: 'hasBreasts' | 'hasPenis') => {
    updateData({
      configFeatures: {
        ...props.data.configFeatures,
        [feature]: !props.data.configFeatures[feature],
      },
    });
  };

  const setFuta = () => {
    updateData({
      configFeatures: {
        hasBreasts: true,
        hasPenis: true,
      },
    });
  };

  return {
    CUP_SIZES,
    GENITAL_TYPES,
    isUpdating,
    archetypeQuery,
    currentArchetypes,
    filteredArchetypes,
    isMale,
    isFemale,
    isOther,
    showBreasts,
    showPenis,
    selectedArchetype,
    getBonusLabel,
    getBonusUnit,
    updateData,
    handleArchetypeSelect,
    toggleFeature,
    setFuta,
  };
}
