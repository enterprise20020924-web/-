<template>
  <section
    class="bpm-overview bpm-cover"
    :class="{ 'is-midnight-ui': isMidnightMode }"
    role="dialog"
    aria-modal="true"
    aria-label="随身速览"
  >
    <header class="bpm-cover-heading">
      <svg class="bpm-overview-lip" viewBox="0 0 380 54" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0H380V46L0 54Z" fill="#08185b" />
        <path d="M0 0H236L99 48 0 51Z" fill="#0d47fa" />
        <path d="M0 8 74 0 0 25ZM177 0 256 0 145 39Z" fill="#278aff" />
        <path d="M76 52 338 44 223 51ZM230 0 206 10 243 0Z" fill="#70fbff" />
        <path d="M378 30 246 49 294 48Z" fill="#16beff"/>
        <path d="M148 2 173 2 139 7Z" fill="#ff4972"/>
      </svg>
      <strong>随身速览</strong>
      <button type="button" aria-label="关闭随身速览" @click="emit('close')">
        <svg viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5">
          <path d="M10 3 2 11 10 19M2 11H21" />
        </svg>
        返回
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
import { inject } from 'vue';
import type { ContentRendererContext } from '../types/content-renderer';
import type { JsonPatchAuditView, JsonPatchPanelView } from '../desktop/panel-runtime';
import { readTacticalOverview } from '../fullscreen/tactical-overview-data';
import FullscreenRightSidebar from '../fullscreen/FullscreenRightSidebar.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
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
const readFloorOverview = (revision: number) => readTacticalOverview(context.message_id, revision, props.userAlias);
const affiliation = (name: string) => resolveRelationshipProfile(name)?.affiliation ?? '未登记归属';
</script>
