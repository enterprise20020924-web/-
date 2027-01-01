<template>
  <svg
    class="bp-stage-ctrl-dock-plate"
    viewBox="0 0 360 44"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-surf`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--bp-dock-bg-top, #ffffff)" />
        <stop offset="56%" stop-color="var(--bp-dock-bg-mid, #f2f9ff)" />
        <stop offset="100%" stop-color="var(--bp-dock-bg-bot, #dfeffd)" />
      </linearGradient>
      <linearGradient :id="`${uid}-sheen`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.52" />
        <stop offset="50%" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="100%" stop-color="#24e2f8" stop-opacity="0.16" />
      </linearGradient>
      <clipPath :id="`${uid}-clip`">
        <path :d="innerPath" />
      </clipPath>
    </defs>

    <!-- Unified slanted outer housing with crisp non-scaling 4-sided bezel -->
    <path
      class="bp-stage-ctrl-rim"
      :d="outerPath"
      vector-effect="non-scaling-stroke"
      stroke-linejoin="round"
    />

    <!-- Inner ceramic / midnight deck surface -->
    <path
      class="bp-stage-ctrl-surface"
      :d="innerPath"
      :fill="`url(#${uid}-surf)`"
    />

    <!-- Diagonal glass sheen & top edge glint strictly inside the unified housing -->
    <g :clip-path="`url(#${uid}-clip)`">
      <path class="bp-stage-ctrl-sheen" d="M266 0H304L292 44H254Z" :fill="`url(#${uid}-sheen)`" />
      <path class="bp-stage-ctrl-top-glint" d="M12 3.5H354" vector-effect="non-scaling-stroke" />
    </g>

    <!-- Single dock-level cyan bottom guide rail -->
    <path
      class="bp-stage-ctrl-accent"
      d="M16 40.5H342"
      vector-effect="non-scaling-stroke"
      stroke-linecap="round"
    />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

const uid = `bp-ctrl-dock-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const outerPath = 'M10 1.5H358L350 42.5H2Z';
const innerPath = 'M11.5 3H356.2L348.6 41H3.8Z';
</script>
