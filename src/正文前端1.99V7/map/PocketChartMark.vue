<template>
  <svg v-if="kind === 'rose'" viewBox="0 0 88 88" class="chart-rose" fill="none" aria-hidden="true">
    <circle cx="44" cy="44" r="38" fill="#101d36" stroke="#ba9765"/>
    <circle cx="44" cy="44" r="34.5" stroke="#f2d59a" stroke-width="3" stroke-dasharray="1 3.515"/>
    <circle cx="44" cy="44" r="29" fill="#203b5e" stroke="#a8d9ec" stroke-width=".8"/>
    <path d="M44 4 48 27 44 35 40 27ZM4 44 27 40 35 44 27 48ZM84 44 61 40 53 44 61 48ZM44 84 48 61 44 53 40 61Z" fill="#ffe6b4"/>
    <path d="M12 42A32 32 0 0 1 43 12M46 76A32 32 0 0 0 76 46" stroke="#fff8dc" stroke-width="2"/>
    <path d="M15 58Q9 30 62 23M29 65Q64 58 72 30" stroke="#7dd6eb" stroke-width="1.5"/>
    <g class="rose-needle">
      <path d="m12 76 21-44L76 12 56 55Z" fill="#0b1931" stroke="#f7db9a" stroke-width="2"/>
      <path d="M76 12 44 44 33 32Z" fill="#fff9db"/>
      <path d="M76 12 44 44 56 55Z" fill="#f4b967"/>
      <path d="M12 76 33 32 44 44Z" fill="#4bc4e5"/>
      <path d="M12 76 56 55 44 44Z" fill="#97e4fd"/>
    </g>
    <circle cx="44" cy="44" r="6" fill="#12213c" stroke="#ffe6a7" stroke-width="2"/>
    <circle cx="44" cy="44" r="2" fill="#ffda93"/>
    <path d="m44 0 3 7-3 6-3-6ZM44 88l-3-7 3-6 3 6ZM0 44l7-3 6 3-6 3ZM88 44l-7 3-6-3 6-3Z" fill="#fff3c8"/>
  </svg>
  <svg v-else class="chart-glyph" viewBox="0 0 36 36" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
    <g v-if="kind === 'places'">
      <path d="m2 9 9-4v23l-9 4Zm11-4 10 4v23l-10-4Zm12 4 9-4v23l-9 4Z" fill="currentColor"/>
      <path d="m3 24 6-5 8 4 8-8" stroke="var(--mark-bed)" stroke-width="2" stroke-dasharray="3 2"/>
      <path d="M25 22q-9-8-9-13a9 9 0 1 1 18 0q0 5-9 13Z" fill="var(--gem)" stroke="var(--mark-bed)" stroke-width="2"/>
      <circle cx="25" cy="9" r="3.5" fill="var(--mark-bed)"/>
    </g>
    <g v-else-if="kind === 'people'">
      <circle cx="15" cy="15" r="12" stroke="currentColor" stroke-width="2.6"/>
      <path d="m24 24 8 8" stroke="currentColor" stroke-width="5"/>
      <circle cx="15" cy="12" r="4.7" fill="currentColor"/>
      <path d="M7.8 21.5Q15 12 22.2 21.5q-7 6.8-14.4 0Z" fill="currentColor"/>
      <path d="m28 1 2.1 5.9L36 9l-5.9 2.1L28 17l-2.1-5.9L20 9l5.9-2.1Z" fill="var(--gem)" stroke="var(--mark-bed)" stroke-width="1.5"/>
    </g>
    <g v-else-if="kind === 'services'">
      <path d="M5 13h26v18H5Z" fill="currentColor"/>
      <path d="M10 20h8v11h-8Zm11 0h7v6h-7Z" fill="var(--mark-bed)"/>
      <path d="M6 5h24l5 10q-4 6-8 0-5 6-9 0-4 6-9 0-5 6-8 0Z" fill="var(--gem)" stroke="var(--mark-bed)" stroke-width="1.8"/>
      <path d="m10 6-2 8h5l1-8Zm11 0 1 8h5l-2-8Z" fill="currentColor"/>
      <path d="M8 2h20M4 33h28" stroke="currentColor" stroke-width="2"/>
    </g>
    <g v-else-if="kind === 'follow'">
      <path d="M18 31 5 18C-6 6 10-3 18 8c8-11 24-2 13 10Z" fill="var(--gem)" stroke="currentColor" stroke-width="1.8"/>
      <path d="M5 12q1-6 7-5" stroke="#fff" stroke-width="2.2"/>
      <path d="m26 14 2.5 6.5L35 23l-6.5 2.5L26 32l-2.5-6.5L17 23l6.5-2.5Z" fill="currentColor" stroke="var(--mark-bed)" stroke-width="1.5"/>
    </g>
    <g v-else-if="kind === 'build'">
      <path d="M2 24 18 16l16 8-16 9Z" stroke="currentColor" stroke-width="2"/>
      <path d="M6 12l12-6 12 6v11l-12 6-12-6Z" fill="currentColor" stroke="var(--mark-bed)" stroke-width="1.4"/>
      <path d="m18 17 12-5v11l-12 6Z" fill="var(--gem)"/>
      <path d="m6 12 12 6 12-6m-12 6v10M10 18v5l4 2v-5Z" stroke="var(--mark-bed)" stroke-width="1.8"/>
      <path d="M18 11V1l12 3-12 3" stroke="var(--mark-bed)" stroke-width="1.3" fill="var(--gem)"/>
    </g>
    <g v-else stroke="currentColor" stroke-width="2.5">
      <path d="M2 18Q18-4 34 18q-16 22-32 0Z"/>
      <circle cx="18" cy="18" r="5" fill="currentColor"/>
      <path v-if="kind === 'hidden'" d="M5 5l26 26" stroke-width="3"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ kind: 'rose' | 'places' | 'people' | 'services' | 'follow' | 'build' | 'visible' | 'hidden' }>();
</script>
