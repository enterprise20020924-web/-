<template>
  <section
    class="amami-map-entrance"
    :class="{ 'is-tearing': tearing, 'is-tracing': covered, 'is-cut': skipRequested }"
    :style="launch"
    tabindex="-1"
    aria-label="正在打开校园地图"
  >
    <div class="survey-field" aria-hidden="true">
      <div class="survey-mesh"></div>
      <canvas ref="survey" class="survey-city"></canvas>
    </div>
    <div v-if="!flat" ref="stage" class="amami-map-entrance-3d" aria-hidden="true"></div>
    <div v-else class="survey-plan" aria-hidden="true">
      <div ref="sheet" class="survey-sheet">
        <canvas ref="copy"></canvas>
        <i :style="marker"></i>
      </div>
    </div>

    <div v-if="!handheld" class="chart-name" aria-hidden="true">
      <svg viewBox="0 0 540 203" preserveAspectRatio="none" fill="none">
        <g class="chart-fin">
          <path d="M0 138 525 2 367 131 0 197Z" fill="#47ebff" />
          <path d="M0 115 466 20 391 135 0 166Z" fill="#0741ff" />
          <path d="M0 145 455 55 378 161 0 179Z" fill="#081751" />
          <path d="M0 71 488 19 471 29 0 80ZM167 193 329 156 255 183Z" fill="#fff" />
          <path d="M0 178 194 151 67 185ZM356 143 442 93 427 119Z" fill="#ff4973" />
          <path d="M0 87Q183 62 408 33" stroke="#43ffff" stroke-dasharray="2 5" />
          <path d="M14 187 227 161 5 197Z M329 63 381 43 343 69Z" fill="#ffdf89" />
        </g>
        <g class="chart-plane">
          <path d="M323 60 529 4 420 97 390 70Z" fill="#fff" />
          <path d="M371 66 529 4 390 70 370 121Z" fill="#67faff" />
          <path d="M370 121 390 70 421 97Z" fill="#198aff" />
        </g>
      </svg>
      <strong>校园地图</strong>
    </div>

    <div v-else class="chart-seal" aria-hidden="true">
      <svg class="seal-paper" viewBox="0 0 300 84" preserveAspectRatio="none" fill="none">
        <path d="M0 8H265L298 42 264 76H0Z" fill="#112344" stroke="#e8c683" />
        <path d="M0 13H258L286 42 258 71H0Z" fill="#203b5b" />
        <path d="M80 11 114 73H0V11ZM169 72 252 12H265L181 72Z" fill="#a3d6ff" opacity=".11" />
        <path d="M36 80Q116 12 259 28M47 9Q104 67 235 65" stroke="#dbecff" stroke-opacity=".25" />
        <path d="M82 60H234l18-14m-146 17h80m30-45h18" stroke="#f8d694" />
        <path d="M232 18 237 17 238 11 239 17 245 18 239 19 238 25 237 19Z" fill="#fff9d9" />
        <g class="seal-plane">
          <path d="M281 31 242 35l12 8 5 12Z" fill="#fff3cd" />
          <path d="m281 31-27 12 5 12Z" fill="#68cfe1" />
          <path d="m281 31-25 14-6 6 4-8Z" fill="#2e6687" />
        </g>
      </svg>
      <PocketChartMark kind="rose" />
      <strong>校园地图</strong>
    </div>

    <div v-if="!tearing" class="corner-actions">
      <button v-if="waiting" type="button" @click="emit('return')">返回正文</button>
      <button v-if="!failed" type="button" :disabled="skipRequested" @click="skip">
        <span>{{ skipRequested ? '准备中…' : '跳过' }}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 7 7-7 7m7-14 7 7-7 7" /></svg>
      </button>
    </div>
    <div v-if="waiting && !tearing" class="status">
      <span v-if="!failed" class="spinner" aria-hidden="true"></span>
      <strong role="status">{{ failed ? '地图暂时未能展开' : '正在展开地图…' }}</strong>
      <button v-if="failed" type="button" @click="emit('retry')">重试</button>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CampusSchedulePeriod } from './campus-character-schedule';
import type { MapIntro3DHandle, MapIntroPeopleGroup, MapIntroTargetRect } from './map-intro-3d';
import { createMapIntro3D } from './map-intro-loader';
import { createIntroClock } from './shared-three-loader';
import { useCampusOverlay } from './campus-map-artwork';
import reliefUrl from './generated/diorama-relief.png?asset-url';
import { grounds } from './hd2d/grounds';
import PocketChartMark from './PocketChartMark.vue';
import { drawSurvey, frameSurvey } from './map-intro-view';
const props = defineProps<{
  handheld: boolean;
  failed: boolean;
  reducedMotion: boolean;
  artwork?: HTMLCanvasElement | null;
  watchTargetLayout: (invalidate: () => void) => () => void;
  origin?: readonly [number, number] | null;
  anchorPx: readonly [number, number];
  placeName: string;
  period: CampusSchedulePeriod;
  peopleGroups: readonly MapIntroPeopleGroup[];
  landmarksPx: ReadonlyArray<readonly [number, number]>;
  getTargetRect: () => MapIntroTargetRect | null;
}>();
const emit = defineEmits<{
  cover: [];
  tear: [];
  complete: [];
  retry: [];
  return: [];
}>();
const { load: loadRelief } = useCampusOverlay(reliefUrl);
const launch = computed(() => ({
  '--launch-x': (props.origin?.[0] ?? 0.9) * 100 + '%',
  '--launch-y': (props.origin?.[1] ?? 0.1) * 100 + '%',
}));
const marker = computed(() => ({
  left: (props.anchorPx[0] / grounds.width) * 100 + '%',
  top: (props.anchorPx[1] / grounds.height) * 100 + '%',
}));
const survey = ref<HTMLCanvasElement>(),
  stage = ref<HTMLElement>(),
  sheet = ref<HTMLElement>(),
  copy = ref<HTMLCanvasElement>();
const flat = ref(false),
  covered = ref(false),
  tearing = ref(false),
  skipRequested = ref(false);
const pending = ref(false);
const waiting = computed(() => props.failed || pending.value || (skipRequested.value && !props.artwork));
const life = new AbortController();
let cancelWebGL: (() => void) | undefined;
let handle: MapIntro3DHandle | undefined;
let done = false;
let flatStarted = false;
let resumeFlat: (() => void) | undefined;

function cover() {
  if (covered.value || done) return;
  covered.value = true;
  emit('cover');
}
function tear() {
  if (tearing.value || done) return;
  cover();
  tearing.value = true;
  emit('tear');
}
function release() {
  cancelWebGL?.();
  cancelWebGL = undefined;
  handle = undefined;
}
function finish() {
  if (done) return;
  tear();
  done = true;
  life.abort();
  release();
  emit('complete');
}
function skip() {
  if (done) return;
  skipRequested.value = true;
  release();
  if (props.artwork && !props.failed) finish();
}

function alignSheet() {
  const rect = props.getTargetRect();
  if (!rect || !sheet.value) return;
  const { left, top, width, height } = rect;
  Object.assign(sheet.value.style, {
    left: left + 'px',
    top: top + 'px',
    width: width + 'px',
    height: height + 'px',
    transformOrigin: marker.value.left + ' ' + marker.value.top,
  });
}
function paintFlat() {
  const source = props.artwork,
    target = copy.value;
  if (!source || !target || done || props.failed) return;
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d')!.drawImage(source, 0, 0);
  alignSheet();
  pending.value = false;
  resumeFlat?.();
}

// Use the already lit, already framed game canvas even when WebGL is unavailable.
async function useFlat() {
  if (flatStarted || done || skipRequested.value) return;
  if (tearing.value) {
    finish();
    return;
  }
  flatStarted = true;
  release();
  flat.value = true;
  await nextTick();
  if (done || !copy.value) return;
  const stop = props.watchTargetLayout(alignSheet);
  life.signal.addEventListener('abort', stop, { once: true });
  let elapsed = 0;
  const advance = () => !done && !!props.artwork && !props.failed && !skipRequested.value;
  resumeFlat = createIntroClock(copy.value.ownerDocument, life.signal, advance, dt => {
    if (!advance()) return;
    elapsed += dt;
    cover();
    const u = Math.min(1, elapsed / 0.75),
      v = 1 - (1 - u) ** 3;
    const sheetEl = sheet.value!;
    sheetEl.style.transform = 'scale(' + (1 + 0.45 * (1 - v)) + ')';
    sheetEl.style.opacity = String(Math.min(1, u * 4));
    sheetEl.style.filter = 'saturate(' + (0.22 + 0.78 * v) + ') hue-rotate(' + (1 - v) * 54 + 'deg)';
    if (elapsed >= 0.75) tear();
    if (elapsed >= 0.98) finish();
  });
  paintFlat();
}
function sync() {
  if (done) return;
  if (props.reducedMotion || skipRequested.value) {
    skip();
    return;
  }
  if (flat.value) paintFlat();
  else handle?.setColorArtwork(props.failed ? null : (props.artwork ?? null));
}
async function start() {
  const host = stage.value;
  if (!host || !host.ownerDocument.defaultView?.WebGL2RenderingContext) {
    await useFlat();
    return;
  }
  try {
    const preparation = createMapIntro3D(host, {
      reliefUrl: loadRelief(),
      onSurvey(image) {
        const sheet = survey.value;
        if (!sheet || covered.value || done) return;
        drawSurvey(sheet, image);
        const frame = () => frameSurvey(sheet, props.anchorPx, props.getTargetRect()?.height ?? 0);
        frame();
        const stop = props.watchTargetLayout(frame);
        life.signal.addEventListener('abort', stop, { once: true });
        sheet.classList.add('is-ready');
      },
      anchorPx: props.anchorPx,
      placeName: props.placeName,
      period: props.period,
      landmarksPx: props.landmarksPx,
      peopleGroups: props.peopleGroups,
      watchTargetLayout: props.watchTargetLayout,
      getTargetRect: props.getTargetRect,
      onCover: cover,
      onTear: tear,
      onComplete: finish,
      onWaitingChange: value => {
        pending.value = value;
      },
      onContextLost: () => void useFlat(),
    });
    cancelWebGL = preparation.destroy;
    const ready = await preparation.ready;
    if (done || flat.value || skipRequested.value) {
      ready.destroy();
      return;
    }
    handle = ready;
    sync();
    handle?.play();
  } catch (reason) {
    if (done || flat.value || skipRequested.value) return;
    console.warn('[校园地图] 无法投影地形，改用像素地图进场', reason);
    await useFlat();
  }
}

watch(() => [props.artwork, props.failed, props.reducedMotion] as const, sync, { flush: 'post' });
watch(
  () => props.period,
  period => handle?.setPeriod(period),
);
onMounted(() => {
  if (props.reducedMotion) skip();
  else void start();
});
onBeforeUnmount(() => {
  done = true;
  life.abort();
  release();
});
</script>
