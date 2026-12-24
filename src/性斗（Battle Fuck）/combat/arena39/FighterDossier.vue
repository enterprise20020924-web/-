<template>
  <div class="a39-veil inspection" @click.self="emit('close')">
    <section
      role="dialog"
      aria-modal="true"
      class="dossier"
      :aria-label="compare ? '双方属性对照' : active.name + '的临场档案'"
      :class="{ 'is-duel': compare }"
      :data-subject="side"
    >
      <svg class="folio" viewBox="0 0 1160 680" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="fold" x2="1" y2=".34">
            <stop stop-color="#0055fc" />
            <stop offset=".49" stop-color="#002ebe" />
            <stop offset="1" stop-color="#021168" />
          </linearGradient>
          <pattern id="folio-notes" width="13" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(17)">
            <path d="M0 1H7" stroke="#56eeff" stroke-width="2" />
          </pattern>
        </defs>
        <path fill="url(#fold)" d="M50 40 1126 11 1150 609 206 675Q-93 528 50 40Z" />
        <path d="M194 64 1144 24 1130 644 491 662 610 642 137 673Z" fill="#33faff" />
        <path d="M357 110 1156 42 1095 463 1128 417 1089 637 315 656Z" fill="#001776" />
        <path d="M332 95 702 22 1152 35 1103 623 301 635Q498 346 332 95Z" fill="var(--sheet)" />
        <path d="M812 31 1126 23 1096 146 1084 75ZM307 638 809 627 680 642Z" fill="#0394ff" />
        <path d="M702 22 982 31 714 80 318 130Z" fill="url(#folio-notes)" opacity=".48" />
        <path d="M6 630 238 498 447 595 373 660 13 673Z" fill="#0121a1" />
      </svg>
      <svg
        v-if="stellar"
        class="star-chart"
        viewBox="0 0 720 480"
        aria-hidden="true"
        fill="none"
        preserveAspectRatio="xMinYMid slice"
      >
        <g stroke="currentColor">
          <path d="M-30 112Q142-25 312 31T782 2M-42 123Q169-22 343 45T741 32" opacity=".32" />
          <path d="M-50 490C298 472 599 408 783 200" opacity=".28" />
          <path d="M-50 497C298 479 599 415 783 207" stroke-dasharray="2 7" stroke-width="4" opacity=".17" />
        </g>
        <g fill="currentColor">
          <path d="M79 23 82 32 91 35 82 38 79 47 76 38 67 35 76 32ZM619 337l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" />
          <path d="m53 19 2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM627 324l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
        </g>
      </svg>
      <div class="portrait-window" @pointerdown="begin" @pointerup="end" @pointercancel="swipe = undefined">
        <svg class="dossier-dial" viewBox="0 0 600 600" fill="none" aria-hidden="true">
          <circle cx="300" cy="300" r="279" stroke="currentColor" stroke-width="2" />
          <circle cx="300" cy="300" r="255" stroke="currentColor" stroke-dasharray="2 12" stroke-width="15" />
          <path d="M20 398Q-59 81 297 13C-63-17-45 476 267 589Z" fill="currentColor" />
          <path d="M166 545Q343 628 506 469" stroke="currentColor" stroke-width="9" />
          <path d="M82 37 91 80 135 91 87 100 73 148 65 102 20 91 67 81Z" fill="#fff079" />
        </svg>
        <div v-for="unit in featured" :key="side + unit" class="dossier-take" :class="unit">
          <svg
            v-if="compare"
            class="duel-arc"
            viewBox="0 0 440 330"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="xMidYMid slice"
          >
            <path
              d="M-40 85Q132-31 378 54Q149-97-40 17ZM-64 216C41-17 279-29 468 58Q137-55-64 279"
              fill="currentColor"
            />
            <path d="M-26 222Q187-27 478 55" stroke="currentColor" stroke-width="16" stroke-dasharray="1.85 9" />
            <path d="M-10 241C119 102 219 1 498 61" stroke="currentColor" stroke-width="3" />
          </svg>
          <div class="dossier-image">
            <img
              v-if="portrait(unit)"
              :src="cast[unit].url"
              :style="framingStyles(cast[unit], compare ? 'profile' : 'front')"
              draggable="false"
              alt=""
              @error="unavailable.add(cast[unit].url)"
            />
            <SteelSeal v-else />
          </div>
          <div class="signature" :class="{ 'long-name': model[unit].name.length > 6 }">
            <svg viewBox="0 0 360 87" preserveAspectRatio="none" aria-hidden="true">
              <path fill="var(--sign-stroke)" d="M0 24Q97 10 350 2L313 34 354 27 289 68 0 84Z" />
              <path
                fill="var(--sign-accent)"
                d="M4 72Q167 76 324 42L265 72 300 68 274 76 1 82ZM13 17 317 0 277 9 339 4 325 12Z"
              />
              <path d="M11 83 268 74" stroke="white" stroke-width="1.4" />
            </svg>
            <span>Lv.{{ model[unit].stats.level }}</span>
            <strong :title="model[unit].name">{{ model[unit].name }}</strong>
          </div>
        </div>
        <div v-if="!compare" class="measure-dial" aria-hidden="true">
          <svg class="dial-rim" viewBox="-60 -60 120 120" fill="none">
            <circle r="49" fill="var(--night-ink)" fill-opacity=".88" stroke="currentColor" stroke-width="2" />
            <circle r="43" stroke="currentColor" stroke-opacity=".48" stroke-dasharray="33 12" stroke-width="1.5" />
            <g v-for="(metric, index) in metrics" :key="metric.key" :transform="'rotate(' + 60 * index + ')'">
              <path d="M-4-44 0-51 4-44 0-40Z" :fill="current.key === metric.key ? 'var(--jewel)' : 'currentColor'" />
            </g>
            <g class="dial-index" :style="{ rotate: dialAngle + 'deg' }">
              <path d="M-18-51Q0-59 18-51L7-51 0-40-7-51Z" fill="var(--jewel)" />
              <path d="M-27-48Q0-64 27-48" stroke="var(--jewel)" stroke-width="2" />
            </g>
          </svg>
          <SkillEmblem :key="current.key" :glyph="current.glyph" />
        </div>
      </div>
      <button ref="exit" type="button" class="dossier-close" aria-label="关闭档案" @click="emit('close')">
        <svg class="folio-exit" viewBox="-30 -30 60 60" fill="none" aria-hidden="true">
          <circle r="22" fill="var(--night-ink)" stroke="currentColor" stroke-width="2" />
          <path
            d="M-27 3A27 27 0 0 1 6-26M27-3A27 27 0 0 1-6 26M-9-9 9 9M-9 9 9-9"
            stroke="currentColor"
            stroke-width="3.2"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <div class="dossier-body">
        <nav ref="tabs" aria-label="查看对象" class="folio-tabs">
          <button v-for="key in modes" :key="key" type="button" :aria-pressed="key === side" @click="switchTo(key)">
            <svg v-if="stellar" viewBox="0 0 142 52" class="tab-ink" preserveAspectRatio="none" aria-hidden="true">
              <path
                d="M11 5H131L141 25 131 45H11L1 25Z"
                fill="var(--tab-fill)"
                stroke="var(--tab-shadow)"
                stroke-width="1.4"
              />
              <path d="M34 48H108M4 26l7-14M138 26l-7 14" stroke="var(--tab-shadow)" stroke-width="1.6" />
              <path d="m61 47 10-3 10 3-10 4Z" fill="var(--tab-shadow)" />
            </svg>
            <svg v-else viewBox="0 0 142 52" class="tab-ink" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 48Q4 4 39 7L141 4Q140 49 111 48L2 51Z" fill="var(--tab-shadow)" />
              <path d="M1 46Q5 4 30 4L142 1Q134 41 106 43Z" fill="var(--tab-fill)" />
              <path
                d="M5 33Q14 4 29 5L113 3Q16 3 5 33M80 41Q121 44 133 19Q117 49 80 41"
                fill="currentColor"
                opacity=".43"
              />
            </svg>
            <i v-if="key !== 'both'"
              ><img
                v-if="portrait(key)"
                :src="cast[key].url"
                alt=""
                :style="avatarStyle(cast[key])"
                @error="unavailable.add(cast[key].url)" /><SteelSeal v-else
            /></i>
            <svg
              v-else
              class="duel-sign"
              viewBox="0 0 34 28"
              fill="none"
              stroke="currentColor"
              stroke-width="3"
              aria-hidden="true"
            >
              <path d="M1 9h28L22 2M33 19H5l7 7" />
            </svg>
            <span>{{ labels[key] }}</span>
          </button>
        </nav>
        <div ref="body" class="dossier-scroll">
          <div :key="side" class="folio-page">
            <div v-if="compare" class="compare-key">
              <b :title="model.player.name">{{ model.player.name }}</b
              ><span>第 {{ model.turnState.currentTurn }} 回合</span
              ><b :title="model.enemy.name">{{ model.enemy.name }}</b>
            </div>
            <section class="vitals" aria-label="当前资源">
              <div v-for="unit in featured" :key="unit" class="vital-column" :class="unit">
                <div v-for="meter in readings[unit]" :key="meter.title" :class="['vital', meter.className]">
                  <div>
                    <ArenaIcon :name="meter.icon" /><span>{{ meter.title }}</span
                    ><output
                      >{{ meter.now }}<small> / {{ meter.max }}</small></output
                    >
                  </div>
                  <svg viewBox="0 0 452 16" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M5 1H452L447 15H0Z" fill="var(--track)" />
                    <svg :width="meter.fraction + '%'" height="16" overflow="hidden">
                      <path d="M5 1H452L447 15H0Z" fill="currentColor" />
                      <path d="M5 2H451" stroke="white" stroke-opacity=".56" stroke-width="2" />
                    </svg>
                    <path
                      v-for="n in 9"
                      :key="n"
                      :d="'M' + (n * 44.8 + 4) + ' 0l-5 16'"
                      stroke="var(--sheet)"
                      stroke-width="2.5"
                    />
                  </svg>
                </div>
                <div class="judgement">
                  <span>判负次数</span>
                  <i
                    v-for="n in model[unit].stats.maxClimaxCount"
                    :key="n"
                    :class="{ spent: n <= model[unit].stats.climaxCount }"
                  ></i>
                  <b>{{ model[unit].stats.climaxCount }} / {{ model[unit].stats.maxClimaxCount }}</b>
                </div>
              </div>
            </section>
            <dl class="measure-grid">
              <div
                v-for="metric in metrics"
                :key="metric.key"
                :class="{ 'is-read': current.key === metric.key && (!compare || selected) }"
              >
                <dt>
                  <template v-if="compare"><SkillEmblem :glyph="metric.glyph" />{{ metric.name }}</template>
                  <button
                    v-else
                    type="button"
                    :aria-pressed="current.key === metric.key"
                    :aria-label="'比较' + metric.name"
                    @pointerenter="read(metric.key)"
                    @focus="read(metric.key)"
                    @click="read(metric.key)"
                  >
                    <SkillEmblem :glyph="metric.glyph" />{{ metric.name }}
                  </button>
                </dt>
                <dd
                  v-for="unit in featured"
                  :key="unit"
                  :class="[unit, { leading: compare && metric.leading === unit }]"
                >
                  {{ metric[unit] }}<small v-if="metric.percent">%</small>
                </dd>
                <div v-if="compare" class="duel-track" aria-hidden="true">
                  <i :style="{ width: metric.share + '%' }"></i>
                </div>
              </div>
            </dl>
            <button v-if="!compare" type="button" class="booth-note" title="查看双方对照" @click="jumpToCompare">
              <svg class="whisper" viewBox="0 0 564 82" preserveAspectRatio="none" aria-hidden="true">
                <path d="M40 28Q64 7 125 6L559 1 547 36 564 21 526 69 130 81Q55 84 40 28" fill="var(--tab-shadow)" />
                <path d="M24 45Q52 9 140 9L558 4Q546 67 504 67L107 76Q43 76 24 45" fill="var(--night-ink)" />
                <path d="M476 68Q521 67 544 43L534 63 511 69ZM64 17Q91 6 229 9L109 15" fill="var(--cyan)" />
              </svg>
              <i>
                <img v-if="announcer" :src="announcer" alt="" draggable="false" />
                <SkillEmblem v-else :glyph="current.glyph" />
              </i>
              <span aria-live="polite"
                ><span :key="current.key">
                  <template v-for="(part, index) in margin" :key="index"
                    ><b v-if="part.style">{{ part.text }}</b
                    ><template v-else>{{ part.text }}</template></template
                  >
                </span></span
              >
              <svg class="jump-duel" viewBox="0 0 32 32" aria-hidden="true">
                <path d="M3 4 16 16 3 28M16 4 29 16 16 28" stroke="currentColor" stroke-width="3" fill="none" />
              </svg>
            </button>
            <div class="effects-index" :class="{ empty: !effects.length }">
              <span v-if="!effects.length">暂无附加状态</span>
              <div v-for="fx in effects" :key="fx.key">
                <small v-if="compare">{{ labels[fx.side] }}</small
                ><b>{{ fx.name }}</b
                ><span>{{ fx.detail }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, nextTick, watch } from 'vue';
import type { Cast } from './framing';
import { avatarStyle, framingStyles } from './framing';
import type { Side, StageProps } from './stage-types';
import { compareMeasures, callMargin, type Measure } from './duelReading';
import ArenaIcon from './ArenaIcon.vue';
import SkillEmblem from './SkillEmblem.vue';
import SteelSeal from './SteelSeal.vue';
import { splitCall } from '../announcer/broadcast';
import { shortestTurn } from './orbitGeometry';
import { arenaClock } from './clock';

const props = defineProps<{ model: StageProps; cast: Cast; initial: Side; announcer?: string; stellar: boolean }>();
const emit = defineEmits<{ close: [] }>();
const modes = ['player', 'enemy', 'both'] as const;
type Mode = (typeof modes)[number];
const labels = { player: '我方', enemy: '对手', both: '对照' };
const side = ref<Mode>(props.initial);
const compare = computed(() => side.value === 'both');
const featured = computed<Side[]>(() => (side.value === 'both' ? ['player', 'enemy'] : [side.value]));
const active = computed(() => props.model[featured.value[0]]);
const exit = ref<HTMLButtonElement>();
const tabs = ref<HTMLElement>();
const body = ref<HTMLElement>();
const unavailable = ref(new Set<string>());
const portrait = (unit: Side) => !!props.cast[unit].url && !unavailable.value.has(props.cast[unit].url);
const metrics = computed(() => compareMeasures(props.model.player.stats, props.model.enemy.stats));
const selected = ref<Measure>();
const current = computed(
  () =>
    metrics.value.find(m => (selected.value ? m.key === selected.value : m.leading === side.value)) ?? metrics.value[0],
);
const margin = computed(() => splitCall(callMargin(current.value, featured.value[0]), '', ''));
const dialAngle = ref(0);
watch(
  () => metrics.value.indexOf(current.value),
  index => {
    dialAngle.value += shortestTurn(dialAngle.value, index * 60);
  },
  { immediate: true },
);
function read(key: Measure) {
  selected.value = key;
}
function jumpToCompare() {
  read(current.value.key);
  switchTo('both');
}
function meters(unit: Side) {
  const s = props.model[unit].stats;
  const values: Readout[] = [
    { title: '耐力', className: 'endurance', icon: 'pulse', now: s.currentEndurance, max: s.maxEndurance },
    { title: '快感', className: 'heat', icon: 'heat', now: s.currentPleasure, max: s.maxPleasure },
  ];
  return values.map(m => ({
    ...m,
    now: Math.round(m.now),
    max: Math.round(m.max),
    fraction: Math.min(100, Math.max(0, (m.now * 100) / Math.max(m.max, 1))),
  }));
}
type Readout = { title: string; className: string; icon: 'pulse' | 'heat'; now: number; max: number };
const readings = computed(() => ({ player: meters('player'), enemy: meters('enemy') }));
const effects = computed(() =>
  featured.value.flatMap(unit => {
    const rows = props.model[unit].statusEffects.map(fx => ({
      key: unit + fx.id,
      side: unit,
      name: fx.name,
      detail: fx.duration >= 90 ? '持续生效' : fx.duration + ' 回合',
    }));
    const bound = unit === 'player' ? props.model.playerBoundTurns : props.model.enemyBoundTurns;
    if (bound) rows.unshift({ key: unit + '-bind', side: unit, name: '束缚', detail: bound + ' 回合' });
    if (unit === 'enemy')
      for (const trait of props.model.enemyTraits)
        rows.push({ key: 'trait-' + trait.id, side: unit, name: trait.name, detail: trait.description });
    return rows;
  }),
);
let swipe: { x: number; y: number; id: number } | undefined;
function begin(e: PointerEvent) {
  if (e.isPrimary && e.button === 0) {
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
}
function end(e: PointerEvent) {
  if (!swipe || e.pointerId !== swipe.id) return;
  const x = e.clientX - swipe.x,
    y = e.clientY - swipe.y;
  swipe = undefined;
  if (Math.abs(x) > 42 && Math.abs(x) > Math.abs(y) * 1.6) cycle(x < 0 ? 1 : -1);
}
async function switchTo(mode: Mode) {
  if (mode === side.value || arenaClock.paused.value) return;
  side.value = mode;
  await nextTick();
  if (body.value) body.value.scrollTop = 0;
  tabs.value?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')?.focus({ preventScroll: true });
}
function cycle(dir: number) {
  switchTo(modes[(modes.indexOf(side.value) + dir + modes.length) % modes.length]);
}
function keydown(e: KeyboardEvent) {
  if (arenaClock.paused.value || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    cycle(e.key === 'ArrowRight' ? 1 : -1);
  } else if (body.value && (e.key === 'PageUp' || e.key === 'PageDown')) {
    e.preventDefault();
    body.value.scrollTop += (e.key === 'PageUp' ? -1 : 1) * body.value.clientHeight * 0.85;
  }
}
onMounted(() => {
  exit.value?.focus({ preventScroll: true });
  window.addEventListener('keydown', keydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', keydown));
</script>
<style src="./dossier.scss" lang="scss"></style>
