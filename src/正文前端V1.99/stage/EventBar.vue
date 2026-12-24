<template>
  <button ref="bar" type="button" class="sea-events" :aria-expanded="open" aria-controls="bp-parallel-events-list">
    <svg class="sea-shore" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H1000V60H0Z" fill="var(--sea-sheet)" />
      <path d="M0 0H235L188 60H0Z" fill="#133edb" />
      <path d="M0 7 202 0 152 60H0Z" fill="#091d64" />
      <path d="M194 60 241 0H259L211 60Z" fill="#32e6ff" />
      <path d="M200 60Q731 54 792 2H1000V60Z" fill="#168eff" opacity=".08" />
      <path d="M396 59Q752 55 827 0M546 58Q791 47 854 0" stroke="#3781f5" fill="none" stroke-opacity=".34" />
      <path d="M800 54 884 1H999L980 60H761Z" fill="#1974ff" opacity=".09" />
      <path d="M976 60 999 15V60Z" fill="#29cffa" />
    </svg>
    <svg class="sea-radar" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="14" stroke="currentColor" stroke-width="1.8" />
      <circle cx="18" cy="18" r="9" stroke="#5cfaff" stroke-dasharray="10 4" stroke-width="1.5" />
      <path d="m18 18 3-15 9 5Z" fill="#4bffff" />
      <path d="M18 15v6m-3-3h6" stroke="white" stroke-width="2" />
      <circle cx="11" cy="12" r="2.4" fill="#ffe65a" />
    </svg>
    <strong id="bp-parallel-events-title">并行事件</strong>
    <b>{{ count }}</b>
    <span>{{ open ? '收起' : '展开' }}</span>
    <svg class="sea-toggle" viewBox="0 0 18 18" aria-hidden="true">
      <path d="m2 6 7 6 7-6" stroke="currentColor" fill="none" stroke-width="2.5" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

defineProps<{ open: boolean; count: number }>();
const bar = ref<HTMLButtonElement>();
let unhide: (() => void) | undefined;
onMounted(() => {
  const floor = bar.value?.ownerDocument.defaultView?.frameElement?.closest('.mes_text');
  const original = floor?.querySelectorAll<HTMLElement>('parallel:not([data-baipo-content-renderer-hidden] *, .TH-render *)');
  const last = original?.item(original.length - 1);
  if (!last) return;
  const display = last.style.display;
  const priority = last.style.getPropertyPriority('display');
  last.style.setProperty('display', 'none', 'important');
  unhide = () => last.style.setProperty('display', display, priority);
});
onBeforeUnmount(() => unhide?.());
</script>

<style>
.sea-events {
  --sea-sheet: #f5fbff;
  position: relative;
  isolation: isolate;
  width: 100%;
  min-height: clamp(46px, 4.5cqi, 62px);
  display: flex;
  align-items: center;
  padding: 0 clamp(14px, 2.2cqi, 32px);
  gap: clamp(6px, 0.8cqi, 14px);
  background: none;
  border: 0;
  color: #0e397d;
  font: 800 clamp(14px, 1.48cqi, 20px)/1 var(--bp-body-font);
  cursor: pointer;
}
.is-midnight-ui .sea-events {
  --sea-sheet: #0b1b52;
  color: #b5eaff;
}
.sea-events .sea-shore {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.sea-events .sea-radar {
  height: 1.9em;
  width: 1.9em;
  color: white;
  transition: transform 0.44s ease;
}
.sea-events strong {
  font-weight: 900;
  letter-spacing: 0.08em;
  color: white;
  transform: skew(-10deg);
}
.sea-events b {
  font:
    400 1.48em/1 Impact,
    'Bahnschrift',
    sans-serif;
  color: #62f4ff;
  transform: skew(-11deg);
  margin-right: auto;
}
.sea-events span {
  font-size: 0.85em;
}
.sea-events .sea-toggle {
  height: 1.24em;
  width: 1.24em;
  transition: transform 0.32s ease;
}
.sea-events[aria-expanded='true'] .sea-toggle {
  transform: rotate(180deg);
}
.sea-events:is(:hover, :focus-visible) .sea-radar {
  transform: rotate(58deg);
}
@container (max-width:870px) {
  .sea-events {
    overflow: hidden;
  }
  .sea-events .sea-shore {
    width: 876px;
    max-width: none;
    max-inline-size: none;
  }
}
</style>
