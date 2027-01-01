<template>
  <div
    ref="root"
    class="am-root am-app"
    :data-motion="motionReduced ? 'reduced' : 'full'"
    :data-step="step"
    :data-idle="pageHidden || undefined"
    @pointermove="onPointerMove"
  >
    <AdmissionScene :step-code="activeCode" :step-num="pad(admissionStepNumber)" :step-index="admissionStepNumber" />

    <AdmissionHeader
      :items="navItems"
      :current="admissionStepNumber"
      :active-id="step"
      :progress="progress"
      :total="navItems.length"
      :motion-reduced="motionReduced"
      :cheat-open="showCheatInput"
      :telemetry="telemetrySummary"
      @go="handleNavClick"
      @toggle-motion="toggleMotion"
      @toggle-cheat="showCheatInput = !showCheatInput"
    />

    <form v-if="showCheatInput" class="am-cheat" @submit.prevent="applyCheatCode">
      <AdmissionIcon name="help" :size="16" />
      <input v-model="cheatCode" type="text" placeholder="输入兑换码" aria-label="兑换码" />
      <button type="submit" class="am-btn am-btn--sm am-btn--primary"><span>兑换</span></button>
    </form>

    <main ref="mainEl" class="am-main" :class="{ 'is-deck': isChoosingAdmissionCharacter }">
      <div class="am-stage">
        <Transition name="am-step" mode="out-in">
          <div :key="stageKey" class="am-stage__body">
            <AdmissionWelcomeStep
              v-if="step === 1"
              @start-roster="enterPresetRoster"
              @start-custom="enterBlankDossier"
              @start-life-sim="enterLifeSimFromWelcome"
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
        v-show="!isChoosingAdmissionCharacter"
        ref="recordComp"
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
      v-if="!isChoosingAdmissionCharacter"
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

    <!-- 首屏潜海快门：不挡任何点击，水光三色斜切迅速拉开 -->
    <div v-if="bootActive && !motionReduced" class="am-boot" aria-hidden="true">
      <div class="am-boot__leaf am-boot__leaf--upper">
        <span class="am-boot__tag">AMAMI ACADEMY // SCHALE REGISTRY</span>
        <b class="am-boot__mega">ADMISSION</b>
      </div>
      <div class="am-boot__leaf am-boot__leaf--lower" @animationend.self="bootActive = false">
        <span class="am-boot__tag">VER 1.99 // STUDENT DOSSIER</span>
        <b class="am-boot__mega">RECORD</b>
      </div>
      <div class="am-boot__core">
        <span class="am-boot__kicker">天海学园 · 新生登记</span>
        <strong class="am-boot__title">
          <span v-for="(char, index) in BOOT_TITLE" :key="index" :style="{ '--am-i': index }">{{ char }}</span>
        </strong>
        <span class="am-boot__bar"><i></i></span>
      </div>
      <div class="am-boot__seam">
        <span class="am-boot__reticle"></span>
      </div>
    </div>

    <!-- 视口锚定跨步水刃切幕：纯白/水青/皇家蔚蓝三色斜板干脆扫过 -->
    <div v-if="wipeActive && !motionReduced" :key="wipeKey" class="am-wipe" aria-hidden="true">
      <span class="am-wipe__slab am-wipe__slab--sky"></span>
      <span class="am-wipe__slab am-wipe__slab--paper"></span>
      <span class="am-wipe__slab am-wipe__slab--cobalt" @animationend.self="wipeActive = false">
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

const BOOT_TITLE = [...'入学档案'];
const root = ref<HTMLElement | null>(null);
const mainEl = ref<HTMLElement | null>(null);
const recordComp = ref<{ $el?: HTMLElement } | null>(null);
const bootActive = ref(!motionReduced.value);
const pageHidden = ref(document.hidden);
const syncHidden = () => (pageHidden.value = document.hidden);

const wipeKey = ref(0);
const wipeActive = ref(false);
let spotFrame = 0;
let disposeHostSync = () => {};

// 根组件常驻同步酒馆父窗口 #chat 可见视窗：无论选角页是否卸载底栏，转场、底栏与右侧学籍卡伴飞始终精准在线。
onMounted(() => {
  document.addEventListener('visibilitychange', syncHidden);

  const iframe = window.frameElement as HTMLElement | null;
  if (!iframe) return;
  const host = window.parent;
  const scrollports: HTMLElement[] = [];
  try {
    for (
      let ancestor = iframe.parentElement;
      ancestor && ancestor !== host.document.body;
      ancestor = ancestor.parentElement
    ) {
      if (/^(auto|scroll|hidden|clip)$/.test(host.getComputedStyle(ancestor).overflowY)) scrollports.push(ancestor);
    }
  } catch {
    return;
  }

  let frame = 0;
  const update = () => {
    frame = 0;
    const el = root.value;
    if (!el) return;
    const bounds = iframe.getBoundingClientRect();
    const scale = bounds.height / (iframe.offsetHeight || 1) || 1;
    const top = bounds.top + iframe.clientTop * scale;
    let bottom = host.innerHeight;
    let viewportTop = 0;
    for (const port of scrollports) {
      const rect = port.getBoundingClientRect();
      viewportTop = Math.max(viewportTop, rect.top + port.clientTop);
      bottom = Math.min(bottom, rect.top + port.clientTop + port.clientHeight);
    }
    const inset = bottom > top ? Math.max(0, window.innerHeight - (bottom - top) / scale) : 0;
    const visibleTop = Math.max(0, (viewportTop - top) / scale);
    const visibleHeight = Math.max(
      320,
      Math.min(window.innerHeight - visibleTop, (bottom - Math.max(top, viewportTop)) / scale),
    );
    el.style.setProperty('--am-actions-inset', `${Math.round(inset)}px`);
    el.style.setProperty('--am-view-top', `${Math.round(visibleTop)}px`);
    el.style.setProperty('--am-view-height', `${Math.round(visibleHeight)}px`);
    el.toggleAttribute('data-offscreen', bounds.bottom < viewportTop || bounds.top > bottom);

    // 宽屏下让右侧实体学籍卡在酒馆长 iframe 外层滚屏时顺滑伴飞
    const main = mainEl.value;
    const recEl = recordComp.value?.$el;
    if (main && recEl && window.innerWidth > 1080 && !isChoosingAdmissionCharacter.value) {
      const mainTop = main.offsetTop;
      const maxOffset = Math.max(0, main.offsetHeight - recEl.offsetHeight - 8);
      const desired = Math.max(0, Math.min(maxOffset, visibleTop - mainTop + 14));
      el.style.setProperty('--am-record-y', `${Math.round(desired)}px`);
    } else {
      el.style.setProperty('--am-record-y', '0px');
    }
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  host.addEventListener('scroll', schedule, { capture: true, passive: true });
  host.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  const ro = new ResizeObserver(schedule);
  if (root.value) ro.observe(root.value);
  update();

  disposeHostSync = () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    host.removeEventListener('scroll', schedule, true);
    host.removeEventListener('resize', schedule);
    window.removeEventListener('resize', schedule);
  };
});

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', syncHidden);
  cancelAnimationFrame(spotFrame);
  disposeHostSync();
});

const activeCode = computed(() => {
  if (isChoosingAdmissionCharacter.value) return 'ROSTER';
  return STEP_CODES[step.value - 1] ?? 'GUIDE';
});

const activeLabel = computed(() => {
  if (isChoosingAdmissionCharacter.value) return '选择身份';
  return navItems.value.find(item => item.id === step.value)?.label ?? '';
});

const telemetrySummary = computed(() => {
  const modeText = isLifeSimMode.value ? '生活模拟' : characterData.value.difficulty;
  const who =
    characterData.value.name.trim() || (admissionArchetypeName.value !== '待选择' ? admissionArchetypeName.value : '待建档');
  return `${who} · ${modeText}`;
});

const stepStatusHint = computed(() => {
  if (step.value === 1) return '核对登记环境，准备建立个人学籍档案';
  if (step.value === 2) {
    if (isLifeSimMode.value) return selectedNpc.value ? `已选扮演角色：${selectedNpc.value.name}` : '请选择要扮演的学园角色';
    return characterData.value.name.trim()
      ? `当前登记：${characterData.value.name.trim()} · ${admissionArchetypeName.value}`
      : '请填写登记姓名或从角色名册选角';
  }
  if (step.value === 3) return `当前身份：${admissionArchetypeName.value} · 身高 ${characterData.value.height} cm`;
  if (step.value === 4) {
    const rem = attributeAssessment.value?.remaining ?? 0;
    return rem > 0
      ? `能力评估进行中 · 尚有 ${rem} 点可自由分配`
      : rem < 0
        ? `点数超出上限 ${-rem} 点`
        : '点数已全部分配完毕';
  }
  const activeCount = characterData.value.initialActiveSkills.length;
  const passiveCount = characterData.value.initialPassiveSkills.length;
  return isLifeSimMode.value
    ? `已登记特殊体质 ${passiveCount} / 2（至少选择 1 项即可入学）`
    : `已装配主动技能 ${activeCount} / 5 · 特殊体质 ${passiveCount} / 2`;
});

function enterPresetRoster() {
  showAdmissionCharacterSelection();
  if (step.value === 1) nextStep();
}

function enterBlankDossier() {
  handleCustomAdmissionChoice(admissionSelectionGender.value);
  if (step.value === 1) nextStep();
}

function enterLifeSimFromWelcome() {
  if (step.value === 1) nextStep();
  if (!isLifeSimMode.value) showLifeSimConfirmModal();
}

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
    bootActive.value = false;
    wipeActive.value = false;
  }
});

watch(stageKey, () => {
  if (!motionReduced.value) {
    wipeKey.value += 1;
    wipeActive.value = true;
  }
  document.scrollingElement?.scrollTo({ top: 0, behavior: 'auto' });
  try {
    const iframe = window.frameElement as HTMLElement | null;
    if (iframe) {
      for (
        let ancestor = iframe.parentElement;
        ancestor && ancestor !== window.parent.document.body;
        ancestor = ancestor.parentElement
      ) {
        if (/^(auto|scroll)$/.test(window.parent.getComputedStyle(ancestor).overflowY)) {
          ancestor.scrollTop = Math.min(ancestor.scrollTop, iframe.offsetTop);
          break;
        }
      }
    }
  } catch {
    // 跨域或独立窗口下安全忽略
  }
});

function onPointerMove(event: PointerEvent) {
  if (motionReduced.value) return;
  const element = root.value;
  if (!element || event.pointerType !== 'mouse') return;
  const bounds = element.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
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
</script>

<style scoped lang="scss">
.am-app {
  position: relative;
  overflow: hidden;
  padding-bottom: 22px;
  background: #0d44c6;
}

.am-main {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 308px;
  align-items: start;
  gap: 20px;
  padding: 8px 24px 0 22px;

  &.is-deck {
    grid-template-columns: minmax(0, 1fr);
    padding-inline: 0;
  }
}

.am-stage {
  min-width: 0;
}

.am-record {
  position: sticky;
  top: 12px;
  translate: 0 var(--am-record-y, 0px);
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
  background: linear-gradient(155deg, rgba(22, 92, 226, 0.92) 0%, rgba(10, 44, 152, 0.95) 100%);
  box-shadow:
    6px 6px 0 rgba(5, 22, 94, 0.42),
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    inset 0 0 0 1px var(--am-cyan-2);
  color: var(--am-cyan-2);

  input {
    width: 150px;
    border: 0;
    background: none;
    color: #ffffff;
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

.am-step-enter-active {
  transition:
    transform 260ms var(--am-ease-out),
    opacity 220ms var(--am-ease-out);
}

.am-step-leave-active {
  transition:
    transform 180ms var(--am-ease-out),
    opacity 160ms var(--am-ease-out);
}

.am-step-enter-from {
  opacity: 0;
  transform: translateX(48px) skewX(-8deg);
}

.am-step-leave-to {
  opacity: 0;
  transform: translateX(-52px) skewX(-8deg) scale(0.97);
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
    order: -1;
    translate: none;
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

/* ── 水位刻度标尺与遥测状态条 ─────────────────────────── */
.am-ruler {
  position: relative;
  height: 24px;
  margin: 6px 22px 2px;
  color: var(--am-cyan-2);

  svg {
    display: block;
    width: 100%;
    height: 18px;
  }
}

.am-ruler__marker {
  position: absolute;
  top: 0;
  width: 2px;
  height: 18px;
  background: var(--am-red);
  transition: left 280ms var(--am-ease-out);

  &::after {
    content: '';
    position: absolute;
    bottom: -4px;
    left: -3px;
    width: 8px;
    height: 8px;
    background: var(--am-red);
    transform: rotate(45deg);
  }
}

.am-ruler__telemetry {
  position: absolute;
  top: -1px;
  right: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 1px 9px;
  background: rgba(9, 40, 138, 0.56);
  box-shadow: inset 0 0 0 1px rgba(176, 250, 255, 0.34);
  color: var(--am-text-2);
  font-size: var(--am-fs-10);
  font-weight: 800;
  letter-spacing: 0.14em;
  pointer-events: none;

  b {
    color: #ffffff;
    letter-spacing: 0.2em;
  }

  i {
    color: var(--am-red);
    font-style: normal;
  }

  span {
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media (max-width: 600px) {
  .am-ruler {
    margin-inline: 12px;
  }

  .am-ruler__telemetry span {
    max-width: 140px;
  }
}

/* ── 首屏潜海快门 ───── */
.am-boot {
  position: fixed;
  top: var(--am-view-top, 0px);
  left: 0;
  right: 0;
  height: var(--am-view-height, 100vh);
  z-index: 40;
  overflow: hidden;
  pointer-events: none;
}

.am-boot__leaf {
  position: absolute;
  inset: -4%;
  display: flex;
  padding: 36px 44px;
  overflow: hidden;
  background:
    repeating-linear-gradient(-14deg, rgba(182, 250, 255, 0.08) 0 2px, transparent 2px 9px),
    linear-gradient(135deg, #1668eb 0%, #0e40be 58%, #072282 100%);
}

.am-boot__leaf--upper {
  align-items: flex-start;
  justify-content: flex-start;
  clip-path: polygon(0 0, 100% 0, 100% 41%, 0 59%);
  animation: am-boot-upper 520ms cubic-bezier(0.76, 0, 0.16, 1) 460ms both;
}

.am-boot__leaf--lower {
  align-items: flex-end;
  justify-content: flex-end;
  clip-path: polygon(0 59%, 100% 41%, 100% 100%, 0 100%);
  animation: am-boot-lower 520ms cubic-bezier(0.76, 0, 0.16, 1) 460ms both;
}

.am-boot__tag {
  position: relative;
  z-index: 1;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  font-weight: 800;
  letter-spacing: 0.28em;
  opacity: 0.85;
}

.am-boot__mega {
  position: absolute;
  color: transparent;
  font-family: var(--am-font-num);
  font-size: var(--am-fs-220);
  font-style: italic;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
  white-space: nowrap;
  -webkit-text-stroke: 2px rgba(196, 252, 255, 0.24);

  .am-boot__leaf--upper & {
    top: 12%;
    left: 4%;
    animation: am-boot-drift-l 1s var(--am-ease-out) both;
  }

  .am-boot__leaf--lower & {
    right: 4%;
    bottom: 10%;
    animation: am-boot-drift-r 1s var(--am-ease-out) both;
  }
}

.am-boot__core {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 14px;
  animation: am-boot-core-out 240ms ease-out 420ms both;
}

.am-boot__kicker {
  color: var(--am-cyan-2);
  font-size: var(--am-fs-12);
  font-weight: 800;
  letter-spacing: 0.42em;
  animation: am-boot-fade 220ms var(--am-ease-out) 40ms both;
}

.am-boot__title {
  display: flex;
  gap: 0.06em;
  color: #fff;
  font-size: var(--am-fs-64);
  font-style: italic;
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.08em;

  span {
    display: inline-block;
    animation: am-boot-char 260ms var(--am-ease-out) both;
    animation-delay: calc(var(--am-i) * 40ms + 30ms);
  }

  span:last-child {
    color: var(--am-cyan-2);
  }
}

.am-boot__bar {
  position: relative;
  width: 260px;
  height: 4px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.22);
  transform: skewX(var(--am-skew));

  i {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, var(--am-red) 0 14%, #ffffff 14% 45%, var(--am-cyan) 45%);
    transform-origin: left center;
    animation: am-boot-load 360ms var(--am-ease-out) 60ms both;
  }
}

.am-boot__seam {
  position: absolute;
  inset: -4%;
  z-index: 3;
  display: grid;
  place-items: center;
  clip-path: polygon(0 58.4%, 100% 40.4%, 100% 41.6%, 0 59.6%);
  background: linear-gradient(90deg, transparent 4%, var(--am-cyan) 24%, #fff 50%, var(--am-cyan) 76%, transparent 96%);
  animation: am-boot-seam 540ms var(--am-ease-out) 380ms both;
}

.am-boot__reticle {
  width: 24px;
  height: 24px;
  border: 2px solid #fff;
  background: var(--am-red);
  transform: rotate(45deg);
}

@keyframes am-boot-upper {
  to {
    transform: translate(-18%, -104%);
  }
}

@keyframes am-boot-lower {
  to {
    transform: translate(18%, 104%);
  }
}

@keyframes am-boot-drift-l {
  from {
    transform: translateX(-10%);
  }
  to {
    transform: translateX(4%);
  }
}

@keyframes am-boot-drift-r {
  from {
    transform: translateX(10%);
  }
  to {
    transform: translateX(-4%);
  }
}

@keyframes am-boot-char {
  from {
    opacity: 0;
    transform: translateY(28%) skewX(-14deg) scale(0.95);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes am-boot-load {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@keyframes am-boot-fade {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

@keyframes am-boot-core-out {
  to {
    opacity: 0;
    transform: scale(1.06);
  }
}

@keyframes am-boot-seam {
  0% {
    opacity: 0;
    transform: scaleX(0.2);
  }
  18% {
    opacity: 1;
    transform: scaleX(1);
  }
  100% {
    opacity: 0;
  }
}

/* ── 视口锚定水刃切幕（水青 / 纯白 / 皇家钴蓝三刃） ──── */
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
  animation: am-wipe-sweep 520ms cubic-bezier(0.7, 0, 0.2, 1) both;
}

.am-wipe__slab--sky {
  z-index: 0;
  --am-hold: 55%;
  background: var(--am-cyan);
}

.am-wipe__slab--paper {
  z-index: 1;
  --am-hold: 47%;
  background: #ffffff;
  animation-delay: 35ms;
}

.am-wipe__slab--cobalt {
  z-index: 2;
  --am-hold: 40%;
  display: grid;
  align-content: center;
  justify-items: center;
  background:
    repeating-linear-gradient(-14deg, rgba(176, 250, 255, 0.1) 0 2px, transparent 2px 10px),
    linear-gradient(135deg, #165ee8 0%, #0b2e9c 100%);
  animation-delay: 70ms;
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
  animation: am-wipe-streak 420ms var(--am-ease-out) 90ms both;
}

.am-wipe__streak--2 {
  top: 66%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--am-cyan-2) 60%, transparent);
  animation-delay: 140ms;
}

.am-wipe__badge {
  display: flex;
  align-items: center;
  gap: 18px;
  padding: 14px 32px 14px 24px;
  border-left: 6px solid var(--am-red);
  background: #ffffff;
  box-shadow: 10px 10px 0 rgba(31, 229, 247, 0.55);
  transform: skewX(var(--am-skew));

  > * {
    transform: skewX(calc(var(--am-skew) * -1));
  }
}

.am-wipe__num {
  color: var(--am-red);
  font-size: var(--am-fs-76);
  line-height: 1;
}

.am-wipe__text {
  display: grid;
  gap: 4px;

  strong {
    color: var(--am-ink);
    font-size: var(--am-fs-26);
    font-style: italic;
    font-weight: 900;
    line-height: 1.1;
    white-space: nowrap;
  }
}

.am-wipe__code {
  color: var(--am-cobalt);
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
  .am-boot__title {
    font-size: var(--am-fs-46);
  }

  .am-boot__mega {
    font-size: var(--am-fs-140);
  }

  .am-boot__bar {
    width: 200px;
  }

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
