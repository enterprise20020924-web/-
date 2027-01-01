<template>
  <span class="pass-portrait" aria-hidden="true">
    <svg v-if="!visible" class="pass-seal" viewBox="0 0 80 80" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="40" cy="40" r="36" stroke-dasharray="2 5"/>
      <circle cx="40" cy="40" r="32"/>
      <path d="m40 15 21 12v25L40 65 19 52V27Zm0 25v25M19 27l21 13 21-13M28 22l22 12" stroke-width="2"/>
      <path d="M40 25l4 9-4 2-4-2Z" fill="currentColor"/>
    </svg>
    <img v-for="layer in layers" :key="layer.key" :src="layer.src" :class="{ developed: visible?.src === layer.src }"
      decoding="async" alt="" draggable="false" @load="layer.load" @error="layer.error"/>
  </span>
</template>

<script setup lang="ts">
import { watch } from 'vue';
import { createPortraitSwitch } from '../engine/portrait-switch';

const props = defineProps<{ src: string; name: string }>();
const emit = defineEmits<{ unavailable: [url: string] }>();
const { layers, visible, unavailable } = createPortraitSwitch(
  () => ({ src: props.src, label: props.name }),
  () => null,
);
watch(unavailable, missing => { if (missing) emit('unavailable', props.src); });
</script>

<style scoped>
.pass-portrait { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; }
.pass-seal { width:50%; color:#effaff; opacity:.72; filter:drop-shadow(0 1px 4px #0a1d4970); }
.pass-portrait img {
  position:absolute; width:164%; max-width:none; height:var(--pass-scale,256%); max-height:none;
  object-fit:contain; object-position:center top; left:-32%; top:0; opacity:0;
  mask-image:var(--pass-fade,none);
}
.pass-portrait img.developed { opacity:1; filter:drop-shadow(2px 3px 3px #08122546); }
@media (prefers-reduced-motion:no-preference) {
  .pass-portrait img.developed { animation:pass-in .25s ease-out; }
  @keyframes pass-in { from { opacity:0; transform:translateY(4px); } }
}
</style>
