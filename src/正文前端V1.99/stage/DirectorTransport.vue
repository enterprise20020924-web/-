<template>
  <div ref="controls" class="director-transport" @restart-replay="restart">
    <button type="button" :aria-label="low ? '展开对白' : '退潮看全景'" :title="low ? '展开对白' : '退潮看全景'" @click="toggleWater">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M2 12Q12-3 22 12 12 27 2 12Z" /><circle cx="12" cy="12" r="3.25" />
        <path v-if="low" d="M3 3 21 21" />
      </svg>
    </button>
    <button type="button" :title="title" :aria-label="title" :disabled="disabled" @click="play">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path v-if="running" d="M6 4h4v16H6ZM14 4h4v16h-4Z" />
        <path v-else d="M6 3 21 12 6 21Z" />
      </svg>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Tide } from '../engine/gal-camera';

const props = defineProps<{
  cue: Tide;
  index: number;
  count: number;
  scene: string;
  disabled: boolean;
  identity: string;
}>();
const emit = defineEmits<{ tide: [level: Tide]; jump: [index: number]; clean: [hidden: boolean] }>();
const controls = ref<HTMLElement>();
const running = ref(false);
const resumable = ref(false);
const low = ref(false);
const title = computed(() => running.value ? '暂停回放' : resumable.value ? '继续回放' : '从头回放');
let root: HTMLElement;
let view: Window & typeof globalThis;
let observer: IntersectionObserver;
let visible = true;
let advanceTimer: number | undefined;
let waterTimer: number | undefined;
let swell: Animation | undefined;
let expected = -1;
let mountedAt: number;
let lastChange = -Infinity;
const clearWater = () => {
  if (waterTimer !== undefined) view.clearTimeout(waterTimer);
  waterTimer = undefined;
  swell?.cancel();
  swell = undefined;
};
function pause() {
  if (advanceTimer !== undefined) view.clearTimeout(advanceTimer);
  advanceTimer = undefined;
  running.value = false;
  expected = -1;
}
function reset() {
  pause();
  resumable.value = false;
}
function water(next: Tide, manual = false) {
  emit('clean', manual);
  low.value = next === 'ebb';
  emit('tide', next);
}
function showLine() {
  waterTimer = undefined;
  water(props.cue === 'dark' ? 'dark' : 'flood');
  if (running.value) schedule();
}
function reveal() {
  if (!low.value) return false;
  clearWater();
  showLine();
  return true;
}
function active() {
  return visible && !view.document.hidden && !props.disabled;
}
function applyCue({ opening = false, travel = false, skip = false } = {}) {
  clearWater();
  if (!active() || skip || (props.cue !== 'ebb' && !travel) || view.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showLine();
    return;
  }
  // Drive the persistent panel so late-loading artwork joins the same wave.
  const panel = controls.value!.closest('.tide-dialogue')!;
  const dip = opening ? 0 : 240;
  const rise = 1080;
  const frames = [
    { '--amami-swell': '82%', offset: dip / (dip + rise), easing: 'cubic-bezier(.32,.22,.32,1)' },
    { '--amami-swell': '0%', offset: 1, easing: 'linear' },
  ];
  if (dip) frames.unshift({ '--amami-swell': '0%', offset: 0, easing: 'ease-in-out' });
  water('ebb');
  swell = panel.animate(frames, dip + rise);
  waterTimer = view.setTimeout(showLine, dip + rise / 2);
  schedule();
}
function toggleWater() {
  pause();
  if (!reveal()) {
    clearWater();
    water('ebb', true);
  }
}
function schedule() {
  if (advanceTimer !== undefined) view.clearTimeout(advanceTimer);
  if (!running.value || !active() || low.value) return;
  const line = root.querySelector<HTMLElement>('.tide-line');
  const pages = line ? Math.max(1, Math.ceil(line.scrollHeight / Math.max(1, line.clientHeight))) : 1;
  const duration = Math.min(10500, Math.max(2300, 1150 + (line?.innerText.length ?? 0) * 85 / pages));
  advanceTimer = view.setTimeout(() => {
    if (!active()) return pause();
    if (line && line.clientHeight && line.scrollTop + line.clientHeight < line.scrollHeight - 1) {
      line.scrollTop += line.clientHeight;
      schedule();
    } else if (props.index + 1 < props.count) {
      expected = props.index + 1;
      emit('jump', expected);
    } else reset();
  }, duration);
}
function play() {
  if (running.value) return pause();
  if (!props.count || !active()) return;
  running.value = true;
  if (resumable.value) {
    if (!reveal()) schedule();
    return;
  }
  resumable.value = true;
  if (props.index === 0) {
    root.querySelector('.tide-line')?.scrollTo(0, 0);
    applyCue();
  } else {
    expected = 0;
    emit('jump', 0);
  }
}
function restart() {
  reset();
  play();
}
function onVisibility() {
  if (!active()) {
    pause();
    clearWater();
    if (low.value) showLine();
  }
}
watch(() => props.disabled, onVisibility);
watch([() => props.identity, () => props.scene, () => props.index], (now, old) => {
  if (expected !== props.index) reset();
  expected = -1;
  const at = view.performance.now();
  // The host can restore a saved passage immediately after mounting the stage.
  applyCue({ opening: at - mountedAt < 360, travel: now[1] !== old[1], skip: !running.value && at - lastChange < 360 });
  lastChange = at;
}, { flush: 'post' });
onMounted(() => {
  root = controls.value!.closest('.amami-stage')!;
  view = root.ownerDocument.defaultView!;
  mountedAt = view.performance.now();
  observer = new view.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onVisibility();
  });
  observer.observe(root);
  view.document.addEventListener('visibilitychange', onVisibility);
  applyCue({ opening: true });
});
onBeforeUnmount(() => {
  reset();
  clearWater();
  observer.disconnect();
  view.document.removeEventListener('visibilitychange', onVisibility);
  emit('clean', false);
  emit('tide', 'flood');
});
defineExpose({ reveal, play, toggleWater, pause });
</script>

<style scoped>
.director-transport {
  display: flex;
  gap: .15em;
  margin-right: .28em;
  color: #c9faff;
}
.director-transport button { min-width: 1.96em; }
.director-transport button:hover { color: var(--tide-gold); }
</style>
