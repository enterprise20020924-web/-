<template>
  <div ref="surface" class="bpm-hull" aria-hidden="true">
    <svg :viewBox="`0 0 ${width} ${height}`" width="100%" height="100%" focusable="false">
      <defs>
        <linearGradient :id="uid + '-finish'" x2=".72" y2="1">
          <stop stop-color="var(--bpm-paper)" />
          <stop offset=".58" stop-color="var(--bpm-porcelain)" />
          <stop offset="1" stop-color="var(--bpm-undercoat)" />
        </linearGradient>
        <clipPath :id="uid + '-cut'"><path :d="outer" /></clipPath>
      </defs>
      <path :d="outer" transform="translate(2.5 3)" fill="var(--bpm-depth)" />
      <path :d="outer" :fill="`url(#${uid}-finish)`" />
      <g :clip-path="`url(#${uid}-cut)`">
        <path :d="`M${width - 103} 0h24l-82 142h-24Zm33 0h5l-82 142h-5Z`" fill="var(--bpm-glass)" opacity=".46" />
        <path :d="`M1 15 5 11V${height - 12}l-4 4Z`" :fill="energy" />
        <path :d="`M7 2H${width - 8}l-2 2H7Z`" fill="var(--bpm-strong)" />
        <path d="M12 2h34l-3 2H10Z" fill="var(--bpm-crimson)" />
        <path :d="`M${width - 36} ${height - 11}h11l-9 6h-11Zm-10 0h5l-9 6h-5Z`" :fill="energy" />
      </g>
      <g fill="none" stroke-linejoin="round">
        <path :d="outline(3)" stroke="var(--bpm-thread)" stroke-width=".7" vector-effect="non-scaling-stroke" />
        <path :d="outer" stroke="var(--bpm-strong)" stroke-width="1.35" vector-effect="non-scaling-stroke" />
        <g v-if="variant === 'panel' || variant === 'modal'" :stroke="energy" stroke-width=".8">
          <path
            v-for="(point, i) in sights"
            :key="i"
            :transform="`translate(${point[0]} ${point[1]})`"
            d="M-3.5 0h7M0-3.5v7"
            vector-effect="non-scaling-stroke"
          />
        </g>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useElementSize } from '@vueuse/core';
import { computed, ref, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    variant?: 'panel' | 'card' | 'drawer' | 'modal';
    accent?: 'cyan' | 'cobalt' | 'crimson' | 'gold';
  }>(),
  { variant: 'panel', accent: 'cyan' },
);
const uid = 'bpm-armor-' + useId();
const surface = ref<HTMLElement>();
const { width, height } = useElementSize(surface, { width: 360, height: 120 });
const energy = computed(() => `var(--bpm-${props.accent})`);
function outline(inset: number) {
  const l = 1 + inset,
    t = 1 + inset;
  const r = width.value - 4 - inset,
    b = height.value - 4 - inset;
  return `M${l + 14} ${t}H${r - 4}l4 4V${b - 14}l-14 14H${l + 4}l-4-4V${t + 14}Z`;
}
const outer = computed(() => outline(0));
const sights = computed(() => [
  [13, 13],
  [width.value - 13, 11],
  [12, height.value - 13],
  [width.value - 17, height.value - 17],
]);
</script>
