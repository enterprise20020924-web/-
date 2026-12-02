<template>
  <section
    class="orbit-command"
    :class="{ 'is-open': panelOpen, 'is-locked': disabled }"
    :data-category="selected"
    :data-rotation="rotation"
    :aria-label="`指令转盘：${phaseLabel}`"
    @keydown.esc.stop.prevent="close"
  >
    <svg class="orbit-chassis" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="chassisGradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".99" />
          <stop offset=".55" stop-color="#f0faff" stop-opacity=".97" />
          <stop offset="1" stop-color="#cbe5f0" stop-opacity=".96" />
        </linearGradient>
        <linearGradient :id="`${chassisGradient}-sector`" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#356582" />
          <stop offset=".4" stop-color="#193f59" />
          <stop offset="1" stop-color="#0e2b42" />
        </linearGradient>
        <linearGradient :id="`${chassisGradient}-active`" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#39d6f4" />
          <stop offset=".46" stop-color="#06a9e4" />
          <stop offset="1" stop-color="#007ec9" />
        </linearGradient>
      </defs>
      <path
        class="orbit-dock-body"
        :fill="`url(#${chassisGradient})`"
        d="M329 106 H388 L412 4 H996 L912 356 H328 L352 254 H329 A171 171 0 1 1 329 106 Z"
      />
      <path class="orbit-dock-inset" d="M350 122 H395 L420 18 H978 L901 342 H344 L367 249" />
      <path class="orbit-dock-spine" d="M418 36 L353 310" />
      <path class="orbit-dock-link-shadow" d="M328 180 H378" />
      <path class="orbit-dock-link" d="M328 180 H378 L417 16 H952" />
      <circle class="orbit-dock-pivot" cx="352" cy="180" r="6" />
      <path class="orbit-dock-notch" d="M870 347 H896 L906 311 M433 4 H512 L504 14 H430 Z" />
    </svg>
    <div class="orbit-wheel" @pointermove="trackPointer" @pointerleave="releaseTilt" @pointercancel="releaseTilt">
      <div class="orbit-caption">
        <span>COMMAND / 04</span><b>{{ disabled ? 'STAND BY' : 'YOUR MOVE' }}</b>
      </div>
      <div ref="tilt" class="orbit-tilt">
        <svg class="orbit-bezel" viewBox="0 0 256 256" aria-hidden="true">
          <circle cx="128" cy="128" r="118.5" class="orbit-bezel-base" />
          <circle cx="128" cy="128" r="122" class="orbit-bezel-line" />
          <circle cx="128" cy="128" r="117" class="orbit-bezel-dashes" />
          <circle cx="128" cy="128" r="113.5" class="orbit-bezel-inner" />
          <path d="M 7 88 A 128 128 0 0 1 93 4 M 250 158 A 128 128 0 0 1 169 250" class="orbit-bezel-accent" />
          <path d="M 121 0 H 135 M 0 121 V 135 M 121 256 H 135" class="orbit-bezel-ticks" />
        </svg>
        <div
          ref="rotor"
          class="orbit-rotor"
          :style="{ '--rotation': `${rotation}deg` }"
          role="group"
          aria-label="四分区指令"
        >
          <button
            v-for="(category, index) in categories"
            :key="category.id"
            type="button"
            class="orbit-sector"
            :class="{ 'is-selected': selected === category.id }"
            :style="{ '--sector-angle': `${index * 90}deg`, clipPath: sectorClip }"
            :disabled="disabled || categoryDisabled(category.id)"
            :aria-label="category.label"
            :aria-pressed="panelOpen && selected === category.id"
            :title="
              category.id === 'items' && itemsDisabled
                ? itemsDisabledReason
                : category.id === 'surrender' && surrenderDisabled
                  ? surrenderDisabledReason
                  : category.label
            "
            @click="select(category.id)"
            @keydown="navigate($event, index)"
          >
            <svg viewBox="0 0 256 256" aria-hidden="true">
              <path
                :d="sectorPath"
                class="orbit-sector-fill"
                :fill="`url(#${chassisGradient}-${selected === category.id ? 'active' : 'sector'})`"
              />
              <path d="M 211 58 A 115 115 0 0 1 242 128" class="orbit-sector-edge" />
              <path d="M 216 63 A 110 110 0 0 1 216 193" class="orbit-sector-trim" />
            </svg>
            <span class="orbit-sector-label">
              <i :class="category.icon" aria-hidden="true"></i>
              <strong>{{ category.short }}</strong>
              <small>{{ category.code }}</small>
            </span>
          </button>
        </div>
        <button
          class="orbit-hub"
          type="button"
          :disabled="disabled"
          :aria-label="panelOpen ? '收起指令选项' : '展开指令选项'"
          @click="panelOpen ? close() : select(selected)"
        >
          <span>SELECT</span>
          <b>{{ String(categories.findIndex(category => category.id === selected) + 1).padStart(2, '0') }}</b>
          <small>{{ disabled ? '等待' : panelOpen ? '收起' : '展开' }}</small>
        </button>
        <span class="orbit-pointer" aria-hidden="true"></span>
        <span class="orbit-gloss" aria-hidden="true"></span>
      </div>
    </div>

    <Transition name="orbit-panel">
      <div v-if="panelOpen && !disabled" class="orbit-options" :key="selected">
        <header class="orbit-options-heading">
          <div>
            <span>{{ currentCategory.code }} /</span><strong>{{ currentCategory.label }}</strong>
          </div>
          <button type="button" class="orbit-close" aria-label="收起指令选项" @click="close">
            <i class="fas fa-xmark" aria-hidden="true"></i>
          </button>
        </header>
        <div v-if="selected === 'skills'" class="orbit-mode-tabs">
          <slot name="skill-tabs"></slot>
        </div>
        <div class="orbit-option-scroll" :key="activePanel">
          <slot :name="activePanel"></slot>
        </div>
        <footer class="orbit-options-footer">
          <button type="button" class="orbit-back" @click="close">
            <span><i class="fas fa-arrow-left" aria-hidden="true"></i><b>返回转盘</b></span>
          </button>
          <span class="orbit-footer-hint"><kbd>ESC</kbd> 收起</span>
        </footer>
      </div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';

type Category = 'skills' | 'items' | 'standby' | 'surrender';
type Menu = 'main' | 'skills' | 'items' | 'equipment';
const props = defineProps<{
  modelValue: Menu;
  phaseLabel: string;
  disabled: boolean;
  motionReduced: boolean;
  itemsDisabled: boolean;
  itemsDisabledReason: string;
  surrenderDisabled: boolean;
  surrenderDisabledReason: string;
  bound?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: Menu] }>();
const chassisGradient = `orbit-chassis-${useId()}`;
const categories = computed<{ id: Category; label: string; short: string; code: string; icon: string }[]>(() => [
  {
    id: 'skills',
    label: props.bound ? '挣脱' : '战斗技能',
    short: props.bound ? '挣脱' : '技能',
    code: props.bound ? 'ESCAPE' : 'SKILL',
    icon: props.bound ? 'fas fa-link' : 'fas fa-bolt',
  },
  { id: 'items', label: '物品背包', short: '背包', code: 'SUPPLY', icon: 'fas fa-briefcase-medical' },
  { id: 'standby', label: '跳过 / 待机', short: '待机', code: 'STANDBY', icon: 'fas fa-forward-step' },
  { id: 'surrender', label: '投降选项', short: '投降', code: 'SURRENDER', icon: 'fas fa-flag' },
]);
const selected = ref<Category>('skills');
const auxiliary = ref<'standby' | 'surrender' | null>(null);
const panelOpen = ref(false);
const rotation = ref(0);
const rotor = ref<HTMLElement>();
const tilt = ref<HTMLElement>();
const currentCategory = computed(() => categories.value.find(category => category.id === selected.value)!);
const activePanel = computed(() => auxiliary.value ?? props.modelValue);

function point(radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  return [128 + radius * Math.cos(radians), 128 + radius * Math.sin(radians)];
}
const outerStart = point(111, -42);
const outerEnd = point(111, 42);
const innerEnd = point(54, 42);
const innerStart = point(54, -42);
const sectorPath = `M ${outerStart} A 111 111 0 0 1 ${outerEnd} L ${innerEnd} A 54 54 0 0 0 ${innerStart} Z`;
// The native button hit area follows the ring, leaving the hub and gaps clickable independently.
const clipPoints = [
  ...Array.from({ length: 17 }, (_, i) => point(111, -42 + (84 * i) / 16)),
  ...Array.from({ length: 17 }, (_, i) => point(54, 42 - (84 * i) / 16)),
];
const sectorClip = `polygon(${clipPoints.map(([x, y]) => `${(x / 256) * 100}% ${(y / 256) * 100}%`).join(',')})`;

function orient(category: Category) {
  const angle = -categories.value.findIndex(item => item.id === category) * 90;
  const delta = ((((angle - rotation.value) % 360) + 540) % 360) - 180;
  rotation.value += delta;
  selected.value = category;
}
function select(category: Category) {
  if (props.disabled || categoryDisabled(category)) return;
  orient(category);
  auxiliary.value = category === 'standby' || category === 'surrender' ? category : null;
  panelOpen.value = true;
  emit('update:modelValue', category === 'skills' || category === 'items' ? category : 'main');
}
function categoryDisabled(category: Category) {
  return (category === 'items' && props.itemsDisabled) || (category === 'surrender' && props.surrenderDisabled);
}
function close() {
  panelOpen.value = false;
  auxiliary.value = null;
  emit('update:modelValue', 'main');
}
async function navigate(event: KeyboardEvent, index: number) {
  if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) return;
  event.preventDefault();
  const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
  for (let distance = 1; distance <= categories.value.length; distance++) {
    const next = (index + step * distance + categories.value.length) % categories.value.length;
    if (categoryDisabled(categories.value[next].id)) continue;
    select(categories.value[next].id);
    await nextTick();
    rotor.value?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
    break;
  }
}
watch(
  () => props.modelValue,
  menu => {
    if (menu === 'main') {
      if (!auxiliary.value) panelOpen.value = false;
    } else {
      auxiliary.value = null;
      orient(menu === 'equipment' ? 'skills' : menu);
      panelOpen.value = true;
    }
  },
);
watch(
  () => props.disabled,
  locked => {
    if (locked) close();
  },
);
watch(
  () => props.itemsDisabled,
  locked => {
    if (locked && selected.value === 'items') close();
  },
);
watch(
  () => props.surrenderDisabled,
  locked => {
    if (locked && selected.value === 'surrender') close();
  },
);

let frame = 0;
let lastFrame = 0;
const target = { x: 0, y: 0, lightX: 50, lightY: 50 };
const pose = { ...target };
function paintTilt(time: number) {
  const step = 1 - Math.exp(-Math.min(time - lastFrame || 16, 50) / 65);
  lastFrame = time;
  let moving = false;
  for (const key of ['x', 'y', 'lightX', 'lightY'] as const) {
    pose[key] += (target[key] - pose[key]) * step;
    if (Math.abs(target[key] - pose[key]) > 0.015) moving = true;
    else pose[key] = target[key];
  }
  tilt.value?.style.setProperty('--tilt-x', `${pose.x.toFixed(3)}deg`);
  tilt.value?.style.setProperty('--tilt-y', `${pose.y.toFixed(3)}deg`);
  tilt.value?.style.setProperty('--light-x', `${pose.lightX.toFixed(2)}%`);
  tilt.value?.style.setProperty('--light-y', `${pose.lightY.toFixed(2)}%`);
  frame = moving ? requestAnimationFrame(paintTilt) : 0;
}
function scheduleTilt() {
  if (!frame) {
    lastFrame = performance.now();
    frame = requestAnimationFrame(paintTilt);
  }
}
function trackPointer(event: PointerEvent) {
  if (
    event.pointerType !== 'mouse' ||
    props.disabled ||
    props.motionReduced ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return;
  // Measure the stationary wrapper, not the tilted face, to avoid feedback jitter.
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)));
  const y = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height / 2) / (rect.height / 2)));
  target.x = -y * 12;
  target.y = x * 15;
  target.lightX = 50 + x * 40;
  target.lightY = 50 + y * 40;
  scheduleTilt();
}
function releaseTilt() {
  Object.assign(target, { x: 0, y: 0, lightX: 50, lightY: 50 });
  scheduleTilt();
}
watch(
  () => props.motionReduced || props.disabled,
  reduced => {
    if (!reduced) return;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    Object.assign(target, { x: 0, y: 0, lightX: 50, lightY: 50 });
    Object.assign(pose, target);
    paintTilt(performance.now());
  },
);
onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame);
});
</script>
