<template>
  <article class="route-notes" :class="{ 'is-compact hh-page': compact }" @keydown="keys">
    <FieldBar v-if="compact" icon="trace" title="思维链" title-id="bp-thinking-page-title"
      :caption="text.length + ' 字'" @back="emit('close')" />
    <header v-else class="notes-head">
      <svg class="pen-sky" viewBox="0 0 520 108" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M0 0H520V77L0 105Z" fill="#03287b" />
        <path d="M0 0H451L196 86 0 96Z" fill="#104cf0" />
        <path d="M0 39 131 0H217L0 66Z" fill="#588aff" />
        <path d="M278 95 476 24 375 76 520 68 278 95Z" fill="#44fbff" />
        <path d="M0 104 334 84 214 95 3 108Z" fill="#19dcfa" />
        <path d="M96 0 61 12 97 7Z" fill="#fc5376" />
        <path d="M30 88Q211 114 317 41" stroke="#ddfeff" stroke-dasharray="4 5" />
        <g class="quill">
          <path d="M259 43 372 7 317 62 308 47Z" fill="#fff" />
          <path d="M292 46 372 7 307 47 301 71Z" fill="#65f2ff" />
          <path d="M307 47 301 71 317 62Z" fill="#168bff" />
        </g>
      </svg>
      <h3 id="bp-thinking-page-title">思维链</h3>
      <span class="notes-count">{{ text.length }} 字</span>
      <button type="button" class="bp-thinking-close-btn" aria-label="关闭思维链" @click="emit('close')">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4M12 4 4 12 12 20" /></svg>返回
      </button>
    </header>
    <div class="notes-body">
      <form v-if="text" class="notes-find" role="search" @submit.prevent="step(1)">
        <label>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10" cy="10" r="6.6" />
            <path d="M15 15 22 22" />
          </svg>
          <input
            ref="search"
            v-model="query"
            type="search"
            placeholder="查找本层记录"
            aria-label="查找本层记录"
            @keydown.shift.enter.prevent="step(-1)"
            @keydown.esc.stop.prevent="clearOrClose"
          />
          <output v-if="query" aria-live="polite">{{ count ? selected + 1 + ' / ' + count : '无结果' }}</output>
        </label>
        <button type="button" aria-label="上一处" :disabled="!count" @click="step(-1)">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 13 10 6 17 13" /></svg>
        </button>
        <button type="submit" aria-label="下一处" :disabled="!count">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7 10 14 17 7" /></svg>
        </button>
      </form>
      <div class="writing-paper">
        <pre
          v-if="text"
          ref="paper"
          class="bp-thinking-page-text"
          tabindex="0"
          aria-label="本层思维链"
          :data-panel-scroll="compact ? '' : undefined"
          @pointerdown="compact && beginMousePan($event)"
          @scroll="measure"
        ><template v-for="(part,i) in fragments" :key="i"><mark v-if="i % 2" :class="{ 'picked': i === selected * 2 + 1 }">{{ part }}</mark><template v-else>{{ part }}</template></template></pre>
        <p v-else class="blank-page">本层暂无思维链记录</p>
        <svg v-if="!overflowing" viewBox="0 0 285 151" class="paper-seal" aria-hidden="true" fill="none">
          <g transform="rotate(-14 195 78)" stroke="currentColor">
            <circle cx="195" cy="78" r="67" stroke-width="3" />
            <circle cx="195" cy="78" r="59" stroke-width="6" stroke-dasharray="2 7" />
            <circle cx="195" cy="78" r="51" />
            <path d="M160 69 235 49 192 109 181 81Z" fill="currentColor" />
            <path d="M180 77 235 49 185 81 178 106Z" fill="var(--page)" />
            <path d="M4 50C52 93 81 36 144 73M4 64C52 107 81 50 144 87M4 78C52 121 81 64 144 101" stroke-width="3" />
          </g>
        </svg>
      </div>
    </div>
    <footer v-if="overflowing" class="notes-index">
      <button type="button" @click="seek(0)">开头</button>
      <div class="paper-track"><span :style="{ transform: 'scaleX(' + progress + ')' }" /></div>
      <output>{{ Math.round(progress * 100) }}%</output>
      <button type="button" @click="seek(1)">结尾</button>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';
import FieldBar from '../mobile/FieldBar.vue';
import { beginMousePan } from '../mobile/reader-pan';

const props = defineProps<{ text: string; compact?: boolean }>();
const emit = defineEmits<{ close: [] }>();
const search = ref<HTMLInputElement>();
const paper = ref<HTMLPreElement | null>(null);
const query = ref('');
const selected = ref(0);
const progress = ref(0);
const overflowing = ref(false);
const { width, height } = observeSvgSize(paper);
const fragments = computed(() => {
  if (!query.value) return [props.text];
  const literal = query.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return props.text.split(new RegExp('(' + literal + ')', 'gi'));
});
const count = computed(() => Math.floor(fragments.value.length / 2));
function reveal() {
  const page = paper.value;
  const marker = page?.querySelector('mark.picked');
  if (!page || !marker) return;
  const distance = marker.getBoundingClientRect().top - page.getBoundingClientRect().top;
  page.scrollTop += distance - page.clientHeight / 3;
}
function step(direction: number) {
  if (!count.value) return;
  selected.value = (selected.value + direction + count.value) % count.value;
  void nextTick(reveal);
}
function measure() {
  const page = paper.value;
  if (!page) {
    overflowing.value = false;
    return;
  }
  const total = page.scrollHeight - page.clientHeight;
  overflowing.value = total > 1;
  progress.value = total > 1 ? Math.min(1, Math.max(0, page.scrollTop / total)) : 0;
}
function seek(end: number) {
  const page = paper.value!;
  page.scrollTop = page.scrollHeight * end;
}
function clearOrClose() {
  if (query.value) query.value = '';
  else emit('close');
}
function keys(event: KeyboardEvent) {
  if (event.key.toLowerCase() === 'f' && (event.metaKey || event.ctrlKey) && search.value) {
    event.preventDefault();
    event.stopPropagation();
    search.value.focus();
    search.value.select();
  }
}
watch(fragments, () => {
  selected.value = 0;
  if (query.value) void nextTick(reveal);
});
watch([width, height, paper, () => props.text], measure, { flush: 'post' });
</script>

<style scoped>
.route-notes {
  --page: #f8fcff;
  --ink: #081f51;
  --link: #0644c0;
  --line: #cbdff0;
  --edge: clamp(12px, 2cqw, 24px);
  isolation: isolate;
  position: relative;
  width: min(650px, 64%);
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--page);
  color: var(--ink);
  border-left: 5px solid #42ecff;
  box-shadow:
    -12px 0 #10256869,
    -17px 5px 28px #0410363d;
  font:
    800 15px/1.35 'MiSans',
    'Microsoft YaHei UI',
    sans-serif;
  text-align: left;
  animation: page-slide 0.32s cubic-bezier(0.18, 0.83, 0.22, 1);
}
.route-notes *,
.route-notes {
  box-sizing: border-box;
}
.notes-head {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  flex: none;
  gap: 14px;
  padding: 0 var(--edge) 14px;
  height: clamp(76px, 13.5cqh, 108px);
}
.pen-sky {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  z-index: -1;
}
.route-notes .notes-head h3 {
  color: white;
  background: none;
  padding: 0;
  margin: 0;
  font:
    950 clamp(23px, 3.2cqw, 38px)/1.2 'MiSans',
    'Microsoft YaHei UI',
    sans-serif;
  transform: rotate(-4deg) skewX(-9deg);
  text-shadow: 2px 3px #00184e;
}
.notes-count {
  color: #03124a;
  background: #63ffff;
  padding: 3px 9px;
  font-size: 13px;
  transform: skewX(-8deg);
}
.route-notes button {
  font: inherit;
  font-size: 14px;
  font-weight: 850;
  border: none;
  border-radius: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  gap: 5px;
  box-shadow: none;
  background: none;
  color: var(--link);
  cursor: pointer;
}
.route-notes button svg,
.notes-find svg {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  stroke-width: 2.5;
  fill: none;
  flex: none;
}
.notes-head .bp-thinking-close-btn {
  margin-left: auto;
  min-height: 34px;
  padding: 0 16px;
  color: #011255;
  background: #fff;
  clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
}
.notes-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: 12px var(--edge) 15px;
}
.notes-find {
  display: flex;
  gap: 4px;
  min-height: 39px;
  flex: none;
  background: var(--line);
  color: var(--link);
  padding: 3px;
}
.notes-find label {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  padding: 0 9px;
  gap: 7px;
  background: var(--page);
}
.notes-find input {
  flex: 1;
  min-width: 0;
  background: transparent;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  color: var(--ink);
  outline: none;
  font: inherit;
  font-size: 14px;
  font-weight: 650;
}
.notes-find:focus-within {
  background: #2d90fb;
}
.notes-find output {
  font-size: 12px;
  white-space: nowrap;
}
.notes-find button {
  flex: 0 0 32px;
  background: var(--page);
}
.notes-find button:disabled {
  opacity: 0.52;
  cursor: default;
}
.route-notes button:is(:hover, :focus-visible):not(:disabled) {
  color: #061444;
  background: #44efff;
}
.writing-paper {
  position: relative;
  isolation: isolate;
  flex: 1;
  min-height: 0;
  border-left: 2px solid #f5547c96;
}
.route-notes .bp-thinking-page-text,
.blank-page {
  display: block;
  height: 100%;
  overflow-y: auto;
  padding: 0 11px 22px 15px;
  margin: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  color: var(--ink);
  font:
    550 clamp(15px, 1.35cqw, 19px)/1.94 'MiSans',
    'Microsoft YaHei',
    sans-serif;
  background: transparent;
  text-align: left;
  user-select: text;
  scrollbar-color: var(--link) transparent;
  scrollbar-width: thin;
  border: none;
  box-shadow: none;
}
.bp-thinking-page-text mark {
  color: #101548;
  background: #97f5ff;
}
.bp-thinking-page-text mark.picked {
  color: #fff;
  background: #ce2454;
}
.paper-seal {
  position: absolute;
  inset: auto 0 2% auto;
  width: min(71%, 300px);
  height: auto;
  max-height: 36%;
  opacity: 0.15;
  stroke: var(--link);
  color: var(--link);
  pointer-events: none;
  z-index: -1;
}
.notes-index {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  padding: 8px var(--edge) 12px;
}
.notes-index button {
  min-height: 26px;
}
.paper-track {
  flex: 1;
  height: 5px;
  background: var(--line);
}
.paper-track span {
  display: block;
  height: 100%;
  background: var(--link);
  transform-origin: left;
}
:global(.is-midnight-ui .route-notes) {
  --page: #061845;
  --ink: #ecfaff;
  --link: #67ecff;
  --line: #234381;
  color-scheme: dark;
}
.route-notes.is-compact {
  --page: var(--hh-paper);
  --ink: var(--hh-ink);
  --line: var(--hh-rule);
  --link: var(--hh-accent);
  width: 100%;
  border: 0;
  box-shadow: none;
  background: var(--hh-bed);
  font-family: var(--hh-face);
}
.is-compact .notes-body { padding: 12px; gap: 10px; }
.is-compact .notes-find {
  padding: 0;
  gap: 7px;
  background: none;
  min-height: 42px;
}
.is-compact .notes-find label {
  border: 1px solid var(--hh-rule);
  border-radius: 24px;
  padding-inline: 12px;
  background: var(--hh-paper);
}
.is-compact .notes-find label:focus-within { border-color: var(--hh-accent); box-shadow: inset 0 0 0 1px var(--hh-edging); }
.is-compact .notes-find input { font-size: 16px; font-weight: 550; }
.is-compact .notes-find input::placeholder { font-size: 13px; color: var(--hh-detail); }
.is-compact .notes-find svg { stroke-width: 2; }
.is-compact .notes-find button, .is-compact .notes-index button {
  background: var(--hh-paper);
  color: var(--hh-ink);
  border: 1px solid var(--hh-rule);
  border-radius: 22px;
  flex: 0 0 42px;
  height: 42px;
}
.route-notes.is-compact button:is(:active, :focus-visible, :hover):not(:disabled) {
  background: var(--hh-back);
  color: var(--hh-gold);
}
.is-compact .writing-paper {
  border: 1px solid var(--hh-edging);
  border-radius: 3px 14px;
  background: var(--hh-paper);
  box-shadow: inset 0 0 0 3px var(--hh-paper), inset 0 0 0 4px #bc9e6838;
}
.is-compact .bp-thinking-page-text, .is-compact .blank-page {
  font: 520 calc(15px * var(--bp-reading-scale, 1))/1.85 var(--hh-face);
  padding: 17px 19px 22px;
  letter-spacing: .015em;
}
.is-compact .bp-thinking-page-text mark { background: #ffedbb; color: #373525; }
.is-compact .bp-thinking-page-text mark.picked { background: #904127; color: #fff; }
.is-compact .paper-seal { opacity: .13; }
.is-compact .notes-index { padding: 0 13px 10px; gap: 10px; font-variant-numeric: tabular-nums; }
.is-compact .notes-index button { flex-basis: 62px; height: 37px; font-weight: 650; }
.is-compact .paper-track { height: 3px; }
@container theatre (max-height: 435px) {
  .is-compact .notes-body { padding: 8px 12px; gap: 7px; }
  .is-compact .notes-index { padding-bottom: 6px; }
  .is-compact .notes-find { min-height: 36px; }
  .is-compact .notes-find button { height: 36px; flex-basis: 40px; }
}
@keyframes page-slide {
  from {
    transform: translateX(36%);
    opacity: 0;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .quill {
    animation: quill-in 0.7s cubic-bezier(0.13, 0.77, 0.28, 1) both;
  }
}
@keyframes quill-in {
  from {
    translate: -120px 65px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .route-notes {
    animation: none;
  }
}
</style>
