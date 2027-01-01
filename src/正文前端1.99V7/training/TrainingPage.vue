<template>
  <section
    ref="host"
    class="amami-training"
    :class="{
      'has-three': ready,
      'stellar-lab': handheld,
      'is-static': staticScene,
      'is-entering': entering,
      'is-observing': observing && ready,
    }"
    :data-mode="mode"
    :data-emblem="selectedStage.emblem"
    :style="portraitLight"
    aria-label="特训与特殊战"
    @keydown="handleKeydown"
    @pointermove="pointerMove"
    @pointerleave="threeStage?.leave()"
  >
    <component :is="'style'">{{ trainingStyles }}</component>
    <component v-if="handheld" :is="'style'">{{ phoneStyles }}</component>
    <TrainingBackdrop
      v-if="!ready"
      :mode="mode"
      :kind="selectedStage.emblem"
      :width="width"
      :height="height"
      :detailed="staticScene"
    />
    <div class="training-border" :inert="observing && ready">
      <svg v-if="!handheld" class="tr-spine" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0h1242L648 32 0 105ZM0 900v-17l771 17Z" fill="#080f32" opacity=".6" />
        <path d="M0 903V670l7 89 18-56L9 829l30 70Zm1440-4H529l911-44Z" fill="var(--tr-enamel)" />
        <path d="m1440 900-545 1 545-23ZM0 900h262L0 884ZM0 43v84l433-91Z" fill="var(--tr-cold)" />
        <path d="M0 0h785L0 113ZM1126 894l314-24v5Z" fill="#091237" />
        <path d="M0 0h506L0 101Zm0 884v-9l447 22Z" fill="var(--tr-enamel)" />
        <path d="m337 66 135-56L193 60l110-37L0 71V0h801Z" fill="#1d3cee" opacity=".36" />
        <path d="M0 897v-5l614 8ZM207 100l303-67 52 4Z" fill="#fff" />
      </svg>
      <header class="amami-training-header">
        <button
          ref="backButton"
          type="button"
          class="amami-training-back"
          aria-label="返回校园地图"
          :disabled="busy"
          @click="emit('back')"
        >
          <MapIcon name="back" /><span v-if="handheld">返回</span>
        </button>
        <h1>{{ handheld ? '挑战' : '特训与特殊战' }}</h1>
        <div class="amami-training-modes" role="group" aria-label="挑战类型">
          <button type="button" :aria-pressed="mode === 'training'" :disabled="busy" @click="setMode('training')">
            <MapIcon name="target" />特训
          </button>
          <button type="button" :aria-pressed="mode === 'special'" :disabled="busy || !hall.accessible"
            @click="setMode('special')">
            <DuelLock v-if="!hall.accessible" class="amami-map-icon" />
            <svg v-else viewBox="0 0 24 24" class="amami-map-icon" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
              <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
            </svg>特殊战<small v-if="!hall.accessible">A 阶开放</small>
          </button>
        </div>
      </header>
      <div class="amami-training-scene">
        <div class="amami-training-character" aria-hidden="true">
          <img
            v-for="layer in portrait.layers.value" :key="layer.key"
            :src="layer.src"
            :style="{ opacity: portrait.visible.value?.src === layer.src ? 1 : 0 }"
            alt=""
            draggable="false"
            @load="layer.load"
            @error="layer.error"
          />
        </div>
        <nav class="amami-training-stages" :aria-label="seat ? '选择特殊战对手' : '选择特训强度'">
          <button
            v-if="!handheld || seat"
            type="button"
            class="amami-training-step is-previous"
            aria-label="上一个"
            :disabled="busy || position === 0"
            @click="move(-1)"
          >
            <MapIcon name="chevron" />
          </button>
          <div class="amami-training-stage-list">
            <button
              v-for="(stage, index) in stages"
              :key="stage.emblem"
              type="button"
              class="amami-training-stage"
              :class="{ 'is-selected': selectedIndex === index }"
              :aria-pressed="selectedIndex === index"
              :data-stage-id="visibleSeats[index]?.id ?? stage.id"
              :data-index="index"
              :disabled="busy"
              @click="move(index - selectedIndex)"
            >
              <TrainingStageCardFrame v-if="!handheld" :kind="stage.emblem" :selected="selectedIndex === index" />
              <span class="amami-training-emblem-slot"><TrainingEmblem :kind="stage.emblem" :live="ready" /></span>
              <span class="amami-training-stage-copy">
                <small>{{ visibleSeats[index]?.title ?? stage.grade }}</small>
                <strong>{{ visibleSeats[index]?.name ?? stage.title }}</strong>
              </span>
            </button>
          </div>
          <button
            v-if="!handheld || seat"
            type="button"
            class="amami-training-step is-next"
            aria-label="下一个"
            :disabled="busy || position === count - 1"
            @click="move(1)"
          >
            <MapIcon name="chevron" />
          </button>
          <button v-if="!seat && !unavailable" ref="observeButton" type="button" class="amami-training-closed"
            :disabled="busy || (!ready && !staticScene)" @click="beginSurvey">
            <MapIcon name="target" />近距观测
          </button>
          <span v-if="error" role="alert" class="amami-training-closed">{{ error }}</span>
        </nav>
        <strong class="amami-training-character-caption">
          <template v-if="seat">推荐 {{ rules.recommendedLevel }} 级 · 性斗力 {{ rules.recommendedPower }}</template>
          <template v-else>{{ trainingDisplayCharacter.name }}</template>
        </strong>
        <section class="amami-training-feature" aria-live="polite" aria-label="当前挑战">
          <div :key="seat?.id ?? featured.stage.id" class="amami-training-feature-name">
            <svg viewBox="0 0 136 115" class="tr-astral-mark" aria-hidden="true">
              <g transform="translate(68 57) rotate(-18)" fill="none">
                <ellipse rx="69" ry="14" stroke="var(--tr-ember)" stroke-width="2.6" />
                <circle r="38" stroke="var(--tr-ember)" stroke-width="5" stroke-dasharray="1 2 1 5" />
                <circle r="34" stroke="white" stroke-width="1.4" />
                <circle r="47" stroke="var(--tr-ember)" stroke-width="1" stroke-dasharray="55 7 6 25" />
                <path d="M-17-7 12-26 16 0-6 23-20 12Z" stroke="var(--tr-ember)" stroke-dasharray="2 3" />
                <path d="M0-55 6-5 30 0 6 6 0 55-6 6-30 0-6-5Z" fill="var(--tr-cold)" />
                <path d="M0-30 4-3 20 0 4 3 0 30-4 3-20 0-4-3Z" fill="white" />
                <circle cx="-61" cy="6" r="4.7" fill="#fff" />
              </g>
            </svg>
            <h2>{{ seat?.title ?? featured.stage.title }}</h2>
          </div>
          <button
            type="button"
            class="amami-training-launch"
            :disabled="busy || !challengeId"
            @click="enter"
          >
            <DuelLock v-if="!challengeId" class="amami-map-icon" />
            <MapIcon v-else name="target" />
            <strong>{{ launchLabel }}</strong><MapIcon v-if="challengeId" name="chevron" />
          </button>
          <span v-if="seat && !seat.unlocked" class="amami-training-closed">{{ requirement }}</span>
        </section>
      </div>
    </div>
    <TrainingScope
      v-if="observing && ready"
      :index="selectedIndex"
      :handheld="handheld"
      @close="closeSurvey"
      @select="position = $event"
      @view="threeStage?.setView($event)"
    />
  </section>
</template>
<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { ContentRendererContext } from '../types/content-renderer';
import { startCampusChallenge } from '../battle/inline-session';
import { readDisplayVariables } from '../engine/tavern-variable-runtime';
import { createPortraitSwitch } from '../engine/portrait-switch';
import { resolveFullbodyPortraitProfile } from '../portrait-registry';
import { MOMOTALK_INVITATIONS_UPDATED_EVENT } from '../phone/terminal/性斗学园脚本/momotalk/store/invitationStore';
import DuelLock from '../vector/DuelLock.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { observeSvgSize } from '../vector/svg-size-observer';
import MapIcon from '../map/MapIcon.vue';
import TrainingBackdrop from './TrainingBackdrop.vue';
import TrainingEmblem from './TrainingEmblem.vue';
import TrainingStageCardFrame from './TrainingStageCardFrame.vue';
import TrainingScope from './TrainingScope.vue';
import { bodies as stages, trainingDisplayCharacter, type TrainingMode } from './catalog';
import { challengeRules as rules, evaluateChallenges } from './challenges';
import { readChallengeFacts } from './access';
import { isTrainingTier } from './roster';
import trainingStyles from './training.css?raw';
import phoneStyles from './training-phone.css?raw';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { createTrainingStage } from './training-three-stage';
import { palettes } from './stage-shaders';

const emit = defineEmits<{ back: []; battle: [] }>();
const context = inject<ContentRendererContext>('content_renderer_context')!;
const backButton = ref<HTMLButtonElement | null>(null);
const observeButton = ref<HTMLButtonElement | null>(null);
const host = ref<HTMLElement | null>(null);
const { width, height } = observeSvgSize(host);
const { isMidnightMode } = useNarrativeChatTheme();
const handheld = usePhonePresentation();
const threeStage = shallowRef<Awaited<ReturnType<typeof createTrainingStage>>>(null);
const ready = computed(() => threeStage.value !== null);
const staticScene = ref(false);
const entering = ref(true);
const observing = ref(false);
const unavailable = ref(false);
let lifetime: AbortController | undefined;
let motion: MediaQueryList;
let selectedAt: number | undefined;
const mode = ref<TrainingMode>('training');
const position = ref(0);
const busy = ref(false);
const error = ref('');
const revision = ref(0);
const refresh = () => { revision.value++; };
const hall = computed(() => {
  revision.value;
  const data = readDisplayVariables(context.message_id, context.variable_revision ?? 0);
  return evaluateChallenges(readChallengeFacts(context.message_id, data));
});
const seat = computed(() => mode.value === 'special' ? hall.value.entries[position.value] : null);
const count = computed(() => seat.value ? hall.value.entries.length : stages.length);
// 舞台固定三个天体槽，十席沿用这三个槽滚动选择。
const first = computed(() => Math.max(0, Math.min(position.value - 1, count.value - stages.length)));
const visibleSeats = computed(() => seat.value ? hall.value.entries.slice(first.value, first.value + stages.length) : []);
const selectedIndex = computed(() => position.value - first.value);
const selectedStage = computed(() => stages[selectedIndex.value]);
const challengeId = computed(() => {
  if (seat.value) return seat.value.unlocked ? seat.value.id : null;
  const id = selectedStage.value.id;
  return isTrainingTier(id) ? id : null;
});
const launchLabel = computed(() => {
  if (busy.value) return '准备入场';
  if (!seat.value) return challengeId.value ? '开始特训' : '暂未开放';
  return !seat.value.unlocked ? '尚未解锁' : seat.value.won ? '再次挑战' : '发起挑战';
});
const requirement = computed(() => {
  const s = seat.value;
  if (!s) return '';
  const story = s.circle === 'sins' ? s.story.text : s.story.text + '或击破' + rules.invitationWaiver + '位七大罪';
  return [s.task.done ? '' : s.task.text, s.story.done ? '' : story].filter(Boolean).join(s.circle === 'sins' ? '，或' : '，并且');
});
const portrait = createPortraitSwitch(() => {
  const opponent = seat.value;
  if (!opponent) return { label: trainingDisplayCharacter.name, src: trainingDisplayCharacter.fullbodyUrl };
  return { label: opponent.name, src: resolveFullbodyPortraitProfile(opponent.name)?.portraitUrl ?? null };
}, () => null);
watch(portrait.visible, () => threeStage.value?.resize(), { flush: 'post' });
watch(() => hall.value.accessible, open => { if (!open) setMode('training'); });
watch([mode, position], () => { error.value = ''; });
const featured = shallowRef({ stage: selectedStage.value });
function revealFeature() {
  featured.value = { stage: selectedStage.value };
}
const portraitLight = computed(() => {
  const ink = palettes[isMidnightMode.value ? 'midnight' : 'day'][mode.value][selectedIndex.value].surface;
  return {
    '--tr-deep': ink[0],
    '--tr-enamel': ink[1],
    '--tr-energy': ink[2],
    '--tr-foil': ink[3],
    '--tr-white-fire': ink[4],
    '--tr-rays': ink[5],
    '--tr-cold': ink[6],
    '--tr-ember': ink[7],
    '--tr-char-rim': ink[5] + (mode.value === 'special' ? 'a8' : '7a'),
  };
});
function setMode(next: TrainingMode) {
  if (mode.value === next || (next === 'special' && !hall.value.accessible)) return;
  position.value = 0;
  mode.value = next;
}
function move(offset: number) {
  position.value = Math.max(0, Math.min(count.value - 1, position.value + offset));
}
async function enter() {
  if (busy.value || !challengeId.value) return;
  busy.value = true;
  error.value = '';
  try {
    await startCampusChallenge(context.message_id, challengeId.value);
    emit('battle');
  } catch (err) {
    refresh();
    error.value = err instanceof Error ? err.message : '暂时无法发起挑战';
  } finally {
    busy.value = false;
  }
}
function handleKeydown(event: KeyboardEvent) {
  if (busy.value) {
    event.stopPropagation();
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    if (observing.value) void closeSurvey();
    else emit('back');
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    move(event.key === 'ArrowUp' ? -1 : 1);
  }
}
function state() {
  return {
    index: selectedIndex.value,
    mode: mode.value,
    midnight: isMidnightMode.value,
    observing: observing.value,
  };
}
function stopStage() {
  lifetime?.abort();
  lifetime = undefined;
  threeStage.value = null;
  staticScene.value = true;
  revealFeature();
}
function useStillScene() {
  stopStage();
  observing.value = false;
  unavailable.value = true;
}
async function syncMotion() {
  stopStage();
  if (motion.matches && !observing.value) return;
  staticScene.value = false;
  const controller = new AbortController();
  lifetime = controller;
  const live = await createTrainingStage(host.value!, state, controller.signal, useStillScene, revealFeature).catch(
    () => null,
  );
  if (controller.signal.aborted) return;
  if (!live) {
    useStillScene();
    return;
  }
  unavailable.value = false;
  threeStage.value = live;
}
function beginSurvey() {
  observing.value = true;
  if (motion.matches) void syncMotion();
  else threeStage.value?.updateState();
}
async function closeSurvey() {
  observing.value = false;
  revealFeature();
  if (motion.matches) stopStage();
  else threeStage.value?.updateState();
  await nextTick();
  observeButton.value?.focus({ preventScroll: true });
}
function pointerMove(event: PointerEvent) {
  if (observing.value || event.pointerType === 'touch') return;
  const button = (event.target as Element).closest<HTMLButtonElement>('.amami-training-stage');
  threeStage.value?.pointer(event.clientX, event.clientY, button ? Number(button.dataset.index) : -1);
}
watch([width, height], () => threeStage.value?.resize(), { flush: 'post' });
watch(
  [mode, selectedIndex],
  () => {
    entering.value = false;
    selectedAt = host.value!.ownerDocument.defaultView!.performance.now();
  },
  { flush: 'sync' },
);
watch(
  [mode, selectedIndex, isMidnightMode],
  () => {
    if (threeStage.value) threeStage.value.updateState(selectedAt);
    else revealFeature();
  },
  { flush: 'post' },
);
onMounted(() => {
  window.addEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, refresh);
  window.addEventListener('mvu-data-updated', refresh);
  motion = host.value!.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', syncMotion);
  void syncMotion();
  backButton.value?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  window.removeEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, refresh);
  window.removeEventListener('mvu-data-updated', refresh);
  motion.removeEventListener('change', syncMotion);
  stopStage();
});
</script>
