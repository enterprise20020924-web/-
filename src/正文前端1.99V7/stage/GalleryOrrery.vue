<template>
  <div v-show="!plain" class="orrery-sky" :class="{ night, dim: zoom > 1 }" aria-hidden="true">
    <svg viewBox="0 0 460 460" class="orrery-dial" fill="none" stroke="currentColor">
      <circle cx="230" cy="230" r="196" stroke-opacity=".38"/>
      <circle cx="230" cy="230" r="183" stroke-width="12" stroke-dasharray=".7 5.29" stroke-opacity=".49"/>
      <path d="M28 230A202 202 0 0 1 230 28M432 230A202 202 0 0 1 230 432" stroke-width="3"/>
      <path d="M48 230H6m448 0h-42M230 6v42m0 406v-42M87 87l21 21m265 265-21-21M373 87l-21 21M87 373l21-21" stroke-width="1.6"/>
      <g transform="rotate(-27 230 230)">
        <ellipse cx="230" cy="230" rx="253" ry="84"/>
        <ellipse cx="230" cy="230" rx="240" ry="90" stroke-opacity=".36"/>
        <circle cx="402" cy="168" r="7" fill="currentColor"/>
        <circle cx="402" cy="168" r="12" stroke-width="1.6"/>
      </g>
      <path d="M230 62 234 137 349 111 277 230 349 349 230 278 111 349 182 230 111 111 226 137Z" fill="currentColor" stroke="none" opacity=".11"/>
      <path d="M83 62 88 82 108 87 88 92 83 112 78 92 58 87 78 82ZM370 360l4 13 13 4-13 4-4 13-4-13-13-4 13-4Z" fill="currentColor"/>
      <path d="m230 13 6 15-6 15-6-15ZM230 417l6 15-6 15-6-15ZM25 225l11 5-11 5-11-5ZM435 225l11 5-11 5-11-5Z" fill="currentColor"/>
    </svg>
    <svg viewBox="0 0 420 64" class="orrery-plinth" fill="none" stroke="currentColor">
      <ellipse cx="210" cy="32" rx="194" ry="25" stroke-dasharray="1 4"/>
      <ellipse cx="210" cy="32" rx="174" ry="22"/>
      <path d="M50 35C120 56 300 56 370 35M53 28Q210 1 367 28" stroke-width="2.8"/>
      <path d="M210 47l17 7-17 7-17-7ZM16 26l10 6-10 6-10-6ZM404 26l10 6-10 6-10-6Z" fill="currentColor"/>
    </svg>
  </div>
  <section class="hh-page orrery" :class="{ 'is-night': night }" aria-label="立绘鉴赏">
    <header>
      <button class="return" type="button" @click="emit('close')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 4 12l7 7M4 12h16"/></svg>返回
      </button>
      <h3>{{ name }}</h3>
      <button v-if="profile" type="button" :aria-expanded="section === 'bio'" @click="toggle('bio')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4H22V20H2ZM14 10h5m-5 4h4M5 16q3-5 6 0M6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/></svg>简介
      </button>
    </header>
    <div v-show="section" class="tray" :class="{ bio: section === 'bio' }" data-panel-scroll @pointerdown="beginMousePan">
      <button type="button" class="fold" aria-label="收起面板" @click="collapse">
        <svg viewBox="0 0 22 22" aria-hidden="true"><path d="m5 5 12 12M5 17 17 5"/></svg>
      </button>
      <dl v-if="section === 'bio'">
        <div v-for="(value, label) in profile" :key="label"><dt>{{ label }}</dt><dd>{{ value }}</dd></div>
      </dl>
      <AmaneWardrobe
        v-if="outfit != null"
        v-show="section === 'wear'"
        :active="outfit"
        :mood="mood"
        :compact="true"
        @wear="emit('wear', $event)"
      />
      <div v-if="section === 'mood'" class="adjust">
        <button class="hh-key" type="button" aria-label="上一个表情" @click="emit('cycle', -1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8"/></svg>
        </button>
        <output aria-live="polite">{{ moodLabel }}</output>
        <button class="hh-key" type="button" aria-label="下一个表情" @click="emit('cycle', 1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg>
        </button>
      </div>
      <div v-if="section === 'zoom'" class="adjust">
        <button class="hh-key" type="button" aria-label="缩小" :disabled="zoom <= 1" @click="emit('scale', zoom / 1.32)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16"/></svg>
        </button>
        <button class="hh-main" type="button" @click="emit('scale', 1)">复位</button>
        <button class="hh-key" type="button" aria-label="放大" :disabled="zoom >= 5" @click="emit('scale', zoom * 1.32)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M12 4v16"/></svg>
        </button>
      </div>
    </div>
    <nav aria-label="鉴赏工具">
      <button type="button" @click="collapse(); zoom > 1 ? emit('scale', 1) : emit('focus')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M6 17q6-5 12 0"/><circle cx="12" cy="9" r="3.2"/></svg>
        {{ zoom > 1 ? '全身' : '特写' }}
      </button>
      <button v-if="moodLabel" type="button" :aria-expanded="section === 'mood'" @click="toggle('mood')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 10h1m6 0h1M8 15q4 4 8 0"/></svg>表情
      </button>
      <button v-if="outfit != null" type="button" :aria-expanded="section === 'wear'" @click="toggle('wear')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3-6 4 2 6 3-2v10h10V11l3 2 2-6-6-4q-4 5-8 0ZM9 5l3 6 3-6"/></svg>衣装
      </button>
      <button type="button" :aria-pressed="plain" @click="collapse(); emit('background')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v16H3ZM3 17l5-6 5 5 3-3 5 5"/><circle cx="15" cy="8" r="1.6"/></svg>{{ plain ? '星幕' : '纯色' }}
      </button>
      <button type="button" :aria-expanded="section === 'zoom'" aria-label="调整缩放" @click="toggle('zoom')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>{{ Math.round(zoom * 100) }}%
      </button>
    </nav>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { beginMousePan } from '../mobile/reader-pan';
import type { AmaneOutfit } from './mood/cast';
import AmaneWardrobe from './AmaneWardrobe.vue';

defineProps<{
  name: string; night: boolean; zoom: number; plain: boolean;
  profile?: Record<string, string | undefined> | null; moodLabel: string | null; mood: number; outfit: number | null;
}>();
const emit = defineEmits<{
  close: []; wear: [outfit: AmaneOutfit]; cycle: [step: number]; scale: [value: number]; background: []; focus: [];
}>();
type Section = 'mood' | 'zoom' | 'bio' | 'wear';
const section = ref<Section | null>(null);
function toggle(key: Section) {
  section.value = section.value === key ? null : key;
}
function collapse() {
  if (!section.value) return false;
  section.value = null;
  return true;
}
defineExpose({ collapse });
</script>

<style scoped>
.orrery-sky {
  position: absolute; inset: 0; pointer-events: none; color: #99713e;
  background: radial-gradient(ellipse at 49% 39%,#fffbec 0%,#eff1f0 35%,#9aafcb 89%,#556e91);
}
.orrery-sky.night { color: #ffd997; background: radial-gradient(ellipse at 49% 39%, #465778, #202d4b 55%, #0e1427); }
.orrery-sky.dim { opacity: .4; }
.orrery-sky::before, .orrery-sky::after {
  content: ''; position: absolute; width: 39%; height: 140%; top: -20%;
  background: linear-gradient(90deg,#9dbbeb18,#fff2,#b7d4ff0d); border-inline: 1px solid #fff3; transform: skew(-24deg);
}
.orrery-sky::after { right: 4%; width: 18%; }
.orrery-dial { width: min(116cqw, 79cqh); position: absolute; left: 50%; top: 48%; translate: -50% -50%; opacity: .57; }
.orrery-plinth { position: absolute; width: min(97cqw, 67cqh); bottom: calc(68px + var(--bp-safe-bottom, 0px)); left: 50%; translate: -50% 27%; opacity: .8; }
.orrery {
  position: absolute; inset: 0; z-index: 3; background: none; pointer-events: none;
  --trim: #efd9ae; --bar: #162540f5;
}
.orrery header, .orrery nav, .orrery .tray { position: absolute; pointer-events: auto; }
.orrery button { border: 0; background: none; font-size: 13px; font-weight: 650; padding: 0; color: inherit; }
.orrery button svg { width: 20px; height: 20px; stroke-width: 1.8; fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
.orrery header {
  inset: 0 0 auto; display: grid; grid-template-columns: 73px minmax(0, 1fr) 73px; align-items: center;
  height: max(49px, var(--bp-safe-top, 0px)); padding: 0 8px; color: var(--trim);
  background: linear-gradient(108deg,#182541,#374964 43%,#212f49); box-shadow: 0 1px var(--hh-edging),0 2px 7px #172e4d29;
}
.orrery :is(header,nav) button { display: flex; align-items: center; justify-content: center; gap: 4px; min-height: 40px; border-radius: 24px; }
.orrery h3 {
  padding: 0; margin: 0; font: 850 19px/1.5 var(--hh-face); letter-spacing: .07em; background: none; text-align: center;
  color: #fff8e6; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; border: 0;
}
.orrery h3::before,.orrery h3::after {
  content: ''; display: inline-block; width: 6px; height: 6px; margin: 0 8px 4px; background: var(--trim); transform: rotate(45deg);
}
.orrery nav {
  inset: auto max(8px,var(--bp-safe-right, 0px)) max(6px,var(--bp-safe-bottom, 0px)) max(8px,var(--bp-safe-left, 0px));
  display: flex; gap: 4px; align-items: stretch; justify-content: center; padding: 5px 9px;
  border-radius: 14px 14px 27px 27px; border: 1px solid #d1b47a; color: #fff9eb;
  background: linear-gradient(112deg, #364869, transparent 34% 69%, #334668), var(--bar);
  box-shadow: inset 0 0 0 2px #16233b, inset 0 0 0 3px #a895733f, 0 4px 12px #17243c4f;
}
.orrery nav button { flex: 1; flex-direction: column; line-height: 1; min-height: 48px; font-size: 12px; border-radius: 9px; }
.orrery nav button svg { color: var(--trim); width: 23px; height: 23px; }
.orrery :is(header,nav) button:is(:active, [aria-expanded=true]) { color: #132038; background: #f9e4b5; }
.orrery nav button:is(:active,[aria-expanded=true]) svg { color: inherit; }
.orrery .tray {
  inset: auto 10px calc(72px + var(--bp-safe-bottom, 0px)); padding: 10px 47px 10px 10px;
  max-height: min(270px, 53%); color: var(--hh-ink); background: var(--hh-paper);
  border: 1px solid var(--hh-edging); border-radius: 12px; box-shadow: 0 6px 26px #05112f59;
}
.orrery .tray.bio { padding: 10px 15px; }
.orrery .fold { position: absolute; right: 3px; top: 8px; width: 42px; height: 42px; display: grid; place-items: center; color: var(--hh-detail); }
.orrery dl { margin: 0; padding: 2px 0; }
.orrery dl > div { display: grid; grid-template-columns: 3.4em 1fr; gap: 10px; align-items: baseline; padding: 9px 0; }
.orrery dl > div + div { border-top: 1px solid var(--hh-rule); }
.orrery dl > div:first-child { margin-right: 27px; }
.orrery dt { color: var(--hh-accent); font-weight: 700; text-align: center; border-inline-end: 1px solid var(--hh-edging); }
.orrery dd { padding: 0; margin: 0; }
.orrery .adjust { display: flex; justify-content: center; gap: 10px; align-items: center; }
.orrery .adjust output { background: none; border: none; margin: 0; padding: 0; color: inherit; font: 700 15px/1 var(--hh-face); min-width: 5em; text-align: center; }
.orrery :deep(.gallery-wardrobe.compact) { position: relative; inset: auto; width: auto; font: 650 13px/1 var(--hh-face); gap: 6px; }
.orrery :deep(.gallery-wardrobe.compact button) {
  height: 44px; gap: 3px; border-radius: 7px; padding: 0 6px; color: var(--hh-ink); border: 1px solid var(--hh-rule); background: var(--hh-frost);
}
.orrery :deep(.gallery-wardrobe.compact button span) { transform: none; color: inherit; }
.orrery :deep(.gallery-wardrobe.compact button[aria-pressed=true]) { color: #192640; border-color: #ae8849; background: #ffebc5; }
.orrery :deep(.compact .ticket) { display: none; }
.orrery :deep(.compact .jacket) { display: block; position: static; width: 24px; height: 27px; transform: none; }
.orrery :deep(.compact .wear-message) { position: static; grid-column: 1/-1; border-radius: 4px; background: var(--hh-frost); color: var(--hh-danger); }
@container gallery (max-width: 349px) {
  .orrery :deep(.compact .jacket) { display: none; }
  .orrery h3::before,.orrery h3::after { display: none; }
}
@container gallery (orientation: landscape) and (min-width: 550px) {
  .orrery-dial { width: 99cqh; }
  .orrery-plinth { bottom: 0; width: 83cqh; }
  .orrery header {
    inset: 8px auto auto max(10px,var(--bp-safe-left,0px)); height: auto; width: auto; max-width: 30%;
    display: flex; flex-direction: column; align-items: flex-start; padding: 5px; gap: 8px; border-radius: 12px;
  }
  .orrery h3 { padding-inline: 8px; font-size: clamp(15px,2.7cqw,21px); max-width: 100%; }
  .orrery h3::before,.orrery h3::after { display: none; }
  .orrery header button { min-width: 80px; }
  .orrery nav {
    inset: max(8px,var(--bp-safe-top, 0px)) max(11px,var(--bp-safe-right, 0px)) max(8px,var(--bp-safe-bottom, 0px)) auto;
    flex-direction: column; padding: 8px 6px; width: 100px; border-radius: 20px 11px 11px 20px;
  }
  .orrery nav button { flex-direction: row; min-height: 36px; gap: 6px; font-size: 13px; }
  .orrery .tray { inset: auto 120px 11px auto; width: min(356px, 65%); max-height: calc(100% - 22px); }
  .orrery .tray.bio { inset: auto auto 8px 10px; width: min(35cqw, 335px); max-height: calc(100% - 154px); }
  .orrery .tray.bio .fold { display: none; }
  .orrery dl > div:first-child { margin-right: 0; }
  .orrery dl > div { padding: 5px 0; }
}
@media (prefers-reduced-motion: no-preference) {
  .orrery-dial { animation: enter-orbit .56s ease-out; }
  .orrery .tray { animation: enter-tray .18s ease-out; }
}
@keyframes enter-orbit { from { rotate: -19deg; scale: .82; opacity: 0; } }
@keyframes enter-tray { from { transform: translateY(10px); opacity: .2; } }
</style>
