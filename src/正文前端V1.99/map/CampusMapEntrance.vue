<template>
  <section
    ref="entrance"
    class="amami-map-entrance"
    :class="{
      'is-3d': mode === '3d',
      'is-tearing': isTearing,
    }"
    :style="mode === '2d' ? pose : undefined"
    tabindex="-1"
    aria-label="正在打开校园地图"
  >
    <template v-if="mode === '3d'">
      <div ref="stageHost" class="amami-map-entrance-3d" aria-hidden="true"></div>
      <div v-if="covered3D" class="chart-name" aria-hidden="true">
        <svg viewBox="0 0 540 203" preserveAspectRatio="none" fill="none">
          <g class="chart-fin">
            <path d="M0 138 525 2 367 131 0 197Z" fill="#47ebff"/>
            <path d="M0 115 466 20 391 135 0 166Z" fill="#0741ff"/>
            <path d="M0 145 455 55 378 161 0 179Z" fill="#081751"/>
            <path d="M0 71 488 19 471 29 0 80ZM167 193 329 156 255 183Z" fill="#fff"/>
            <path d="M0 178 194 151 67 185ZM356 143 442 93 427 119Z" fill="#ff4973"/>
            <path d="M0 87Q183 62 408 33" stroke="#43ffff" stroke-dasharray="2 5"/>
          </g>
          <g class="chart-plane">
            <path d="M323 60 529 4 420 97 390 70Z" fill="#fff"/>
            <path d="M371 66 529 4 390 70 370 121Z" fill="#67faff"/>
            <path d="M370 121 390 70 421 97Z" fill="#198aff"/>
          </g>
        </svg>
        <strong>校园地图</strong>
      </div>
    </template>

    <template v-else>
      <div
        v-for="(band, i) in bands"
        :key="band"
        class="surge"
        :class="band"
        :style="bandStyle(i)"
        aria-hidden="true"
      ></div>

      <div
        v-for="side in ['left', 'right']"
        v-show="t >= COVER"
        :key="side"
        class="shutter sea"
        :class="side"
        aria-hidden="true"
      >
        <i></i><b></b>
      </div>
      <div class="strike"></div>

      <div class="chart" aria-hidden="true">
        <svg class="survey" viewBox="0 0 1672 941" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient :id="`${artId}-plotWash`">
              <stop offset="0.74" stop-color="white" />
              <stop offset="1" stop-color="black" />
            </radialGradient>

            <mask :id="`${artId}-plotMask`" maskUnits="userSpaceOnUse" x="0" y="0" width="1672" height="941">
              <circle cx="836" cy="470" :r="42 + 1298 * blueprintReveal" :fill="`url(#${artId}-plotWash)`" />
            </mask>
          </defs>

          <g :mask="`url(#${artId}-plotMask)`">
            <image :href="blueprint" width="1672" height="941" :opacity="0.95 * blueprintReveal" />
          </g>

          <g ref="buildings" class="buildings">
            <path
              v-for="key in contourKeys"
              :key="key"
              :d="campusContours[key]"
              :style="contourStyle(key)"
              pathLength="1"
              stroke-dasharray="1 1"
              vector-effect="non-scaling-stroke"
            />
          </g>
        </svg>
      </div>

      <svg class="sights" preserveAspectRatio="none" viewBox="0 0 1280 760" fill="none" aria-hidden="true">
        <defs>
          <g :id="`${artId}-corner`">
            <path class="etched" d="M23 113V45l20-20h106m-99 7h41M29 50v26" pathLength="1" />

            <path class="facet" d="M19 48v-7l20-20h30l-3 3H41z" />

            <path d="M109 32h14m5 0h4M16 83v13" stroke="#90f3ff" />
          </g>
        </defs>

        <use :href="`#${artId}-corner`" />
        <use :href="`#${artId}-corner`" transform="translate(1280 760) rotate(180)" />

        <use :href="`#${artId}-corner`" transform="translate(1280 0) scale(-1 1)" />
        <use :href="`#${artId}-corner`" transform="translate(0 760) scale(1 -1)" />

        <g class="meridians">
          <path d="M-80 620Q534 77 1360 157M-60 654Q592 112 1350 190M270 -80Q604 330 410 840M898 -80Q709 380 1050 840" />
        </g>
        <path class="rails etched" pathLength="1" d="M94 760 487 0M110 760 503 0M775 760 1168 0M792 760 1185 0" />

        <path class="horizon etched" pathLength="1" d="M0 380h1280M99 376v8m4-6v4m1074-6v8m4-6v4" />
      </svg>

      <svg class="compass" viewBox="0 0 640 640" fill="none" aria-hidden="true">
        <defs>
          <g :id="`${artId}-needle`">
            <path d="m320 8 8 30-8 18-8-18z" fill="#fff" />
            <path d="M320 15v34l5-12z" fill="#24bdf3" />

            <path d="M316 66h8m-4 4v13" stroke="white" />
          </g>
        </defs>

        <circle class="outerRing" cx="320" cy="320" r="299" pathLength="1" stroke-dasharray="1 1" stroke="#fff" />

        <g :transform="`rotate(${-49 + 60 * arrive} 320 320)`" stroke="#f4feff">
          <circle cx="320" cy="320" r="289" stroke-width="1" opacity=".8" />

          <circle cx="320" cy="320" r="289" pathLength="360" stroke-width="3.2" stroke-dasharray="49 2 1 3 1 34" />

          <circle cx="320" cy="320" r="294" pathLength="360" stroke-width=".85" stroke-dasharray="34 56" />
        </g>

        <g v-once stroke="#ebfcff">
          <path
            v-for="(_, i) in 120"
            :key="i"
            :d="`M320 57v${i % 10 === 0 ? 12 : i % 5 === 0 ? 7 : 3.4}`"
            :transform="`rotate(${i * 3} 320 320)`"
            :stroke-width="i % 10 === 0 ? 1.6 : 0.85"
            :opacity="i % 10 === 0 ? 1 : 0.67"
          />
        </g>

        <g :transform="`rotate(${-23 * (1 - arrive)} 320 320)`" stroke="#dcfaff">
          <g v-for="(quadrant, q) in 4" :key="quadrant" :transform="`rotate(${20 + 90 * q} 320 320)`">
            <path d="M320 16a304 304 0 0 1 113.9 22.2" stroke-width=".7" />
            <path
              v-for="(_, i) in 13"
              :key="i"
              :d="`M320 16v${i % 3 ? 2.5 : 5}`"
              :transform="`rotate(${i * 1.83} 320 320)`"
            />
          </g>
        </g>

        <circle cx="320" cy="320" r="258" stroke="#cafaff" opacity=".57" />

        <g :transform="`rotate(${56 - 74 * arrive} 320 320)`" stroke="#5ef0ff">
          <circle cx="320" cy="320" r="249" stroke-width=".85" opacity=".84" />

          <circle cx="320" cy="320" r="249" pathLength="360" stroke-width="3.5" stroke-dasharray="53 3 2 32" />

          <circle
            cx="320"
            cy="320"
            r="245"
            pathLength="360"
            stroke="#efffff"
            stroke-width=".85"
            stroke-dasharray="17 73"
          />
        </g>

        <g>
          <use :href="`#${artId}-needle`" />
          <use :href="`#${artId}-needle`" transform="rotate(90 320 320)" />
          <use :href="`#${artId}-needle`" transform="rotate(180 320 320)" />
          <use :href="`#${artId}-needle`" transform="rotate(270 320 320)" />
        </g>

        <circle :style="shockStyle(0)" class="shock" cx="320" cy="320" r="190" stroke="white" stroke-width="2" />

        <circle :style="shockStyle(1)" class="shock" cx="320" cy="320" r="190" stroke="#6ef0ff" stroke-width="3" />
      </svg>

      <div class="splinters" aria-hidden="true">
        <i v-for="(shard, i) in shards" :key="i" :style="shardStyle(shard, i)"></i>
      </div>

      <div v-show="t >= 280 && t < 980" class="titleArt" role="img" aria-label="天海学园，校园地图">
        <div class="academy" aria-hidden="true"><i></i>天海学园<i></i></div>

        <div class="word" :data-assembled="t >= 500 && t <= TEAR ? true : undefined" aria-hidden="true">
          <span :style="echoStyle(-1)" class="echo-far">校园地图</span
          ><span :style="echoStyle(1)" class="echo-near">校园地图</span><span class="wordFace">校园地图</span
          ><span v-for="(clip, i) in slices" :key="i" class="letter-slice" :style="sliceStyle(clip, i)">校园地图</span
          ><span class="sheen">校园地图</span>
        </div>
      </div>
    </template>

    <div v-if="!isTearing && (waiting || (!failed && (mode === '3d' || ready)))" class="corner-actions">
      <button v-if="waiting" type="button" @click="emit('return')">返回正文</button>
      <button v-if="!failed && (mode === '3d' || ready)" type="button" @click="skip">
        <span>{{ skipRequested && !ready ? '准备中…' : '跳过' }}</span
        ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 7 7-7 7m7-14 7 7-7 7" /></svg>
      </button>
    </div>

    <div v-if="waiting && !isTearing" class="status" :class="{ 'is-3d-status': mode === '3d' }">
      <span v-if="!failed" class="spinner" aria-hidden="true"></span
      ><strong role="status">{{ failed ? '地图暂时未能展开' : '正在展开地图…' }}</strong
      ><button v-if="failed" type="button" @click="emit('retry')">重试</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { campusBuildingOrder as contourKeys, campusContours } from './campus-map-contours';
import type { CampusSchedulePeriod } from './campus-character-schedule';
import type { MapIntro3DHandle, MapIntroPeopleGroup, MapIntroTargetRect } from './map-intro-3d';
import { createMapIntro3D } from './map-intro-loader';

const props = defineProps<{
  ready: boolean;
  failed: boolean;
  reducedMotion?: boolean;
  blueprint?: string;
  loadBlueprint: () => Promise<string>;
  artworkImage?: HTMLImageElement | null;
  watchTargetLayout?: (invalidate: () => void) => () => void;
  origin?: readonly [number, number] | null;
  anchorPx?: readonly [number, number] | null;
  placeName?: string;
  period?: CampusSchedulePeriod;
  peopleGroups?: readonly MapIntroPeopleGroup[];
  landmarksPx?: ReadonlyArray<readonly [number, number]>;
  getTargetRect?: () => MapIntroTargetRect | null;
}>();

const emit = defineEmits<{
  cover: [];
  tear: [mode: '3d' | '2d'];
  complete: [];
  retry: [];
  return: [];
}>();

const COVER = 260;
const TEAR = 800;
const END = 1160;
const entrance = ref<HTMLElement>();
const stageHost = ref<HTMLElement>();
const buildings = ref<SVGGElement>();
const artId = `amami-survey-${useId()}`;

const mode = ref<'3d' | '2d'>(props.reducedMotion ? '2d' : '3d');
const t = ref(0);
const waiting3D = ref(false);
const torn3D = ref(false);
const skipRequested = ref(false);
const covered3D = ref(false);

const waiting = computed(() => {
  if (mode.value === '3d') return waiting3D.value || props.failed;
  return t.value === COVER && (!props.ready || props.failed);
});
const isTearing = computed(() => (mode.value === '3d' ? torn3D.value : t.value >= TEAR));

const bands = ['cyan', 'ice', 'sea'];
type ContourKey = (typeof contourKeys)[number];

const drawOrder = new Map<ContourKey, number>();
const shards = [
  [-335, -141, 32],
  [382, 157, 28],
  [-438, 107, 43],
  [314, -153, 21],
  [-258, -194, 16],
  [454, -81, 34],
  [-401, 174, 21],
  [275, 196, 14],
];
const slices = Array.from({ length: 6 }, (_, i) => {
  const left = (i * 100) / 6;
  const right = ((i + 1) * 100) / 6;
  return `polygon(${Math.max(0, left - 4)}% 0,${i === 5 ? 100 : right - 4}% 0,${Math.min(100, right + 4)}% 100%,${i === 0 ? 0 : left + 4}% 100%)`;
});
const progress = (start: number, end: number) => Math.min(1, Math.max(0, (t.value - start) / (end - start)));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const smooth = (p: number) => p * p * (3 - 2 * p);

// Sample the preview's cubic-bezier at the same time as the SVG strokes and title.
function burst(p: number, x1: number, x2: number) {
  if (p === 0 || p === 1) return p;
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 18; i++) {
    const u = (lo + hi) / 2,
      v = 1 - u;
    if (3 * v * v * u * x1 + 3 * v * u * u * x2 + u ** 3 < p) lo = u;
    else hi = u;
  }
  return smooth((lo + hi) / 2);
}
const arrive = computed(() => easeOut(progress(240, 500)));
const blueprintReveal = computed(() => easeOut(progress(240, 470)));
const titleIn = computed(() => easeOut(progress(280, 495)));
const titleOut = computed(() => easeOut(progress(TEAR, TEAR + 180)));
const pose = computed(() => {
  const depart = progress(TEAR, TEAR + 120);
  const exit = easeOut(progress(TEAR, TEAR + 173));
  const titleLight = titleIn.value * (1 - titleOut.value);
  const sweep = smooth(progress(520, 720));
  return {
    '--flash': easeOut(progress(0, 180)),
    '--blade-light': Number(t.value > 0) * (1 - progress(COVER * 0.52, COVER * 0.95)),
    '--split': burst(progress(TEAR, END), 0.42, 0.14) * 64 + '%',
    '--edge-light': t.value < TEAR ? 0 : 1 - progress(TEAR + 90, END),
    '--ink': easeOut(progress(240, 454)) * (1 - depart),
    '--chart-scale': 1 + 0.05 * easeOut(depart),
    '--dial-light': arrive.value * (1 - exit),
    '--dial-scale': 0.85 + 0.15 * arrive.value + 0.28 * exit,
    '--draw': 1 - arrive.value,
    '--title-light': titleLight,
    '--academy-light': smooth(titleLight),
    '--academy-y': (1 - titleIn.value) * -14 - titleOut.value * 18 + 'px',
    '--sweep': sweep,
    '--sheen-light': Number(sweep > 0 && sweep < 1),
  };
});
function bandStyle(i: number) {
  const start = 35 + i * 25;
  return {
    visibility: t.value <= start || t.value >= COVER ? ('hidden' as const) : ('visible' as const),
    '--band': burst(progress(start, COVER - (2 - i) * 18), 0.76, 0.24),
  };
}
function contourStyle(key: ContourKey) {
  const start = 240 + (drawOrder.get(key) ?? 0) * 5;
  const p = easeOut(progress(start, start + 150));
  return { strokeDashoffset: 1 - p, opacity: Math.min(1, p * 4), fillOpacity: p };
}
function shockStyle(i: number) {
  const start = 290 + i * 50;
  const p = progress(start, start + 264);
  return { opacity: Math.min(1, p * 7) * (1 - p) ** 2, '--shock-scale': 0.15 + 1.61 * easeOut(p) };
}
function shardStyle([x, y, width]: number[], i: number) {
  const start = 290 + (i % 4) * 18;
  const flight = progress(start, start + 260);
  const p = easeOut(flight);
  return {
    width: width + 'px',
    '--x': (x * p) / 12.8 + 'cqi',
    '--y': (y * p) / 7.6 + 'cqh',
    '--stretch': 0.5 + p,
    opacity: Math.min(1, 6 * flight) * (1 - smooth(flight)),
  };
}
function sliceStyle(clipPath: string, i: number) {
  const p = easeOut(progress(280 + i * 17, 415 + i * 17));
  const x = (1 - p) * (i % 2 ? 1 : -1) * (90 + i * 12) + titleOut.value * (i < 3 ? -1 : 1) * (262 + i * 15);
  return { clipPath, opacity: smooth(p * (1 - titleOut.value)), '--x': x + 'px', '--y': -0.36 * x + 'px' };
}
function echoStyle(sign: number) {
  return {
    opacity: titleIn.value * (1 - titleOut.value) * (sign > 0 ? 0.58 : 0.32),
    '--x': sign * (7 + (1 - titleIn.value) * 55 + titleOut.value * 125) + 'px',
    '--y': sign * (9 + titleOut.value * 35) + 'px',
  };
}

let view: Window | null = null;
let frame = 0;
let lastTick = 0;
let cancelPreparation: (() => void) | undefined;
let intro3D: MapIntro3DHandle | null = null;
let unmounted = false;
let coveredOnce = false;
let tornOnce = false;
let completedOnce = false;
let contoursMeasured = false;

function emitCoverOnce() {
  if (coveredOnce || unmounted) return;
  coveredOnce = true;
  emit('cover');
}

function emitTearOnce(tearMode: '3d' | '2d') {
  if (tornOnce || unmounted) return;
  emitCoverOnce();
  tornOnce = true;
  if (tearMode === '3d') torn3D.value = true;
  emit('tear', tearMode);
}

function emitCompleteOnce(finishMode: '3d' | '2d') {
  if (completedOnce || unmounted) return;
  emitTearOnce(finishMode);
  completedOnce = true;
  destroy3D();
  emit('complete');
}

function destroy3D() {
  cancelPreparation?.();
  cancelPreparation = undefined;
  intro3D = null;
  waiting3D.value = false;
}

function measure2DContours() {
  if (contoursMeasured || !buildings.value) return;
  contoursMeasured = true;
  Array.from(buildings.value.querySelectorAll('path'), (path, i) => {
    const box = path.getBBox();
    return { key: contourKeys[i], distance: Math.hypot(box.x + box.width / 2 - 836, box.y + box.height / 2 - 470.5) };
  })
    .sort((a, b) => a.distance - b.distance)
    .forEach(({ key }, i) => drawOrder.set(key, i));
}

function seek(next: number) {
  const previous = t.value;
  t.value = next;
  if (previous < COVER && next >= COVER) emitCoverOnce();
  if (previous < TEAR && next >= TEAR) emitTearOnce('2d');
  if (previous < END && next === END) emitCompleteOnce('2d');
}

function tick(now: number) {
  frame = 0;
  const limit = props.ready && !props.failed ? END : COVER;
  seek(Math.min(limit, t.value + Math.max(0, now - lastTick)));
  lastTick = Math.max(now, lastTick);
  if (view && t.value < limit) frame = view.requestAnimationFrame(tick);
}

function syncClock() {
  if (mode.value !== '2d' || !view || t.value === END) return;
  if (props.reducedMotion) {
    view.cancelAnimationFrame(frame);
    frame = 0;
    seek(props.ready && !props.failed ? END : COVER);
  } else if (!frame && !waiting.value) {
    lastTick = view.performance.now();
    frame = view.requestAnimationFrame(tick);
  }
}

async function fallbackTo2D(reason?: unknown) {
  if (unmounted || completedOnce || tornOnce) return;
  if (reason) console.warn('[校园地图] 3D 展开演出不可用，已切换至 2D 开场', reason);
  destroy3D();
  mode.value = '2d';
  await nextTick();
  if (unmounted || completedOnce) return;
  measure2DContours();
  syncClock();
  if (skipRequested.value && props.ready && !props.failed) {
    skip();
  }
}

function feedColorArtworkTo3D() {
  if (!intro3D) return;
  if (props.ready && !props.failed) {
    void intro3D.setColorArtwork(props.artworkImage ?? null);
  } else {
    void intro3D.setColorArtwork(null);
  }
}

async function mount3D() {
  const host = stageHost.value;
  if (!host) {
    await fallbackTo2D();
    return;
  }
  try {
    const preparation = createMapIntro3D(host, {
      blueprintUrl: props.loadBlueprint(),
      origin: props.origin ?? [0.9, 0.1],
      anchorPx: props.anchorPx ?? [835, 477],
      placeName: props.placeName || '中心广场',
      period: props.period ?? 'daytime',
      landmarksPx: props.landmarksPx ?? [],
      watchTargetLayout: props.watchTargetLayout,
      peopleGroups: props.peopleGroups ?? [],
      getTargetRect: props.getTargetRect,
      onCover: () => {
        covered3D.value = true;
        emitCoverOnce();
      },
      onWaitingChange: value => {
        waiting3D.value = value;
      },
      onTear: () => emitTearOnce('3d'),
      onComplete: () => emitCompleteOnce('3d'),
      onContextLost: () => {
        if (!tornOnce && !completedOnce) void fallbackTo2D('WebGL context lost');
      },
    });
    cancelPreparation = preparation.destroy;
    const handle = await preparation.ready;

    if (unmounted || completedOnce || mode.value !== '3d') {
      handle.destroy();
      return;
    }

    intro3D = handle;
    feedColorArtworkTo3D();
    if (props.period) handle.setPeriod(props.period);
    handle.play();
    if (skipRequested.value) handle.skip();
  } catch (error) {
    if (mode.value === '3d') await fallbackTo2D(error);
  }
}

function skip() {
  skipRequested.value = true;
  if (mode.value === '3d') {
    if (intro3D) {
      intro3D.skip();
    } else if (props.ready && !props.failed) {
      emitCompleteOnce('3d');
    }
    return;
  }
  if (!view || !props.ready || props.failed || t.value >= TEAR) return;
  lastTick = view.performance.now();
  seek(TEAR);
  syncClock();
}

watch(
  () => [props.ready, props.failed, props.artworkImage, props.reducedMotion] as const,
  ([ready, failed, , reduced]) => {
    if (reduced && mode.value === '3d') {
      if (ready && !failed) emitCompleteOnce('3d');
      else void fallbackTo2D();
      return;
    }
    if (mode.value === '3d') {
      feedColorArtworkTo3D();
      if (ready && !failed && skipRequested.value && !intro3D) {
        emitCompleteOnce('3d');
      }
      return;
    }
    syncClock();
  },
);

watch(
  () => props.period,
  period => {
    if (period && intro3D) intro3D.setPeriod(period);
  },
);

onMounted(() => {
  view = entrance.value?.ownerDocument.defaultView ?? window;
  if (mode.value === '3d') {
    void mount3D();
  } else {
    measure2DContours();
    syncClock();
  }
});

onBeforeUnmount(() => {
  unmounted = true;
  destroy3D();
  view?.cancelAnimationFrame(frame);
  view = null;
});
</script>
