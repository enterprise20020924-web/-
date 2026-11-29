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
            :class="[
              'bp-panel',
              'bp-narrative-panel',
              {
                'is-talent-open': isTalentOpen,
                'is-map-open': isCampusMapOpen,
                'is-shittim-open': isFunctionPageOpen,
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
              :fullscreen="true"
              :turn-update-count="turnUpdateCount"
              @open-overview="openMobileOverview"
              @open-phone="openMobilePhone"
              :background-inert="
                isBackgroundInert || isTalentOpen || isBankOpen || isShopOpen || inlineCombat?.visible === true
              "
              :has-battle="inlineCombat !== undefined"
              :is-narrative-minimized="false"
              :stage-location-label="stageLocationLabel"
              :active-speaker-name="activeSpeakerName"
              :has-thinking-content="hasThinkingContent"
              :stage-time-label="stageTimeLabel"
              :stage-scene-background-url="stageSceneBackgroundUrl"
              :user-portrait-layers="userPortraitLayers"
              :user-portrait-url="userPortraitUrl"
              :is-current-user-speaking="isCurrentUserSpeaking"
              :user-alias="userStatus.alias"
              :npc-portrait-layers="npcPortraitLayers"
              :npc-portrait-url="npcPortraitUrl"
              :is-current-npc-speaking="isCurrentNpcSpeaking"
              :portrait-npc-label="portraitNpcLabel"
              :current-segment="currentSegment"
              :active-speaker-affiliation="activeSpeakerAffiliation"
              :preview-segments="previewSegments"
              :current-index="currentIndex"
              :is-at-end="isAtEnd"
              :segment-count="segments.length"
              :segment-speaker-label="segmentSpeakerLabel"
              :narrative-view-mode="narrativeViewMode"
              :chat-rows="chatRows"
              :is-streaming="isStreaming"
              @restore="restoreNarrative"
              @minimize="handleExitFullscreen"
              @exit-fullscreen="handleExitFullscreen"
              @open-manual-battle="openManualBattlePage"
              @open-function="openFunctionPage"
              @open-thinking="openThinkingPage"
              @open-map="openCampusMap"
              @open-talent="openTalentStar"
              @scene-error="handleSceneBackgroundError"
              @preview-portrait="openPortraitPreview"
              @portrait-error="handlePortraitLayerError"
              @jump-segment="jumpToSegment"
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
                :has-thinking-content="hasThinkingContent"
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
        />
        <TalentStarView v-if="isTalentOpen" :frame-element="mapFrameElement" @close="closeTalentStar" />
      </div>

      <FullscreenReplyDeck
        :choice-options="choiceOptions"
        :sex-battle-choice-entry="sexBattleChoiceEntry"
        :selected-choice-option-key="selectedChoiceOptionKey"
        :choice-analysis="context.choice_analysis"
        :stage-overlay-active="isAnyStageOverlayActive || (Boolean(workspace?.isCompactLandscape) && portraitPreview !== null)"
        @select-choice="handleChoiceOptionClick"
        @select-sex-battle="handleSexBattleChoiceClick"
        @exit-fullscreen="handleExitFullscreen"
      />
    </div>

    <FullscreenRightSidebar v-if="!workspace?.isCompactLandscape" v-bind="overviewProps" v-on="overviewEvents" />
    <template v-else>
      <FullscreenRightSidebar v-if="isMobileOverviewOpen" fullpage-landscape v-bind="overviewProps" v-on="overviewEvents"
        @open-phone="openMobilePhone" @close="isMobileOverviewOpen = false" />
      <MobilePhoneOverlay v-if="hasOpenedMobilePhone" v-show="Boolean(workspace.isPhoneOverlayOpen)"
        v-bind="overviewProps" :active="Boolean(workspace.isPhoneOverlayOpen)" v-on="overviewEvents"
        @open-overview="openMobileOverview" @close="workspace.closeMobilePhoneOverlay()" />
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
            'is-chat-mode': narrativeViewMode === 'chat',
          },
        ]"
        :style="desktopAssetCssVariables"
      >
        <section
          id="bp-narrative-panel"
          ref="mapFrameElement"
          :class="[
            'bp-panel',
            'bp-narrative-panel',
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
            :background-inert="isBackgroundInert || isTalentOpen || inlineCombat?.visible === true"
            :has-battle="inlineCombat !== undefined"
            :is-narrative-minimized="isNarrativeMinimized"
            :stage-location-label="stageLocationLabel"
            :active-speaker-name="activeSpeakerName"
            :has-thinking-content="hasThinkingContent"
            :stage-time-label="stageTimeLabel"
            :stage-scene-background-url="stageSceneBackgroundUrl"
            :user-portrait-layers="userPortraitLayers"
            :user-portrait-url="userPortraitUrl"
            :is-current-user-speaking="isCurrentUserSpeaking"
            :user-alias="userStatus.alias"
            :npc-portrait-layers="npcPortraitLayers"
            :npc-portrait-url="npcPortraitUrl"
            :is-current-npc-speaking="isCurrentNpcSpeaking"
            :portrait-npc-label="portraitNpcLabel"
            :current-segment="currentSegment"
            :active-speaker-affiliation="activeSpeakerAffiliation"
            :preview-segments="previewSegments"
            :current-index="currentIndex"
            :is-at-end="isAtEnd"
            :segment-count="segments.length"
            :segment-speaker-label="segmentSpeakerLabel"
            :narrative-view-mode="narrativeViewMode"
            :chat-rows="chatRows"
            :is-streaming="isStreaming"
            @restore="restoreNarrative"
            @minimize="minimizeNarrative"
            @enter-fullscreen="enterFullscreen"
            @open-manual-battle="openManualBattlePage"
            @open-function="openFunctionPage"
            @open-thinking="openThinkingPage"
            @open-map="openCampusMap"
            @open-talent="openTalentStar"
            @scene-error="handleSceneBackgroundError"
            @preview-portrait="openPortraitPreview"
            @portrait-error="handlePortraitLayerError"
            @jump-segment="jumpToSegment"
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
              :has-thinking-content="hasThinkingContent"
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
          @parallel-avatar-error="handleParallelEventAvatarError"
        />
      </article>
      <CampusMapDialog
        v-if="isCampusMapOpen"
        :frame-element="mapFrameElement"
        :location-label="stageLocationLabel"
        :time-label="stageTimeLabel"
        :launch-origin="campusMapOrigin"
        @close="closeCampusMap"
      />
      <TalentStarView v-if="isTalentOpen" :frame-element="mapFrameElement" @close="closeTalentStar" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import './styles/desktop-embed.css';
import './fullscreen/fullscreen-workspace.css';
import DesktopSupportPanels from './desktop/components/DesktopSupportPanels.vue';
import DesktopNarrativeStage from './desktop/components/DesktopNarrativeStage.vue';
import DesktopOverlays from './desktop/components/DesktopOverlays.vue';
import FullscreenReplyDeck from './fullscreen/FullscreenReplyDeck.vue';
import FullscreenRightSidebar from './fullscreen/FullscreenRightSidebar.vue';
import MobilePhoneOverlay from './fullscreen/MobilePhoneOverlay.vue';
import { FULLSCREEN_WORKSPACE_KEY } from './fullscreen/fullscreen-controller';
import { useNarrativeFullscreenMode } from './fullscreen/fullscreen-mode';
import { useNarrativeChatTheme } from './modules/narrative-chat-theme';
import { defineSyncedAsyncComponent } from './engine/style-sync';
import { hideInlineCombat, showInlineCombat, useInlineCombat } from './battle/inline-session';
import { desktopAssetCssVariables } from './desktop/asset-metadata';

function notifyAsyncModuleLoadFailed(label: string) {
  showTavernNotice(`${label}暂时无法打开，如果刚刚更新过界面，请刷新酒馆页面后再试。`, `${label}加载失败`, 'error');
}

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
import { parseJsonPatchPanel, partitionChoiceOptions } from './desktop/panel-runtime';
import type { ChoiceOptionEntry } from './desktop/panel-runtime';
import { captureFocusedElement, restoreFocus } from './desktop/overlay-focus';
import { useJsonPatchAudit } from './desktop/use-jsonpatch-audit';
import type { PortraitLayer, PortraitPreview, PortraitPreviewSide } from './desktop/types';
import {
  formatVisibleAffiliation,
  safeSubstituteMacros,
  stripHiddenBlocks,
  uniqueNonEmpty,
} from './desktop/text-runtime';
import { buildNarrativeChatRows } from './engine/narrative-chat';
import { cleanTextKeepingTucao } from './engine/tucao-cameo';
import { konataCameo, resolveCameoAvatarCandidates } from './modules/cameo-profile';
import type { NarrativeChatAvatarCandidate } from './engine/narrative-chat';
import { splitDialogueSource } from './engine/dialogue-splitter';
import { matchesUserIdentityName } from './engine/user-identity';
import { getRelationshipAvatarUrl } from './assets/relationship-avatar';
import { readPlayerIdentityId } from './identity/selection';
import { resolveIdentityPortraitProfile } from './identity/presentation';
import { deriveKnownCharactersForContent } from './engine/known-characters';
import { readUserPortraitGender, readUserRoleName } from './engine/tavern-variable-runtime';
import { startConfiguredSexBattle, startManualSexBattle } from './engine/sex-battle-runtime';
import { useNarrativeViewMode } from './modules/narrative-view-mode';
import type { DialogueMood, DialogueSegment, DialogueSource } from './types/narrative';
import {
  getFullbodyPortraitUrl,
  resolveFullbodyPortraitDisplayName,
  resolveFullbodyPortraitProfile,
  resolveUserPortraitProfile,
} from './portrait-registry';
import {
  createRelationshipContact,
  findRelationshipContact,
  groupContactsByFaction,
  isSameRelationshipName,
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
import type { UserPortraitGender } from './engine/tavern-variable-runtime';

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
const hasOpenedMobilePhone = ref(false);
const { enterFullscreen, exitFullscreen, isFullscreenMode } = useNarrativeFullscreenMode();
const { isMidnightMode } = useNarrativeChatTheme();

const currentIndex = ref(0);
const activeMessageIdRef = computed(() => context.message_id);
const inlineCombat = useInlineCombat(activeMessageIdRef);
const { narrativeViewMode, toggleNarrativeViewMode } = useNarrativeViewMode();
const portraitPreview = ref<PortraitPreview | null>(null);
const portraitPreviewReturnFocus = ref<HTMLElement | null>(null);
const functionPageReturnFocus = ref<HTMLElement | null>(null);
const functionPageOpenedFromMinimized = ref(false);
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
const selectedRelationshipContact = ref<RelationshipContact | null>(null);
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
const preloadedPortraitUrls = new Set<string>();
const STAGED_SEGMENT_LOOKAHEAD = 2;
const MOOD_HOLD_SEGMENTS = 2;
const thinkingContent = computed(() => (context.thinking_content ?? '').trim());
const hasThinkingContent = computed(() => thinkingContent.value.length > 0);
const parallelEvents = computed(() => context.parallel_events ?? []);
const allChoiceOptions = computed(() => context.choice_options ?? []);
const choiceOptionPartition = computed(() => partitionChoiceOptions(allChoiceOptions.value));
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

const AMANE_NAME_PATTERN = /(?:响木)?天音/;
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
  const message = getChatMessages(context.message_id)[0];
  return uniqueNonEmpty([message?.name ?? '', safeSubstituteMacros('{{char}}'), SillyTavern.name2])[0] ?? '未识别';
});

const dialogueSource = computed<DialogueSource>(() => ({
  id: `content-message-${context.message_id}`,
  messageId: String(context.message_id),
  content: contentText.value,
  knownCharacters: uniqueNonEmpty([
    ...deriveKnownCharactersForContent(
      contentText.value,
      fallbackNpcLabel.value,
      userStatus.value.alias,
      SillyTavern.name1,
    ),
    ...context.dialogue_map.flatMap(entry => [entry.speaker, entry.focus]),
  ]),
  userAliases: uniqueNonEmpty([
    '{{user}}',
    userStatus.value.alias,
    userRoleName.value,
    userAlias.value,
    SillyTavern.name1,
    '你',
    '我',
  ]),
  primaryUserName: userStatus.value.alias,
  secondaryUserNames: [],
  dialogueMap: context.dialogue_map,
  speakerInferenceMode: context.during_streaming || context.dialogue_map.length === 0 ? 'conservative' : 'normal',
}));

const splitResult = computed(() => splitDialogueSource(dialogueSource.value));
const segments = computed(() => splitResult.value.segments);
const knownCharacters = computed(() => splitResult.value.knownCharacters);
const npcKnownCharacters = computed(() => knownCharacters.value.filter(name => !isUserRoleSpeakerName(name)));
const relationshipSystemView = computed(() =>
  isFunctionPageOpen.value || props.fullscreen
    ? readRelationshipSystemView(context.message_id, variableRevision.value)
    : { presentNames: [], contacts: [] },
);
const presentRelationshipContacts = computed(() =>
  relationshipSystemView.value.presentNames.map(name => {
    return (
      findRelationshipContact(name, relationshipSystemView.value.contacts) ?? createRelationshipContact(name, null)
    );
  }),
);
const knownRelationshipContacts = computed(() =>
  relationshipSystemView.value.contacts.filter(
    contact =>
      !relationshipSystemView.value.presentNames.some(presentName => isSameRelationshipName(contact.name, presentName)),
  ),
);
const contactFactions = computed(() => groupContactsByFaction(knownRelationshipContacts.value));
const currentSegment = computed(() => segments.value[currentIndex.value] ?? null);
const isAtEnd = computed(() => segments.value.length > 0 && currentIndex.value >= segments.value.length - 1);
const chatRows = computed(() =>
  narrativeViewMode.value !== 'chat'
    ? []
    : buildNarrativeChatRows(splitResult.value.chatParagraphs, {
        resolveSpeakerName: resolveChatSpeakerName,
        resolveAffiliation: resolveChatAffiliation,
        resolveAvatarCandidates: resolveChatAvatarCandidates,
      }),
);

const previewSegments = computed(() => {
  const start = Math.max(0, currentIndex.value - 1);
  const end = Math.min(segments.value.length, start + 3);
  return segments.value.slice(start, end);
});

const stagedUserMoodSegment = computed(() =>
  findMoodSegment(segments.value, currentIndex.value, 'user', { allowLookahead: !isStreaming.value }),
);
const stagedNpcMoodSegment = computed(() =>
  findMoodSegment(segments.value, currentIndex.value, 'npc', { allowLookahead: !isStreaming.value }),
);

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

const focusNpcLabel = computed(() => {
  const activePortraitSpeaker = getNpcPortraitSpeakerFromSegment(currentSegment.value);
  if (activePortraitSpeaker !== null) {
    return activePortraitSpeaker;
  }

  const previous = findPreviousNpcPortraitSpeaker(segments.value, currentIndex.value);
  if (previous || !workspace?.isCompactLandscape) return previous;
  return segments.value.slice(currentIndex.value + 1).map(getNpcPortraitSpeakerFromSegment)
    .find(name => name && resolveSpecialNpcPortraitUrl(name))
    ?? presentRelationshipContacts.value.find(contact => resolveSpecialNpcPortraitUrl(contact.name))?.name ?? null;
});

const isCurrentUserSpeaking = computed(
  () =>
    currentSegment.value?.kind === 'user' &&
    currentSegment.value.speaker !== null &&
    isExplicitSpeechSegment(currentSegment.value),
);
const isCurrentNpcSpeaking = computed(() => activeNpcLabel.value !== null);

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

const portraitNpcLabel = computed(() => {
  return focusNpcLabel.value;
});

const fallbackUserPortraitUrl = computed(() => USER_FULLBODY_PORTRAITS[userPortraitGender.value]);

const activeUserMood = computed<DialogueMood>(() => {
  if (currentSegment.value?.kind !== 'user') {
    return 'neutral';
  }

  if (stagedUserMoodSegment.value === null) {
    return 'neutral';
  }

  return getSegmentMood(stagedUserMoodSegment.value);
});

const activeNpcMood = computed<DialogueMood>(() => {
  if (currentSegment.value?.kind !== 'npc') {
    return 'neutral';
  }

  if (stagedNpcMoodSegment.value === null) {
    return 'neutral';
  }

  return getSegmentMood(stagedNpcMoodSegment.value);
});

const userPortraitUrl = computed(() => resolveUserPortraitUrl(activeUserMood.value));
const heroAvatarUrl = computed(
  () => getRelationshipAvatarUrl(userCharacterProfile.value) ?? userPortraitUrl.value ?? null,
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
const shouldUseCurrentTextForNpcPortrait = computed(() => {
  if (currentSegment.value?.kind !== 'npc') {
    return false;
  }

  return !isStreaming.value || currentSegment.value.speaker !== null;
});

const npcPortraitContext = computed(() =>
  uniqueNonEmpty([
    shouldUseCurrentTextForNpcPortrait.value ? portraitNpcLabel.value : null,
    shouldUseCurrentTextForNpcPortrait.value ? currentSegment.value?.text : null,
  ]).join('\n'),
);

const npcPortraitUrl = computed(() =>
  portraitNpcLabel.value === null
    ? null
    : resolveNpcPortraitUrl(portraitNpcLabel.value, activeNpcMood.value, npcPortraitContext.value),
);

const activeSpeakerAffiliation = computed(() => {
  if (currentSegment.value === null || activeSpeakerName.value === '旁白') {
    return null;
  }

  if (currentSegment.value?.kind === 'user' && currentSegment.value.speaker !== null) {
    return formatVisibleAffiliation(userCharacterProfile.value?.affiliation ?? null);
  }

  if (currentSegment.value?.kind === 'npc' && activeNpcLabel.value !== null) {
    return formatVisibleAffiliation(resolveCharacterProfileBySpeakerName(activeNpcLabel.value)?.affiliation ?? null);
  }

  if (currentSegment.value?.kind !== 'npc') {
    return null;
  }

  return null;
});

const userPortraitLayers = computed(() => {
  const src = resolveUserPortraitUrl('neutral');
  return [createPortraitLayer(`user:${userPortraitGender.value}`, src, createUserFallbackUrls('neutral'))];
});

const npcPortraitLayers = computed(() => {
  const layers = new Map<string, PortraitLayer>();
  const seenSpeakers = new Set<string>();

  function addSpeaker(speakerName: string | null | undefined) {
    if (!speakerName || seenSpeakers.has(speakerName) || isUserRoleSpeakerName(speakerName)) {
      return;
    }
    seenSpeakers.add(speakerName);
    const src = resolveSpecialNpcPortraitUrl(speakerName);
    if (src === null || layers.has(src)) {
      return;
    }
    layers.set(src, createPortraitLayer(`npc:${src}`, src, [src]));
  }

  for (const characterName of npcKnownCharacters.value) {
    addSpeaker(characterName);
  }

  if (!isStreaming.value) {
    for (const segment of segments.value) {
      if (segment.kind === 'npc') {
        addSpeaker(segment.speaker);
      } else if (segment.focusSpeaker) {
        addSpeaker(segment.focusSpeaker);
      }
    }
  }

  addSpeaker(portraitNpcLabel.value);

  return Array.from(layers.values());
});

watch(
  () => splitResult.value.sourceContentHash,
  () => {
    currentIndex.value = Math.min(currentIndex.value, Math.max(segments.value.length - 1, 0));
  },
);

watch(
  [userPortraitLayers, npcPortraitLayers],
  ([userLayers, npcLayers]) => {
    preloadPortraitUrls([...userLayers, ...npcLayers].map(layer => layer.src));
  },
  { immediate: true },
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

onBeforeUnmount(() => {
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

watch(() => workspace?.isCompactLandscape, compact => {
  if (!compact) {
    isMobileOverviewOpen.value = false;
    hasOpenedMobilePhone.value = false;
  }
});

type StageOverlayTarget = 'function' | 'thinking' | 'map' | 'talent' | 'bank' | 'shop' | 'battle';

function closeOtherStageOverlays(keep?: StageOverlayTarget) {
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
  selectedRelationshipContact.value = null;
}

async function startRelationshipSexBattle() {
  const contact = selectedRelationshipContact.value;
  if (contact === null) return;

  isStartingBattle.value = true;
  try {
    const enemyName = await startManualSexBattle(context.message_id, contact.name);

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

function openPortraitPreview(side: PortraitPreviewSide, event: Event) {
  const src = side === 'user' ? userPortraitUrl.value : npcPortraitUrl.value;
  const label = side === 'user' ? userStatus.value.alias : (portraitNpcLabel.value ?? '角色');
  if (src === null || src.length === 0) {
    return;
  }

  portraitPreviewReturnFocus.value = resolveOverlayTrigger(event);
  portraitPreview.value = { src, label };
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
  if (workspace?.isCompactLandscape) return;
  const didWrite = writeTextToTavernInput(optionText, 'append');
  if (!didWrite) {
    showTavernNotice('未找到酒馆输入框，无法填入选项。', '选项填入失败', 'warning');
  }
}

async function handleSexBattleChoiceClick(entry: ChoiceOptionEntry) {
  selectedChoiceOptionKey.value = entry.key;

  try {
    const enemyName = await startConfiguredSexBattle(context.message_id);
    resumeBattle();
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
  } catch (error) {
    console.error('[正文前端] 启动已配置性斗失败:', error);
    showTavernNotice(error instanceof Error ? error.message : '未能打开战斗页面。', '发起性斗失败', 'error');
  }
}

function uniqueUrls(urls: Array<string | null>) {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const url of urls) {
    if (url === null || seen.has(url)) {
      continue;
    }

    seen.add(url);
    result.push(url);
  }

  return result;
}

function getSegmentMood(segment: DialogueSegment) {
  return segment.moodConfidence >= 0.55 ? segment.mood : 'neutral';
}

function resolveChatSpeakerName(segment: DialogueSegment) {
  if (segment.kind === 'user') {
    return userStatus.value.alias;
  }

  const speakerName = segment.speaker?.trim() || getNpcPortraitSpeakerFromSegment(segment) || fallbackNpcLabel.value;
  return resolveFullbodyPortraitDisplayName(speakerName);
}

function resolveChatAffiliation(segment: DialogueSegment) {
  if (segment.kind === 'user') {
    return userCharacterProfile.value?.affiliation?.trim() || null;
  }

  const speakerName = resolveChatSpeakerName(segment);
  return resolveCharacterProfileBySpeakerName(speakerName)?.affiliation?.trim() || null;
}

function resolveChatAvatarCandidates(segment: DialogueSegment): NarrativeChatAvatarCandidate[] {
  if (segment.presentation === 'cameo') return resolveCameoAvatarCandidates();
  const speakerName = resolveChatSpeakerName(segment);
  const qAvatarUrl =
    segment.kind === 'user'
      ? getRelationshipAvatarUrl(userCharacterProfile.value)
      : resolveRelationshipAvatarUrl(speakerName);
  const portraitUrl =
    segment.kind === 'user'
      ? (userCharacterProfile.value?.portraitUrl ?? fallbackUserPortraitUrl.value)
      : resolveNpcNeutralPortraitUrl(speakerName);

  return [
    ...(qAvatarUrl === null ? [] : [{ url: qAvatarUrl, kind: 'avatar' as const }]),
    ...(portraitUrl === null || portraitUrl.length === 0 ? [] : [{ url: portraitUrl, kind: 'portrait' as const }]),
  ];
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

function findMoodSegment(
  visibleSegments: DialogueSegment[],
  index: number,
  kind: 'user' | 'npc',
  options: { allowLookahead?: boolean } = {},
) {
  const allowLookahead = options.allowLookahead ?? true;
  const activeSegment = visibleSegments[index];
  if (activeSegment?.kind === kind && activeSegment.presentation !== 'cameo') {
    return activeSegment;
  }

  if (allowLookahead && activeSegment?.kind === 'narration') {
    const lookaheadEnd = Math.min(visibleSegments.length - 1, index + STAGED_SEGMENT_LOOKAHEAD);
    for (let segmentIndex = index + 1; segmentIndex <= lookaheadEnd; segmentIndex += 1) {
      const segment = visibleSegments[segmentIndex];
      if (segment?.kind === kind && segment.presentation !== 'cameo') {
        return segment;
      }
    }
  }

  for (let segmentIndex = index - 1; segmentIndex >= Math.max(0, index - MOOD_HOLD_SEGMENTS); segmentIndex -= 1) {
    const segment = visibleSegments[segmentIndex];
    if (segment?.kind === kind && segment.presentation !== 'cameo') {
      return segment;
    }
  }

  return null;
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
    return resolveFullbodyPortraitDisplayName(segment.focusSpeaker);
  }

  if (segment.kind === 'npc' && segment.speaker !== null && !isUserRoleSpeakerName(segment.speaker)) {
    return resolveFullbodyPortraitDisplayName(segment.speaker);
  }

  return null;
}

function findPreviousNpcPortraitSpeaker(visibleSegments: DialogueSegment[], index: number) {
  for (let segmentIndex = index - 1; segmentIndex >= 0; segmentIndex -= 1) {
    const portraitSpeaker = getNpcPortraitSpeakerFromSegment(visibleSegments[segmentIndex]);
    if (portraitSpeaker !== null) {
      return portraitSpeaker;
    }
  }

  return null;
}

function createPortraitLayer(id: string, src: string, fallbackUrls: string[]): PortraitLayer {
  return {
    id,
    src,
    fallbackUrls: uniqueUrls([src, ...fallbackUrls]),
  };
}

function preloadPortraitUrls(urls: string[]) {
  if (typeof Image === 'undefined') {
    return;
  }

  for (const url of urls) {
    if (url.length === 0 || preloadedPortraitUrls.has(url)) {
      continue;
    }

    preloadedPortraitUrls.add(url);
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
  }
}

function resolveUserPortraitUrl(_mood: DialogueMood) {
  return userCharacterProfile.value?.portraitUrl ?? fallbackUserPortraitUrl.value;
}

function createUserFallbackUrls(_mood: DialogueMood) {
  return uniqueUrls([userCharacterProfile.value?.portraitUrl ?? null, fallbackUserPortraitUrl.value]);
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

function resolveCharacterProfileBySpeakerName(speakerName: string) {
  return resolveFullbodyPortraitProfile(speakerName);
}

function resolveSpecialNpcPortraitUrl(speakerName: string) {
  const profile = resolveCharacterProfileBySpeakerName(speakerName);
  if (profile !== null) {
    return profile.portraitUrl;
  }

  const normalizedSpeakerName = speakerName.replace(/[{}]/g, '').trim();
  return AMANE_NAME_PATTERN.test(normalizedSpeakerName) ? getFullbodyPortraitUrl('响木天音.png') : null;
}

function resolveNpcNeutralPortraitUrl(speakerName: string) {
  return resolveSpecialNpcPortraitUrl(speakerName);
}

function resolveNpcPortraitUrl(speakerName: string, _mood: DialogueMood, _contextText = '') {
  return resolveSpecialNpcPortraitUrl(speakerName);
}

function handlePortraitLayerError(event: Event, fallbackUrls: string[]) {
  const image = event.currentTarget as HTMLImageElement | null;
  if (image === null) {
    return;
  }

  const currentFallbackIndex = fallbackUrls.indexOf(image.src);
  const nextFallbackUrl =
    currentFallbackIndex >= 0 ? fallbackUrls[currentFallbackIndex + 1] : fallbackUrls.find(url => url !== image.src);

  if (nextFallbackUrl === undefined || nextFallbackUrl === image.src) {
    return;
  }

  image.src = nextFallbackUrl;
}

function handleParallelEventAvatarError(event: Event) {
  const image = event.currentTarget as HTMLImageElement | null;
  image?.closest('.bp-parallel-event-avatar')?.classList.add('is-fallback');
}

function jumpToSegment(segmentId: string) {
  const index = segments.value.findIndex(segment => segment.id === segmentId);
  if (index >= 0) {
    currentIndex.value = index;
  }
}

function advanceNarrative() {
  if (isAtEnd.value || segments.value.length === 0) {
    return;
  }

  currentIndex.value += 1;
}

function retreatNarrative() {
  if (currentIndex.value <= 0 || segments.value.length === 0) {
    return;
  }

  currentIndex.value -= 1;
}

function reverseNarrative() {
  currentIndex.value = 0;
}
</script>
