<template>
  <span
    class="shittim-gauge"
    role="meter"
    :aria-label="labels[tone]"
    aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="ratio * max"
  >
    <svg viewBox="0 0 220 14" preserveAspectRatio="none">
      <path :d="track" fill="var(--sh-gauge-well)" />
    </svg>
    <span v-if="ratio > 0" class="shittim-gauge-charge" :style="{ '--end': end }">
      <svg viewBox="0 0 220 14" preserveAspectRatio="none">
        <defs>
          <linearGradient :id="uid">
            <stop :stop-color="colors[0]" />
            <stop offset=".64" :stop-color="colors[1]" />
            <stop offset="1" :stop-color="colors[2]" />
          </linearGradient>
        </defs>
        <path :d="track" :fill="'url(#' + uid + ')'" />
        <path :d="'M' + end + ' 1.5l-4 11h-3l4-11Z'" :fill="colors[2]" />
        <path :d="'M' + end + ' 1.5l-4 11'" stroke="white" vector-effect="non-scaling-stroke" />
      </svg>
      <svg class="shittim-gauge-glint" viewBox="0 0 220 14" preserveAspectRatio="none">
        <path d="M-19 1h9l-5 12h-9Z" fill="white" />
      </svg>
    </span>
    <svg viewBox="0 0 220 14" preserveAspectRatio="none">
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
  </span>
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
const ticks = computed(() => {
  const count = Math.max(1, Math.floor(props.segments));
  return Array.from({ length: count - 1 }, (_, i) => 5 + ((i + 1) * 214) / count);
});
</script>
