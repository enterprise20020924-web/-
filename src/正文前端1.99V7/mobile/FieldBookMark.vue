<template>
  <svg class="book-mark" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
    <path :d="marks[kind]"/>
  </svg>
</template>

<script lang="ts">
const marks: Record<string, string> = {
  credit: 'M2 8 12 3l10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5M9 8l3-1.5L15 8l-3 1.5Z',
  stamina: 'M14 1 4 14h7l-1 9 10-13h-7Z',
  pleasure: 'M12 21C9 18 2 13 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 5-7 10-10 13ZM6 11h3l2-3 2 6 2-3h3',
  mechanism: 'M12 1l7 10-7 12-7-12Zm0 6 3 4-3 5-3-5ZM2 9v6m20-6v6',
  experience: 'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9ZM2 4h4M4 2v4M18 20h4m-2-2v4',
  blade: 'M7 14 16 4l6-2-2 6-10 9ZM4 12l8 8m-4-4-5 5M2 20l2 2m8-10 6-6',
  guard: 'M12 2Q8 5 3 5v5q0 7 9 12 9-5 9-12V5q-5 0-9-3ZM12 6v12q5-4 5-9Z',
  flower: 'M12 9C9-2 2 5 7 10-3 9 3 18 8 15c-3 8 4 8 4 2 2 6 9 5 5-2 7 3 9-6 0-5 5-6-3-11-5-1ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  luck: 'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Zm0 6v8m-4-4h8',
  wing: 'M2 19q2-9 10-11l10-5-2 6-5 3h3l-4 5-6 1 2 2-5 1ZM3 19l10-7',
  sight: 'M2 12h6m8 0h6M12 2v6m0 8v6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-6 0-2-2-2 2 2 2Z',
  pulse: 'M3 7V4h18v3M3 17v3h18v-3M1 12h6l3-5 4 10 3-5h6',
  skill: 'M4 3h12l4 4v14H4ZM6 7h4M6 17h4m4-10-5 6h4l-1 4 5-6h-4Z',
  gift: 'M12 2 15 9l7 2-5 5 .5 6-5.5-3-5.5 3 .5-6-5-5 7-2ZM12 8l-2 5 2 2 2-2Z',
  parcel: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M7 5l9 5v5',
  shop: 'M3 10v11h18V10M2 10l3-7h14l3 7q-2 4-5 0-3 4-5 0-3 4-5 0-3 4-5 0ZM9 21v-6h6v6',
  notice: 'M3 5h18v13H11l-5 4v-4H3Zm5 5h8m-8 4h5',
  check: 'M3 4h13v16H3ZM7 8h5m-5 4h3m3 4 3 3 6-8',
  contacts: 'M8 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8ZM1 20q1-6 7-6t7 6M15 5a3.5 3.5 0 0 1 0 7m2 2q5 1 6 6',
  pack: 'M3 12q0-7 7-7h4q7 0 7 7v9H3ZM9 5V2h6v3M7 10h10M7 21v-7h10v7m-3-7v3',
  shittim: 'M12 2 21 7v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M8 5l9 5',
  next: 'm9 5 7 7-7 7',
};
</script>

<script setup lang="ts">
defineProps<{ kind: string }>();
</script>

<style scoped>
.book-mark { display: block; flex: none; width: 20px; height: 20px; }
</style>
