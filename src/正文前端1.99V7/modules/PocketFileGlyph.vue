<template>
  <svg class="file-glyph" viewBox="0 0 36 36" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <g v-if="kind === 'here'">
      <path d="M9 23C-1 25 0 32 18 32s19-7 9-9M8 5a15 15 0 0 0-4 13M28 5a15 15 0 0 1 4 13" stroke="currentColor" stroke-width="2.4"/>
      <path d="M18 28C15 24 7 19 7 12a11 11 0 0 1 22 0c0 7-8 12-11 16Z" fill="currentColor"/>
      <circle cx="18" cy="12" r="7.3" fill="var(--file-cut)"/>
      <path d="m18 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="var(--file-signal)"/>
    </g>
    <g v-else-if="kind === 'contacts'">
      <path d="M4 3h22l5 5v24H4Z" fill="currentColor"/>
      <path d="M9 6h15l4 4v19H9Z" fill="var(--file-cut)"/>
      <path d="M2 10h5m-5 7h5m-5 7h5" stroke="var(--file-signal)" stroke-width="3.4"/>
      <circle cx="18.5" cy="14" r="4.8" fill="currentColor"/>
      <path d="M11 26v-2q7-9 15 0v2Z" fill="currentColor"/>
      <path d="m29 18 1.5 4.5L35 24l-4.5 1.5L29 30l-1.5-4.5L23 24l4.5-1.5Z" fill="var(--file-signal)" stroke="var(--file-cut)"/>
    </g>
    <g v-else-if="kind === 'factions'">
      <path d="M7 32V6M3 32h11" stroke="currentColor" stroke-width="3"/>
      <path d="M11 5q6-4 12 0t11 0l-5 9 4 8q-5 4-11 0t-11 0Z" fill="currentColor"/>
      <path d="M20 7l2 5 6 2-6 1.5-2 5-2-5-5-2 5-1.5Z" fill="var(--file-signal)"/>
      <path d="M7 0 11 4 7 8 3 4Z" fill="var(--file-signal)" stroke="currentColor"/>
    </g>
    <g v-else-if="kind === 'stats'">
      <path d="m18 2 14 9-5 18H9L4 11Zm0 0v16L4 11m14 7 14-7M18 18l9 11m-9-11L9 29" stroke="currentColor" stroke-width="2.5"/>
      <path d="m18 8 10 5-5 10H11l-2-9Z" fill="var(--file-signal)" fill-opacity=".62" stroke="currentColor" stroke-width="2"/>
      <circle cx="18" cy="18" r="3" fill="currentColor"/>
    </g>
    <g v-else>
      <path d="M4 28 16 3h16L19 28Zm0 4h15l9-15m-3 15h3l6-12" stroke="currentColor" stroke-width="2.6"/>
      <path d="m21 6-1 7 6 2-7 2-7 8 2-8-5-2 7-2Z" fill="var(--file-signal)"/>
    </g>
  </svg>
</template>
<script setup lang="ts">
defineProps<{kind:'here' | 'contacts' | 'factions' | 'stats' | 'skills'}>();
</script>
