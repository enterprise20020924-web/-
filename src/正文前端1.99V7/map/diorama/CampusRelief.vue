<template>
  <div
    class="campus-model"
    :class="{ 'is-drawing': mark.tool[0], 'is-turning': turning, 'is-ready': ready }"
    @pointerdown.stop
    @pointermove.stop
    @pointerup.stop
    @pointercancel.stop
    @lostpointercapture.stop
    @click.stop
    @wheel.stop.prevent
    @keydown="handleKeys"
    @contextmenu.prevent
  >
    <canvas
      ref="surface"
      class="campus-relief"
      tabindex="0"
      aria-label="立体沙盘，可用方向键平移，Shift 加方向键转动，加减号缩放，数字零复位"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="finish"
      @pointerleave="clearPointer"
      @pointercancel="cancel"
      @lostpointercapture="cancel"
      @wheel.prevent="wheel"
    />
    <div v-if="!ready" class="shore-loading" role="status">正在展开沙盘</div>
    <div ref="badges" class="shore-labels" aria-hidden="true"></div>
    <div class="shore-tools" role="group" aria-label="沙盘视角">
      <button type="button" aria-label="拖动旋转" title="拖动旋转" :aria-pressed="turning" @click="setTurn(true)">
        <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M9 8c-11 3-10 12 5 12 13 0 16-8 5-12M14 3v13m-4-9 4-4 4 4m-8 9 5 4-5 5" />
        </svg><span>旋转</span>
      </button>
      <button type="button" aria-label="拖动平移" title="拖动平移" :aria-pressed="!turning" @click="setTurn(false)">
        <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M14 2v24M2 14h24M9 7l5-5 5 5m0 14-5 5-5-5m-2-2-5-5 5-5m14 0 5 5-5 5" />
        </svg><span>平移</span>
      </button>
      <button
        type="button"
        :aria-label="auto ? '停止环岛' : '环岛巡览'"
        :title="auto ? '停止环岛' : '环岛巡览'"
        :aria-pressed="auto"
        @click="orbit(!auto)"
      >
        <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="14" cy="14" r="11" stroke-dasharray="11 3" />
          <path v-if="!auto" d="M11 8 20 14 11 20Z" fill="currentColor" />
          <path v-else d="M11 9v10m6-10v10" stroke-width="3" />
        </svg><span>{{ auto ? '暂停' : '环岛' }}</span>
      </button>
    </div>
    <div class="shore-zoom" role="group" aria-label="沙盘缩放">
      <button type="button" aria-label="缩小沙盘" :disabled="zoom <= 75" @click="zoomBy(0.8)">
        <svg class="fmap-icon" aria-hidden="true"><use href="#ic-minus" /></svg>
      </button>
      <span>{{ zoom }}%</span>
      <button type="button" aria-label="放大沙盘" :disabled="zoom >= 650" @click="zoomBy(1.25)">
        <svg class="fmap-icon" aria-hidden="true"><use href="#ic-plus" /></svg>
      </button>
      <button type="button" aria-label="沙盘复位" title="沙盘复位" @click="home">
        <svg viewBox="-16 -16 32 32" aria-hidden="true" :style="needleStyle">
          <circle r="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="2 3.5" />
          <path d="M0-14 6 2 0 0-6 2Z" fill="#ff5373" />
          <path d="M0 14 6-2 0 0-6-2Z" fill="currentColor" />
        </svg>
      </button>
    </div>
  </div>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { CampusSchedulePeriod } from '../campus-character-schedule';
import type { PlannedBuilding,ForestState } from '../campus-build-grid';
import { openModel, type CellPoint, type ModelSelection, type SceneView, type ModelLabel } from './scene';

const props = defineProps<{
  campusArt: HTMLCanvasElement;
  phase: CampusSchedulePeriod;
  reduce: boolean;
  plans: PlannedBuilding[];
  forest: ForestState;
  initialView?: SceneView;
  suggested: boolean;
  labels: boolean;
  mark: ModelSelection;
}>();
const emit = defineEmits<{
  hover: [point: CellPoint | null];
  tap: [point: CellPoint | null];
  fallback: [];
  ready: [];
}>();
const surface = shallowRef<HTMLCanvasElement | null>(null),
  badges = shallowRef<HTMLElement | null>(null);
const ready = ref(false),
  zoom = ref(100),
  turning = ref(!props.mark.tool[0] && !props.mark.timber),
  auto = ref(false),
  angle = ref(0);
const needleStyle = computed(() => ({ transform: 'rotate(' + angle.value + 'deg)' }));
const signalController = new AbortController();
const { signal } = signalController;
let scene: Awaited<ReturnType<typeof openModel>>;
const domLabels = new Map<string, HTMLElement>();
function showPlot(point: CellPoint) {
  halt();
  scene?.showPlot(point);
}
function releasePlot() {
  emit('hover', null);
}
watch(()=>props.phase,value=>scene?.setPhase(value));
function drawLabels(camera: SceneView, w: number, h: number, scale: number, tags: ModelLabel[]) {
  const host = badges.value;
  if (!host) return;
  if (!ready.value) {
    ready.value = true;
    emit('ready');
  }
  zoom.value = Math.round(camera.zoom * 100);
  angle.value = Math.round((camera.yaw * 180) / Math.PI);
  const rects: number[][] = [],
    cs = Math.cos(camera.yaw),
    sn = Math.sin(camera.yaw),
    pitch = Math.sin(camera.pitch);
  const chosen = props.mark.locked;
  const max = w < 510 ? 3 : w < 860 ? 6 : 10;
  const visible = new Set<string>();
  const sorted = chosen ? tags.filter(t => t.key === chosen).concat(tags.filter(t => t.key !== chosen)) : tags;
  for (const entry of sorted) {
    const isSelected = entry.key === chosen;
    if (!isSelected && (!props.labels || auto.value || props.mark.tool[0])) continue;
    if (!isSelected && entry.priority >= max && camera.zoom < 1.64) continue;
    if (!isSelected && entry.priority >= 45 && camera.zoom < 2.66) continue;
    if (!isSelected && visible.size >= max + 3) break;
    const dx = entry.x - camera.x,
      dz = entry.z - camera.z;
    const x = Math.round(w * 0.5 + (dx * cs - dz * sn) * scale);
    const offset=entry.depth*pitch*Math.abs(cs)*scale;
    const y = Math.round(h * 0.5 + ((dx * sn + dz * cs) * pitch - entry.height * Math.cos(camera.pitch)) * scale - Math.min(h*.23,offset*.86) - 2);
    const line = entry.title.length * (w < 780 ? 11 : 13) + 23;
    const left = x - line * 0.5,
      top = y - 27;
    if (
      !isSelected &&
      (left < 4 ||
        left + line > w - 4 ||
        top < 4 ||
        y > h - 5 ||
        (top < 69 && (left < 302 || left + line > w - 285)) ||
        (y > h - 60 && left + line > w - 184))
    )
      continue;
    if (isSelected && (x < 0 || x > w || y > h + 42 || y < 0)) continue;
    if (!isSelected && rects.some(([a, b, c]) => x + line * 0.5 > a - 10 && left < c + 10 && Math.abs(b - y) < 35))
      continue;
    visible.add(entry.key);
    rects.push([left, y, x + line * 0.5]);
    let label = domLabels.get(entry.key);
    if (!label) {
      label = host.ownerDocument.createElement('span');
      label.textContent = entry.title;
      host.append(label);
      domLabels.set(entry.key, label);
    }
    label.classList.toggle('is-chosen', isSelected);
    label.style.transform =
      'translate3d(' +
      Math.max(line * 0.5, Math.min(w - line * 0.5, x)) +
      'px,' +
      Math.max(5, Math.min(h - 39, top)) +
      'px,0) translateX(-50%)';
  }
  for (const [key, label] of domLabels)
    if (!visible.has(key)) {
      label.remove();
      domLabels.delete(key);
    }
}
function orbit(enabled: boolean) {
  auto.value = enabled;
  scene?.orbit(enabled);
  scene?.refresh();
  if (enabled) releasePlot();
}
function halt() {
  if (auto.value) orbit(false);
}
function zoomBy(factor: number, x?: number, y?: number) {
  halt();
  scene?.zoom(factor, x, y);
  releasePlot();
}
function home() {
  halt();
  scene?.homeView();
  releasePlot();
}
function focus() {
  halt();
  scene?.focus(props.mark.locked);
}
function setTurn(value: boolean) {
  halt();
  turning.value = value;
}
function wheel(e: WheelEvent) {
  const bounds = surface.value!.getBoundingClientRect();
  zoomBy(Math.exp(-Math.max(-190, Math.min(190, e.deltaY)) * 0.0021), e.clientX - bounds.left, e.clientY - bounds.top);
}
type Touch = { x: number; y: number; x0: number; y0: number };
const fingers = new Map<number, Touch>();
let moved = false,
  rotate = false;
function begin(event: PointerEvent) {
  if (event.button !== 0 || !scene) return;
  const { clientX: x, clientY: y, pointerId: id } = event;
  halt();
  moved = fingers.size > 0;
  rotate = turning.value !== event.shiftKey;
  fingers.set(id, { x, y, x0: x, y0: y });
  surface.value!.setPointerCapture(id);
  if (moved) releasePlot();
}
function find(event: PointerEvent) {
  const r = surface.value!.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)
    return null;
  return scene?.pick(event.clientX - r.left, event.clientY - r.top) ?? null;
}
function move(event: PointerEvent) {
  const point = fingers.get(event.pointerId);
  if (!point) {
    if (!props.mark.timber && !auto.value && !props.suggested && event.pointerType !== 'touch' && !fingers.size) emit('hover', find(event));
    return;
  }
  const { clientX: x, clientY: y } = event;
  if (!moved && Math.hypot(x - point.x0, y - point.y0) < (event.pointerType === 'touch' ? 7 : 4)) return;
  if (!moved) releasePlot();
  moved = true;
  const dx = x - point.x,
    dy = y - point.y;
  if (fingers.size > 1) {
    const other = Array.from(fingers.values()).find(p => p !== point)!;
    const before = Math.hypot(point.x - other.x, point.y - other.y),
      after = Math.hypot(x - other.x, y - other.y);
    const r = surface.value!.getBoundingClientRect();
    if (before > 3 && after > 3) scene?.zoom(after / before, (x + other.x) * 0.5 - r.left, (y + other.y) * 0.5 - r.top);
    scene?.pan(dx * 0.5, dy * 0.5);
  } else if (rotate) scene?.rotate(dx, dy);
  else scene?.pan(dx, dy);
  point.x = x;
  point.y = y;
}
function finish(event: PointerEvent) {
  if (!fingers.has(event.pointerId)) return;
  move(event);
  if (!moved) emit('tap', find(event));
  fingers.delete(event.pointerId);
}
function cancel(event: PointerEvent) {
  fingers.delete(event.pointerId);
}
function clearPointer(event: PointerEvent) {
  if (!fingers.size && !props.suggested && event.pointerType !== 'touch') emit('hover', null);
}
function handleKeys(event: KeyboardEvent) {
  if (event.key === 'Escape') return;
  if (event.key === '0' || event.key === 'Home') home();
  else if (event.key === '=' || event.key === '+') zoomBy(1.25);
  else if (event.key === '-') zoomBy(0.8);
  else if (event.key.startsWith('Arrow')) {
    const x = event.key === 'ArrowLeft' ? 1 : event.key === 'ArrowRight' ? -1 : 0;
    const y = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0;
    halt();
    if (event.shiftKey) scene?.rotate(x * 22, y * 19);
    else scene?.pan(x * 41, y * 41);
    releasePlot();
  } else return;
  event.preventDefault();
  event.stopPropagation();
}
watch(
  () => props.plans,
  next => scene?.setPlans(next),
);
watch(
  () => props.mark,
  (mark, prev) => {
    const toolChanged = mark.tool[0] !== prev.tool[0] || !!mark.timber !== !!prev.timber;
    if (toolChanged || mark.locked !== prev.locked) halt();
    if (toolChanged) turning.value = !mark.tool[0] && !mark.timber;
    scene?.setMark(mark);
  },
);
watch(
  () => props.reduce,
  quiet => {
    if (quiet) halt();
    scene?.motion(quiet);
  },
);
watch(
  () => props.labels,
  () => scene?.refresh(),
);
function lost(event: Event) {
  event.preventDefault();
  if (!signal.aborted) emit('fallback');
}
function fail(error: unknown) {
  if (signal.aborted) return;
  console.error('[校园地图] 沙盘未能展开', error);
  emit('fallback');
}
onMounted(async () => {
  const el = surface.value!;
  el.addEventListener('webglcontextlost', lost);
  const initialPhase=props.phase;
  try {
    scene = await openModel(el, {
      signal,
      campusArt: props.campusArt,
      phase: props.phase,
      plans: props.plans,
      forest: props.forest,
      initialView: props.initialView,
      reduce: props.reduce,
      mark: props.mark,
      view: drawLabels,
      fail,
    });
    if (signal.aborted) return;
    if (!scene) emit('fallback');
    else {
      scene.setMark(props.mark);
      if(props.phase!==initialPhase)scene.setPhase(props.phase);
      if(props.mark.tool[0] && props.mark.hit)showPlot(props.mark.hit);
      else if(props.mark.locked)focus();
    }
  } catch (error) {
    fail(error);
  }
});
onBeforeUnmount(() => {
  surface.value?.removeEventListener('webglcontextlost', lost);
  signalController.abort();
  domLabels.clear();
});
function captureView(){
  return scene?.captureView();
}
defineExpose({focus,showPlot,captureView});
</script>
