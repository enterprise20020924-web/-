<template>
  <div
    ref="root"
    class="am-root am-app"
    :data-motion="motionReduced ? 'reduced' : 'full'"
    :data-step="step"
    :data-idle="pageHidden || undefined"
    @pointermove="onPointerMove"
  >
    <AdmissionScene v-if="step > 1" />

    <AdmissionHeader
      v-if="step > 1"
      :items="navItems"
      :current="admissionStepNumber"
      :active-id="step"
      :progress="progress"
      :total="navItems.length"
      :motion-reduced="motionReduced"
      :cheat-open="showCheatInput"
      @go="handleNavClick"
      @toggle-motion="toggleMotion"
      @toggle-cheat="showCheatInput = !showCheatInput"
    />

    <form v-if="showCheatInput" class="am-cheat" @submit.prevent="applyCheatCode">
      <AdmissionIcon name="help" :size="16" />
      <input v-model="cheatCode" type="text" placeholder="输入兑换码" aria-label="兑换码" />
      <button type="submit" class="am-btn am-btn--sm am-btn--ink"><span>兑换</span></button>
    </form>

    <main class="am-main">
      <div class="am-stage">
        <Transition name="am-step" mode="out-in">
          <div :key="stageKey" class="am-stage__body">
            <AdmissionWelcomeStep
              v-if="step === 1"
              :reduced="motionReduced"
              :code-open="showCheatInput"
              @begin="nextStep"
              @motion="toggleMotion"
              @code="showCheatInput = !showCheatInput"
            >
              <template #assistant><AdmissionPreloadDock :controller="imagePreloader" /></template>
            </AdmissionWelcomeStep>

            <AdmissionIdentityDeck
              v-else-if="isChoosingAdmissionCharacter"
              :presets="playerPresets"
              :selected-gender="admissionSelectionGender"
              :selected-archetype-id="admissionSelectedArchetypeId"
              :reduced-motion="motionReduced"
              @select-custom="handleCustomAdmissionChoice"
              @select-identity="handleAdmissionIdentityChoice"
            />

            <AdmissionProfileStep
              v-else-if="step === 2"
              :data="characterData"
              :is-life-sim-mode="isLifeSimMode"
              :is-creating-user-persona="isCreatingUserPersona"
              :user-persona-message="userPersonaMessage"
              :user-persona-message-type="userPersonaMessageType"
              :is-using-tavern-user-persona="isUsingTavernUserPersona"
              :pending-user-persona-overwrite-name="pendingUserPersonaOverwriteName"
              @update-data="updateCharacterData"
              @update-life-sim-mode="(value: boolean) => (isLifeSimMode = value)"
              @select-npc="handleNpcSelect"
              @request-life-sim-confirm="showLifeSimConfirmModal"
              @choose-character="showAdmissionCharacterSelection"
              @create-user-persona="handleCreateUserPersona"
            />

            <AdmissionBodyStep
              v-else-if="step === 3"
              :data="characterData"
              :allow-identity-selection="!admissionSelectedArchetypeId"
              @update-data="updateCharacterData"
            />

            <AdmissionAttributeStep
              v-else-if="step === 4"
              ref="attributeAssessment"
              :data="characterData"
              :cheat-mode="isCheatActive"
              @update-data="updateCharacterData"
            />

            <AdmissionLoadoutStep
              v-else
              :data="characterData"
              :is-life-sim-mode="isLifeSimMode"
              :player-presets="playerPresets"
              :selected-player-preset-name="selectedPlayerPresetName"
              @update-data="updateCharacterData"
              @save-player-preset="handleSavePlayerPreset"
              @update-selected-player-preset="(name: string) => (selectedPlayerPresetName = name)"
              @update-player-preset="handleUpdateSelectedPlayerPreset"
              @rename-player-preset="handleRenamePlayerPreset"
              @delete-player-preset="handleDeletePlayerPreset"
            />
          </div>
        </Transition>
      </div>

      <AdmissionRecordCard
        v-if="step > 1 && !isChoosingAdmissionCharacter"
        class="am-record"
        :step="step"
        :submitting="loading"
        :data="characterData"
        :identity-name="admissionArchetypeName"
        :mode="isLifeSimMode ? '生活模拟' : '标准流程'"
        :checks="admissionChecks"
        :progress="progress"
      />
    </main>

    <AdmissionActionBar
      v-if="step > 1 && !isChoosingAdmissionCharacter"
      :can-prev="step > 1"
      :next-label="nextLabel"
      :next-disabled="nextDisabled"
      :submit="step === MAX_STEPS"
      :loading="loading"
      :step-number="admissionStepNumber"
      :total="navItems.length"
      :status-hint="stepStatusHint"
      @prev="prevStep"
      @next="step === MAX_STEPS ? handleStartGame() : nextStep()"
    />

    <AdmissionDialog :open="showModal" :title="modalTitle" :content="modalContent" @close="closeModal" />

    <AdmissionDialog
      :open="showLifeSimConfirm"
      title="命运的抉择"
      tone="warn"
      cancel-label="我是新手"
      confirm-label="我已知晓"
      @close="cancelLifeSimMode"
      @confirm="confirmLifeSimMode"
    >
      <p>每个灵魂都有其独特的轨迹。</p>
      <p>在你尚未见证他们的喜怒哀乐之前，恐怕还无法真正走进他们的生活。</p>
      <p>建议先以新生的身份入学，多去了解一下性斗学园中的角色吧。</p>
    </AdmissionDialog>

    <!-- 视口锚定无高度依赖的斜切跨步转场：动画结束立即从 DOM 卸载，根绝窄长屏残留 -->
    <div v-if="wipeActive && !motionReduced" :key="wipeKey" class="am-wipe" aria-hidden="true">
      <span class="am-wipe__slab am-wipe__slab--sky"></span>
      <span class="am-wipe__slab am-wipe__slab--red"></span>
      <span class="am-wipe__slab am-wipe__slab--ink" @animationend.self="wipeActive = false">
        <div class="am-wipe__badge">
          <b class="am-wipe__num am-num">{{ pad(admissionStepNumber) }}</b>
          <span class="am-wipe__text">
            <strong>{{ activeLabel }}</strong>
            <span class="am-wipe__code">{{ activeCode }}</span>
          </span>
        </div>
      </span>
      <span class="am-wipe__streak"></span>
      <span class="am-wipe__streak am-wipe__streak--2"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ImagePreloadController } from '../assets/image-preload-types';
import { useAdmissionFlow } from '../../性斗学园测试版/开局/useAdmissionFlow';
import AdmissionActionBar from './admission/AdmissionActionBar.vue';
import AdmissionDialog from './admission/AdmissionDialog.vue';
import AdmissionHeader from './admission/AdmissionHeader.vue';
import AdmissionIcon from './admission/AdmissionIcon.vue';
import AdmissionIdentityDeck from './admission/AdmissionIdentityDeck.vue';
import AdmissionPreloadDock from './admission/AdmissionPreloadDock.vue';
import AdmissionRecordCard from './admission/AdmissionRecordCard.vue';
import AdmissionScene from './admission/AdmissionScene.vue';
import AdmissionWelcomeStep from './admission/AdmissionWelcomeStep.vue';
import './admission/tokens.scss';

const AdmissionProfileStep = defineAsyncComponent(
  () => import(/* webpackChunkName: "admission-profile" */ './admission/AdmissionProfileStep.vue'),
);
const AdmissionBodyStep = defineAsyncComponent(
  () => import(/* webpackChunkName: "admission-archetype" */ './admission/AdmissionBodyStep.vue'),
);
const AdmissionAttributeStep = defineAsyncComponent(
  () => import(/* webpackChunkName: "admission-attributes" */ './admission/AdmissionAttributeStep.vue'),
);
const AdmissionLoadoutStep = defineAsyncComponent(
  () => import(/* webpackChunkName: "admission-skills" */ './admission/AdmissionLoadoutStep.vue'),
);

defineProps<{ imagePreloader: ImagePreloadController }>();

const {
  MAX_STEPS,
  step,
  loading,
  characterData,
  playerPresets,
  selectedPlayerPresetName,
  attributeAssessment,
  excessAttributePoints,
  navItems,
  admissionStepNumber,
  admissionArchetypeName,
  admissionChecks,
  progress,
  motionReduced,
  toggleMotion,
  isChoosingAdmissionCharacter,
  admissionSelectionGender,
  admissionSelectedArchetypeId,
  selectedNpc,
  isLifeSimMode,
  showLifeSimConfirm,
  showModal,
  modalTitle,
  modalContent,
  isCreatingUserPersona,
  isUsingTavernUserPersona,
  userPersonaMessage,
  userPersonaMessageType,
  pendingUserPersonaOverwriteName,
  showCheatInput,
  cheatCode,
  isCheatActive,
  updateCharacterData,
  handleNpcSelect,
  showLifeSimConfirmModal,
  cancelLifeSimMode,
  confirmLifeSimMode,
  showAdmissionCharacterSelection,
  handleCustomAdmissionChoice,
  handleAdmissionIdentityChoice,
  handleCreateUserPersona,
  handleSavePlayerPreset,
  handleUpdateSelectedPlayerPreset,
  handleRenamePlayerPreset,
  handleDeletePlayerPreset,
  nextStep,
  prevStep,
  handleNavClick,
  handleStartGame,
  closeModal,
  applyCheatCode,
} = useAdmissionFlow({ archiveTheme: () => true });

const stageKey = computed(() => `${step.value}-${isChoosingAdmissionCharacter.value ? 'deck' : 'form'}`);

const pad = (value: number) => String(value).padStart(2, '0');
const STEP_CODES = ['GUIDE', 'PROFILE', 'IDENTITY', 'PARAMETERS', 'ABILITIES'];

const root = ref<HTMLElement | null>(null);
// 标签页切走时暂停全部氛围循环动画。
const pageHidden = ref(document.hidden);
const syncHidden = () => (pageHidden.value = document.hidden);
onMounted(() => document.addEventListener('visibilitychange', syncHidden));
onBeforeUnmount(() => document.removeEventListener('visibilitychange', syncHidden));
const wipeKey = ref(0);
const wipeActive = ref(false);
let spotFrame = 0;

const activeCode = computed(() => {
  if (isChoosingAdmissionCharacter.value) return 'ROSTER';
  return STEP_CODES[step.value - 1] ?? 'GUIDE';
});

const activeLabel = computed(() => {
  if (isChoosingAdmissionCharacter.value) return '选择身份';
  return navItems.value.find(item => item.id === step.value)?.label ?? '';
});

const stepStatusHint = computed(() => {
  if (step.value === 1) return '核对登记环境，准备建立个人学籍档案';
  if (step.value === 2) {
    if (isLifeSimMode.value) return selectedNpc.value ? `已选扮演角色：${selectedNpc.value.name}` : '请选择要扮演的学园角色';
    return characterData.value.name.trim() ? `当前登记：${characterData.value.name.trim()} · ${admissionArchetypeName.value}` : '请填写登记姓名或从角色名册选角';
  }
  if (step.value === 3) return `当前身份：${admissionArchetypeName.value} · 身高 ${characterData.value.height} cm`;
  if (step.value === 4) {
    const rem = attributeAssessment.value?.remaining ?? 0;
    return rem > 0 ? `能力评估进行中 · 尚有 ${rem} 点可自由分配` : rem < 0 ? `点数超出上限 ${-rem} 点` : '点数已全部分配完毕';
  }
  const activeCount = characterData.value.initialActiveSkills.length;
  const passiveCount = characterData.value.initialPassiveSkills.length;
  return isLifeSimMode.value
    ? `已登记特殊体质 ${passiveCount} / 2（至少选择 1 项即可入学）`
    : `已装配主动技能 ${activeCount} / 5 · 特殊体质 ${passiveCount} / 2`;
});

const nextLabel = computed(() => {
  if (step.value === MAX_STEPS) return loading.value ? '正在签发学籍…' : '确认档案，办理入学';
  if (step.value === 4 && excessAttributePoints.value > 0) return `请减回 ${excessAttributePoints.value} 点`;
  return step.value === 1 ? '开始填写档案' : '继续填写';
});

const nextDisabled = computed(() => {
  if (step.value === MAX_STEPS) return loading.value || characterData.value.initialPassiveSkills.length === 0;
  if (step.value === 2) return isLifeSimMode.value ? !selectedNpc.value : !characterData.value.name.trim();
  if (step.value === 4) return !attributeAssessment.value || excessAttributePoints.value > 0;
  return false;
});

watch(motionReduced, reduced => {
  if (reduced) {
    wipeActive.value = false;
  }
});

// 换步骤时启动无残留转场并将页面滚回顶部，避免长表单在下一步从中间开始。
watch(stageKey, () => {
  if (!motionReduced.value) {
    wipeKey.value += 1;
    wipeActive.value = true;
  }
  document.scrollingElement?.scrollTo({ top: 0, behavior: 'auto' });
  window.parent?.scrollTo?.({ top: 0, behavior: 'auto' });
});

function onPointerMove(event: PointerEvent) {
  if (motionReduced.value) return;
  const element = root.value;
  if (!element || event.pointerType !== 'mouse') return;
  const bounds = element.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  // 归一化指针位置驱动背景视差层，取宿主可见窗口而非整页高度作纵向参照。
  const px = Math.max(-1, Math.min(1, (x / Math.max(1, bounds.width)) * 2 - 1));
  const py = Math.max(-1, Math.min(1, (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1));
  cancelAnimationFrame(spotFrame);
  spotFrame = requestAnimationFrame(() => {
    element.style.setProperty('--am-spot-x', `${x}px`);
    element.style.setProperty('--am-spot-y', `${y}px`);
    element.style.setProperty('--am-px', px.toFixed(3));
    element.style.setProperty('--am-py', py.toFixed(3));
  });
}

onBeforeUnmount(() => cancelAnimationFrame(spotFrame));
</script>

<style scoped lang="scss">
.am-app {
  position: relative;
  overflow: hidden;
  padding-bottom: 22px;
  min-height: var(--admission-chat-height, 0px);
  background: var(--am-night);
}
.am-app[data-step='1'] {
  padding-bottom: 0;
  min-height: 0;
  .am-main { display:block; padding:0; }
  .am-cheat { top:65px; right:15px; }
}

.am-main {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 304px;
  align-items: start;
  gap: 18px;
  padding: 6px 22px 0;
}

.am-stage {
  min-width: 0;
}

.am-record {
  position: sticky;
  top: 12px;
}

.am-cheat {
  position: absolute;
  top: 84px;
  right: 24px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 8px 14px;
  background: var(--am-void);
  box-shadow:
    6px 6px 0 #21dff333,
    inset 0 0 0 1px var(--am-line-2);
  color: var(--am-cyan);

  input {
    width: 150px;
    border: 0;
    background: none;
    color: var(--am-text);
    font-size: var(--am-fs-13);
    font-weight: 700;

    &::placeholder {
      color: var(--am-text-3);
    }

    &:focus {
      outline: none;
    }
  }
}

/* 步骤切换：旧页斜着压缩抽走，新页从右侧斜切滑入，内部区块再逐层落位（见 tokens.scss 舞台级联） */
.am-step-enter-active {
  transition:
    transform 0.42s cubic-bezier(0.16, 0.9, 0.2, 1),
    opacity 0.3s ease-out;
}

.am-step-leave-active {
  transition:
    transform 0.24s cubic-bezier(0.7, 0, 0.84, 0),
    opacity 0.24s ease-in;
}

.am-step-enter-from {
  opacity: 0;
  transform: translateX(80px) skewX(-12deg);
}

.am-step-leave-to {
  opacity: 0;
  transform: translateX(-90px) skewX(-12deg) scaleX(0.94);
}

:global(.am-root[data-motion='reduced']) {
  .am-step-enter-active,
  .am-step-leave-active {
    transition: none;
  }
}

@media (max-width: 1080px) {
  .am-main {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-record {
    position: static;
  }
}

@media (max-width: 600px) {
  .am-main {
    padding: 4px 12px 0;
  }

  .am-cheat {
    right: 12px;
  }
}


/* ── 视口锚定斜切转场（百分比多边形，与文档高度完全解耦） */
.am-wipe {
  position: fixed;
  top: var(--am-view-top, 0px);
  left: 0;
  right: 0;
  height: var(--am-view-height, 100vh);
  z-index: 30;
  overflow: hidden;
  pointer-events: none;
}

.am-wipe__slab {
  position: absolute;
  top: -2%;
  bottom: -2%;
  left: 0;
  width: 70%;
  clip-path: polygon(18% 0, 100% 0, 82% 100%, 0 100%);
  transform: translateX(-118%);
  animation: am-wipe-sweep 0.66s cubic-bezier(0.7, 0, 0.2, 1) both;
}

.am-wipe__slab--red {
  z-index: 1;
  --am-hold: 47%;
  background: var(--am-red);
  animation-delay: 0.04s;
}

.am-wipe__slab--ink {
  z-index: 2;
  --am-hold: 40%;
  display: grid;
  align-content: center;
  justify-items: center;
  background:
    repeating-linear-gradient(-14deg, #21dff30d 0 2px, transparent 2px 10px),
    var(--am-deep);
  animation-delay: 0.08s;
}

.am-wipe__slab--sky {
  z-index: 0;
  --am-hold: 55%;
  background: var(--am-cyan);
}

.am-wipe__streak {
  z-index: 3;
  position: absolute;
  top: 34%;
  left: 0;
  width: 46%;
  height: 3px;
  background: linear-gradient(90deg, transparent, #fff 60%, transparent);
  transform: translateX(-110%) rotate(-14deg);
  animation: am-wipe-streak 0.5s cubic-bezier(0.5, 0, 0.2, 1) 0.12s both;
}

.am-wipe__streak--2 {
  top: 66%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--am-cyan-2) 60%, transparent);
  animation-delay: 0.2s;
}

.am-wipe__badge {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 14px 32px 14px 24px;
  border-left: 6px solid var(--am-red);
  background: #0a1238e6;
  box-shadow: 10px 10px 0 #21dff340;
  transform: skewX(var(--am-skew));

  > * {
    transform: skewX(calc(var(--am-skew) * -1));
  }
}

.am-wipe__num {
  color: #fff;
  font-size: var(--am-fs-76);
  line-height: 1;
}

.am-wipe__text {
  display: grid;
  gap: 4px;

  strong {
    color: #fff;
    font-size: var(--am-fs-26);
    font-style: italic;
    font-weight: 900;
    line-height: 1.1;
    white-space: nowrap;
  }
}

.am-wipe__code {
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  font-weight: 800;
  letter-spacing: 0.3em;
}

@keyframes am-wipe-sweep {
  0% {
    transform: translateX(-118%);
  }
  44%,
  56% {
    transform: translateX(var(--am-hold, 42%));
  }
  100% {
    transform: translateX(258%);
  }
}

@keyframes am-wipe-streak {
  to {
    transform: translateX(330%) rotate(-14deg);
  }
}

@media (max-width: 600px) {
  .am-wipe__slab {
    width: 110%;
  }

  .am-wipe__num {
    font-size: var(--am-fs-56);
  }

  .am-wipe__text strong {
    font-size: var(--am-fs-20);
  }
}
</style>
