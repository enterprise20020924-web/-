<template>
  <svg class="chat-wallpaper" width="100%" height="100%" aria-hidden="true" focusable="false">
    <defs>
      <pattern :id="pattern" width="296" height="212" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
        <g stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1">
          <path d="M26 18h18q6 0 6 6v10q0 6-6 6H33l-7 6v-6q-6 0-6-6V24q0-6 6-6Z"/>
          <path d="m161 131 28-8-11 26-5-10Zm12 8 16-16M251 46h11m-5.5-5.5v11"/>
          <path d="m73 140 2.5 8.4L84 151l-8.5 2.4L73 162l-2.6-8.6L62 151l8.4-2.6Z"/>
          <circle cx="138" cy="61" r="3.4"/>
          <circle cx="259" cy="182" r="2.7"/>
        </g>
        <path fill="currentColor" d="M28 28h3v3h-3Zm6 0h3v3h-3Zm6 0h3v3h-3Zm152 1 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM18 111l1.6 4.4L24 117l-4.4 1.6L18 123l-1.6-4.4L12 117l4.4-1.6Z"/>
      </pattern>
    </defs>
    <rect width="100%" height="100%" :fill="`url(#${pattern})`"/>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const pattern = 'chat-paper-' + useId();
</script>

<style scoped>
.chat-wallpaper {
  position: absolute;
  inset: 0;
  pointer-events: none;
  color: var(--chat-print);
}
</style>
