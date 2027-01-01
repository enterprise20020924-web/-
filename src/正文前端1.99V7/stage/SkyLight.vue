<template>
  <svg v-once class="sky-light" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient :id="uid + '-wash'" x2=".3" y2="1">
        <stop stop-color="var(--sky-tint)" stop-opacity=".63" />
        <stop offset=".53" stop-color="var(--sky-tint)" stop-opacity=".05" />
        <stop offset="1" stop-color="#06124e" stop-opacity=".85" />
      </linearGradient>
      <radialGradient :id="uid + '-sun'">
        <stop stop-color="#fffbd0" stop-opacity=".93" />
        <stop offset=".26" stop-color="#fff6b2" stop-opacity=".35" />
        <stop offset="1" stop-color="#ddffff" stop-opacity="0" />
      </radialGradient>
      <path :id="uid + '-star'" d="M0-10Q1-1 8 0 1 1 0 10-1 1-8 0-1-1 0-10Z" />
      <g :id="uid + '-sparks'">
        <g
          v-for="i in 23"
          :key="i"
          :transform="
            'translate(' + ((i * 353) % 1210) + ' ' + ((i * i * 137) % 532) + ') scale(' + ((i % 4) * 0.32 + 0.22) + ')'
          "
        >
          <use :href="'#' + uid + '-star'" :fill="i % 3 === 1 ? '#ffe68d' : 'white'" />
        </g>
      </g>
      <pattern :id="uid + '-dust'" width="483" height="270" patternUnits="userSpaceOnUse">
        <circle
          v-for="i in 21"
          :key="i"
          :cx="(i * 337) % 483"
          :cy="(i * i * 17) % 270"
          :r="0.5 + (i % 4) * 0.33"
          :opacity="((i % 8) + 1) * 0.11"
          fill="#fff"
        />
      </pattern>
    </defs>
    <path d="M0 0H1200V720H0Z" :fill="'url(#' + uid + '-wash)'" />
    <g class="sky-sun" :fill="'url(#' + uid + '-sun)'">
      <ellipse cx="185" cy="42" rx="373" ry="264" />
      <ellipse cx="126" cy="383" rx="197" ry="140" opacity=".56" />
      <path d="M198 0H96L876 619Z" />
    </g>
    <g class="sky-beam" fill="#e2ffff">
      <path d="M122 0h85l676 670Z" opacity=".13" />
      <path d="M224 0h8l293 337Z" opacity=".23" />
      <path d="M0 122v142l562 238Z" opacity=".12" />
      <path d="M892 0H980L730 346Z" opacity=".09" />
    </g>
    <g fill="none" stroke="#fff">
      <path d="M-56 117 Q758 564 1258 60" stroke-opacity=".45" />
      <path d="M-56 117 Q732 613 1258 60" stroke-opacity=".7" stroke-dasharray="3 9 1 4 9 96" />
      <path d="M604-46Q881 176 1232 121" stroke-width="2" stroke-opacity=".62" />
      <path d="M1182 372C895 522 140 590 -42 352" stroke-opacity=".25" />
    </g>
    <path class="sky-starlight" d="M0 0H1200V531H0Z" :fill="'url(#' + uid + '-dust)'" />
  </svg>
  <svg :key="speaker ?? ''" class="sky-light sky-sparks" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <use :href="'#' + uid + '-sparks'" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

defineProps<{ speaker: string | null }>();
const uid = 'glow-' + useId();
</script>
