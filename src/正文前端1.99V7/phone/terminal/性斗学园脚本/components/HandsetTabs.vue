<template>
  <nav ref="rail" class="hs-tabs" :aria-label="label">
    <button
      v-for="choice in options" :key="choice"
      type="button" :aria-pressed="choice === modelValue" @click="select(choice)"
    >
      <svg v-if="choice === modelValue" viewBox="0 0 20 20" aria-hidden="true">
        <path d="m10 1 8 9-8 9-8-9Z" fill="none" stroke="currentColor" stroke-width="1.4" />
        <path d="m10 5 4 5-4 5-4-5Z" fill="currentColor"/>
      </svg>
      {{ choice }}
    </button>
  </nav>
</template>
<script setup lang="ts">
import { nextTick, ref } from 'vue';
defineProps<{ modelValue: string; label: string; options: readonly string[] }>();
const emit = defineEmits<{ 'update:modelValue': [string] }>();
const rail = ref<HTMLElement>();
async function select(value: string) {
  emit('update:modelValue', value);
  await nextTick();
  const sheets = rail.value?.closest('.hs-spine')?.nextElementSibling;
  if (sheets?.scrollTop) sheets.scrollTop = 0;
  const panel = rail.value?.closest<HTMLElement>('.status-content');
  if (!panel || !rail.value || !panel.scrollTop) return;
  // A sticky rail can otherwise leave the reader halfway through a different section.
  const prior = rail.value.previousElementSibling;
  if (prior) {
    const offset = prior.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
    if (offset < 0) panel.scrollTop += offset;
  } else panel.scrollTop = 0;
}
</script>
