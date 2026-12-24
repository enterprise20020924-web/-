<template>
  <article class="chat-panel" :data-expression="line.mood">
    <svg v-if="paint" ref="print" class="panel-base" :viewBox="`0 0 1000 ${180 + extra}`" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern :id="screen" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
          <circle cx="2" cy="2" r="1.2" fill="var(--chat-blue)"/>
        </pattern>
      </defs>
      <path fill="var(--chat-edge)" :d="`M392 48 1009 17 977 ${136+extra} 920 ${167+extra} 341 ${151+extra} 369 117 302 117 381 84 311 45 402 60Z`"/>
      <path fill="var(--chat-card)" :d="`M407 55 1005 27 965 ${139+extra} 918 ${155+extra} 355 ${144+extra} 389 111 338 112 400 83 349 58 419 68Z`"/>
      <path :fill="`url(#${screen})`" opacity=".28" :d="`M851 40 1000 31 958 ${141+extra} 907 ${145+extra}Z`"/>
      <path fill="var(--panel-accent)" :transform="`translate(0 ${extra})`" d="M846 146 1012 102 928 155Z"/>
      <path fill="var(--panel-accent)" d="M11 165 73 142 56 153 115 142Z"/>
      <path fill="var(--chat-gold)" d="M313 146 388 96 372 122 440 93 340 177 369 146ZM926 4 938 15 966 0 939 25Z"/>
    </svg>
    <div class="panel-print" aria-hidden="true" @error.capture="handleError">
      <div v-if="paint" class="panel-photo">
        <div class="panel-subject" :class="{ 'is-head': !frame.src }">
          <DialoguePortrait v-if="frame.src" :src="frame.src" :line="line" :style="frame.style" alt="" decoding="async" />
          <DialogueHead v-else :line="line" />
        </div>
      </div>
    </div>
    <div class="panel-copy">
      <strong>{{ row.speaker }}</strong>
      <p class="bp-chat-bubble"><NarrativeRgbText :text="row.text" :rgb-spans="row.rgbSpans" :dark="dark" /></p>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';
import { DialoguePortrait, DialogueHead, type chatExpressionFrame } from '../stage/DialoguePortrait';
import type { NarrativeChatDialogueRow } from '../engine/narrative-chat';
import type { DialogueSegment } from '../types/narrative';
import NarrativeRgbText from './NarrativeRgbText.vue';

const props = defineProps<{
  frame: NonNullable<ReturnType<typeof chatExpressionFrame>>;
  line: DialogueSegment;
  row: NarrativeChatDialogueRow;
  paint: boolean;
  dark: boolean;
}>();
const emit = defineEmits<{ unavailable: [id: number] }>();
const screen = 'panel-print-' + useId();
const print = ref<SVGSVGElement | null>(null);
const { height } = observeSvgSize(print);
// 长台词只拉长对白的纸面，特写和气泡尖角仍按短句取景。
const extra = computed(() => Math.max(0, Math.round(height.value) - 200));

function handleError(event: Event) {
  if ((event.target as HTMLImageElement).dataset.retried) emit('unavailable', props.frame.id);
}
</script>

<style scoped>
.chat-panel {
  --panel-accent: var(--chat-pop);
  --panel-cut: polygon(2% 18%, 100% 0, 74% 92%, 0 100%);
  --panel-zoom: 43%;
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: 45% minmax(0, 1fr);
  align-items: center;
  width: 100%;
  min-height: clamp(144px, 15.6cqi, 244px);
  margin: 9px auto;
  color: var(--chat-ink);
}
.panel-base, .panel-print, .panel-photo {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.panel-base { z-index: 1; overflow: visible; }
.panel-print {
  height: auto;
  max-height: clamp(190px, 17.2cqi, 280px);
  width: auto;
  inset: 0 47% 0 -1%;
  background: var(--chat-edge);
  clip-path: var(--panel-cut);
}
.panel-print::before, .panel-photo {
  content: '';
  inset: 0;
  clip-path: var(--panel-cut);
  background: #fff;
  transform: scale(.982, .954);
}
.panel-print::before { position:absolute; }
.panel-photo {
  overflow: hidden;
  transform: translateX(-.36%) scale(.962, .923);
  background: linear-gradient(122deg, var(--chat-blue), var(--panel-accent) 80%);
}
.panel-subject {
  position: absolute;
  width: var(--panel-zoom);
  aspect-ratio: 1;
  top: 45%;
  left: 37%;
  transform: translate(-50%, -50%);
}
.panel-subject.is-head {
  display: flex;
  width: 111%;
  top: 44%;
}
.panel-subject.is-head :deep([data-mood-sheet]) { border-radius: 0 !important; }
.panel-copy {
  position: relative;
  z-index: 2;
  grid-column: 2;
  padding: 24px 13% 40px 0;
  min-width: 0;
  overflow-wrap: anywhere;
  transform: rotate(-1.7deg);
}
.panel-copy strong {
  display: inline-block;
  padding: .16em 1.9em .31em 1.45em;
  max-width: 90%;
  margin-left: 3%;
  transform: skew(-11deg) rotate(-3deg);
  font: 900 clamp(17px, 1.86cqi, 30px)/1.28 var(--bp-title-font, 'Microsoft YaHei', sans-serif);
  color: #fff;
  background: linear-gradient(176deg, var(--chat-edge) 79%, var(--panel-accent) 80%);
  clip-path: polygon(17% 8%, 100% 0, 87% 83%, 34% 100%, 44% 85%, 0 76%);
}
.panel-copy p {
  margin: .18em 0 0;
  max-width: 20em;
  font-size: calc(clamp(18px, 1.86cqi, 30px) * var(--bp-reading-scale, 1));
  letter-spacing: .035em;
  line-height: 1.55;
  font-weight: 800;
  white-space: pre-wrap;
  text-wrap: balance;
}
[data-expression='angry'] {
  --panel-accent: var(--pad-pin);
  --panel-zoom: 45%;
  --panel-cut: polygon(4% 5%, 100% 0, 86% 45%, 96% 40%, 79% 100%, 0 93%);
}
[data-expression='surprised'] {
  --panel-accent: var(--pad-hot);
  --panel-zoom: 38%;
  --panel-cut: polygon(0 2%, 96% 0, 90% 26%, 99% 18%, 88% 86%, 91% 100%, 4% 96%);
}
[data-expression='happy'] {
  --panel-accent: var(--chat-gold);
  --panel-zoom: 42%;
  --panel-cut: polygon(3% 7%, 99% 0, 83% 93%, 0 100%);
}
[data-expression='shy'] {
  --panel-accent: var(--pad-stars);
  --panel-zoom: 40%;
  --panel-cut: ellipse(63% 54% at 34% 50%);
}
[data-expression='sad'] {
  --panel-accent: var(--story-edge);
  --panel-cut: polygon(6% 0, 96% 14%, 88% 100%, 0 94%);
}
@container theatre (max-width: 720px) {
  .chat-panel { display: block; padding: 12px 0 8px; background: var(--chat-card); }
  .panel-base { display: none; }
  .panel-print { position: relative; inset: auto; width: 94%; height: 26cqi; }
  .panel-copy { padding: 10px 9% 22px; }
  .panel-subject { width: calc(var(--panel-zoom) * .85); left: 43%; }
}
</style>
