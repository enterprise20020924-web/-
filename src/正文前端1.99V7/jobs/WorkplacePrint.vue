<template>
  <svg
    class="job-print"
    viewBox="0 0 619 410"
    preserveAspectRatio="xMidYMid slice"
    overflow="hidden"
    aria-hidden="true"
  >
    <image :href="print" :x="-4 - (index % 2) * 627" :y="-4 - Math.floor(index / 2) * 418" width="1254" height="1254" />
  </svg>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { CampusJob } from './catalog';
import print from './workplaces.png?asset-url';
const props = defineProps<{ scene: CampusJob['icon'] }>();
const index = computed(() => ({ gift: 0, dress: 1, meal: 2, beach: 3, book: 4, onsen: 5 })[props.scene]);
</script>
