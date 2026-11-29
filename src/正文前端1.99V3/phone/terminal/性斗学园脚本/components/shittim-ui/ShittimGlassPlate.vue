<template>
  <span class="shittim-plate" :class="'plate-' + variant" aria-hidden="true">
    <svg class="plate-shell" viewBox="0 0 420 180" preserveAspectRatio="none" focusable="false">
      <defs>
        <linearGradient :id="uid + '-face'" x1="0" y1="0" x2=".78" y2="1">
          <stop offset="0" stop-color="var(--plate-light)" stop-opacity="var(--plate-alpha-top)" />
          <stop offset=".56" stop-color="var(--plate-middle)" stop-opacity="var(--plate-alpha-mid)" />
          <stop offset="1" stop-color="var(--plate-deep)" stop-opacity="var(--plate-alpha-foot)" />
        </linearGradient>
        <clipPath :id="uid + '-cut'"><path :d="shell" /></clipPath>
      </defs>
      <path :d="shell" :fill="'url(#' + uid + '-face)'" />
      <g :clip-path="'url(#' + uid + '-cut)'" fill="var(--plate-reflection)">
        <path d="M200 0h46l-80 180h-46z" opacity=".18" />
        <path d="M254 0h7l-80 180h-7z" opacity=".38" />
        <path v-if="variant === 'hologram'" d="M330 0h24L274 180h-24z" fill="#ffc1e8" opacity=".14" />
      </g>
      <path :d="shell" fill="none" stroke="var(--plate-rim)" stroke-width="1" vector-effect="non-scaling-stroke" />
      <path
        d="M3.8 16Q3.8 3.8 16 3.8H406l10.2 10.3V163q0 13.2-13.2 13.2H12.5l-8.7-8.7Z"
        fill="none"
        stroke="var(--plate-accent)"
        opacity=".34"
        stroke-width=".6"
        vector-effect="non-scaling-stroke"
      />
      <path
        d="M1.4 18Q1.4 1.4 16 1.4H407l9.8 9.8"
        fill="none"
        stroke="var(--plate-thread)"
        stroke-width="1.4"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <svg
      v-if="showHalftone || showHalo"
      class="plate-corner"
      width="140"
      height="140"
      viewBox="0 0 140 140"
      preserveAspectRatio="xMaxYMin meet"
      focusable="false"
    >
      <defs>
        <pattern :id="uid + '-dots'" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.15" fill="var(--plate-accent)" />
        </pattern>
        <radialGradient :id="uid + '-fade'" cx=".90" cy=".18" r=".87">
          <stop stop-color="white" stop-opacity=".48" />
          <stop offset="1" stop-color="white" stop-opacity="0" />
        </radialGradient>
        <mask :id="uid + '-veil'"><rect width="140" height="140" :fill="'url(#' + uid + '-fade)'" /></mask>
      </defs>
      <rect
        v-if="showHalftone"
        width="140"
        height="140"
        :fill="'url(#' + uid + '-dots)'"
        :mask="'url(#' + uid + '-veil)'"
      />
      <g v-if="showHalo" fill="none" stroke="var(--plate-accent)" opacity=".35">
        <circle cx="94" cy="35" r="35" vector-effect="non-scaling-stroke" />
        <circle
          cx="94"
          cy="35"
          r="27"
          stroke-dasharray="21 3 3 3"
          stroke-width=".8"
          vector-effect="non-scaling-stroke"
        />
        <path d="M94 0v5m0 59v12M53 35h12m58 0h12" stroke-width="1.4" vector-effect="non-scaling-stroke" />
        <path d="m65 9 2.3 5.7L73 17l-5.7 2.3L65 25l-2.3-5.7L57 17l5.7-2.3Z" fill="var(--plate-last)" stroke="none" />
      </g>
    </svg>
    <svg v-if="showSlashes" class="plate-slashes" width="42" height="13" viewBox="0 0 42 13" focusable="false">
      <path d="M8 1h7L8 12H1Zm11 0h7l-7 11h-7Z" fill="var(--plate-accent)" />
      <path d="M30 1h9l-7 11h-9Z" fill="var(--plate-last)" />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { useId } from 'vue';

withDefaults(
  defineProps<{
    variant?: 'hero' | 'sapphire' | 'sakura' | 'hologram' | 'recruit' | 'card';
    showHalftone?: boolean;
    showSlashes?: boolean;
    showHalo?: boolean;
  }>(),
  { variant: 'card', showHalftone: true, showSlashes: true, showHalo: false },
);

const uid = 'shittim-plate-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const shell = 'M.8 15Q.8 .8 15 .8H407l12.2 12.2v152q0 14.2-14.2 14.2H11L.8 169Z';
</script>
