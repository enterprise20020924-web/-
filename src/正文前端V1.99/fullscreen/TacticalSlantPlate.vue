<template>
  <svg
    v-if="variant === 'simple'"
    class="bp-tb-paper"
    viewBox="0 0 100 24"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="TACTICAL_SIMPLE_PLATE_SHAPE" class="bp-tb-plate-film" vector-effect="non-scaling-stroke" />
    <path
      :d="TACTICAL_SIMPLE_PLATE_SHAPE"
      class="bp-tb-plate-rim"
      stroke-width="0.95"
      vector-effect="non-scaling-stroke"
    />
  </svg>

  <svg
    v-else
    class="bp-tb-paper"
    viewBox="0 0 120 34"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-active`" x2="1" y2="0.6">
        <stop offset="0%" stop-color="#0f2b8f" />
        <stop offset="100%" stop-color="#1844d4" />
      </linearGradient>
    </defs>

    <!-- 偏移几何硬底影 -->
    <path
      :d="TACTICAL_TAB_SHAPE"
      class="bp-tb-tab-back"
      transform="translate(3 3)"
      vector-effect="non-scaling-stroke"
    />

    <!-- 主闭合斜切板面 -->
    <path
      :d="TACTICAL_TAB_SHAPE"
      class="bp-tb-plate-film"
      :style="useActiveGradient ? { fill: `url(#${uid}-active)` } : undefined"
      vector-effect="non-scaling-stroke"
    />

    <!-- 内斜玻璃反光带 -->
    <path d="M80 2h14l-8 30H72Zm20 0h6l-8 30h-6Z" fill="#99edff" opacity="0.16" />

    <!-- 激活/操作态电青左锋 + 绯红底刃 -->
    <g class="bp-tb-selected-decor">
      <path d="M9 2h4L5 32H2Z" fill="#39f0f1" />
      <path d="M2.3 30h109l-.8 2.5H1.7Z" class="bp-tb-scarlet" />
    </g>

    <!-- 操作按钮右侧尖锋箭头 -->
    <path v-if="variant === 'action'" d="m101 12 7 5-9 5 4-5Z" fill="var(--bp-tb-plate-fg)" />

    <!-- 100% 闭合四边描边 -->
    <path
      :d="TACTICAL_TAB_SHAPE"
      class="bp-tb-plate-rim"
      stroke-width="1.4"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import { TACTICAL_SIMPLE_PLATE_SHAPE, TACTICAL_TAB_SHAPE } from './tactical-svg';

withDefaults(
  defineProps<{
    variant?: 'tab' | 'action' | 'simple';
    useActiveGradient?: boolean;
  }>(),
  {
    variant: 'tab',
    useActiveGradient: false,
  },
);

const uid = `bp-slant-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
</script>
