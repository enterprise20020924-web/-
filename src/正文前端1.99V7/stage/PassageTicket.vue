<template>
  <button
    ref="tab"
    class="tide-counter passage-ticket"
    type="button"
    :aria-expanded="open"
    :aria-label="'段落回看，当前第 ' + indexLabel + ' 段，共 ' + passages.length + ' 段'"
    title="展开段落回看"
    @click="toggle"
    @keydown.esc.stop="close"
  >
    <svg class="ticket-face" viewBox="0 0 110 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M4 5 107 2 103 15Q95 19 102 24L98 38 0 40Z" fill="#2974ed" />
      <path d="M5 3 108 1 104 14Q95 18 102 23L98 35 0 37 2 24Q10 19 4 15Z" fill="#c6faff"/>
      <path d="M8 5 104 4 100 13Q92 18 98 24L96 33 4 35 6 25Q13 20 8 13Z" fill="#081c4e"/>
      <path d="m81 4-4 28" stroke="#96f5ff" stroke-dasharray="2 2"/>
      <path d="M86 11 93 18 84 25 87 18Z" fill="#82f8ff"/>
    </svg>
    <span><b :key="index">{{ indexLabel }}</b><i>/</i>{{ String(passages.length).padStart(2, '0') }}</span>
    <slot />
  </button>
  <section
    v-if="open"
    ref="panel"
    class="ticket-reel"
    aria-label="段落回看"
    @touchstart.stop
    @touchend.stop
    @keydown.esc.stop.prevent="close"
    @keydown.left.stop.prevent="seek(-1)"
    @keydown.right.stop.prevent="seek(1)"
    @keydown.home.stop.prevent="focus(0)"
    @keydown.end.stop.prevent="focus(passages.length - 1)"
  >
    <header>
      <strong>本楼回看</strong>
      <button type="button" aria-label="向前浏览" @click="seek(-1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m16 4-9 8 9 8" /></svg>
      </button>
      <button type="button" aria-label="向后浏览" @click="seek(1)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m8 4 9 8-9 8" /></svg>
      </button>
      <button type="button" aria-label="收起段落回看" @click="close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 5 14 14M19 5 5 19" /></svg>
      </button>
    </header>
    <div ref="strip" class="ticket-strip" @scroll="readPosition">
      <button
        v-for="s in steps" :key="s.index"
        v-memo="[s, s.index === index, faces[s.index]]"
        type="button" :aria-current="s.index === index ? 'step' : undefined"
        :aria-label="'跳到第 ' + (s.index + 1) + ' 段（' + s.label + '）'"
        @click="select(s.index)"
      >
        <template v-if="faces[s.index] !== undefined">
          <svg class="ticket-stock" viewBox="0 0 234 116" preserveAspectRatio="none" aria-hidden="true">
            <path d="M1 1H233V50Q219 57 233 65V115H1V65Q15 57 1 50Z" fill="var(--stock)" stroke="currentColor" />
            <path d="M12 8H222M12 108H222" stroke="currentColor" stroke-width="4" stroke-dasharray="6 5" opacity=".38"/>
            <path d="M1 1H87L38 15H1ZM153 115 233 95V115Z" fill="currentColor" opacity=".22"/>
          </svg>
          <span class="ticket-who">
            <b>{{ String(s.index + 1).padStart(2, '0') }}</b>
            <span v-if="faces[s.index]" class="ticket-head">
              <img loading="lazy" :src="faces[s.index]!" alt="" @error="failed.add(faces[s.index]!)" />
            </span>
            <CrowdPortrait v-else-if="s.kind === 'npc'" />
            <strong>{{ s.label }}</strong>
          </span>
          <span class="ticket-quote">{{ s.text.slice(0, 88) }}</span>
        </template>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { DialogueSegment } from '../types/narrative';
import { CrowdPortrait } from '../vector/crowd-portrait';
import { subscribeSvgSize } from '../vector/svg-size-observer';

const props = defineProps<{
  index: number;
  passages: DialogueSegment[];
  label: (row: DialogueSegment) => string;
  avatar: (row: DialogueSegment) => string | null;
  disabled: boolean;
}>();
const emit = defineEmits<{ jump: [index: number]; open: [shown: boolean] }>();
const indexLabel = computed(() => String(props.index + 1).padStart(2, '0'));
const open = ref(false);
const tab = ref<HTMLButtonElement>();
const strip = ref<HTMLElement>();
const panel = ref<HTMLElement>();
const steps = computed(() => props.passages.map((p, index) => ({
  index, label: props.label(p), kind: p.kind, text: p.text,
})));
let current = 0;
const failed = ref(new Set<string>());
// 保留全楼可聚焦的按钮和吸附位置。票带一屏最多 7 张，前后各预留一段滑动距离。
const center = ref(0);
const faces = computed(() => {
  const visible: Record<number, string | null> = {};
  const end = Math.min(props.passages.length, center.value + 9);
  for (let i = Math.max(0, center.value - 8); i < end; i++) {
    const p = props.passages[i];
    const src = p.kind === 'narration' ? null : props.avatar(p);
    visible[i] = src && !failed.value.has(src) ? src : null;
  }
  return visible;
});
function reveal(i: number) {
  if (Math.abs(i - center.value) >= 4) center.value = i;
}
function focus(i: number) {
  const row = strip.value!;
  current = Math.max(0, Math.min(props.passages.length - 1, i));
  const b = row.children[current] as HTMLButtonElement | undefined;
  if (!b) return;
  reveal(current);
  row.scrollLeft = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2;
  b.focus({ preventScroll: true });
}
function readPosition() {
  const row = strip.value!;
  if (row.childElementCount < 2) return;
  const first = row.children[0] as HTMLButtonElement;
  const last = row.lastElementChild as HTMLButtonElement;
  const stride = (last.offsetLeft - first.offsetLeft) / (row.childElementCount - 1);
  const nearest = Math.round((row.scrollLeft + (row.clientWidth - first.offsetWidth) / 2) / stride);
  reveal(nearest);
  if (row.children[current] !== row.ownerDocument.activeElement || Math.abs(current - nearest) * stride > row.clientWidth / 2) {
    current = nearest;
  }
}
function seek(direction: number) { focus(current + direction); }
function outside(event: Event) {
  const path = event.composedPath();
  if (!path.includes(tab.value!) && !path.includes(panel.value!)) dismiss();
}
function dismiss() {
  if (!open.value) return;
  open.value = false;
  emit('open', false);
  tab.value?.ownerDocument.removeEventListener('click', outside);
  tab.value?.ownerDocument.removeEventListener('focusin', outside, true);
}
function close() {
  dismiss();
  tab.value?.focus({ preventScroll: true });
}
function select(i: number) {
  close();
  emit('jump', i);
}
function toggle() {
  if (open.value) return close();
  if (props.disabled) return;
  current = center.value = props.index;
  open.value = true;
  emit('open', true);
  const doc = tab.value!.ownerDocument;
  doc.addEventListener('click', outside);
  doc.addEventListener('focusin', outside, true);
}
// Center the strip once the browser has laid out the tickets, before the first paint.
watch(strip, (row, _, onCleanup) => {
  if (!row) return;
  const stop = subscribeSvgSize(row, rect => {
    if (!rect.width) return;
    stop();
    if (row.scrollLeft) readPosition();
    else focus(current);
  });
  onCleanup(stop);
}, { flush: 'post' });
watch(() => [props.index, props.disabled, props.passages], dismiss);
onBeforeUnmount(dismiss);
defineExpose({ dismiss, toggle });
</script>

<style scoped>
.tide-pages .passage-ticket {
  position: relative;
  display: inline-flex;
  isolation: isolate;
  justify-content: center;
  align-items: center;
  width: 5.85em;
  height: 2.2em;
  padding: 0 .95em .18em 0;
  color: #a3efff;
  font: 400 1em/1 var(--tide-numbers);
  transform: rotate(-2deg);
}
.ticket-face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.passage-ticket b { color:white; font-size:1.45em; }
.passage-ticket i { margin: 0 .14em; }
.passage-ticket[aria-expanded=true], .passage-ticket:hover { color:#fff478; }
.ticket-reel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  color: white;
  width: min(92cqw, 1080px);
  max-height: 76cqh;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 8px 11px 10px;
  background: linear-gradient(100deg,#071438 40%,#102985);
  box-shadow: 2px 3px #52efff, 0 6px 25px #01072380;
  z-index: 12;
}
.ticket-reel header { display:flex; align-items:center; gap:4px; margin-bottom:6px; }
.ticket-reel header strong { margin-right:auto; color:var(--tide-marker); margin-left:6px; font-size:1.08em; }
.ticket-reel header button { width:32px; height:30px; }
.ticket-strip {
  display: flex;
  gap: 7px;
  overflow-x:auto;
  padding-bottom:6px;
  position: relative;
  scrollbar-width: thin;
  scrollbar-color: #57dfff #122254;
  overscroll-behavior: contain;
  scroll-snap-type: x proximity;
}
.ticket-strip button {
  isolation:isolate;
  position:relative;
  flex:0 0 clamp(170px,22cqw,254px);
  min-width:0;
  display:flex;
  flex-direction:column;
  align-items:stretch;
  justify-content:center;
  text-align:left;
  color:#b7dcff;
  --stock:#0d2565;
  padding:.86em 1.12em 1.08em;
  height:clamp(100px,14cqh,132px);
  font: 650 clamp(13px,1.7cqh,16px)/1.35 var(--tide-face);
  white-space:normal;
  scroll-snap-align:center;
}
.ticket-strip button:hover, .ticket-strip button:focus-visible { color:white; --stock:#164ad5; }
.ticket-strip button[aria-current] { color:#06103b; --stock:#69f1ff; }
.ticket-stock { position:absolute; inset:0; width:100%; height:100%; z-index:-1; }
.ticket-who { display:flex; align-items:center; gap:.5em; }
.ticket-who b { font: italic 1.62em/1 var(--tide-numbers); }
.ticket-who strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ticket-who :is(.ticket-head,.crowd-portrait) { width:2.6em; height:2.65em; flex:none; overflow:hidden; }
.ticket-head img { display:block; width:100%; height:var(--hh-avatar-height,100%); max-height:none; object-fit:cover; object-position:top; }
.ticket-quote {
  min-height: 2.7em;
  display:-webkit-box;
  -webkit-line-clamp:2;
  -webkit-box-orient:vertical;
  overflow:hidden;
  overflow-wrap:anywhere;
}
@media (prefers-reduced-motion:no-preference) {
  .ticket-reel { transform-origin:90% 100%; animation:ticket-unfold .24s var(--tide-ease) backwards; }
  @keyframes ticket-unfold { from { opacity:0; scale:.76 .25; } }
}
</style>
