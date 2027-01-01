<template>
  <span class="amami-map-person-face">
    <img v-if="url" :src="url" alt="" width="64" height="64" decoding="async" draggable="false" @error="attempt++" />
    <CrowdPortrait v-else-if="handheld" style="--p-strong: #ccb07b" />
    <span v-else aria-hidden="true">{{ person.name.slice(0, 2) }}</span>
  </span>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { CrowdPortrait } from '../vector/crowd-portrait';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { getCampusCharacterAvatarUrls, type CampusCharacterHabit } from './campus-character-encounters';
const props = defineProps<{ person: CampusCharacterHabit }>();
const handheld = usePhonePresentation();
const attempt = ref(0);
const url = computed(() => getCampusCharacterAvatarUrls(props.person)[attempt.value] ?? null);
watch(
  () => props.person.name,
  () => {
    attempt.value = 0;
  },
);
</script>
