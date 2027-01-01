<template>
  <div class="route-brief" :class="{ 'is-open': expanded }">
    <component
      :is="foldable ? 'button' : 'header'"
      class="bpm-analysis-key"
      :type="foldable ? 'button' : undefined"
      :aria-expanded="foldable ? expanded : undefined"
      :aria-controls="foldable ? 'route-analysis' : undefined"
      @click="open = !open"
    >
      <svg class="brief-sky" viewBox="0 0 248 56" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="route-limb" x1="0" y1="0" x2=".52" y2="1">
            <stop stop-color="#fff5d6" />
            <stop offset=".31" stop-color="#9ed6ff" />
            <stop offset="1" stop-color="#4689c5" stop-opacity=".08" />
          </linearGradient>
        </defs>
        <g stroke="#ddedff" stroke-width=".65">
          <path d="M-10 46Q88 48 199 -10M3 40Q122 38 189 -9" opacity=".5" />
          <path d="M26 54Q163 30 268 50" opacity=".45" stroke-dasharray="1 4" />
          <path d="M48 0 43 16 72 12 90 20 120 2" opacity=".25" />
        </g>
        <circle cx="129" cy="28" r="19" fill="url(#route-limb)" />
        <path d="M110 31a19 19 0 0 1 36-11A20 20 0 0 0 110 31Z" fill="#fff9df" />
        <path d="M148 16C187 6 162 22 133 32S61 52 107 32" stroke="#f9eed2" stroke-width="1.1"/>
        <path d="M141 30Q178 16 168 14M67 42l35-9M159 8l38-9" stroke="#c5ebff" stroke-width=".7"/>
        <g fill="#fff1cb">
          <path d="m72 5 1 6 6 1-6 1-1 6-1-6-6-1 6-1Zm89 18 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>
          <circle cx="43" cy="16" r="1.1"/><circle cx="90" cy="20" r="1.3"/>
          <circle cx="102" cy="8" r=".9"/><circle cx="87" cy="36" r="1"/><circle cx="175" cy="5" r="1.2"/>
        </g>
        <path d="M0 56 36 45l19 4 33-15 19 10 18-4 19 4 36-17 42 11 26-15v33Z" fill="#243e67" opacity=".64"/>
        <path d="M0 56 46 44l31 5 24-4 18 6 17-6 28-4 25-7 23 4 36-6v24Z" fill="#13243f"/>
        <path d="M37 49Q140 37 246 44" stroke="#edce93" stroke-width=".8" />
        <path d="M83 44.5v9m20-10v10m20-10.8v10m20-10.8v10" stroke="#152740" stroke-width="2.5" />
        <path d="m94 43.5 1-3 29-1.1 6 2.8Z" fill="#1a2b48" />
        <path d="m96 42 26-1" stroke="#ffdf8e" stroke-dasharray="2 1" />
      </svg>
      <span class="brief-portrait"><AnalysisPortrait /></span>
      <strong>阿洛娜分析</strong>
      <span v-if="foldable" class="brief-toggle">
        {{ expanded ? '收起' : '展开' }}
        <svg viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M2 3.5 8 9l6-5.5"/>
        </svg>
      </span>
    </component>
    <div v-show="expanded" id="route-analysis" class="bp-choice-analysis">
      <p class="bp-choice-analysis-text">{{ text }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import AnalysisPortrait from '../modules/AnalysisPortrait.vue';

const props = defineProps<{ text: string; foldable: boolean }>();
const open = ref(false);
const expanded = computed(() => !props.foldable || open.value);
</script>

<style scoped>
.route-brief { position: relative; isolation: isolate; }
.bpm-analysis-key {
  appearance: none;
  position: relative;
  display: flex;
  align-items: center;
  isolation: isolate;
  padding: 0 13px 0 0;
  width: 100%;
  min-height: 54px;
  overflow: hidden;
  border: 0;
  border-bottom: 1px solid #e1c490;
  background:
    radial-gradient(ellipse 108px 70px at calc(100% - 118px) 40%, #73c6ec99, transparent 90%),
    linear-gradient(114deg, #182c4c, #162c4d 36%, #355580 75%, #10213b);
  color: #ffefd1;
  font: 650 15px/1.2 var(--hh-face);
  -webkit-tap-highlight-color: transparent;
}
button.bpm-analysis-key { cursor: pointer; }
.brief-sky {
  position: absolute;
  inset: 0 0 0 auto;
  width: min(67%,248px);
  height: 100%;
  mask-image: linear-gradient(to right,transparent,black 26%);
  z-index: -1;
}
.brief-portrait {
  position: relative;
  width: 69px;
  height: 54px;
  isolation: isolate;
}
.brief-portrait::before, .brief-portrait::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  inset: 8px 5px -13px;
  border: 1px solid #c2dfffab;
  background: radial-gradient(ellipse at 50% 60%, #9feaff99, #5798d344 70%, transparent 71%);
  box-shadow: 0 0 20px #438dd67a;
  z-index: -1;
}
.brief-portrait::after {
  inset: 3px 0 -18px;
  background: none;
  border: 1px dashed #cfc8a966;
  box-shadow: none;
}
.brief-portrait svg {
  position: absolute;
  width: 65px;
  height: 57px;
  left: 50%;
  top: 1px;
  transform: translateX(-50%);
}
.bpm-analysis-key strong {
  position: relative;
  padding-block: 6px;
  letter-spacing: .08em;
  white-space: nowrap;
  line-height: 1.25;
  text-shadow: 0 1px 3px #081428;
}
.bpm-analysis-key strong::after {
  content: '';
  position: absolute;
  height: 1px;
  bottom: 1px;
  inset-inline: 0 -22px;
  background: linear-gradient(90deg,#e9bf7d 15%,#e9bf7d77 15%,transparent);
}
.brief-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  padding: 6px 9px 6px 12px;
  font-size: 12px;
  font-weight: 650;
  color: #ffedc9;
  background: #101f38de;
  border: 1px solid #ecd19cc2;
  border-radius: 17px;
  box-shadow: inset 0 0 0 2px #1a3556;
}
.brief-toggle svg { width: 12px; height: 10px; }
.is-open .brief-toggle svg { transform: rotate(180deg); }
.is-open .brief-toggle, .bpm-analysis-key:active .brief-toggle {
  background: #ffe3ab;
  border-color: #fff2d0;
  color: #172843;
  box-shadow: none;
}
.bp-choice-analysis {
  position: relative;
  background: var(--hh-frost);
  color: var(--hh-ink);
  border-bottom: 1px solid var(--hh-edging);
  padding: 12px 16px 12px 24px;
}
.bp-choice-analysis::before {
  content: '';
  position: absolute;
  inset: 11px auto 11px 12px;
  width: 2px;
  background: linear-gradient(#d2a961, #739fca);
}
.bp-choice-analysis-text {
  font: 550 calc(14px * var(--bp-reading-scale,1))/1.65 var(--hh-face);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin: 0;
}
@media (prefers-reduced-motion: no-preference) {
  .brief-toggle svg { transition: transform .18s; }
  .is-open .brief-portrait svg { animation: brief-nod .35s ease-out; }
  @keyframes brief-nod { 46% { translate: 0 3px; rotate: -3deg; } }
}
</style>
