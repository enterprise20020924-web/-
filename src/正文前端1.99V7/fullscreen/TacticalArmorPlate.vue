<template>
  <svg
    class="bp-tb-paper"
    :viewBox="`0 0 ${safeWidth} ${safeHeight}`"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <clipPath :id="`${uid}-clip`">
        <path :d="outerPath" />
      </clipPath>
      <linearGradient :id="`${uid}-grad`" x2="0.88" y2="1">
        <stop offset="0%" stop-color="var(--bp-tb-face)" />
        <stop offset="100%" stop-color="var(--bp-tb-face2)" />
      </linearGradient>
    </defs>

    <!-- 偏移几何硬投影 -->
    <path
      :d="outerPath"
      class="bp-tb-depth"
      :transform="`translate(${shadowShift} ${shadowShift})`"
      vector-effect="non-scaling-stroke"
    />

    <!-- 主矢量面板底面 -->
    <path :d="outerPath" :fill="`url(#${uid}-grad)`" vector-effect="non-scaling-stroke" />

    <!-- 内裁切高光、折射折面、左侧锋刃、顶锋与可选内部画窗插槽 -->
    <g :clip-path="`url(#${uid}-clip)`">
      <path :d="sheenPath" class="bp-tb-reflection" vector-effect="non-scaling-stroke" />
      <path :d="trims.facet" class="bp-tb-facet" vector-effect="non-scaling-stroke" />
      <path :d="trims.leftBar" :fill="accent" vector-effect="non-scaling-stroke" />
      <path :d="trims.leftEcho" fill="#dbffff" opacity="0.5" vector-effect="non-scaling-stroke" />
      <template v-if="trims.cap">
        <path :d="trims.topLip" class="bp-tb-lip" vector-effect="non-scaling-stroke" />
        <path :d="trims.topScarlet" class="bp-tb-scarlet" vector-effect="non-scaling-stroke" />
      </template>
      <path :d="trims.bottomRail" class="bp-tb-hair" stroke-width="1.3" vector-effect="non-scaling-stroke" />
      <path :d="trims.cornerTri" :fill="accent" vector-effect="non-scaling-stroke" />
      <slot />
    </g>

    <!-- 双层闭合描边：内衬细丝线 + 完整外框边 -->
    <path :d="innerPath" class="bp-tb-inlay" stroke-width="0.65" vector-effect="non-scaling-stroke" />
    <path :d="outerPath" class="bp-tb-rim" stroke-width="1.3" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import {
  buildArmorOutline,
  buildArmorSheenPath,
  buildArmorTrimPaths,
  type TacticalArmorKind,
} from './tactical-svg';

const props = withDefaults(
  defineProps<{
    width: number;
    height: number;
    kind?: TacticalArmorKind;
    accent?: string;
  }>(),
  {
    kind: 'card',
    accent: 'var(--bp-tb-edge)',
  },
);

const uid = `bp-armor-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const safeWidth = computed(() => Math.max(40, Math.round(props.width || 0)));
const safeHeight = computed(() => Math.max(24, Math.round(props.height || 0)));
const outerPath = computed(() => buildArmorOutline(safeWidth.value, safeHeight.value, props.kind, 0));
const innerPath = computed(() => buildArmorOutline(safeWidth.value, safeHeight.value, props.kind, 3.3));
const sheenPath = computed(() => buildArmorSheenPath(safeWidth.value, safeHeight.value, props.kind));
const trims = computed(() => buildArmorTrimPaths(safeWidth.value, safeHeight.value, props.kind));
const shadowShift = computed(() => (props.kind === 'instrument' ? 4 : 3));
</script>
