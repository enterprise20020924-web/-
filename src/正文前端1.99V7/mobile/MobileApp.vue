<template>
  <div
    ref="rootElement"
    class="bpm-mobile-stack"
    :class="{ 'is-midnight-ui': isMidnightMode, 'is-midnight': isMidnightMode }"
  >
    <main
      ref="mapFrameElement"
      class="bpm-app-root amami-stage"
      :class="{ 'is-chat-mode': narrativeViewMode === 'chat', 'is-talent-open': isTalentOpen, 'is-map-open': isCampusMapOpen }"
      tabindex="-1"
    >
      <SkyHeader
        mobile
        :portrait="visiblePortrait?.src || undefined"
        :inert="isOverlayOpen"
        :location="stageLocationLabel"
        :time="stageTimeLabel"
        :chat="narrativeViewMode === 'chat'"
        :midnight="isMidnightMode"
        :battle="!!inlineCombat"
        :thinking="hasThinkingContent"
        :streaming="context.during_streaming"
        :contacts="presentCount"
        @map="openCampusMap"
        @talent="openTalentStar"
        @chest="openShittimDrawer"
        @trace="openThinkingPage"
        @overview="extraPage = 'overview'"
        @theme="toggleMidnightMode"
        @view="toggleNarrativeViewMode"
        @resume="resumeBattle"
        @fullscreen="enterFullscreen()"
      />
      <div
        v-if="narrativeViewMode === 'gal'"
        class="bpm-reader"
        :inert="isOverlayOpen"
        @pointerdown="beginMousePan"
        @touchmove.passive="trackReadingDirection"
      >
        <section
          class="bpm-viewfinder"
          aria-label="剧情立绘"
          @touchstart.passive="handleTouchStart"
          @touchend.passive="handleTouchEnd"
          @touchcancel="touchStart = null"
        >
          <img
            class="bpm-backdrop"
            :src="stageSceneBackgroundUrl"
            alt=""
            decoding="async"
            @error="handleStageSceneBackgroundError"
          />
          <SkyLight :speaker="activeSpeakerName" />
          <svg class="bpm-orbit" viewBox="0 0 400 140" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path d="M0 101C-55 6 367-33 400 86" stroke="#ffefc4" />
            <path d="M0 96C-42 5 363-27 400 81" stroke="white" stroke-dasharray="1 5" />
          </svg>
          <CameoStandee
            v-if="cameoLayer"
            v-show="visiblePortrait?.cameo"
            :key="cameoLayer.key"
            @load.capture="cameoLayer.load"
            @error.capture="cameoLayer.error"
          />
          <button
            v-show="visiblePortrait && !visiblePortrait.cameo"
            type="button"
            class="bpm-subject"
            :aria-label="'鉴赏' + displayName + '立绘'"
            @click="openGallery"
          >
            <DialoguePortrait
              v-for="layer in subjectLayers"
              :key="layer.key"
              :line="displayName === activeSpeakerName && layer.src === visiblePortrait?.src ? currentSegment : null"
              class="bpm-portrait-fade-enter-active"
              :class="{ 'bpm-portrait-fade-enter-from': layer.src !== visiblePortrait?.src }"
              :alt="layer.src === visiblePortrait?.src ? displayName : ''"
              :aria-hidden="layer.src !== visiblePortrait?.src"
              decoding="async"
              :fetchpriority="layer.src === currentPortrait.src ? 'high' : 'low'"
              :src="layer.src"
              @load="layer.load"
              @error="layer.error"
            />
          </button>
          <CrowdPortrait v-if="!visiblePortrait && currentSegment?.kind === 'npc' && (!currentPortrait.src || unavailable)" class="bpm-shadow" />
          <div v-else-if="!visiblePortrait" class="bpm-await-portrait">
            <span>{{ displayName }}</span><small v-if="displayAffiliation">{{ displayAffiliation }}</small>
          </div>
        </section>
        <TidePassage
          :speaker="activeSpeakerName"
          :affiliation="activeSpeakerAffiliation"
          :segment="currentSegment"
          :index="currentIndex"
          :at-end="isAtEnd"
          :count="segments.length"
          :paused="isOverlayOpen || isFullscreenMode"
          :midnight="isMidnightMode"
          :time="stageTimeLabel"
          :location="stageLocationLabel"
          @jump="currentIndex = $event"
          @previous="retreatNarrative"
          @advance="advanceNarrative"
          @touchstart.passive="handleTouchStart"
          @touchend.passive="handleTouchEnd"
          @touchcancel="touchStart = null"
        >
          <template #counter>
            <div class="tide-counter bpm-recall">
              <PassageTicket
                :index="currentIndex"
                :label="passageLabel"
                :passages="segments"
                :avatar="passageAvatar"
                :disabled="isOverlayOpen || isFullscreenMode"
                @jump="currentIndex = $event"
              >
                <span class="bpm-recall-label">回看</span>
              </PassageTicket>
            </div>
          </template>
        </TidePassage>
      </div>
      <section v-if="chatHistory" v-show="narrativeViewMode === 'chat'" class="bpm-bubbles" :inert="isOverlayOpen" @pointerdown="beginMousePan">
        <NarrativeBubbleThread
          :transcript="chatHistory"
          :active-source-index="narrativeViewMode === 'chat' && !isFullscreenMode ? currentSegment?.sourceIndex ?? null : null"
          :is-streaming="narrativeViewMode === 'chat' && context.during_streaming"
          :scene-background-url="stageSceneBackgroundUrl"
          layout="mobile"
          @scene-error="handleStageSceneBackgroundError"
        />
      </section>

      <div v-if="isShittimOpen" class="bpm-cover" role="dialog" aria-label="什亭之匣">
        <ShittimBattlePanel
          :present-contacts="presentRelationshipContacts"
          :contact-factions="contactFactions"
          :selected-contact="selectedRelationshipContact"
          :battle-pending="isStartingBattle"
          :battle-notice="battleLaunchNotice?.text ?? null"
          @close="closeShittimDrawer"
          @back="closeRelationshipContact"
          @select="openRelationshipContact"
          @start="startSelectedRelationshipBattle"
        />
      </div>
      <MobileQuickOverviewDrawer
        v-if="extraPage"
        v-show="extraPage === 'overview' && !isShittimOpen && !isTalentOpen && !isCampusMapOpen"
        :user-alias="userChatSpeakerName"
        :hero-avatar-url="getRelationshipAvatarUrl(userChatProfile) ?? userChatPortraitUrl"
        :stage-location-label="stageLocationLabel"
        :json-patch-panel="jsonPatchPanel"
        :json-patch-audit="jsonPatchAudit"
        @close="extraPage = null"
        @map="openCampusMap"
        @talent="openTalentStar"
        @bank="extraPage = 'bank'"
        @shop="extraPage = 'shop'"
        @shittim="openShittimDrawer"
        @contact="openPresentDossier"
        @audit="handleJsonPatchAuditClick"
      />
      <section v-if="isThinkingPageOpen" class="bpm-cover" role="dialog" aria-label="思维链记录">
        <TraceNotebook :text="thinkingContent" compact @close="closeThinkingPage" />
      </section>
      <div v-if="extraPage === 'bank' || extraPage === 'shop'" class="bpm-cover bpm-facility-page">
        <KisaragiBankPage v-if="extraPage === 'bank'" @back="extraPage = 'overview'" /><Gyaru24Page
          v-else
          @back="extraPage = 'overview'"
        />
      </div>
      <section
        v-if="gallery"
        class="bpm-cover"
        role="dialog"
        aria-label="立绘鉴赏"
        @click.self="gallery = null"
      >
        <PortraitGallery :src="gallery.src" :name="gallery.name" :line="gallery.line" @close="gallery = null" />
      </section>
      <InlineBattleView
        v-if="floorBattle"
        :key="floorBattle.id"
        :session="floorBattle"
        :fullscreen="false"
        :stage-location-label="stageLocationLabel"
        :stage-time-label="stageTimeLabel"
        :midnight-mode="isMidnightMode"
      />
    </main>

    <div v-if="logTabs.length" v-show="!isOverlayOpen || logPage" class="bpm-journal">
      <nav aria-label="本段详情" class="bpm-folds">
        <button
          v-for="tab in logTabs" :key="tab.id" type="button"
          :aria-expanded="logPage === tab.id" aria-controls="bpm-log-sheet"
          @click="logPage = logPage === tab.id ? null : tab.id"
        >
          <svg class="bpm-fold-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <g v-if="tab.id === 'events'">
              <path d="M11 4a13 13 0 1 0 17 15M16 8a8 8 0 1 0 8 8" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="m12 20 3-6L26 3l-4 9-5 5Z" fill="var(--badge-tone)"/><path d="m25 1 1.6 5.3L32 8l-5.4 1.7L25 15l-1.6-5.3L18 8l5.4-1.7Z" fill="var(--badge-tone)"/>
            </g>
            <g v-else-if="tab.id === 'routes'">
              <path d="M5 28v-7c0-8 16-3 16-12V4m-5 5 5-5 5 5M5 19V9m-4 4 4-4 4 4" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
              <path d="m22 15 2.5 5.5L30 23l-5.5 2.5L22 31l-2.5-5.5L14 23l5.5-2.5Z" fill="var(--badge-tone)"/>
            </g>
            <g v-else-if="tab.id === 'variables'">
              <path d="m1 9 14-7 14 7-14 7Zm1 4 13 6 13-6v4l-13 6-13-6Zm0 7 13 6 13-6v4l-13 6-13-6Z" fill="currentColor"/>
              <path d="m24 3 8 8h-5v9h-6v-9h-5Z" fill="var(--badge-tone)" stroke="var(--badge-shadow)" stroke-width="1.6"/>
            </g>
          </svg>
          <span>{{ tab.label }}</span>
          <b v-if="tab.count">{{ tab.count }}</b>
          <svg class="bpm-fold-mark" viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="m1 6 5-4 5 4" />
          </svg>
        </button>
      </nav>
      <div v-show="logPage" id="bpm-log-sheet" class="bpm-sheet" @click.self="logPage = null">
        <p
          v-if="logPage === 'routes' && choiceNotice?.kind === 'success'"
          :key="selectedChoiceOptionKey"
          class="route-receipt"
          role="status"
          @animationend.self="choiceNotice = null"
        >
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true">
            <path d="m12 1 11 11-11 11L1 12Zm-5 11 3.5 3.5 6.5-7" />
          </svg>
          {{ choiceNotice.text }}
        </p>
        <section v-if="logPage === 'events'" class="bpm-parallel" aria-label="并行事件" data-panel-scroll @pointerdown="beginMousePan">
          <EventFeed :rows="eventRows" />
        </section>
        <section
          v-if="logPage === 'routes'"
          class="bpm-logbook bpm-routes" aria-label="行动路线" data-panel-scroll @pointerdown="beginMousePan"
        >
          <RouteBriefing
            v-if="context.choice_analysis"
            :text="context.choice_analysis"
            :foldable="hasChoiceOptions"
          />
          <div v-if="hasChoiceOptions" class="bpm-route-list route-track">
            <RouteChoice
              v-for="entry in choiceOptionPartition.regular"
              :key="entry.key"
              class="bpm-route"
              :entry="entry"
              :chosen="selectedChoiceOptionKey === entry.key"
              @click="handleChoiceOptionClick(entry)"
            />
            <RouteChoice
              v-if="choiceOptionPartition.sexBattle"
              class="challenge-route"
              duel
              :entry="choiceOptionPartition.sexBattle"
              :pending="isLaunchingChoiceBattle"
              :chosen="selectedChoiceOptionKey === choiceOptionPartition.sexBattle.key"
              @pointerenter="!choiceOptionPartition.sexBattle.duelLock && prewarmBattleEntrance()"
              @focus="prewarmBattleEntrance"
              @click="handleSexBattleChoiceClick(choiceOptionPartition.sexBattle)"
            />
          </div>
          <p v-if="choiceNotice && choiceNotice.kind !== 'success'" role="status">{{ choiceNotice.text }}</p>
        </section>
        <section
          v-if="logPage === 'variables' && jsonPatchPanel"
          class="bpm-logbook bpm-variables" aria-label="变量更新" data-panel-scroll @pointerdown="beginMousePan"
        >
          <div class="bpm-changes">
            <button
              v-if="jsonPatchPanel.operations.length"
              class="bpm-key"
              type="button"
              :disabled="jsonPatchAudit.status === 'checking'"
              @click="handleJsonPatchAuditClick"
            >
              {{ jsonPatchAudit.status === 'checking' ? '校对中…' : '校对变量' }}
            </button>
            <article v-for="op in jsonPatchPanel.operations" :key="op.index" class="bpm-change" :class="'is-' + op.tone">
              <span class="bpm-op">{{ op.opLabel }}</span>
              <div>
                <small>{{ op.pathTrail }}</small
                ><strong>{{ op.title }}</strong
                ><span>{{ op.valuePrefix }} {{ op.valueText ?? op.emptyValueText }}</span>
              </div>
            </article>
            <p v-if="jsonPatchAudit.summary" role="status">{{ jsonPatchAudit.summary }}</p>
            <ul v-if="jsonPatchAudit.items.length">
              <li v-for="item in jsonPatchAudit.items" :key="item.index">
                <b>{{ item.label }}</b> {{ item.message }}
              </li>
            </ul>
            <details :open="!jsonPatchPanel.operations.length">
              <summary>查看原始补丁</summary>
              <pre>{{ context.json_patch_blocks.at(-1) }}</pre>
            </details>
          </div>
        </section>
        <i v-if="logPage" :key="logPage" class="bpm-fold-edge" :style="{ '--join': logJoin }" aria-hidden="true" />
      </div>
    </div>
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
</template>

<script setup lang="ts">
import '../fullscreen/fullscreen-workspace.css';
import { prewarmBattleEntrance } from '../map/shared-three-loader';
import { scheduleIdleCompactDataPrewarm } from '../engine/prewarm';
import SkyHeader from '../stage/SkyHeader.vue';
import TidePassage from '../stage/TidePassage.vue';
import SkyLight from '../stage/SkyLight.vue';
import EventFeed from '../stage/EventFeed.vue';
import RouteChoice from './RouteChoice.vue';
import RouteBriefing from './RouteBriefing.vue';
import './rail-font.css';
import '../styles/mobile-embed.css';
import { beginMousePan } from './reader-pan';
import { findPanelSources, hidePanelSources } from '../modules/panel-sources';
import { computed, inject, onBeforeUnmount, onMounted, nextTick, ref, shallowRef, watch } from 'vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { useNarrativeFullscreenMode } from '../fullscreen/fullscreen-mode';
import { setFloatingPhoneSuppressed } from '../phone/runtime';
import { hideInlineCombat, showInlineCombat, useInlineCombat } from '../battle/inline-session';
import { restoreFocus } from '../desktop/overlay-focus';
import { runWithSuppressedMessageMutation } from '../engine/renderer-host';
import { defineSyncedAsyncComponent } from '../engine/style-sync';
import type { NarrativeChatAvatarCandidate, NarrativeTranscript } from '../engine/narrative-chat';
import { CrowdPortrait } from '../vector/crowd-portrait';

function notifyAsyncModuleLoadFailed(label: string) {
  showTavernNotice(`${label}暂时无法打开，如果刚刚更新过界面，请刷新酒馆页面后再试。`, `${label}加载失败`, 'error');
}

const CampusMapDialog = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "campus-map" */ '../map/CampusMapDialog.vue'),
  {
    label: '校园地图',
    fallbackClass: 'amami-campus-map-portal',
    onError: () => {
      isCampusMapOpen.value = false;
      notifyAsyncModuleLoadFailed('校园地图');
    },
  },
);
const TalentStarView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "talent-star" */ '../talent/TalentStarView.vue'),
  {
    label: '天赋星盘',
    fallbackClass: 'amami-talent-portal',
    onError: () => {
      isTalentOpen.value = false;
      notifyAsyncModuleLoadFailed('天赋星盘');
    },
  },
);
const InlineBattleView = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "inline-battle" */ '../battle/InlineBattleView.vue'),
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
const ShittimBattlePanel = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "shittim-panel" */ '../modules/ShittimBattlePanel.vue'),
  {
    label: '什亭之匣',
    fallbackClass: 'bpm-cover',
    onError: () => {
      isShittimOpen.value = false;
      notifyAsyncModuleLoadFailed('什亭之匣');
    },
  },
);
const MobileQuickOverviewDrawer = defineSyncedAsyncComponent(() => import('./MobileQuickOverviewDrawer.vue'));
const PassageTicket = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gal-passage-ticket" */ '../stage/PassageTicket.vue'),
);
const TraceNotebook = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "trace-notebook" */ '../stage/TraceNotebook.vue'),
);
const PortraitGallery = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "portrait-gallery" */ '../stage/PortraitGallery.vue'),
);
const KisaragiBankPage = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "kisaragi-bank" */ '../bank/KisaragiBankPage.vue'),
  { label: '如月银行' },
);
const Gyaru24Page = defineSyncedAsyncComponent(
  () => import(/* webpackChunkName: "gyaru24-shop" */ '../shop/Gyaru24Page.vue'),
  { label: '辣妹24' },
);

import { stripDialogueMapBlocks } from '../engine/dialogue-map';
import { cleanTextKeepingTucao } from '../engine/tucao-cameo';
import { konataCameo, resolveCameoAvatarCandidates } from '../modules/cameo-profile';
import CameoStandee from '../modules/CameoStandee.vue';
import { readDisplayDialogue } from '../engine/display-dialogue';
import { matchesUserIdentityName } from '../engine/user-identity';
import { getRelationshipAvatarUrl } from '../assets/relationship-avatar';
import { readPlayerIdentityId } from '../identity/selection';
import { resolveIdentityPortraitProfile } from '../identity/presentation';
import { readUserPortraitGender, readUserRoleName } from '../engine/tavern-variable-runtime';
import { startConfiguredSexBattle, startManualSexBattle } from '../engine/sex-battle-runtime';
const NarrativeBubbleThread = defineSyncedAsyncComponent(async () => {
  const thread = await import(/* webpackChunkName: "bubble-chat" */ '../modules/NarrativeBubbleThread.vue');
  // Shared chunk completion would otherwise mount three long transcripts in one task.
  if ((chatHistory.value?.paragraphs.length ?? 0) > 24 && context.message_id < getLastMessageId()) {
    await new Promise<void>(resume => window.parent.setTimeout(resume, 0));
  }
  return thread;
});
import { cameoPortrait, createPortraitSwitch, updatePortraitOwners, type StagePortrait } from '../engine/portrait-switch';
import { DialoguePortrait, dialoguePortraitUrl } from '../stage/DialoguePortrait';
import { useNarrativeViewMode } from '../modules/narrative-view-mode';
import {
  getFullbodyPortraitUrl,
  resolveFullbodyPortraitDisplayName,
  resolveFullbodyPortraitProfile,
  resolveUserPortraitProfile,
} from '../portrait-registry';
import type { FullbodyPortraitProfile } from '../portrait-registry';
import type { ContentRendererContext } from '../types/content-renderer';
import type { DialogueSegment } from '../types/narrative';
import {
  parseJsonPatchPanel,
  partitionChoiceOptions,
  partitionRelationshipContacts,
  type ChoiceOptionEntry,
} from '../desktop/panel-runtime';
import { useJsonPatchAudit } from '../desktop/use-jsonpatch-audit';
import {
  createRelationshipContact,
  readPresentRelationshipNames,
  groupContactsByFaction,
  readRelationshipSystemView,
  resolveRelationshipAvatarUrl,
  resolveRelationshipProfile,
  showTavernNotice,
  writeTextToTavernInput,
  focusTavernInput,
} from './relationship-runtime';
import type { RelationshipContact } from './relationship-runtime';
import { readMobileStageSceneView } from './scene-runtime';
import { useStageBackground } from '../modules/use-stage-background';

type BattleLaunchNotice = {
  kind: 'success' | 'warning' | 'error';
  text: string;
};

type ChoiceNotice = {
  kind: 'success' | 'warning' | 'error';
  text: string;
};

type TavernRuntime = typeof globalThis & {
  SillyTavern?: {
    name1?: string;
    name2?: string;
  };
  substitudeMacros?: (text: string) => string;
};

const injectedContext = inject<ContentRendererContext>('content_renderer_context');
if (injectedContext === undefined) {
  throw Error('[content-chat-renderer] missing content renderer context');
}
const context: ContentRendererContext = injectedContext;

const runtime = globalThis as TavernRuntime;
const inlineCombat = useInlineCombat(computed(() => context.message_id));
const USER_FULLBODY_PORTRAITS = {
  male: getFullbodyPortraitUrl('男主_黑西装校服_普通学生.png'),
  female: getFullbodyPortraitUrl('女主.png'),
};
const rootElement = ref<HTMLElement | null>(null);
const mapFrameElement = ref<HTMLElement | null>(null);
const currentIndex = ref(0);
const { narrativeViewMode, toggleNarrativeViewMode } = useNarrativeViewMode();
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const { enterFullscreen, isFullscreenMode } = useNarrativeFullscreenMode();
// 全屏模式下由全屏工作台独占战斗实例，避免后台楼层卡片抢占开场演出并重复加载战斗页。
const floorBattle = computed<typeof inlineCombat.value>(() =>
  inlineCombat.value?.opened && !isFullscreenMode.value ? inlineCombat.value : undefined,
);
type LogPage = 'events' | 'routes' | 'variables';
const logPage = ref<LogPage | null>(null);
const extraPage = ref<'overview' | 'bank' | 'shop' | null>(null);
const gallery = ref<{ src: string; name: string; line: DialogueSegment | null } | null>(null);
let swiped = false;
let touchStart: Touch | null = null;
const isShittimOpen = ref(false);
const isThinkingPageOpen = ref(false);
const isCampusMapOpen = ref(false);
const isTalentOpen = ref(false);
const campusMapReturnFocus = ref<HTMLElement | null>(null);
const campusMapOrigin = ref<[number, number] | null>(null);
const talentReturnFocus = ref<HTMLElement | null>(null);
const selectedRelationshipContact = shallowRef<RelationshipContact | null>(null);
const isStartingBattle = ref(false);
const battleLaunchNotice = ref<BattleLaunchNotice | null>(null);
const selectedChoiceOptionKey = ref<string | null>(null);
const choiceNotice = ref<ChoiceNotice | null>(null);
const isLaunchingChoiceBattle = ref(false);
let keyboardWindow: Window | null = null;

const userAlias = computed(() =>
  firstResolvedName([safeSubstituteMacros('{{user}}'), runtime.SillyTavern?.name1, '你']),
);
const userRoleName = computed(() => readUserRoleName(context.message_id, context.variable_revision ?? 0));
const userPortraitGender = computed(() => readUserPortraitGender(context.message_id, context.variable_revision ?? 0));
const userChatSpeakerName = computed(() => userRoleName.value ?? userAlias.value);
const userChatProfile = computed(() => {
  const identity = readPlayerIdentityId(context.message_id, context.variable_revision ?? 0);
  return identity === null
    ? resolveUserPortraitProfile(userChatSpeakerName.value)
    : resolveIdentityPortraitProfile(identity);
});
const userChatPortraitUrl = computed(
  () => userChatProfile.value?.portraitUrl ?? USER_FULLBODY_PORTRAITS[userPortraitGender.value],
);
const fallbackNpcName = computed(() =>
  resolveFullbodyPortraitDisplayName(
    firstResolvedName([safeSubstituteMacros('{{char}}'), runtime.SillyTavern?.name2, '角色']),
  ),
);
const mobileStageScene = computed(() => readMobileStageSceneView(context.message_id, context.variable_revision ?? 0));
const stageTimeLabel = computed(() => mobileStageScene.value.timeLabel);
const stageLocationLabel = computed(() => mobileStageScene.value.locationLabel);
const { stageSceneBackgroundUrl, handleSceneBackgroundError: handleStageSceneBackgroundError } =
  useStageBackground(mobileStageScene);
const contentText = computed(() =>
  cleanTextKeepingTucao(safeSubstituteMacros(context.content ?? ''), stripHiddenBlocks),
);
const thinkingContent = computed(() => (context.thinking_content ?? '').trim());
const hasThinkingContent = computed(() => thinkingContent.value.length > 0);
const isOverlayOpen = computed(
  () =>
    isShittimOpen.value ||
    isThinkingPageOpen.value ||
    isCampusMapOpen.value ||
    isTalentOpen.value ||
    Boolean(logPage.value || extraPage.value || gallery.value || inlineCombat.value?.visible),
);
const overlayOwner = Symbol('mobile-overlay');
watch(isOverlayOpen, open => setFloatingPhoneSuppressed(open, overlayOwner), { immediate: true });
const allChoiceOptions = computed(() => context.choice_options ?? []);
const choiceOptionPartition = computed(() => partitionChoiceOptions(allChoiceOptions.value, context));
const hasChoiceOptions = computed(() => allChoiceOptions.value.length > 0);
const jsonPatchPanel = computed(() => parseJsonPatchPanel(context.json_patch_blocks?.at(-1)));
const { jsonPatchAudit, handleJsonPatchAuditClick } = useJsonPatchAudit(context, jsonPatchPanel);
const logTabs = computed(() => {
  const tabs: { id: LogPage; label: string; count: number }[] = [];
  if (context.parallel_events.length) tabs.push({ id: 'events', label: '并行事件', count: context.parallel_events.length });
  if (hasChoiceOptions.value || context.choice_analysis) tabs.push({ id: 'routes', label: '行动路线', count: allChoiceOptions.value.length });
  if (jsonPatchPanel.value) tabs.push({ id: 'variables', label: '变量更新', count: jsonPatchPanel.value.operations.length });
  return tabs;
});
const logJoin = computed(() => {
  const index = logTabs.value.findIndex(tab => tab.id === logPage.value);
  return (index + .5) / logTabs.value.length * 100 + '%';
});
watch(logTabs, tabs => {
  if (!tabs.some(tab => tab.id === logPage.value)) logPage.value = null;
});
watch(logPage, () => { choiceNotice.value = null; });

const splitResult = computed(() => readDisplayDialogue(context, {
  content: contentText.value,
  fallbackNpc: fallbackNpcName.value,
  role: userRoleName.value,
  alias: userAlias.value,
  systemName: runtime.SillyTavern?.name1,
}));
const segments = computed(() => splitResult.value.segments);
const currentSegment = computed(() => segments.value[currentIndex.value] ?? null);
const isAtEnd = computed(() => segments.value.length > 0 && currentIndex.value >= segments.value.length - 1);
const npcChatSpeakers = new Map<string, ReturnType<typeof describeChatSpeaker>>();
const playerChatSpeaker = computed(() => describeChatSpeaker(userChatSpeakerName.value, true));
const transcript = computed<NarrativeTranscript>(() => ({
  paragraphs: splitResult.value.chatParagraphs,
  resolveSpeakerName: segment => chatSpeaker(segment).name,
  resolveAffiliation: segment => chatSpeaker(segment).affiliation,
  resolveAvatarCandidates: resolveMobileChatAvatarCandidates,
}));
// Keep only a previously opened transcript for this floor. Fullscreen owns its own reader.
const chatHistory = computed<NarrativeTranscript | undefined>(previous => {
  if (narrativeViewMode.value === 'chat') return transcript.value;
  return previous && !isFullscreenMode.value && previous === transcript.value ? previous : undefined;
});

const relationshipSystemView = computed(() =>
  readRelationshipSystemView(context.message_id, context.variable_revision ?? 0),
);
const presentCount = computed(() => readPresentRelationshipNames(context.message_id, context.variable_revision ?? 0).length);
const relationshipContacts = computed(() => partitionRelationshipContacts(relationshipSystemView.value, createRelationshipContact));
const presentRelationshipContacts = computed(() => relationshipContacts.value.present);
const contactFactions = computed(() => groupContactsByFaction(relationshipContacts.value.known));
const eventRows = computed(() => context.parallel_events.map(event => {
  const profile = resolveRelationshipProfile(event.character);
  return {
    ...event,
    avatarUrl: resolveRelationshipAvatarUrl(event.character) || profile?.portraitUrl,
    affiliation: compactAffiliation(profile?.affiliation),
  };
}));

function npcStagePortrait(name: string): StagePortrait {
  const profile = resolveCharacterProfile(name);
  return { src: dialoguePortraitUrl(profile, name) ?? null, fallbackUrl: profile?.portraitUrl, label: profile?.displayName ?? name,
    affiliation: compactAffiliation(profile?.affiliation) };
}

const portraitOwners = computed(() => {
  const portraits = new Map<string, StagePortrait>();
  return updatePortraitOwners(segments.value, segment => {
    const name = resolveNpcSpeakerFromSegment(segment);
    if (name === null) return null;
    let portrait = portraits.get(name);
    if (!portrait) {
      portrait = npcStagePortrait(name);
      portraits.set(name, portrait);
    }
    return portrait;
  });
});
const fallbackPortrait = computed(() => npcStagePortrait(fallbackNpcName.value));
const userPortrait = computed<StagePortrait>(() => ({
  src: userChatPortraitUrl.value, label: userChatSpeakerName.value,
  affiliation: compactAffiliation(userChatProfile.value?.affiliation),
}));

function portraitAt(index: number) {
  const segment = segments.value[index];
  if (segment?.presentation === 'cameo') return cameoPortrait;
  if (segment?.kind === 'user' && userPortrait.value.src) return userPortrait.value;
  return portraitOwners.value[index] ?? fallbackPortrait.value;
}

const currentPortrait = computed(() => portraitAt(currentIndex.value));
const { visible: visiblePortrait, layers, unavailable } = createPortraitSwitch(
  () => narrativeViewMode.value === 'gal' ? currentPortrait.value : null,
  () => narrativeViewMode.value === 'gal' ? portraitAt(isAtEnd.value ? 0 : currentIndex.value + 1) : null,
);
const subjectLayers = computed(() => layers.value.filter(layer => !layer.cameo));
const cameoLayer = computed(() => layers.value.find(layer => layer.cameo));
const displayName = computed(() => (visiblePortrait.value ?? currentPortrait.value).label);
const displayAffiliation = computed(() => (visiblePortrait.value ?? currentPortrait.value).affiliation);

function openGallery(event: MouseEvent) {
  if (event.detail === 0) swiped = false;
  const portrait = visiblePortrait.value;
  if (portrait && !swiped) gallery.value = {
    src: portrait.url, name: portrait.label,
    line: portrait.label === activeSpeakerName.value ? currentSegment.value : null,
  };
}

const activeSpeakerName = computed(() => {
  const segment = currentSegment.value;
  if (segment?.presentation === 'cameo') return konataCameo.name;
  if (segment === null || segment.kind === 'narration') {
    return '旁白';
  }

  if (segment.kind === 'user') {
    return userChatSpeakerName.value;
  }

  return resolveFullbodyPortraitDisplayName(normalizeVisibleSpeaker(segment.speaker) ?? currentPortrait.value.label);
});

const activeSpeakerAffiliation = computed(() => {
  const segment = currentSegment.value;
  if (segment?.presentation === 'cameo') return '';
  if (segment === null || segment.kind === 'narration') {
    return null;
  }

  if (segment.kind === 'user') {
    return compactAffiliation(userChatProfile.value?.affiliation);
  }

  return compactAffiliation(resolveCharacterProfile(activeSpeakerName.value)?.affiliation);
});

function passageLabel(segment: DialogueSegment) {
  return segment.kind === 'narration' ? '旁白' : chatSpeaker(segment).name;
}
function passageAvatar(segment: DialogueSegment) {
  return resolveMobileChatAvatarCandidates(segment)[0]?.url ?? null;
}

watch(
  () => splitResult.value.sourceContentHash,
  () => {
    npcChatSpeakers.clear();
    currentIndex.value = Math.min(currentIndex.value, Math.max(segments.value.length - 1, 0));
  },
);


watch(
  stageLocationLabel,
  locationLabel => {
    context.set_variable_refresh_needed?.(locationLabel === '地点未同步');
  },
  { immediate: true },
);

watch(
  () => context.message_id,
  () => {
    isShittimOpen.value = false;
    isThinkingPageOpen.value = false;
    selectedRelationshipContact.value = null;
    battleLaunchNotice.value = null;
    selectedChoiceOptionKey.value = null;
    choiceNotice.value = null;
    isLaunchingChoiceBattle.value = false;
    logPage.value = null;
    extraPage.value = null;
    gallery.value = null;
  },
);


// 页签在阅读器内绘制；酒馆原标签只随楼层和可用内容变化，不随开合重复挂载。
watch(
  [rootElement, () => context.message_id, () => context.during_streaming, () => logTabs.value.map(tab => tab.id).join()],
  ([root], _, onCleanup) => {
    const message = root?.ownerDocument.defaultView?.frameElement?.closest<HTMLElement>('.mes_text');
    if (!message || !logTabs.value.length) return;
    const sources = new Set<HTMLElement>();
    for (const { id } of logTabs.value) {
      if (id === 'events') {
        for (const tag of message.querySelectorAll<HTMLElement>('parallel, parallel_events')) {
          if (!tag.closest('[data-baipo-content-renderer-hidden], .TH-render')) sources.add(tag);
        }
      } else {
        for (const el of findPanelSources(message, context, id === 'routes' ? 'choices' : 'variables')) sources.add(el);
      }
    }
    const restore = runWithSuppressedMessageMutation(message, () => hidePanelSources(message, sources));
    onCleanup(() => runWithSuppressedMessageMutation(message, restore));
  },
  { flush: 'post' },
);

onMounted(() => {
  scheduleIdleCompactDataPrewarm();
  keyboardWindow = rootElement.value?.ownerDocument.defaultView ?? null;
  keyboardWindow?.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  setFloatingPhoneSuppressed(false, overlayOwner);
  keyboardWindow?.removeEventListener('keydown', handleKeydown);
  keyboardWindow = null;
});

let directDossier = false;
function openPresentDossier(contact: RelationshipContact) {
  openShittimDrawer();
  directDossier = true;
  openRelationshipContact(contact);
}

function openShittimDrawer() {
  directDossier = false;
  if (isShittimOpen.value) {
    closeShittimDrawer();
    return;
  }

  isThinkingPageOpen.value = false;
  isShittimOpen.value = true;
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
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
  campusMapReturnFocus.value = event.currentTarget as HTMLElement | null;
  campusMapOrigin.value = resolveMapLaunchOrigin(event, mapFrameElement.value);
  isCampusMapOpen.value = true;
}

function closeCampusMap(focusInput = false) {
  isCampusMapOpen.value = false;
  if (focusInput) {
    extraPage.value = null;
    nextTick(focusTavernInput);
  } else restoreFocus(campusMapReturnFocus.value);
  campusMapReturnFocus.value = null;
}

function openTalentStar(event: MouseEvent) {
  talentReturnFocus.value = event.currentTarget as HTMLElement | null;
  isTalentOpen.value = true;
}

function closeTalentStar() {
  isTalentOpen.value = false;
  restoreFocus(talentReturnFocus.value);
  talentReturnFocus.value = null;
}

function closeShittimDrawer() {
  isShittimOpen.value = false;
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
}

function openThinkingPage() {
  closeShittimDrawer();
  isThinkingPageOpen.value = true;
}

function closeThinkingPage() {
  isThinkingPageOpen.value = false;
}

function openRelationshipContact(contact: RelationshipContact) {
  selectedRelationshipContact.value = contact;
  battleLaunchNotice.value = null;
}

function closeRelationshipContact() {
  if (directDossier) return closeShittimDrawer();
  selectedRelationshipContact.value = null;
  battleLaunchNotice.value = null;
}

async function startSelectedRelationshipBattle(challengeNote?: string) {
  const contact = selectedRelationshipContact.value;
  if (contact === null || isStartingBattle.value) return;

  isStartingBattle.value = true;
  battleLaunchNotice.value = null;

  try {
    const enemyName = await startManualSexBattle(context.message_id, contact.name, challengeNote);
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
    closeShittimDrawer();
    resumeBattle();
  } catch (error) {
    console.error('[正文前端·手机] 发起性斗失败:', error);
    const message = error instanceof Error ? error.message : '未能打开战斗页面。';
    battleLaunchNotice.value = { kind: 'error', text: message };
    showTavernNotice(message, '发起性斗失败', 'error');
  } finally {
    isStartingBattle.value = false;
  }
}

function resumeBattle() {
  logPage.value = null;
  extraPage.value = null;
  gallery.value = null;
  closeShittimDrawer();
  isThinkingPageOpen.value = false;
  isCampusMapOpen.value = false;
  isTalentOpen.value = false;
  showInlineCombat(context.message_id);
}

function handleChoiceOptionClick(entry: ChoiceOptionEntry) {
  const { option } = entry;
  const optionText = option.text.trim();
  if (optionText.length === 0) {
    return;
  }

  selectedChoiceOptionKey.value = entry.key;
  if (writeTextToTavernInput(optionText, 'append')) {
    choiceNotice.value = { kind: 'success', text: `已将选项 ${option.label} 追加到输入框。` };
    return;
  }

  choiceNotice.value = { kind: 'warning', text: '没有找到酒馆输入框，选项暂未填入。' };
  showTavernNotice('未找到酒馆输入框，无法填入选项。', '选项填入失败', 'warning');
}

async function handleSexBattleChoiceClick(entry: ChoiceOptionEntry) {
  if (isLaunchingChoiceBattle.value) {
    return;
  }

  selectedChoiceOptionKey.value = entry.key;
  choiceNotice.value = null;
  isLaunchingChoiceBattle.value = true;

  try {
    const enemyName = await startConfiguredSexBattle(context.message_id, entry.option.text);
    resumeBattle();
    choiceNotice.value = { kind: 'success', text: `已向 ${enemyName} 发起性斗。` };
    showTavernNotice(`已向 ${enemyName} 发起性斗。`, '发起性斗', 'success');
  } catch (error) {
    console.error('[正文前端·手机] 启动已配置性斗失败:', error);
    const message = error instanceof Error ? error.message : '未能打开战斗页面。';
    choiceNotice.value = { kind: 'error', text: message };
    showTavernNotice(message, '发起性斗失败', 'error');
  } finally {
    isLaunchingChoiceBattle.value = false;
  }
}

function advanceNarrative() {
  if (segments.value.length === 0) {
    return;
  }

  currentIndex.value = isAtEnd.value ? 0 : currentIndex.value + 1;
}

function retreatNarrative() {
  if (currentIndex.value > 0) {
    currentIndex.value -= 1;
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (inlineCombat.value?.visible) return;
  if (event.key === 'Escape' && logPage.value) {
    event.preventDefault();
    logPage.value = null;
    return;
  }
  if (event.key === 'Escape' && gallery.value) {
    gallery.value = null;
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape' && isThinkingPageOpen.value) {
    event.preventDefault();
    closeThinkingPage();
    return;
  }

  if (event.key === 'Escape' && isShittimOpen.value) {
    event.preventDefault();
    if (selectedRelationshipContact.value !== null) {
      closeRelationshipContact();
    } else {
      closeShittimDrawer();
    }
    return;
  }

  if (event.key === 'Escape' && extraPage.value && !isTalentOpen.value && !isCampusMapOpen.value && !event.defaultPrevented) {
    extraPage.value = extraPage.value === 'overview' ? null : 'overview';
    event.preventDefault();
    return;
  }

  const target = event.target as HTMLElement | null;
  if (target !== null && target.closest('button, input, textarea, select, a, [contenteditable="true"]') !== null) {
    return;
  }

  if (isOverlayOpen.value || isTalentOpen.value) {
    return;
  }

  if (narrativeViewMode.value !== 'gal') {
    return;
  }

  if (event.key === 'ArrowRight' || event.key === ' ') {
    event.preventDefault();
    advanceNarrative();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    retreatNarrative();
  }
}

function handleTouchStart(event: TouchEvent) {
  swiped = false;
  touchStart = event.touches.length === 1 ? event.touches[0] : null;
}

function trackReadingDirection(event: TouchEvent) {
  if (!touchStart) return;
  const finger = event.touches[0];
  const dy = Math.abs(finger.clientY - touchStart.clientY);
  if (event.touches.length !== 1 || (dy > 8 && dy > Math.abs(finger.clientX - touchStart.clientX))) {
    touchStart = null;
    swiped = true;
  }
}

function handleTouchEnd(event: TouchEvent) {
  const start = touchStart;
  const end = event.changedTouches[0];
  touchStart = null;
  if (!start || !end || end.identifier !== start.identifier || event.touches.length) return;
  const distance = end.clientX - start.clientX;
  if (Math.abs(distance) < 48 || Math.abs(distance) <= Math.abs(end.clientY - start.clientY) * 1.35) return;

  swiped = true;
  if (distance < 0) {
    advanceNarrative();
  } else {
    retreatNarrative();
  }
}

function resolveNpcSpeakerFromSegment(segment: DialogueSegment | null | undefined) {
  if (segment === null || segment === undefined || segment.presentation === 'cameo') {
    return null;
  }

  if (segment.focusSpeaker !== null && segment.focusSpeaker !== undefined && !isUserSpeaker(segment.focusSpeaker)) {
    return segment.focusSpeaker;
  }

  if (segment.kind === 'npc' && segment.speaker !== null && !isUserSpeaker(segment.speaker)) {
    return segment.speaker;
  }

  return null;
}

function isUserSpeaker(speaker: string) {
  return (
    ['{{user}}', '你', '我'].includes(speaker.trim()) || matchesUserIdentityName(speaker, userChatSpeakerName.value)
  );
}

function chatSpeaker(segment: DialogueSegment) {
  if (segment.kind === 'user') return playerChatSpeaker.value;
  const key = normalizeVisibleSpeaker(segment.speaker) ?? resolveNpcSpeakerFromSegment(segment) ?? fallbackNpcName.value;
  let speaker = npcChatSpeakers.get(key);
  if (!speaker) {
    speaker = describeChatSpeaker(resolveFullbodyPortraitDisplayName(key));
    npcChatSpeakers.set(key, speaker);
  }
  return speaker;
}

function describeChatSpeaker(name: string, player = false) {
  const profile = player ? userChatProfile.value : resolveCharacterProfile(name);
  const avatar = player ? getRelationshipAvatarUrl(profile) : resolveRelationshipAvatarUrl(name);
  const portrait = player ? userChatPortraitUrl.value : profile?.portraitUrl;
  const candidates: NarrativeChatAvatarCandidate[] = [];
  if (avatar) candidates.push({ url: avatar, kind: 'avatar' });
  if (portrait) candidates.push({ url: portrait, kind: 'portrait' });
  return { name, affiliation: compactAffiliation(profile?.affiliation), candidates };
}

function resolveMobileChatAvatarCandidates(segment: DialogueSegment) {
  return segment.presentation === 'cameo' ? resolveCameoAvatarCandidates() : chatSpeaker(segment).candidates;
}

function resolveCharacterProfile(speaker: string): FullbodyPortraitProfile | null {
  return resolveFullbodyPortraitProfile(speaker);
}

function safeSubstituteMacros(text: string) {
  try {
    return runtime.substitudeMacros?.(text) ?? text;
  } catch {
    return text;
  }
}

function firstResolvedName(values: Array<string | null | undefined>) {
  return uniqueNonEmpty(values).find(value => !value.includes('{{') && !value.includes('}}')) ?? '角色';
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map(value => value?.trim() ?? '').filter(value => value.length > 0)));
}

function normalizeVisibleSpeaker(value: string | null | undefined) {
  const normalized = value?.trim() ?? '';
  if (normalized.length === 0 || normalized === '{{user}}' || normalized === '我' || normalized === '你') {
    return null;
  }

  return normalized;
}

function compactAffiliation(value: string | null | undefined) {
  const normalized = value?.trim() ?? '';
  if (normalized.length === 0) {
    return null;
  }

  return normalized.split(/[→/]/)[0]?.trim() ?? normalized;
}

const HIDDEN_CONTENT_BLOCK_TAGS = new Set([
  'analysis',
  'draft',
  'generate_image',
  'image',
  'image_prompt',
  'img',
  'jsonpatch',
  'nai',
  'novelai',
  'option',
  'prompt',
  'prompts',
  'reasoning',
  'redacted_reasoning',
  'scratchpad',
  'sd',
  'stable_diffusion',
  'style',
  'sum',
  'think',
  'thinking',
  'updatevariable',
  'w2p',
]);

function stripKnownControlTagBlocks(text: string) {
  let result = text;
  let previous = '';
  const pairedTagPattern = /<([A-Za-z][\w:-]*)(?:\s+[^>]*)?>[\s\S]*?<\/\1>/gi;

  while (result !== previous) {
    previous = result;
    result = result.replace(pairedTagPattern, (match, tagName: string) =>
      HIDDEN_CONTENT_BLOCK_TAGS.has(tagName.toLowerCase()) ? '' : match,
    );
  }

  return result;
}

function stripHiddenBlocks(text: string) {
  const withoutKnownBlocks = stripKnownControlTagBlocks(
    stripDialogueMapBlocks(text)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n'),
  );

  return withoutKnownBlocks
    .replace(/<\?[\s\S]*?\?>/g, '')
    .replace(/<\/?[A-Za-z][\w:-]*(?:\s+[^<>]*)?\s*\/?>/g, tag => (/^<\/?RGB\s*>$/i.test(tag) ? tag : ''))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
</script>
