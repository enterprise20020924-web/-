<template>
  <svg ref="surface" class="bp-tb-track" viewBox="0 0 196 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="`${uid}-fill`" x1="0" y1="0" x2="1" y2="0">
        <template v-if="tone === 'gold'">
          <stop offset="0%" stop-color="#de9223" />
          <stop offset="100%" stop-color="#ffdb62" />
        </template>
        <template v-else-if="tone === 'pink'">
          <stop offset="0%" stop-color="#dd689e" />
          <stop offset="100%" stop-color="#ffd9ef" />
        </template>
        <template v-else>
          <stop offset="0%" stop-color="#1689dc" />
          <stop offset="62%" stop-color="#20dde9" />
          <stop offset="100%" stop-color="#89ffef" />
        </template>
      </linearGradient>
      <clipPath v-if="metrics.clipPath" :id="`${uid}-charge`">
        <path :d="metrics.clipPath" />
      </clipPath>
      <marker :id="`${uid}-tick`" markerUnits="userSpaceOnUse" markerWidth="1" markerHeight="1" overflow="visible">
        <use :href="`#${ticks.id}`" />
      </marker>
    </defs>

    <!-- 深海暗底槽 -->
    <path d="M5 1.5H195L191 12.5H1Z" fill="#0b1b44" vector-effect="non-scaling-stroke" />

    <!-- 流光填充 + 亮黄封口高光 + 末缘白闪 + 循环微流光 -->
    <template v-if="metrics.fillPath">
      <path :d="metrics.fillPath" :fill="`url(#${uid}-fill)`" />
      <path :d="metrics.capPath" fill="#f5ff92" />
      <path :d="metrics.glintPath" fill="#ffffff" />
      <g :clip-path="`url(#${uid}-charge)`">
        <path d="M7 2h8l-4 10H3Z" class="bp-tb-flow-glint" fill="#ffffff" />
      </g>
    </template>

    <!-- 斜切刻度线 -->
    <path
      :d="ticks.path"
      :marker-start="`url(#${uid}-tick)`"
      fill="none" stroke="#87b8e8" stroke-opacity="0.6" stroke-width="0.85" vector-effect="non-scaling-stroke"
    />

    <!-- 完整闭合四边外框 -->
    <path d="M5 1.5H195L191 12.5H1Z" fill="none" stroke="#517899" stroke-width="0.85" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<script lang="ts">
import { buildGaugeTrackMetrics } from './tactical-svg';

function gaugeTickPlate(core: boolean) {
  const ticks = buildGaugeTrackMetrics(0, 1, core).ticks;
  // The marker at the origin keeps every non-scaling stroke in the gauge's original pixel coordinates.
  const lines = ticks.slice(0, -1).map(d => `<path d="${d}" vector-effect="non-scaling-stroke"/>`).join('');
  return {
    id: core ? 'bp-tb-core-ticks' : 'bp-tb-stat-ticks',
    markup: `<g fill="none" stroke="#87b8e8" stroke-opacity="0.6" stroke-width="0.85">${lines}</g>`,
    path: `M0 0 ${ticks.at(-1)}`,
  };
}
const regularTicks = gaugeTickPlate(false);
const coreTicks = gaugeTickPlate(true);
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useSharedSvgDefinition } from '../vector/svg-size-observer';

const props = withDefaults(
  defineProps<{
    value: number;
    max: number;
    tone?: 'electric' | 'gold' | 'pink';
    core?: boolean;
  }>(),
  {
    tone: 'electric',
    core: false,
  },
);

const uid = `bp-gauge-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const surface = ref<SVGSVGElement | null>(null);
const ticks = computed(() => props.core ? coreTicks : regularTicks);
useSharedSvgDefinition(surface, () => ticks.value);
const metrics = computed(() => buildGaugeTrackMetrics(props.value, props.max, props.core));
</script>
