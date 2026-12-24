<template>
  <svg
    viewBox="-26 -26 52 52"
    fill="none"
    class="move-sigil"
    stroke="currentColor"
    stroke-width="2.6"
    stroke-linejoin="round"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <g v-if="glyph === 'strike'">
      <path d="M-24 7Q-6 4 2-19L4-7 21-18 9 2 18 4Q-4 6-16 23L-10 8Z" fill="currentColor" stroke="none" />
      <path d="M-21-1 1-22M-12 21 5 11m5 1 7-4" />
      <path d="M-11 10 12-8 3 2Z" fill="var(--sigil-cut)" stroke="none" />
    </g>
    <g v-else-if="glyph === 'guard'">
      <path d="M0-22Q7-16 19-16L18-3Q16 12 0 22-16 12-18-3L-19-16Q-7-16 0-22Z" />
      <path d="M0-15Q6-11 12-11L11-3Q10 8 0 14Z" fill="currentColor" stroke="none" />
      <path d="m-12-7 3 10m-1-13 6 18" />
    </g>
    <g v-else-if="glyph === 'volley'">
      <path
        d="M-22 1C-7-15 10-17 21-10L17-19Q-4-24-22 1ZM-21 11Q-1-6 17-1L13-9Q-5-11-21 11ZM-16 21Q-1 7 13 9L10 2Q-5 0-16 21Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M17 2v11m-6-5h11" />
    </g>
    <g v-else-if="glyph === 'eye'">
      <path d="M-23 0Q-3-22 23 0-1 22-23 0Z" />
      <circle r="10" fill="currentColor" />
      <path d="M-9 0-2-2 0-9 2-2 9 0 2 2 0 9-2 2Z" fill="var(--sigil-cut)" stroke="none" />
      <path d="M0-22v5M-10-20l2 4M10-20l-2 4M0 17v5m-10-2 2-4m18 4-2-4" />
    </g>
    <g v-else-if="glyph === 'seal'">
      <path d="M-6-2C-20 4-23-12-14-18-5-23 3-12-2-6M6 2C20-4 23 12 14 18 5 23-3 12 2 6" stroke-width="4.7" />
      <path d="M-9-9 9 9" stroke-width="4" />
      <path d="M-22 2q4 15 20 20M22-2Q18-17 2-22M-15 4l9 10M15-4 6-14" />
    </g>
    <g v-else-if="glyph === 'charm'">
      <path d="M0 20C-4 12-25 4-20-9Q-14-23 0-11 12-22 18-11 26 2 0 20Z" />
      <path d="M0 10C-3 5-15 1-12-6Q-9-12 0-3 9-12 12-6 14 0 0 10Z" fill="currentColor" stroke="none" />
      <path d="M-21 10q4 8 13 11M21 8q-4 8-13 12M0-23v5M-6-20l2 3m10-3-2 3" />
    </g>
    <g v-else-if="glyph === 'spark'">
      <path d="m3-23-21 27h14l-3 18L18-7H3Z" fill="currentColor" stroke="none" />
      <path d="M-7-17q-7 3-10 10M19 1q-2 10-12 16M-22 11l5-2M13-13l5-8" />
      <path d="M-13-5 5-12-7 2Z" fill="var(--sigil-cut)" stroke="none" />
    </g>
    <g v-else-if="glyph === 'luck'">
      <path d="m0-22 20 12v20L0 22-20 10v-20Zm0 21 19-10M0-1l-19-10M0-1v22" />
      <circle cy="-11" r="2" />
      <path d="M-7 5v1m-6-4v1m26-1v1M7 8v1" stroke-width="4" />
    </g>
    <g v-else-if="glyph === 'aid'">
      <path d="M-12-4h8v-8h8v8h8v8H4v8h-8V4h-8Z" fill="currentColor" />
      <path d="M-17-3q1-11 14-15m6 36q14-5 14-15M-20 6l2 7 6 2m32-21-2-7-6-2" />
    </g>
    <g v-else-if="glyph === 'veil'">
      <path
        d="M-2-22a22 22 0 0 0 5 44Q-16 5-2-22ZM4-20q17 13 3 40C28 8 25-11 4-20Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="m0-8 3 6 5 2-5 2-3 6-3-6-5-2 5-2Z" />
    </g>
    <path v-else d="M-24 0-8-5 0-24 6-6 24 0 7 6 0 24-7 7Z" fill="currentColor" />
  </svg>
</template>
<script setup lang="ts">
import type { Glyph } from './skillEmblem';
defineProps<{ glyph: Glyph }>();
</script>
