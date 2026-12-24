<template>
  <svg class="a39-seal" viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true">
    <circle r="93" stroke-width="5" :stroke-dasharray="broken ? '271 36 225 64' : undefined" />
    <circle r="86" stroke-width="1.8" :stroke-dasharray="broken ? '254 34 201 63' : undefined" />
    <circle r="79" stroke-width="6" stroke-dasharray="1.8 4.4" />
    <circle r="65" stroke-width="1.8" stroke-dasharray="59 8" />
    <g v-for="i in 4" :key="i" :transform="'rotate(' + i * 90 + ')'">
      <path d="M0-94 6-81 0-69-6-81Z" fill="currentColor" />
      <path d="M0-60 8-22 32-34 22-8 60 0 17 2 25-26 3-17Z" fill="currentColor" stroke-width="1.5" />
      <path d="M0-52 2-18 14-9 0-14-13-10-3-19Z" fill="currentColor" />
    </g>
    <ellipse rx="74" ry="22" transform="rotate(-26)" stroke-width="3" />
    <circle cx="63" cy="-36" r="6" fill="currentColor" />
    <path d="M-7-7 0-22 7-7 21 0 7 7 0 22-7 7-22 0Z" fill="currentColor" />
  </svg>
</template>
<script setup lang="ts">
defineProps<{ broken?: boolean }>();
</script>
