<template>
  <span class="mo-avatar" :data-size="size">
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient :id="uid" x2=".72" y2="1">
          <stop stop-color="var(--mo-avatar-light)" />
          <stop offset=".56" stop-color="var(--mo-avatar-mid)" />
          <stop offset="1" stop-color="var(--mo-avatar-deep)" />
        </linearGradient>
      </defs>
      <path d="M11 3H53L61 11V53L53 61H11L3 53V11Z" :fill="'url(#' + uid + ')'" stroke="var(--mo-accent)" />
      <path d="M4 18v-6l8-8h8m24 0h8l8 8v6m0 28v6l-8 8h-8m-24 0h-8l-8-8v-6"
        fill="none" stroke="#5ddfff" stroke-width="2" />
    </svg>
    <img v-if="url" :src="url" alt="" decoding="async" draggable="false" />
    <b v-else aria-hidden="true">{{ size === 'hero' ? name.slice(-2) : name.slice(0, 1) }}</b>
    <svg v-if="size === 'hero'" class="mo-orbit" viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="30" stroke="var(--mo-accent)" stroke-dasharray="21 6 3 4" stroke-width=".8" />
      <path d="m52 5 1.1 3.9L57 10l-3.9 1.1L52 15l-1.1-3.9L47 10l3.9-1.1Z" fill="#72f3ff" stroke="var(--mo-accent)" stroke-width=".7" />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ name: string; url: string | null; size: 'hero' | 'event' | 'contact' }>();
const uid = 'mo-portrait-' + useId();
</script>

<style scoped>
.mo-avatar {
  position: relative;
  flex: none;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  color: var(--mo-ink);
  font-size: 14px;
}
.mo-avatar[data-size='hero'] { width: 58px; height: 58px; font-size: 16px; }
.mo-avatar[data-size='contact'] { width: 42px; height: 42px; }
.mo-avatar svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.mo-avatar b { position: relative; font-weight: 850; }
.mo-avatar img {
  display: block;
  position: absolute;
  inset: 10%;
  width: 80%;
  height: 80%;
  object-fit: cover;
  clip-path: polygon(16% 0,84% 0,100% 16%,100% 84%,84% 100%,16% 100%,0 84%,0 16%);
}
@media (prefers-reduced-motion: no-preference) {
  .mo-orbit { animation: mo-orbit-turn 32s linear infinite; }
}
@keyframes mo-orbit-turn { to { transform: rotate(360deg); } }
</style>
