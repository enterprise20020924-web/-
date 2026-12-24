<template>
  <section
    ref="host"
    class="amami-training"
    :class="{
      'has-three': ready,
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
    <TrainingBackdrop
      v-if="!ready"
      :mode="mode"
      :kind="selectedStage.emblem"
      :width="width"
      :height="height"
      :detailed="staticScene"
    />
    <div class="training-border" :inert="observing && ready">
      <svg class="tr-spine" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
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
          @click="emit('back')"
        >
          <MapIcon name="back" />
        </button>
        <h1>特训与特殊战</h1>
        <div class="amami-training-modes" role="group" aria-label="挑战类型">
          <button type="button" :aria-pressed="mode === 'training'" @click="setMode('training')">
            <MapIcon name="target" />特训
          </button>
          <button type="button" :aria-pressed="mode === 'special'" @click="setMode('special')">
            <MapIcon name="battle" />特殊战
          </button>
        </div>
      </header>
      <div class="amami-training-scene">
        <div class="amami-training-character" aria-hidden="true">
          <img
            :src="trainingDisplayCharacter.fullbodyUrl"
            :hidden="!!portrait.visible.value"
            alt=""
            draggable="false"
            @load="threeStage?.resize()"
          />
          <img
            v-for="layer in portrait.layers.value"
            :key="layer.key"
            :src="layer.src"
            :hidden="portrait.visible.value?.src !== layer.src"
            alt=""
            draggable="false"
            @load="layer.load"
            @error="layer.error"
          />
        </div>
        <nav class="amami-training-stages" aria-label="选择关卡">
          <button
            type="button"
            class="amami-training-step is-previous"
            aria-label="上一个关卡"
            :disabled="selectedIndex === 0"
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
              :data-stage-id="stage.id"
              :data-index="index"
              @click="selectedIndex = index"
            >
              <TrainingStageCardFrame :kind="stage.emblem" :selected="selectedIndex === index" />
              <span class="amami-training-emblem-slot"><TrainingEmblem :kind="stage.emblem" :live="ready" /></span>
              <span class="amami-training-stage-copy">
                <small>{{ stage.subtitle || bodyNames[stage.emblem] }}</small>
                <strong>{{ stage.title }}</strong>
              </span>
            </button>
          </div>
          <button
            type="button"
            class="amami-training-step is-next"
            aria-label="下一个关卡"
            :disabled="selectedIndex === stages.length - 1"
            @click="move(1)"
          >
            <MapIcon name="chevron" />
          </button>
          <span class="amami-training-closed">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <rect x="4" y="10" width="16" height="12" rx="2" />
              <path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v3" />
            </svg>
            挑战尚未开放
          </span>
        </nav>
        <strong class="amami-training-character-caption">{{ trainingDisplayCharacter.name }}</strong>
        <section class="amami-training-feature" aria-live="polite" aria-label="当前关卡">
          <div :key="featured.stage.id" class="amami-training-feature-name">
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
            <h2>{{ bodyNames[featured.stage.emblem] }}</h2>
          </div>
          <button
            v-if="!unavailable"
            ref="observeButton"
            type="button"
            class="amami-training-launch"
            :disabled="!ready && !staticScene"
            @click="beginSurvey"
          >
            <MapIcon name="target" />
            <strong>天体观测</strong><MapIcon name="chevron" />
          </button>
        </section>
      </div>
    </div>
    <TrainingScope
      v-if="observing && ready"
      :index="selectedIndex"
      @close="closeSurvey"
      @select="selectedIndex = $event"
      @view="threeStage?.setView($event)"
    />
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { createPortraitSwitch } from '../engine/portrait-switch';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { observeSvgSize } from '../vector/svg-size-observer';
import MapIcon from '../map/MapIcon.vue';
import TrainingBackdrop from './TrainingBackdrop.vue';
import TrainingEmblem from './TrainingEmblem.vue';
import TrainingStageCardFrame from './TrainingStageCardFrame.vue';
import TrainingScope from './TrainingScope.vue';
import { trainingStages, trainingDisplayCharacter, type TrainingMode } from './catalog';
import trainingStyles from './training.css?raw';
import { createTrainingStage } from './training-three-stage';
import { palettes } from './stage-shaders';

const emit = defineEmits<{ back: [] }>();
const backButton = ref<HTMLButtonElement | null>(null);
const observeButton = ref<HTMLButtonElement | null>(null);
const host = ref<HTMLElement | null>(null);
const { width, height } = observeSvgSize(host);
const { isMidnightMode } = useNarrativeChatTheme();
const threeStage = shallowRef<Awaited<ReturnType<typeof createTrainingStage>>>(null);
const ready = computed(() => threeStage.value !== null);
const staticScene = ref(false);
const entering = ref(true);
const observing = ref(false);
const unavailable = ref(false);
let lifetime: AbortController | undefined;
let motion: MediaQueryList;
let selectedAt: number | undefined;
const bodyNames = { luna: '月球', terra: '地球', sol: '太阳' };
const mode = ref<TrainingMode>('special');
const selectedIndex = ref(1);
const stages = computed(() => trainingStages[mode.value]);
const selectedStage = computed(() => stages.value[selectedIndex.value]);
const portrait = createPortraitSwitch(
  () => {
    const src = selectedStage.value.displayPortraitUrl;
    return src
      ? { src, label: trainingDisplayCharacter.name, fallbackUrl: trainingDisplayCharacter.fullbodyUrl }
      : null;
  },
  () => null,
);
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
  mode.value = next;
  selectedIndex.value = Math.min(trainingStages[next].length - 1, selectedIndex.value);
}
function move(offset: number) {
  selectedIndex.value = Math.max(0, Math.min(stages.value.length - 1, selectedIndex.value + offset));
}
function handleKeydown(event: KeyboardEvent) {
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
    preset: selectedStage.value.visualPreset,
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
  motion = host.value!.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)');
  motion.addEventListener('change', syncMotion);
  void syncMotion();
  backButton.value?.focus({ preventScroll: true });
});
onBeforeUnmount(() => {
  motion.removeEventListener('change', syncMotion);
  stopStage();
});
</script>
