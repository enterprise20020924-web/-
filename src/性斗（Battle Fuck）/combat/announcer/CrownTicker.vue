<template>
  <svg ref="screen" class="crown-display" :data-tone="report?.tone" viewBox="0 0 1008 480" aria-hidden="true">
    <defs>
      <path id="crown-baseline" d="M296 85 A208 40 0 0 1 712 85" />
      <clipPath id="crown-lip">
        <path d="M297 62 A207 42 0 0 1 711 62 L711 89 A207 32 0 0 0 297 89Z" />
      </clipPath>
      <linearGradient id="crown-glass">
        <stop stop-color="#031331" stop-opacity="1" />
        <stop offset=".068" stop-color="#062498" stop-opacity="1" />
        <stop offset=".124" stop-color="#002286" stop-opacity=".11" />
        <stop offset=".39" stop-color="#032696" stop-opacity="0" />
        <stop offset=".8" stop-color="#152080" stop-opacity="0" />
        <stop offset=".88" stop-color="#002286" stop-opacity=".11" />
        <stop offset=".932" stop-color="#062498" stop-opacity="1" />
        <stop offset="1" stop-color="#031331" stop-opacity="1" />
      </linearGradient>
      <pattern id="pixels" width="2.2" height="2.2" patternUnits="userSpaceOnUse">
        <circle cx="1.1" cy="1.1" r=".48" fill="#61d9ff" opacity=".22" />
      </pattern>
      <g id="crown-lights">
        <path d="m306 60 14-13-7 20-11 12zM318 63l8-19 6-3-7 17zM332 56l6-17 4-1-5 15z" fill="var(--led)" />
      </g>
    </defs>
    <g clip-path="url(#crown-lip)">
      <path d="M296 15h416v80H296Z" fill="#001335" opacity=".92" />
      <g v-if="!still" :key="headline">
        <text v-for="n of [0, 1, 2]" :key="n">
          <textPath
            href="#crown-baseline"
            :startOffset="n * span"
            :textLength="span - 18"
            lengthAdjust="spacingAndGlyphs"
          >
            <animate
              attributeName="startOffset"
              :from="String(n * span)"
              :to="String((n - 1) * span)"
              :dur="span / 43 + 's'"
              repeatCount="indefinite"
            />
            <tspan fill="var(--led)" font-style="italic">39</tspan>
            <tspan fill="#ffc964">/</tspan>
            {{ title }}
            <tspan fill="var(--led)">／</tspan>
            {{ headline }}
            <tspan fill="#ffda78">·</tspan>
            第 {{ turn }} 回合
          </textPath>
        </text>
      </g>
      <text v-else>
        <textPath href="#crown-baseline" startOffset="50%" text-anchor="middle">
          <tspan fill="var(--led)">39 /</tspan>
          第 {{ turn }} 回合
        </textPath>
      </text>
      <path d="M296 15h416v80H296Z" fill="url(#pixels)" />
      <path d="M296 15h416v80H296Z" fill="url(#crown-glass)" />
      <use href="#crown-lights" />
      <use href="#crown-lights" transform="translate(1008 0) scale(-1 1)" />
    </g>
  </svg>
</template>
<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue';
import { arenaClock } from '../arena39/clock';
import type { Broadcast } from './broadcast';

const props = defineProps<{
  player: string;
  enemy: string;
  turn: number;
  report?: Broadcast;
  still: boolean;
  covered: boolean;
}>();
const title = computed(() => props.player + '  VS  ' + props.enemy);
const headline = computed(() => props.report?.headline || '天海学园');
const span = computed(() =>
  Math.max(
    430,
    Array.from(title.value + headline.value).reduce((sum, c) => sum + (c.charCodeAt(0) > 255 ? 20 : 11), 250),
  ),
);
const screen = ref<SVGSVGElement>();
watchEffect(() => {
  const el = screen.value;
  if (!el) return;
  if (arenaClock.paused.value || props.covered || props.still) el.pauseAnimations();
  else el.unpauseAnimations();
});
</script>
<style>
.crown-display {
  --led: #57f8ff;
  pointer-events: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.crown-display[data-tone='gold'] {
  --led: #ffd25c;
}
.crown-display[data-tone='rose'] {
  --led: #ff7796;
}
.crown-display text {
  fill: #f1fcff;
  font:
    900 17px/1 'Bahnschrift',
    'Microsoft YaHei UI',
    sans-serif;
  letter-spacing: 0.8px;
  white-space: pre;
}
</style>
