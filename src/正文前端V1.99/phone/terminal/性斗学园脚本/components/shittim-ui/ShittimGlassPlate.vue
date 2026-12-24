<template>
  <span class="shittim-plate" :class="'plate-' + variant" aria-hidden="true">
    <svg class="plate-shell" viewBox="0 0 420 180" preserveAspectRatio="none" focusable="false">
      <defs>
        <linearGradient :id="uid + '-face'" x1="0" y1="0" x2=".82" y2="1">
          <stop offset="0" stop-color="var(--plate-light)" stop-opacity="var(--plate-alpha-top)" />
          <stop offset=".54" stop-color="var(--plate-middle)" stop-opacity="var(--plate-alpha-mid)" />
          <stop offset="1" stop-color="var(--plate-deep)" stop-opacity="var(--plate-alpha-foot)" />
        </linearGradient>
        <linearGradient :id="uid + '-sheen'" x1="0" y1="0" x2=".86" y2="1">
          <stop offset="0" stop-color="var(--plate-reflection)" stop-opacity=".34" />
          <stop offset=".44" stop-color="#e4fbff" stop-opacity=".1" />
          <stop offset=".78" stop-color="#24e2f8" stop-opacity=".04" />
          <stop offset="1" stop-color="var(--plate-reflection)" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="uid + '-rim'" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="var(--plate-rim)" stop-opacity=".95" />
          <stop offset=".46" stop-color="var(--plate-thread)" stop-opacity=".62" />
          <stop offset=".8" stop-color="#24e2f8" stop-opacity=".46" />
          <stop offset="1" stop-color="var(--plate-rim)" stop-opacity=".8" />
        </linearGradient>
        <clipPath :id="uid + '-cut'"><path :d="shell" /></clipPath>
      </defs>
      <path :d="shell" :fill="'url(#' + uid + '-face)'" />
      <g :clip-path="'url(#' + uid + '-cut)'">
        <rect x="1" y="1" width="418" height="178" :fill="'url(#' + uid + '-sheen)'" />
        <path d="M188 0h42l-74 180h-42z" fill="var(--plate-reflection)" opacity=".12" />
        <path d="M238 0h6l-74 180h-6z" fill="var(--plate-reflection)" opacity=".24" />
        <path v-if="variant === 'hologram'" d="M324 0h22l-54 180h-22z" fill="#ffc1e8" opacity=".12" />
        <rect x="1.4" y="38" width="2.2" height="104" rx="1.1" fill="#24e2f8" opacity=".46" />
      </g>
      <path
        d="M3.2 20Q3.2 2.4 20 2.4H400Q416.8 2.4 416.8 20"
        fill="none"
        stroke="var(--plate-thread)"
        stroke-width="1.05"
        stroke-linecap="round"
        vector-effect="non-scaling-stroke"
      />
      <path :d="shell" fill="none" :stroke="'url(#' + uid + '-rim)'" stroke-width="1" vector-effect="non-scaling-stroke" />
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
        <pattern :id="uid + '-dots'" width="7.5" height="7.5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="var(--plate-accent)" />
        </pattern>
        <radialGradient :id="uid + '-fade'" cx=".90" cy=".18" r=".85">
          <stop stop-color="white" stop-opacity=".38" />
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
      <g v-if="showHalo" fill="none" stroke="var(--plate-accent)" opacity=".26">
        <circle cx="94" cy="35" r="34" vector-effect="non-scaling-stroke" />
        <circle cx="94" cy="35" r="25" stroke-width=".75" opacity=".72" vector-effect="non-scaling-stroke" />
        <path d="m65 10 2.1 5.2L72.3 17l-5.2 1.8L65 24l-2.1-5.2L57.7 17l5.2-1.8Z" fill="var(--plate-last)" stroke="none" opacity=".9" />
      </g>
    </svg>
    <svg v-if="showSlashes" class="plate-slashes" width="38" height="11" viewBox="0 0 38 11" focusable="false">
      <path d="M6.5 1.5h5.5L6.5 9.5H1Zm9.5 0h5.5l-5.5 8H10.5Z" fill="var(--plate-accent)" opacity=".68" />
      <path d="M25.5 1.5h7.5l-5.5 8H20Z" fill="var(--plate-last)" opacity=".82" />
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
const shell = 'M1 16Q1 1 16 1H404Q419 1 419 16V164Q419 179 404 179H16Q1 179 1 164Z';
</script>
