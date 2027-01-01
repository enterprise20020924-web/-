<template>
  <div
    ref="root"
    class="bp-reading-settings"
    :class="{ 'is-open': open, 'is-night': isMidnightMode }"
    @keydown="handleKeydown"
    @touchstart.stop
    @touchend.stop
  >
    <button
      ref="trigger"
      type="button"
      class="bp-reading-settings-trigger"
      :aria-label="chat ? '字号与头像设置' : '字号与立绘设置'"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="panelId"
      :title="$slots.trigger ? undefined : chat ? '调整字号与聊天头像' : '调整字号与立绘大小'"
      :aria-description="triggerHelp"
      @click="toggle"
    >
      <slot v-if="$slots.trigger" name="trigger" :percent="textSizePercent" />
      <svg v-else class="bp-reading-settings-glyph" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4.5 18 9.2 6h1.6L15.5 18M6.5 14h7" />
        <path
          d="M16.5 12.2c.6-.8 1.5-1.2 2.5-1.2 1.5 0 2.5.9 2.5 2.4V18M21.5 14.8c-.5-.3-1.2-.5-2-.5-1.6 0-2.8.8-2.8 2s1 1.9 2.4 1.9c1.1 0 1.9-.5 2.4-1.3"
        />
      </svg>
      <span v-if="!$slots.trigger" class="bp-reading-settings-label">字号</span>
    </button>
    <Transition name="bp-reading-popover">
      <section v-if="open" :id="panelId" class="bp-reading-settings-panel" role="dialog" :aria-label="chat ? '字号与头像设置' : '字号与立绘设置'">
        <slot name="jacket" />
        <header>
          <svg v-if="!$slots.jacket" viewBox="0 0 280 56" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0H280V42L0 53Z" fill="#0a1a62" />
            <path d="M0 0H163L84 48 0 52Z" fill="#0240f1" />
            <path d="M0 32 40 0H67L0 36ZM142 0H161L109 29Z" fill="#5b98ff" />
            <path d="M0 52 145 46 54 56H0ZM191 52 280 31V44Z" fill="#4ef8ff" />
            <path d="M212 2 223 2 197 12Z" fill="#ff557e" />
          </svg>
          <strong>{{ phonePresentation ? '阅读设置' : '正文字号' }}</strong>
          <output :for="sliderId" aria-live="polite"><small v-if="phonePresentation">字号</small>{{ textSizePercent }}<span>%</span></output>
          <button type="button" class="bp-reading-close" aria-label="关闭显示设置" @click="close(true)">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg>
          </button>
        </header>
        <div class="bp-reading-size-stepper">
          <button
            type="button"
            aria-label="缩小字号"
            :disabled="textSizePercent <= TEXT_SIZE_MIN"
            @click="setTextSize(textSizePercent - TEXT_SIZE_STEP)"
          >
            A−
          </button>
          <input
            :id="sliderId"
            ref="slider"
            class="bp-reading-size-slider"
            type="range"
            aria-label="正文字号比例"
            :aria-valuetext="`${textSizePercent}%`"
            :min="TEXT_SIZE_MIN"
            :max="TEXT_SIZE_MAX"
            :step="TEXT_SIZE_STEP"
            :value="textSizePercent"
            :style="{
              '--reading-progress': `${((textSizePercent - TEXT_SIZE_MIN) / (TEXT_SIZE_MAX - TEXT_SIZE_MIN)) * 100}%`,
            }"
            @input="previewSize(($event.target as HTMLInputElement).value)"
            @change="finishDrag"
            @pointercancel="finishDrag"
            @blur="finishDrag"
          />
          <button
            type="button"
            aria-label="放大字号"
            :disabled="textSizePercent >= TEXT_SIZE_MAX"
            @click="setTextSize(textSizePercent + TEXT_SIZE_STEP)"
          >
            A+
          </button>
        </div>
        <div class="bp-reading-size-presets" role="group" aria-label="字号档位">
          <button
            v-for="preset in presets"
            :key="preset.value"
            type="button"
            :aria-label="preset.value === 100 ? '恢复默认字号' : `${preset.label}字号，${preset.value}%`"
            :aria-pressed="textSizePercent === preset.value"
            @click="setTextSize(preset.value)"
          >
            <span :style="{ fontSize: preset.value / 100 + 'em' }">{{ preset.label }}</span>
            <small v-if="$slots.jacket">{{ preset.value }}%</small>
          </button>
        </div>
        <ChatAvatarChoice v-if="chat" />
        <div v-else class="bp-reading-portrait-section">
          <strong>立绘取景</strong>
          <div class="bp-reading-size-presets bp-reading-portrait-presets" role="group" aria-label="立绘大小档位">
            <button
              type="button"
              :aria-label="phonePresentation ? '及膝立绘' : '全身立绘'"
              :aria-pressed="portraitSizePercent === 100"
              @click="setPortraitSize(100)"
            >
              <slot v-if="$slots.shot" name="shot" :scale="100" />
              <svg v-else viewBox="0 0 28 24" aria-hidden="true">
                <path d="M2 8V3H8M20 3H26V8M26 16V21H20M8 21H2V16M10 12 11 9H17L18 12M14 9V14M11 20 14 14 17 20" />
                <circle cx="14" cy="5" r="2" />
              </svg>
              {{ phonePresentation ? '及膝' : '全身' }}
            </button>
            <button
              type="button"
              aria-label="经典立绘大小，1.2倍"
              :aria-pressed="portraitSizePercent === 120"
              @click="setPortraitSize(120)"
            >
              <slot v-if="$slots.shot" name="shot" :scale="120" />
              <svg v-else viewBox="0 0 28 24" aria-hidden="true">
                <path d="M2 8V3H8M20 3H26V8M26 16V21H20M8 21H2V16" />
                <circle cx="14" cy="9" r="3" />
                <path d="M8 19Q9 14 14 14T20 19Z" />
              </svg>
              经典
            </button>
            <button
              type="button"
              :aria-label="phonePresentation ? '特写立绘大小，1.6倍' : 'ADV 立绘大小，1.6倍'"
              :aria-pressed="portraitSizePercent === 160"
              @click="setPortraitSize(160)"
            >
              <slot v-if="$slots.shot" name="shot" :scale="160" />
              <svg v-else viewBox="0 0 28 24" aria-hidden="true">
                <path d="M2 8V3H8M20 3H26V8M26 16V21H20M8 21H2V16" />
                <circle cx="14" cy="10" r="6" />
                <path d="M6 20Q14 14 22 20" />
              </svg>
              特写
            </button>
          </div>
        </div>
        <div v-if="!$slots.trigger" class="bp-reading-portrait-section">
          <strong>主题</strong>
          <div class="bp-reading-size-presets bp-reading-portrait-presets" role="group" aria-label="显示主题">
            <button
              type="button"
              aria-label="切换日间模式"
              :aria-pressed="!isMidnightMode"
              @click="isMidnightMode && toggleMidnightMode()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
              </svg>
              日间
            </button>
            <button
              type="button"
              aria-label="切换午夜模式"
              :aria-pressed="isMidnightMode"
              @click="!isMidnightMode && toggleMidnightMode()"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M11 3a9 9 0 1 0 10 11A8 8 0 0 1 11 3ZM18 3V9M15 6H21" />
              </svg>
              午夜
            </button>
          </div>
        </div>
      </section>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { defineAsyncComponent, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import {
  normalizeNarrativeTextSize,
  TEXT_SIZE_MAX,
  TEXT_SIZE_MIN,
  TEXT_SIZE_STEP,
  useNarrativeTextSize,
} from './narrative-text-size';
import { useNarrativePortraitSize } from './narrative-portrait-size';
import { useNarrativeChatTheme } from './narrative-chat-theme';

const ChatAvatarChoice = defineAsyncComponent(() => import(/* webpackChunkName: "bubble-chat" */ './ChatAvatarChoice.vue'));
defineProps<{ triggerHelp?: string; chat?: boolean }>();
const { textSizePercent, setTextSize } = useNarrativeTextSize();
const emit = defineEmits<{ panel: [open: boolean] }>();
const { portraitSizePercent, setPortraitSize } = useNarrativePortraitSize();
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const phonePresentation = usePhonePresentation();

const root = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const slider = ref<HTMLInputElement | null>(null);
const open = ref(false);
const panelId = `reading-settings-${useId()}`;
const sliderId = `${panelId}-size`;
const presets = [
  { label: '小', value: 90 },
  { label: '默认', value: 100 },
  { label: '大', value: 120 },
  { label: '特大', value: 140 },
];
let pendingSize: number | undefined;
let previewFrame = 0;
function previewSize(value: string) {
  pendingSize = normalizeNarrativeTextSize(value);
  if (previewFrame) return;
  previewFrame = requestAnimationFrame(() => {
    previewFrame = 0;
    if (pendingSize !== textSizePercent.value) {
      window.dispatchEvent(new CustomEvent('amami-narrative-text-size-change', { detail: pendingSize }));
    }
  });
}
function finishDrag() {
  if (pendingSize === undefined) return;
  cancelAnimationFrame(previewFrame);
  previewFrame = 0;
  setTextSize(pendingSize);
  pendingSize = undefined;
}

async function toggle() {
  open.value = !open.value;
  if (open.value) {
    await nextTick();
    slider.value?.focus({ preventScroll: true });
  }
}
function close(restoreFocus = false) {
  open.value = false;
  if (restoreFocus) trigger.value?.focus({ preventScroll: true });
}
function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !open.value) return;
  event.stopPropagation();
  if (event.key === 'Escape' && open.value) {
    event.preventDefault();
    close(true);
  }
}
function handleOutside(event: Event) {
  if (open.value && !event.composedPath().includes(root.value as HTMLElement)) close();
}
watch(
  open,
  (visible, _, onCleanup) => {
    emit('panel', visible);
    if (!visible) return;
    const doc = root.value!.ownerDocument;
    doc.addEventListener('pointerdown', handleOutside);
    doc.addEventListener('focusin', handleOutside);
    onCleanup(() => {
      doc.removeEventListener('pointerdown', handleOutside);
      doc.removeEventListener('focusin', handleOutside);
      finishDrag();
    });
  },
  { flush: 'sync' },
);
onBeforeUnmount(finishDrag);
</script>

<style scoped>
.bp-reading-settings {
  --page: #f8fcff;
  --ink: #071b5b;
  --muted: #deedff;
  --line: #b2d6f8;
  --picked: #1142df;
  --picked-ink: white;
  position: relative;
  display: flex;
}
.bp-reading-settings.is-night {
  --page: #091953;
  --ink: #f7feff;
  --muted: #183475;
  --line: #4169b4;
  --picked: #49f1ff;
  --picked-ink: #041953;
}
.bp-reading-settings button {
  background: transparent;
  color: inherit;
  font: inherit;
  border: none;
  border-radius: 0;
  padding: 0;
  cursor: pointer;
}
.bp-reading-settings-trigger {
  height: 100%;
}
.is-open .bp-reading-settings-trigger {
  box-shadow: inset 0 -3px #1679fe;
}
.bp-reading-settings-panel {
  position: absolute;
  right: -28px;
  top: calc(100% + 8px);
  width: min(288px, calc(100cqw - 25px));
  max-height: calc(95cqh - 52px - var(--bp-safe-top, 0px));
  box-sizing: border-box;
  padding: 0 14px 12px;
  background: var(--page);
  color: var(--ink);
  font: 850 14px/1.25 var(--tide-face);
  text-align: left;
  letter-spacing: 0;
  text-shadow: none;
  box-shadow:
    4px 5px #0533b8,
    0 10px 26px #0013485c;
  border-bottom: 4px solid #54efff;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  transform-origin: 80% 0;
}
.bp-reading-settings-panel header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  isolation: isolate;
  padding: 0 9px 9px 17px;
  margin: 0 -14px 7px;
  height: 56px;
  color: white;
}
.bp-reading-settings-panel header > svg {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
}
.bp-reading-settings-panel header strong {
  font-size: 18px;
  color: #fff;
  transform: rotate(-5deg) skew(-9deg);
}
.bp-reading-settings-panel output {
  font: 400 31px/1 var(--tide-numbers);
  color: #66fbff;
  transform: skew(-6deg);
  text-align: center;
}
.bp-reading-settings-panel output span {
  font-size: 0.65em;
  margin-left: 4px;
}
.bp-reading-settings-panel button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 38px;
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
  background: var(--muted);
  color: var(--ink);
  transition:
    background-color 0.15s,
    color 0.15s;
}
.bp-reading-settings-panel .bp-reading-close {
  width: 38px;
  background: transparent;
  color: white;
  margin: 0;
}
.bp-reading-settings-panel button[aria-pressed='true'] {
  background: var(--picked);
  color: var(--picked-ink);
  box-shadow: inset 0 -3px #5deeff;
}
.is-night .bp-reading-settings-panel button[aria-pressed='true'] {
  box-shadow: inset 0 -3px white;
}
.bp-reading-settings-panel button:disabled {
  opacity: 0.4;
  cursor: default;
}
.bp-reading-settings-panel button:not(:disabled, :active, [aria-pressed='true']):is(:hover, :focus-visible) {
  background: #6ae6ff;
  color: #001644;
}
.bp-reading-settings-panel :is(input, button):focus-visible {
  outline: 2px solid #eb4166;
  outline-offset: -3px;
}
.bp-reading-size-stepper {
  display: grid;
  grid-template-columns: 45px 1fr 45px;
  align-items: center;
  gap: 10px;
  font:
    900 17px/1 'Bahnschrift',
    sans-serif;
  margin-bottom: 7px;
}
.bp-reading-size-slider {
  display: block;
  width: 100%;
  min-width: 0;
  height: 34px;
  margin: 0;
  padding: 0;
  border: 0;
  appearance: none;
  background: linear-gradient(to right, var(--picked) var(--reading-progress), var(--line) var(--reading-progress))
    center/100% 5px no-repeat;
  cursor: pointer;
  touch-action: pan-y;
}
.bp-reading-size-slider::-webkit-slider-thumb {
  appearance: none;
  width: 17px;
  height: 22px;
  transform: skew(-9deg);
  border: 3px solid #0e2375;
  background: #4eeefa;
  box-shadow: 2px 2px #3062f3;
}
.bp-reading-size-slider::-moz-range-thumb {
  width: 13px;
  height: 18px;
  border: 3px solid #0e2375;
  background: #4eeefa;
}
.bp-reading-size-presets {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 3px;
}
.bp-reading-portrait-section {
  display: grid;
  grid-template-columns: 4.5em 1fr;
  align-items: center;
  gap: 5px;
  padding-top: 9px;
  border-top: 1px solid var(--line);
  margin-top: 9px;
}
.bp-reading-portrait-presets {
  grid-template-columns: 1fr 1fr;
}
.bp-reading-portrait-presets:has(> :nth-child(3)) {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.bp-reading-portrait-presets:has(> :nth-child(3)) button {
  gap: 2px;
  white-space: nowrap;
  font-size: 13px;
}
.bp-reading-portrait-presets:has(> :nth-child(3)) button svg {
  width: 16px;
}
@container theatre (max-height: 420px) {
  .bp-reading-settings-panel {
    padding-bottom: 8px;
    top: calc(100% + 6px);
  }
  .bp-reading-settings-panel header {
    height: 47px;
    margin-bottom: 5px;
  }
  .bp-reading-settings-panel button {
    min-height: 33px;
  }
  .bp-reading-portrait-section {
    padding-top: 6px;
    margin-top: 6px;
  }
  .bp-reading-size-stepper {
    margin-bottom: 5px;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .bp-reading-popover-enter-active,
  .bp-reading-popover-leave-active {
    transition:
      opacity 0.15s,
      transform 0.22s var(--tide-ease);
  }
  .bp-reading-popover-enter-from,
  .bp-reading-popover-leave-to {
    opacity: 0;
    transform: translateY(-9px) rotate(-3deg) scale(0.95);
  }
}
</style>
