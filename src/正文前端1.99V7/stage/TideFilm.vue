<template>
  <svg v-if="!celestial" class="tide-ink" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid + '-ink'" x1="0" x2="1" y1="0" y2=".35">
        <stop stop-color="#03071f" />
        <stop offset=".42" stop-color="var(--tide-navy)" />
        <stop offset=".66" stop-color="var(--tide-ink)" />
        <stop offset="1" stop-color="var(--tide-blue)" />
      </linearGradient>
      <clipPath :id="uid + '-cut'" clipPathUnits="objectBoundingBox">
        <path v-if="waterPath" class="reading-curve" transform="scale(.000833333333 .00384615385)" :d="waterPath + 'V260H0Z'" />
        <path v-else d="M0 .21 C.30 .065 .46 .21 .59 .30 S.84 .42 1 .026 V1H0Z" />
      </clipPath>
      <pattern :id="uid + '-dots'" width="6" height="6" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.2" fill="#63ffff" />
      </pattern>
    </defs>
    <g v-if="waterPath">
      <path class="reading-curve" :d="waterPath + 'V260H0Z'" :fill="'url(#' + uid + '-ink)'" />
      <path class="reading-curve" :d="waterPath" stroke="#0c36ef" stroke-width="17" transform="translate(0 -6)" fill="none"/>
      <path class="reading-curve" :d="waterPath" stroke="#3dedff" stroke-width="7" transform="translate(0 -12)" fill="none"/>
      <path class="reading-curve" :d="waterPath" stroke="#fff" stroke-width="3.5" fill="none"/>
      <path d="M0 12 195 35 0 76ZM0 28 90 46 0 55Z" fill="#1664ff"/>
      <path d="M0 16 96 30 0 47ZM0 49 113 35 0 61Z" fill="#49f2ff"/>
      <path d="M0 22 151 33 0 30Z" fill="#fff" />
    </g>
    <g v-else>
    <path d="M0 45C319-23 496 26 705 68S1010 98 1200 3V260H0Z" fill="#061045" />
    <path d="M0 43C205-7 447-3 724 68Q986 134 1200 2V246H0Z" fill="#1359ff" />
    <path d="M0 43C215 6 415-32 757 81Q930 136 1200 4V260H0Z" fill="#35edfe" />
    <path d="M0 48C285 2 443 21 688 69S1023 107 1200 6V260H0Z" fill="#fff" />
    <path d="M0 53C293 2 521 32 700 75S1014 112 1200 9V260H0Z" :fill="'url(#' + uid + '-ink)'" />
    <path d="M0 17 184 29 0 65ZM145 34Q341-4 547 41L289 23ZM597 53Q848 120 962 84Q825 131 597 53Z" fill="#0a43fb" />
    <path d="M0 50 129 33 0 76ZM260 15Q432 8 584 42Q392 16 260 15Z" fill="#31ecff" />
    <path d="M0 21 133 30 0 30ZM123 47 245 25 177 43ZM923 97Q1068 82 1176 11Q1082 84 923 97Z" fill="white" />
    </g>
    <path d="M0 63 120 42 0 178ZM402 247 757 148 599 260H389Z" :fill="'url(#' + uid + '-dots)'" opacity=".24" />
    <path d="M0 188 0 260H1200V108Q1008 184 833 155Q345 288 0 188Z" fill="#030923" opacity=".42" />
    <path d="M0 228Q401 267 709 171L529 260H0Z" fill="#0d35a3" opacity=".38" />
    <path d="M0 216Q322 295 817 151" stroke="#3b91ff" opacity=".32" fill="none"/>
    <path d="M0 226 0 260 99 260 25 247 92 249Z" fill="var(--tide-marker)"/>
    <path d="M995 260 1200 253V169L1176 221Z" fill="#090e31" opacity=".72" />
  </svg>
  <div ref="film" class="tide-film" :style="celestial ? undefined : { '--tide-cut': 'url(#' + uid + '-cut)' }" aria-hidden="true">
    <svg v-if="celestial && !fullscreen" class="bpm-sky-chart" viewBox="0 0 400 208" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient :id="uid + '-chart'">
          <stop stop-color="#b6c6ff" stop-opacity="0" />
          <stop offset=".72" stop-color="#abbfff" stop-opacity=".09" />
          <stop offset="1" stop-color="#dedcff" stop-opacity=".24" />
        </linearGradient>
        <linearGradient :id="uid + '-thread'">
          <stop stop-color="#ffda95" stop-opacity="0" />
          <stop offset=".28" stop-color="#ffda95" stop-opacity=".3" />
          <stop offset=".5" stop-color="#ffefca" stop-opacity=".6" />
          <stop offset=".72" stop-color="#ffda95" stop-opacity=".3" />
          <stop offset="1" stop-color="#ffda95" stop-opacity="0" />
        </linearGradient>
      </defs>
      <g :stroke="'url(#' + uid + '-chart)'" stroke-width=".7">
        <circle cx="435" cy="-45" r="171"/>
        <circle cx="435" cy="-45" r="175" stroke-width="3" stroke-dasharray="1 7"/>
        <path d="M65 166Q259 136 401 32M108 161Q290 130 401 69M202 141 304 94 355 110 394 64"/>
      </g>
      <path d="M350 110H360M355 105V115M300 94H308M304 90V98" stroke="#f1dfba" opacity=".35" />
      <path d="M72 46H282M5 155H395" :stroke="'url(#' + uid + '-thread)'" stroke-width=".9"/>
      <path d="m194 155 6-2 6 2-6 2Z" fill="#ffde9e"/>
    </svg>
    <div class="tide-projection">
      <video ref="screen" muted loop playsinline preload="none" :poster="still" />
      <svg class="tide-aperture" viewBox="0 0 1200 670" preserveAspectRatio="none" fill="none">
        <path d="M0 0H318Q145 54 0 403ZM1200 466Q1130 592 738 670H1200Z" fill="#0025b5" opacity=".34" />
        <path d="M-10 256C82 119 190 36 504-12M807 681Q1069 637 1210 484" stroke="#72fdff" stroke-width="2" />
        <path
          d="M-10 274C97 97 271 28 591 0M532 665Q1077 646 1212 396"
          stroke="white"
          stroke-dasharray="63 7 1 4 12 2 109 37"
          opacity=".78"
        />
        <path d="M0 242Q58 80 267 0H201Q61 43 0 126ZM874 670Q1130 627 1200 560V626Z" fill="#4af9fe" />
        <path d="M0 167 89 42 136 0H0ZM1095 670 1200 612V670Z" fill="#fafeff" />
      </svg>
      <div class="tide-location">
        <svg class="tide-orbit" viewBox="0 0 300 300" fill="none">
          <circle cx="150" cy="150" r="143" stroke="white" stroke-opacity=".4" />
          <circle cx="150" cy="150" r="135" stroke="#80faff" stroke-width="3" stroke-dasharray="1 13.14" />
          <path d="M150 7a143 143 0 0 1 143 143M150 293A143 143 0 0 1 7 150" stroke="white" stroke-width="3" />
          <path d="m150 0 7 19-7 19-7-19Zm0 300-7-19 7-19 7 19Z" fill="#fff07d" />
          <ellipse
            cx="150"
            cy="151"
            rx="192"
            ry="87"
            transform="rotate(-24 150 151)"
            stroke="#afffff"
            stroke-dasharray="180 118 48 41"
          />
          <path d="M292 54Q294 66 306 68 294 69 292 82 290 69 278 68 290 66 292 54Z" fill="white" />
        </svg>
        <strong :class="{ 'is-long': location.length > 7 }">{{ location }}</strong>
        <span>{{ time }}</span>
      </div>
    </div>
    <svg ref="edge" class="tide-edge" viewBox="0 0 1200 670" preserveAspectRatio="none" fill="none">
      <g fill="#6cffff">
        <path d="M0 0 62 0-347 670H-348ZM1548 0 1200 670H1150Z" opacity=".46" />
        <path d="M0 0H16L-348 670ZM1548 0 1200 670H1183Z" />
        <path d="M40 0-135 325-254 554ZM1500 0 1366 305 1185 630Z" opacity=".74" />
      </g>
      <path d="M0 0-348 670M1548 0 1200 670" stroke="white" stroke-width="11" />
      <path
        d="M32 0-316 670M1516 0 1168 670"
        stroke="white"
        stroke-dasharray="68 7 2 5 12 15 143 24"
        stroke-width="2"
      />
      <path
        d="m-99 216 20-30-9 30 71 4-76 4-21 30 10-30-54-4ZM1329 421l26-39-12 39 63 5-70 5-26 40 12-40-95-5Z"
        fill="white"
      />
    </svg>
    <div class="tide-wake">
      <svg ref="wake" :viewBox="celestial ? '0 0 400 140' : '0 0 1200 260'" preserveAspectRatio="none" fill="none">
        <path
          class="reading-curve"
          :d="waterPath || (celestial ? orbit : 'M0 64C289 5 481 32 697 83S1020 115 1200 12')"
          :stroke="celestial ? '#ffedc8' : '#5dfaff'"
        />
        <path v-if="!celestial" class="reading-curve" :d="waterPath || 'M0 71C400 2 520 51 701 92S1036 115 1200 23'" :transform="waterPath ? 'translate(0 8)' : undefined" stroke="#adffff" stroke-dasharray="42 4 26 9 3 12 24 72" opacity=".42" />
        <g v-else>
          <defs>
            <linearGradient :id="uid + '-arc'">
              <stop stop-color="#f2ba6e" />
              <stop offset=".13" stop-color="#fff5d6" />
              <stop offset=".46" stop-color="#94baff" stop-opacity=".1" />
              <stop offset=".76" stop-color="#c9eaff" />
              <stop offset="1" stop-color="#ffda88" />
            </linearGradient>
          </defs>
          <path :d="orbit" :stroke="'url(#' + uid + '-arc)'" stroke-width="5" opacity=".22" />
          <path :d="orbit" transform="translate(0 4)" stroke="#ffdc99" stroke-dasharray=".8 4.5" stroke-width="2.6" opacity=".78" />
          <path d="M-6 90C62 159 338 129 407 70M-6 104C56 146 308 165 404 91" :stroke="'url(#' + uid + '-arc)'" stroke-width=".8" />
          <path d="M34 116V153" stroke="#ffdf9f" opacity=".76"/>
          <path d="m34 111 4 5-4 5-4-5Zm260 7 3 3-3 4-3-4Z" fill="#fff5cb" stroke="#eeba6e"/>
          <g transform="translate(328 114)">
            <circle r="10" stroke="#ffe6ac" stroke-width=".8" stroke-dasharray="9 3 1 3" />
            <path d="M0-14 3-3 19 0 3 3 0 14-3 3-19 0-3-3Z" fill="#ffe3a2" />
            <path d="M0-7 2 0 0 7-2 0Z" fill="white" />
          </g>
        </g>
      </svg>
      <svg ref="glintNode" class="tide-glint" viewBox="0 0 1200 260" preserveAspectRatio="none" fill="none">
        <path d="M-203 9Q-91 7 0-1Q-58 7-203 9Z" fill="#8dffff" opacity=".72" />
        <path d="M-92 4 0-2 33 0Z" fill="white" />
        <path d="M0-12 3-2 27 0 3 2 0 13-2 2-29 0-2-2Z" fill="white" />
        <circle cx="-22" cy="10" r="2.5" stroke="#85ffff" />
        <circle cx="-40" cy="14" r="1.7" fill="#ffffbb" />
        <path d="m-68 10 3 5 5 2-5 1-3 5-1-5-6-1 6-2Z" fill="#54faff" />
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import movie from './amami-tide.webm?asset-url';
import still from './amami-tide.webp?asset-url';

const props = defineProps<{
  waterPath?: string;
  celestial: boolean;
  paused: boolean;
  midnight: boolean;
  fullscreen?: boolean;
  location: string;
  time: string;
  segment?: string;
}>();

const uid = 'surf-' + useId();
const orbit = 'M-10 93C35 144 314 150 412 78';
const film = ref<HTMLElement>();
const screen = ref<HTMLVideoElement>();
const edge = ref<SVGSVGElement>();
const wake = ref<SVGSVGElement>();
const glintNode = ref<SVGSVGElement>();
let observer: IntersectionObserver;
let reduced: MediaQueryList;
let host: Document;
let visible = false;
let videoVisible = false;
let firstView = true;
let sweep: Animation | undefined;
let edgeMotion: Animation | undefined;
let glint: Animation | undefined;
let crest: Keyframe[] | undefined;

function sampleCrest() {
  // Sample the painted crest in its own coordinate space, including on narrow screens.
  const path = wake.value!.querySelector('path')!;
  const span = path.getTotalLength();
  const { width, height } = wake.value!.viewBox.baseVal;
  return Array.from({ length: 18 }, (_, i) => {
    const t = i / 17;
    const point = path.getPointAtLength(t * span);
    return { transform: 'translate(' + point.x * 100 / width + '%,' + point.y * 100 / height + '%)', opacity: Math.min(1, t * 4, (1 - t) * 3) };
  });
}

function traceSurface() {
  endSweep();
  if (!visible || props.paused || host.hidden || reduced.matches) return;
  if (props.celestial && film.value!.closest('.is-handheld')) return;
  glint?.cancel();
  crest ??= sampleCrest();
  glint = glintNode.value!.animate(crest, { duration: 840, easing: 'cubic-bezier(.32,.05,.19,1)' });
}
watch(() => props.celestial, () => {
  crest = undefined;
  glint?.cancel();
});

function endSweep() {
  if (!sweep) return;
  sweep.cancel();
  edgeMotion?.cancel();
  sweep = undefined;
  edgeMotion = undefined;
  film.value!.classList.remove('is-crossing');
  if (!videoVisible) screen.value!.pause();
}

function crossScene(entering = false) {
  if (!visible || props.paused || host.hidden || reduced.matches) return;
  endSweep();
  const node = film.value!;
  node.classList.add('is-crossing');
  // The blade leans 348 / 1200 of the frame width in the SVG and in the wipe.
  const path = [
    { x: entering ? 0 : 129, offset: 0 },
    { x: 0, offset: 0.22 },
    { x: 0, offset: 0.65, easing: 'cubic-bezier(.65,0,.25,1)' },
    { x: -129, offset: 1 },
  ];
  const duration = entering ? 1560 : 1280;
  sweep = node.animate(
    path.map(({ x, ...timing }) => ({
      ...timing,
      clipPath: `polygon(${x}% 0%,${x + 129}% 0%,${x + 100}% 100%,${x - 29}% 100%)`,
    })),
    duration,
  );
  edgeMotion = edge.value!.animate(
    path.map(({ x, ...timing }) => ({
      ...timing,
      transform: `translateX(${x}%)`,
    })),
    duration,
  );
  sweep.onfinish = endSweep;
}

function updatePlayback() {
  const player = screen.value!;
  if (!visible || props.paused || host.hidden || reduced.matches) {
    endSweep();
    glint?.cancel();
    player.pause();
    return;
  }
  if (firstView && props.fullscreen) crossScene(true);
  firstView = false;
  if (!videoVisible && !sweep) {
    player.pause();
    return;
  }
  if (!player.src) player.src = movie;
  if (player.paused) {
    player.muted = true;
    void player.play().catch(error => {
      // WebViews may block even muted playback. Keep the matching still in place.
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') throw error;
    });
  }
}

onMounted(() => {
  const node = film.value!;
  host = node.ownerDocument;
  const win = host.defaultView!;
  reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  // 转场覆盖整幕，平时仅在海浪视频露出时解码。
  observer = new win.IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === screen.value) videoVisible = entry.isIntersecting;
      else visible = entry.isIntersecting;
    }
    updatePlayback();
  });
  observer.observe(node.closest('.amami-stage')!);
  observer.observe(screen.value!);
  reduced.addEventListener('change', updatePlayback);
  host.addEventListener('visibilitychange', updatePlayback);
  host.addEventListener('pointerdown', endSweep, true);
});

watch(() => props.paused, updatePlayback);
watch(() => props.waterPath, () => { crest = undefined; });
watch(() => props.segment, traceSurface, { flush: 'post' });
watch(
  () => [props.midnight, props.location],
  () => crossScene(),
);
onBeforeUnmount(() => {
  observer.disconnect();
  reduced.removeEventListener('change', updatePlayback);
  host.removeEventListener('visibilitychange', updatePlayback);
  host.removeEventListener('pointerdown', endSweep, true);
  glint?.cancel();
  endSweep();
  screen.value!.pause();
});
</script>
