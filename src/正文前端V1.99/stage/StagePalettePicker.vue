<script lang="ts">
import type { StagePalette } from '../modules/narrative-palette';

// Samples keep their own colours when the surrounding stage changes.
export const paletteInfo = {
  original: { name: '深海原色', short: '深海', colors: ['#07133d', '#104bff', '#70f6ff', '#ffe75b'] },
  red: { name: 'P5R 红黑', short: '红黑', colors: ['#0a070b', '#ea0026', '#fffaf5', '#fe2445'] },
  sky: { name: 'BA 蓝白', short: '蓝白', colors: ['#f7fcff', '#80dcff', '#218acb', '#ffde6b'] },
  cobalt: { name: '晴日钴蓝', short: '钴蓝', colors: ['#1253ae', '#2685ff', '#88ffff', '#ffe758'] },
  mint: { name: '薄荷海盐', short: '薄荷', colors: ['#effff9', '#4ae0c9', '#087e80', '#ffd467'] },
  peach: { name: '暖杏珊瑚', short: '暖杏', colors: ['#fff6e6', '#ff9161', '#c53552', '#ffe396'] },
} as const satisfies Record<StagePalette, { name: string; short: string; colors: readonly string[] }>;
</script>

<script setup lang="ts">
import { inject, onMounted, ref } from 'vue';
import { defaultStagePalette, stagePaletteIds, stagePaletteKey } from '../modules/narrative-palette';

defineEmits<{ back: [] }>();
const { current, select } = inject(stagePaletteKey)!;
const grid = ref<HTMLElement>();

onMounted(() => grid.value?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true }));

function navigate(event: KeyboardEvent) {
  const shifts: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
  const shift = shifts[event.key];
  if (!shift || !grid.value) return;
  event.preventDefault();
  const keys = Array.from(grid.value.querySelectorAll('button'));
  const at = keys.indexOf(event.target as HTMLButtonElement);
  keys[(at + shift + keys.length) % keys.length].focus({ preventScroll: true });
}
</script>

<template>
  <section class="palette-sheet" role="dialog" aria-label="舞台配色">
    <svg class="palette-jacket" viewBox="0 0 380 254" preserveAspectRatio="none" aria-hidden="true">
      <path d="M12 13 361 0 380 20 373 237 354 253 8 248 0 206Z" fill="#020b24"/>
      <path d="M-6 45 23 3 375 9 370 228 354 249 4 239Z" fill="var(--sheet-glow)"/>
      <path d="M4 53 355 12 372 18 365 234 346 243 10 240Z" fill="#071538"/>
      <path d="M8 20 278 11 225 39 1 54ZM347 17 371 22 367 173 337 92Z" fill="var(--sheet-blue)" />
      <path d="M-6 47 38 4 139 10 326 0 379 18 365 54C276 36 155 88 2 57Z" fill="#030824"/>
      <path d="M-8 52 30 12 0 13 165 5 138 16 347 5 370 16 357 50C252 28 144 84 0 54Z" fill="var(--sheet-blue)"/>
      <path d="M75 55 197 9 165 36 236 9 174 52Z" fill="white" opacity=".16"/>
      <path d="M156 55 224 18 201 38 247 19ZM-2 43 23 19 14 41Z" fill="var(--sheet-glow)"/>
      <path d="M0 51C131 76 295 15 379 51C250 31 177 90 0 58Z" fill="var(--sheet-glow)"/>
      <path d="M0 51Q88 65 172 50L53 60ZM278 5 300 2 277 12ZM297 13 317 0 301 12Z" fill="white"/>
      <path d="M12 69H364M15 234H361" stroke="#ecf7ff" stroke-dasharray="7 5" stroke-width="5"/>
      <path d="M-5 239 107 236 57 247ZM263 245 360 235 340 246Z" fill="var(--sheet-blue)"/>
      <path d="M354 248 382 222 374 240 360 251ZM22 4 68 0 42 8Z" fill="#ffea65"/>
    </svg>
    <header>
      <svg class="palette-brush" viewBox="0 0 54 50" aria-hidden="true">
        <path d="M2 31Q1 15 14 7Q31-5 45 12Q56 29 39 36Q29 37 30 43Q12 52 2 31Z" fill="white" stroke="#07143d" stroke-width="3"/>
        <circle cx="12" cy="24" r="4" fill="#126bdf"/><circle cx="20" cy="13" r="4" fill="#ff4366"/>
        <circle cx="31" cy="11" r="4" fill="#ffcf29"/><circle cx="40" cy="20" r="4" fill="#1dd3b6"/>
        <path d="M11 42Q18 42 17 34T26 28L47 3Q54 0 51 8L31 31Q31 43 11 42Z" fill="#081239"/>
        <path d="M22 33Q30 30 26 36L18 40Z" fill="#54efff"/>
      </svg>
      <strong>舞台配色</strong>
      <button type="button" class="palette-back" aria-label="返回场记板设置" @click="$emit('back')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
          <path d="m10 4-7 7 7 7M4 11h11q7 0 6 9"/>
        </svg>返回
      </button>
    </header>
    <div ref="grid" class="palette-grid" role="group" aria-label="选择舞台配色" @keydown.stop="navigate" @keydown.esc.prevent="$emit('back')">
      <button
        v-for="(id, index) in stagePaletteIds"
        :key="id"
        type="button"
        class="palette-sample"
        :aria-label="paletteInfo[id].name + (id === defaultStagePalette ? '，默认' : '')"
        :aria-pressed="id === current"
        :style="{
          '--sample-base': paletteInfo[id].colors[0],
          '--sample-wave': paletteInfo[id].colors[1],
          '--sample-edge': paletteInfo[id].colors[2],
          '--sample-flash': paletteInfo[id].colors[3],
        }"
        @click="select(id)"
      >
        <svg class="palette-swatch" viewBox="0 0 112 76" preserveAspectRatio="none" aria-hidden="true">
          <path d="M8 1H112L104 75H0Z" fill="var(--sample-border)" />
          <path d="M10 4H109L102 72H3Z" fill="var(--sample-base)"/>
          <path d="M9 4H107L70 40 37 15Z" fill="var(--sample-wave)"/>
          <path d="M30 4H74L14 20ZM50 25 89 5 76 18Z" fill="white" opacity=".43"/>
          <path d="M6 38C37 19 48 52 106 13L103 45 6 53Z" fill="var(--sample-wave)"/>
          <path d="M5 47C37 14 61 63 107 12L106 23C55 62 42 24 5 52Z" fill="var(--sample-edge)"/>
          <path d="M6 49C35 20 50 53 86 35C50 57 31 25 6 53Z" fill="white"/>
          <path d="M51 11 54 22 65 23 54 26 49 36 48 26 40 25 48 21Z" fill="var(--sample-flash)"/>
          <path d="M5 52 104 43 101 72H3Z" fill="var(--sample-caption)"/>
          <path d="M9 7 46 4 36 29 7 32Z" fill="#071534"/>
          <g v-if="id === current">
            <path d="M85 2H111L109 25 95 31 80 23Z" fill="#071333"/>
            <path d="m89 15 6 5 10-12" fill="none" stroke="#fff167" stroke-width="4"/>
          </g>
        </svg>
        <i aria-hidden="true">0{{ index+1 }}</i>
        <small v-if="id === defaultStagePalette">默认</small>
        <span>{{ paletteInfo[id].name }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.palette-sheet {
  --sheet-blue: var(--p-strong, #1048ee);
  --sheet-glow: var(--p-ice, #55f7ff);
  position: absolute;
  z-index: 5;
  right: 0;
  top: calc(100% + .6em);
  width: min(390px, max(330px, 28cqw), 92cqw);
  height: clamp(214px, min(32cqh, 20cqw), 267px);
  filter: drop-shadow(2px 6px 0 #02091b73) drop-shadow(0 6px 14px #04163b3b);
  isolation: isolate;
  color: white;
  font: 900 clamp(13px, 1.1cqw, 16px)/1 var(--tide-face);
}
:global(.amami-stage:has([data-shot='two']) .stage-slate .palette-sheet) {
  right: calc(50cqw - var(--slate-right));
  translate: 50% 0;
}
.palette-jacket, .palette-swatch {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
  overflow: visible;
}
.palette-sheet header {
  height: 24%;
  padding: 0 5%;
  display: flex;
  align-items: center;
  gap: .56em;
}
.palette-brush { width: 2.45em; height: 2.45em; rotate: -7deg; }
.palette-sheet strong {
  font-size: 1.48em;
  transform: skew(-8deg) rotate(-3deg);
  text-shadow: 2px 2px #041b56;
}
.palette-sheet .palette-back {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .36em;
  font-size: .92em;
  font-weight: 950;
  padding: .55em 1.06em;
  margin-left: auto;
  color: #081636;
  background: #fcffff;
  box-shadow: inset 0 -3px #86deff;
  clip-path: polygon(10% 0,100% 0,90% 100%,0 100%);
  transform: rotate(-3deg);
}
.palette-back svg { width: 1.14em; height: 1.14em; }
.palette-grid {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  grid-template-rows: repeat(2,minmax(0,1fr));
  gap: .42em;
  position: absolute;
  inset: 29.5% 5% 9% 5.4%;
}
.palette-grid .palette-sample {
  --sample-border: #7493bf;
  --sample-caption: #11234a;
  position: relative;
  isolation: isolate;
  font-size: .95em;
  font-weight: 950;
  color: white;
}
.palette-grid .palette-sample[aria-pressed=true] {
  --sample-border: #ffec65;
  --sample-caption: #ffec65;
  color: #061441;
}
.palette-sample i,.palette-sample small,.palette-sample span {
  position: absolute;
  transform: skew(-7deg);
  pointer-events: none;
}
.palette-sample i {
  left: 13%;
  top: 11%;
  color: white;
  font: 400 1.31em/1 var(--tide-numbers);
}
.palette-sample small {
  top: 10%;
  left: 39%;
  font-size: .73em;
  background: #071534;
  color: white;
  padding: .21em .32em;
}
.palette-sample span { bottom: 9%; left: 0; width: 95%; }
.palette-sample:is(:hover,:focus-visible) { --sample-border: white; transform: translateY(-2px); }
.palette-sheet .palette-back:is(:hover,:focus-visible) { background:#fff276; }
.palette-sheet button:focus-visible { outline: 2px solid #64ffff; outline-offset: 1px; }
@media (prefers-reduced-motion: no-preference) {
  .palette-sheet { animation: unfold-palette .18s var(--tide-ease) backwards; }
  @keyframes unfold-palette { from { opacity:0; transform:translateY(-7px) scale(.97); } }
}
@container theatre (max-height: 310px) {
  .palette-sheet { top: 100%; height: min(206px, 100cqh - 63px); font-size: 12px; }
}
</style>
