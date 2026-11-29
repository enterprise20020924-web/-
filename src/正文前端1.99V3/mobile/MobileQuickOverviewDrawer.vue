<template>
  <section
    ref="surface"
    class="bpm-overview bpm-cover"
    :class="{ 'is-midnight-ui': isMidnightMode }"
    role="dialog"
    aria-modal="true"
    aria-label="随身速览"
  >
    <MobileTacticalFrame variant="drawer" />
    <header class="bpm-cover-heading">
      <svg class="bpm-overview-lip" :viewBox="`0 0 ${width} 36`" aria-hidden="true">
        <path
          :d="`M9 1H${width - 8}l6 6v21l-7 7H2V8Z`"
          fill="var(--bpm-porcelain)"
          stroke="var(--bpm-thread)"
          vector-effect="non-scaling-stroke"
        />
        <path d="M10 2h36l-3 2H8Z" fill="var(--bpm-crimson)" />
      </svg>
      <strong>随身速览</strong>
      <button type="button" class="bpm-key bp-schale-control" aria-label="关闭随身速览" @click="emit('close')">
        <SchaleKeycapPlate variant="steel" shape="pill" /><span>返回</span>
      </button>
    </header>
    <FullscreenRightSidebar
      overview-only
      :read-floor-overview="readFloorOverview"
      :message-id="context.message_id"
      :variable-revision="context.variable_revision"
      :user-alias="userAlias"
      :hero-avatar-url="heroAvatarUrl"
      :stage-location-label="stageLocationLabel"
      :parallel-events="context.parallel_events"
      :json-patch-panel="jsonPatchPanel"
      :json-patch-audit="jsonPatchAudit"
      :resolve-parallel-event-avatar-url="resolveRelationshipAvatarUrl"
      :resolve-parallel-event-affiliation="affiliation"
      @open-map="emit('map', $event)"
      @open-talent="emit('talent', $event)"
      @open-bank="emit('bank')"
      @open-shop="emit('shop')"
      @open-contact-dossier="contact => emit('contact', contact)"
      @open-shittim="emit('shittim')"
      @audit-jsonpatch="emit('audit')"
    />
  </section>
</template>
<script setup lang="ts">
import { inject, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import type { ContentRendererContext } from '../types/content-renderer';
import type { JsonPatchAuditView, JsonPatchPanelView } from '../desktop/panel-runtime';
import { readTacticalOverview } from '../fullscreen/tactical-overview-data';
import FullscreenRightSidebar from '../fullscreen/FullscreenRightSidebar.vue';
import SchaleKeycapPlate from '../fullscreen/SchaleKeycapPlate.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import MobileTacticalFrame from './MobileTacticalFrame.vue';
import {
  resolveRelationshipAvatarUrl,
  resolveRelationshipProfile,
  type RelationshipContact,
} from './relationship-runtime';
const props = defineProps<{
  userAlias: string;
  heroAvatarUrl: string | null;
  stageLocationLabel: string;
  jsonPatchPanel: JsonPatchPanelView | null;
  jsonPatchAudit: JsonPatchAuditView;
}>();
const emit = defineEmits<{
  close: [];
  map: [event: MouseEvent];
  talent: [event: MouseEvent];
  bank: [];
  shop: [];
  audit: [];
  shittim: [];
  contact: [contact: RelationshipContact];
}>();
const context = inject<ContentRendererContext>('content_renderer_context')!;
const { isMidnightMode } = useNarrativeChatTheme();
const surface = ref<HTMLElement>();
const { width } = useElementSize(surface, { width: 350, height: 590 });
const readFloorOverview = (revision: number) => readTacticalOverview(context.message_id, revision, props.userAlias);
const affiliation = (name: string) => resolveRelationshipProfile(name)?.affiliation ?? '未登记归属';
</script>
