<template>
  <ShittimHaloBanner v-if="isDocked" v-bind="props" />
  <header v-else class="sk-module-banner">
    <div>
      <span class="sk-kicker">{{ code }} / {{ label }}</span>
      <h2>{{ title }}</h2>
      <p>{{ description }}</p>
    </div>
    <span class="sk-module-symbol" aria-hidden="true"><i :class="icon"></i></span>
  </header>
</template>

<script setup lang="ts">
import ShittimHaloBanner from '../性斗学园脚本/components/shittim-ui/ShittimHaloBanner.vue';
import { useShittimDockedContext } from '../性斗学园脚本/components/shittim-ui/shittimContext';

const props = defineProps<{ code: string; label: string; title: string; description: string; icon: string }>();
const { isDocked } = useShittimDockedContext();
</script>
