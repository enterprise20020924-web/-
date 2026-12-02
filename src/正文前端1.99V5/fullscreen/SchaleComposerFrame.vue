<template>
  <svg
    ref="surface"
    class="bp-schale-composer-frame"
    :class="{ 'is-active': active }"
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-porcelain`" x2="0" y2="1">
        <stop stop-color="var(--console-top)" />
        <stop offset="1" stop-color="var(--console-bottom)" />
      </linearGradient>
      <linearGradient :id="`${uid}-bevel`" x2="0" y2="1">
        <stop stop-color="var(--console-shadow)" stop-opacity=".44" />
        <stop offset=".085" stop-color="var(--console-shadow)" stop-opacity="0" />
        <stop offset=".89" stop-color="var(--console-shadow)" stop-opacity="0" />
        <stop offset="1" stop-color="var(--console-shadow)" stop-opacity=".24" />
      </linearGradient>
      <clipPath :id="`${uid}-well`"><path :d="outline" /></clipPath>
    </defs>

    <path :d="outline" transform="translate(0 2)" fill="var(--console-shadow)" />
    <path :d="outline" :fill="`url(#${uid}-porcelain)`" />
    <g :clip-path="`url(#${uid}-well)`">
      <path :d="outline" :fill="`url(#${uid}-bevel)`" />
      <svg
        class="bp-schale-composer-bay"
        x="100%" y="100%" width="234" height="100%"
        viewBox="0 0 234 64" preserveAspectRatio="none" overflow="visible"
      >
        <g transform="translate(-234 -64)">
          <path d="M22 0H234V64H0Z" fill="var(--console-bay)" opacity=".17" />
          <path d="M22 0H31L9 64H0ZM137 0h26l-38 64H99Zm34 0h4l-38 64h-4Z" fill="var(--console-light)" opacity=".38" />
          <path d="M22 0 0 64" fill="none" stroke="var(--console-rim)" stroke-opacity=".64" vector-effect="non-scaling-stroke" />
        </g>
      </svg>
      <path
        :d="`M17 3.5 H${width - 10} M9 ${height - 5} H${width - 17}`"
        fill="none" stroke="var(--console-light)" stroke-linecap="round" vector-effect="non-scaling-stroke"
      />
    </g>
    <path :d="outline" fill="none" stroke="var(--console-rim)" stroke-width="1" vector-effect="non-scaling-stroke" />
    <g fill="none" stroke="var(--console-index)" stroke-linecap="round" stroke-linejoin="round">
      <path
        class="bp-schale-composer-index"
        :d="`M3 19 V13 L13 3 H32 M${width - 3} ${height - 21} v6 l-10 10 h-19`"
        stroke-width="2" vector-effect="non-scaling-stroke"
      />
      <path :d="`M17 ${height - 8} l2 -3 m3 3 2 -3 m3 3 2 -3 m3 3 2 -3`" stroke-width=".85" vector-effect="non-scaling-stroke" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';

defineProps<{ active?: boolean }>();
const uid = `bp-schale-console-${useId()}`;
const surface = ref<SVGSVGElement | null>(null);
const { width, height } = observeSvgSize(surface, { width: 700, height: 70 });
const outline = computed(() => {
  const w = width.value;
  const h = height.value;
  return `M15 1 H${w - 7} Q${w - 1} 1 ${w - 1} 7 V${h - 15}
    Q${w - 1} ${h - 13} ${w - 3} ${h - 11} L${w - 10} ${h - 4}
    Q${w - 11} ${h - 3} ${w - 14} ${h - 3} H7 Q1 ${h - 3} 1 ${h - 9}
    V15 Q1 13 3 11 L11 3 Q13 1 15 1Z`;
});
</script>

<style>
.bp-schale-composer-frame {
  --console-top: #eff7ff;
  --console-bottom: #e2f1fe;
  --console-shadow: #7299c2;
  --console-rim: #83aed4;
  --console-bay: #68a8d9;
  --console-light: #f5fdff;
  --console-index: #329ecc;
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight) .bp-schale-composer-frame {
  --console-top: #142b4d;
  --console-bottom: #0c1d36;
  --console-shadow: #020b1c;
  --console-rim: #416b98;
  --console-bay: #5387b8;
  --console-light: #476b8c;
  --console-index: #4195ba;
}
.bp-schale-composer-frame.is-active {
  --console-index: #1ce0ff;
}
.bp-schale-composer-frame.is-active .bp-schale-composer-index {
  filter: drop-shadow(0 0 2px var(--console-index));
}
@container bp-host (max-width: 450px) {
  .bp-schale-composer-bay {
    height: 55px;
  }
}
</style>
