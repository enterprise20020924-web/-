<template>
  <div class="shittim-credit-banner">
    <ShittimGlassPlate variant="sapphire" show-halo />
    <svg class="shittim-credit-coin" viewBox="0 0 44 44" aria-hidden="true">
      <defs>
        <linearGradient :id="uid + '-coin'" x2=".78" y2="1">
          <stop stop-color="#fff9c6" />
          <stop offset=".34" stop-color="#ffeb85" />
          <stop offset=".48" stop-color="#fff7b9" />
          <stop offset=".52" stop-color="#f7c039" />
          <stop offset="1" stop-color="#d89619" />
        </linearGradient>
      </defs>
      <circle
        cx="22"
        cy="22"
        r="20"
        fill="#183e75"
        stroke="#99efff"
        stroke-width=".9"
        vector-effect="non-scaling-stroke"
      />
      <circle cx="22" cy="22" r="18.1" fill="none" stroke="#fff3a0" stroke-dasharray="14 3 3 4" stroke-width=".85" />
      <path d="m22 5 14.5 8.5v17L22 39 7.5 30.5v-17Z" fill="#a36a18" stroke="#fff5bf" stroke-width=".8" />
      <path
        d="m22 5 14.4 8.1v15.5L22 36.8 7.6 28.6V13.1Z M22 12l-2.5 6.6L13 21l6.5 2.5L22 30l2.5-6.5L31 21l-6.5-2.4Z"
        fill-rule="evenodd"
        :fill="'url(#' + uid + '-coin)'"
      />
      <path d="m22 8 11.8 6.6v12.7L22 34l-11.8-6.7V14.6Z" fill="none" stroke="#fff4ac" stroke-width=".9" />
      <path d="m10 14 10-5-9 15Zm16.5-4 2 1-5.4 7-1-2Z" fill="#fff" opacity=".64" />
      <path d="m22 14 1.8 5.2L29 21l-5.2 1.9L22 28l-1.9-5.1L15 21l5.1-1.8Z" fill="#183e75" />
    </svg>
    <span class="shittim-credit-label"
      ><strong>天海信用点</strong><small>{{ subtitle }}</small></span
    >
    <span class="shittim-credit-balance"
      ><b>{{ balance }}</b
      ><small>CP</small></span
    >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import ShittimGlassPlate from './ShittimGlassPlate.vue';

const props = withDefaults(defineProps<{ amount: number | string; subtitle?: string }>(), {
  subtitle: 'AMAMI CREDIT LEDGER',
});
const uid = 'shittim-credit-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const balance = computed(() =>
  typeof props.amount === 'number' ? props.amount.toLocaleString('zh-CN') : props.amount,
);
</script>
