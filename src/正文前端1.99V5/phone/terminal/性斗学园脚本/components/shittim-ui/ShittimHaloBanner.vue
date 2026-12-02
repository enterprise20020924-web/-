<template>
  <header class="shittim-halo-banner" :class="'accent-' + resolvedAccent">
    <ShittimGlassPlate :variant="resolvedAccent === 'sakura' ? 'sakura' : 'card'" />
    <div class="shittim-banner-copy">
      <span class="shittim-module-code">
        <svg viewBox="0 0 160 16" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient :id="uid + '-tag'">
              <stop stop-color="var(--sh-tag-dark)" />
              <stop offset="1" stop-color="var(--sh-tag-light)" />
            </linearGradient>
          </defs>
          <path d="M5 .7h154l-5 14.6H.7Z" :fill="'url(#' + uid + '-tag)'" />
          <path d="M5 1.2h147" stroke="var(--sh-medal)" stroke-width=".8" vector-effect="non-scaling-stroke" />
        </svg>
        <span>{{ code }} / {{ label }}</span>
      </span>
      <h2>{{ title }}</h2>
      <p>{{ description }}</p>
    </div>
    <span class="shittim-module-medal" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient :id="uid + '-core'" cx=".32" cy=".2" r=".86">
            <stop stop-color="var(--plate-thread)" />
            <stop offset="1" stop-color="var(--sh-medal)" stop-opacity=".26" />
          </radialGradient>
        </defs>
        <g class="shittim-orbit-spin" stroke="var(--sh-medal)">
          <circle cx="24" cy="24" r="21" stroke-dasharray="16 3 2 4" vector-effect="non-scaling-stroke" />
          <path d="M24 2v4m18 18h4M24 42v4M2 24h4" stroke-width="2" vector-effect="non-scaling-stroke" />
        </g>
        <circle cx="24" cy="24" r="17.6" stroke="var(--sh-medal)" stroke-opacity=".52" />
        <path
          d="m23 7 5 1 13 14-1 6-14 13-6-1L7 26l1-6Z"
          :fill="'url(#' + uid + '-core)'"
          stroke="var(--sh-medal)"
          stroke-width=".9"
          vector-effect="non-scaling-stroke"
        />
      </svg>
      <i :class="icon"></i>
    </span>
  </header>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import ShittimGlassPlate from './ShittimGlassPlate.vue';

type Accent = 'sky' | 'sakura' | 'gold' | 'violet';
const props = defineProps<{
  code: string;
  label: string;
  title: string;
  description: string;
  icon: string;
  accent?: Accent;
}>();
const accents: Record<string, Accent> = { '03': 'violet', '04': 'gold', '06': 'sakura', '09': 'gold' };
const resolvedAccent = computed(() => props.accent ?? accents[props.code] ?? 'sky');
const uid = 'shittim-banner-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
</script>
