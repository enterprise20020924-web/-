<template>
  <div
    v-if="isFunctionPageOpen"
    ref="functionPageOverlay"
    class="bp-shittim-page"
    role="dialog"
    aria-modal="true"
    aria-label="什亭之匣"
    tabindex="-1"
    @keydown="handleFunctionPageKeydown"
  >
    <ShittimBattlePanel
      :present-contacts="presentRelationshipContacts"
      :contact-factions="contactFactions"
      :selected-contact="selectedRelationshipContact"
      :battle-pending="isStartingBattle"
      @close="emit('close-function')"
      @back="emit('close-contact')"
      @select="emit('open-contact', $event)"
      @start="emit('start-sex-battle', $event)"
    />
  </div>

  <div
    v-if="isThinkingPageOpen"
    ref="thinkingPageOverlay"
    class="bp-function-page-overlay bp-thinking-page-overlay"
    role="dialog"
    aria-modal="true"
    aria-labelledby="bp-thinking-page-title"
    tabindex="-1"
    @click.self="emit('close-thinking')"
    @keydown="handleThinkingPageKeydown"
  >
    <TraceNotebook :text="thinkingContent" :compact="phonePresentation" @close="emit('close-thinking')" />
  </div>

  <div
    v-if="portraitPreview !== null"
    ref="portraitPreviewOverlay"
    class="bp-portrait-preview-overlay"
    role="dialog"
    aria-modal="true"
    :aria-label="`${portraitPreview.label} 立绘预览`"
    tabindex="-1"
    @click.self="emit('close-portrait')"
    @keydown="handlePortraitPreviewKeydown"
  >
    <PortraitGallery :src="portraitPreview.src" :name="portraitPreview.label" :line="portraitPreview.line" @close="emit('close-portrait')" />
  </div>
</template>

<script setup lang="ts">
import { usePhonePresentation } from '../../fullscreen/fullscreen-controller';
import { ref, watch } from 'vue';
import { defineSyncedAsyncComponent } from '../../engine/style-sync';
import type { ContactFaction, RelationshipContact } from '../../mobile/relationship-runtime';
const ShittimBattlePanel = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "shittim-panel" */ '../../modules/ShittimBattlePanel.vue'),
);
import { focusOverlayAfterRender, trapFocusWithin } from '../overlay-focus';
import type { PortraitPreview } from '../types';

const phonePresentation = usePhonePresentation();
const TraceNotebook = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "trace-notebook" */ '../../stage/TraceNotebook.vue'),
);
const PortraitGallery = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "portrait-gallery" */ '../../stage/PortraitGallery.vue'),
);

const props = defineProps<{
  isFunctionPageOpen: boolean;
  isThinkingPageOpen: boolean;
  thinkingContent: string;
  presentRelationshipContacts: RelationshipContact[];
  contactFactions: ContactFaction[];
  selectedRelationshipContact: RelationshipContact | null;
  isStartingBattle: boolean;
  portraitPreview: PortraitPreview | null;
}>();
const emit = defineEmits<{
  'close-function': [];
  'close-thinking': [];
  'open-contact': [contact: RelationshipContact];
  'close-contact': [];
  'start-sex-battle': [challengeNote?: string];
  'close-portrait': [];
}>();
const functionPageOverlay = ref<HTMLElement | null>(null);
const thinkingPageOverlay = ref<HTMLElement | null>(null);
const portraitPreviewOverlay = ref<HTMLElement | null>(null);

watch(
  () => [props.isFunctionPageOpen, props.selectedRelationshipContact] as const,
  ([isOpen]) => {
    if (isOpen) focusOverlayAfterRender(() => functionPageOverlay.value);
  },
  { immediate: true },
);
watch(
  () => props.isThinkingPageOpen,
  isOpen => {
    if (isOpen) focusOverlayAfterRender(() => thinkingPageOverlay.value);
  },
  { immediate: true },
);
watch(
  () => props.portraitPreview,
  preview => {
    if (preview !== null) focusOverlayAfterRender(() => portraitPreviewOverlay.value);
  },
  { immediate: true },
);

function handleFunctionPageKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  event.stopPropagation();
  if (props.selectedRelationshipContact === null) emit('close-function');
  else emit('close-contact');
}
function handleThinkingPageKeydown(event: KeyboardEvent) {
  trapFocusWithin(event, thinkingPageOverlay.value);
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    emit('close-thinking');
  }
}
function handlePortraitPreviewKeydown(event: KeyboardEvent) {
  trapFocusWithin(event, portraitPreviewOverlay.value);
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    emit('close-portrait');
  }
}
</script>

<style scoped>
.bp-shittim-page {
  position: absolute;
  inset: 0;
  z-index: 50;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  outline: none;
}
</style>
