<template>
  <span class="contact-print">
    <span v-if="!src || ready !== src" aria-hidden="true">{{ contactInitial(name) }}</span>
    <img
      v-if="src"
      :key="src"
      :src="src"
      :alt="name"
      loading="lazy"
      decoding="async"
      :class="{ 'is-chibi': chibi, 'is-ready': ready === src }"
      @load="ready = src"
      @error="emit('error', name)"
    />
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { contactInitial } from '../composables/useMomoAvatars';

defineProps<{ src: string; name: string; chibi: boolean }>();
const emit = defineEmits<{ error: [name: string] }>();
const ready = ref('');
</script>

<style scoped>
.contact-print {
  display: grid;
  place-items: center;
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.contact-print img {
  display: block;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
  opacity: 0;
  transition: opacity .15s;
}
.contact-print img.is-ready { opacity: 1; }
.contact-print img.is-chibi {
  object-position: 50% 8%;
  transform: scale(1.52);
  transform-origin: 50% 7%;
}
</style>
