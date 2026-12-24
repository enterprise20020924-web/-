<template>
  <section class="bp-choice-analysis" aria-label="选项分析">
    <svg class="bp-analysis-paper" viewBox="0 0 900 94" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H900V94H0Z" fill="var(--analysis-sheet)" />
      <path d="M3 80 214 10 897 8 881 80 62 91Z" fill="var(--analysis-shadow)" />
      <path d="M13 20 896 6 879 81 0 82Z" fill="var(--analysis-page)" />
      <path d="M72 19 308 15 164 19 82 28ZM621 83 874 78 886 46 880 83Z" fill="#4adeff" />
      <path d="M0 23 180 14Q74 31 21 84H0Z" fill="#34a8ff" opacity=".17" />
      <path d="M886 9 867 20 878 8ZM892 8 874 27 883 8Z" fill="#2361fb" opacity=".52" />
    </svg>
    <svg class="bp-choice-analysis-top" viewBox="775 18 442 387" aria-hidden="true" focusable="false">
      <image v-if="frameUrl" :href="frameUrl" width="1984" height="686" />
    </svg>
    <div class="bp-choice-analysis-body">
      <p class="bp-choice-analysis-text">{{ text }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue';
import { retainForkCachedImage } from '../assets/image-preload-runtime';
import { resolveFullbodyAssetUrl } from '../portrait-registry';

defineProps<{ text: string }>();
const sourceUrl = resolveFullbodyAssetUrl('阿洛娜COT.png');
const lease = retainForkCachedImage(sourceUrl);
const frameUrl = shallowRef(lease.peek() ?? '');
let disposed = false;
if (!frameUrl.value) {
  void lease.resolve().then(
    url => {
      if (!disposed) frameUrl.value = url;
    },
    () => {
      if (!disposed) frameUrl.value = sourceUrl;
    },
  );
}
onBeforeUnmount(() => {
  disposed = true;
  lease.release();
});
</script>

<style scoped>
.bp-choice-analysis {
  --analysis-sheet: #edf6ff;
  --analysis-page: #fff;
  --analysis-shadow: #8bc1ee;
  --analysis-text: #153367;
  display: flex;
  gap: 6px;
  position: relative;
  align-items: center;
  inline-size: 100%;
  min-width: 0;
  margin: 0;
  padding: 0 6% 0 2%;
  isolation: isolate;
}
.bp-choice-analysis-top {
  flex: none;
  width: clamp(61px, 9.6cqi, 104px);
  aspect-ratio: 442/387;
  align-self: flex-end;
  margin-bottom: 1%;
}
.bp-choice-analysis-body {
  min-width: 0;
  padding: 24px 0 19px;
}
.bp-analysis-paper {
  position: absolute;
  z-index: -1;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  overflow: hidden;
  pointer-events: none;
}
.bp-choice-analysis-text {
  margin: 0;
  padding: 0;
  color: var(--analysis-text);
  font: inherit;
  font-size: calc(clamp(14px, 1.4cqi, 18px) * var(--bp-reading-scale, 1));
  font-weight: 620;
  line-height: 1.63;
  text-shadow: none;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
:global(.is-midnight-ui .bp-choice-analysis) {
  --analysis-sheet: #08173c;
  --analysis-page: #10285c;
  --analysis-shadow: #195bc8;
  --analysis-text: #e9fdff;
}
</style>
