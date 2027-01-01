<template>
  <div class="find-box">
    <label>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.8" stroke="currentColor" stroke-width="2.6"/>
        <path d="M15 15 22 22" stroke="currentColor" stroke-width="3.4" />
      </svg>
      <input v-model="query" type="search" :placeholder="hint" :aria-label="hint" autocomplete="off" @keydown.esc.stop="query = ''" />
      <output v-if="count !== undefined" aria-live="polite">{{ count }}</output>
    </label>
    <slot />
  </div>
</template>

<script setup lang="ts">
const query = defineModel<string>({ required: true });
defineProps<{ hint: string; count?: number }>();
</script>

<style scoped>
.find-box {
  display: flex;
  padding: 4px;
  gap: 5px;
  background: #123982;
  box-shadow: 0 3px 0 #09257020;
  color: #112755;
  align-items: stretch;
  min-height: 43px;
  flex: none;
}
.find-box label {
  min-width: 0;
  display: flex;
  flex: 1;
  gap: 7px;
  align-items: center;
  padding-inline: 8px;
  background: var(--sk-paper);
  color: var(--sk-blue);
}
.skylink-phone.sda-phone-ui .status-content .find-box label input[type="search"] {
  min-width: 0;
  flex: 1;
  height: 100%;
  border: 0;
  border-radius: 0;
  background: transparent;
  outline: none;
  color: var(--sk-ink);
  clip-path: none;
  box-shadow: none;
  padding: 0;
  font: 700 13px/1.2 var(--sk-body);
}
.find-box label input::placeholder { opacity: 1; color: var(--sk-muted); }
.find-box:focus-within { background: #1362f8; outline: 2px solid #65ecff; }
.find-box output {
  color: var(--sk-blue);
  font: 900 14px/1 var(--sk-display);
}
.find-box :deep(button) {
  font: 900 13px/1.1 var(--sk-body);
  display: flex;
  align-items: center;
  gap: 4px;
  padding-inline: 11px;
  border: 0;
  background: #1347ce;
  color: white;
  cursor: pointer;
}
.find-box :deep(button[aria-expanded='true']), .find-box :deep(button:hover) {
  background: #6cf8ff;
  color: #061c59;
}
:global(.skylink-phone .status-content .find-box label) {
  background: color-mix(in srgb, var(--sk-paper) 96%, #fff);
}
:global(.is-docked .phone-frame:not(.theme-midnight) .find-box label) {
  background: #f9fcff;
}
:global(.theme-midnight .find-box label) { background: #091942; }
</style>
