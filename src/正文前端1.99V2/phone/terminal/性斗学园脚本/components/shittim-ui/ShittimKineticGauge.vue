<template>
  <svg
    class="shittim-gauge"
    viewBox="0 0 220 14"
    preserveAspectRatio="none"
    role="meter"
    :aria-label="labels[tone]"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="ratio * max"
  >
    <defs>
      <linearGradient :id="uid + '-fill'">
        <stop :stop-color="colors[0]" />
        <stop offset=".64" :stop-color="colors[1]" />
        <stop offset="1" :stop-color="colors[2]" />
      </linearGradient>
      <clipPath :id="uid + '-charge'"><path :d="fillPath" /></clipPath>
    </defs>
    <path :d="track" fill="var(--sh-gauge-well)" />
    <g v-if="ratio > 0" :clip-path="'url(#' + uid + '-charge)'">
      <path :d="track" :fill="'url(#' + uid + '-fill)'" />
      <path :d="'M' + end + ' 1.5l-4 11h-3l4-11Z'" :fill="colors[2]" />
      <path
        :d="'M' + end + ' 1.5l-4 11'"
        fill="none"
        stroke="white"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />
      <path class="shittim-gauge-glint" d="M-19 1h9l-5 12h-9Z" fill="white" />
    </g>
    <path
      v-for="tick in ticks"
      :key="tick"
      :d="'M' + tick + ' 2l-3.6 10'"
      stroke="var(--sh-gauge-tick)"
      stroke-width=".75"
      vector-effect="non-scaling-stroke"
    />
    <path :d="track" fill="none" stroke="var(--sh-gauge-rim)" stroke-width=".85" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

const tones = {
  stamina: ['#0b82ff', '#1fd6ff', '#94faff'],
  pleasure: ['#ea4478', '#ff7ca8', '#ffc4da'],
  exp: ['#e69614', '#ffd848', '#fff4a6'],
  bond: ['#f25688', '#ff88b0', '#ffd2e4'],
  mechanism: ['#5b62ff', '#38c8ff', '#b4f4ff'],
};
const labels = { stamina: '耐力', pleasure: '快感', exp: '本级经验', bond: '好感度', mechanism: '进度' };
const props = withDefaults(
  defineProps<{ value: number; max: number; tone?: keyof typeof tones; segments?: number }>(),
  { tone: 'stamina', segments: 5 },
);
const uid = 'shittim-gauge-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const track = 'M5 1.5H219L215 12.5H1Z';
const colors = computed(() => tones[props.tone]);
const ratio = computed(() => (props.max > 0 ? Math.min(1, Math.max(0, props.value / props.max)) : 0));
const end = computed(() => 5 + 214 * ratio.value);
const fillPath = computed(() => 'M5 1.5H' + end.value + 'l-4 11H1Z');
const ticks = computed(() => {
  const count = Math.max(1, Math.floor(props.segments));
  return Array.from({ length: count - 1 }, (_, i) => 5 + ((i + 1) * 214) / count);
});
</script>
