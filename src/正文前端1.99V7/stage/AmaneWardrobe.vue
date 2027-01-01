<template>
  <div class="gallery-wardrobe" :class="{ compact }" role="group" aria-label="天音服装" :aria-busy="!!pending">
    <button
      v-for="outfit in amaneOutfits"
      :key="outfit.key"
      type="button"
      :class="[outfit.key, { loading: pending === outfit }]"
      :aria-pressed="active === outfit.art.id"
      :title="'普通正文使用' + outfit.label"
      @click="select(outfit)"
    >
      <svg class="ticket" viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true">
        <path fill="var(--ink)" d="M11 7 300 0 286 64 248 70 0 68Z"/>
        <path fill="var(--edge)" d="M7 5 295 1 280 61 253 67 2 63Z"/>
        <path fill="var(--ink)" d="M8 1 299 0 282 60 0 63Z"/>
        <path fill="var(--face)" d="M13 5 292 4 278 55 6 59Z"/>
        <path fill="var(--edge)" d="M13 5 83 4 54 22 65 20 47 57 5 59ZM218 57 280 40 278 55Z"/>
        <path fill="var(--ink)" d="M13 5 27 5 8 35ZM69 41 60 56 46 58Z"/>
      </svg>
      <svg class="jacket" viewBox="0 0 70 60" aria-hidden="true">
        <path d="M25 4 6 12 2 42 13 46 18 34 15 56 35 51 55 56 52 34 57 46 68 42 64 12 45 4Z" fill="var(--cloth)" stroke="#100e2c" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M6 13 23 6 17 16 5 20ZM64 13 47 6 53 16 65 20Z" fill="#ffd665" stroke="#663e0e" stroke-width="1.2"/>
        <path d="M21 6 35 9 49 6 44 18 35 35 25 18Z" fill="#fffef7" stroke="#182445" stroke-width="2"/>
        <path d="m21 6 8 4 6 25-15-16 5-1ZM49 6l-8 4-6 25 15-16-5-1Z" fill="#172145" stroke="#ffdb74" stroke-width="1.5"/>
        <path d="M28 7 35 9 42 7 40 13 44 21 35 19 26 21 30 13Z" fill="#ad1934" stroke="#510d29" stroke-width="1.5"/>
        <circle cx="35" cy="12" r="3.2" fill="#68dbff" stroke="#ffd464" stroke-width="1.7"/>
        <path stroke="#d2a249" stroke-width="2.4" fill="none" d="m16 50 13-3M54 50l-13-3M4 35l11 4m51-4-11 4M35 35v15"/>
      </svg>
      <span>{{ outfit.label }}</span>
      <svg class="wear-state" viewBox="0 0 26 28" aria-hidden="true">
        <path v-if="pending === outfit" d="M23 14a10 10 0 1 1-10-10"/>
        <path v-else-if="active === outfit.art.id" d="m3 14 7 7L24 5"/>
        <path v-else d="m9 6 9 8-9 8"/>
      </svg>
    </button>
    <span v-if="message" class="wear-message" role="status">{{ message }}</span>
    <div hidden aria-hidden="true"><Warmup /></div>
  </div>
</template>

<script setup lang="ts">
import { ref, shallowRef, watch, type FunctionalComponent } from 'vue';
import { createPortraitSwitch } from '../engine/portrait-switch';
import { amaneOutfits, chooseAmaneOutfit, renderPortrait, type AmaneOutfit } from './mood/cast';

const props = defineProps<{ active: number; mood: number; compact: boolean }>();
const emit = defineEmits<{ wear: [outfit: AmaneOutfit] }>();
const pending = shallowRef<AmaneOutfit | null>(null);
const message = ref('');
const { layers, visible, unavailable } = createPortraitSwitch(
  () => pending.value ? { src: pending.value.art.src!, label: '响木天音' } : null,
  () => null,
);

// 保持两侧旧图，等新衣解码后再同步切换。预热时沿用正文图集的表情切片与备用地址。
const Warmup: FunctionalComponent = () => {
  const next = pending.value;
  if (!next) return null;
  const layer = layers.value.find(item => item.src === next.art.src);
  if (!layer) return null;
  return renderPortrait(layer.src, null,
    { key: layer.key, alt: '', onLoad: layer.load, onError: layer.error },
    { art: next.art, mood: props.mood });
};

function select(outfit: AmaneOutfit) {
  message.value = chooseAmaneOutfit(outfit) ? '' : '本次换装未保存';
  pending.value = outfit.art.id === props.active ? null : outfit;
}
watch(visible, loaded => {
  if (!pending.value || loaded?.src !== pending.value.art.src) return;
  emit('wear', pending.value);
  pending.value = null;
});
watch(unavailable, failed => {
  if (!failed) return;
  pending.value = null;
  message.value = '加载失败，点选重试';
});
</script>

<style scoped>
.gallery-wardrobe {
  position: absolute;
  z-index: 4;
  right: 1.5%;
  top: 51.5%;
  width: 21.6%;
  display: grid;
  gap: clamp(3px, .65cqh, 10px);
  font: 950 clamp(12px, min(1.57cqw, 2.62cqh), 25px)/1 'MiSans', 'Microsoft YaHei UI', sans-serif;
  color: var(--ink);
}
.gallery-wardrobe button {
  --face: var(--paper);
  --edge: var(--accent);
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  height: clamp(31px, min(5.3cqw, 7.7cqh), 82px);
  padding: 0 0 .32em 29%;
  font: inherit;
  color: var(--ink);
  border: 0;
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  touch-action: manipulation;
}
.gallery-wardrobe .council { --cloth: #22315b; }
.gallery-wardrobe .champion { --cloth: #fff5e5; }
.gallery-wardrobe button[aria-pressed='true'] {
  --face: var(--ink);
  --edge: var(--warm);
  color: var(--paper);
}
.gallery-wardrobe button:is(:hover, :focus-visible) {
  color: var(--ink);
  --face: var(--warm);
  --edge: var(--accent);
}
.gallery-wardrobe button:active { translate: 0 2px; }
.ticket { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1; }
.jacket {
  position: absolute;
  left: 2.5%;
  top: -4%;
  width: 23%;
  height: 98%;
  transform: rotate(-9deg);
  filter: drop-shadow(1.5px 1px 0 #fff);
}
.wear-state {
  position: absolute;
  right: 9%;
  top: 24%;
  width: 9%;
  height: 40%;
  fill: none;
  stroke: currentColor;
  stroke-width: 4;
}
button[aria-pressed='true'] .wear-state { stroke: var(--edge); }
.wear-message {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  background: var(--ink);
  color: var(--paper);
  padding: .25em .55em;
  font-size: .86em;
  line-height: 1.25;
}
.compact {
  top: auto;
  left: 3.5%;
  right: auto;
  bottom: calc(max(4.2cqh, var(--bp-safe-bottom, 0px), 14px) + 75px);
  width: 49%;
  grid-template-columns: 1fr 1fr;
  gap: 0;
  font-size: clamp(11px, 3.04cqw, 15px);
}
.compact button {
  height: 44px;
  justify-content: center;
  padding: 0 0 4px;
}
.compact .jacket, .compact .wear-state { display: none; }
.compact button span { position: relative; transform: skew(-6deg); }
.compact button[aria-pressed='true'] span { color: var(--warm); }
.compact button[aria-pressed='true']:is(:hover, :focus-visible) span { color: var(--ink); }
.compact button .ticket path:nth-last-child(2) { opacity: .18; }
.compact button.loading .wear-state {
  display: block;
  top: -5px;
  right: 0;
  width: 17px;
  height: 17px;
  background: var(--paper);
  color: var(--ink);
}
.compact .wear-message { top: auto; bottom: 100%; }
@media (prefers-reduced-motion: no-preference) {
  .loading .wear-state { animation: outfit-spin .8s linear infinite; }
  .gallery-wardrobe button { transition: transform .16s; }
  .gallery-wardrobe:not(.compact) button:hover { transform: translateX(-4%); }
}
@keyframes outfit-spin { to { transform: rotate(360deg); } }
</style>
