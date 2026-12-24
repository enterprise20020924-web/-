<template>
  <AmbientReel class="am-coast-film" :movie="movie" :poster="poster" :paused="paused" />
</template>
<script setup lang="ts">
import AmbientReel from '../../stage/AmbientReel.vue';
import movie from './amami-rail.webm?asset-url';
import poster from './amami-rail.webp?asset-url';
defineProps<{ paused: boolean }>();
</script>
