<template>
  <svg
    ref="svgRef"
    class="sk-amami-mark"
    viewBox="245 237 3620 2188"
    fill="currentColor"
    role="img"
    aria-label="AMAMI"
  >
    <title>AMAMI</title>
    <defs v-if="fallbackInline && vectorData">
      <mask
        :id="fallbackMaskId"
        x="245"
        y="237"
        width="3620"
        height="2188"
        maskUnits="userSpaceOnUse"
        :style="{ maskType: vectorData.maskDataUrl ? 'luminance' : 'alpha' }"
      >
        <image
          v-if="vectorData.maskDataUrl"
          :href="vectorData.maskDataUrl"
          x="245"
          y="237"
          width="3620"
          height="2188"
          preserveAspectRatio="none"
        />
        <g v-else-if="vectorData.layers" :transform="vectorData.transform" fill="#fff" style="isolation: isolate">
          <path
            v-for="(layer, index) in vectorData.layers"
            :key="index"
            :d="layer.d"
            :opacity="layer.opacity"
            style="mix-blend-mode: plus-lighter"
          />
        </g>
      </mask>
    </defs>
    <!-- The mask contains only traced Bezier paths; currentColor is applied once. -->
    <rect
      v-if="activeMaskId"
      x="245"
      y="237"
      width="3620"
      height="2188"
      :mask="`url(#${activeMaskId})`"
    />
  </svg>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import {
  acquireSharedAmamiMask,
  amamiVectorRef,
  loadAmamiVector,
  releaseSharedAmamiMask,
  type AmamiVectorData,
} from './amami-vector';

const svgRef = ref<SVGSVGElement | null>(null);
const fallbackMaskId = `amami-vector-${useId()}`;
const sharedMaskId = ref<string | null>(null);
const fallbackInline = ref(false);
const vectorData = amamiVectorRef;
let acquiredRoot: Node | null = null;
let mounted = false;

const activeMaskId = computed(() => {
  if (!vectorData.value) return null;
  if (sharedMaskId.value) return sharedMaskId.value;
  return fallbackInline.value ? fallbackMaskId : null;
});

function syncSharedMask(data: AmamiVectorData | null) {
  if (!mounted || !data || !svgRef.value || acquiredRoot !== null) return;
  const acquired = acquireSharedAmamiMask(svgRef.value, data);
  if (acquired) {
    acquiredRoot = acquired.root;
    sharedMaskId.value = acquired.id;
    fallbackInline.value = false;
  } else {
    fallbackInline.value = true;
  }
}

void loadAmamiVector().catch(() => undefined);

onMounted(() => {
  mounted = true;
  syncSharedMask(vectorData.value);
});

watch(vectorData, data => {
  syncSharedMask(data);
});

onBeforeUnmount(() => {
  mounted = false;
  if (acquiredRoot !== null) {
    releaseSharedAmamiMask(acquiredRoot);
    acquiredRoot = null;
    sharedMaskId.value = null;
  }
});
</script>
