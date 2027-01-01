<template>
  <div v-show="visible" class="fmap-board" :style="boardStyle">
    <IslandLayers />
  </div>
  <div class="fmap-sky-day" aria-hidden="true"></div>
  <div class="fmap-sky-sunset" aria-hidden="true"></div>
  <Facilities />
  <div class="fmap-zoom-armor" aria-label="地图缩放控制" @pointerdown.stop @click.stop>
    <CampusLocator
      v-if="visible && locatorImage" :camera="camera" :image="locatorImage" :anchor="anchor" :target="target" :route="route"
    />
    <div class="fmap-zoom-inner">
      <button
        type="button"
        :disabled="zoom <= overviewZoom + 0.002"
        aria-label="缩小地图"
        title="缩小地图"
        @click="emit('zoom', zoom / 1.25)"
      >
        <svg class="fmap-icon"><use href="#ic-minus" /></svg>
      </button>
      <span class="fmap-zoom-pct">{{ Math.round((zoom / overviewZoom) * 100) }}%</span>
      <button
        type="button"
        :disabled="zoom >= maxZoom - 0.002"
        aria-label="放大地图"
        title="放大地图"
        @click="emit('zoom', zoom * 1.25)"
      >
        <svg class="fmap-icon"><use href="#ic-plus" /></svg>
      </button>
      <button
        type="button"
        class="fmap-zoom-fit"
        aria-label="100% 全岛复位"
        title="100% 全岛复位"
        @click="emit('reset')"
      >
        <svg class="fmap-icon"><use href="#ic-fit" /></svg>
      </button>
    </div>
  </div>
  <slot name="popover" :placement="popoverStyle" />
</template>

<script setup lang="ts">
import { computed, type VNode } from 'vue';
import CampusLocator from './CampusLocator.vue';
import type { CampusRegion } from './campus-map-data';
import type { useMapCamera } from './use-map-camera';

const props = defineProps<{
  camera: ReturnType<typeof useMapCamera>;
  visible: boolean;
  cabinOpen: boolean;
  selectedRegion: CampusRegion | null;
  anchor: readonly [number, number] | null;
  target: readonly [number, number] | null;
  locatorImage?: string | null;
  route: string;
}>();
const emit = defineEmits<{ zoom: [value: number]; reset: [] }>();
const slots = defineSlots<{
  default(): VNode[];
  facilities(): VNode[];
  popover(props: { placement?: { left: string; top: string } }): VNode[];
}>();
// Each slot owns its render effect. Camera updates only resize the board and its controls.
const IslandLayers = () => slots.default();
const Facilities = () => slots.facilities();
const { zoom, boardStyle, boardMetrics, viewportSize, overviewZoom, maxZoom } = props.camera;

const popoverStyle = computed(() => {
  if (props.cabinOpen || !props.selectedRegion || viewportSize.value.width <= 580) return undefined;
  const m = boardMetrics.value;
  const {width,height}=props.camera.artwork.value;
  const [x,y]=props.target ?? props.selectedRegion.anchor;
  const ax = m.left + x / width * m.width;
  const ay = m.top + y / height * m.height;
  const cardW = 326;
  const popH = 350;
  const bottomSafe = 76;
  const preferRight = ax + 34 + cardW < viewportSize.value.width - 14;
  const rawLeft = preferRight ? Math.max(14, ax + 28) : Math.max(14, ax - cardW - 28);
  const left = Math.min(viewportSize.value.width - cardW - 14, rawLeft);
  const top = Math.max(14, Math.min(viewportSize.value.height - popH - bottomSafe, ay - popH * 0.42));
  return { left: `${left}px`, top: `${top}px` };
});
</script>
