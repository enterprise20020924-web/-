<template>
  <div v-show="active" class="status-bar-shell is-docked-shell">
    <StatusBar
      :is-visible="active"
      :docked="true"
      :handheld="handheld"
      :handset-bar="handsetBar"
      :docked-active="active && !suspended"
      :subscreen-assets="assets"
      :personal-info="personalInfo"
      :personal-info-actions="personalInfoActions"
      @close="handleClose"
    />
  </div>
</template>

<script setup lang="ts">
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../../../personal-info-bridge';
import type { ShittimSubscreenAssets } from '../../../subscreen-assets';
import StatusBar from './StatusBar.vue';

const props = withDefaults(
  defineProps<{
    onClose?: () => void;
    handheld?: boolean;
    handsetBar?: HTMLElement;
    active?: boolean;
    suspended?: boolean;
    assets?: ShittimSubscreenAssets;
    personalInfo?: ShittimPersonalInfoSnapshot;
    personalInfoActions?: ShittimPersonalInfoActions;
  }>(),
  {
    active: true,
    suspended: false,
  },
);

function handleClose() {
  props.onClose?.();
}
</script>

<style scoped>
.status-bar-shell.is-docked-shell {
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}
</style>
