<template>
  <footer
    class="log-bar a39-feed"
    :class="{ 'is-speaking': speaking, 'is-poked': popped, 'is-rewind': !live }"
    :data-intercept="intercept || undefined"
    aria-label="极其猫实况台"
  >
    <svg class="studio-glass" viewBox="0 0 1250 68" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="signal-rail">
          <stop stop-color="#a97dff" />
          <stop offset=".17" stop-color="#ff9ed2" />
          <stop offset=".29" stop-color="var(--fm-light)" />
          <stop offset=".77" stop-color="var(--fm-dim)" />
          <stop offset="1" stop-color="var(--fm-light)" />
        </linearGradient>
        <pattern id="fm-graduation" width="48" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 0v6M8 0v2M16 0v3M24 0v2M32 0v3M40 0v2" stroke="#d1fbff" stroke-width="1" />
        </pattern>
      </defs>
      <path d="M0 0h1250v68H0Z" fill="var(--fm-base)" />
      <path d="M0 0h1250v2H0Z" fill="url(#signal-rail)" />
      <path d="M110 2h1120v5H110Z" fill="url(#fm-graduation)" opacity=".36" />
      <path d="M0 66h1250" stroke="url(#signal-rail)" stroke-width="1.2" opacity=".52" />
    </svg>
    <div class="fm-ident">
      <svg class="ribbon-glow" viewBox="0 0 135 64" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="fm-aurora" x2="1" y2=".27">
            <stop stop-color="#453369" />
            <stop offset=".44" stop-color="#343659" />
            <stop offset="1" stop-color="#182437" />
          </linearGradient>
          <linearGradient id="fm-dust" x2=".95" y2=".42">
            <stop stop-color="#9ff7ff" />
            <stop offset=".6" stop-color="#bcb0d2" />
            <stop offset="1" stop-color="#ffe0a1" />
          </linearGradient>
        </defs>
        <path d="M0 3H131Q129 46 109 58H6Z" fill="url(#fm-aurora)" />
        <path d="M128 4H88Q104 16 128 4M81 58Q120 53 126 28Q112 46 81 58" fill="#b9b1cf" opacity=".13" />
        <path d="M4 4H129C127 54 107 58 78 58H6" stroke="url(#fm-dust)" stroke-opacity=".74" />
        <path d="M52 60Q120 70 123 32M72 7H113" stroke="url(#fm-dust)" stroke-dasharray="1.4 3" />
        <path fill="#ffe8ae" d="M109 46l2 7 6 1-6 2-2 6-2-6-6-2 6-1ZM127 4l2 5 5 2-5 1-2 5-1-5-6-1 6-2Z" />
      </svg>
      <svg class="fm-plaque" preserveAspectRatio="none" viewBox="0 0 318 82" aria-hidden="true">
        <defs>
          <linearGradient id="station-sky" x1="0" x2=".95" y1=".15" y2=".63">
            <stop stop-color="#ba65ef" />
            <stop offset=".25" stop-color="#6537cf" />
            <stop offset=".62" stop-color="#30176d" />
            <stop offset="1" stop-color="#121845" />
          </linearGradient>
          <pattern id="fm-dots" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
            <circle cx="2" cy="2" r=".87" fill="#fbabff" />
          </pattern>
        </defs>
        <path d="M0 7 313 0l-24 70L0 81Z" fill="#251472" />
        <path d="M0 9 309 1l-25 67L0 79Z" fill="url(#station-sky)" />
        <path d="M0 9 207 3 50 31 84 76 0 80Z" fill="url(#fm-dots)" opacity=".48" />
        <path d="m127 7 177-6-13 29 2-23Z" fill="#fc90e1" />
        <path d="M0 74 279 66 297 46l-12 26L0 82Z" fill="#a878ff" />
        <path d="m129 69 153-8-5 5-127 7Z" fill="#ffdc86" />
        <path d="M316 4 299 58l-9 8Z" fill="var(--fm-light)" />
      </svg>
      <button class="desk-host" type="button" aria-label="让极其猫插一句" title="让极其猫插一句" @click="poke">
        <svg class="host-plate" viewBox="0 0 146 112" aria-hidden="true">
          <circle cx="70" cy="73" r="58" fill="#6237d7" stroke="#ffb6f9" stroke-width="3" />
          <circle cx="70" cy="73" r="53" fill="#bb82f8" stroke="#483397" stroke-width="6" />
          <path d="M5 56C-14 99 145 49 129 32 160 54 37 104 7 87Z" fill="#ffdd72" />
          <path d="M10 29Q18 16 30 27 15 23 10 29M8 36l13-3-7 9ZM115 14l12-9-4 15ZM129 24l13-3-9 9Z" fill="#aeffff" />
        </svg>
        <span class="desk-crop">
          <img v-if="src" class="desk-host-ava" :src="src" draggable="false" alt="" @error="fallback++" />
          <svg v-else viewBox="0 0 64 64" aria-hidden="true">
            <path
              d="M10 29 8 8l17 9h14L56 8l-3 21q13 26-21 27Q-1 55 10 29Z"
              fill="#d8caff"
              stroke="#251354"
              stroke-width="3"
            />
            <path d="m16 31 8 2-8 4m31-6-8 2 8 4M27 41q3 5 5 0 4 5 6 0" fill="none" stroke="#452381" stroke-width="3" />
          </svg>
        </span>
        <svg class="studio-mic" viewBox="0 0 58 68" aria-hidden="true">
          <g transform="rotate(-23 30 30)" stroke-linejoin="round" stroke-linecap="round">
            <path d="M28 39h6v33h-6Z" fill="#8bbfff" stroke="#171342" stroke-width="4" />
            <path d="M10 26Q8 50 30 50T50 26" fill="none" stroke="#241445" stroke-width="8" />
            <path d="M10 26Q8 50 30 50T50 26" fill="none" stroke="#fff2c8" stroke-width="3" />
            <rect x="15" y="2" width="30" height="40" rx="14" fill="#101138" stroke="#302160" stroke-width="3" />
            <rect x="17" y="4" width="26" height="36" rx="12" stroke="#fff1ce" fill="#232253" stroke-width="2" />
            <path d="M23 12h14M21 17h18M21 22h18M23 27h14" stroke="#b9f8ff" stroke-width="2.4" />
            <circle cx="30" cy="34" r="2.6" fill="#ff668c" />
            <path d="M24 6q-9 4-7 16" fill="none" stroke="#fff" stroke-width="3" />
          </g>
        </svg>
        <svg class="desk-spark" viewBox="0 0 142 80" fill="#ffe666" aria-hidden="true">
          <path d="m122 0 4 13 13 4-13 4-4 14-4-14-13-4 13-4ZM10 25l2 8 8 3-7 2-3 9-2-9-8-2 8-3Z" />
        </svg>
      </button>
      <button
        type="button"
        class="desk-id"
        aria-label="极其猫实况台，查看播报回放"
        title="播报回放"
        @click="$emit('replay')"
      >
        <span class="station-band"
          ><i class="desk-dot"></i><span>{{ live ? 'ON AIR' : '回放' }}</span>
          <svg viewBox="0 0 47 16" class="desk-wave" aria-hidden="true">
            <path
              v-for="(height, i) in [6, 9, 13, 7, 4, 10, 16, 8, 3, 6, 12, 4]"
              :key="i"
              :d="'M' + (2 + 3.8 * i) + ' ' + (8 - height / 2) + 'v' + height"
              stroke="currentColor"
              stroke-width="2.2"
              :style="{ '--n': i }"
            />
          </svg>
          <b>FM 39.0</b>
        </span>
        <strong>极其猫<span>实况台</span></strong>
      </button>
    </div>
    <button class="a39-log" type="button" aria-label="查看战报" title="查看赛况记录" @click="$emit('log')">
      <svg
        class="radio-art record-spread"
        viewBox="0 0 220 72"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="book-jacket" x2=".22" y2="1">
            <stop stop-color="#087bff" />
            <stop offset=".32" stop-color="#0054f4" />
            <stop offset=".86" stop-color="#0439c8" />
            <stop offset="1" stop-color="#05218f" />
          </linearGradient>
          <linearGradient id="book-leaf" x1=".12" y1=".9" x2=".94" y2=".04">
            <stop stop-color="#62e9ff" />
            <stop offset=".51" stop-color="white" />
            <stop offset=".9" stop-color="#cfffff" />
          </linearGradient>
        </defs>
        <path
          d="M10 59Q31 63 52 70L198 62Q201 39 216 15L160 10 55 15 29 9Z"
          fill="#001561"
          stroke="#031035"
          stroke-width="3"
        />
        <path d="M48 60Q125 48 209 51L201 62Q107 59 44 68Z" fill="#038bff" />
        <path d="M45 55Q95 40 204 48L199 57Q103 54 45 65Z" fill="#c8fbff" />
        <path d="M48 61Q147 50 203 54" stroke="#3072ef" stroke-width="1.7" />
        <path d="M34 12Q102 1 212 9L193 49Q113 46 40 61Z" fill="url(#book-jacket)" stroke="#068aff" stroke-width="2" />
        <path d="M48 9Q133 4 203 7 145 5 79 13L46 19Z" fill="#69eaff" />
        <path d="M62 53Q103 43 163 46L113 48 74 56Z" fill="#098eff" />
        <path d="M4 51Q22 49 33 63L44 25 15 13Z" fill="#029bf4" />
        <path d="M6 47 17 13Q31 12 39 22L31 57Q25 48 6 47Z" fill="url(#book-leaf)" stroke="#062890" stroke-width="2" />
        <path d="M13 42 23 9Q35 9 40 20L32 52Q27 40 13 42Z" fill="#effeff" />
        <path
          class="turn-page"
          d="M32 53Q44 41 60 42L67 6Q49 4 40 20Z"
          fill="url(#book-leaf)"
          stroke="#02258b"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <path
          d="M34 47 40 21M18 37Q27 36 30 41m-10-11q7-1 12 4M46 22l12-5M44 29l13-5M42 36l9-3"
          stroke="#0e57cb"
          stroke-width="2.2"
          stroke-linecap="round"
        />
        <path d="M31 56Q45 43 66 45M30 60Q12 49 3 53" stroke="#45ffff" stroke-width="2.6" />
        <path d="M16 2 18 12 28 15 18 17 14 27 12 17 2 15 12 12Z" fill="#ffef77" />
        <g :key="count" class="book-tab">
          <path d="M174 7h33l-13 58-15-13-20 10Z" fill="#052166" />
          <path d="M170 6h34l-12 55-14-12-19 10Z" fill="#ffe269" stroke="#ffdb58" stroke-width="1.1" />
          <path d="M170 6h34l-2 8h-34Z" fill="#fbad2d" />
          <path d="M169 6H204L202 10H168Z" fill="#fff9b8" />
          <path d="M163 55 178 45 189 54" stroke="#fffbb5" stroke-width="1.9" />
          <text
            x="181"
            y="39"
            text-anchor="middle"
            font-weight="1000"
            fill="#001659"
            font-style="italic"
            font-family="Bahnschrift,Arial,sans-serif"
            :font-size="count > 99 ? 16 : 22"
          >
            {{ String(count).padStart(2, '0') }}
          </text>
        </g>
        <text
          x="112"
          y="41"
          text-anchor="middle"
          textLength="89"
          lengthAdjust="spacingAndGlyphs"
          fill="#fff"
          stroke="#02246e"
          stroke-width="3"
          paint-order="stroke fill"
          font-size="23"
          font-weight="1000"
          transform="translate(6 1) skewX(-10) rotate(-2 109 34)"
        >
          赛况记录
        </text>
      </svg>
      <svg class="log-book" viewBox="0 0 48 46" fill="none" aria-hidden="true">
        <path fill="#001052" d="M1 7 22 10 44 1l2 36-21 8-24-5Z" />
        <path d="m3 6 17 3 1 27L4 31Zm20 3L41 3l2 28-19 5Z" fill="#f4ffff" />
        <path d="M7 14 17 16M7 19 17 21M7 24l7 1m14-3 10-3m-10 8 7-2" stroke="#0036c5" stroke-width="2.2" />
        <path d="m29 5 5-2 1 13-4-2-3 5Z" fill="#ffcf37" />
        <path d="M23 40 4 35M25 40l19-5" stroke="#61faff" stroke-width="2" />
      </svg>
      <span>赛况记录</span>
      <b :key="count">{{ String(count).padStart(2, '0') }}</b>
    </button>
    <div
      class="desk-channel"
      @wheel="tune"
      @pointerdown="beginSeek"
      @pointerup="endSeek"
      @pointercancel="seek = null"
      @keydown.left.stop.prevent="move(-1)"
      @keydown.right.stop.prevent="move(1)"
    >
      <button
        class="fm-prev"
        type="button"
        title="上一条播报"
        aria-label="上一条播报"
        :disabled="index <= 0 || !!intercept"
        @click="move(-1)"
      >
        <ArenaIcon name="next" />
      </button>
      <button
        type="button"
        class="desk-line"
        :aria-label="'查看播报回放，' + message"
        title="查看播报回放 · 滚轮或左右滑动切换播报"
        @click="replay"
      >
        <span class="desk-tag" :data-tone="last?.tone">
          <b><i>R</i>{{ String(last?.turn ?? 1).padStart(2, '0') }}</b>
          <small>{{ last?.tag || '连线' }}</small>
        </span>
        <span :key="index" class="a39-comment" :class="{ 'is-intercepted': !!intercept }">
          <span v-for="(part, i) in parts" :key="i" :class="part.style">{{ part.text }}</span>
          <SteelSeal v-if="intercept === 'gold'" />
        </span>
      </button>
      <button v-if="!live" type="button" class="fm-next" aria-label="下一条播报" @click="move(1)">
        <ArenaIcon name="next" />
      </button>
      <button v-if="!live" type="button" class="fm-live" @click="head = -1">回现场</button>
      <svg
        v-if="live"
        class="desk-spectrum"
        viewBox="-22 -12 132 58"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <path
          v-for="(n, i) in spectrum"
          :key="i"
          :d="'M' + (i * 4.3 + 1.8) + ' ' + (17.5 - n) + 'v' + n * 2"
          :stroke="i > 8 && i < 14 ? '#fff6a6' : 'currentColor'"
          stroke-width="3"
          stroke-linecap="round"
          :style="{ '--n': i }"
        />
      </svg>
      <span class="seek-track" aria-hidden="true"
        ><i :style="{ left: (100 * (index + 1)) / Math.max(1, lines.length) + '%' }"></i
      ></span>
    </div>
    <span v-if="popped && !still" :key="sequence" class="desk-aside" aria-hidden="true">
      <svg viewBox="0 0 60 32" aria-hidden="true"><path d="M0 32 15 0h45Z" fill="currentColor" /></svg>
      <b>{{ aside }}</b>
    </span>
  </footer>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { arenaClock } from '../arena39/clock';
import ArenaIcon from '../arena39/ArenaIcon.vue';
import SteelSeal from '../arena39/SteelSeal.vue';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import type { Interruption } from '../arena39/director';
import { JIKIMAO_CHIBI_URLS } from './stage';
import { splitCall, type Broadcast } from './broadcast';
const props = defineProps<{
  lines: Broadcast[];
  player: string;
  enemy: string;
  count: number;
  intercept: Interruption;
  interruption: string;
  still: boolean;
}>();
const emit = defineEmits<{ log: []; replay: []; poke: [] }>();
const spectrum = [1, 2, 3, 1, 4, 9, 5, 3, 6, 13, 9, 16, 8, 3, 6, 9, 3, 1, 5, 2, 1];
const sequence = computed(() => props.lines.length);
const head = ref(-1);
const live = computed(() => head.value < 0);
const index = computed(() => (live.value ? sequence.value - 1 : head.value));
const last = computed(() => props.lines[index.value]);
const message = computed(() => (props.intercept && props.interruption) || last.value?.message || '39 号场馆连线中…');
const parts = computed(() => splitCall(message.value, props.player, props.enemy));
const fallback = ref(0);
const src = computed(() => {
  const path = JIKIMAO_CHIBI_URLS[fallback.value];
  return path && (getEmbeddedCombatContext()?.peekCachedImage?.(path) ?? path);
});
const speaking = ref(false),
  popped = ref(false);
const pokes = ref(0);
const aside = computed(() => ['诶，叫我？', '耳朵要被戳歪啦！', '轮到我说了喵！'][(pokes.value - 1) % 3]);
let timer = 0,
  wheelAt = -Infinity,
  skipUntil = 0;
let seek: { x: number; y: number } | null = null;
function poke() {
  if (props.intercept || arenaClock.paused.value) return;
  head.value = -1;
  pokes.value++;
  emit('poke');
}
function move(step: number) {
  if (props.intercept || arenaClock.paused.value || !sequence.value) return;
  const next = Math.max(0, index.value + step);
  head.value = next >= sequence.value - 1 ? -1 : next;
  popped.value = false;
}
function tune(e: WheelEvent) {
  if (e.ctrlKey || Math.abs(e.deltaY) < 7 || sequence.value < 2) return;
  if ((e.deltaY > 0 && live.value) || (e.deltaY < 0 && index.value === 0)) return;
  e.preventDefault();
  if (performance.now() - wheelAt < 180) return;
  wheelAt = performance.now();
  move(Math.sign(e.deltaY));
}
function beginSeek(e: PointerEvent) {
  seek = e.pointerType === 'touch' && e.isPrimary ? { x: e.clientX, y: e.clientY } : null;
}
function endSeek(e: PointerEvent) {
  if (!seek) return;
  const dx = e.clientX - seek.x,
    dy = e.clientY - seek.y;
  seek = null;
  if (Math.abs(dx) < 32 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  skipUntil = performance.now() + 350;
  move(-Math.sign(dx));
}
function replay() {
  if (performance.now() >= skipUntil) emit('replay');
}
function tuneTo(position: number) {
  if (position < 0 || position >= props.lines.length) return;
  head.value = position === sequence.value - 1 ? -1 : position;
  popped.value = false;
}
defineExpose({ index, tuneTo, src });
watch(
  sequence,
  () => {
    head.value = -1;
    arenaClock.cancel(timer);
    speaking.value = true;
    popped.value = last.value?.tag === '插话';
    timer = arenaClock.later(
      () => {
        speaking.value = popped.value = false;
      },
      popped.value ? 1900 : 1370,
    );
  },
  { immediate: true },
);
onBeforeUnmount(() => arenaClock.cancel(timer));
</script>
