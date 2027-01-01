<template>
  <section ref="viewer" class="campus-postcards" tabindex="-1" role="dialog" aria-modal="true" aria-label="校园实景"
    @keydown.stop="keys">
    <svg v-if="!handheld" class="album-sea" viewBox="0 0 1200 780" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
      <path d="M0 0H1200V780H0Z" fill="#0a2083"/>
      <path d="M0 0H885L0 417ZM281 780 1200 423V780Z" fill="#0a46f9"/>
      <path d="M0 0H84L0 301ZM497 780 1200 714V780Z" fill="#44edff"/>
      <path d="M0 9 1117 0 0 52ZM0 649 1200 332V592L377 780H0Z" fill="#061453"/>
      <path d="M18 38 917 3M45 778 1200 738M14 743 1112 8" stroke="white" stroke-width="2"/>
      <path d="M0 780H272L0 746ZM951 0 1200 19V0Z" fill="#ff5278"/>
      <circle cx="1132" cy="45" r="310" stroke="#95ffff" stroke-width="5" stroke-dasharray="1 17"/>
      <circle cx="1132" cy="45" r="330" stroke="#95ffff"/>
    </svg>
    <header class="album-heading">
      <PocketChartMark v-if="handheld" kind="rose"/>
      <span class="album-label">{{ region }}</span>
      <span v-if="items.length > 1" class="album-counter">{{ index + 1 }} / {{ items.length }}</span>
      <button class="album-close" type="button" aria-label="返回地图" @click="emit('close')">
        <svg viewBox="0 0 24 24" class="fmap-icon" aria-hidden="true"><path d="M22 12H3M13 3 3 12 13 21"/></svg> 返回地图
      </button>
    </header>
    <div class="album-stage" @pointerdown="begin" @pointerup="swipe">
      <button v-if="items.length > 1" type="button" class="album-switch is-prev" aria-label="上一张实景" @click="go(-1)">
        <svg viewBox="0 0 24 24" class="fmap-icon" aria-hidden="true"><path d="M16 3 6 12 16 21"/></svg>
      </button>
      <figure class="campus-print">
        <div class="album-folio">
          <img v-for="layer in layers" :key="layer.key" :src="layer.src"
            :class="{ 'is-developed': layer.src === visible?.src }" :alt="layer.src === visible?.src ? visible.label : ''"
            draggable="false" decoding="async" @load="layer.load" @error="layer.error"/>
        </div>
        <span v-if="failed" class="album-status" role="status">实景暂时无法显示</span>
        <span v-else-if="!ready" class="album-status" role="status">正在展开实景</span>
        <figcaption>
          <b>{{ photo.caption }}</b>
          <svg class="album-stamp" viewBox="0 0 165 88" fill="none" aria-hidden="true">
            <g transform="rotate(-12 112 44)" stroke="currentColor">
              <circle cx="112" cy="44" r="38" stroke-width="2.3"/>
              <circle cx="112" cy="44" r="33" stroke-width="3" stroke-dasharray="1 4"/>
              <path d="M86 49 99 36 106 43 117 26 137 48M89 53H135M94 58H130M103 63H121"/>
              <path d="M4 23C32 44 52 16 80 33M4 31C32 52 52 24 80 41M4 39C32 60 52 32 80 49" stroke-width="2"/>
              <circle cx="98" cy="27" r="4" fill="currentColor"/>
            </g>
          </svg>
        </figcaption>
      </figure>
      <button v-if="items.length > 1" type="button" class="album-switch is-next" aria-label="下一张实景" @click="go(1)">
        <svg viewBox="0 0 24 24" class="fmap-icon" aria-hidden="true"><path d="M8 3 18 12 8 21"/></svg>
      </button>
    </div>
    <nav v-if="handheld && items.length > 1" class="chart-negatives" aria-label="实景选片">
      <button v-for="(item,i) in items" :key="item.id" type="button" :aria-label="item.caption" :aria-current="i === index"
        @click="index = i">
        <img :src="item.url" alt="" loading="lazy" draggable="false" decoding="async"/>
        <b>{{ String(i + 1).padStart(2,'0') }}</b>
      </button>
    </nav>
    <footer class="album-caption" aria-live="polite">
      <p>{{ photo.purpose }}</p>
      <button v-if="photo.room && photo.id !== first" class="album-choose" type="button" @click="emit('pick', photo.room)">
        选中此处
        <svg viewBox="0 0 24 24" class="fmap-icon" aria-hidden="true"><path d="M3 12 10 19 22 5"/></svg>
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import PocketChartMark from './PocketChartMark.vue';
import { createPortraitSwitch } from '../engine/portrait-switch';
import type { CampusScene } from './campus-map-scenes';

const props = defineProps<{
  handheld?: boolean;
  region: string;
  items: (CampusScene & { id: string; room?: number; purpose: string })[];
  first: string;
}>();
const emit = defineEmits<{ close: []; pick: [id: number] }>();
const viewer = ref<HTMLElement>();
const index = ref(props.items.findIndex(item => item.id === props.first));
const photo = computed(() => props.items[index.value]);
const { layers, visible, unavailable: failed } = createPortraitSwitch(
  () => ({ src: photo.value.url, label: photo.value.caption }),
  () => null,
);
const ready = computed(() => visible.value?.src === photo.value.url);
let startX = 0;
function begin(event: PointerEvent) {
  if ((event.target as Element).closest('button')) return;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  startX = event.clientX;
}
function swipe(event: PointerEvent) {
  if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId)) return;
  const delta = event.clientX - startX;
  if (Math.abs(delta) > 34) go(delta < 0 ? 1 : -1);
}
function go(step: number) {
  if (props.items.length === 1) return;
  index.value = (index.value + step + props.items.length) % props.items.length;
}
function keys(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close');
  else if (event.key === 'ArrowLeft') go(-1);
  else if (event.key === 'ArrowRight') go(1);
  else return;
  event.preventDefault();
}
function alignFrame() {
  const tab = viewer.value?.querySelector<HTMLElement>('.chart-negatives [aria-current=true]');
  if (tab?.parentElement) {
    const rail = tab.parentElement;
    rail.scrollLeft = tab.offsetLeft - (rail.clientWidth - tab.offsetWidth) / 2;
    rail.scrollTop = tab.offsetTop - (rail.clientHeight - tab.offsetHeight) / 2;
  }
}
watch(index, alignFrame, { flush: 'post' });
onMounted(() => {
  viewer.value?.focus({ preventScroll: true });
  if (props.handheld) alignFrame();
});
</script>
