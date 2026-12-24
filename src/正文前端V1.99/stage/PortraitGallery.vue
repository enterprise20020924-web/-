<template>
  <article class="gallery" :class="{ 'is-zoomed': zoom > 1, 'is-held': holding, 'is-plain': plain }" @keydown="keys">
    <div class="gallery-print" aria-hidden="true">
      <img :src="isMidnightMode ? night : day" alt="" draggable="false" />
      <svg viewBox="0 0 1200 780" fill="none" preserveAspectRatio="none">
        <path d="M0 0H1200V780H0Z" fill="#131271" opacity=".24" />
        <path d="M219 0H966L872 780H103Z" fill="var(--lining)" opacity=".96" />
        <path d="M219 0H243L126 780H103ZM946 0H968L872 780H846Z" fill="#47edff" />
        <path d="M280 780 843 0H941L547 780Z" fill="#2d92ff" opacity=".1" />
        <path d="M0 0H476L285 91 0 141ZM774 780 1200 591V780Z" fill="#062fba" />
        <path d="M0 0H199L0 104ZM981 780 1200 685V780Z" fill="#083777" />
        <path d="M0 160 202 108 51 162ZM703 780 1200 638 960 737Z" fill="#40f7ff" />
        <path d="M0 57 926 1M1023 15 907 778M0 770 1200 730" stroke="#fff" stroke-width="2" />
        <path d="M0 773 128 761 82 780H0ZM936 5 1040 0 983 12Z" fill="#ff567a" />
      </svg>
    </div>
    <svg class="gallery-emblem" viewBox="-200 -200 400 400" aria-hidden="true" fill="none" stroke="currentColor">
      <circle r="182" stroke-width=".8" />
      <circle r="173" stroke-width="3" stroke-dasharray="1 6.25" />
      <circle r="151" stroke-width="1.7" stroke-dasharray="101 8 4 42" />
      <ellipse rx="200" ry="129" transform="rotate(-33)" stroke-width=".8" />
      <path d="M-195 0H-142M195 0H142M0-195V-142M0 195V142" />
      <path d="M-5-182L0-193 5-182 0-171ZM-5 182L0 193 5 182 0 171Z" fill="currentColor" />
    </svg>
    <div
      ref="surface"
      class="loupe"
      role="group"
      aria-label="立绘，可用滚轮或双指缩放，放大后拖动查看"
      tabindex="0"
      @wheel.prevent.stop="wheel"
      @dblclick.prevent="toggleZoom"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
    >
      <DialoguePortrait
        :src="src"
        :line="line"
        :alt="name"
        class="bp-portrait-preview-image"
        :style="picture"
        draggable="false"
        @load="fitImage"
      />
    </div>
    <h3 class="gallery-name">{{ name }}</h3>
    <button class="gallery-return" type="button" aria-label="关闭立绘预览" @click="emit('close')">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3 17 17M17 3 3 17" /></svg>
      关闭
    </button>
    <div class="gallery-tools" role="group" aria-label="立绘缩放">
      <button type="button" :aria-pressed="plain" aria-label="纯色背景" title="纯色背景" @click="plain = !plain">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M2 2H18V18H2ZM2 15 8 9 11 12 14 10 18 15" />
          <circle cx="13" cy="6.3" r="1.3" />
        </svg>
      </button>
      <button type="button" aria-label="缩小立绘" :disabled="zoom <= 1" @click="scale(zoom / 1.32)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17" /></svg>
      </button>
      <button class="gallery-ratio" type="button" aria-label="恢复完整立绘" title="恢复完整立绘" @click="reset">
        {{ Math.round(zoom * 100) }}%
      </button>
      <button type="button" aria-label="放大立绘" :disabled="zoom >= 5" @click="scale(zoom * 1.32)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17M10 3V17" /></svg>
      </button>
      <button type="button" aria-label="适应画面" title="适应画面" @click="reset">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7V2H7M13 2H18V7M18 13V18H13M7 18H2V13" /></svg>
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';
import { DialoguePortrait } from './DialoguePortrait';
import type { DialogueSegment } from '../types/narrative';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import day from '../opening/admission/amami-rail.webp?asset-url';
import night from '../phone/subscreen-assets/coast-band.webp?asset-url';

defineProps<{ src: string; name: string; line?: DialogueSegment | null }>();
const emit = defineEmits<{ close: [] }>();
const { isMidnightMode } = useNarrativeChatTheme();
const surface = ref<HTMLDivElement | null>(null);
const { width, height } = observeSvgSize(surface);
const aspect = ref(1);
const zoom = ref(1);
const x = ref(0);
const y = ref(0);
const holding = ref(false);
const plain = ref(false);
const picture = computed(() => ({
  width: Math.min(width.value, height.value * aspect.value) + 'px',
  height: Math.min(height.value, width.value / aspect.value) + 'px',
  margin: 'auto',
  transform: `translate3d(${x.value}px,${y.value}px,0) scale(${zoom.value})`,
}));
function fitImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  aspect.value = image.naturalWidth / image.naturalHeight;
  reset();
}
function bound(position: number, length: number, total: number) {
  const extent = Math.max(0, (length * zoom.value - total) / 2);
  return Math.max(-extent, Math.min(extent, position));
}
function place(dx: number, dy: number) {
  const h = Math.min(height.value, width.value / aspect.value);
  x.value = bound(dx, h * aspect.value, width.value);
  y.value = bound(dy, h, height.value);
}
interface Point {
  x: number;
  y: number;
}
function scale(next: number, from: Point = { x: 0, y: 0 }, to = from) {
  const size = Math.max(1, Math.min(5, next));
  const ratio = size / zoom.value;
  zoom.value = size;
  place((x.value - from.x) * ratio + to.x, (y.value - from.y) * ratio + to.y);
}
function reset() {
  scale(1);
}
function relative(event: MouseEvent) {
  const box = surface.value!.getBoundingClientRect();
  return { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
}
function wheel(event: WheelEvent) {
  scale(zoom.value * Math.exp(-event.deltaY * (event.deltaMode === 0 ? 0.002 : 0.04)), relative(event));
}
function toggleZoom(event: MouseEvent) {
  scale(zoom.value === 1 ? 2.5 : 1, relative(event));
}
const pointers = new Map<number, Point>();
function begin(event: PointerEvent) {
  if (event.button !== 0) return;
  surface.value!.setPointerCapture(event.pointerId);
  holding.value = true;
  pointers.set(event.pointerId, relative(event));
}
function end(event: PointerEvent) {
  pointers.delete(event.pointerId);
  holding.value = pointers.size > 0;
}
function gesture() {
  const [a, b] = pointers.values();
  if (!b) return { center: a, distance: 1 };
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
  };
}
function move(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  const previous = gesture();
  pointers.set(event.pointerId, relative(event));
  const current = gesture();
  scale((zoom.value * current.distance) / previous.distance, previous.center, current.center);
}
function keys(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey) return;
  switch (event.key) {
    case '0':
      reset();
      break;
    case '-':
      scale(zoom.value / 1.32);
      break;
    case '+':
    case '=':
      scale(zoom.value * 1.32);
      break;
    case 'ArrowRight':
      place(x.value - 48, y.value);
      break;
    case 'ArrowLeft':
      place(x.value + 48, y.value);
      break;
    case 'ArrowDown':
      place(x.value, y.value - 48);
      break;
    case 'ArrowUp':
      place(x.value, y.value + 48);
      break;
    default:
      return;
  }
  event.stopPropagation();
  event.preventDefault();
}
watch([width, height], () => place(x.value, y.value));
onMounted(() => surface.value?.focus({ preventScroll: true }));
</script>

<style scoped>
.gallery {
  --lining: #eefbff;
  --blue: #033deb;
  --key: #081859;
  --cyan: #5afcff;
  container: gallery / size;
  background: var(--lining);
  isolation: isolate;
  position: absolute;
  inset: 0;
  overflow: hidden;
  color: var(--blue);
  font:
    850 16px/1 'MiSans',
    'Microsoft YaHei UI',
    sans-serif;
}
.gallery *,
.gallery *::before,
.gallery *::after {
  box-sizing: border-box;
}
.gallery-print,
.gallery-print img,
.gallery-print svg,
.loupe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.gallery-print,
.gallery-emblem {
  pointer-events: none;
  transition: opacity 0.25s;
}
.gallery-print img {
  object-fit: cover;
}
.gallery-emblem {
  width: min(85cqw, 89cqh);
  height: auto;
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  opacity: 0.34;
  z-index: 0;
}
.gallery.is-plain :is(.gallery-print, .gallery-emblem) {
  opacity: 0;
}
.loupe {
  top: 2%;
  height: 96%;
  touch-action: none;
  user-select: none;
  outline: none;
  cursor: zoom-in;
  -webkit-touch-callout: none;
}
.is-zoomed .loupe {
  cursor: grab;
}
.is-zoomed.is-held .loupe {
  cursor: grabbing;
}
.gallery .loupe .bp-portrait-preview-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  object-fit: contain;
  pointer-events: none;
  filter: drop-shadow(4px 4px 2px #0c309138);
}
.is-zoomed .loupe .bp-portrait-preview-image,
.is-plain .loupe .bp-portrait-preview-image {
  filter: none;
}
.gallery .gallery-name {
  position: absolute;
  pointer-events: none;
  margin: 0;
  left: 2%;
  top: 6%;
  max-width: 43%;
  padding: 0.25em 0.8em;
  transform: rotate(-5deg) skewX(-8deg);
  color: white;
  background: var(--key);
  box-shadow:
    0.1em 0.14em #1354f1,
    0.17em 0.18em var(--cyan);
  font:
    1000 clamp(18px, 3.7cqw, 66px)/1.18 'MiSans',
    'Microsoft YaHei UI',
    sans-serif;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.gallery button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 40px;
  min-height: 38px;
  padding: 0;
  color: #fff;
  background: transparent;
  font: inherit;
  border: none;
  border-radius: 0;
  cursor: pointer;
  transition:
    color 0.2s,
    background-color 0.2s;
}
.gallery button:hover,
.gallery button:focus-visible,
.gallery button[aria-pressed='true'] {
  color: var(--key);
  background: var(--cyan);
}
.gallery button:disabled {
  opacity: 0.45;
  pointer-events: none;
}
.gallery button svg {
  width: 20px;
  height: 20px;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
  fill: none;
}
.gallery .gallery-return {
  position: absolute;
  top: max(13px, var(--bp-safe-top, 0px));
  right: 2%;
  padding: 0 19px;
  background: var(--key);
  box-shadow: inset 0 -3px var(--cyan);
  clip-path: polygon(9px 0, 100% 0, calc(100% - 9px) 100%, 0 100%);
}
.gallery-tools {
  position: absolute;
  bottom: max(14px, var(--bp-safe-bottom, 0px));
  right: 2.5%;
  padding: 4px 10px;
  color: white;
  background: var(--key);
  border-bottom: 4px solid var(--cyan);
  transform: skewX(-7deg);
  display: flex;
  gap: 3px;
}
.gallery-tools .gallery-ratio {
  font:
    900 17px/1 'Bahnschrift',
    sans-serif;
  color: var(--cyan);
  min-width: 64px;
}
:global(.is-midnight-ui .gallery) {
  --lining: #021844;
  --blue: #71fbff;
}
@container gallery (max-width: 625px) {
  .loupe {
    top: 10%;
    height: 80%;
  }
  .gallery .gallery-name {
    top: 3%;
    left: 4%;
    max-width: 63%;
  }
  .gallery-tools {
    bottom: 2%;
    right: 50%;
    transform: translateX(50%) skewX(-7deg);
  }
  .gallery .gallery-return {
    font-size: 14px;
    padding-inline: 14px;
  }
}
@container gallery (max-height: 460px) and (min-width: 626px) {
  .gallery-tools {
    display: grid;
    padding: 4px;
    right: 3%;
    bottom: 4%;
  }
  .gallery-tools button {
    min-height: 32px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .gallery-print {
    animation: proof-print 0.38s cubic-bezier(0.12, 0.86, 0.28, 1);
  }
}
@keyframes proof-print {
  from {
    clip-path: polygon(0 0, 22% 0, 0 100%, 0 100%);
  }
  to {
    clip-path: polygon(0 0, 125% 0, 100% 100%, 0 100%);
  }
}
</style>
