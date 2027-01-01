<template>
  <svg viewBox="775 18 442 387" aria-hidden="true" focusable="false">
    <image v-if="frameUrl" :href="frameUrl" width="1984" height="686" />
  </svg>
</template>

<script setup lang="ts">
import { onBeforeUnmount, shallowRef } from 'vue';
import { retainForkCachedImage } from '../assets/image-preload-runtime';
import { resolveFullbodyAssetUrl } from '../portrait-registry';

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
