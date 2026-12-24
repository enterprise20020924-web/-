<template>
  <template v-if="fullpageLandscape">
    <div class="bp-fs-overview-left">
      <slot name="profile" />
      <slot name="facilities" />
    </div>
    <slot />
  </template>
  <template v-else>
    <slot name="profile" />
    <slot />
    <slot name="facilities" />
  </template>
</template>

<script setup lang="ts">
defineProps<{ fullpageLandscape?: boolean }>();
</script>
