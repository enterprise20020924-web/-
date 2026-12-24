<template>
  <figure class="a39-strip" aria-label="各回合快感峰值">
    <svg viewBox="0 0 500 68" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 7H500M0 34H500M0 61H500" stroke="currentColor" opacity=".46" stroke-width=".9" stroke-dasharray="4 4" fill="none" />
      <path v-if="mark !== undefined" :d="'M' + mark + ' 0V68'" stroke="#ffce66" stroke-width="15" opacity=".5" />
      <g v-for="trace in lines" :key="trace.side" :stroke="trace.color">
        <polyline
          class="a39-trail"
          :points="trace.vertices"
          fill="none"
          vector-effect="non-scaling-stroke"
          stroke-width="2.4"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
        <path v-if="trace.point" :d="'M' + trace.point + 'l4 4-4 4-4-4Z'" fill="#fff5e8" stroke-width="2" />
      </g>
    </svg>
    <figcaption>
      <span>开场</span
      ><strong v-if="sample">第 {{ sample.turn }} 回合 {{ sample.player }}% / {{ sample.enemy }}%</strong
      ><span>终局</span>
    </figcaption>
  </figure>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { MatchReport } from './record';
const props = defineProps<{ record: MatchReport; turn?: number }>();
const x = (turn: number) => 5 + (490 * turn) / Math.max(props.record.turn, 1);
const y = (pressure: number) => 61 - 0.54 * pressure;
const sample = computed(() => props.record.pressure.find(mark => mark.turn === props.turn));
const mark = computed(() => (sample.value ? x(sample.value.turn) : undefined));
const lines = computed(() =>
  (['player', 'enemy'] as const).map(side => ({
    side,
    color: side === 'player' ? 'var(--trace-player)' : 'var(--trace-enemy)',
    vertices: props.record.pressure.map(p => x(p.turn) + ',' + y(p[side])).join(' '),
    point: sample.value ? mark.value + ',' + (y(sample.value[side]) - 4) : '',
  })),
);
</script>
<style>
.a39-strip {
  flex: none;
  color: var(--trace-note);
  font-size: max(0.73em, 11px);
  font-variant-numeric: tabular-nums;
}
.a39-strip svg {
  display: block;
  width: 100%;
  height: clamp(48px, 7.84cqh, 99px);
  overflow: visible;
}
.a39-strip figcaption {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.a39-trail {
  animation: a39-chronicle-in 0.52s 0.18s ease-out backwards;
}
@keyframes a39-chronicle-in {
  from {
    clip-path: inset(-5px 100% -5px -5px);
  }
  to {
    clip-path: inset(-5px);
  }
}
@container battle-viewport (height < 615px) or (width < 650px) {
  .a39-strip {
    display: none;
  }
}
@container battle-viewport (615px <= height < 780px) {
  .a39-report-scroll:has(.a39-strip) {
    gap: 1em;
  }
}
</style>
