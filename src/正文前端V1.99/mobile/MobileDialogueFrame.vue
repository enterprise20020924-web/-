<template>
  <div ref="surface" class="bpm-hull" aria-hidden="true">
    <svg :viewBox="`0 0 ${width} ${height}`" width="100%" height="100%" focusable="false">
      <defs>
        <linearGradient :id="uid + '-well'" x2="0" y2="1">
          <stop stop-color="var(--bpm-paper)" />
          <stop offset=".65" stop-color="var(--bpm-porcelain)" />
          <stop offset="1" stop-color="var(--bpm-undercoat)" />
        </linearGradient>
        <linearGradient :id="uid + '-edge'">
          <stop :stop-color="edge[0]" />
          <stop offset=".68" :stop-color="edge[1]" />
          <stop offset="1" stop-color="#f5ffff" />
        </linearGradient>
        <clipPath :id="uid + '-cut'"><path :d="outline" /></clipPath>
      </defs>
      <path :d="outline" fill="var(--bpm-depth)" transform="translate(2 3)" />
      <path :d="outline" :fill="`url(#${uid}-well)`" />
      <g :clip-path="`url(#${uid}-cut)`">
        <path :d="`M${width - 83} 0h30l-42 72h-30Zm38 0h6l-42 72h-6Z`" fill="var(--bpm-glass)" opacity=".5" />
        <path :d="`M5 1H${width - 4}l-5 4H4Z`" :fill="`url(#${uid}-edge)`" />
        <path :d="`M14 ${height - 9}H${width - 19}l-3 3H11Z`" fill="var(--bpm-thread)" />
        <path v-if="level > 0" :d="`M14 ${height - 9}h${level}l-3 3H11Z`" :fill="`url(#${uid}-edge)`" />
        <path
          v-if="level > 0"
          :d="`M${13 + level} ${height - 10}l-2 4`"
          stroke="var(--bpm-paper)"
          stroke-width="2"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <path
        :d="outline"
        fill="none"
        stroke="var(--bpm-strong)"
        stroke-width="1.35"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  </div>
</template>
<script setup lang="ts">
import { useElementSize } from '@vueuse/core';
import { computed, ref, useId } from 'vue';
const props = withDefaults(
  defineProps<{
    speakerKind?: 'npc' | 'user' | 'narration';
    progress?: number;
  }>(),
  { speakerKind: 'narration', progress: 0 },
);
const surface = ref<HTMLElement>();
const { width, height } = useElementSize(surface, { width: 350, height: 130 });
const uid = 'bpm-dialogue-' + useId();
const outline = computed(() => `M14 1H${width.value - 8}l4 4V${height.value - 18}l-14 14H7l-6-6V14Z`);
const edge = computed(
  () =>
    ({
      npc: ['#1638e8', '#24e2f8'],
      user: ['#00afd6', '#73fff7'],
      narration: ['#82aace', '#c1e5f8'],
    })[props.speakerKind],
);
const level = computed(() => (Math.max(0, width.value - 33) * Math.min(100, Math.max(0, props.progress))) / 100);
</script>
