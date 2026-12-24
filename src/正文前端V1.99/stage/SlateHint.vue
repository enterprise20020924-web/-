<template>
  <span ref="surface" class="slate-hint" :class="{ 'is-night': midnight, 'by-strip': strip }" role="tooltip">
    <svg class="hint-paper" viewBox="0 0 242 52" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 10 17 2 241 0 234 42 225 51 15 50 0 53Z" fill="#020720"/>
      <path d="M6 15 28 1 242 2 231 44 71 52 7 46 1 48Z" fill="#1245ee"/>
      <path d="M10 3 232 1 237 8 227 45 154 46 22 49 3 46Z" fill="#55f7ff"/>
      <path d="M13 2 231 2 238 7 230 42 217 46 6 46Z" fill="#040b29"/>
      <path d="M15 4 229 4 235 8 227 41 214 44 9 44Z" fill="var(--hint-paper)"/>
      <path d="M12 33 17 5 41 5 27 12 33 7 23 16Z" fill="#2363ff" opacity=".19"/>
      <path d="M229 15 230 26 214 43 194 43 215 39Z" fill="#2b94ff" opacity=".22"/>
      <path d="M206 44 221 33 216 41 230 32 219 44Z" fill="#1c56f3"/>
      <path d="M164 46 228 41 215 47ZM10 39 16 44 5 50Z" fill="#6dffff"/>
      <path d="M10 24 2 33 8 17Z" fill="#ffea55"/>
    </svg>
    <svg class="hint-pin" viewBox="0 0 34 19" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 18 24 0 29 18Z" fill="#050c30"/>
      <path d="M3 18 22 4 23 16Z" fill="#51faff"/>
      <path d="M9 18 21 7 26 18Z" fill="var(--hint-paper)"/>
    </svg>
    <svg class="hint-flash" viewBox="0 0 36 42" aria-hidden="true">
      <path d="M16 0 23 14 36 17 22 24 14 42 11 26 0 22 12 15Z" fill="#061233"/>
      <path d="M18 7 20 17 30 18 19 22 15 34 13 24 5 22 15 18Z" fill="#ffe752"/>
      <path d="M25 7 29 0 30 6 35 7 29 9 27 15Z" fill="#59ebff"/>
    </svg>
    <span>{{ text }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';

const props = defineProps<{ anchor: HTMLButtonElement; text: string; midnight: boolean }>();
const surface = ref<HTMLElement | null>(null);
const stage = computed(() => surface.value?.closest<HTMLElement>('.amami-stage') ?? null);
const strip = !!props.anchor.closest('.film-tray');
const size = observeSvgSize(stage);

function position() {
  const el = surface.value;
  const parent = el?.offsetParent;
  const host = stage.value;
  if (!el || !parent || !host || !host.offsetWidth) return;
  const area = host.getBoundingClientRect();
  const scale = area.width / host.offsetWidth;
  if (!scale) return;
  const origin = parent.getBoundingClientRect();
  const rect = props.anchor.getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const x = (rect.left - area.left + rect.width / 2) / scale;
  const edge = (rect.bottom - area.top) / scale;
  const left = Math.max(10, Math.min(host.offsetWidth - w - 10, x - w / 2));
  // Anchor at the strip's lower edge at its midpoint, not the rotated bounding box's lowest corner.
  const base = strip ? (rect.top - area.top + rect.height / 2) / scale + props.anchor.offsetHeight / 2 : edge;
  const top = Math.min(base + (strip ? -2 : 10), host.offsetHeight - h - 9);
  el.style.left = left + (area.left - origin.left) / scale + 'px';
  el.style.top = top + (area.top - origin.top) / scale + 'px';
  el.style.setProperty('--pin', Math.max(22, Math.min(w - 9, x - left)) + 'px');
}
watch([size.width, size.height], position, { flush: 'post' });
onMounted(() => {
  position();
  props.anchor.addEventListener('transitionend', position);
  props.anchor.addEventListener('animationend', position);
});
onBeforeUnmount(() => {
  props.anchor.removeEventListener('transitionend', position);
  props.anchor.removeEventListener('animationend', position);
});
</script>

<style scoped>
.slate-hint {
  --hint-paper: #f4fcff;
  position: absolute;
  z-index: 15;
  isolation: isolate;
  display: grid;
  place-items: center;
  box-sizing: border-box;
  min-height: 3em;
  width: max-content;
  max-width: min(21em, 50cqw);
  padding: .72em 1.52em .9em 1.8em;
  font: 850 clamp(12px, min(1.09cqw, 1.78cqh), 16px)/1.38 var(--tide-face);
  color: #081841;
  white-space: normal;
  text-wrap: balance;
  text-align: center;
  word-break: normal;
  line-break: strict;
  letter-spacing: .018em;
  pointer-events: none;
  transform-origin: var(--pin) 0;
  filter: drop-shadow(0 3px 2px #00103938);
  animation: print-hint .17s .21s ease-out backwards;
}
.slate-hint.is-night { --hint-paper: #102665; color: white; }
.slate-hint svg { position: absolute; z-index: -1; overflow: visible; }
.hint-paper { inset: 0; width: 100%; height: 100%; }
.hint-pin { width: 34px; height: 18px; left: calc(var(--pin) - 24px); top: -11px; }
.hint-flash { width: 1.6em; height: 1.9em; left: -.18em; top: calc(50% - 1.05em); }
.by-strip {
  font-size: clamp(11.5px, min(1cqw, 1.61cqh), 15px);
  min-height: 2.24em;
  padding: .35em 1.47em .48em 1.83em;
  white-space: nowrap;
  max-width: none;
}
.by-strip .hint-pin { height: 10px; top: -6px; }
.by-strip .hint-flash { width: 1.5em; height: 1.65em; top: calc(50% - .9em); }
@keyframes print-hint {
  from { opacity: 0; transform: translateY(-5px) scale(.94); }
}
@media (prefers-reduced-motion: reduce) {
  .slate-hint { animation: none; }
}
</style>
