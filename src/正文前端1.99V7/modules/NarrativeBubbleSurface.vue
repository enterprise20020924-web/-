<template>
  <svg
    ref="surface"
    :class="['p5-bubble-svg', `is-${side}`, { 'has-tail': hasTail, 'is-active': active }]"
    :viewBox="`0 0 ${w} ${h}`"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <g v-if="paperPath" class="paper-balloon" :transform="side === 'right' ? `translate(${w}, 0) scale(-1, 1)` : undefined">
      <defs>
        <linearGradient :id="`${uid}-stock`" x1="0" y1=".3" x2=".3" y2="1">
          <stop stop-color="var(--chat-card)"/>
          <stop offset=".8" stop-color="var(--chat-card)"/>
          <stop offset="1" stop-color="var(--chat-fold)"/>
        </linearGradient>
        <clipPath :id="`${uid}-trim`">
          <path :d="paperPath" />
        </clipPath>
        <pattern :id="`${uid}-screen`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <circle cx="2" cy="2" r="1.2" fill="var(--chat-stamp)"/>
        </pattern>
        <linearGradient :id="`${uid}-fade`">
          <stop stop-color="#fff" stop-opacity="0"/>
          <stop offset="1" stop-color="#fff"/>
        </linearGradient>
        <mask :id="`${uid}-ink`">
          <rect :x="w-131" y="0" width="130" :height="h" :fill="`url(#${uid}-fade)`" />
        </mask>
      </defs>
      <path :d="`M${joined ? -12 : 20} 15 ${w+3} 0 ${w-26} ${h-3} ${joined ? 4 : 34} ${h+1}Z`" fill="var(--chat-edge)"/>
      <path :d="`M${joined ? -12 : 21} 44 ${w-6} 21 ${w-28} ${h-1} Q${w*.56} ${h-9} ${joined ? 6 : 32} ${h+5}Z`" fill="var(--chat-flash)"/>
      <path :d="paperPath" fill="var(--chat-edge)" stroke="var(--chat-edge)" stroke-width="8" stroke-linejoin="miter"/>
      <path :d="paperPath" :fill="`url(#${uid}-stock)`" stroke="var(--chat-rule)" stroke-width="2.3"/>
      <g :clip-path="`url(#${uid}-trim)`">
        <path :d="`M${w-152} ${h} ${w-51} 0H${w}V${h}Z`" fill="var(--chat-fold)" opacity=".38"/>
        <path :d="`M${w-131} 0H${w}V${h}H${w-131}Z`" :mask="`url(#${uid}-ink)`" :fill="`url(#${uid}-screen)`" opacity=".26"/>
        <path :d="joined ? 'M-15 6 134 7 20 15 -14 36Z' : `M2 15 35 7 ${w*.73} 2 30 12 17 37Z`" fill="var(--chat-flash)" opacity=".48"/>
      </g>
      <g :transform="`translate(${w}, ${h})`">
        <path d="M-158-5Q-71-15-3-44L-25-4Z" fill="var(--chat-edge)"/>
        <path d="M-151-4Q-60-18 4-46L-23-18-11-24-30-4Z" fill="var(--chat-flash)"/>
        <path d="M-80-5Q-34-12 4-46L-24-13-9-19-27-3Z" fill="var(--chat-blue)"/>
        <path d="M-140-4Q-61-12-24-25Q-54-9-97-4Z" fill="#fff" opacity=".78"/>
      </g>
      <g v-if="hasTail" :transform="`translate(${w-40} 9)`">
        <path transform="scale(.68)" class="chat-imprint" fill="var(--chat-stamp)" fill-rule="evenodd" d="M20 0 24 16 40 20 24 24 20 40 16 24 0 20 16 16Z"/>
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';

const props = withDefaults(
  defineProps<{
    side?: 'left' | 'right' | 'center';
    hasTail?: boolean;
    active?: boolean;
  }>(),
  { side: 'left', hasTail: false, active: false },
);

const uid = `p5-bub-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const surface = ref<SVGSVGElement | null>(null);
const { width, height } = observeSvgSize(surface);

const w = computed(() => Math.max(1, Math.round(width.value || 1)));
const h = computed(() => Math.max(1, Math.round(height.value || 1)));

const joined = computed(() => props.hasTail && props.side !== 'center');
const paperPath = computed(() => {
  const W = w.value;
  const H = h.value;
  if (W < 40 || H < 24) return '';
  // 首句整段纸面压在头像后面，长句的下沿从框侧斜收回来。
  const seam = joined.value ? `Q5 ${H-4} 0 ${H-16} L-22 38` : 'L14 51 14 22';
  return `M${joined.value ? -17 : 27} 8 Q${W*.67} 12 ${W-7} 4 L${W-24} ${H-38}
    Q${W-25} ${H-18} ${W-64} ${H-13} Q${W*.42} ${H-15} 29 ${H-6} ${seam} Z`;
});

</script>

<style scoped>
.p5-bubble-svg {
  position: absolute;
  z-index: -1;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.chat-imprint { d: var(--chat-mark); }
</style>
