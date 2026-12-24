<template>
  <svg
    v-if="paper"
    ref="surface"
    class="p5-narration-svg"
    :viewBox="`0 0 ${w} ${h}`"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="`${uid}-stock`">
        <stop stop-color="var(--chat-fold)" />
        <stop offset=".18" stop-color="var(--story-paper)" />
        <stop offset=".84" stop-color="var(--story-paper)" />
        <stop offset="1" stop-color="var(--chat-fold)" />
      </linearGradient>
      <pattern :id="`${uid}-ink`" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-27)">
        <circle cx="2" cy="2" r="1.1" fill="var(--story-edge)"/>
      </pattern>
    </defs>
    <g v-if="w > 80 && h > 30">
      <path fill="var(--chat-edge)" :d="`M30 3 ${w-4} 2 ${w-33} ${h-2} 0 ${h} 19 29Z`"/>
      <path fill="var(--story-edge)" :d="`M14 5 ${w-17} 5 ${w-27} ${h-5} 4 ${h-1}Z`"/>
      <path
        :fill="`url(#${uid}-stock)`"
        :d="`M33 9 ${w-26} 6 ${w-41} ${h-11} 15 ${h-7}Z`"/>
      <path :fill="`url(#${uid}-ink)`" opacity=".22" :d="`M30 10 138 9 38 ${h-8} 16 ${h-7}Z`"/>
      <path fill="var(--chat-pop)" :d="`M-4 ${h+1} 15 ${h-14} ${w*.4} ${h-5} 55 ${h-3}Z`"/>
      <path fill="var(--chat-edge)" :d="`M27 6 65 6 17 ${h+3} 0 ${h-23}Z`"/>
      <path fill="var(--chat-blue)" :d="`M23 8 64 5 6 ${h-6}Z`"/>
      <path fill="var(--chat-pop)" d="M4 27 22 1 131 4 32 12Z"/>
      <g :transform="`translate(33 ${h/2}) rotate(-6) scale(${opening ? 1.1 : .9})`">
        <path d="M-37 6-15-31 35-26 15 31-33 24-24 14Z" fill="var(--chat-edge)"/>
        <path d="M-38 7-14-26 33-26 15 26-30 22Z" fill="var(--chat-pop)"/>
        <path d="M-30 3-14-23 32-30 18 21-22 22Z" fill="var(--chat-sign)"/>
        <g v-if="opening" transform="translate(1 -2)" fill="#fff" stroke="var(--chat-sign)" stroke-width="1.3">
          <path v-for="n in 6" :key="n" d="M-11-13A17 17 0 0 1 6-16L12-5H-5Z" :transform="`rotate(${n*60})`"/>
          <path fill="var(--chat-sign)" d="M-3-5H3L6 0 3 5H-3L-6 0Z"/>
        </g>
        <path v-else transform="translate(-17 -19) scale(.88)" class="narrator-mark" fill="#fff" fill-rule="evenodd" d="M20 0 24 16 40 20 24 24 20 40 16 24 0 20 16 16Z"/>
        <path fill="var(--chat-gold)" d="M16 14 28 8 10 27-1 31Z"/>
      </g>
      <g :transform="`translate(${w} 0)`">
        <path fill="var(--chat-edge)" :d="`M-23 0 2 1 -23 ${h-2} -55 ${h-6}Z`"/>
        <path fill="var(--chat-pop)" :d="`M-25 3 -19 6 -50 ${h-11} -57 ${h-11}Z`"/>
        <g :transform="`translate(-11 8) skewX(${-Math.atan(28 / h)*180/Math.PI})`">
          <path :d="`M0 1V${h-20}`" fill="none" stroke="var(--pad-face)" stroke-width="9" stroke-dasharray="6 8"/>
        </g>
        <path :transform="`translate(0 ${h})`" fill="var(--chat-blue)" d="M-135-2-24-22-5-28-29-4Z"/>
        <path :transform="`translate(0 ${h})`" fill="var(--chat-pop)" d="M-91-1 8-36-27-12Z"/>
      </g>
    </g>
  </svg>
  <svg
    v-else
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

defineProps<{ paper?: boolean; opening?: boolean }>();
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
.narrator-mark { d: var(--chat-mark); }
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
