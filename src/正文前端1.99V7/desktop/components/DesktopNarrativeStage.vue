<template>
  <div
    v-if="isNarrativeMinimized"
    class="bp-narrative-minimized-stage"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
  >
    <div class="bp-narrative-minidock">
      <button class="bp-narrative-minidock-restore" type="button" aria-label="恢复剧情舞台" @click="emit('restore')">
        <img class="bookmark-scenery" :src="stageSceneBackgroundUrl" alt="" draggable="false" />
        <svg class="bookmark-border" viewBox="0 0 1200 128" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H330L286 128H0Z" fill="#234dfa" opacity=".21" />
          <path d="M0 111 333 52 326 88 0 128Z" fill="#0a399a" opacity=".64" />
          <path d="M0 124 310 92 302 128H0Z" fill="#152af6" />
          <path d="M336 0H1200V128H243Z" fill="var(--tide-marker)" />
          <path d="M351 0H1200V128H254Z" fill="var(--tide-navy)" />
          <path d="M313 108 384 0H1035L1121 84Z" fill="var(--tide-ink)" />
          <path d="M869 128 1125 0H1200V128Z" fill="var(--tide-blue)" />
          <path d="M942 0H1108L933 50Z" fill="#3974ff" opacity=".45" />
          <path d="M1200 53 1043 118 1200 69ZM331 3 240 107 315 7Z" fill="#fbfeff" />
          <path d="M0 0H64L0 21ZM1125 126 1200 112V128Z" fill="#fe4f74" />
        </svg>
        <AronaAssistant class="bp-narrative-minidock-arona" />
        <span class="bookmark-info">
          <strong>{{ stageLocationLabel }}</strong>
          <time>{{ stageTimeLabel }}</time>
        </span>
        <span class="bookmark-text"><b>{{ activeSpeakerName }}</b>{{ currentSegment?.text }}</span>
        <span v-if="segmentCount" class="bookmark-page">
          <span><i :style="{ transform: 'scaleX(' + (currentIndex + 1) / segmentCount + ')' }" /></span>
          {{ currentIndex + 1 }} / {{ segmentCount }}
        </span>
        <span class="bookmark-read">
          继续阅读
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M2 5 15 12 2 19 6 12ZM13 5 24 12 13 19 18 12Z"/>
          </svg>
        </span>
      </button>
      <button
        class="bp-narrative-minidock-battle"
        type="button"
        :aria-label="hasBattle ? '返回战斗' : '打开手动性斗'"
        @click="hasBattle ? emit('resume-battle') : emit('open-manual-battle', $event)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M13 1 3 14H10L8 23 21 9H14L17 1Z" />
        </svg>
        {{ hasBattle ? '返回战斗' : '手动性斗' }}
      </button>
    </div>
  </div>

  <SkyHeader
    v-if="!isNarrativeMinimized"
    :portrait="visibleNpc?.src || visibleUser?.src || undefined"
    :inert="backgroundInert || clean"
    :aria-hidden="backgroundInert || clean ? 'true' : undefined"
    :location="stageLocationLabel"
    :time="stageTimeLabel"
    :chat="narrativeViewMode === 'chat'"
    :midnight="isMidnightMode"
    :streaming="isStreaming"
    :thinking="hasThinkingContent"
    :fullscreen="fullscreen"
    :battle="hasBattle"
    :count="turnUpdateCount"
    @map="emit('open-map', $event)"
    @talent="emit('open-talent', $event)"
    @chest="emit('open-function', $event)"
    @trace="emit('open-thinking', $event)"
    @view="emit('toggle-view-mode')"
    @theme="toggleMidnightMode"
    @fullscreen="fullscreen ? emit('exit-fullscreen') : emit('enter-fullscreen')"
    @overview="emit('open-overview')"
    @phone="emit('open-phone')"
    @resume="emit('resume-battle')"
  >
    <template v-if="!workspace?.isCompactLandscape" #desktopTools="{ tablet }">
      <StageSlate
        :tablet="tablet"
        :chat="narrativeViewMode === 'chat'"
        :portrait="visibleUser?.src || visibleNpc?.src || undefined"
        :directed="directed"
        :lab="lab"
        :midnight="isMidnightMode"
        :fullscreen="fullscreen"
        @view="emit('toggle-view-mode')"
        @director="directed = !directed"
        @theme="toggleMidnightMode"
        @fullscreen="fullscreen ? emit('exit-fullscreen') : emit('enter-fullscreen')"
        @minimize="emit('minimize')"
      />
    </template>
  </SkyHeader>

  <div
    v-if="narrativeViewMode === 'gal'"
    class="bp-galgame-screen"
    :data-camera="theatre ? 'director' : cameraEnabled ? mode : undefined"
    :data-clean="clean || undefined"
    :data-tide="story || (cameraEnabled && mode === 'D') ? tide : undefined"
    :data-shot="displayFrame"
    :data-target="liveShot?.target"
    :data-reason="story?.reason"
    :data-focus="storyFocus"
    :data-cue="story?.tide"
    :data-pending="waitingForCast || undefined"
    :data-portrait-size="theatre || cameraEnabled ? 100 : undefined"
    :class="{
      'is-cameo-turn': currentSegment?.presentation === 'cameo',
      'is-speaking-left': isCurrentUserSpeaking,
      'is-speaking-right': isCurrentNpcSpeaking,
      'has-pair': !!visibleNpc && !cameoOnStage,
      'has-trio': !!story?.guest && !!visibleGuest,
      'is-handheld': workspace?.isCompactLandscape,
    }"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
    @click.capture="revealFirst"
    @click="advanceBlank"
    @contextmenu="contextDisplay"
  >
    <CameraDeck
      v-if="lab && !workspace?.isCompactLandscape && !isNarrativeMinimized"
      :mode="mode"
      :beat="beat"
      :speaker="activeSpeakerName"
      :index="currentIndex"
      :segments="previewSegments"
      :disabled="backgroundInert || !!suspended || isStreaming"
      :streaming="isStreaming"
      :pending="waitingForCast"
      :failed="missingCast"
      :location="stageLocationLabel"
      @mode="mode = $event"
      @tide="tide = $event"
      @jump="emit('jump-segment', $event)"
    />
    <div class="bp-galgame-scene-bg" aria-hidden="true">
      <Transition name="bp-scene-swap">
        <img
          :key="stageSceneBackgroundUrl"
          class="bp-scene-background-image"
          :src="stageSceneBackgroundUrl"
          alt=""
          decoding="async"
          @load="markSceneReady"
          @error="emit('scene-error')"
        />
      </Transition>
      <SkyLight :speaker="activeSpeakerName" />
    </div>

    <div v-show="!cameoOnStage" class="bp-galgame-sprites">
      <div
        v-for="slot in portraitSlots"
        :id="`bp-galgame-${slot.side}-sprite`"
        :key="slot.side"
        :class="[
          'bp-actor-sprite',
          `is-${slot.side}`,
          { 'is-solo': slot.side === 'user' && !visibleNpc, 'is-active': slot.active, 'is-muted': slot.muted },
        ]"
        role="button"
        :tabindex="slot.interactive ? 0 : -1"
        :aria-hidden="!slot.interactive"
        :aria-label="`查看${slot.visible?.label ?? slot.label}立绘`"
        @load.capture="readDetail"
        @click="preview(slot.visible, $event)"
        @keydown.enter="preview(slot.visible, $event)"
        @keydown.space.prevent="preview(slot.visible, $event)"
      >
        <svg v-if="slot.visible" class="cast-ripple" viewBox="0 0 360 74" aria-hidden="true">
          <ellipse cx="180" cy="39" rx="128" ry="17" fill="#020731" opacity=".47" />
          <g stroke="currentColor" fill="none">
            <ellipse cx="180" cy="39" rx="128" ry="17" transform="rotate(-3 180 39)" stroke-dasharray="163 17 47 4 7 19" />
            <path d="M12 56C42 18 246 6 342 31M329 38C312 62 157 68 101 62" opacity=".72" stroke-width="1.5"/>
          </g>
          <path d="M7 54C42 22 156 22 207 21Q49 30 7 54ZM325 29C338 52 252 61 165 62Q322 55 325 29Z" fill="currentColor" />
          <path d="M48 27 50 35 63 36 50 38 48 45 46 38 36 36 46 35Z" fill="#fff" />
        </svg>
        <DialoguePortrait
          v-for="layer in slot.layers"
          :key="layer.key"
          :line="slot.side !== 'user' && slot.visible?.label === activeSpeakerName && layer.src === slot.visible?.src ? currentSegment : null"
          class="bp-actor-portrait"
          :class="{ 'is-visible': layer.src === slot.visible?.src }"
          :alt="layer.src === slot.visible?.src ? `${slot.visible.label} 立绘` : ''"
          :aria-hidden="layer.src === slot.visible?.src ? undefined : 'true'"
          decoding="async"
          :fetchpriority="layer.src === slot.target ? 'high' : 'low'"
          :src="layer.src"
          @load="layer.load"
          @error="layer.error"
        />
      </div>
    </div>

    <CameoStandee
      v-if="cameoLayer"
      v-show="cameoOnStage"
      :key="cameoLayer.key"
      @load.capture="cameoLayer.load"
      @error.capture="cameoLayer.error"
    />
    <TidePassage
      :water-path="waterPath"
      :light-surface="!workspace?.isCompactLandscape && lightDialogueSurface(palette, cameraEnabled && tide === 'dark')"
      :speaker="activeSpeakerName"
      :affiliation="activeSpeakerAffiliation"
      :segment="currentSegment"
      :steps="theatre || isNarrativeMinimized ? undefined : visiblePreviewSegments"
      :passages="workspace?.isCompactLandscape ? undefined : previewSegments"
      :index="currentIndex"
      :at-end="isAtEnd"
      :count="segmentCount"
      :paused="backgroundInert || isNarrativeMinimized || !!suspended"
      :fullscreen="fullscreen"
      :midnight="isMidnightMode"
      :time="stageTimeLabel"
      :location="stageLocationLabel"
      @jump="emit('jump-segment', $event)"
      @previous="emit('previous')"
      @advance="isAtEnd ? emit('reverse') : emit('next')"
    >
      <template v-if="theatre && !isNarrativeMinimized" #counter>
        <PassageTicket
          ref="ticket"
          :avatar="ticketAvatar"
          :disabled="backgroundInert || !!suspended"
          :passages="previewSegments"
          :label="segmentSpeakerLabel"
          :index="currentIndex"
          @jump="emit('jump-segment', $event)"
          @open="ticketVisibility"
        />
      </template>
      <template v-if="story && !isNarrativeMinimized" #transport>
        <DirectorTransport
          ref="transport"
          :cue="directed ? story.tide : 'flood'"
          :identity="currentSegment?.id ?? ''"
          :index="currentIndex"
          :scene="stageLocationLabel"
          :count="segmentCount"
          :disabled="backgroundInert || !!suspended"
          @tide="tide = $event"
          @clean="clean = $event"
          @jump="emit('jump-segment', $event)"
        />
      </template>
      <template #portrait>
        <TidalRim v-if="story || (cameraEnabled && mode === 'D')" :tide="tide" :water-path="waterPath" />
        <SpeakerPrint
          v-if="!workspace?.isCompactLandscape && !voiceInCloseup && (closeup || isCurrentNpcSpeaking)"
          :key="speakerAvatars[0] ?? closeup?.url ?? activeSpeakerName"
          :avatars="speakerAvatars"
          :url="closeup?.url"
          :name="activeSpeakerName ?? '角色'"
          :player="isCurrentUserSpeaking"
          :line="isCurrentNpcSpeaking ? currentSegment : null"
          :mood="story && currentSegment && currentSegment.moodConfidence >= .55 ? currentSegment.mood : 'neutral'"
          @preview="closeup && preview(closeup, $event)"
        />
      </template>
    </TidePassage>
  </div>

  <div v-else class="bp-chat-screen" :inert="backgroundInert" :aria-hidden="backgroundInert ? 'true' : undefined">
    <NarrativeBubbleThread
      :transcript="transcript"
      :active-source-index="currentSegment?.sourceIndex ?? null"
      :is-streaming="isStreaming"
      :scene-background-url="stageSceneBackgroundUrl"
      :layout="workspace?.isCompactLandscape ? 'mobile' : 'desktop'"
      @scene-error="emit('scene-error')"
    />
  </div>
  <StageQuickMenu
    v-if="shortcut"
    :point="shortcut"
    :location="stageLocationLabel"
    :time="stageTimeLabel"
    :has-battle="!!hasBattle"
    :streaming="isStreaming"
    :reading="!!story"
    :clean="clean"
    @close="shortcut = undefined"
    @map="emit('open-map', $event)"
    @talent="emit('open-talent', $event)"
    @contacts="emit('open-function', $event)"
    @resume="emit('resume-battle')"
    @duel="(contact, note) => emit('quick-duel', contact, note)"
    @water="toggleDisplay"
    @review="ticket?.toggle()"
  />
</template>

<script setup lang="ts">
import CameoStandee from '../../modules/CameoStandee.vue';
import { computed, inject, ref, shallowRef, watch } from 'vue';
import type { RelationshipContact } from '../../mobile/relationship-runtime';
import { FULLSCREEN_WORKSPACE_KEY } from '../../fullscreen/fullscreen-controller';
import SkyHeader from '../../stage/SkyHeader.vue';
import SkyLight from '../../stage/SkyLight.vue';
import TidePassage from '../../stage/TidePassage.vue';
import DirectorTransport from '../../stage/DirectorTransport.vue';
import type PassageTicketView from '../../stage/PassageTicket.vue';
import { waterProfile } from '../../stage/reading-tide';
import { stageStory } from '../../engine/story-director';
import type { CameraMode, Tide } from '../../engine/gal-camera';
import '../../styles/desktop/direction.css';
import '../../styles/desktop/tidal-camera.css';
import '../../styles/desktop/story.css';
import '../../styles/desktop/reading-tide.css';
import type { NarrativeTranscript } from '../../engine/narrative-chat';
import AronaAssistant from '../../modules/AronaAssistant.vue';
import { defineSyncedAsyncComponent } from '../../engine/style-sync';
const PassageTicket = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-passage-ticket" */ '../../stage/PassageTicket.vue'),
);
const StageQuickMenu = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-shortcuts" */ '../../stage/StageQuickMenu.vue'),
);
const labDirector = shallowRef<typeof import('../../engine/gal-camera').directDialogue>();
const CameraDeck = defineSyncedAsyncComponent(async () => {
  const [deck, camera] = await Promise.all([
    import(/* webpackChunkName: "gal-camera-lab" */ '../../stage/CameraDeck.vue'),
    import(/* webpackChunkName: "gal-camera-lab" */ '../../engine/gal-camera'),
  ]);
  labDirector.value = camera.directDialogue;
  return deck;
});
const StageSlate = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-stage-slate" */ '../../stage/StageSlate.vue'),
);
const NarrativeBubbleThread = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "bubble-chat" */ '../../modules/NarrativeBubbleThread.vue'),
);
const SpeakerPrint = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-speaker-print" */ '../../stage/SpeakerPrint.vue'),
);
const TidalRim = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-tidal-rim" */ '../../stage/TidalRim.vue'),
);
import { useNarrativeChatTheme } from '../../modules/narrative-chat-theme';
import { lightDialogueSurface, stagePaletteKey } from '../../modules/narrative-palette';
import { createPortraitSwitch, type StagePortrait } from '../../engine/portrait-switch';
import { DialoguePortrait } from '../../stage/DialoguePortrait';
import type { DialogueSegment, NarrativeViewMode } from '../../types/narrative';
import type { PortraitPreview } from '../types';

const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const { current: palette } = inject(stagePaletteKey)!;
const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);

const props = defineProps<{
  backgroundInert: boolean;
  hasBattle?: boolean;
  isNarrativeMinimized: boolean;
  stageLocationLabel: string;
  activeSpeakerName: string | null;
  speakerAvatars: string[];
  hasThinkingContent: boolean;
  stageTimeLabel: string;
  stageSceneBackgroundUrl: string;
  userPortrait: StagePortrait;
  npcPortrait: StagePortrait | null;
  nextNpcPortrait: StagePortrait | null;
  isCurrentUserSpeaking: boolean;
  isCurrentNpcSpeaking: boolean;
  currentSegment: DialogueSegment | null;
  activeSpeakerAffiliation: string | null;
  previewSegments: DialogueSegment[];
  currentIndex: number;
  isAtEnd: boolean;
  segmentCount: number;
  segmentSpeakerLabel: (segment: DialogueSegment) => string;
  resolveCameraActor: (name: string) => StagePortrait;
  ticketAvatar: (segment: DialogueSegment) => string | null;
  narrativeViewMode: NarrativeViewMode;
  transcript: NarrativeTranscript;
  isStreaming: boolean;
  fullscreen?: boolean;
  turnUpdateCount?: number;
  suspended?: boolean;
}>();

const emit = defineEmits<{
  restore: [];
  minimize: [];
  'enter-fullscreen': [];
  'open-overview': [];
  'open-phone': [];
  'exit-fullscreen': [];
  'open-manual-battle': [event: MouseEvent];
  'open-function': [event: MouseEvent];
  'open-thinking': [event: MouseEvent];
  'open-map': [event: MouseEvent];
  'open-talent': [event: MouseEvent];
  'scene-error': [];
  'preview-portrait': [portrait: PortraitPreview, event: Event];
  'jump-segment': [index: number];
  previous: [];
  next: [];
  reverse: [];
  'toggle-view-mode': [];
  'resume-battle': [];
  'quick-duel': [contact: RelationshipContact, note?: string];
}>();

const mode = ref<CameraMode | null>(null);
const lab = inject('gal_camera_lab', false);
const directed = ref(true);
const transport = ref<InstanceType<typeof DirectorTransport>>();
const ticket = ref<InstanceType<typeof PassageTicketView>>();
const clean = ref(false);
const reviewing = ref(false);
function ticketVisibility(shown: boolean) {
  reviewing.value = shown;
  if (shown) transport.value?.pause();
}
function toggleDisplay() {
  if (!story.value || !transport.value || props.suspended || props.backgroundInert) return false;
  ticket.value?.dismiss();
  transport.value.toggleWater();
  return true;
}
const shortcut = shallowRef<MouseEvent>();
watch(() => [props.currentSegment?.id, props.narrativeViewMode, props.isNarrativeMinimized, props.suspended, props.backgroundInert],
  () => { shortcut.value = undefined; });
function contextDisplay(event: MouseEvent) {
  const target = event.target as Element;
  if (event.shiftKey || props.suspended || props.backgroundInert || props.isNarrativeMinimized ||
      target.closest('input, textarea, .ticket-reel') || target.ownerDocument.getSelection()?.toString()) return;
  event.preventDefault();
  ticket.value?.dismiss();
  transport.value?.pause();
  shortcut.value = event;
}
function advanceBlank(event: MouseEvent) {
  if (!story.value || props.backgroundInert || props.suspended || props.isAtEnd || event.defaultPrevented || event.button !== 0) return;
  // 按钮更新图标时，原点击节点可能在冒泡到舞台前已被替换。
  if (event.composedPath().some(node => (node as Element).matches?.('button, [role="button"], .tide-dialogue'))) return;
  if ((event.currentTarget as HTMLElement).ownerDocument.getSelection()?.toString()) return;
  emit('next');
}
function readDetail(event: Event) {
  const image = event.target as HTMLImageElement;
  if (image.tagName === 'IMG') image.dataset.detail = image.naturalHeight >= 1800 ? 'high' : 'regular';
}
function reveal() {
  if (reviewing.value) {
    ticket.value?.dismiss();
    return true;
  }
  return transport.value?.reveal() ?? false;
}
function revealFirst(event: MouseEvent) {
  const target = event.target as Element;
  if (!story.value || target.closest('.director-transport, .passage-ticket, .ticket-reel')) return;
  if (!reviewing.value && tide.value !== 'ebb') return;
  if (reveal()) {
    event.preventDefault();
    event.stopPropagation();
  }
}
defineExpose({ reveal, toggleDisplay });
const tide = ref<Tide>('flood');
const theatre = computed(() => !lab && !workspace?.isCompactLandscape);
const cameraEnabled = computed(() => (!lab || !!mode.value) && props.narrativeViewMode === 'gal' &&
  !workspace?.isCompactLandscape && !props.isStreaming && props.currentSegment?.presentation !== 'cameo');
const storyPlan = computed(() => cameraEnabled.value && !lab
  ? stageStory(props.previewSegments, props.userPortrait, props.resolveCameraActor)
  : []);
const story = computed(() => storyPlan.value[props.currentIndex]);
const plan = computed(() => cameraEnabled.value && labDirector.value
  ? labDirector.value(props.previewSegments, props.userPortrait, props.resolveCameraActor)
  : []);
const beat = computed(() => plan.value[props.currentIndex]);
const shot = computed(() => story.value ?? (mode.value ? beat.value?.shots[mode.value] : undefined));
const storyFocus = computed(() => {
  const s = story.value;
  if (!s) return undefined;
  if (s.target === 'user') return props.userPortrait.label;
  if (s.target === 'npc') return s.npc?.label;
  if (s.target === 'guest') return s.guest?.label;
  return s.frame === 'establish' ? '场景' : '同框';
});
const onStageNpc = computed(() => shot.value ? shot.value.npc : props.npcPortrait);
const { layers: userLayers, visible: visibleUser, unavailable: userUnavailable } = createPortraitSwitch(
  () => (props.narrativeViewMode === 'gal' ? props.userPortrait : null),
  () => null,
);
const {
  layers: npcLayers,
  visible: visibleNpc,
  unavailable: npcUnavailable,
} = createPortraitSwitch(
  () => (props.narrativeViewMode === 'gal' ? onStageNpc.value : null),
  () => (props.narrativeViewMode === 'gal' ? (story.value ? storyPlan.value[props.currentIndex + 1]?.npc ?? null : props.nextNpcPortrait) : null),
);
const { layers: guestLayers, visible: visibleGuest, unavailable: guestUnavailable } = createPortraitSwitch(
  () => story.value?.guest ?? null,
  () => storyPlan.value[props.currentIndex + 1]?.guest ?? null,
);
const cameoLayer = computed(() => npcLayers.value.find(layer => layer.cameo));
const npcSubjectLayers = computed(() => npcLayers.value.filter(layer => !layer.cameo));
const cameoOnStage = computed(() => visibleNpc.value?.cameo || (props.npcPortrait?.cameo && npcUnavailable.value));
const missingCast = computed(() => !!shot.value &&
  (userUnavailable.value || (!!onStageNpc.value && npcUnavailable.value) || (!!story.value?.guest && guestUnavailable.value)));
const waitingForCast = computed(() => !!shot.value && !missingCast.value && (
  visibleUser.value?.src !== props.userPortrait.src ||
  (!!onStageNpc.value && visibleNpc.value?.src !== onStageNpc.value.src) ||
  (!!story.value?.guest && visibleGuest.value?.src !== story.value.guest.src)
));
const liveShot = computed(() => story.value ?? (missingCast.value || waitingForCast.value ? undefined : shot.value));
const displayFrame = computed(() => {
  if (!story.value || (directed.value && (!clean.value || story.value.frame === 'establish'))) return liveShot.value?.frame;
  return story.value.guest ? 'three' : story.value.npc ? 'two' : 'single';
});
const waterPath = computed(() => story.value && tide.value !== 'dark' ? waterProfile(displayFrame.value ?? 'scene') : undefined);
const actorFocus = computed(() => {
  const s = story.value;
  if (!s) return mode.value === 'D' ? undefined : liveShot.value?.target;
  if (s.target !== 'scene') return s.target;
  if (props.isCurrentUserSpeaking) return 'user';
  if (s.speaker && s.guest?.label === s.speaker.label) return 'guest';
  return props.isCurrentNpcSpeaking ? 'npc' : 'scene';
});
const voiceInCloseup = computed(() => displayFrame.value === 'close' &&
  !!story.value?.speaker && storyFocus.value === story.value.speaker.label);
const closeup = computed(() => {
  if (props.isCurrentUserSpeaking) return visibleUser.value;
  if (story.value?.speaker && story.value.speaker.label === visibleGuest.value?.label) return visibleGuest.value;
  // A third party may own the reaction shot. Their portrait must never replace the speaker's badge.
  const voice = story.value?.speaker ?? beat.value?.speaker;
  if (props.isCurrentNpcSpeaking && voice?.src && voice.src !== onStageNpc.value?.src) {
    return { ...voice, url: voice.src };
  }
  const npc = visibleNpc.value;
  return props.isCurrentNpcSpeaking && npc && !npc.cameo && npc.label === props.activeSpeakerName && npc.src === onStageNpc.value?.src ? npc : null;
});
const portraitSlots = computed(() => [
  {
    side: 'user',
    visible: visibleUser.value,
    label: props.userPortrait.label,
    layers: userLayers.value,
    target: props.userPortrait.src,
  },
  {
    side: 'npc',
    visible: visibleNpc.value,
    label: onStageNpc.value?.label ?? '角色',
    layers: npcSubjectLayers.value,
    target: onStageNpc.value?.src,
  },
  ...(guestLayers.value.length ? [{
    side: 'guest', visible: visibleGuest.value, label: story.value?.guest?.label ?? '角色',
    layers: guestLayers.value, target: story.value?.guest?.src,
  }] : []),
].map(slot => {
  const focus = actorFocus.value ?? (props.isCurrentUserSpeaking ? 'user' : props.isCurrentNpcSpeaking ? 'npc' : 'scene');
  const active = focus === slot.side;
  const muted = !active && focus !== 'scene';
  const hidden = displayFrame.value === 'establish' || (muted && (displayFrame.value === 'close' || (!!story.value && displayFrame.value === 'over')));
  return { ...slot, active, muted, interactive: !!slot.visible && !hidden };
}));

const visiblePreviewSegments = computed(() => {
  const all = props.previewSegments;
  const start = workspace?.isCompactLandscape ? Math.max(0, Math.min(props.currentIndex - 2, all.length - 5)) : 0;
  const list = workspace?.isCompactLandscape ? all.slice(start, start + 5) : all;
  return list.map((segment, i) => ({ label: props.segmentSpeakerLabel(segment), index: start + i }));
});
function markSceneReady(event: Event) {
  (event.target as HTMLImageElement).classList.add('is-ready');
}

function preview(portrait: { url: string; label: string } | null, event: Event) {
  if (portrait) emit('preview-portrait', {
    src: portrait.url, label: portrait.label,
    line: portrait.label === props.activeSpeakerName ? props.currentSegment : null,
  }, event);
}
</script>
