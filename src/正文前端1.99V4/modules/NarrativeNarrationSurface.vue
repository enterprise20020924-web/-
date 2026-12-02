<template>
  <svg
    ref="surface"
    class="p5-narration-svg"
    :viewBox="`0 0 ${w} ${h}`"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <!-- Bold comic Ben-Day halftone pattern (print manga texture, zero sci-fi) -->
      <pattern
        :id="`${uid}-halftone`"
        width="10"
        height="10"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(20)"
      >
        <circle cx="4" cy="4" r="2.2" fill="var(--p5-nar-dot, rgba(22, 62, 232, 0.22))" />
      </pattern>
      <pattern
        :id="`${uid}-back-dots`"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-18)"
      >
        <circle cx="3.5" cy="3.5" r="1.7" fill="var(--p5-nar-back-dot, rgba(255, 255, 255, 0.34))" />
      </pattern>
      <linearGradient :id="`${uid}-dot-fade`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="62%" stop-color="#ffffff" stop-opacity="0" />
        <stop offset="100%" stop-color="#ffffff" stop-opacity="1" />
      </linearGradient>
      <mask :id="`${uid}-dot-mask`">
        <rect x="0" y="0" :width="w" :height="h" :fill="`url(#${uid}-dot-fade)`" />
      </mask>
      <clipPath :id="`${uid}-clip`">
        <path :d="cardPath" />
      </clipPath>
      <clipPath :id="`${uid}-back-clip`">
        <path :d="backPlatePath" />
      </clipPath>
    </defs>

    <g v-if="cardPath">
      <!-- Layer 1: Bold offset comic construction-paper backing (crimson + cyan jagged tail) -->
      <path class="p5-nar-back-ink" :d="backPlatePath" />
      <g :clip-path="`url(#${uid}-back-clip)`">
        <rect x="-12" y="-12" :width="w + 24" :height="h + 24" :fill="`url(#${uid}-back-dots)`" />
      </g>

      <!-- Layer 2: Electric cyan jagged comic burst poking out bottom-right -->
      <path class="p5-nar-jagged-ink" :d="jaggedBurstPath" />
      <path class="p5-nar-jagged-fill" :d="jaggedBurstInnerPath" />

      <!-- Layer 3: Thick pure-white comic sticker collar around the cut-paper card -->
      <path class="p5-nar-sticker-white" :d="cardPath" vector-effect="non-scaling-stroke" />

      <!-- Layer 4: Main hand-cut irregular comic caption panel with bold ink outline -->
      <path class="p5-nar-body" :d="cardPath" vector-effect="non-scaling-stroke" />

      <!-- Layer 5: Clipped manga print interior (Ben-Day halftone sweep + comic highlight slash) -->
      <g :clip-path="`url(#${uid}-clip)`">
        <rect x="0" y="0" :width="w" :height="h" :fill="`url(#${uid}-halftone)`" :mask="`url(#${uid}-dot-mask)`" />
        <path class="p5-nar-paper-slash" :d="paperSlashPath" />
        <path class="p5-nar-left-bar" :d="leftAccentBarPath" />
      </g>

      <!-- Layer 6: Top-left slanted comic masking-tape / zine tab sticker -->
      <path class="p5-nar-tape-ink" :d="tapeTabPath" />
      <path class="p5-nar-tape-fill" :d="tapeTabInnerPath" />

      <!-- Layer 7: Hand-drawn comic impact star & speed brush ticks on edges -->
      <path class="p5-nar-comic-star-ink" :d="comicStarPath" />
      <path class="p5-nar-comic-star-fill" :d="comicStarInnerPath" />
      <path class="p5-nar-speed-ticks" :d="speedTicksPath" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';

const uid = `p5-nar-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const surface = ref<SVGSVGElement | null>(null);
const { width, height } = observeSvgSize(surface);

const w = computed(() => Math.max(1, Math.round(width.value || 1)));
const h = computed(() => Math.max(1, Math.round(height.value || 1)));

function comicStar(cx: number, cy: number, outerR: number, innerR: number) {
  const pts: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 - Math.PI / 8;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)} ${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return `M ${pts.join(' L ')} Z`;
}

// Hand-cut irregular P5R polygon (subtle dynamic slant, zero 45-deg sci-fi bevels)
const cardPath = computed(() => {
  const W = w.value;
  const H = h.value;
  if (W < 40 || H < 24) return '';

  const slant = Math.min(11, Math.max(5, Math.round(H * 0.11)));
  return [
    `M ${slant} 3`,
    `L ${W - 3} 1`,
    `L ${W - slant} ${H - 3}`,
    `L 2 ${H - 1}`,
    'Z',
  ].join(' ');
});

// Counter-tilted bold crimson paper card layered behind the caption box
const backPlatePath = computed(() => {
  const W = w.value;
  const H = h.value;
  if (W < 40 || H < 24) return '';

  const slant = Math.min(11, Math.max(5, Math.round(H * 0.11)));
  return [
    `M ${slant + 5} 8`,
    `L ${W + 5} 5`,
    `L ${W - slant + 7} ${H + 6}`,
    `L 8 ${H + 4}`,
    'Z',
  ].join(' ');
});

// Electric cyan comic lightning jagged corner bursting from bottom-right
const jaggedBurstPath = computed(() => {
  const W = w.value;
  const H = h.value;
  return [
    `M ${W - 56} ${H - 4}`,
    `L ${W - 34} ${H + 11}`,
    `L ${W - 28} ${H + 1}`,
    `L ${W - 6} ${H + 12}`,
    `L ${W - 10} ${H - 6}`,
    `L ${W + 9} ${H - 14}`,
    `L ${W - 12} ${H - 22}`,
    'Z',
  ].join(' ');
});

const jaggedBurstInnerPath = computed(() => {
  const W = w.value;
  const H = h.value;
  return [
    `M ${W - 50} ${H - 3}`,
    `L ${W - 34} ${H + 7}`,
    `L ${W - 29} ${H - 1}`,
    `L ${W - 10} ${H + 8}`,
    `L ${W - 13} ${H - 7}`,
    `L ${W + 3} ${H - 14}`,
    `L ${W - 14} ${H - 20}`,
    'Z',
  ].join(' ');
});

// Comic white paper gloss slash (flat solid comic tone, no soft glass gradient)
const paperSlashPath = computed(() => {
  const W = w.value;
  const H = h.value;
  const x = Math.round(W * 0.78);
  const skew = Math.round(H * 0.36);
  return `M ${x} 0 H ${x + 34} L ${x + 34 - skew} ${H} H ${x - skew} Z M ${x + 44} 0 H ${x + 54} L ${x + 54 - skew} ${H} H ${x + 44 - skew} Z`;
});

// Bold slanted ink-and-cyan comic margin stripe along the cut left edge
const leftAccentBarPath = computed(() => {
  const H = h.value;
  const slant = Math.min(11, Math.max(5, Math.round(H * 0.11)));
  return `M ${slant} 0 L ${slant + 9} 0 L 9 ${H} L 0 ${H} Z`;
});

// Top-left slanted zine tape tab sticking diagonally over the corner
const tapeTabPath = computed(() => {
  return 'M -3 14 L 30 -7 L 48 -4 L 4 25 Z';
});

const tapeTabInnerPath = computed(() => {
  return 'M 1 14 L 30 -4 L 43 -2 L 6 21 Z';
});

// Comic 4-burst impact star on top-right corner
const comicStarPath = computed(() => {
  const W = w.value;
  return comicStar(W - 8, 5, 11.5, 4.2);
});

const comicStarInnerPath = computed(() => {
  const W = w.value;
  return comicStar(W - 8, 5, 8.2, 2.8);
});

// Sharp hand-inked comic speed ticks along lower-left outside corner
const speedTicksPath = computed(() => {
  const H = h.value;
  return [
    `M -8 ${H - 16} L 1 ${H - 21} L 0 ${H - 17} L -9 ${H - 12} Z`,
    `M -10 ${H - 8} L 0 ${H - 12} L -1 ${H - 9} L -11 ${H - 5} Z`,
  ].join(' ');
});
</script>

<style scoped>
.p5-narration-svg {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.p5-nar-back-ink {
  fill: var(--p5-nar-back, #f43252);
  stroke: var(--p5-nar-ink, #040712);
  stroke-width: 2.4;
  stroke-linejoin: miter;
  transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1), fill 160ms ease;
}

.p5-nar-jagged-ink {
  fill: var(--p5-nar-ink, #040712);
}

.p5-nar-jagged-fill {
  fill: var(--p5-nar-cyan, #24e2f8);
}

.p5-nar-sticker-white {
  fill: none;
  stroke: var(--p5-nar-collar, #ffffff);
  stroke-width: 8.5;
  stroke-linejoin: miter;
}

.p5-nar-body {
  fill: var(--p5-nar-fill, #c8ebff);
  stroke: var(--p5-nar-ink, #040712);
  stroke-width: 3;
  stroke-linejoin: miter;
}

.p5-nar-paper-slash {
  fill: var(--p5-nar-slash, rgba(255, 255, 255, 0.42));
}

.p5-nar-left-bar {
  fill: var(--p5-nar-left-bar, #163ee8);
}

.p5-nar-tape-ink {
  fill: var(--p5-nar-ink, #040712);
}

.p5-nar-tape-fill {
  fill: var(--p5-nar-tape, #24e2f8);
}

.p5-nar-comic-star-ink {
  fill: var(--p5-nar-ink, #040712);
}

.p5-nar-comic-star-fill {
  fill: var(--p5-nar-star, #f43252);
}

.p5-nar-speed-ticks {
  fill: var(--p5-nar-ink, #040712);
}
</style>
