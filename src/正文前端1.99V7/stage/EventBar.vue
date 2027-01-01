<template>
  <button ref="bar" type="button" class="sea-events" :aria-expanded="open" aria-controls="bp-parallel-events-list">
    <svg class="sea-shore" viewBox="0 0 1000 50" preserveAspectRatio="none" aria-hidden="true">
      <path fill="var(--brief-paper)" d="M0 0H1000V50H0Z" />
      <path d="M0 49H1000M0 2H1000" fill="none" stroke="var(--brief-rule)" stroke-width="2" />
      <path d="M481 45 913 5H985L793 44 846 19 572 46Z" fill="var(--brief-flash)" />
      <path d="M198 50 437 45 598 50ZM667 39 914 9 826 30 975 7" fill="none" stroke="var(--brief-rule)" />
    </svg>
    <svg class="briefing-spine" viewBox="0 0 242 48" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H235L179 48H0Z" fill="var(--brief-primary)" />
      <path d="M0 2H211L172 48H0Z" fill="var(--brief-ink)" />
      <path d="M0 0H123L0 7ZM182 48 239 0H218L204 22 192 29 198 26 165 48Z" fill="var(--brief-edge)" />
      <path d="M0 46 129 42 60 48H0Z" fill="var(--brief-primary)" />
    </svg>
    <svg class="sea-radar" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="14" stroke="currentColor" stroke-width="2" stroke-dasharray="34 3 10 2" />
      <circle cx="18" cy="18" r="9" stroke="var(--brief-edge)" stroke-dasharray="10 4" stroke-width="2" />
      <path d="m18 18 3-15 9 5Z" fill="var(--brief-edge)" />
      <path d="M18 15v6m-3-3h6" stroke="white" stroke-width="2" />
      <circle cx="11" cy="12" r="2.4" fill="var(--brief-spark)" />
    </svg>
    <strong id="bp-parallel-events-title">并行事件</strong>
    <b class="briefing-count">{{ count }}</b>
    <span class="sea-peek" aria-hidden="true">
      <span v-for="(person, i) in preview" :key="person.character + i" class="sea-contact">
        <i>
          <img
            v-if="person.avatarUrl && !failed.has(person.avatarUrl)"
            alt=""
            :src="person.avatarUrl"
            decoding="async"
            loading="lazy"
            @error="failed.add(person.avatarUrl!)"
          />
          <CrowdPortrait v-else />
        </i>
        <span>{{ person.character }}</span>
      </span>
    </span>
    <span class="sea-key">
      <svg class="sea-key-face" viewBox="0 0 106 36" preserveAspectRatio="none" aria-hidden="true">
        <path d="M17 1H106L96 36H8Z" fill="var(--brief-ink)" />
        <path d="M17 0H105L96 31H10Z" fill="var(--brief-primary)" />
        <path d="M11 1 2 29 5 10 0 30 5 34 14 1ZM60 35 97 28 96 35Z" fill="var(--brief-edge)" />
      </svg>
      {{ open ? '收起' : '展开' }}
      <svg class="sea-toggle" viewBox="0 0 18 18" aria-hidden="true">
        <path d="m2 6 7 6 7-6" stroke="currentColor" fill="none" stroke-width="2.5" />
      </svg>
    </span>
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { CrowdPortrait } from '../vector/crowd-portrait';

defineProps<{ open: boolean; count: number; preview: { character: string; avatarUrl: string | null }[] }>();
const failed = ref(new Set<string>());
const bar = ref<HTMLButtonElement>();
let unhide: (() => void) | undefined;
onMounted(() => {
  const floor = bar.value?.ownerDocument.defaultView?.frameElement?.closest('.mes_text');
  const original = floor?.querySelectorAll<HTMLElement>(
    'parallel:not([data-baipo-content-renderer-hidden] *, .TH-render *)',
  );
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
/* The outer message scrolls. A second gutter would narrow only the growing event frame. */
html:has(body > #app .bp-parallel-events-mirror:not(.is-collapsed)) {
  scrollbar-width: none;
}
.bp-parallel-events-mirror {
  container: event-rail / inline-size;
}
.bp-parallel-events-mirror .sea-events {
  display: flex;
  align-items: center;
  gap: clamp(6px, 0.78cqi, 11px);
  padding: 0 clamp(12px, 1.6cqi, 24px);
  isolation: isolate;
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-height: var(--brief-bar);
  margin: 0;
  border: none;
  background: var(--brief-paper);
  color: var(--brief-text);
  font: 800 clamp(14px, 1.55cqi, 21px)/1.2 var(--bp-body-font);
  cursor: pointer;
}
.sea-events .sea-shore,
.sea-key .sea-key-face {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  pointer-events: none;
}
.sea-events .sea-radar {
  flex: none;
  width: 1.64em;
  height: 1.64em;
  color: white;
}
.sea-events > strong {
  color: white;
  white-space: nowrap;
  letter-spacing: 0.04em;
  font-weight: 950;
  transform: skew(-9deg);
}
.sea-events .sea-peek {
  display: flex;
  flex: 1;
  align-items: center;
  min-width: 0;
  overflow: hidden;
  padding-left: clamp(48px, 6.2cqi, 112px);
  gap: clamp(14px, 2.1cqi, 38px);
}
.sea-contact {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.52em;
  font-size: 0.89em;
  line-height: 1.4;
  color: var(--brief-sub);
}
.sea-contact > span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.sea-contact i {
  flex: none;
  display: block;
  position: relative;
  overflow: hidden;
  width: calc(0.86 * var(--brief-bar));
  height: calc(0.8 * var(--brief-bar));
  clip-path: polygon(12% 4%, 100% 0, 84% 94%, 0 100%);
  background: var(--brief-flash);
  color: var(--brief-primary);
}
.sea-contact i::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 3px;
  transform: rotate(-3deg);
  background: var(--brief-edge);
}
.sea-contact:nth-child(even) i::after {
  background: var(--brief-punch);
}
.sea-contact i img {
  position: absolute;
  top: -7%;
  left: -26%;
  height: auto;
  aspect-ratio: 1;
  width: 152%;
  max-width: none;
  max-inline-size: none;
}
.sea-contact i svg {
  height: 100%;
  width: 100%;
}
.sea-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  flex: none;
  isolation: isolate;
  margin-left: auto;
  min-height: calc(0.72 * var(--brief-bar));
  min-width: 6.5em;
  padding: 0 1.1em 0.2em 1.54em;
  color: white;
  font-size: 0.9em;
  gap: 0.42em;
}
.sea-key .sea-toggle {
  width: 1.15em;
  height: 1.15em;
}
.sea-events[aria-expanded='true'] .sea-toggle {
  transform: rotate(180deg);
}
.sea-events:is(:hover, :focus-visible) .sea-key {
  color: var(--brief-spark);
  transform: translateY(-2px);
}
.sea-events:focus-visible {
  outline: 3px solid var(--brief-focus);
  outline-offset: -3px;
}
.sea-events:active .sea-key {
  transform: translateY(1px);
}
.ContentChatRenderer .bp-parallel-events-mirror .event-feed {
  --page: var(--brief-canvas);
  --tile: var(--brief-paper);
  --type: var(--brief-text);
  --detail: var(--brief-sub);
  --accent: var(--brief-edge);
  --wash: var(--brief-flash);
  padding: clamp(10px, 1.3cqi, 20px) clamp(12px, 1.6cqi, 24px);
  gap: clamp(9px, 1.1cqi, 17px);
}
.bp-parallel-events-mirror .event-feed .bp-parallel-event-card {
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 11px) 100%, 0 100%, 0 8px);
  box-shadow: inset 0 -3px var(--brief-rule);
}
.bp-parallel-events-mirror .event-feed .bp-parallel-event-card:nth-child(even) {
  --accent: var(--brief-punch);
}
.bp-parallel-events-mirror .event-feed .event-print {
  overflow: clip;
}
.bp-parallel-events-mirror .event-feed .event-print > svg:first-child path:first-child {
  fill: var(--brief-primary);
}
.bp-parallel-events-mirror .event-feed .event-print > svg:first-child circle {
  stroke: var(--brief-rule);
}
.bp-parallel-events-mirror .event-feed .event-print img {
  width: 144%;
  max-width: none;
  max-inline-size: none;
  height: 145%;
  top: -7%;
  left: -22%;
  object-fit: cover;
  object-position: 50% 2%;
  clip-path: polygon(22% 0, 83% 0, 70% 71%, 17% 74%);
}
.bp-parallel-events-mirror .event-feed .event-wording small {
  padding: 1px 0.56em 2px;
  color: var(--brief-sub);
  background: var(--brief-flash);
  clip-path: polygon(5% 0, 100% 0, 95% 100%, 0 100%);
}
@container event-rail (max-width:568px) {
  .sea-peek .sea-contact:nth-child(n + 2) {
    display: none;
  }
  .sea-events .sea-peek {
    padding-left: 44px;
  }
}
@container event-rail (max-width:465px) {
  .sea-events .sea-peek {
    display: none;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .sea-events .sea-radar,
  .sea-key .sea-toggle {
    transition: transform 0.34s var(--bp-ease);
  }
  .sea-events .sea-key {
    transition: transform 0.17s var(--bp-ease);
  }
  .sea-events:is(:hover, :focus-visible) .sea-radar {
    transform: rotate(62deg);
  }
}
</style>
