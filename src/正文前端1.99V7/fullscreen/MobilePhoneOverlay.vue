<template>
  <section class="bp-fs-mobile-phone hh-page" role="dialog" aria-modal="true" aria-label="学园手机">
    <FieldBar title="学园手机" icon="phone" @back="emit('close')">
      <div ref="appRail" class="terminal-nav"></div>
      <button type="button" class="hh-key" @click="emit('open-overview')">速览</button>
      <button type="button" class="day-control" :aria-label="isMidnightMode ? '切换日间' : '切换午夜'" @click="toggleMidnightMode">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
          <g v-if="isMidnightMode"><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></g>
          <path v-else d="M20 15A8.5 8.5 0 1 1 9 4q-3 12 11 11Z"/>
        </svg>
      </button>
    </FieldBar>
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
      <DockedSkylinkSubscreen v-if="appRail" :handset-bar="appRail" :active="active" :personal-info="personalInfoSnapshot" :personal-info-actions="personalInfoActions"
        @switch-overview="emit('return-to-story')" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue';
import DockedSkylinkSubscreen from './DockedSkylinkSubscreen.vue';
import FieldBar from '../mobile/FieldBar.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { useWorkspacePersonalInfo, type WorkspaceOverviewProps, type WorkspaceOverviewEvents } from './use-workspace-personal-info';

const props = defineProps<WorkspaceOverviewProps & { active: boolean }>();
const emit = defineEmits<WorkspaceOverviewEvents & { 'open-overview': []; close: []; 'return-to-story': [] }>();
const { personalInfoSnapshot, personalInfoActions } = useWorkspacePersonalInfo(props, emit, () => emit('close'));
const uid = 'bp-fs-phone-' + useId();
const appRail = ref<HTMLElement>();
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
</script>
<style scoped>
.bp-fs-mobile-phone.hh-page { container: terminal-shell / size; background: #122039; padding-top: var(--bp-safe-top, 0px); }
.bp-fs-mobile-phone .day-control { display: grid; place-items: center; width: 38px; height: 38px; color: #ffe4ab; background: #2f4663; border: 0; border-radius: 50%; padding: 0; }
.terminal-nav:empty { display: none; }
.terminal-nav { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1; }
.bp-fs-mobile-phone :deep(.field-tools:has(.terminal-nav:not(:empty))) { flex: 1; min-width: 0; }
.terminal-nav :deep(.terminal-caption) { display: flex; gap: 7px; align-items: center; min-width: 0; font-size: 15px; color: #fff4d8; margin-right: auto; }
.terminal-nav :deep(.terminal-caption::before) { content: ''; width: 1px; height: 18px; margin: 0 5px 0 8px; transform: skewX(-21deg); background: #ebc882; }
.terminal-nav :deep(img) { width: 30px; height: 30px; object-fit: contain; background: #e6f1ff; border-radius: 9px; }
.terminal-nav :deep(small) { font-size: 12px; color: #ffc7ce; }
.terminal-nav :deep(button) {
  min-height: 38px; display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 650;
  color: #fff2d7; background: #243c5c; border: 1px solid #ffe1ab7a; border-radius: 20px; padding: 0 12px;
}
.terminal-nav :deep(button[aria-expanded=true]), .terminal-nav :deep(button:active) { color: #16233b; background: #ffdf9c; }
.terminal-nav :deep(svg) { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; }
@container terminal-shell (max-width: 670px) {
  .bp-fs-mobile-phone :deep(.field-bar:has(.terminal-nav:not(:empty)) h3),
  .bp-fs-mobile-phone :deep(.field-bar:has(.terminal-nav:not(:empty)) .field-mark),
  .terminal-nav :deep(.terminal-caption::before), .terminal-nav :deep(small) { display: none; }
}
@container terminal-shell (max-width: 515px) {
  .terminal-nav :deep(svg), .terminal-nav :deep(img) { display: none; }
  .terminal-nav :deep(button) { padding-inline: 7px; }
}
.day-control svg { width: 21px; height: 21px; }
.bp-fs-mobile-phone .hh-key { min-height: 37px; padding-inline: 13px; font-size: 13px; }
.bp-fs-mobile-phone.hh-page .bp-fs-mobile-phone-body > .bp-fs-phone-cradle { width: 100%; max-width: none; border: 0; border-radius: 0; }
@container terminal-shell (max-width: 340px) {
  .bp-fs-mobile-phone .day-control { display: none; }
}
</style>
