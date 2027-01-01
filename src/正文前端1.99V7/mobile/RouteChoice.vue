<template>
  <button
    type="button" class="journey-stop"
    :class="{ 'is-duel': duel, 'is-locked': entry.duelLock }" :disabled="pending || !!entry.duelLock" :aria-pressed="chosen"
  >
    <span class="route-station">
      <span class="route-medal">
        <svg viewBox="0 0 50 50" fill="none" aria-hidden="true">
          <circle cx="25" cy="25" r="20" fill="var(--hub)" stroke="var(--metal)" stroke-width="1.3"/>
          <circle cx="25" cy="25" r="17" stroke="var(--metal)" opacity=".56" stroke-width=".75"/>
          <path d="M9 9a23 23 0 0 1 32 0m0 32a23 23 0 0 1-32 0" stroke="var(--metal)" stroke-dasharray="14 2 3 2"/>
          <path d="m1 25 5-3 3 3-3 3Zm48 0-5-3-3 3 3 3ZM25 1l3 4-3 4-3-4Zm0 48 3-4-3-4-3 4Z" fill="var(--metal)"/>
          <path d="M12 16a16 16 0 0 1 25-2L10 29a16 16 0 0 1 2-13Z" fill="#d2eaff" opacity=".12"/>
        </svg>
        <b>{{ entry.option.label }}</b>
      </span>
    </span>
    <span v-if="duel" class="route-words">
      <strong>{{ entry.duelLock || (pending ? '正在发起性斗…' : '发起性斗') }}</strong>
      {{ entry.option.text.replace(/^发起性斗[：:]\s*/, '') }}
    </span>
    <span v-else class="route-words">{{ entry.option.text }}</span>
    <DuelLock v-if="entry.duelLock" class="route-action" height="21" />
    <svg v-else class="route-action" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
      <path v-if="chosen" d="m4 12 5 5L20 6" stroke-width="2.7"/>
      <path v-else-if="duel" d="m3 3 4 1 13 14-2 2L4 7Zm18 0-4 1-4 5m7-2-4 4M3 21l7-7m-7 1 6 6m6 0 6-6" stroke-width="1.7"/>
      <path v-else d="M5 4 20 12 5 20 10 12Z" fill="currentColor" stroke="none"/>
    </svg>
  </button>
</template>

<script setup lang="ts">
import type { ChoiceOptionEntry } from '../desktop/panel-runtime';
import DuelLock from '../vector/DuelLock.vue';

defineProps<{
  entry: ChoiceOptionEntry;
  chosen: boolean;
  duel?: boolean;
  pending?: boolean;
}>();
</script>

<style>
.route-track {
  --track-gap: 7px;
  --track-pad: clamp(8px, 2.65cqi, 14px);
  --station-size: 46px;
  --track-x: calc(var(--track-pad) + var(--station-size) / 2);
  --track-end: calc(var(--track-x) + 9px);
  --route-ink: #1c304c;
  --route-edge: #b2bdce;
  --route-slip: linear-gradient(106deg, #f2f6fb, #fffefa 40%, #fbfaf5);
  --route-arrow: #796139;
  --route-base: linear-gradient(105deg, #c5d4e4, #ebeff3 52%, #d1dce7);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--track-gap);
  padding: 11px var(--track-pad) 12px;
  background:
    linear-gradient(90deg, #13243f, #2b4b72 78%, #193558) 0 0 / var(--track-end) 100% no-repeat,
    linear-gradient(90deg, transparent var(--track-end), #c5a065 var(--track-end), #c5a065 calc(var(--track-end) + 1px), transparent calc(var(--track-end) + 1px)),
    var(--route-base);
}
:is(.is-midnight-ui, .hh-page.is-night) .route-track {
  --route-ink: #fffbef;
  --route-edge: #637c9b;
  --route-slip: linear-gradient(105deg, #29446a, #253957 44%, #202f49);
  --route-arrow: #f6d99b;
  --route-base: linear-gradient(105deg, #101a2d, #15263f);
}
.route-track .journey-stop {
  --metal: #edcc8e;
  --hub: #172a49;
  --hub-ink: #fff1ce;
  --seam: #d3b47957;
  --glaze: #e7c78e38;
  --slip-cut: polygon(0 9px, 9px 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 9px 100%, 0 calc(100% - 9px));
  appearance: none;
  width: 100%;
  min-width: 0;
  min-height: 55px;
  display: grid;
  grid-template-columns: var(--station-size) minmax(0,1fr) 23px;
  align-items: center;
  column-gap: clamp(6px, 2.3cqi, 12px);
  position: relative;
  isolation: isolate;
  padding: 0 9px 0 0;
  border: 0;
  background: transparent;
  color: var(--route-ink);
  cursor: pointer;
  text-align: left;
  font: 600 calc(clamp(14px,3.65cqi,15px) * var(--bp-reading-scale,1))/1.5 var(--hh-face);
  -webkit-tap-highlight-color: transparent;
}
.route-track .journey-stop::before,
.route-track .journey-stop::after {
  content: '';
  position: absolute;
  inset: 0 0 0 calc(var(--station-size) / 2);
  border-bottom-right-radius: 12px;
  background: var(--route-edge);
  clip-path: var(--slip-cut);
  z-index: -2;
}
.route-track .journey-stop::after {
  z-index: -1;
  inset: 1px 1px 2px calc(var(--station-size) / 2 + 1px);
  border-bottom-right-radius: 11px;
  background:
    radial-gradient(circle at calc(100% + 15px) 115%, transparent 50px, var(--seam) 50.5px, transparent 51.5px 55px, var(--seam) 55.5px, transparent 56px),
    linear-gradient(112deg, transparent calc(100% - 39px), var(--seam) calc(100% - 39px) calc(100% - 38px), transparent calc(100% - 38px) calc(100% - 35px), var(--glaze) calc(100% - 35px)),
    var(--route-slip);
}
.route-track .route-station {
  display: grid;
  place-items: center;
  align-self: stretch;
  position: relative;
  isolation: isolate;
}
.route-track .route-station::before {
  content: '';
  width: 1px;
  position: absolute;
  top: calc(-1 * var(--track-gap));
  bottom: calc(-1 * var(--track-gap));
  background: linear-gradient(#b49865,#fff0bc,#bd9a5b);
  z-index: -1;
}
.route-track .journey-stop:first-child .route-station::before { top: -11px; }
.route-track .journey-stop:last-child .route-station::before { bottom: -12px; }
.route-track .journey-stop + .journey-stop .route-station::after {
  content: '';
  width: 7px;
  height: 9px;
  position: absolute;
  top: -8px;
  background: #ffe5a3;
  clip-path: polygon(50% 0,68% 35%,100% 50%,68% 65%,50% 100%,32% 65%,0 50%,32% 35%);
}
.route-medal {
  display: grid;
  place-items: center;
  width: var(--station-size);
  height: var(--station-size);
  color: var(--hub-ink);
  position: relative;
}
.route-medal svg { width: 100%; position: absolute; inset: 0; z-index: -1; }
.route-medal b { font: 700 19px/1 Georgia, 'Times New Roman', serif; }
.route-track .route-words { min-width: 0; padding-block: 8px 9px; overflow-wrap: anywhere; text-wrap: balance; }
.route-track .route-action { width: 21px; color: var(--route-arrow); }
.route-track .is-duel {
  --hub: #66283f;
  --metal: #ffcf91;
  --route-edge: #bb8c5e;
  --route-slip: linear-gradient(110deg,#53233f, #873749 62%, #592137);
  --route-arrow: #ffe1a0;
  color: #fffaf0;
}
.route-track .is-duel strong { margin-inline-end: .65em; color: #ffdf9e; white-space: nowrap; }
.route-track .journey-stop:is([aria-pressed=true], :active) {
  --metal: #ffdd94;
  --hub: #ffe7a4;
  --hub-ink: #142747;
  --route-edge: #c4913c;
  --seam: #b78b4266;
  --glaze: #e0ad5f48;
  --route-slip: linear-gradient(108deg, #efc77b, #fff0c2 34%, #ffdf9a);
  --route-arrow: #183355;
  color: #172a45;
}
.route-track .journey-stop:is([aria-pressed=true], :active) strong { color: #893047; }
.route-track .journey-stop:is([aria-pressed=true], :active) .route-medal circle + circle {
  stroke: #926023;
  opacity: .85;
}
.route-track .journey-stop:disabled { cursor: progress; }
.route-track .journey-stop.is-locked { cursor: not-allowed; filter: saturate(.22); }
.route-track .journey-stop:focus-visible { outline: 2px solid #dda852; outline-offset: 1px; }
@media (prefers-reduced-motion: no-preference) {
  .route-track .journey-stop { transition: translate .16s ease-out; }
  .route-track .journey-stop:enabled:active { translate: 2px; }
  .route-track [aria-pressed=true] .route-action { animation: journey-arrive .24s ease-out; }
  @keyframes journey-arrive { from { opacity: .3; transform: translateX(-5px) scale(.65); } }
}
</style>
