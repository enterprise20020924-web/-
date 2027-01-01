<template>
  <div class="shittim-momo-brand">
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient :id="uid + '-enamel'" x2=".65" y2="1">
          <stop stop-color="#fff" />
          <stop offset=".72" stop-color="#fff1f7" />
          <stop offset="1" stop-color="#ffc9dc" />
        </linearGradient>
      </defs>
      <path
        d="M10 8h8a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-1l.4 3-4-3H10a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3Z"
        fill="#ffbbd3"
        stroke="#fff4f9"
        stroke-width=".9"
        vector-effect="non-scaling-stroke"
      />
      <path
        d="M5 3.5h9a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H9L4 18l.7-3.5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3.3-3Z"
        :fill="'url(#' + uid + '-enamel)'"
        stroke="#dc668f"
        stroke-width=".8"
        vector-effect="non-scaling-stroke"
      />
      <path d="M5.6 8.6h7.8m-7.8 2.6h5.1" fill="none" stroke="#e77b9e" stroke-width="1.2" stroke-linecap="round" />
      <path d="m19.5 .4 1.1 3 3 1.1-3 1.1-1.1 3-1.1-3-3-1.1 3-1.1Z" fill="#fff" />
    </svg>
    <strong>后街</strong><small>INSTANT LINK</small>
    <button class="shittim-social-back" type="button" @click="emit('back')">
      <svg viewBox="0 0 12 16" aria-hidden="true">
        <path
          d="m8.4 3.1-4.8 5 4.8 4.8"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-width="1.7"
        /></svg
      >桌面
    </button>
  </div>
</template>

<script lang="ts">
export const messageTailPath = 'M12 1C8 4 5 4.7 1 4.2c1.2 3.6 5.2 7.4 11 8.6Z';
</script>
<script setup lang="ts">
import { useId } from 'vue';

const emit = defineEmits<{ back: [] }>();
const uid = 'shittim-momo-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
</script>
