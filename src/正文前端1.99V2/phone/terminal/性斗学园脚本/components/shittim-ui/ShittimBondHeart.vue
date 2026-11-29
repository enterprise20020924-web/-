<template>
  <svg
    class="shittim-heart"
    :width="size"
    :height="(size * 44) / 48"
    viewBox="0 0 48 44"
    role="img"
    :aria-label="'好感度 ' + points"
  >
    <defs>
      <radialGradient :id="uid + '-enamel'" cx=".31" cy=".20" r=".85">
        <stop stop-color="#ffafc8" />
        <stop offset=".53" stop-color="#fb6c98" />
        <stop offset="1" stop-color="#df4274" />
      </radialGradient>
      <radialGradient :id="uid + '-aura'">
        <stop offset=".52" stop-color="#ffd665" stop-opacity=".82" />
        <stop offset=".83" stop-color="#ffccd9" stop-opacity=".64" />
        <stop offset="1" stop-color="#fff09b" stop-opacity="0" />
      </radialGradient>
    </defs>
    <ellipse v-if="value >= 80" cx="24" cy="21" rx="24" ry="22" :fill="'url(#' + uid + '-aura)'" />
    <path :d="heart" transform="translate(0 2)" fill="#b84b72" opacity=".36" />
    <path
      :d="heart"
      :fill="'url(#' + uid + '-enamel)'"
      stroke="#ffffff"
      stroke-width="2.4"
      vector-effect="non-scaling-stroke"
    />
    <path
      :d="heart"
      transform="translate(24 21) scale(.87) translate(-24 -21)"
      fill="none"
      stroke="#d84978"
      stroke-opacity=".72"
      stroke-width=".65"
      vector-effect="non-scaling-stroke"
    />
    <path d="M7.8 16.5c-.4-6.6 5.9-10.6 11.2-7.3-5.2-.2-8.8 3-11.2 7.3Z" fill="#ffedf4" />
    <path d="m35.5 6.6 1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.3-3.6-3.6-1.4 3.6-1.4Z" fill="#fff" />
    <text
      x="24"
      y="22.5"
      text-anchor="middle"
      dominant-baseline="central"
      font-size="14"
      font-weight="900"
      fill="#fff"
      stroke="#a52c5c"
      stroke-width="1.3"
      paint-order="stroke"
    >
      {{ points }}
    </text>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(defineProps<{ value: number; size?: number }>(), { size: 42 });
const uid = 'shittim-heart-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const points = computed(() => Math.round(props.value));
const heart = 'M24 39C20 36 3 24.5 3 15.3 3 4.6 16.2.9 24 10.8 31.3.9 45 4.5 45 15.3 45 24.5 28 36 24 39Z';
</script>
