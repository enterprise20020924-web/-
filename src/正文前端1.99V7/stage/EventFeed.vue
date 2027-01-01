<template>
  <div id="bp-parallel-events-list" class="event-feed">
    <article v-for="(event, index) in rows" :key="event.character + index" class="bp-parallel-event-card">
      <div class="event-print" aria-hidden="true">
        <svg viewBox="0 0 122 94" fill="none">
          <path d="M4 10 120 2 101 94H0Z" fill="#163fcf" />
          <path d="M14 9 116 4 90 83 3 90Z" fill="var(--wash)" />
          <path d="M0 93 99 82 122 14 102 93ZM9 35 7 5 62 7 14 12Z" fill="var(--accent)"/>
          <circle cx="57" cy="52" r="40" stroke="#559dfd" stroke-width="2" stroke-dasharray="2 5"/>
          <path d="M2 62Q83 87 119 21" stroke="#fff" stroke-width="1.4"/>
        </svg>
        <img
          v-if="event.avatarUrl && !failed.has(event.avatarUrl)" :key="event.avatarUrl" :src="event.avatarUrl" alt="" loading="lazy"
          decoding="async" @load="show" @error="failed.add(event.avatarUrl!)"/>
        <CrowdPortrait v-else />
      </div>
      <div class="event-wording">
        <header>
          <strong>{{ event.character }}</strong>
          <small v-if="event.affiliation">{{ event.affiliation }}</small>
        </header>
        <p>{{ event.description }}</p>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import type { ParallelEvent } from '../types/content-renderer';
import { ref } from 'vue';
import { CrowdPortrait } from '../vector/crowd-portrait';

const failed = ref(new Set<string>());
defineProps<{
  rows: (ParallelEvent & { avatarUrl?: string | null; affiliation: string | null })[];
}>();
function show(event: Event) {
  (event.currentTarget as HTMLImageElement).classList.add('is-ready');
}
</script>

<style scoped>
.event-feed {
  --page: #edf6ff;
  --tile: white;
  --type: #081f50;
  --detail: #245ca7;
  --wash: #bdeaff;
  --accent: #42f9ff;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(390px,100%),1fr));
  align-items: stretch;
  gap: 8px clamp(8px,1.35cqi,22px);
  padding: 13px 2%;
  background: var(--page);
}
:global(.is-midnight-ui .event-feed) {
  --page: #08173c;
  --tile: #11275a;
  --type: #f2faff;
  --detail: #9cceff;
  --wash: #244493;
}
.bp-parallel-event-card {
  isolation: isolate;
  position: relative;
  display: flex;
  gap: clamp(5px,.9cqi,14px);
  align-items: center;
  background: var(--tile);
  box-shadow: inset 0 -2px #247ffe44;
  padding: 4px 12px 4px 4px;
  font-family: var(--bp-body-font, 'MiSans', sans-serif);
  color: var(--type);
}
.bp-parallel-event-card:nth-child(even) { --accent: #ff719e; }
.bp-parallel-event-card::after {
  content: '';
  width: 22px;
  height: 15px;
  position: absolute;
  bottom: 0;
  right: 0;
  background: var(--accent);
  clip-path: polygon(0 100%, 100% 0, 100% 100%);
}
.event-print {
  position: relative;
  isolation: isolate;
  flex: 0 0 clamp(74px, 9.3cqi, 114px);
  aspect-ratio: 122/94;
  display: grid;
  place-items: center;
  color: #296cf6;
  font-weight: 1000;
  font-size: 26px;
}
.event-print svg, .event-print img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.event-print > svg:first-child { z-index: -1; }
.event-print img, .event-print .crowd-portrait {
  height: 111%;
  top: -13%;
  max-height: none;
  object-fit: cover;
  object-position: 50% 9%;
  clip-path: polygon(7% 0,100% 0,78% 95%,0 100%);
}
.event-print img { opacity: 0; }
.event-print img.is-ready { opacity: 1; }
.event-wording { min-width: 0; padding: .4em 0; overflow-wrap: anywhere; }
.event-wording header { display: flex; align-items: center; flex-wrap: wrap; gap: .28em .55em; }
.event-wording strong {
  font-size: clamp(14px,1.46cqi,21px);
  line-height: 1.4;
  font-weight: 950;
  display: inline-block;
  transform: skew(-7deg);
}
.event-wording small { font-size: clamp(11px,1cqi,14px); font-weight: 700; color: var(--detail); }
.event-wording p {
  padding: 0;
  margin: .1em 0 0;
  font-size: calc(clamp(13px,1.32cqi,18px) * var(--bp-reading-scale,1));
  font-weight: 600;
  line-height: 1.52;
  color: var(--type);
}
@media (prefers-reduced-motion:no-preference) {
  .event-wording { animation: event-in .28s cubic-bezier(.17,.79,.27,1) backwards; }
  .bp-parallel-event-card:nth-child(even) .event-wording { animation-delay: 65ms; }
  @keyframes event-in { from { opacity: 0; translate: 12px 0; } }
}
</style>
