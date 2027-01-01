<template>
  <section
    class="tide-dialogue"
    :class="{ 'is-narrator': speaker === '旁白', 'is-user-line': segment?.kind === 'user', 'has-route': !!passages, 'is-starlit': !passages }"
    role="region"
    aria-live="polite"
    aria-label="当前剧情段落"
  >
    <div class="tide-underlay" aria-hidden="true" />
    <TideFilm
      :water-path="waterPath"
      :celestial="!passages"
      :paused="paused"
      :midnight="midnight"
      :fullscreen="fullscreen"
      :location="location"
      :time="time"
      :segment="segment?.id"
    />
    <slot name="portrait" />
    <div v-if="speaker" :key="speaker" class="tide-name">
      <DialogueHead :line="segment" />
      <svg v-if="!passages" class="tide-compass" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <circle cx="16" cy="16" r="11" stroke="currentColor" stroke-dasharray="13 1 2 3" />
        <path d="M16 0 19 13 32 16 19 19 16 32 13 19 0 16 13 13Z" fill="currentColor" />
        <path d="M16 6 17 15 24 16 17 17 16 26 15 17 8 16 15 15Z" fill="#fff" />
      </svg>
      <TideNameplate v-else :speaker="speaker" :affiliation="affiliation" />
      <strong>{{ speaker }}</strong>
      <span v-if="affiliation" class="tide-club">{{ affiliation }}</span>
    </div>
    <p v-if="segment" :key="segment.id" class="tide-line" tabindex="0">
      <NarrativeRgbText :text="segment.text" :rgb-spans="segment.rgbSpans" :dark="!lightSurface" />
    </p>
    <p v-else class="tide-line">等待正文段落</p>
    <div class="tide-bottom">
      <div v-if="!$slots.counter" class="tide-progress" aria-hidden="true">
        <svg viewBox="0 0 100 2" preserveAspectRatio="none">
          <path d="M0 1H100" stroke="#88d4ff" stroke-opacity=".34" />
        </svg>
        <svg class="tide-fill" viewBox="0 0 100 2" preserveAspectRatio="none" :style="{ transform: 'scaleX(' + progress + ')' }">
          <path d="M0 1H100" stroke="var(--tide-marker)" stroke-width="2" />
        </svg>
        <span class="tide-cursor" :style="{ transform: 'translateX(' + progress * 100 + '%)' }">
          <svg viewBox="0 0 30 20" class="tide-needle">
            <path d="m29 1-12 18-4-6L0 10Z" fill="var(--tide-marker)" />
            <path d="m29 1-16 12-3 5 1-7Z" fill="#fff" />
          </svg>
        </span>
      </div>
      <div v-if="peek && passages" class="tide-peek" :style="{ '--peek-left': peek.x + 'px' }" aria-hidden="true">
        <svg viewBox="0 0 320 72" preserveAspectRatio="none">
          <path d="M0 9 13 0H320V60L306 72H0Z" fill="#061641" stroke="var(--tide-marker)" stroke-width="2" />
          <path d="M0 9 13 0H59L54 4H15L0 16ZM320 60 306 72H277L282 68H305L320 54Z" fill="var(--tide-marker)" />
        </svg>
        <strong>{{ twoDigits(peek.index + 1) }}&emsp;{{ peek.label }}</strong>
        <span>{{ passages[peek.index]?.text }}</span>
      </div>
      <div v-if="!$slots.counter" ref="row" class="tide-steps" aria-label="段落切换" @scroll="peek = null">
        <button
          v-for="item in steps"
          :key="item.index"
          v-memo="[item.label, item.index < index, item.index === index, Math.abs(item.index - index) === 1, !!passages]"
          type="button"
          :class="{ 'is-past': item.index < index, 'is-near': Math.abs(item.index - index) === 1 }"
          :aria-label="'跳到第 ' + (item.index + 1) + ' 段（' + item.label + '）'"
          :aria-current="item.index === index ? 'step' : undefined"
          :title="passages ? undefined : item.label"
          @mouseenter="showPeek($event, item)"
          @mouseleave="peek = null"
          @focus="showPeek($event, item)"
          @blur="peek = null"
          @keydown.esc="peek = null"
          @click="jump(item.index)"
        >
          <svg v-if="!passages" class="tide-star" viewBox="0 0 36 28" fill="none" aria-hidden="true">
            <path d="M0 14H12M24 14H36" stroke="currentColor" stroke-opacity=".46" />
            <path v-if="item.index === index" d="M18 2 21 11 30 14 21 17 18 26 15 17 6 14 15 11Z" fill="currentColor"/>
            <path v-else d="M18 9 23 14 18 19 13 14Z" :fill="item.index < index ? 'currentColor' : 'none'" stroke="currentColor" />
          </svg>
          <svg v-else-if="item.index === index" class="tide-tab" viewBox="0 0 110 36" preserveAspectRatio="none" aria-hidden="true">
            <path d="M10 3 110 1 101 33 0 35Z" fill="var(--tide-marker)" />
          </svg>
          <svg v-if="passages" class="tide-track" viewBox="0 0 100 2" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 1H100" stroke="currentColor" stroke-width="1.5" />
          </svg>
          <svg v-if="passages" class="tide-stop" viewBox="0 0 32 24" aria-hidden="true">
            <g v-if="item.index === index">
              <path d="M1 11 31 2 17 23 13 15Z" fill="var(--tide-marker)" />
              <path d="M1 11 31 2 13 15ZM13 15 16 18 12 21Z" fill="white" />
            </g>
            <g v-else>
              <circle cx="16" cy="12" r="5" fill="#071b51" stroke="currentColor" stroke-width="2" />
              <circle v-if="item.index < index" cx="16" cy="12" r="2" fill="currentColor" />
            </g>
          </svg>
          <span v-if="passages">{{ item.label }}</span>
        </button>
      </div>
      <nav class="tide-pages" aria-label="剧情翻页">
        <slot name="transport" />
        <button
          id="bp-dialogue-prev-button"
          type="button"
          aria-label="上一段"
          :disabled="!index"
          @click="emit('previous')"
        >
          <span v-if="!passages && $slots.counter">上一段</span>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="m16 4-9 8 9 8" stroke="currentColor" stroke-width="3" />
          </svg>
        </button>
        <slot name="counter">
          <span class="tide-counter"><b :key="index">{{ twoDigits(index + 1) }}</b> / {{ twoDigits(count) }}</span>
        </slot>
        <button
          :id="atEnd ? 'bp-dialogue-reverse-button' : 'bp-dialogue-next-button'"
          type="button"
          class="tide-advance"
          :disabled="!segment"
          @click="emit('advance')"
        >
          <svg viewBox="0 0 128 42" preserveAspectRatio="none" aria-hidden="true">
            <path d="M8 7 128 4 113 38 13 42 22 34 0 35Z" fill="var(--tide-marker)" />
            <path d="M15 0 126 1 110 37 4 38Z" fill="#020728" />
            <path d="M19 2 126 2 105 34 6 36Z" fill="currentColor" />
            <path d="M2 10 13 8 1 24ZM115 35 126 16 126 25Z" fill="white" />
          </svg>
          <span>{{ atEnd ? '重开' : '下一段' }}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              v-if="atEnd"
              d="M4 9V2m0 7h7M4 9a8 8 0 1 1 0 6"
              fill="none"
              stroke="currentColor"
              stroke-width="2.6"
            />
            <path v-else d="m4 4 12 8-15 8 5-8Zm10 0 9 8-12 8 7-8Z" fill="currentColor" />
          </svg>
        </button>
      </nav>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { defineSyncedAsyncComponent } from '../engine/style-sync';
import { DialogueHead, loadDialoguePortraits } from './DialoguePortrait';
import NarrativeRgbText from '../modules/NarrativeRgbText.vue';
import type { DialogueSegment } from '../types/narrative';
import './passage.css';
import './celestial.css';

const TideFilm = defineSyncedAsyncComponent(() => import(/* webpackChunkName: "tide-film" */ './TideFilm.vue'));
const TideNameplate = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-tidal-rim" */ './TideNameplate.vue'),
);
const props = defineProps<{
  waterPath?: string;
  lightSurface?: boolean;
  speaker: string | null;
  affiliation: string | null;
  segment: DialogueSegment | null;
  steps?: { label: string; index: number }[];
  passages?: DialogueSegment[];
  count: number;
  index: number;
  atEnd: boolean;
  paused: boolean;
  midnight: boolean;
  fullscreen?: boolean;
  time: string;
  location: string;
}>();
const emit = defineEmits<{ jump: [index: number]; advance: []; previous: [] }>();
const row = ref<HTMLElement>();
onMounted(loadDialoguePortraits);
const peek = ref<{ index: number; label: string; x: number } | null>(null);
function jump(index: number) {
  peek.value = null;
  emit('jump', index);
}
function showPeek(event: Event, item: { index: number; label: string }) {
  if (!props.passages || props.paused) return;
  const button = event.currentTarget as HTMLButtonElement;
  const x = button.offsetLeft + button.offsetWidth / 2 - row.value!.scrollLeft;
  peek.value = { ...item, x };
}
const progress = computed(() => (props.index + 1) / Math.max(1, props.count));
const twoDigits = (n: number) => String(n).padStart(2, '0');
function center(smooth: boolean) {
  const el = row.value;
  if (!el) return;
  const current = el.querySelector<HTMLElement>('[aria-current]');
  if (!current || el.scrollWidth <= el.clientWidth) return;
  const reduce = el.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollTo({
    left: current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2,
    behavior: smooth && !reduce ? 'smooth' : 'auto',
  });
}
let cancelCenter: (() => void) | undefined;
function scheduleCenter(smooth: boolean) {
  if (cancelCenter || !row.value) return;
  const view = row.value.ownerDocument.defaultView!;
  const frame = view.requestAnimationFrame(() => {
    cancelCenter = undefined;
    center(smooth);
  });
  cancelCenter = () => view.cancelAnimationFrame(frame);
}
onMounted(() => { if (props.index) scheduleCenter(false); });
watch(() => props.index, () => {
  peek.value = null;
  scheduleCenter(true);
}, { flush: 'post' });
onBeforeUnmount(() => cancelCenter?.());
</script>
