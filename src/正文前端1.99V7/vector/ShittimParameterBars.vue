<template>
  <section class="shittim-parameter-panel" :class="{ 'is-collapsed': !expanded }">
    <button
      v-if="!presentation"
      type="button" class="parameter-toggle"
      :aria-controls="panelId" :aria-expanded="expanded"
      :aria-label="expanded ? '收起基础属性，查看立绘' : '展开基础属性'"
      @click="emit('toggle')"
    >
      <svg class="parameter-heading-paper" viewBox="0 0 560 42" preserveAspectRatio="none" aria-hidden="true">
        <path d="M12 0H560L550 42H0Z" fill="#1546e5"/>
        <path d="M12 0H195L163 42H0ZM490 0H560L549 42H432Z" fill="#072ba0"/>
        <path d="M15 0H202L123 5H9ZM0 41 219 37 190 42H0Z" fill="#6dfbff"/>
        <path d="M18 0 7 42H0L12 0Z" fill="#ff2d6b"/>
      </svg>
      <strong>基础属性</strong>
      <span>{{ expanded ? '收起' : '展开' }}</span>
      <svg class="parameter-chevron" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m5 15 7-7 7 7" stroke="currentColor" stroke-width="3" fill="none" />
      </svg>
    </button>
    <div v-show="expanded" :id="panelId" class="parameter-body" @mouseleave="hovered = null">
      <template v-if="stats">
        <svg v-if="presentation !== 'list'" class="shittim-parameter-svg" viewBox="-94 -94 188 188" role="img" aria-label="各项属性与资料库同项最高值的比例">
          <g stroke="#69f0ff" stroke-opacity=".43" fill="none">
            <polygon v-for="n in 4" :key="n" :points="ring(n / 4)" :stroke-width="n === 4 ? 2.1 : .9" />
            <path v-for="row in rows" :key="row.key" :d="'M0 0L' + point(row.i, 1.1)" stroke-width="1" />
          </g>
          <polygon class="plot" :points="values" stroke="#70fbff" stroke-width="2.8" fill="#2fcffa" fill-opacity=".48" />
          <g v-for="row in rows" :key="row.key" class="axis" :class="{ 'is-lit': hovered === row.i }"
            @pointerenter="hovered = row.i">
            <title>{{ row.label }} {{ row.display }} · 最高 {{ row.reference }}</title>
            <path :d="'M0 0L' + point(row.i, 1)" stroke="#ffed89" stroke-width="2" />
            <g :transform="'translate(' + point(row.i, row.ratio) + ')'">
              <circle r="11" fill="transparent" />
              <circle class="pin" r="4" stroke="#122f9d" stroke-width="2"/>
            </g>
            <path :transform="'translate(' + point(row.i, 1.09) + ')'" d="M0 -5 5 0 0 5 -5 0Z" />
          </g>
        </svg>
        <dl class="gauges">
          <div v-for="row in rows" :key="row.key" :class="{ 'is-lit': hovered === row.i }"
            :title="row.label + ' ' + row.display + ' · 资料库最高 ' + row.reference"
            @pointerenter="hovered = row.i">
            <dt><slot name="glyph" :index="row.i" />{{ row.label }}</dt>
            <dd>{{ row.display }}</dd>
            <svg v-if="!presentation" viewBox="0 0 100 5" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 0H100L98 5H0Z" fill="#06123f"/>
              <path v-if="row.ratio" :d="`M2 0H${2+row.ratio*98}L${row.ratio*98} 5H0Z`" fill="currentColor" />
            </svg>
          </div>
        </dl>
      </template>
      <p v-else class="parameter-empty">暂无基础属性情报</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import type { CharacterBattleStats } from '../character-stats';
import { characterBattleStats } from '../character-stats.compact';

const parameters = [
  { key: 'power', label: '性斗力', suffix: '' },
  { key: 'resilience', label: '忍耐力', suffix: '' },
  { key: 'charm', label: '魅力', suffix: '' },
  { key: 'luck', label: '幸运', suffix: '' },
  { key: 'evasion', label: '闪避率', suffix: '%' },
  { key: 'critical', label: '暴击率', suffix: '%' },
] as const;
const props = defineProps<{ stats: CharacterBattleStats | null; expanded: boolean; presentation?: 'list' | 'radar' }>();
const emit = defineEmits<{ toggle: [] }>();
const panelId = `shittim-parameters-${useId()}`;
const hovered = ref<number | null>(null);
const maxima = computed(() => parameters.map(({ key }) => Math.max(1, ...characterBattleStats.value.map(s => s[key]))));
const rows = computed(() => parameters.map(({ key, label, suffix }, i) => {
  const value = props.stats?.[key];
  const maximum = maxima.value[i];
  return {
    i, key, label,
    display: value === undefined ? '—' : value.toLocaleString('zh-CN') + suffix,
    ratio: Math.min(1, Math.max(0, (value ?? 0) / maximum)),
    reference: maximum.toLocaleString('zh-CN') + suffix,
  };
}));
function point(index: number, ratio: number) {
  const angle = Math.PI * index / 3;
  const radius = 78 * ratio;
  return `${radius * Math.sin(angle)},${-radius * Math.cos(angle)}`;
}
function ring(scale: number) {
  return parameters.map((_, i) => point(i, scale)).join(' ');
}
const values = computed(() => rows.value.map(row => point(row.i, row.ratio)).join(' '));
</script>

<style scoped>
.shittim-parameter-panel {
  display: grid;
  width: 100%;
  container: radar / inline-size;
  color: #fff;
}
button.parameter-toggle {
  display: flex;
  position: relative;
  z-index: 1;
  width: 100%;
  align-items: center;
  height: clamp(34px, 4.9cqh, 54px);
  gap: 8px;
  padding: 0 5%;
  background: none;
  border: none;
  color: white;
  font: inherit;
  cursor: pointer;
}
.parameter-toggle:hover { filter: brightness(1.13); }
.parameter-toggle:focus-visible { outline: 3px solid #ffe477; }
.parameter-heading-paper { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; }
.parameter-toggle strong { font-size: clamp(15px,4cqw,23px); font-weight: 900; transform: skewX(-10deg); }
.parameter-toggle span { margin-left: auto; font-size: clamp(12px,3cqw,17px); }
.parameter-chevron { width: 19px; color: #74faff; }
.is-collapsed .parameter-chevron { transform: rotate(180deg); }
.parameter-body {
  display: grid;
  align-items: center;
  grid-template-columns: 35% 1fr;
  gap: 3%;
  border-left: 3px solid #0d8bfb;
  background: #031454ee;
  padding: 6px 4% 10px 2%;
  clip-path: polygon(0 0,100% 0,100% 87%,95% 100%,0 100%);
}
.shittim-parameter-svg {
  width: 100%;
  height: clamp(109px, min(32cqw, 21cqh), 245px);
  min-height: 0;
}
.axis { fill: #aefbff; }
.axis > path:first-of-type { opacity: 0; }
.axis.is-lit { fill: #ffe865; }
.axis.is-lit > path { opacity: 1; }
.axis.is-lit .pin { r: 6px; }
.gauges { display: grid; margin: 0; grid-template-columns: 1fr 1fr; gap: clamp(3px,1.2cqh,17px) 5%; }
.gauges div {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  color: #80f7ff;
  font-size: clamp(12px, 3cqw, 18px);
  gap: 3px 0;
  line-height: 1.2;
}
.gauges dd { margin: 0; font: italic 900 1.35em/1.14 var(--num); color: #fff; }
.gauges svg { width: 100%; height: .3em; }
.gauges .is-lit { color: #ffe865; }
.gauges .is-lit dd { color: inherit; }
.parameter-empty { grid-column: 1 / -1; margin: 1em; text-align: center; }
@container radar (width < 390px) {
  .parameter-body { grid-template-columns: 32% 1fr; }
  .gauges { gap: 8px 6px; }
  .gauges div { font-size: 11px; }
}
@container radar (width < 320px) {
  .gauges div { font-size: 10px; }
  .gauges dd { font-size: 13px; }
}
@media (prefers-reduced-motion: no-preference) {
  .plot { animation: ping .55s cubic-bezier(.25,.85,.26,1.25); }
}
@keyframes ping { from { transform: scale(.15); opacity: .1; } }
</style>
