<script setup lang="ts">
import { computed } from 'vue';
import type { Character } from '../types';
import type { Side } from './stage-types';
import { avatarStyle, type Subject } from './framing';
import ArenaIcon from './ArenaIcon.vue';
import SteelSeal from './SteelSeal.vue';
import { bossState } from '../bossSystem';
import { accrual } from '../encounterRules';
const props = defineProps<{
  side: Side;
  stellar: boolean;
  actor: Subject;
  unit: Character;
  bound: number;
  cost?: number;
  damage?: number;
  potential?: number;
}>();
defineEmits<{ details: [] }>();
const format = (n: number) => Math.round(n);
const level = computed(() => props.unit.stats.currentPleasure / props.unit.stats.maxPleasure);
const debt = computed(() => {
  if (props.side !== 'player' || bossState.bossId !== 'heisaki') return 0;
  const total = bossState.heisakiDebt + Math.max(0, (props.cost ?? 0) - props.unit.stats.currentEndurance);
  return Math.min(100, (100 * (total + accrual(total))) / Math.max(1, props.unit.stats.maxPleasure));
});
function readMeter(label: string, kind: string, raw: number, max: number, delta: number) {
  const fraction = (x: number) => Math.min(100, Math.max(0, (x * 100) / Math.max(1, max)));
  const value = fraction(raw),
    future = fraction(raw + delta);
  const extra = kind === 'ple' && props.potential ? Math.max(0, fraction(raw + props.potential) - future) : 0;
  const compact = String(format(raw)).length + String(format(max)).length > 7;
  return {
    label,
    kind,
    raw,
    max,
    value,
    compact,
    change: Math.abs(value - future),
    start: Math.min(value, future),
    extra,
  };
}
const meters = computed(() => {
  const stats = props.unit.stats;
  return [
    readMeter('耐力', 'sta', stats.currentEndurance, stats.maxEndurance, -(props.cost ?? 0)),
    readMeter('快感', 'ple', stats.currentPleasure, stats.maxPleasure, props.damage ?? 0),
  ];
});
</script>
<template>
  <section
    :class="['status-wing', 'a39-meters', 'is-' + side, { 'is-danger': level >= 0.9, 'is-hot': level >= 0.7 }]"
    :aria-label="side === 'enemy' ? '对手状态' : '我方状态'"
  >
    <button class="a39-identity" type="button" :aria-label="'查看' + unit.name + '属性'" @click="$emit('details')">
      <svg
        v-if="stellar && side === 'player'"
        class="stellar-wave"
        viewBox="0 0 381 86"
        aria-hidden="true"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="companion-band">
            <stop stop-color="#25818a" stop-opacity=".5" />
            <stop offset=".27" stop-color="#11253b" stop-opacity=".96" />
            <stop offset=".74" stop-color="#182339" stop-opacity=".82" />
            <stop offset="1" stop-color="#1c2d42" stop-opacity=".18" />
          </linearGradient>
          <linearGradient id="companion-thread">
            <stop stop-color="#98ffed" />
            <stop offset=".43" stop-color="#d1f5ff" stop-opacity=".18" />
            <stop offset=".72" stop-color="#efd49b" stop-opacity=".21" />
            <stop offset="1" stop-color="#f4dfa8" />
          </linearGradient>
        </defs>
        <path d="M46 5H351Q378 5 378 35V71L365 82H42L16 62V31Z" fill="url(#companion-band)" />
        <path d="M66 4H353Q378 4 378 30M43 82H361L377 69" stroke="url(#companion-thread)" />
        <path d="M34 8Q77-2 91 44C99 68 151 80 223 80H38Z" fill="#8aeada" opacity=".07" />
        <path
          d="M37 82C85 91 96 42 90 34M44 79Q50 92 156 77"
          stroke="#85fff0"
          stroke-opacity=".37"
          stroke-width="1.4"
        />
        <path
          d="m282 80 39-1-6 4h-37zM370 20l-20-14h11ZM143 6l-25 3-11-3Z"
          fill="url(#companion-thread)"
          opacity=".82"
        />
        <path d="M320 4h25m-72 2h38" stroke="#decba4" stroke-width="2" stroke-dasharray="2 4" opacity=".5" />
      </svg>
      <span v-if="side === 'player' || stellar" class="stellar-avatar">
        <i><img v-if="actor.url" :src="actor.url" :style="avatarStyle(actor)" alt="" /><SteelSeal v-else /></i>
        <svg viewBox="-54 -54 108 108" fill="none" aria-hidden="true">
          <circle
            v-if="stellar"
            class="vital-orbit"
            r="46"
            pathLength="100"
            transform="rotate(-90)"
            :stroke-dasharray="meters[0].value + ' 100'"
            stroke="var(--halo,var(--tone))"
            stroke-width="3.2"
          />
          <path d="M-46 17A49 49 0 1 1 45 20M-52 0A52 52 0 0 1 0-52" stroke="#f2d596" stroke-width="1.2" />
          <path d="M-52 9Q-32 52 14 48L-17 50Q-46 41-52 9Z" fill="#f4d197" />
          <path d="m-40 17 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z" fill="#fff9dc" />
          <g v-if="stellar" class="active-spoke">
            <path d="M10 46Q30 42 39 28L36 38 42 37Q26 49 10 46Z" fill="#ffe298" />
            <path
              d="M43 18 45 28 53 30 44 33 41 42 39 34 31 31 39 28Z"
              fill="#fff9ec"
              stroke="#e1a95d"
              stroke-width="1.2"
            />
          </g>
        </svg>
      </span>
      <svg class="identity-wave" viewBox="0 0 480 140" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 110Q51 40 227 19L441 0Q317 34 198 41L59 96Z" fill="var(--tone)" />
        <path d="m32 74 322-42 120-30-90 60-244 33Z" fill="#001043" />
        <path d="M26 123Q148 89 473 25L438 94C289 107 162 101 26 123Z" fill="#000622" />
        <path d="M32 137 448 83 419 110Z" fill="var(--edge)" />
      </svg>
      <span class="unit-id">
        <svg
          v-if="stellar && side === 'enemy'"
          class="enemy-spark"
          viewBox="-16 -16 32 32"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M-15 0 0-15 15 0 0 15Z"
            fill="currentColor"
            fill-opacity=".27"
            stroke="currentColor"
            stroke-width="1.6"
          />
          <path d="M-9-3Q0 0 9-3L0 6Z" fill="currentColor" />
          <path d="M-4-5 0-10 4-5 0-2Z" fill="white" />
        </svg>
        <strong :title="unit.name">{{ unit.name }}</strong>
        <small>Lv.{{ unit.stats.level }}</small>
        <span v-if="unit.stats.maxClimaxCount > 1">{{ unit.stats.climaxCount }}/{{ unit.stats.maxClimaxCount }}</span>
        <ArenaIcon name="attr" />
      </span>
      <span class="a39-readout">
        <span v-for="meter in meters" :key="meter.kind" class="a39-line" :class="meter.kind">
          <span>{{ meter.label }}</span>
          <span class="a39-well">
            <i :style="{ width: meter.value + '%' }"></i>
            <b v-if="meter.change" :style="{ left: meter.start + '%', width: meter.change + '%' }"></b>
            <b
              v-if="meter.extra"
              class="a39-extra"
              :style="{ left: meter.start + meter.change + '%', width: meter.extra + '%' }"
            ></b>
            <b v-if="meter.kind === 'ple' && debt" class="a39-lien" :style="{ width: debt + '%' }"></b>
          </span>
          <output
            :class="{ compact: meter.compact }"
            :title="meter.label + ' ' + format(meter.raw) + ' / ' + format(meter.max)"
          >
            <b>{{ format(meter.raw) }}</b
            ><small>/{{ format(meter.max) }}</small>
          </output>
        </span>
      </span>
    </button>
    <div v-if="bound || unit.statusEffects.length" class="a39-tags">
      <button v-if="bound" type="button" @click="$emit('details')">束缚 {{ bound }}</button>
      <button v-for="fx of unit.statusEffects.slice(0, 2)" :key="fx.id" type="button" @click="$emit('details')">
        {{ fx.name }} {{ fx.duration > 90 ? '' : fx.duration }}
      </button>
      <button v-if="unit.statusEffects.length > 2" type="button" @click="$emit('details')">
        +{{ unit.statusEffects.length - 2 }}
      </button>
    </div>
  </section>
</template>
