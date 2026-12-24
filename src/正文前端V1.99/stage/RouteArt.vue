<template>
  <svg class="route-art" viewBox="0 0 480 78" preserveAspectRatio="none" aria-hidden="true">
    <path d="M18 12 479 4 457 77H0Z" fill="var(--route-depth)" />
    <path
      d="M18 4 475 1 456 70 1 72Z"
      fill="var(--route-face)"
      stroke="var(--route-stroke)"
      vector-effect="non-scaling-stroke"
    />
    <path d="M14 2 101 0 78 74 0 72Z" fill="var(--route-seal)" />
    <path d="M100 3 107 2 84 73H78Z" fill="var(--route-stripe)" />
    <path d="m111 3 108 1-110 5ZM413 71l55-45-10 45Z" fill="var(--route-seal)" opacity=".12" />
    <path d="M52 69Q393 77 462 40M388 72Q440 69 469 46" fill="none" stroke="var(--route-stripe)" opacity=".34" />
    <g fill="var(--route-seal)">
      <path d="M428 27 442 36 424 46 431 36ZM441 27 452 36 438 46 446 36Z" />
      <path d="M368 70 427 53 389 70Z" opacity=".2" />
    </g>
    <path
      class="route-flight"
      d="M42 72H454L475 1"
      stroke="var(--route-stripe)"
      stroke-width="4"
      fill="none"
      pathLength="1"
    />
  </svg>
  <span class="route-face" aria-hidden="true">
    <img :src="choiceChibiUrls[index % 2]" alt="" decoding="async" loading="lazy" />
  </span>
</template>

<script setup lang="ts">
import './routes.css';
import { choiceChibiUrls } from './choice-portraits';
defineProps<{ index: number }>();
</script>
