<template>
  <svg
    viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display: inline-block; vertical-align: -.12em"
    :aria-hidden="label ? undefined : true" :aria-label="label" :role="label ? 'img' : undefined"
  >
    <title v-if="label">{{ label }}</title>
    <path d="M7 10V7a5 5 0 0 1 10 0v3M4 10h16v9l-2 2H6l-2-2Z" />
    <circle cx="12" cy="14" r="1.6" fill="currentColor" stroke="none" />
    <path d="M12 15v2" />
  </svg>
</template>

<script setup lang="ts">
defineProps<{ label?: string }>();
</script>
