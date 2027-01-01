<template>
  <video ref="player" :poster="poster" muted loop playsinline preload="none" aria-hidden="true" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps<{ movie: string; poster: string; paused?: boolean }>();
const player = ref<HTMLVideoElement>();
let host: Document;
let observer: IntersectionObserver;
let reduced: MediaQueryList;
let visible = false;

function sync() {
  const video = player.value!;
  if (!visible || props.paused || host.hidden || reduced.matches) {
    video.pause();
    return;
  }
  if (!video.src) video.src = props.movie;
  video.muted = true;
  void video.play().catch(error => {
    if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') throw error;
  });
}

onMounted(() => {
  host = player.value!.ownerDocument;
  const win = host.defaultView!;
  reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  observer = new win.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(player.value!);
  reduced.addEventListener('change', sync);
  host.addEventListener('visibilitychange', sync);
});

watch(() => props.paused, sync);
onBeforeUnmount(() => {
  observer.disconnect();
  host.removeEventListener('visibilitychange', sync);
  reduced.removeEventListener('change', sync);
  player.value!.pause();
});
</script>
