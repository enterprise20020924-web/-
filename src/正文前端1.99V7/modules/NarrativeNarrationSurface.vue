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
  <svg v-else class="radio-quill" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <g v-if="opening">
      <circle cx="16" cy="16" r="12" stroke="currentColor" stroke-width="1.4" stroke-dasharray="13 3 2 2" />
      <path d="M16 1 19 13 29 16 19 19 16 31 13 19 3 16 13 13Z" fill="currentColor" />
      <circle cx="16" cy="16" r="2.2" fill="var(--msg-face)"/>
    </g>
    <path v-else d="M16 3 19 13 28 16 19 19 16 29 13 19 4 16 13 13Z" fill="currentColor" />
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
</style>
