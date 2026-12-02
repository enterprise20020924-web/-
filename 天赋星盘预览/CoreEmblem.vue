<template>
  <svg class="core-emblem" viewBox="-80 -80 160 160" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="core-emblem-face" cx=".37" cy=".28" r=".77">
        <stop stop-color="#8099db"/><stop offset=".4" stop-color="#435d9d"/><stop offset=".82" stop-color="#20396c"/><stop offset="1" stop-color="#10244d"/>
      </radialGradient>
      <radialGradient id="core-emblem-aura">
        <stop offset=".72" stop-color="#7692ed" stop-opacity="0"/><stop offset=".87" stop-color="#7692ed" stop-opacity=".15"/><stop offset="1" stop-color="#7692ed" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="core-emblem-edge" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#d8e6ff"/><stop offset=".48" stop-color="#7f9adb"/><stop offset="1" stop-color="#344a83"/>
      </linearGradient>
    </defs>
    <circle r="79" fill="url(#core-emblem-aura)"/>
    <circle r="70" fill="url(#core-emblem-face)" stroke="url(#core-emblem-edge)" stroke-width="1.5"/>
    <circle r="66" stroke="#bdd8ff" stroke-opacity=".22" stroke-width=".65"/>
    <g stroke="#a8caff" stroke-width=".8" opacity=".25">
      <circle r="51"/><circle r="45" stroke-dasharray="1 5"/>
      <path d="M0-59V59M-59 0H59M-42-42 42 42M-42 42 42-42"/>
    </g>
    <AmamiMark class="core-emblem-sigil" x="-50" y="-30" width="100" height="60" aria-hidden="true" />
    <g fill="#d6e5ff" stroke="#d6e5ff" stroke-width=".8" opacity=".8">
      <path d="M0-58 3-52 0-46-3-52ZM0 46 3 52 0 58-3 52ZM-58 0-52-3-46 0-52 3ZM46 0 52-3 58 0 52 3Z"/>
    </g>
    <path d="M-47-41A62 62 0 0 1 27-56" stroke="#fff" stroke-opacity=".2" stroke-width="2" stroke-linecap="round"/>
  </svg>
</template>
<script setup lang="ts">
import AmamiMark from '../src/正文前端V1.96/vector/AmamiMark.vue';
</script>
<style scoped>
.core-emblem { width:100%; height:100%; display:block; overflow:visible; pointer-events:none; }
.core-emblem-sigil { width:100px; height:60px; color:#e6f1ff; opacity:.95; }
</style>
