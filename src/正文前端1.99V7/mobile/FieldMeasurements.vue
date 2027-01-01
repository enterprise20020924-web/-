<template>
  <div class="measurements">
    <section class="gauge-card" aria-label="当前数值">
      <div v-for="meter in overview.gauges" :key="meter.kind" :class="['gauge', meter.tone]">
        <div class="meter-title"><FieldBookMark :kind="meter.kind"/>{{ meter.name }}</div>
        <b><span>{{ meter.primaryText }}</span><small v-if="meter.secondaryText">/ {{ meter.secondaryText }}</small></b>
        <i aria-hidden="true"><em :style="{ width: fraction(meter) * 100 + '%' }"/></i>
      </div>
    </section>
    <section class="matrix" aria-label="基础属性">
      <svg class="radar" viewBox="-70 -70 140 140" fill="none" aria-hidden="true">
        <g v-once>
          <circle r="66.5" stroke="currentColor" stroke-width="2.8" stroke-dasharray=".85 4.95"/>
          <circle r="62.5" stroke="currentColor" stroke-dasharray="50 5 2 8.45" opacity=".92"/>
          <circle r="59.5" stroke="currentColor" stroke-width=".6" opacity=".52"/>
          <polygon :points="outline" fill="var(--web)" />
          <polygon v-for="r in [1,.75,.5,.25]" :key="r" :points="outline" :transform="'scale(' + r + ')'"
            :stroke-width="1 / r" stroke="currentColor" :stroke-opacity="r === 1 ? .9 : .58"/>
          <g v-for="i in 6" :key="i" :transform="'rotate(' + (i - 1) * 60 + ')'">
            <path d="M0 0V-54" stroke="currentColor" stroke-dasharray="2 2" opacity=".75"/>
            <path d="M0-68 3-63 0-58-3-63Z" fill="var(--trim)"/>
          </g>
        </g>
        <polygon :points="vertices.join(' ')" fill="#3cabe96b" stroke="var(--line)" stroke-linejoin="round" stroke-width="2"/>
        <circle v-for="(point, i) in vertices" :key="i" :cx="point[0]" :cy="point[1]" r="3" fill="#ffdea0" stroke="#96642e" stroke-width="1.2"/>
        <path d="M0-6 1.5-1.5 6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5Z" fill="var(--hh-accent)"/>
      </svg>
      <dl>
        <div v-for="(stat, i) in overview.sixParams" :key="stat.label">
          <dt><FieldBookMark :kind="marks[i]"/>{{ stat.label }}</dt>
          <dd>{{ stat.display }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { TacticalOverview } from '../fullscreen/tactical-overview-data';
import FieldBookMark from './FieldBookMark.vue';

const props = defineProps<{ overview: TacticalOverview }>();
const marks = ['blade', 'guard', 'flower', 'luck', 'wing', 'sight'];
function fraction(item: { value: number; max: number }) {
  return Math.min(1, Math.max(0, item.value / Math.max(1, item.max)));
}
function point(index: number, ratio: number) {
  const a = Math.PI * index / 3;
  return [54 * ratio * Math.sin(a), -54 * ratio * Math.cos(a)];
}
const outline = Array.from({ length: 6 }, (_, i) => point(i, 1)).join(' ');
const vertices = computed(() => {
  const values = props.overview.sixParams.map(fraction);
  const peak = Math.max(.01, ...values);
  return values.map((value, i) => point(i, value / peak));
});
</script>

<style scoped>
.measurements {
  grid-area: metrics; min-width: 0; position: relative; isolation: isolate;
  background: linear-gradient(128deg, var(--sheen) 0 22%, transparent 22.3% 78%, var(--sheen) 78.3%), var(--hh-paper);
  border: 1px solid var(--paper-edge); border-top: 0; border-radius: 0 0 6px 6px;
  box-shadow: 0 3px 7px #11284512; container: measures / inline-size;
}
.gauge-card { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); padding: var(--meter-gap) 0 0; }
.gauge {
  --bar: #df9e37; --tip: #ffcd61; --sign: var(--hh-accent);
  display: grid; grid-template-rows: auto 1fr 6px; gap: 2px; padding: 0 10px; min-width: 0;
  text-align: left; border-inline-end: 1px solid var(--tracing);
}
.gauge:last-child { border: 0; }
.gauge.pink { --bar: #d36991; --tip: #fa94b3; --sign: var(--pink-ink); }
.gauge.electric { --bar: #398ec8; --tip: #77ccf6; --sign: var(--hh-blue); }
.meter-title, .gauge b { display: flex; gap: 4px; min-width: 0; }
.meter-title { align-items: center; font: 680 13px/1.24 var(--hh-face); color: var(--hh-detail); }
.meter-title .book-mark { width: 16px; height: 16px; color: var(--sign); fill: color-mix(in srgb,var(--sign) 12%,transparent); }
.gauge b { align-items: baseline; flex-wrap: wrap; font: 700 19px/1.24 var(--book-num); font-variant-numeric: tabular-nums; }
.gauge small { font: 600 12px/1.2 var(--book-num); color: var(--hh-detail); }
.gauge i {
  display: block; border-radius: 1px 3px 1px 1px; background: var(--meter-track); margin-top: 0;
  transform: skew(-19deg); overflow: hidden; box-shadow: inset 0 1px 2px #001a3919; position: relative;
}
.gauge em { display: block; height: 100%; background: linear-gradient(90deg,var(--bar),var(--tip)); }
.gauge i::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg,#fff5 0 1px,transparent 1px 20%); }
.matrix {
  display: grid; grid-template-columns: 30% minmax(0,1fr); padding: 0 11px 4px 6px; align-items: center;
  gap: 8px; position: relative; min-height: var(--matrix-height); margin-top: var(--meter-gap);
}
.matrix::before {
  content: ''; position: absolute; inset: 0 10px auto; height: 1px;
  background: linear-gradient(90deg,transparent,var(--tracing) 5% 95%,transparent);
}
.radar { width: 100%; justify-self: center; max-height: calc(var(--matrix-height) - 7px); color: var(--hh-orbit); }
.matrix dl {
  display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 0 12px;
  padding: 5px 0 0; margin: 0; min-width: 0;
}
.matrix dl > div {
  display: flex; align-items: center; justify-content: space-between; gap: 3px; flex-wrap: wrap;
  min-height: calc((var(--matrix-height) - 18px) / 3); padding: 4px 0;
}
.matrix dl > div:nth-last-child(n+3) { border-bottom: 1px dashed var(--tracing); }
.matrix dt, .matrix dd { margin: 0; }
.matrix dt { display: inline-flex; align-items: center; gap: 4px; font: 600 13px/1.3 var(--hh-face); color: var(--hh-detail); }
.matrix dt .book-mark { width: 15px; height: 15px; color: var(--hh-blue); }
.matrix dd { margin-inline-start: auto; font: 700 17px/1.2 var(--book-num); color: var(--hh-ink); font-variant-numeric: tabular-nums; }
@container measures (max-width: 356px) {
  .gauge { padding-inline: 8px; }
  .gauge b { font-size: 17px; gap: 3px; }
  .gauge small { font-size: 11.5px; }
  .matrix { grid-template-columns: 29% minmax(0,1fr); gap: 6px; padding-inline: 5px 9px; }
  .matrix dl { column-gap: 9px; }
  .matrix dt { font-size: 12.5px; }
  .matrix dd { font-size: 16px; }
  .matrix dt .book-mark { display: none; }
}
@container measures (min-width: 430px) {
  .gauge { padding-inline: 14px; }
  .matrix { padding-inline: 9px 14px; gap: 13px; }
  .matrix dl { column-gap: 16px; }
  .matrix dt { font-size: 14px; }
  .matrix dd { font-size: 18px; }
}
</style>
