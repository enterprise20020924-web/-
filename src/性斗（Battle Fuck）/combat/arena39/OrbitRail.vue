<template>
  <svg ref="face" class="command-arc" viewBox="0 0 640 460" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="tide-core" x1=".92" y1=".16" x2=".2" y2=".82">
        <stop stop-color="#00ecff" />
        <stop offset=".44" stop-color="#009bff" />
        <stop offset="1" stop-color="#1736ff" />
      </linearGradient>
      <linearGradient id="tide-hand" x1="0" x2="1">
        <stop stop-color="#fff6cf" />
        <stop offset=".75" stop-color="#ffe342" />
        <stop offset="1" stop-color="#ffbc17" />
      </linearGradient>
    </defs>
    <g v-if="stellar" transform="translate(152 -73)">
      <g v-once>
        <path :d="arc(405, 18, 109)" stroke="#ffe5aa" stroke-opacity=".7" stroke-width="1.3" />
        <path :d="arc(407, 22, 106)" stroke="#ffe8c0" stroke-opacity=".52" stroke-width="1" stroke-dasharray="2 5" />
        <path :d="arc(311, 15, 100)" stroke="#fce5ad" stroke-opacity=".58" stroke-dasharray="4 6" />
        <path :d="arc(303, 19, 102)" stroke="#f8e0a7" stroke-opacity=".35" />
        <path
          v-for="a of [22, 32, 46, 60, 75, 90, 104]"
          :key="a"
          :transform="'rotate(' + a + ') translate(311 0)'"
          d="M-5 0 0-3 6 0 0 3Z"
          fill="#fff6d6"
        />
      </g>
      <g ref="trail" class="orbit-wake">
        <path :d="arc(302, -10, 10)" stroke="white" stroke-width="2" />
        <path :d="arc(306, -8, 8)" stroke="#ffcf78" stroke-width="5" />
      </g>
      <g ref="needle" class="orbit-needle" data-arc-carriage>
        <path d="M295-15 334 0 295 15 304 0Z" fill="#14152c" stroke="#ffde99" stroke-width="2" />
        <path d="M286 0 306-3 311-11 314-4 331 0 314 4 311 11 306 3Z" fill="#fff6e2" />
        <circle r="3" cx="311" fill="#eba234" />
      </g>
      <path
        :d="arc(309, 29, 108)"
        class="orbit-sensor"
        stroke="transparent"
        stroke-width="46"
        @pointerdown="press"
        @pointermove="track"
        @pointerup="release"
        @lostpointercapture="cancel"
        @pointercancel="cancel"
      />
    </g>
    <g v-else transform="translate(320 230)">
      <g v-once>
        <path d="M-152 16C-111-100 34-167 147-85 34-128-92-73-152 16Z" fill="#061cec" />
        <path d="M-108 86C39 131 115 35 146-59 148 60 69 165-108 86Z" fill="#061059" />
        <circle r="98" fill="#0320ea" />
        <circle r="91" fill="url(#tide-core)" />
        <circle r="79" fill="#020f52" />
        <circle r="80" stroke="#fff" stroke-width="2.2" />
        <path d="M-82-29A88 88 0 0 1 66-56L37-54C-15-80-57-55-82-29Z" fill="#64f9ff" />
        <path d="M87 12A88 88 0 0 1 -30 83L0 70Q61 63 87 12Z" fill="#fff" />
        <path :d="arc(101, -108, -39) + ' ' + arc(101, 70, 140)" stroke="#70f9ff" stroke-width="2.7" />
        <path :d="arc(114, -104, -70) + ' ' + arc(116, 75, 113)" stroke="white" stroke-width="1.4" />
        <path :d="major" stroke="#ecffff" stroke-width="2.6" />
        <path :d="minor" stroke="#65dffd" stroke-width="1.35" />
        <g transform="rotate(-16)">
          <path
            d="M-131 47C-216 43-98-52 61-77 173-95 202-53 120-14 166-61 114-75 34-57-106-24-166 30-131 47Z"
            fill="#003aff"
          />
          <path d="M-136 46C-161 29-110-17 3-50 48-63 91-68 112-62" stroke="#baffff" stroke-width="2.2" />
          <path d="M-137 37C-123 92 98 31 155-34 120 34-123 116-137 37Z" fill="#00eaff" />
        </g>
        <circle r="54" fill="#0028e6" />
        <path d="M-53-3A53 53 0 0 1 49-20Q-5-51-53-3Z" fill="#006cff" />
        <path d="M-39 17C-18 32 29 9 45-22 38 12-13 51-39 17Z" fill="#00eaff" />
        <path d="M-4 46Q5 10 42-8 6-1 6-47-4-8-44 7-10 1-4 46Z" fill="#fff" />
        <path d="M-4 46 1 3 42-8Q6 11-4 46Z" fill="#4cf3ff" />
        <path d="m-32-32 3 8 9 1-8 4v9l-4-8-9-1 8-4Z" fill="#c1fbff" />
      </g>
      <g ref="trail" class="orbit-wake">
        <path :d="arc(88, -30, 30)" stroke="#0cf5ff" stroke-width="12" opacity=".46" />
        <path :d="arc(66, -28, 28)" stroke="white" stroke-width="2" />
      </g>
      <g ref="needle" class="orbit-needle" data-arc-carriage>
        <path :d="arc(90, -17, 17)" stroke="#ffde4d" stroke-width="5" />
        <path d="M31-16 89 0 31 16 46 0Z" fill="#000a38" stroke="#fff" stroke-width="2.7" />
        <path d="M35-12 89 0 35 12 50 0Z" fill="url(#tide-hand)" />
        <path d="M35 12 50 0H89Z" fill="#ffad21" />
        <path d="m66-15 24 15-24 15 31-15Z" fill="#fffbd2" />
      </g>
      <circle
        class="orbit-sensor"
        r="100"
        fill="transparent"
        @pointerdown="press"
        @pointermove="track"
        @pointerup="release"
        @lostpointercapture="cancel"
        @pointercancel="cancel"
        @click.prevent="click"
      />
    </g>
  </svg>
</template>
<script setup lang="ts">
import { onMounted, onBeforeUnmount, watch, ref } from 'vue';
import {
  arc,
  angles as tideAngles,
  stellarAngles,
  marks,
  resolveBearing,
  shortestTurn,
  advanceNeedle,
} from './orbitGeometry';
import type { Tab } from './stage-types';

const props = defineProps<{ target: Tab; active: boolean; reduced: boolean; extra: Tab[]; stellar: boolean }>();
const angles = props.stellar ? stellarAngles : tideAngles;
const emit = defineEmits<{ point: [key: Tab]; select: [key: Tab] }>();
const major = marks(true),
  minor = marks(false);
const face = ref<SVGSVGElement>(),
  needle = ref<SVGGElement>(),
  trail = ref<SVGGElement>();
let aim = angles[props.target],
  current = aim,
  velocity = 0,
  tail = aim,
  last = 0,
  frame = 0;
let toRead: PointerEvent | null = null;
let pointer = -1;
function paint() {
  needle.value?.setAttribute('transform', 'rotate(' + current.toFixed(2) + ')');
  trail.value?.setAttribute('transform', 'rotate(' + tail.toFixed(2) + ')');
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  toRead = null;
  velocity = 0;
  last = 0;
}
function schedule() {
  if (!props.active || frame) return;
  if (!last) last = performance.now();
  frame = requestAnimationFrame(step);
}
function snap() {
  stop();
  aim %= 360;
  current = tail = aim;
  paint();
}
function bearing(event: PointerEvent | MouseEvent) {
  const matrix = face.value?.getScreenCTM();
  if (!matrix || !matrix.a || !matrix.d) return;
  const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  const next = resolveBearing(p.x, p.y, props.extra, props.stellar);
  return props.stellar && (next.angle < 22 || next.angle > 114) ? undefined : next;
}
function inside(r: number) {
  return props.stellar ? r >= 249 && r <= 492 : r >= 18 && r <= 224;
}
function step(now: number) {
  frame = 0;
  if (!props.active) return;
  if (toRead) {
    const next = bearing(toRead);
    toRead = null;
    if (next && inside(next.radius)) {
      emit('point', next.command);
      aim = current + shortestTurn(current, props.reduced ? angles[next.command] : next.angle);
    }
  }
  if (props.reduced) return snap();
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  const next = advanceNeedle(current, velocity, aim, dt);
  current = next.position;
  velocity = next.velocity;
  tail += (current - tail) * (1 - Math.exp(-dt * 24));
  if (Math.abs(current - aim) < 0.025 && Math.abs(velocity) < 1 && Math.abs(tail - aim) < 0.07) return snap();
  paint();
  schedule();
}
function track(e: PointerEvent) {
  if (!props.active || (e.pointerType !== 'mouse' && e.pointerId !== pointer)) return;
  toRead = e;
  schedule();
}
function press(e: PointerEvent) {
  if (!props.active || e.button !== 0 || pointer !== -1) return;
  pointer = e.pointerId;
  (e.currentTarget as SVGCircleElement).setPointerCapture(pointer);
  track(e);
}
function release(e: PointerEvent) {
  if (e.pointerId !== pointer) return;
  cancel();
  const next = bearing(e);
  if (!next || !props.active) return;
  if (!inside(next.radius)) {
    pointAt(props.target);
    return;
  }
  emit('select', next.command);
}
function cancel() {
  pointer = -1;
  toRead = null;
}
function click(e: MouseEvent) {
  if (!props.active || e.detail !== 0) return;
  const next = bearing(e);
  if (next && inside(next.radius)) emit('select', next.command);
}
function pointAt(key: Tab) {
  toRead = null;
  aim = current + shortestTurn(current, angles[key]);
  if (props.reduced || !props.active) snap();
  else schedule();
}
watch(
  () => props.active,
  active => {
    cancel();
    if (!active) stop();
    else pointAt(props.target);
  },
);
watch(
  () => props.reduced,
  () => pointAt(props.target),
);
onMounted(snap);
onBeforeUnmount(stop);
defineExpose({ pointAt });
</script>
