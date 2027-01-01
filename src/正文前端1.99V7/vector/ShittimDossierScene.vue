<template>
  <div class="aquarium" :class="{ 'is-reader': detail }" aria-hidden="true">
    <AmbientReel :movie="movie" :poster="poster" class="aquarium-reel" />
    <svg viewBox="0 0 1400 900" class="aquarium-shade" preserveAspectRatio="none" fill="none">
      <path d="M0 0H1400V900H0Z" fill="#032b88" opacity=".12"/>
      <path d="M0 0H655L446 900H0Z" fill="#071852" fill-opacity=".5"/>
      <path d="M0 0H396L0 434Z" fill="#0b4df2" fill-opacity=".64"/>
      <path d="M0 156 423 0H579L0 321Z" fill="#006afa" fill-opacity=".26"/>
      <path d="M0 818 760 900H0Z" fill="#153bef" opacity=".6"/>
      <path d="M0 878 378 900H0Z" fill="#41f3ff"/>
      <path d="M321 900 384 838 375 900Z" fill="#1345da" />
      <path d="M0 858 960 900" stroke="#40d9ff"/>
      <path d="M0 36 1207 0 0 0Z" fill="#1625b8" opacity=".5"/>
      <path d="M0 0H1400V16L0 117Z" fill="#051452" opacity=".78"/>
      <path d="M0 116Q617 84 1400 0" stroke="#69ffff" stroke-width="1.2"/>
    </svg>
    <div class="aquarium-lens">
      <svg viewBox="-312 -312 624 624" fill="none" stroke="currentColor">
        <circle r="282" stroke-width="1.1" stroke-dasharray="195 90 10 6 3 7 38 92" />
        <circle r="256" stroke-width="2" stroke-dasharray="1 12.405" />
        <circle r="267" stroke-width="6" stroke-dasharray="1.5 45.1"/>
        <g class="arcs">
          <path d="M0-278A278 278 0 0 1 278 0 M0 278A278 278 0 0 1-278 0" stroke-width="3"/>
          <circle cy="-278" r="5" fill="currentColor" />
          <circle cy="278" r="5" fill="currentColor" />
          <path d="M-298-13-264 0-298 13-280 0ZM298-13 264 0 298 13 280 0Z" fill="currentColor" />
        </g>
      </svg>
    </div>
  </div>
</template>

<script setup lang="ts">
import AmbientReel from '../stage/AmbientReel.vue';
import movie from './aquarium.webm?asset-url';
import poster from './aquarium.webp?asset-url';
defineProps<{ detail: boolean }>();
</script>

<style scoped>
.aquarium, .aquarium-reel, .aquarium-shade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  user-select: none;
}
.aquarium {
  isolation: isolate;
  overflow: hidden;
  background: #00124b;
  color: #bffeff;
}
.aquarium-reel {
  display: block;
  object-fit: cover;
  transition: transform .65s cubic-bezier(.15,.75,.3,1), opacity .4s;
}
.aquarium-lens {
  position: absolute;
  left: 68%;
  top: 46%;
  width: min(56cqw, 100cqh);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  opacity: .49;
  transition: left .55s, scale .55s;
}
.aquarium.is-reader .aquarium-lens { left: 75%; scale: .95; }
.aquarium.is-reader .aquarium-reel { transform: scale(1.08); opacity: .79; }
:global(.is-midnight-ui .aquarium-reel) { opacity: .74; }
@media (prefers-reduced-motion: no-preference) {
  .arcs { animation: sonar 46s linear infinite; }
}
@keyframes sonar { to { transform: rotate(360deg); } }
@container shittim-panel (max-aspect-ratio: 9/8) {
  .aquarium-lens, .aquarium.is-reader .aquarium-lens { left: 55%; top: 27%; width: min(100cqw, 62cqh); }
  .aquarium-reel { object-position: 80% center; }
  .aquarium-shade { opacity: .6; }
}
</style>
