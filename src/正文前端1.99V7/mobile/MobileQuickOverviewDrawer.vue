<template>
  <FieldOverview class="bpm-cover"
      @close="emit('close')"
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
</template>
<script setup lang="ts">
import { inject } from 'vue';
import type { ContentRendererContext } from '../types/content-renderer';
import type { JsonPatchAuditView, JsonPatchPanelView } from '../desktop/panel-runtime';
import { readTacticalOverview } from '../fullscreen/tactical-overview-data';
import FieldOverview from './FieldOverview.vue';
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
const readFloorOverview = (revision: number) => readTacticalOverview(context.message_id, revision, props.userAlias);
const affiliation = (name: string) => resolveRelationshipProfile(name)?.affiliation ?? '未登记归属';
</script>
