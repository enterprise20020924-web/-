<template>
  <svg class="am-icon" :width="size" :height="size" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
    <path :d="PATHS[name] ?? PATHS.info" />
  </svg>
</template>

<script setup lang="ts">
import type { AdmissionIconName } from './icon-paths';
import { PATHS } from './icon-paths';

withDefaults(defineProps<{ name: AdmissionIconName; size?: number | string }>(), { size: 18 });
</script>

<style scoped>
.am-icon {
  display: inline-block;
  flex: 0 0 auto;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
  vertical-align: -0.16em;
}
</style>
