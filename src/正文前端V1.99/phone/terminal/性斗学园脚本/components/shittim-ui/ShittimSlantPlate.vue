<template>
  <svg class="shittim-slant" :data-tone="tone" viewBox="0 0 110 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="uid" x1="0" y1="0" :x2="tone === 'gold' ? 0 : .35" y2="1">
        <stop stop-color="var(--slant-top)" />
        <stop :offset="middleStop" stop-color="var(--slant-mid)" />
        <stop offset="1" stop-color="var(--slant-foot)" />
      </linearGradient>
    </defs>
    <path :d="face" transform="translate(0 1.5)" fill="var(--mo-slant-shadow)" />
    <path :d="face" :fill="'url(#' + uid + ')'" stroke="var(--mo-line)" stroke-width=".8" vector-effect="non-scaling-stroke" />
    <path d="M2.4 28 7.8 2.2H107" fill="none" stroke="var(--mo-rim)" stroke-width=".9" vector-effect="non-scaling-stroke" />
    <path v-if="tone === 'tab'" d="M2 29.5h100" stroke="#4cf4ff" stroke-width="2.5" vector-effect="non-scaling-stroke" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

withDefaults(defineProps<{ tone?: 'glass' | 'cobalt' | 'gold' | 'tab'; middleStop?: number }>(), {
  tone: 'glass', middleStop: .56,
});
const face = 'M7 1H109L103 31H1Z';
const uid = 'mo-slant-' + useId();
</script>

<style scoped>
.shittim-slant {
  --slant-top: var(--mo-slant-glass);
  --slant-mid: var(--mo-slant-glass);
  --slant-foot: var(--mo-slant-glass);
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  overflow: visible;
  pointer-events: none;
}
.shittim-slant:is([data-tone='cobalt'], [data-tone='tab']) {
  --slant-top: var(--mo-cobalt-top);
  --slant-mid: var(--mo-cobalt-mid);
  --slant-foot: var(--mo-cobalt-foot);
}
.shittim-slant[data-tone='tab'] { --slant-foot: var(--mo-tab-foot); }
.shittim-slant[data-tone='gold'] {
  --slant-top: var(--mo-gold-top);
  --slant-mid: var(--mo-gold-mid);
  --slant-foot: var(--mo-gold-foot);
}
</style>
