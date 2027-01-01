<template>
  <span class="book-portrait" :class="{ prominent }" aria-hidden="true">
    <span class="photo hh-chibi">
      <span v-if="!source || loaded !== source">{{ name.slice(0, 1) }}</span>
      <img v-if="source" :key="source" :src="source" :class="{ ready: loaded === source }"
        :loading="prominent ? 'eager' : 'lazy'" alt="" decoding="async" @load="loaded = source" />
    </span>
    <svg v-if="prominent" viewBox="0 0 100 100" fill="none" stroke="currentColor">
      <circle cx="50" cy="50" r="44.7" stroke-width="1.2" stroke-dasharray="54 3 2 4 26 3 2 4"/>
      <circle cx="50" cy="50" r="48" stroke-dasharray=".8 4.22" stroke-width="2.5" opacity=".72"/>
      <path d="M4 47A46 46 0 0 1 45 4M96 53A46 46 0 0 1 55 96" stroke-width="1.6"/>
      <path d="M50 0 54 5 50 10 46 5ZM50 90l4 5-4 5-4-5ZM0 50l5-4 6 4-6 4ZM89 50l6-4 5 4-5 4Z" fill="#ffe3a2" stroke="#4f4c55" stroke-width=".7"/>
    </svg>
  </span>
</template>
<script setup lang="ts">
import { ref } from 'vue';
defineProps<{ name: string; source?: string | null; prominent?: boolean }>();
const loaded = ref<string | null>();
</script>
<style scoped>
.book-portrait {
  position: relative; display: grid; flex: none; place-items: center; aspect-ratio: 1;
  color: #ffe3a0; width: 52px; border: 1px solid #dbbd86; border-radius: 50%;
  background: #192b48; box-shadow: 0 1px 5px #041d3e3d;
}
.prominent { width: 100%; border: 0; background: #091c36b3; box-shadow: 0 2px 12px #050e2a60; }
.photo {
  position: absolute; inset: 2px; font: 750 19px/1 var(--hh-face);
  display: grid; place-items: center; color: #394e6c;
  background: radial-gradient(ellipse at 60% 22%,#fff3d0, #cee1f8 58%, #99b5d6);
}
.prominent .photo {
  inset: 7.5%; border: 1px solid #fff3cb; font-size: 25px;
  background: radial-gradient(ellipse at 40% 20%, #fff9dd, #b7dcfa 61%, #6b9bc2);
}
.photo img { opacity: 0; --hh-avatar-height: 165%; }
.photo img.ready { opacity: 1; }
.book-portrait svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>
