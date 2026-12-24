<template>
  <canvas v-if="!hasFilm" ref="canvas" class="procedural-cosmos" aria-hidden="true"></canvas>
</template>
<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { drawCosmos } from './draw-cosmos';

const props = defineProps<{ paused?: boolean }>();
const hasFilm=inject('amami-pelagic',false);
const canvas = ref<HTMLCanvasElement | null>(null);
let stop: ReturnType<typeof drawCosmos> | undefined;
onMounted(() => {
  if (canvas.value) {
    stop = drawCosmos(canvas.value, { isPaused: () => !!props.paused });
    stop.setPaused(!!props.paused);
  }
});
watch(() => props.paused, paused => stop?.setPaused(!!paused), { flush: 'sync' });
onBeforeUnmount(() => stop?.());
</script>
