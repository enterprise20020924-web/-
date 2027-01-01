<template>
  <div
    ref="root"
    class="training-scope"
    :class="{ 'is-clear': clear, 'tools-open': toolsOpen }"
    tabindex="-1"
    @keydown="keyControl"
    @wheel.prevent.stop="wheel"
  >
    <div
      class="scope-drag"
      aria-label="拖动旋转天体"
      :class="{ 'is-grabbing': dragging }"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
      @dblclick="reset"
    />
    <div class="scope-reticle" aria-hidden="true">
      <svg viewBox="-255 -255 510 510" fill="none" stroke="currentColor">
        <circle r="222" stroke-opacity=".38" stroke-width=".6" stroke-dasharray="83 24 4 9 2 19" />
        <circle r="229" stroke-width="7" pathLength="180" stroke-dasharray=".14 .86" opacity=".52" />
        <path
          v-for="i in 24"
          :key="i"
          :d="i % 6 ? 'M0-224v12' : 'M0-238v42'"
          :transform="'rotate(' + i * 15 + ')'"
          opacity=".65"
        />
        <path d="M-189-189h24m-24 0v24M189 189h-24m24 0v-24m0-354h-24m24 0v24m-378 354h24m-24 0v-24" stroke-width="2" />
        <path d="M-6-241h12L0-230ZM-6 241h12L0 230ZM-241-6V6l11-6Zm482 0V6L230 0Z" stroke="none" fill="currentColor" />
      </svg>
    </div>
    <header class="scope-header">
      <button type="button" class="scope-close" aria-label="退出观测" @click="emit('close')">
        <MapIcon name="back" />返回
      </button>
      <h2 aria-live="polite">{{ bodies[index] }}</h2>
    </header>
    <button
      type="button"
      class="scope-quiet"
      :aria-pressed="clear"
      :title="clear ? '显示观测面板' : '纯净观赏'"
      @click="clear = !clear"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <path d="M2 12Q12-3 22 12 12 27 2 12Z" />
        <circle cx="12" cy="12" r="4" />
        <path v-if="clear" d="M4 3 21 21" />
      </svg>
      <span v-if="handheld">{{ clear ? '显示' : '纯净' }}</span>
    </button>
    <button v-if="handheld" type="button" class="scope-tools" :aria-expanded="toolsOpen" @click="toolsOpen = !toolsOpen">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M2 7h5m6 0h9M2 17h10m6 0h4"/><circle cx="10" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>
      </svg>调节
    </button>
    <div class="scope-instruments">
      <button class="scope-reset" type="button" aria-label="重置视角" title="重置视角" @click="reset">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.9"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M3 11a9 9 0 1 1 3 8m-3-15v7h7" />
          <circle cx="12" cy="12" r="2.2" />
        </svg><span v-if="handheld">复位</span>
      </button>
      <button type="button" title="拉近" aria-label="拉近" :disabled="zoom >= 2.4" @click="magnify(zoom + 0.2)">
        <MapIcon name="plus" />
      </button>
      <output>{{ zoom.toFixed(2) }}×</output>
      <button type="button" title="拉远" aria-label="拉远" :disabled="zoom <= 0.72" @click="magnify(zoom - 0.2)">
        <MapIcon name="minus" />
      </button>
    </div>
    <div v-if="index !== 2" class="scope-phase">
      <span v-if="handheld">光照</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M14 2A10 10 0 1 0 22 16 9.6 9.6 0 0 1 14 2" fill="currentColor" />
      </svg>
      <input
        v-model.number="illumination"
        type="range"
        aria-label="光照角度"
        title="光照角度"
        min="0"
        max="180"
        step="1"
        @input="sunlightChanged"
      />
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor" /></svg>
    </div>
    <nav class="scope-bodies" aria-label="选择观测天体">
      <button v-for="(body, i) in bodies" :key="i" type="button" :aria-pressed="index === i" @click="emit('select', i)">
        <TrainingEmblem :kind="emblems[i]" />
        {{ body }}
      </button>
    </nav>
    <div class="scope-help"><MapIcon name="target" /><span>拖动旋转</span></div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import TrainingEmblem from './TrainingEmblem.vue';
import MapIcon from '../map/MapIcon.vue';
import type { TelescopeView } from './training-three-stage';
const props = defineProps<{ index: number; handheld?: boolean }>();
const emit = defineEmits<{ close: []; select: [index: number]; view: [view: TelescopeView] }>();
const bodies = ['月球', '地球', '太阳'];
const emblems = ['luna', 'terra', 'sol'] as const;
const root = ref<HTMLElement | null>(null);
const clear = ref(false),
  dragging = ref(false);
const zoom = ref(1);
const toolsOpen = ref(false);
const illumination = ref(123);
const touches = new Map<number, { x: number; y: number }>();
let yaw = 0,
  pitch = 0;
function send() {
  emit('view', { yaw, pitch, magnification: zoom.value, sunlight: 180 - illumination.value });
}
function sunlightChanged(event: Event) {
  illumination.value = (event.target as HTMLInputElement).valueAsNumber;
  send();
}
function reset() {
  yaw = props.index === 1 ? -1.83 : 0;
  pitch = props.index === 1 ? 0.28 : 0;
  zoom.value = 1;
  illumination.value = props.index === 0 ? 104 : 126;
  send();
}
function magnify(value: number) {
  zoom.value = Math.min(2.4, Math.max(0.72, value));
  send();
}
function wheel(e: WheelEvent) {
  const speed = e.deltaMode === 0 ? 0.0014 : 0.035;
  magnify(zoom.value * Math.exp(-e.deltaY * speed));
}
function begin(event: PointerEvent) {
  if (event.button !== 0 || touches.size >= 2) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
  dragging.value = true;
}
function move(event: PointerEvent) {
  const old = touches.get(event.pointerId);
  if (!old) return;
  const { clientX: x, clientY: y } = event;
  if (touches.size === 2) {
    const [a, b] = touches.values();
    const other = a === old ? b : a;
    const initial = Math.hypot(old.x - other.x, old.y - other.y);
    if (initial > 3) magnify((zoom.value * Math.hypot(x - other.x, y - other.y)) / initial);
  } else {
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const r = Math.min(bounds.width, bounds.height) * zoom.value * 0.31;
    yaw += (x - old.x) / r;
    pitch = Math.min(1.54, Math.max(-1.54, pitch + (y - old.y) / r));
    send();
  }
  old.x = x;
  old.y = y;
}
function end(event: PointerEvent) {
  touches.delete(event.pointerId);
  dragging.value = touches.size > 0;
}
function keyControl(event: KeyboardEvent) {
  event.stopPropagation();
  if (event.key === 'Escape') {
    if (clear.value) clear.value = false;
    else if (toolsOpen.value) toolsOpen.value = false;
    else emit('close');
    return;
  }
  if ((event.target as HTMLElement).tagName === 'INPUT') return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    emit('select', (props.index + (event.key === 'ArrowRight' ? 1 : 2)) % 3);
  else if (event.key === '+' || event.key === '=') magnify(zoom.value + 0.2);
  else if (event.key === '-') magnify(zoom.value - 0.2);
  else if (event.key === '0') reset();
  else return;
  event.preventDefault();
}
watch(() => props.index, reset);
onMounted(() => {
  reset();
  root.value?.focus({ preventScroll: true });
});
</script>
