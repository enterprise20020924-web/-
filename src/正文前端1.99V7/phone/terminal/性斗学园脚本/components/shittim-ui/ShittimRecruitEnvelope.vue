<template>
  <div class="shittim-recruit-envelope" :class="{ 'is-pulsing': pulsing }">
    <ShittimGlassPlate variant="recruit" />
    <svg class="shittim-envelope-art" viewBox="0 0 140 100" aria-hidden="true">
      <defs>
        <linearGradient :id="uid + '-paper'" x2=".8" y2="1">
          <stop stop-color="white" />
          <stop offset=".56" stop-color="#dcf5ff" />
          <stop offset="1" stop-color="#7bcaff" />
        </linearGradient>
        <linearGradient :id="uid + '-seal'" x2=".84" y2="1">
          <stop stop-color="#95ffff" />
          <stop offset=".54" stop-color="#19baff" />
          <stop offset="1" stop-color="#1674cc" />
        </linearGradient>
      </defs>
      <ellipse cx="67" cy="87" rx="46" ry="4" fill="#227fb2" opacity=".13" />
      <g transform="rotate(-12 68 62)" stroke-linejoin="round">
        <rect
          x="17"
          y="34"
          width="100"
          height="52"
          rx="4"
          fill="#2984c4"
          stroke="#487fb7"
          vector-effect="non-scaling-stroke"
        />
        <rect
          x="16"
          y="30"
          width="100"
          height="52"
          rx="4"
          :fill="'url(#' + uid + '-paper)'"
          stroke="#378bc8"
          vector-effect="non-scaling-stroke"
        />
        <path d="m18 79 37-26m22 0 37 26" fill="none" stroke="#67acdb" stroke-width="1.3" />
        <path d="m17 34 45 33q4 3 8 0l45-33Z" fill="#4f96c9" opacity=".42" />
        <path d="M18 31h96L70 62q-4 3-8 0Z" :fill="'url(#' + uid + '-paper)'" stroke="#7fbeda" />
        <path d="m23 34 40 24M19 77v-7m82 9h9" stroke="white" fill="none" stroke-width="1.5" />
        <g transform="translate(66 60)">
          <circle r="11" fill="#fff2ad" stroke="#db9e25" />
          <circle r="8" :fill="'url(#' + uid + '-seal)'" stroke="white" />
          <path d="m0-5 1.4 3.6L5 0 1.4 1.4 0 5l-1.4-3.6L-5 0l3.6-1.4Z" fill="white" />
        </g>
      </g>
      <g v-for="(crystal, i) in crystals" :key="crystal.color" :transform="crystal.transform">
        <g class="shittim-envelope-shard" :style="{ animationDelay: -0.7 * i + 's' }">
          <path
            d="m0-9 5 8-5 10-5-10Z"
            :fill="crystal.color"
            stroke="white"
            stroke-width=".9"
            vector-effect="non-scaling-stroke"
          />
          <path d="M0-9v8h-5Zm0 8 5 0-5 10Z" fill="white" opacity=".56" />
        </g>
      </g>
    </svg>
    <div class="shittim-recruit-copy">
      <strong>技能档案招募</strong><span>十连保底 A 级及以上</span>
      <small
        ><b>{{ skillPoints }}</b> 技能点 <em>／ 十连 {{ tenPullCost }}</em></small
      >
    </div>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import ShittimGlassPlate from './ShittimGlassPlate.vue';

defineProps<{ skillPoints: number; tenPullCost: number; pulsing?: boolean }>();
const uid = 'shittim-envelope-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const crystals = [
  { color: '#26b2ff', transform: 'translate(35 22) rotate(-17)' },
  { color: '#ffe24a', transform: 'translate(67 11) rotate(9)' },
  { color: '#ff8ce2', transform: 'translate(100 13) rotate(22) scale(.84)' },
];
</script>
