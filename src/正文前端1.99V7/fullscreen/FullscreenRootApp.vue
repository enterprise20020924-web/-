<template>
  <DesktopApp
    :fullscreen="true"
    :style="[textSizeStyle, portraitSizeStyle]"
    :data-portrait-size="portraitSizePercent"
    @vue:mounted="emit('ready')"
  />
</template>

<script setup lang="ts">
import { inject, onMounted, watch } from 'vue';
import { restoreInlineCombat } from '../battle/inline-session';
import { defineSyncedAsyncComponent } from '../engine/style-sync';
import { useNarrativePortraitSize } from '../modules/narrative-portrait-size';
import { useNarrativeTextSize } from '../modules/narrative-text-size';
import type { ContentRendererContext } from '../types/content-renderer';

const DesktopApp = defineSyncedAsyncComponent(() => import(/* webpackChunkName: "desktop-app" */ '../App.vue'));
const emit = defineEmits<{ ready: [] }>();

const { textSizeStyle } = useNarrativeTextSize();
const { portraitSizePercent, portraitSizeStyle } = useNarrativePortraitSize();

const context = inject<ContentRendererContext>('content_renderer_context');
if (context === undefined) {
  throw Error('[content-chat-renderer] missing fullscreen renderer context');
}

onMounted(() => {
  void restoreInlineCombat(context.message_id);
});

watch(
  () => context.message_id,
  nextId => {
    void restoreInlineCombat(nextId);
  },
);
</script>
