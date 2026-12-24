<template>
  <svg class="star-medal" viewBox="-62 -62 124 124" aria-hidden="true" fill="none">
    <defs>
      <linearGradient :id="'rim-' + action" x1=".05" y1=".9" x2=".9" y2=".08">
        <stop stop-color="#fcfbef" />
        <stop offset=".2" stop-color="#796554" />
        <stop offset=".52" stop-color="#ffefa7" />
        <stop offset="1" stop-color="#fff6d3" />
      </linearGradient>
      <radialGradient :id="'star-' + action" cx=".29" cy=".17" r=".96">
        <stop stop-color="var(--sky)" />
        <stop offset=".64" stop-color="var(--deep)" />
        <stop offset="1" stop-color="#070d1f" />
      </radialGradient>
    </defs>
    <circle r="53" fill="#080d1d" fill-opacity=".88" />
    <circle r="49" :fill="'url(#star-' + action + ')'" :stroke="'url(#rim-' + action + ')'" stroke-width="1.1" />
    <g class="star-luster">
      <path d="M-47-5A48 48 0 0 1 46-12Q17-7-9 5T-46 9Z" fill="#eaf6ff" opacity=".09" />
      <path d="M-44 17A47 47 0 0 0 42 20Q18 36-44 17Z" fill="#040b1c" opacity=".38" />
      <path d="M-45-18Q-34-48 0-48" stroke="white" stroke-width="2.8" stroke-linecap="round" opacity=".76" />
    </g>
    <g v-if="action === 'skills'" class="pilot-flare">
      <path
        d="M-48 5A49 49 0 0 1 35-34M44 20A48 48 0 0 1-7 47"
        stroke="#a6fdff"
        stroke-opacity=".84"
        stroke-width="1.25"
      />
      <path d="M-56 23C-61 10 15-31 47-33Q-7-24-56 23" fill="#fee4ac" opacity=".57" />
      <path d="M-55 32Q-30 37 42-15C-13 30-45 47-55 32" fill="#fff6ce" opacity=".82" />
      <path d="M-38 15Q-47-9-17-35M-35 23Q-50-8-27-31" stroke="#d7eefb" stroke-opacity=".46" stroke-width="1.5" />
      <path d="m39-45 2 6 7 2-7 2-2 7-2-7-6-2 6-2ZM-54 8l2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fff5ca" />
    </g>
    <path d="M-45 0A45 45 0 0 1 45 0" stroke="#fff8e0" stroke-opacity=".32" stroke-width=".64" />
    <g class="star-orbit">
      <circle r="56" stroke="#fbe0a4" stroke-width=".9" stroke-dasharray="48 7 2 6 16 9" />
      <path d="M-57 0a57 57 0 0 1 57-57M57 0a57 57 0 0 1-57 57" stroke="#fff5c2" stroke-width="2" />
      <path
        v-for="n of [0, 90, 180, 270]"
        :key="n"
        :transform="'rotate(' + n + ')'"
        d="M-3 56 0 49 3 56 0 62Z"
        fill="#fff4cb"
      />
    </g>
    <g transform="translate(0 -5)" fill="currentColor">
      <g v-if="action === 'skills'">
        <path d="M-30 1C-10 1 1-10 12-33 7-13 13-8 30-12 12-5-1 9-13 31-7 10-10 3-30 1Z" />
        <path d="M-28 21C-1 24 23-5 28-24 29-7 12 22-20 30ZM-27 10Q-31-16-1-29C-17-18-19-9-20-3L-33 1Z" />
        <path d="M16 5 18 14 26 15 17 19 14 28 12 20 4 19 13 14ZM-17-27l1 6 6 1-6 3-3 6-1-6-6-1 7-3Z" />
        <path d="M-5 2 5-12 1-2Z" fill="#8f834c" />
      </g>
      <g v-else-if="action === 'items'">
        <path
          d="M-10-27h20v6h-20ZM-7-18H7v8C26 2 25 15 14 24H-14C-26 14-24 1-7-10Z"
          stroke="currentColor"
          stroke-width="3.5"
          fill="none"
        />
        <path
          fill-rule="evenodd"
          d="M-16 6Q-9 1-2 5T16 4Q20 13 12 20H-12Q-19 14-16 6ZM-7 13l5-2 2-5 2 5 6 2-6 2-2 4-2-4Z"
        />
        <path d="m17-24 3 8 8 3-8 2-3 9-2-9-7-2 7-3Z" />
      </g>
      <g v-else-if="action === 'standby'">
        <path d="M7-26A26 26 0 1 0 27 11Q-14 26 7-26Z" />
        <path d="m11-21 4 11 10 3-10 4-4 10L8-3-3-7l11-3ZM-30 0q-6 21 45 13-46 17-54-5Z" />
      </g>
      <path v-else-if="action === 'special'" d="M-23 27-11-27h4L-19 27Zm13-44C2-34 10-6 30-22L21 5C6 19 1-5-14 9Z" />
      <path
        v-else-if="action === 'equipment'"
        fill-rule="evenodd"
        d="M0-28 24-20 20 5 0 28-20 5-24-20ZM0-20l5 13 12 4-12 5L0 17-5 2-17-3l12-4Z"
      />
      <path v-else d="M11-31-25 6H-6L-16 30 26-7H6Z" />
    </g>
  </svg>
</template>
<script setup lang="ts">
import type { Tab } from './stage-types';
defineProps<{ action: Tab }>();
</script>
