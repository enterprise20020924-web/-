<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="glyphs[name]" />
  </svg>
</template>
<script lang="ts">
const glyphs = {
  back: 'M11 4l-8 8 8 8M3 12h18',
  next: 'M8 4l8 8-8 8',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M9 5v14m6-14v14',
  play: 'M6 3l15 9-15 9Z',
  music: 'M8 18V6L21 3V15M8 10 21 7M8 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0m13-3a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0',
  pulse: 'M2 13h6l3-10 4 18 3-8h4',
  heat: 'M13 2c1 6-7 7-2 11 1-3 4-4 6-7 8 13-3 19-10 14C1 16 5 9 8 8c-1 4 1 5 2 5',
  skills: 'M4 5h6v6H4Zm10 0h6v6h-6ZM4 15h6v6H4Zm10 0h6v6h-6Z',
  special: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z',
  equipment: 'M12 3l9 3v6q-2 7-9 10-7-3-9-10V6Zm0 4v10m-4-6h8',
  items: 'M7 7V4h10v3M4 9h16l1 12H3Zm8 3v6m-3-3h6',
  standby: 'M4 7h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm13 1h2a3 3 0 0 1 0 6h-2M8 4V2m5 2V2M3 22h16',
  ultimate: 'M14 2 4 14h7l-1 8 10-13h-7Z',
  book: 'M4 4q4-1 8 2 4-3 8-2v15q-4-1-8 2-4-3-8-2Zm8 2v15',
  attr: 'M3 20h18M6 16v-6m6 6V3m6 13V7',
  light: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  drag: 'M5 12l7-7 7 7M5 19l7-7 7 7',
  lock: 'M5 10h14v11H5Zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 7v1m0 4v5',
};
</script>
<script setup lang="ts">
defineProps<{ name: keyof typeof glyphs }>();
</script>
