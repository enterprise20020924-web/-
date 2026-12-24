import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import { getIdentityById } from './data/identityDatabase';
import type { NpcCharacter } from './data/npcCharacters';
import { CharacterData, Difficulty, Gender, MainlineTimeline, type UserProfile } from './types';
import { MAINLINE_TIMELINE_CONFIG } from './mainlineTimeline';
import type { UserInfoGenerationMode } from './utils/palettePersonaGenerator';
import {
  USER_PROFILE_SECTIONS,
  getUserInfoContent,
  personalizeUserInfo,
  readUserProfile,
  updatePersonalizedUserInfo,
} from './utils/userProfile';

export interface ProfileDraftProps {
  data: CharacterData;
  isLifeSimUnlocked?: boolean;
  isLifeSimMode?: boolean;
  isCreatingUserPersona?: boolean;
  userPersonaMessage?: string;
  userPersonaMessageType?: 'success' | 'warning' | 'error';
  isUsingTavernUserPersona?: boolean;
  pendingUserPersonaOverwriteName?: string;
}

export type ProfileDraftEmit = (event: any, payload?: any) => void;

/** 基础资料页：用户设定编辑、一键生成、性别联动与生活模拟 NPC 选择。 */
export function useProfileDraft(props: ProfileDraftProps, emit: ProfileDraftEmit) {
  // 本地状态
  const localSelectedNpc = shallowRef<NpcCharacter | null>(null);
  const isGeneratingPalettePersona = ref(false);
  const generatingUserInfoMode = ref<UserInfoGenerationMode | null>(null);
  const palettePersonaMessage = ref('');
  const palettePersonaMessageType = ref<'success' | 'error'>('success');
  const streamingPalettePersonaPreview = ref('');
  const palettePersonaPreviewRef = ref<HTMLElement | null>(null);
  const isCustomIdentity = computed(() => !props.data.archetypeId);
  const hasPresetProfile = computed(() => Boolean(getIdentityById(props.data.archetypeId)?.userProfile));
  const showUserProfile = computed(() => isCustomIdentity.value || hasPresetProfile.value);
  const userProfile = computed(() => readUserProfile(props.data));
  const userInfoContent = computed(() => getUserInfoContent(props.data));

  const updateData = (fields: Partial<CharacterData>) => {
    emit('update-data', fields);
  };

  const updateUserProfile = (key: keyof UserProfile, value: string) => {
    const template = updatePersonalizedUserInfo(userProfile.value[key], value, props.data.name, props.data);
    updateData({ userProfile: { ...userProfile.value, [key]: template }, palettePersona: '' });
  };

  const palettePersonaDisplayText = computed(() => {
    if (isGeneratingPalettePersona.value) {
      return (
        personalizeUserInfo(streamingPalettePersonaPreview.value, props.data.name, props.data) ||
        '等待主 API 返回用户信息正文...'
      );
    }
    return userInfoContent.value;
  });

  watch(
    streamingPalettePersonaPreview,
    () => {
      if (isGeneratingPalettePersona.value && palettePersonaPreviewRef.value) {
        palettePersonaPreviewRef.value.scrollTop = palettePersonaPreviewRef.value.scrollHeight;
      }
    },
    { flush: 'post' },
  );

  // 切换模式
  const toggleLifeSimMode = () => {
    if (!props.isLifeSimMode) {
      // 切换到生活模拟模式时显示确认弹窗
      emit('request-life-sim-confirm');
    } else {
      // 从生活模拟模式切换回普通模式，直接切换
      emit('update-life-sim-mode', false);
    }
  };

  // 处理NPC选择
  const handleNpcSelect = (npc: NpcCharacter | null) => {
    localSelectedNpc.value = npc;
    emit('select-npc', npc);
    if (npc) {
      // 自动设置角色名为NPC名
      emit('update-data', { name: npc.name });
    }
  };

  // 过滤难度选项：隐藏"作弊者"，除非当前已经是"作弊者"
  const availableDifficulties = computed(() => {
    const allDifficulties = Object.values(Difficulty);
    // 如果当前难度是"作弊者"，则显示所有选项（包括作弊者）
    if (props.data.difficulty === Difficulty.CHEATER) {
      return allDifficulties;
    }
    // 否则隐藏"作弊者"选项
    return allDifficulties.filter(d => d !== Difficulty.CHEATER);
  });

  const selectedTimelineConfig = computed(() => MAINLINE_TIMELINE_CONFIG[props.data.mainlineTimeline]);

  // 获取难度的显示名称
  const getDifficultyDisplayName = (difficulty: Difficulty): string => {
    if (difficulty === Difficulty.MASOCHIST) {
      // 如果当前已选中"抖M"，显示"抖M特化"
      if (props.data.difficulty === Difficulty.MASOCHIST) {
        return '抖M特化';
      }
      // 否则显示"（隐藏条目）"
      return '（隐藏条目）';
    }
    return difficulty;
  };

  const handleGeneratePalettePersona = async (mode: UserInfoGenerationMode) => {
    if (isGeneratingPalettePersona.value) return;
    isGeneratingPalettePersona.value = true;
    generatingUserInfoMode.value = mode;
    palettePersonaMessage.value = '';
    palettePersonaMessageType.value = 'success';
    streamingPalettePersonaPreview.value = '';

    try {
      const { generatePalettePersona } =
        await import(/* webpackChunkName: "admission-persona" */ './utils/palettePersonaGenerator');
      const generatedPersona = await generatePalettePersona(props.data, {
        mode,
        onStream: fullText => {
          if (fullText.trim()) {
            streamingPalettePersonaPreview.value = fullText;
          }
        },
      });
      streamingPalettePersonaPreview.value = generatedPersona.palette;
      updateData({
        palettePersona: generatedPersona.palette,
        userProfile: generatedPersona.userProfile,
      });
      await nextTick();
      palettePersonaMessage.value = mode === 'ai_plays_user' ? '抢话用户信息已生成。' : '不抢话用户信息已生成。';
    } catch (error) {
      console.error('[性斗学园开局] 一键生成用户信息失败:', error);
      palettePersonaMessageType.value = 'error';
      palettePersonaMessage.value = error instanceof Error ? error.message : '生成失败，请稍后重试。';
    } finally {
      isGeneratingPalettePersona.value = false;
      generatingUserInfoMode.value = null;
    }
  };

  const handleGenderChange = (gender: Gender) => {
    if (gender === props.data.gender) return;
    if (gender === Gender.MALE && getIdentityById(props.data.archetypeId)?.gender === Gender.FEMALE) return;

    // 切换性别时，同时更新默认的身体配置
    let configFeatures: CharacterData['configFeatures'];

    if (gender === Gender.MALE) {
      // 男性：默认只有男性性征
      configFeatures = {
        hasBreasts: false,
        hasPenis: true,
      };
    } else if (gender === Gender.FEMALE) {
      // 女性：默认只有女性性征
      configFeatures = {
        hasBreasts: true,
        hasPenis: false,
      };
    } else {
      // 非二元：默认两种性征都可用，之后在角色类型页中自行勾选
      configFeatures = {
        hasBreasts: true,
        hasPenis: true,
      };
    }

    updateData({
      gender,
      archetypeId: null,
      configFeatures,
      // 清除性器特征（因为性别改变了）
      maleGenitalType: undefined,
      femaleGenitalType: undefined,
    });
  };

  return {
    USER_PROFILE_SECTIONS,
    timelines: Object.values(MainlineTimeline),
    localSelectedNpc,
    isGeneratingPalettePersona,
    generatingUserInfoMode,
    palettePersonaMessage,
    palettePersonaMessageType,
    palettePersonaPreviewRef,
    isCustomIdentity,
    hasPresetProfile,
    showUserProfile,
    userProfile,
    userInfoContent,
    palettePersonaDisplayText,
    availableDifficulties,
    selectedTimelineConfig,
    getDifficultyDisplayName,
    updateData,
    updateUserProfile,
    toggleLifeSimMode,
    handleNpcSelect,
    handleGeneratePalettePersona,
    handleGenderChange,
  };
}
