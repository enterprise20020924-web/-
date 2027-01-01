<template>
  <div
    v-if="props.fullscreen"
    :class="['ContentChatRenderer', 'bp-vector-ui', 'bp-fs-workspace', {
      'is-midnight-ui': isMidnightMode, 'is-compact-landscape': Boolean(workspace?.isCompactLandscape),
      'has-compact-overlay': workspace?.isCompactLandscape && isAnyStageOverlayActive,
      'is-virtual-kb': Boolean(workspace?.isKeyboardOpen), 'is-virtual-landscape': workspace?.orientationMode.startsWith('virtual-'),
    }]"
    :style="desktopAssetCssVariables"
  >
    <div class="bp-fs-left-column" :inert="isMobileOverviewOpen || workspace?.isPhoneOverlayOpen">
      <div class="bp-fs-stage-slot">
        <article
          :class="[
            'ContentChatRenderer',
            'bp-vector-ui',
            'is-fullscreen-stage',
            {
              'is-midnight-ui': isMidnightMode,
              'is-chat-mode': narrativeViewMode === 'chat',
            },
          ]"
          :style="desktopAssetCssVariables"
        >
          <section
            id="bp-narrative-panel"
            ref="mapFrameElement"
            :data-stage-palette="workspace?.isCompactLandscape ? undefined : stagePalette"
            :class="[
              'bp-panel',
              'bp-narrative-panel',
              'amami-stage',
              {
                'is-talent-open': isTalentOpen,
                'is-map-open': isCampusMapOpen,
                'is-shittim-open': isFunctionPageOpen,
                'is-facility-open': isBankOpen || isShopOpen,
                'is-battle-open': inlineCombat?.visible,
              },
            ]"
            :aria-labelledby="
              isTalentOpen || isCampusMapOpen || isFunctionPageOpen || isBankOpen || isShopOpen
                ? undefined
                : 'bp-narrative-title'
            "
            :aria-label="
              isTalentOpen
                ? '天赋星盘'
                : isCampusMapOpen
                  ? '校园地图'
                  : isFunctionPageOpen
                    ? '什亭之匣'
                    : isBankOpen
                      ? '如月银行'
                      : isShopOpen
                        ? '辣妹24'
                        : undefined
            "
          >
            <h2 id="bp-narrative-title" class="bp-visually-hidden">剧情舞台</h2>

            <DesktopNarrativeStage
              ref="stagePlayer"
              :fullscreen="true"
              :suspended="isMobileOverviewOpen || workspace?.isPhoneOverlayOpen || readingSource"
              :turn-update-count="turnUpdateCount"
              :background-inert="
                isBackgroundInert || isTalentOpen || isBankOpen || isShopOpen || inlineCombat?.visible === true
              "
              :has-battle="inlineCombat !== undefined"
              :is-narrative-minimized="false"
              :stage-location-label="stageLocationLabel"
              :active-speaker-name="activeSpeakerName"
              :speaker-avatars="speakerAvatars"
              :has-thinking-content="hasThinkingContent"
              :stage-time-label="stageTimeLabel"
              :stage-scene-background-url="stageSceneBackgroundUrl"
              :user-portrait="userPortrait"
              :is-current-user-speaking="isCurrentUserSpeaking"
              :npc-portrait="npcPortrait"
              :next-npc-portrait="nextNpcPortrait"
              :is-current-npc-speaking="isCurrentNpcSpeaking"
              :current-segment="currentSegment"
              :active-speaker-affiliation="activeSpeakerAffiliation"
              :preview-segments="segments"
              :current-index="currentIndex"
              :is-at-end="isAtEnd"
              :segment-count="segments.length"
              :segment-speaker-label="segmentSpeakerLabel"
              :resolve-camera-actor="resolveCameraActor"
              :ticket-avatar="ticketAvatar"
              :narrative-view-mode="narrativeViewMode"
              :transcript="transcript"
              :is-streaming="isStreaming"
              @open-overview="openMobileOverview"
              @open-phone="openMobilePhone"
              @restore="restoreNarrative"
              @minimize="handleExitFullscreen"
              @exit-fullscreen="handleExitFullscreen"
              @open-manual-battle="openManualBattlePage"
              @quick-duel="(contact, note) => startRelationshipSexBattle(note, contact)"
              @open-function="openFunctionPage"
              @open-thinking="openThinkingPage"
              @open-map="openCampusMap"
              @open-talent="openTalentStar"
              @scene-error="handleSceneBackgroundError"
              @preview-portrait="openPortraitPreview"
              @jump-segment="currentIndex = $event"
              @previous="retreatNarrative"
              @next="advanceNarrative"
              @reverse="reverseNarrative"
              @toggle-view-mode="toggleNarrativeViewMode"
              @resume-battle="resumeBattle"
            />
            <div class="bp-desktop-overlay-host">
              <DesktopOverlays
                :is-function-page-open="isFunctionPageOpen"
                :is-thinking-page-open="isThinkingPageOpen"
                :thinking-content="thinkingContent"
                :present-relationship-contacts="presentRelationshipContacts"
                :contact-factions="contactFactions"
                :selected-relationship-contact="selectedRelationshipContact"
                :is-starting-battle="isStartingBattle"
                :portrait-preview="portraitPreview"
                @close-function="closeFunctionPage"
                @close-thinking="closeThinkingPage"
                @open-contact="openRelationshipContactPage"
                @close-contact="closeRelationshipContactPage"
                @start-sex-battle="startRelationshipSexBattle"
                @close-portrait="closePortraitPreview"
              />
            </div>
            <div v-if="isBankOpen" class="bp-fs-facility-overlay">
              <KisaragiBankPage @back="isBankOpen = false" />
            </div>
            <div v-if="isShopOpen" class="bp-fs-facility-overlay">
              <Gyaru24Page @back="isShopOpen = false" />
            </div>
            <InlineBattleView
              v-if="inlineCombat?.opened"
              :key="inlineCombat.id"
              :session="inlineCombat"
              :from-dock="fromDock"
              :fullscreen="true"
              :stage-location-label="stageLocationLabel"
              :stage-time-label="stageTimeLabel"
              :midnight-mode="isMidnightMode"
            />
          </section>
        </article>
        <CampusMapDialog
          v-if="isCampusMapOpen"
          :frame-element="mapFrameElement"
          :location-label="stageLocationLabel"
          :time-label="stageTimeLabel"
          :launch-origin="campusMapOrigin"
          @close="closeCampusMap"
          @battle="resumeBattle"
        />
        <TalentStarView v-if="isTalentOpen" :frame-element="mapFrameElement" @close="closeTalentStar" />
      </div>

      <FullscreenReplyDeck
        :choice-options="choiceOptions"
        :sex-battle-choice-entry="sexBattleChoiceEntry"
        :launching-sex-battle="isLaunchingChoiceBattle"
        :selected-choice-option-key="selectedChoiceOptionKey"
        :choice-analysis="context.choice_analysis"
        :is-at-end="isAtEnd"
        :stage-overlay-active="isAnyStageOverlayActive || (Boolean(workspace?.isCompactLandscape) && portraitPreview !== null)"
        @reading-source="readingSource = $event"
        @select-choice="handleChoiceOptionClick"
        @select-sex-battle="handleSexBattleChoiceClick"
        @exit-fullscreen="handleExitFullscreen"
      />
    </div>

    <FullscreenRightSidebar v-if="!workspace?.isCompactLandscape" :stage-overlay-active="isAnyStageOverlayActive" v-bind="overviewProps" v-on="overviewEvents" />
    <template v-else>
      <FieldOverview
        v-if="isMobileOverviewOpen || mobileReturn === 'overview' || mobileOrigin === 'overview'" v-show="isMobileOverviewOpen"
        landscape v-bind="overviewProps" v-on="overviewEvents"
        @open-phone="switchMobileSurface('phone')" @close="backFromSurface" />
      <MobilePhoneOverlay
        v-if="hasOpenedMobilePhone" v-show="Boolean(workspace.isPhoneOverlayOpen)"
        v-bind="overviewProps" :active="Boolean(workspace.isPhoneOverlayOpen)" v-on="overviewEvents"
        @open-overview="switchMobileSurface('overview')" @close="backFromSurface" @return-to-story="leaveSurfaces" />
    </template>
  </div>

  <div v-else class="bp-desktop-scale-shell">
    <div class="bp-desktop-scale-surface">
      <article
        :class="[
          'ContentChatRenderer',
          'bp-vector-ui',
          {
            'is-narrative-minimized': isNarrativeMinimized,
            'is-midnight-ui': isMidnightMode,
            'is-chat-mode': narrativeViewMode === 'chat',
          },
        ]"
        :style="desktopAssetCssVariables"
      >
        <section
          id="bp-narrative-panel"
          ref="mapFrameElement"
          :data-stage-palette="stagePalette"
          :class="[
            'bp-panel',
            'bp-narrative-panel',
            'amami-stage',
            {
              'is-minimized': isNarrativeMinimized,
              'is-talent-open': isTalentOpen,
              'is-map-open': isCampusMapOpen,
              'is-shittim-open': isFunctionPageOpen,
              'is-battle-open': inlineCombat?.visible,
            },
          ]"
          :aria-labelledby="isTalentOpen || isCampusMapOpen || isFunctionPageOpen ? undefined : 'bp-narrative-title'"
          :aria-label="
            isTalentOpen ? '天赋星盘' : isCampusMapOpen ? '校园地图' : isFunctionPageOpen ? '什亭之匣' : undefined
          "
        >
          <h2 id="bp-narrative-title" class="bp-visually-hidden">剧情舞台</h2>

          <DesktopNarrativeStage
            ref="stagePlayer"
            :background-inert="isBackgroundInert || isTalentOpen || inlineCombat?.visible === true"
            :has-battle="inlineCombat !== undefined"
            :is-narrative-minimized="isNarrativeMinimized"
            :suspended="isFullscreenMode"
            :stage-location-label="stageLocationLabel"
            :active-speaker-name="activeSpeakerName"
            :speaker-avatars="speakerAvatars"
            :has-thinking-content="hasThinkingContent"
            :stage-time-label="stageTimeLabel"
            :stage-scene-background-url="stageSceneBackgroundUrl"
            :user-portrait="userPortrait"
            :is-current-user-speaking="isCurrentUserSpeaking"
            :npc-portrait="npcPortrait"
            :next-npc-portrait="nextNpcPortrait"
            :is-current-npc-speaking="isCurrentNpcSpeaking"
            :current-segment="currentSegment"
            :active-speaker-affiliation="activeSpeakerAffiliation"
            :preview-segments="segments"
            :current-index="currentIndex"
            :is-at-end="isAtEnd"
            :segment-count="segments.length"
            :segment-speaker-label="segmentSpeakerLabel"
            :resolve-camera-actor="resolveCameraActor"
            :ticket-avatar="ticketAvatar"
            :narrative-view-mode="narrativeViewMode"
            :transcript="transcript"
            :is-streaming="isStreaming"
            @restore="restoreNarrative"
            @minimize="minimizeNarrative"
            @enter-fullscreen="enterFullscreen"
            @open-manual-battle="openManualBattlePage"
            @quick-duel="(contact, note) => startRelationshipSexBattle(note, contact)"
            @open-function="openFunctionPage"
            @open-thinking="openThinkingPage"
            @open-map="openCampusMap"
            @open-talent="openTalentStar"
            @scene-error="handleSceneBackgroundError"
            @preview-portrait="openPortraitPreview"
            @jump-segment="currentIndex = $event"
            @previous="retreatNarrative"
            @next="advanceNarrative"
            @reverse="reverseNarrative"
            @toggle-view-mode="toggleNarrativeViewMode"
            @resume-battle="resumeBattle"
          />
          <div class="bp-desktop-overlay-host">
            <DesktopOverlays
              :is-function-page-open="isFunctionPageOpen"
              :is-thinking-page-open="isThinkingPageOpen"
              :thinking-content="thinkingContent"
              :present-relationship-contacts="presentRelationshipContacts"
              :contact-factions="contactFactions"
              :selected-relationship-contact="selectedRelationshipContact"
              :is-starting-battle="isStartingBattle"
              :portrait-preview="portraitPreview"
              @close-function="closeFunctionPage"
              @close-thinking="closeThinkingPage"
              @open-contact="openRelationshipContactPage"
              @close-contact="closeRelationshipContactPage"
              @start-sex-battle="startRelationshipSexBattle"
              @close-portrait="closePortraitPreview"
            />
          </div>
          <InlineBattleView
            v-if="inlineCombat?.opened && !isFullscreenMode"
            :key="inlineCombat.id"
            :session="inlineCombat"
            :from-dock="fromDock"
            :fullscreen="false"
            :stage-location-label="stageLocationLabel"
            :stage-time-label="stageTimeLabel"
            :midnight-mode="isMidnightMode"
          />
        </section>
        <DesktopSupportPanels
          :background-inert="isThinkingPageOpen || portraitPreview !== null"
          :parallel-events="isNarrativeMinimized ? [] : parallelEvents"
          :is-parallel-events-collapsed="isParallelEventsCollapsed"
          :choice-options="choiceOptions"
          :sex-battle-choice-entry="sexBattleChoiceEntry"
          :launching-sex-battle="isLaunchingChoiceBattle"
          :selected-choice-option-key="selectedChoiceOptionKey"
          :json-patch-panel="jsonPatchPanel"
          :json-patch-audit="jsonPatchAudit"
          :is-json-patch-panel-collapsed="isJsonPatchPanelCollapsed"
          :resolve-parallel-event-avatar-url="resolveParallelEventAvatarUrl"
          :resolve-parallel-event-affiliation="resolveParallelEventAffiliation"
          @toggle-parallel="toggleParallelEvents"
          @select-choice="handleChoiceOptionClick"
          @select-sex-battle="handleSexBattleChoiceClick"
          @toggle-jsonpatch="isJsonPatchPanelCollapsed = !isJsonPatchPanelCollapsed"
          @audit-jsonpatch="handleJsonPatchAuditClick"
        />
      </article>
      <CampusMapDialog
        v-if="isCampusMapOpen"
        :frame-element="mapFrameElement"
        :location-label="stageLocationLabel"
        :time-label="stageTimeLabel"
        :launch-origin="campusMapOrigin"
        @close="closeCampusMap"
        @battle="resumeBattle"
      />
      <TalentStarView v-if="isTalentOpen" :frame-element="mapFrameElement" @close="closeTalentStar" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import './styles/desktop-embed.css';
import './fullscreen/fullscreen-workspace.css';
import DesktopSupportPanels from './desktop/components/DesktopSupportPanels.vue';
import DesktopNarrativeStage from './desktop/components/DesktopNarrativeStage.vue';
import DesktopOverlays from './desktop/components/DesktopOverlays.vue';
import FullscreenReplyDeck from './fullscreen/FullscreenReplyDeck.vue';
import FullscreenRightSidebar from './fullscreen/FullscreenRightSidebar.vue';
import { FULLSCREEN_WORKSPACE_KEY } from './fullscreen/fullscreen-controller';
import { useNarrativeFullscreenMode } from './fullscreen/fullscreen-mode';
import { useNarrativeChatTheme } from './modules/narrative-chat-theme';
import { provideStagePalette } from './modules/narrative-palette';
import './styles/desktop/stage-palettes.css';
import { setFloatingPhoneSuppressed } from './phone/runtime';
import { defineSyncedAsyncComponent } from './engine/style-sync';
import { scheduleIdleCompactDataPrewarm } from './engine/prewarm';
import { hideInlineCombat, showInlineCombat, useInlineCombat } from './battle/inline-session';
import { desktopAssetCssVariables } from './desktop/asset-metadata';

import { parseJsonPatchPanel, partitionChoiceOptions, partitionRelationshipContacts } from './desktop/panel-runtime';
import type { ChoiceOptionEntry } from './desktop/panel-runtime';
import { captureFocusedElement, restoreFocus } from './desktop/overlay-focus';
import { useJsonPatchAudit } from './desktop/use-jsonpatch-audit';
import type { PortraitPreview } from './desktop/types';
import {
  formatVisibleAffiliation,
  safeSubstituteMacros,
  stripHiddenBlocks,
  uniqueNonEmpty,
} from './desktop/text-runtime';
import { cleanTextKeepingTucao } from './engine/tucao-cameo';
import { konataCameo, resolveCameoAvatarCandidates } from './modules/cameo-profile';
import type { NarrativeChatAvatarCandidate, NarrativeTranscript } from './engine/narrative-chat';
import { readDisplayDialogue } from './engine/display-dialogue';
import { matchesUserIdentityName } from './engine/user-identity';
import { getRelationshipAvatarUrl, getRelationshipAvatarUrls, resolveRelationshipAvatarUrls } from './assets/relationship-avatar';
import { readPlayerIdentityId } from './identity/selection';
import { resolveIdentityPortraitProfile } from './identity/presentation';
import { readUserPortraitGender, readUserRoleName } from './engine/tavern-variable-runtime';
import { startConfiguredSexBattle, startManualSexBattle } from './engine/sex-battle-runtime';
import { useNarrativeViewMode } from './modules/narrative-view-mode';
import { cameoPortrait, updatePortraitOwners, type StagePortrait } from './engine/portrait-switch';
import { dialoguePortraitUrl } from './stage/DialoguePortrait';
import {
  getFullbodyPortraitUrl,
  resolveFullbodyPortraitDisplayName,
  resolveFullbodyPortraitProfile,
  resolveUserPortraitProfile,
} from './portrait-registry';
import {
  createRelationshipContact,
  readPresentRelationshipContacts,
  groupContactsByFaction,
  readRelationshipSystemView,
  resolveRelationshipBattleStats,
  resolveRelationshipAvatarUrl,
  resolveRelationshipProfile,
  showTavernNotice,
  writeTextToTavernInput,
  focusTavernInput,
} from './mobile/relationship-runtime';
import type { RelationshipContact } from './mobile/relationship-runtime';
import { readMobileStageSceneView } from './mobile/scene-runtime';
import { useStageBackground } from './modules/use-stage-background';
import type { ContentRendererContext } from './types/content-renderer';
import type { DialogueSegment } from './types/narrative';
import type { UserPortraitGender } from './engine/tavern-variable-runtime';

function notifyAsyncModuleLoadFailed(label: string) {
  showTavernNotice(`${label}暂时无法打开，如果刚刚更新过界面，请刷新酒馆页面后再试。`, `${label}加载失败`, 'error');
}

const FieldOverview = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "mobile-field-overview" */ './mobile/FieldOverview.vue'),
  {
    label: '随身速览',
    onError: () => {
      backFromSurface();
      notifyAsyncModuleLoadFailed('随身速览');
    },
  },
);
const MobilePhoneOverlay = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "mobile-communicator" */ './fullscreen/MobilePhoneOverlay.vue'),
  { label: '学园手机', onError: () => {
    backFromSurface();
    hasOpenedMobilePhone.value = false;
    notifyAsyncModuleLoadFailed('学园手机');
  } },
);
const CampusMapDialog = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "campus-map" */ './map/CampusMapDialog.vue'),
  {
    label: '校园地图',
    onError: () => {
      isCampusMapOpen.value = false;
      notifyAsyncModuleLoadFailed('校园地图');
    },
  },
);
const TalentStarView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "talent-star" */ './talent/TalentStarView.vue'),
  {
    label: '天赋星盘',
    onError: () => {
      isTalentOpen.value = false;
      notifyAsyncModuleLoadFailed('天赋星盘');
    },
  },
);
const InlineBattleView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "inline-battle" */ './battle/InlineBattleView.vue'),
  {
    label: '性斗界面',
    fallbackClass: 'bp-inline-battle',
    onError: () => {
      hideInlineCombat(context.message_id);
      if (inlineCombat.value) inlineCombat.value.opened = false;
      notifyAsyncModuleLoadFailed('性斗界面');
    },
  },
);
const KisaragiBankPage = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "kisaragi-bank" */ './bank/KisaragiBankPage.vue'),
  {
    label: '如月银行',
    onError: () => {
      isBankOpen.value = false;
      notifyAsyncModuleLoadFailed('如月银行');
    },
  },
);
const Gyaru24Page = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gyaru24-shop" */ './shop/Gyaru24Page.vue'),
  {
    label: '辣妹24',
    onError: () => {
      isShopOpen.value = false;
      notifyAsyncModuleLoadFailed('辣妹24');
    },
  },
);

const props = defineProps<{
  fullscreen?: boolean;
}>();

const injectedContext = inject<ContentRendererContext>('content_renderer_context');
if (injectedContext === undefined) {
  throw Error('[content-chat-renderer] missing content renderer context');
}
const context: ContentRendererContext = injectedContext;

const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);
const isMobileOverviewOpen = ref(false);
type MobileSurface = 'overview' | 'phone';
const mobileReturn = ref<MobileSurface | null>(null);
const mobileOrigin = ref<MobileSurface | null>(null);
const readingSource = ref(false);
const hasOpenedMobilePhone = ref(false);
const { enterFullscreen, exitFullscreen, isFullscreenMode } = useNarrativeFullscreenMode();
const { isMidnightMode } = useNarrativeChatTheme();
const stagePalette = provideStagePalette();

const currentIndex = ref(0);
const stagePlayer = ref<InstanceType<typeof DesktopNarrativeStage>>();
const activeMessageIdRef = computed(() => context.message_id);
const inlineCombat = useInlineCombat(activeMessageIdRef);
const { narrativeViewMode, toggleNarrativeViewMode } = useNarrativeViewMode();
const portraitPreview = ref<PortraitPreview | null>(null);
const portraitPreviewReturnFocus = ref<HTMLElement | null>(null);
const functionPageReturnFocus = ref<HTMLElement | null>(null);
const functionPageOpenedFromMinimized = ref(false);
const fromDock=ref(false);
const thinkingPageReturnFocus = ref<HTMLElement | null>(null);
const isFunctionPageOpen = ref(false);
const isThinkingPageOpen = ref(false);
const isCampusMapOpen = ref(false);
const isTalentOpen = ref(false);
const isBankOpen = ref(false);
const isShopOpen = ref(false);
const mapFrameElement = ref<HTMLElement | null>(null);
const campusMapOrigin = ref<[number, number] | null>(null);
const campusMapReturnFocus = ref<HTMLElement | null>(null);
const talentReturnFocus = ref<HTMLElement | null>(null);
const isParallelEventsCollapsed = ref(true);
const isNarrativeMinimized = ref(false);
const selectedRelationshipContact = shallowRef<RelationshipContact | null>(null);
const isStartingBattle = ref(false);
const isBackgroundInert = computed(
  () =>
    isFunctionPageOpen.value ||
    isThinkingPageOpen.value ||
    isCampusMapOpen.value ||
    selectedRelationshipContact.value !== null ||
    portraitPreview.value !== null,
);
const selectedChoiceOptionKey = ref<string | null>(null);
const thinkingContent = computed(() => (context.thinking_content ?? '').trim());
const hasThinkingContent = computed(() => thinkingContent.value.length > 0);
const parallelEvents = computed(() => context.parallel_events ?? []);
const allChoiceOptions = computed(() => context.choice_options ?? []);
const choiceOptionPartition = computed(() => partitionChoiceOptions(allChoiceOptions.value, context));
const choiceOptions = computed(() => choiceOptionPartition.value.regular);
const sexBattleChoiceEntry = computed(() => choiceOptionPartition.value.sexBattle);
const jsonPatchPanel = computed(() => parseJsonPatchPanel(context.json_patch_blocks.at(-1) ?? null));
const turnUpdateCount = computed(() =>
  parallelEvents.value.length + (jsonPatchPanel.value?.operations.length ?? (jsonPatchPanel.value ? 1 : 0)),
);
const { jsonPatchAudit, isJsonPatchPanelCollapsed, handleJsonPatchAuditClick } = useJsonPatchAudit(
  context,
  jsonPatchPanel,
);

const USER_FULLBODY_PORTRAITS: Record<UserPortraitGender, string> = {
  male: getFullbodyPortraitUrl('男主_黑西装校服_普通学生.png') ?? '',
  female: getFullbodyPortraitUrl('女主.png') ?? '',
};

const contentText = computed(() => cleanTextKeepingTucao(safeSubstituteMacros(context.content), stripHiddenBlocks));
const variableRevision = computed(() => context.variable_revision);
const userAlias = computed(
  () => uniqueNonEmpty([safeSubstituteMacros('{{user}}'), SillyTavern.name1, '你'])[0] ?? '你',
);
const userRoleName = computed(() => readUserRoleName(context.message_id, variableRevision.value));
const userStatus = computed(() => ({ alias: userRoleName.value ?? userAlias.value }));
const userPortraitGender = computed(() => readUserPortraitGender(context.message_id, variableRevision.value));
const userCharacterProfile = computed(() => {
  const identity = readPlayerIdentityId(context.message_id, variableRevision.value);
  return identity === null ? resolveUserPortraitProfile(userStatus.value.alias) : resolveIdentityPortraitProfile(identity);
});
const stageSceneView = computed(() => readMobileStageSceneView(context.message_id, variableRevision.value));
const stageTimeLabel = computed(() => stageSceneView.value.timeLabel);
const stageLocationLabel = computed(() => stageSceneView.value.locationLabel);
const { stageSceneBackgroundUrl, handleSceneBackgroundError } = useStageBackground(stageSceneView);
const isStreaming = computed(() => context.during_streaming);

const fallbackNpcLabel = computed(() => {
  const message = SillyTavern.chat?.[context.message_id] ?? getChatMessages(context.message_id)[0];
  return uniqueNonEmpty([message?.name ?? '', safeSubstituteMacros('{{char}}'), SillyTavern.name2])[0] ?? '未识别';
});

const splitResult = computed(() => readDisplayDialogue(context, {
  content: contentText.value,
  fallbackNpc: fallbackNpcLabel.value,
  role: userRoleName.value,
  alias: userAlias.value,
  systemName: SillyTavern.name1,
}));
const segments = computed(() => splitResult.value.segments);
const relationshipContacts = computed(() => partitionRelationshipContacts(
  readRelationshipSystemView(context.message_id, variableRevision.value), createRelationshipContact,
));
const presentRelationshipContacts = computed(() => isFunctionPageOpen.value ? relationshipContacts.value.present : []);
const contactFactions = computed(() => isFunctionPageOpen.value ? groupContactsByFaction(relationshipContacts.value.known) : []);
const currentSegment = computed(() => segments.value[currentIndex.value] ?? null);
const isAtEnd = computed(() => segments.value.length > 0 && currentIndex.value >= segments.value.length - 1);
const transcript = computed<NarrativeTranscript>(() => ({
  paragraphs: splitResult.value.chatParagraphs,
  resolveSpeakerName: resolveChatSpeakerName,
  resolveAffiliation: () => null,
  resolveAvatarCandidates: resolveChatAvatarCandidates,
}));

const activeNpcLabel = computed(() => {
  if (currentSegment.value?.presentation === 'cameo') return null;
  if (
    currentSegment.value?.kind === 'npc' &&
    currentSegment.value.speaker !== null &&
    !isUserRoleSpeakerName(currentSegment.value.speaker)
  ) {
    return resolveFullbodyPortraitDisplayName(currentSegment.value.speaker);
  }

  return null;
});

const npcStage = computed(() => {
  const candidates = new Map<string, StagePortrait>();
  let firstVisible: StagePortrait | null = null;
  const owners = updatePortraitOwners(segments.value, segment => {
    const name = getNpcPortraitSpeakerFromSegment(segment);
    if (name === null) return null;
    let portrait = candidates.get(name);
    if (!portrait) {
      portrait = npcStagePortrait(name);
      candidates.set(name, portrait);
      if (portrait.src) firstVisible ??= portrait;
    }
    return portrait;
  });
  // 只有首位人物出场前的旁白没有继承立绘，这几段共用同一张前瞻图。
  return { owners, firstVisible, candidates };
});

function resolveCameraActor(name: string) {
  if (isUserRoleSpeakerName(name)) return userPortrait.value;
  return npcStage.value.candidates.get(name) ?? npcStagePortrait(name);
}

const presentNpcPortrait = computed(() => {
  for (const contact of readPresentRelationshipContacts(context.message_id, variableRevision.value)) {
    const portrait = npcStagePortrait(contact.name);
    if (portrait.src) return portrait;
  }
  return null;
});

function npcPortraitAt(index: number) {
  if (narrativeViewMode.value !== 'gal') return null;
  if (segments.value[index]?.presentation === 'cameo') return cameoPortrait;
  return npcStage.value.owners[index] ??
    (workspace?.isCompactLandscape ? npcStage.value.firstVisible ?? presentNpcPortrait.value : null);
}

const npcPortrait = computed(() => npcPortraitAt(currentIndex.value));
const nextNpcPortrait = computed(() => npcPortraitAt(isAtEnd.value ? 0 : currentIndex.value + 1));

const isCurrentUserSpeaking = computed(
  () =>
    currentSegment.value?.kind === 'user' &&
    currentSegment.value.speaker !== null &&
    isExplicitSpeechSegment(currentSegment.value),
);
const isCurrentNpcSpeaking = computed(() => activeNpcLabel.value !== null);
const speakerAvatars = computed(() => {
  if (isCurrentUserSpeaking.value) return getRelationshipAvatarUrls(userCharacterProfile.value);
  return activeNpcLabel.value ? resolveRelationshipAvatarUrls(activeNpcLabel.value) : [];
});

const activeSpeakerName = computed(() => {
  if (currentSegment.value?.presentation === 'cameo') return konataCameo.name;
  if (currentSegment.value === null) {
    return null;
  }

  if (currentSegment.value?.kind === 'user' && currentSegment.value.speaker !== null) {
    return userStatus.value.alias;
  }

  if (currentSegment.value?.kind === 'npc' && activeNpcLabel.value !== null) {
    return activeNpcLabel.value;
  }

  return '旁白';
});

const fallbackUserPortraitUrl = computed(() => USER_FULLBODY_PORTRAITS[userPortraitGender.value]);
const userPortrait = computed<StagePortrait>(() => ({
  src: userCharacterProfile.value?.portraitUrl ?? fallbackUserPortraitUrl.value,
  label: userStatus.value.alias,
  fallbackUrl: fallbackUserPortraitUrl.value,
}));
const heroAvatarUrl = computed(
  () => getRelationshipAvatarUrl(userCharacterProfile.value) ?? userPortrait.value.src,
);
const overviewProps = computed(() => ({
  messageId: context.message_id,
  variableRevision: variableRevision.value,
  userAlias: userStatus.value.alias,
  heroAvatarUrl: heroAvatarUrl.value,
  stageLocationLabel: stageLocationLabel.value,
  parallelEvents: parallelEvents.value,
  jsonPatchPanel: jsonPatchPanel.value,
  jsonPatchAudit: jsonPatchAudit.value,
  resolveParallelEventAvatarUrl,
  resolveParallelEventAffiliation,
}));
const overviewEvents = {
  'open-map': openCampusMap,
  'open-talent': openTalentStar,
  'open-shittim': openFunctionPage,
  'open-contact-dossier': openContactDossierFromSidebar,
  'open-bank': openBankStage,
  'open-shop': openShopStage,
  'audit-jsonpatch': handleJsonPatchAuditClick,
};
const isAnyStageOverlayActive = computed(
  () =>
    isTalentOpen.value ||
    isCampusMapOpen.value ||
    isFunctionPageOpen.value ||
    isThinkingPageOpen.value ||
    isBankOpen.value ||
    isShopOpen.value ||
    inlineCombat.value?.visible === true,
);
if (!props.fullscreen) {
  const overlayOwner = Symbol('inline-stage');
  watch([isAnyStageOverlayActive, mapFrameElement], ([open, frame], _, onCleanup) => {
    if (!open || !frame) return;
    // 只有当前可见的楼层能收起悬浮入口，翻到其他楼层时仍可使用小手机。
    const observer = new IntersectionObserver(([entry]) => {
      if (entry && entry.target === frame && isAnyStageOverlayActive.value && frame.isConnected) {
        setFloatingPhoneSuppressed(entry.isIntersecting, overlayOwner);
      }
    });
    observer.observe(frame);
    onCleanup(() => {
      observer.disconnect();
      setFloatingPhoneSuppressed(false, overlayOwner);
    });
  });
}
const activeSpeakerAffiliation = computed(() => {
  if (currentSegment.value === null || activeSpeakerName.value === '旁白') {
    return null;
  }

  if (currentSegment.value?.kind === 'user' && currentSegment.value.speaker !== null) {
    return formatVisibleAffiliation(userCharacterProfile.value?.affiliation ?? null);
  }

  if (currentSegment.value?.kind === 'npc' && activeNpcLabel.value !== null) {
    return formatVisibleAffiliation(resolveFullbodyPortraitProfile(activeNpcLabel.value)?.affiliation ?? null);
  }

  return null;
});

watch(
  () => splitResult.value.sourceContentHash,
  () => {
    currentIndex.value = Math.min(currentIndex.value, Math.max(segments.value.length - 1, 0));
  },
);

watch(
  stageLocationLabel,
  locationLabel => {
    context.set_variable_refresh_needed(locationLabel === '地点未同步');
  },
  { immediate: true },
);

watch(portraitPreview, (preview, previous) => {
  if (preview === null && previous !== null) {
    restoreFocus(portraitPreviewReturnFocus.value);
    portraitPreviewReturnFocus.value = null;
  }
});

let stopGalKeyboard: (() => void) | null = null;
let appUnmounted = false;

onMounted(() => {
  scheduleIdleCompactDataPrewarm();
  void import(/* webpackChunkName: "gal-keyboard" */ './desktop/gal-keyboard').then(mod => {
    if (appUnmounted) return;
    stopGalKeyboard = mod.installGalKeyboardNavigation({
      messageId: () => context.message_id,
      fullscreen: () => Boolean(props.fullscreen),
      canHandle: () =>
        narrativeViewMode.value === 'gal' &&
        !isNarrativeMinimized.value &&
        !isBackgroundInert.value &&
        !isTalentOpen.value &&
        !isBankOpen.value &&
        !isShopOpen.value &&
        !isMobileOverviewOpen.value &&
        !workspace?.isPhoneOverlayOpen &&
        inlineCombat.value?.visible !== true &&
        (props.fullscreen ? true : !isFullscreenMode.value) &&
        segments.value.length > 0,
      isAtEnd: () => isAtEnd.value,
      getRootElement: () => mapFrameElement.value,
      advance: advanceNarrative,
      retreat: retreatNarrative,
      toggleDisplay: () => stagePlayer.value?.toggleDisplay() ?? false,
    });
  });
});

onBeforeUnmount(() => {
  appUnmounted = true;
  stopGalKeyboard?.();
  stopGalKeyboard = null;
  context.set_original_content_visible(false);
  context.set_variable_refresh_needed(false);
});

function minimizeNarrative() {
  functionPageOpenedFromMinimized.value = false;
  portraitPreview.value = null;
  isFunctionPageOpen.value = false;
  isThinkingPageOpen.value = false;
  selectedRelationshipContact.value = null;
  isNarrativeMinimized.value = true;
  context.set_original_content_visible(true);
}

function restoreNarrative() {
  functionPageOpenedFromMinimized.value = false;
  isNarrativeMinimized.value = false;
  context.set_original_content_visible(false);
}

watch(
  () => context.message_id,
  () => {
    currentIndex.value = 0;
    selectedChoiceOptionKey.value = null;
    isBankOpen.value = false;
    isShopOpen.value = false;
  },
);

watch(
  () => inlineCombat.value?.visible,
  visible => {
    if (visible) {
      closeOtherStageOverlays('battle');
    }
  },
);

function handleExitFullscreen() {
  if (workspace) workspace.exitFullscreen();
  else exitFullscreen();
}

function openMobileOverview() {
  workspace?.closeMobilePhoneOverlay();
  isMobileOverviewOpen.value = true;
}

function openMobilePhone() {
  workspace?.openMobilePhoneOverlay();
  isMobileOverviewOpen.value = false;
  hasOpenedMobilePhone.value = true;
}

function switchMobileSurface(target: MobileSurface) {
  mobileOrigin.value = mobileOrigin.value === target ? null : target === 'phone' ? 'overview' : 'phone';
  if (target === 'phone') openMobilePhone();
  else openMobileOverview();
}

function leaveSurfaces() {
  mobileOrigin.value = mobileReturn.value = null;
  isMobileOverviewOpen.value = false;
  workspace?.closeMobilePhoneOverlay();
}

function backFromSurface() {
  if (mobileOrigin.value) switchMobileSurface(mobileOrigin.value);
  else leaveSurfaces();
}

watch(() => workspace?.isCompactLandscape, compact => {
  if (!compact) {
    leaveSurfaces();
    hasOpenedMobilePhone.value = false;
  }
});

type StageOverlayTarget = 'function' | 'thinking' | 'map' | 'talent' | 'bank' | 'shop' | 'battle';

let directDossier = false;
watch(isAnyStageOverlayActive, active => {
  if (active || !mobileReturn.value) return;
  if (mobileReturn.value === 'overview') openMobileOverview();
  else openMobilePhone();
  mobileReturn.value = null;
});

function closeOtherStageOverlays(keep?: StageOverlayTarget) {
  directDossier = false;
  if (keep === 'battle' || !workspace?.isCompactLandscape) mobileOrigin.value = mobileReturn.value = null;
  else if (isMobileOverviewOpen.value) mobileReturn.value = 'overview';
  else if (workspace.isPhoneOverlayOpen) mobileReturn.value = 'phone';
  isMobileOverviewOpen.value = false;
  workspace?.closeMobilePhoneOverlay();
  if (keep !== 'bank') isBankOpen.value = false;
  if (keep !== 'shop') isShopOpen.value = false;
  if (keep !== 'map') isCampusMapOpen.value = false;
  if (keep !== 'talent') isTalentOpen.value = false;
  if (keep !== 'function') {
    isFunctionPageOpen.value = false;
    selectedRelationshipContact.value = null;
  }
  if (keep !== 'thinking') isThinkingPageOpen.value = false;
  if (keep !== 'battle') hideInlineCombat(context.message_id);
  portraitPreview.value = null;
}

function openBankStage() {
  closeOtherStageOverlays('bank');
  isBankOpen.value = true;
}

function openShopStage() {
  closeOtherStageOverlays('shop');
  isShopOpen.value = true;
}

function openContactDossierFromSidebar(contact: RelationshipContact, event: MouseEvent) {
  openFunctionPage(event);
  directDossier = Boolean(mobileReturn.value);
  selectedRelationshipContact.value = contact;
}

function resolveOverlayTrigger(event: Event) {
  const target = event.currentTarget as HTMLElement | null;
  return typeof target?.focus === 'function' ? target : captureFocusedElement();
}

function openFunctionPage(event: MouseEvent) {
  closeOtherStageOverlays('function');
  functionPageOpenedFromMinimized.value = false;
  functionPageReturnFocus.value = resolveOverlayTrigger(event);
  isNarrativeMinimized.value = false;
  context.set_original_content_visible(false);
  isFunctionPageOpen.value = true;
}

function resolveMapLaunchOrigin(event: MouseEvent | undefined, frame: HTMLElement | null): [number, number] {
  if (!frame) return [0.5, 0.5];
  const rect = frame.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return [0.5, 0.5];
  let cx = event?.clientX ?? 0;
  let cy = event?.clientY ?? 0;
  if (!event || (cx === 0 && cy === 0)) {
    const target = (event?.currentTarget ?? event?.target) as HTMLElement | null;
    const btnRect = target?.getBoundingClientRect?.();
    if (btnRect && (btnRect.width > 0 || btnRect.height > 0)) {
      cx = btnRect.left + btnRect.width / 2;
      cy = btnRect.top + btnRect.height / 2;
    } else {
      return [0.5, 0.5];
    }
  }
  return [
    Math.min(0.98, Math.max(0.02, (cx - rect.left) / rect.width)),
    Math.min(0.98, Math.max(0.02, (cy - rect.top) / rect.height)),
  ];
}

function openCampusMap(event: MouseEvent) {
  closeOtherStageOverlays('map');
  campusMapReturnFocus.value = resolveOverlayTrigger(event);
  campusMapOrigin.value = resolveMapLaunchOrigin(event, mapFrameElement.value);
  isCampusMapOpen.value = true;
}

function closeCampusMap(focusInput = false) {
  if (focusInput) mobileOrigin.value = mobileReturn.value = null;
  isCampusMapOpen.value = false;
  if (focusInput) nextTick(focusTavernInput);
  else restoreFocus(campusMapReturnFocus.value);
  campusMapReturnFocus.value = null;
}

function openTalentStar(event: MouseEvent) {
  closeOtherStageOverlays('talent');
  talentReturnFocus.value = resolveOverlayTrigger(event);
  isTalentOpen.value = true;
}

function closeTalentStar() {
  isTalentOpen.value = false;
  restoreFocus(talentReturnFocus.value);
  talentReturnFocus.value = null;
}

function openManualBattlePage(event: MouseEvent) {
  const openedFromMinimized = isNarrativeMinimized.value;
  openFunctionPage(event);
  functionPageOpenedFromMinimized.value = openedFromMinimized;
  portraitPreview.value = null;
  isThinkingPageOpen.value = false;
  selectedRelationshipContact.value = null;
  isFunctionPageOpen.value = true;
}

function restoreMinimizedAfterFunctionPage() {
  if (!functionPageOpenedFromMinimized.value) {
    return false;
  }

  const returnFocus = functionPageReturnFocus.value;
  functionPageOpenedFromMinimized.value = false;
  isNarrativeMinimized.value = true;
  context.set_original_content_visible(true);
  void nextTick(() => {
    restoreFocus(returnFocus);
    functionPageReturnFocus.value = null;
  });
  return true;
}

function closeFunctionPage() {
  isFunctionPageOpen.value = false;
  selectedRelationshipContact.value = null;
  if (restoreMinimizedAfterFunctionPage()) {
    return;
  }
  restoreFocus(functionPageReturnFocus.value);
  functionPageReturnFocus.value = null;
}

function openThinkingPage(event: MouseEvent) {
  closeOtherStageOverlays('thinking');
  functionPageOpenedFromMinimized.value = false;
  thinkingPageReturnFocus.value = resolveOverlayTrigger(event);
  isNarrativeMinimized.value = false;
  context.set_original_content_visible(false);
  isThinkingPageOpen.value = true;
}

function closeThinkingPage() {
  isThinkingPageOpen.value = false;
  restoreFocus(thinkingPageReturnFocus.value);
  thinkingPageReturnFocus.value = null;
}

function toggleParallelEvents() {
  isParallelEventsCollapsed.value = !isParallelEventsCollapsed.value;
}

function openRelationshipContactPage(contact: RelationshipContact) {
  selectedRelationshipContact.value = contact;
}

function closeRelationshipContactPage() {
  if (directDossier) return closeFunctionPage();
  selectedRelationshipContact.value = null;
}

async function startRelationshipSexBattle(challengeNote?: string, contact = selectedRelationshipContact.value) {
  if (isStartingBattle.value) return;
  if (contact === null) return;

  isStartingBattle.value = true;
  try {
    fromDock.value=functionPageOpenedFromMinimized.value;
    const enemyName = await startManualSexBattle(context.message_id, contact.name, challengeNote);

    selectedRelationshipContact.value = null;
    isFunctionPageOpen.value = false;
    resumeBattle();
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
  } catch (error) {
    console.error('[正文前端] 发起性斗失败:', error);
    showTavernNotice(error instanceof Error ? error.message : '未能打开战斗页面。', '发起性斗失败', 'error');
  } finally {
    isStartingBattle.value = false;
  }
}

function resumeBattle() {
  closeOtherStageOverlays('battle');
  functionPageOpenedFromMinimized.value = false;
  isNarrativeMinimized.value = false;
  context.set_original_content_visible(false);
  showInlineCombat(context.message_id);
}

function openPortraitPreview(portrait: PortraitPreview, event: Event) {
  portraitPreviewReturnFocus.value = resolveOverlayTrigger(event);
  portraitPreview.value = portrait;
}

function closePortraitPreview() {
  portraitPreview.value = null;
}

function resolveParallelEventAffiliation(characterName: string) {
  const profile = resolveRelationshipProfile(characterName);
  return (
    resolveRelationshipBattleStats(characterName, profile)?.faction ?? profile?.affiliation?.trim() ?? '未登记归属'
  );
}

function resolveParallelEventAvatarUrl(characterName: string) {
  const portrait = resolveRelationshipProfile(characterName)?.portraitUrl ?? null;
  return workspace?.isCompactLandscape ? resolveRelationshipAvatarUrl(characterName) ?? portrait : portrait;
}

function handleChoiceOptionClick(entry: ChoiceOptionEntry) {
  const { option } = entry;
  const optionText = option.text.trim();
  if (optionText.length === 0) {
    return;
  }

  selectedChoiceOptionKey.value = entry.key;
  if (props.fullscreen) return;
  const didWrite = writeTextToTavernInput(optionText, 'append');
  if (!didWrite) {
    showTavernNotice('未找到酒馆输入框，无法填入选项。', '选项填入失败', 'warning');
  }
}

const isLaunchingChoiceBattle = ref(false);

async function handleSexBattleChoiceClick(entry: ChoiceOptionEntry) {
  if (isLaunchingChoiceBattle.value) return;
  selectedChoiceOptionKey.value = entry.key;
  isLaunchingChoiceBattle.value = true;

  try {
    fromDock.value=isNarrativeMinimized.value;
    const enemyName = await startConfiguredSexBattle(context.message_id, entry.option.text);
    resumeBattle();
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
  } catch (error) {
    console.error('[正文前端] 启动已配置性斗失败:', error);
    showTavernNotice(error instanceof Error ? error.message : '未能打开战斗页面。', '发起性斗失败', 'error');
  } finally {
    isLaunchingChoiceBattle.value = false;
  }
}

function resolveChatSpeakerName(segment: DialogueSegment) {
  if (segment.kind === 'user') {
    return userStatus.value.alias;
  }

  const speakerName = segment.speaker?.trim() || getNpcPortraitSpeakerFromSegment(segment) || fallbackNpcLabel.value;
  return resolveFullbodyPortraitDisplayName(speakerName);
}

function resolveChatAvatarCandidates(segment: DialogueSegment, speakerName: string): NarrativeChatAvatarCandidate[] {
  if (segment.presentation === 'cameo') return resolveCameoAvatarCandidates();
  const qAvatarUrl =
    segment.kind === 'user'
      ? getRelationshipAvatarUrl(userCharacterProfile.value)
      : resolveRelationshipAvatarUrl(speakerName);
  const portraitUrl =
    segment.kind === 'user'
      ? (userCharacterProfile.value?.portraitUrl ?? fallbackUserPortraitUrl.value)
      : npcStagePortrait(speakerName).src;

  return [
    ...(qAvatarUrl === null ? [] : [{ url: qAvatarUrl, kind: 'avatar' as const }]),
    ...(portraitUrl === null || portraitUrl.length === 0 ? [] : [{ url: portraitUrl, kind: 'portrait' as const }]),
  ];
}

function ticketAvatar(row: DialogueSegment) {
  if (row.presentation === 'cameo') return resolveCameoAvatarCandidates()[0]?.url ?? null;
  return row.kind === 'user' ? getRelationshipAvatarUrl(userCharacterProfile.value) : resolveRelationshipAvatarUrl(resolveChatSpeakerName(row));
}

function isExplicitSpeechSegment(segment: DialogueSegment) {
  if (segment.speakerSource === 'map') {
    return segment.mapKind === 'speech' && segment.speaker !== null;
  }

  return segment.id.includes('-quote-') || segment.id.includes('-colon-');
}

function segmentSpeakerLabel(segment: DialogueSegment) {
  if (segment.speaker === null) {
    return '旁白';
  }

  if (segment.kind === 'user' && isExplicitSpeechSegment(segment)) {
    return userStatus.value.alias;
  }

  if (segment.kind === 'npc' && !isUserRoleSpeakerName(segment.speaker)) {
    return resolveFullbodyPortraitDisplayName(segment.speaker);
  }

  return isExplicitSpeechSegment(segment) ? resolveFullbodyPortraitDisplayName(segment.speaker) : '旁白';
}

function getNpcPortraitSpeakerFromSegment(segment: DialogueSegment | null | undefined) {
  if (segment === null || segment === undefined || segment.presentation === 'cameo') {
    return null;
  }

  if (
    segment.focusSpeaker !== null &&
    segment.focusSpeaker !== undefined &&
    !isUserRoleSpeakerName(segment.focusSpeaker)
  ) {
    return segment.focusSpeaker;
  }

  if (segment.kind === 'npc' && segment.speaker !== null && !isUserRoleSpeakerName(segment.speaker)) {
    return segment.speaker;
  }

  return null;
}

function isUserRoleSpeakerName(speakerName: string | null | undefined) {
  const normalizedSpeakerName = speakerName?.trim() ?? '';
  if (normalizedSpeakerName.length === 0) {
    return false;
  }

  return (
    ['{{user}}', '你', '我'].includes(normalizedSpeakerName) ||
    matchesUserIdentityName(normalizedSpeakerName, userStatus.value.alias)
  );
}

function npcStagePortrait(name: string): StagePortrait {
  const profile = resolveFullbodyPortraitProfile(name);
  return {
    src: dialoguePortraitUrl(profile, name) ?? null,
    fallbackUrl: profile?.portraitUrl,
    label: profile?.displayName ?? name.trim(),
  };
}

function advanceNarrative() {
  if (stagePlayer.value?.reveal()) return;
  if (isAtEnd.value || segments.value.length === 0) {
    return;
  }

  currentIndex.value += 1;
}

function retreatNarrative() {
  if (stagePlayer.value?.reveal()) return;
  if (currentIndex.value <= 0 || segments.value.length === 0) {
    return;
  }

  currentIndex.value -= 1;
}

function reverseNarrative() {
  currentIndex.value = 0;
}
</script>
