<template>
  <section class="bp-fs-mobile-phone" role="dialog" aria-modal="true" aria-label="学园手机">
    <MobileWorkspaceBar phone @switch="emit('open-overview')" @close="emit('close')" />
    <div class="bp-fs-mobile-phone-body">
      <svg class="bp-fs-phone-backdrop" aria-hidden="true" width="100%" height="100%">
        <defs>
          <radialGradient :id="uid + '-sea'">
            <stop stop-color="#174576" /><stop offset=".65" stop-color="#0d264f" /><stop offset="1" stop-color="#071731" />
          </radialGradient>
          <pattern :id="uid + '-grid'" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 48V0h48M21 24h6m-3-3v6" fill="none" stroke="#77cdea" stroke-opacity=".18" />
            <circle cx="1" cy="1" r="1" fill="#79e1ff" opacity=".65" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#${uid}-sea)`" />
        <rect width="100%" height="100%" :fill="`url(#${uid}-grid)`" />
      </svg>
      <DockedSkylinkSubscreen :active="active" :personal-info="personalInfoSnapshot" :personal-info-actions="personalInfoActions"
        @switch-overview="emit('open-overview')" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import DockedSkylinkSubscreen from './DockedSkylinkSubscreen.vue';
import MobileWorkspaceBar from './MobileWorkspaceBar.vue';
import { useWorkspacePersonalInfo, type WorkspaceOverviewProps, type WorkspaceOverviewEvents } from './use-workspace-personal-info';

const props = defineProps<WorkspaceOverviewProps & { active: boolean }>();
const emit = defineEmits<WorkspaceOverviewEvents & { 'open-overview': []; close: [] }>();
const { personalInfoSnapshot, personalInfoActions } = useWorkspacePersonalInfo(props, emit, () => emit('close'));
const uid = 'bp-fs-phone-' + useId();
</script>
