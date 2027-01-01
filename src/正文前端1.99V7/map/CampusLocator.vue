<template>
  <div
    class="atlas-locator"
    :class="{ 'is-expanded': expanded }"
    @pointerdown.stop
    @pointermove.stop
    @pointerup.stop
    @pointercancel.stop
    @click.stop
    @wheel.stop
  >
    <button type="button" class="atlas-toggle" :aria-expanded="expanded"
      :aria-label="expanded ? '收起全岛鸟瞰' : '展开全岛鸟瞰'" :title="expanded ? '收起全岛鸟瞰' : '展开全岛鸟瞰'"
      @click="forced = !expanded">
      <svg viewBox="-20 -20 40 40" fill="none" aria-hidden="true">
        <circle r="16" stroke="currentColor" stroke-width="1.5" />
        <path d="M-19 0H-13M13 0H19M0-19V-13M0 19V13" stroke="currentColor" stroke-width="2"/>
        <path d="M-10 11 3 2 11-11-2-3Z" fill="currentColor"/>
        <path d="M-2-3 11-11 3 2Z" fill="#ff4166"/>
        <circle r="2" fill="#0735b3"/>
      </svg>
      <span v-if="expanded">全岛鸟瞰</span>
      <svg v-if="expanded" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" stroke-width="3"/></svg>
    </button>
    <svg v-if="expanded" class="atlas-scope" :viewBox="'0 0 '+artwork.width+' '+artwork.height" role="img" aria-label="拖动鸟瞰图查看对应区域"
      @pointerdown="locate" @pointermove="move" @lostpointercapture="release">
      <image :width="artwork.width" :height="artwork.height" :href="image" />
      <rect :width="artwork.width" :height="artwork.height" fill="#041147" opacity=".22" />
      <path v-if="route" :d="route" fill="none" stroke="#ffdc69" stroke-width="12" stroke-dasharray="25 14" />
      <rect :x="view.x" :y="view.y" :width="view.width" :height="view.height"
        fill="#87ffff" fill-opacity=".14" stroke="#7bfaff" :stroke-width="15*unit" />
      <circle v-if="anchor" :cx="anchor[0]" :cy="anchor[1]" :r="29*unit" fill="#ff4067" stroke="white" :stroke-width="11*unit" />
      <g v-if="target" :transform="'translate(' + target.join(' ') + ')scale('+unit+')'" stroke="#ffde58" fill="none" stroke-width="13">
        <circle r="38"/><path d="M-62 0H-20M62 0H20M0-62V-20M0 62V20"/>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { useMapCamera } from './use-map-camera';

const props = defineProps<{
  camera: ReturnType<typeof useMapCamera>;
  image: string;
  anchor: readonly [number, number] | null;
  target: readonly [number, number] | null;
  route: string;
}>();
const { viewportSize, boardMetrics, zoom, overviewZoom, artwork } = props.camera;
const unit=computed(()=>artwork.value.width/1672);
const forced = ref<boolean>();
const expanded = computed(() => forced.value ?? (viewportSize.value.width > 820 && viewportSize.value.height > 480 && zoom.value>overviewZoom.value*2.1));
const view = computed(() => {
  const b = boardMetrics.value;
  const {width,height}=artwork.value;
  const sx = width / b.width;
  const sy = height / b.height;
  const pad=8*unit.value;
  const x = Math.max(pad, -b.left * sx);
  const y = Math.max(pad, -b.top * sy);
  return {
    x,
    y,
    width: Math.min(width - pad, (viewportSize.value.width - b.left) * sx) - x,
    height: Math.min(height - pad, (viewportSize.value.height - b.top) * sy) - y,
  };
});
let pointer: { point: DOMPoint; inverse: DOMMatrix; id: number } | null = null;
function locate(event: PointerEvent) {
  if (event.button !== 0 || pointer) return;
  const scope = event.currentTarget as SVGSVGElement;
  const inverse = scope.getScreenCTM()!.inverse();
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse);
  pointer = { point, inverse, id: event.pointerId };
  scope.setPointerCapture(event.pointerId);
  props.camera.focusPoint([point.x, point.y], zoom.value / overviewZoom.value, false);
}
function move(event: PointerEvent) {
  if (pointer?.id !== event.pointerId) return;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(pointer.inverse);
  const scale = boardMetrics.value.width / artwork.value.width;
  props.camera.queuePan((pointer.point.x - point.x) * scale, (pointer.point.y - point.y) * scale);
  pointer.point = point;
}
function release(event: PointerEvent) {
  if (pointer?.id === event.pointerId) pointer = null;
}
</script>
