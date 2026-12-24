<template>
  <svg class="bp-fs-route-plate" viewBox="0 0 420 76" fill="none" preserveAspectRatio="none" aria-hidden="true">
    <path d="M16 11 420 4 400 71 0 76Z" fill="var(--edge)" />
    <path d="M15 4 417 1 400 66 0 71Z" fill="var(--paper)"/>
    <g v-if="tone==='duel'">
      <path d="M0 70 14 3 195 2Q44 12 0 70ZM419 3 401 66 165 69Q384 59 419 3Z" fill="#ff555a"/>
      <path d="M417 5 289 21l119-6-166 28 155-16-136 36 139-22Z" fill="#ffb084" opacity=".21"/>
      <path d="M20 31 376 3M14 37l105-11M128 66l236-26" stroke="#ffd8cc" stroke-dasharray="4 6 12 8 33 18" opacity=".42"/>
    </g>
    <g v-else>
      <path d="M14 4 169 3Q105 11 65 70L0 71Z" fill="var(--patch)" opacity=".27"/>
      <path d="M16 4 77 3 42 70H0Z" fill="var(--patch)"/>
      <path d="M6 49 43 3 65 3 7 57ZM46 70 78 2 81 2 56 70Z" fill="var(--edge)" opacity=".73"/>
      <path d="M90 69Q238 72 403 42L397 66Z" fill="var(--patch)" opacity=".1"/>
      <path d="M418 1 400 66 356 66Q391 61 418 1Z" fill="var(--patch)" opacity=".6"/>
      <path v-if="!selected" d="m378 27 11 8-16 9 7-9-2-8Zm12 0 12 8-17 9 7-9Z" fill="var(--patch)"/>
      <path v-else d="m377 34 7 8 18-18" stroke="currentColor" stroke-width="5"/>
    </g>
    <path class="bp-ticket-streak" pathLength="1" d="m2 69 397-4 16-62" stroke="var(--edge)" stroke-width="2"/>
  </svg>
</template>
<script setup lang="ts">
defineProps<{tone:'arona'|'plana'|'duel';selected:boolean}>();
</script>
