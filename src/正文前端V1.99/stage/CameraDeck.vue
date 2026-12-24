<template>
  <div ref="deck" class="shot-deck" :class="{ 'is-open': mode }" @keydown.esc.stop="escape">
    <button v-if="!mode" class="shot-launch" type="button" aria-label="打开镜头试验" title="镜头试验" @click="select('A')">
      <svg viewBox="0 0 28 26" aria-hidden="true">
        <path d="M3 7 23 1 25 6 4 12ZM4 12H26V24H4Z" />
        <path d="m8 6 4 4m3-6 4 4M5 16h20" />
      </svg>
      试镜
    </button>
    <template v-else>
      <div class="shot-strip" role="group" aria-label="镜头试验">
        <svg class="strip-ink" viewBox="0 0 330 46" preserveAspectRatio="none" aria-hidden="true">
          <path d="M12 4 323 1 315 45 0 46Z" fill="#071338" />
          <path d="M10 2H330L315 42 1 44Z" fill="#6ffbff" />
          <path d="M15 5 326 2 311 40 5 41Z" fill="#07153e" />
          <path d="M0 32 6 8 11 5ZM306 45 327 25 319 44Z" fill="#fff" />
        </svg>
        <button
          v-for="m in modes" :key="m" type="button" class="shot-key" :data-mode="m"
          :aria-label="m + ' ' + names[m]" :title="m + ' ' + names[m]" :aria-pressed="mode === m" @click="select(m)">
          <svg v-if="mode === m" viewBox="0 0 50 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M10 5 50 0 39 39 0 40Z" fill="#fff" />
            <path d="M8 2 47 0 36 36 0 37Z" fill="#54f1ff" />
          </svg>
          <b>{{ m }}</b>
        </button>
        <button
          class="shot-tool" type="button" :disabled="disabled || !segments.length"
          :aria-label="playTitle" :title="playTitle" @click="togglePlay">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="playing" d="M6 3h4v18H6Zm8 0h4v18h-4Z" fill="currentColor" stroke="none"/>
            <path v-else d="M6 3 21 12 6 21Z" fill="currentColor" stroke="none"/>
          </svg>
          <span>{{ playing ? '暂停' : resumable ? '继续' : '回放' }}</span>
        </button>
        <button class="shot-tool" type="button" :disabled="disabled || !segments.length" aria-label="从头回放" title="从头回放" @click="start(0)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4m0 6h6m-6 0a8.5 8.5 0 1 1 .3 6"/></svg>
        </button>
        <button class="shot-tool" type="button" aria-label="镜头审计" title="镜头审计" :aria-expanded="details" @click="details = !details">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9V4h5M17 4h5v5M2 15v5h5m10 0h5v-5M6 12h12M12 8v8"/></svg>
          <span>审计</span>
        </button>
        <button class="shot-tool" type="button" title="退出试镜" aria-label="退出试镜" @click="select(null)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 19 19M19 5 5 19"/></svg>
        </button>
      </div>
      <div v-if="mode === 'D'" class="tide-options" role="group" aria-label="对白潮汐">
        <button
          v-for="option in tides" :key="option" type="button"
          :aria-pressed="preset === option" :aria-label="tideLabel[option]" @click="setPreset(option)">
          {{ tideLabel[option] }}
          <svg v-if="preset === option || (preset === 'auto' && level === option)" viewBox="0 0 44 7" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 6Q11 0 23 3T44 0L40 5Q30 8 19 5T0 6Z" :fill="option === 'dark' ? '#ff6597' : '#6effff'" />
          </svg>
        </button>
      </div>
      <section v-if="details" class="shot-audit" :data-side="auditSide" aria-label="本段镜头对照">
        <header><strong>第 {{ index + 1 }} 段</strong><span>{{ source }}</span></header>
        <p>发言&ensp;{{ speaker || '旁白' }}&emsp;原焦点&ensp;{{ beat?.mappedFocus || '未指定' }}</p>
        <button v-for="m in modes" :key="m" type="button" :aria-pressed="mode === m" @click="select(m)">
          <b>{{ m }}</b>
          <span>{{ names[m] }}&emsp;{{ shotName(m) }}<small>{{ reason(m) }}</small></span>
        </button>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { DialogueSegment } from '../types/narrative';
import { frameLabels, type CameraBeat, type CameraMode, type Tide } from '../engine/gal-camera';

const props = defineProps<{
  mode: CameraMode | null;
  beat?: CameraBeat;
  speaker: string | null;
  index: number;
  segments: DialogueSegment[];
  disabled: boolean;
  streaming: boolean;
  pending: boolean;
  failed: boolean;
  location: string;
}>();
const emit = defineEmits<{ mode: [value: CameraMode | null]; jump: [index: number]; tide: [value: Tide] }>();
const modes = ['A', 'B', 'C', 'D'] as const;
const names = { A: '电影运镜', B: '听者反应', C: '综合调度', D: '潮汐对白' };
const tides = ['auto', 'ebb', 'flood', 'dark'] as const;
type Preset = typeof tides[number];
const tideLabel = { auto: '自动', ebb: '退潮', flood: '涨潮', dark: '暗潮' };
const preset = ref<Preset>('auto');
const level = ref<Tide>('flood');
const deck = ref<HTMLElement>();
const details = ref(false);
const playing = ref(false);
const resumable = ref(false);
const playTitle = computed(() => playing.value ? '暂停回放' : resumable.value ? '继续回放' : '整楼回放');
const source = computed(() => {
  const row = props.segments[props.index];
  if (props.streaming) return '正文生成中';
  if (row?.presentation === 'cameo') return '客串';
  return row?.speakerSource === 'map' ? '台词标签' : '本地分段';
});
const auditSide = computed(() => {
  const current = props.mode && props.beat?.shots[props.mode];
  if (!current || current.frame === 'two') return 'middle';
  return current.target === 'npc' ? 'left' : 'right';
});
function shotName(m: CameraMode) {
  const shot = props.beat?.shots[m];
  if (m === 'D' && props.beat) return tideLabel[props.mode === 'D' ? level.value : props.beat.tide];
  return shot ? frameLabels[shot.frame] + ' · ' + shot.subject : '原画面';
}
function reason(m: CameraMode) {
  if (props.streaming) return '生成结束后再调度';
  if (props.mode === m && props.failed) return '立绘不可用，保留场景';
  if (props.mode === m && props.pending) return '等待立绘，保留上一帧';
  if (m === 'D' && preset.value !== 'auto') return '手动锁定水位，点自动恢复';
  return props.beat?.shots[m].reason ?? '等待正文';
}
function select(mode: CameraMode | null) {
  pause();
  preset.value = 'auto';
  if (!mode) details.value = false;
  emit('mode', mode);
}
function escape() {
  if (details.value) details.value = false;
  else if (level.value === 'ebb') setPreset('flood');
  else select(null);
}

// Replay drives the existing local segment index only. Never press the host's continue button.
let host: Document;
let view: Window & typeof globalThis;
let timer: number | undefined;
let expected = -1;
let observer: IntersectionObserver;
let ebbTimer: number | undefined;
let inView = true;
function clearEbb() {
  if (ebbTimer !== undefined) view.clearTimeout(ebbTimer);
  ebbTimer = undefined;
}
function showTide(next: Tide) {
  level.value = next;
  emit('tide', next);
}
function cueTide(travel = false) {
  clearEbb();
  if (props.mode !== 'D' || props.disabled || props.pending || props.failed || !props.beat || !inView || host.hidden) {
    showTide('flood');
    return;
  }
  if (preset.value !== 'auto') return showTide(preset.value);
  const cue = travel ? 'ebb' : props.beat.tide;
  if (cue !== 'ebb') return showTide(cue);
  if (view.matchMedia('(prefers-reduced-motion: reduce)').matches) return showTide('flood');
  showTide('ebb');
  ebbTimer = view.setTimeout(() => {
    ebbTimer = undefined;
    showTide('flood');
    if (playing.value) schedule();
  }, travel ? 2050 : 1460);
}
function setPreset(next: Preset) {
  pause();
  preset.value = next;
  cueTide();
}
watch([() => props.mode, () => props.index, () => props.location, () => props.pending, () => props.disabled,
  () => props.failed, () => props.beat], (now, old) => {
  if (now[0] === 'D' || old[0] === 'D') cueTide(now[2] !== old[2]);
}, { flush: 'post' });
function clearTimer() {
  if (timer !== undefined) view.clearTimeout(timer);
  timer = undefined;
}
function pause() {
  clearTimer();
  expected = -1;
  playing.value = false;
}
function stop() {
  pause();
  resumable.value = false;
}
function schedule() {
  clearTimer();
  if (!playing.value || props.disabled || host.hidden) return pause();
  if (ebbTimer !== undefined) return;
  const line = deck.value?.parentElement?.querySelector<HTMLElement>('.tide-line');
  const text = props.segments[props.index]?.text ?? '';
  const pages = line ? Math.max(1, Math.ceil(line.scrollHeight / Math.max(1, line.clientHeight))) : 1;
  const ms = Math.min(10000, Math.max(2300, 1200 + text.length * 85 / pages));
  timer = view.setTimeout(() => {
    if (props.disabled || host.hidden) return pause();
    if (line && line.clientHeight && line.scrollTop + line.clientHeight < line.scrollHeight - 1) {
      line.scrollTop += line.clientHeight;
      schedule();
    } else if (props.index + 1 < props.segments.length) {
      expected = props.index + 1;
      emit('jump', expected);
    } else stop();
  }, ms);
}
function start(index: number) {
  if (props.disabled || host.hidden || !props.segments.length) return;
  if (preset.value === 'ebb') preset.value = 'auto';
  playing.value = true;
  resumable.value = true;
  if (index === props.index) {
    if (props.mode === 'D') cueTide();
    deck.value?.parentElement?.querySelector('.tide-line')?.scrollTo(0, 0);
    schedule();
  } else {
    clearTimer();
    expected = index;
    emit('jump', index);
  }
}
function togglePlay() {
  if (playing.value) return pause();
  if (!resumable.value) return start(0);
  if (preset.value === 'ebb') setPreset('auto');
  playing.value = true;
  schedule();
}
function onVisibility() {
  if (host.hidden || !inView) {
    pause();
    clearEbb();
    if (preset.value === 'auto' && level.value === 'ebb') showTide('flood');
  }
}
watch(() => props.index, value => {
  if (value !== expected) return stop();
  expected = -1;
  schedule();
}, { flush: 'post' });
watch(() => props.segments, stop);
watch(() => props.disabled, value => { if (value) pause(); });
onMounted(() => {
  host = deck.value!.ownerDocument;
  view = host.defaultView!;
  host.addEventListener('visibilitychange', onVisibility);
  observer = new view.IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    onVisibility();
  });
  observer.observe(deck.value!.closest('.amami-stage')!);
});
onBeforeUnmount(() => {
  stop();
  clearEbb();
  observer.disconnect();
  host.removeEventListener('visibilitychange', onVisibility);
});
</script>

<style scoped>
.shot-deck {
  --deck-center: 44cqw;
  position: absolute;
  z-index: 7;
  left: var(--deck-center);
  top: 1.7cqh;
  translate: -50% 0;
  font: 800 clamp(12px, 1.45cqh, 16px)/1.25 var(--tide-face);
  color: #f8fbff;
}
.shot-deck button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  appearance: none;
  background: none;
  color: inherit;
  padding: 0;
  border: none;
  cursor: pointer;
  font: inherit;
  white-space: nowrap;
}
.shot-deck button:focus-visible { outline: 2px solid #ffea52; outline-offset: -2px; }
.shot-deck button:hover, .shot-tool[aria-expanded='true'] { color: #ffed58; }
.shot-deck button:disabled { opacity: .45; cursor: default; }
.shot-deck svg {
  width: 1.35em;
  height: 1.35em;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linejoin: round;
  stroke-linecap: round;
  pointer-events: none;
}
.shot-deck .shot-launch {
  gap: .4em;
  padding: .64em 1.25em;
  background: #071638e8;
  clip-path: polygon(11% 0,100% 4%,90% 97%,0 100%);
}
.shot-strip {
  display: flex;
  align-items: stretch;
  position: relative;
  height: clamp(36px, 5.6cqh, 52px);
  padding: 2px 11px 3px;
  isolation: isolate;
}
.shot-strip .strip-ink, .shot-strip .shot-key svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  stroke: none;
}
.shot-strip .shot-key {
  isolation: isolate;
  font: italic 500 clamp(17px, 2.85cqh, 26px)/1 var(--tide-numbers);
  min-width: clamp(34px, 4.4cqh, 43px);
  margin: 0 -2px;
}
.shot-strip .shot-key[aria-pressed='true'] { color: #04143c; }
.shot-strip .shot-key b { font-weight: 500; }
.shot-strip .shot-tool {
  min-width: 32px;
  gap: .2em;
  padding: 0 .46em;
}
.shot-deck .tide-options {
  position: absolute;
  top: calc(100% + 5px);
  left: calc(50% + 6cqw);
  translate: -50% 0;
  padding: 1px 9px;
  background: #07133ee8;
  clip-path: polygon(3% 0, 100% 0, 97% 100%, 0 100%);
  display: flex;
  gap: 2px;
}
.shot-deck .tide-options button {
  padding: 6px .54em 8px;
  font-size: .95em;
}
.shot-deck .tide-options button[aria-pressed="true"] { color: #72ffff; }
.shot-deck .tide-options svg {
  position: absolute;
  width: 100%;
  bottom: 1px;
  height: 5px;
  stroke: none;
}
.tide-options + .shot-audit { margin-top: 32px; }
.shot-audit {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  translate: -50% 0;
  width: clamp(272px, 31cqw, 378px);
  background: #060e30f5;
  box-shadow: 3px 4px #31dced, 0 10px 30px #06124342;
  padding: 1em;
  max-height: 60cqh;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  text-align: left;
}
.shot-audit header { display: flex; justify-content: space-between; color: #7cfcff; }
.shot-audit p { margin: .65em 0; font-weight: 550; line-height: 1.55; overflow-wrap: anywhere; }
.shot-audit button {
  width: 100%;
  padding: .58em .42em;
  gap: .8em;
  justify-content: flex-start;
  text-align: left;
  white-space: normal;
  line-height: 1.45;
}
.shot-audit b { font: italic 500 1.7em/1 var(--tide-numbers); color: var(--tide-marker); }
.shot-audit button[aria-pressed='true'] { background: #103886; box-shadow: inset 2px 0 #59f5ff; }
.shot-audit small { display: block; font-size: .93em; font-weight: 500; color: #c1d4ff; }
@container theatre (max-width: 1140px) {
  .shot-deck { --deck-center: 46cqw; }
  .shot-tool span { display: none; }
}
@container theatre (min-width: 696px) {
  .shot-audit {
    left: calc(50% + 50cqw - var(--deck-center));
    width: clamp(234px, 25.5cqw, 362px);
    max-height: 46cqh;
    padding: .8em;
  }
  .shot-audit[data-side='right'] {
    left: calc(50% + 90.5cqw - var(--deck-center));
    top: 9cqh;
    translate: -100% 0;
  }
  .shot-audit[data-side='left'] {
    left: calc(50% + 1.4cqw - var(--deck-center));
    top: 19cqh;
    translate: 0 0;
  }
  .shot-audit button { gap: .48em; padding: .46em .24em; }
}
@container theatre (max-width: 695px) {
  .shot-deck.is-open { top: auto; bottom: 40cqh; left: 50%; }
  .shot-deck:not(.is-open) { top: 15cqh; left: 50%; }
  .shot-audit { top: auto; bottom: calc(100% + 5px); max-height: 45cqh; }
  .shot-deck .tide-options { top: auto; bottom: 100%; left: 50%; }
  .tide-options + .shot-audit { margin-top: 0; bottom: calc(100% + 34px); max-height: 32cqh; }
}
</style>
