<template>
  <svg ref="chart" class="mo-radar-chart" :class="{ 'is-night': night }" viewBox="0 0 220 176"
    role="img" :aria-labelledby="uid + '-title'">
    <title :id="uid + '-title'">能力六维，{{ readings.map(r => r.label + ' ' + r.display).join('，') }}</title>
    <defs>
      <radialGradient :id="uid + '-halo'">
        <stop :stop-color="night ? '#2CE8FF' : '#1898FF'" :stop-opacity="night ? .16 : .10" />
        <stop offset="1" :stop-color="night ? '#2CE8FF' : '#1898FF'" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="uid + '-data'" x1="0" y1="0" x2="1" y2="1">
        <stop :stop-color="night ? '#2CE8FF' : '#1286F5'" :stop-opacity="night ? .38 : .34" />
        <stop offset="1" :stop-color="night ? '#1C6CF0' : '#24E2F8'" :stop-opacity="night ? .46 : .44" />
      </linearGradient>
    </defs>
    <circle cx="110" cy="90" r="52" :fill="'url(#' + uid + '-halo)'" />
    <g fill="none" stroke="var(--radar-grid)">
      <polygon v-for="ring in rings" :key="ring.ratio" :points="ring.points" :stroke-width="ring.ratio === 1 ? 1.1 : .8"
        :stroke-dasharray="ring.ratio === 1 ? undefined : '2.4 2.4'" />
      <line v-for="axis in axes" :key="axis.name" x1="110" y1="90" :x2="axis.tip.x" :y2="axis.tip.y" stroke-width=".75" />
    </g>
    <path d="m110 86 1.1 2.9L114 90l-2.9 1.1L110 94l-1.1-2.9L106 90l2.9-1.1Z" fill="var(--radar-edge)" />
    <polygon :points="outline" :fill="'url(#' + uid + '-data)'" stroke="var(--radar-edge)" stroke-width="2" stroke-linejoin="round" />
    <g v-for="r in readings" :key="r.name">
      <circle :cx="r.point.x" :cy="r.point.y" r="4.2" fill="var(--radar-edge)" opacity=".34" />
      <circle :cx="r.point.x" :cy="r.point.y" r="2.4" fill="#fff" stroke="var(--radar-edge)" stroke-width="1.3" />
    </g>
    <g v-for="r in readings" :key="r.label" :text-anchor="r.anchor" :transform="labelTransform(r)">
      <text class="mo-radar-name" :x="r.x" :y="r.y">{{ r.name }}</text>
      <text class="mo-radar-value" :x="r.x" :y="r.y + 14" :textLength="r.textLength" lengthAdjust="spacingAndGlyphs">{{ r.display }}</text>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import type { ShittimPersonalInfoParam } from '../../../../personal-info-bridge';

const props = defineProps<{ params: ShittimPersonalInfoParam[]; night?: boolean }>();
const uid = 'mo-radar-' + useId();
const chart = ref<SVGSVGElement>();
const labelScale = ref(1);

function pointOnAxis(index: number, ratio: number) {
  const angle = (-90 + index * 60) * Math.PI / 180;
  return { x: 110 + 48 * ratio * Math.cos(angle), y: 90 + 48 * ratio * Math.sin(angle) };
}
function pointsAttribute(points: { x: number; y: number }[]) {
  return points.map(p => p.x.toFixed(2) + ',' + p.y.toFixed(2)).join(' ');
}
const axes = [
  { name: '性斗', x: 110, y: 15, anchor: 'middle' },
  { name: '忍耐', x: 162, y: 54, anchor: 'start' },
  { name: '魅力', x: 162, y: 114, anchor: 'start' },
  { name: '幸运', x: 110, y: 153, anchor: 'middle' },
  { name: '闪避', x: 58, y: 114, anchor: 'end' },
  { name: '暴击', x: 58, y: 54, anchor: 'end' },
].map((axis, i) => ({ ...axis, tip: pointOnAxis(i, 1) }));
const rings = [1, .66, .33].map(ratio => ({
  ratio, points: pointsAttribute(axes.map((_, i) => pointOnAxis(i, ratio))),
}));
const readings = computed(() => axes.map((axis, i) => {
  const param = props.params[i];
  const fraction = (param?.value ?? 0) / Math.max(1, param?.max ?? 1);
  const ratio = .22 + .78 * Math.min(1, Math.max(0, fraction));
  const display = param?.display || '—';
  const maxTextWidth = (axis.anchor === 'middle' ? 104 : 56) / labelScale.value;
  return {
    ...axis, label: param?.label || axis.name, display, point: pointOnAxis(i, ratio),
    textLength: display.length * 8 > maxTextWidth ? maxTextWidth : undefined,
  };
}));
const outline = computed(() => pointsAttribute(readings.value.map(r => r.point)));

// Narrow Bento cards shrink the plot while keeping each pair of labels at reading size.
useResizeObserver(chart, ([entry]) => {
  const { width, height } = entry.contentRect;
  if (width && height) labelScale.value = 1 / Math.min(1, width / 220, height / 176);
});
function labelTransform(axis: { x: number; y: number }) {
  const pivotY = axis.y + 7;
  return 'translate(' + axis.x + ' ' + pivotY + ') scale(' + labelScale.value + ') translate(' + -axis.x + ' ' + -pivotY + ')';
}
</script>

<style scoped>
.mo-radar-chart {
  --radar-grid: rgba(16, 92, 188, .28);
  --radar-edge: #0a66e0;
  display: block;
  width: 100%;
  height: auto;
  min-height: 148px;
  max-width: 260px;
  aspect-ratio: 220 / 176;
  margin: auto;
}
.mo-radar-chart.is-night {
  --radar-grid: rgba(128, 208, 255, .32);
  --radar-edge: #56f4ff;
}
.mo-radar-name { fill: var(--mo-ink-sub); font-size: 11.5px; font-weight: 800; }
.mo-radar-value { fill: var(--mo-ink); font: 900 13px var(--sk-display, sans-serif); font-variant-numeric: tabular-nums; }
</style>
