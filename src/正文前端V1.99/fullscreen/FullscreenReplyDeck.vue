<template>
  <footer ref="deck" v-show="!compact || !stageOverlayActive" class="bp-fs-reply-deck" :class="{ 'has-choices': showChoiceTray && !folded }"
    :style="compact ? { '--bp-tray-height': (isCompactChoiceDrawerOpen ? trayHeight + 6 : 0) + 'px' } : undefined">
    <svg class="bp-station-surf" viewBox="0 0 1040 286" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M0 0H1040V286H0Z" fill="var(--dock-water)"/>
      <path d="M-80 14Q617 318 1054-4H0Z" fill="var(--dock-wave)" />
      <path d="M5 186Q840 216 1040 11V0H0Z" fill="var(--dock-foam)" opacity=".32"/>
      <path d="M-71 46Q521 328 1135-16M0 267Q700 132 1090 206" stroke="#2cbbf8" stroke-opacity=".36"/>
      <path d="M0 19Q598 313 1080 25" stroke="#6dfaff" stroke-dasharray="72 18 2 3 23 8 36 91"/>
      <path d="M94 286Q621 276 1038 116L1040 286Z" fill="var(--dock-wave)" opacity=".43"/>
    </svg>
    <svg ref="flight" class="bp-reply-plane" aria-hidden="true" viewBox="0 0 65 41" fill="none">
      <path d="M1 15 63 3 42 37 26 24Z" fill="#103ab5"/>
      <path d="M0 10 64 0 45 32 28 20 17 30 20 18Z" fill="#fff077"/>
      <path d="M17 30 20 18 64 0 28 20Z" fill="#19b8fc"/>
    </svg>
    <Transition name="bp-fs-pop">
      <div v-if="isAnalysisOpen && choiceAnalysisText" class="bp-fs-analysis-popover">
        <div class="bp-fs-analysis-tools">
          <button
            type="button"
            class="bp-fs-analysis-close bp-schale-control"
            aria-label="收起选项分析"
            @click="isAnalysisOpen = false"
          >
            <SchaleKeycapPlate variant="azure" shape="pill" />
            <span>收起分析</span>
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
            </svg>
          </button>
        </div>
        <AronaChoiceAnalysis :text="choiceAnalysisText" />
      </div>
    </Transition>

    <div
      v-if="trayChoices && (!compact || isCompactChoiceDrawerOpen)"
      v-show="showChoiceTray && (compact || !folded)"
      ref="choiceTray"
      class="bp-fs-choice-tray"
      :class="{ 'has-sex-battle': trayChoices.battle !== null }"
      role="region"
      aria-label="行动路线选择"
    >
      <TacticalArmorPlate v-if="compact" :width="trayWidth" :height="trayHeight" kind="card" />
      <header v-if="compact" class="bp-fs-tray-head">
        <strong class="bp-schale-control"><SchaleKeycapPlate variant="steel" shape="pill" /><span>选择行动路线</span></strong>
        <button v-if="choiceAnalysisText" type="button" class="bp-fs-act-btn bp-schale-control" @click="isAnalysisOpen = !isAnalysisOpen">
          <SchaleKeycapPlate variant="arona" /><span>阿洛娜选项分析</span>
        </button>
        <button type="button" class="bp-fs-act-btn bp-schale-control" @click="closeCompactChoices">
          <SchaleKeycapPlate variant="steel" /><span>收起</span>
        </button>
      </header>
      <div v-if="trayChoices.regular.length > 0" class="bp-choice-options-grid bp-fs-choice-grid" :class="{ 'is-end-ready': isAtEnd }">
        <button
          v-for="entry in trayChoices.regular"
          :key="entry.key"
          type="button"
          :class="[
            'bp-choice-option-card',
            'bp-fs-route-card',
            `is-${entry.displayIndex % 2 === 0 ? 'arona' : 'plana'}`,
            { 'is-selected': hasDraft && selectedChoiceOptionKey === entry.key },
          ]"
          :aria-label="`选择 ${entry.option.label}：${entry.option.text}`"
          :aria-pressed="hasDraft && selectedChoiceOptionKey === entry.key"
          :title="entry.option.text"
          @click="handleSelectChoice(entry, $event)"
        >
          <ChoiceRoutePlate
            :tone="entry.displayIndex % 2 === 0 ? 'arona' : 'plana'"
            :selected="hasDraft && selectedChoiceOptionKey === entry.key"
          />
          <span class="bp-fs-choice-portrait-win" aria-hidden="true">
            <img
              class="bp-fs-choice-portrait-img"
              :class="`is-${entry.displayIndex % 2 === 0 ? 'arona' : 'plana'}`"
              :src="choiceChibiUrls[entry.displayIndex % 2]"
              alt=""
              decoding="async"
              loading="eager"
            />
          </span>
          <span class="bp-choice-option-copy">
            <span class="bp-choice-option-label">
              <svg viewBox="0 0 32 38" fill="none" preserveAspectRatio="none" aria-hidden="true">
                <path d="M7 2 32 0 25 36 0 38Z" fill="var(--stamp)"/>
              </svg>
              <span class="bp-choice-option-char">{{ entry.option.label }}</span>
            </span>
            <span class="bp-choice-option-text">{{ entry.option.text }}</span>
          </span>
        </button>
      </div>

      <div v-if="trayChoices.battle" class="bp-choice-sex-battle-panel bp-fs-sex-battle-col">
        <button
          type="button"
          :disabled="launchingSexBattle"
          :class="[
            'bp-choice-sex-battle-button',
            'bp-fs-sex-battle-btn',
            { 'is-selected': selectedChoiceOptionKey === trayChoices.battle.key },
          ]"
          :aria-label="`选择 E：${trayChoices.battle.option.text}`"
          :title="trayChoices.battle.option.text"
          @pointerenter="prewarmBattleEntrance"
          @focus="prewarmBattleEntrance"
          @click="emit('select-sex-battle', trayChoices.battle)"
        >
          <ChoiceRoutePlate
            tone="duel"
            :selected="selectedChoiceOptionKey === trayChoices.battle.key"
          />
          <span class="bp-choice-sex-battle-kicker">
            <b class="bp-fs-duel-tag">E</b>
          </span>
          <span class="bp-choice-sex-battle-title">
            <span>{{ launchingSexBattle ? '正在发起性斗…' : '发起性斗' }}</span>
          </span>
          <span class="bp-choice-sex-battle-text">{{ trayChoices.battle.option.text.replace(/^发起性斗[：:]\s*/, '') }}</span>
        </button>
      </div>
    </div>

    <!-- 场外工具条 -->
    <div v-if="!compact || moreOpen" ref="moreMenu" class="bp-fs-toolbar" :aria-label="compact ? '更多操作' : undefined">
      <TacticalArmorPlate v-if="compact" :width="menuWidth" :height="menuHeight" kind="card" />
      <div class="bp-fs-tool-cluster">
        <button v-if="!compact && showChoiceTray" type="button" class="bp-fs-act-btn bp-schale-control bp-tray-fold"
          :aria-expanded="!folded" :aria-label="folded ? '展开选项' : '收起选项'" @click="folded = !folded">
          <SchaleKeycapPlate variant="steel" />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path :d="folded ? 'm3 14 7-7 7 7M4 4h12' : 'm3 6 7 7 7-7M4 16h12'" />
          </svg>
          <span>{{ folded ? '展开选项' : '收起选项' }}</span>
        </button>
        <div v-if="workspace && workspace.floors.length > 0" class="bp-fs-floor-pills bp-schale-control" role="group" aria-label="楼层切换">
          <SchaleKeycapPlate variant="steel" shape="dock" />
          <div class="bp-fs-floor-scroll">
            <button
              v-for="floor in workspace.floors"
              :key="floor.messageId"
              type="button"
              class="bp-fs-seg-pill bp-schale-control"
              :class="{ 'is-active': floor.messageId === workspace.activeMessageId }"
              :aria-current="floor.messageId === workspace.activeMessageId ? 'step' : undefined"
              @click="workspace.selectFloor(floor.messageId)"
            >
              <SchaleKeycapPlate v-if="floor.messageId === workspace.activeMessageId" variant="azure" shape="pill" />
              <span>#{{ floor.floorNumber }}{{ floor.isLatest ? ' 最新' : '' }}</span>
            </button>
          </div>
        </div>

        <div
          v-if="activeFloor && activeFloor.swipeCount > 1"
          class="bp-fs-swipe-stepper bp-schale-control"
          role="group"
          aria-label="分支切换"
        >
          <SchaleKeycapPlate variant="steel" shape="keycap" />
          <button
            type="button"
            class="bp-fs-icon-step"
            :disabled="activeFloor.swipeIndex <= 0 || Boolean(workspace?.isGenerating)"
            aria-label="上一分支"
            @click="workspace?.switchSwipe(-1)"
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3.5 5.5 8 10 12.5" /></svg>
          </button>
          <span class="bp-fs-swipe-label">分支 {{ activeFloor.swipeIndex + 1 }}/{{ activeFloor.swipeCount }}</span>
          <button
            type="button"
            class="bp-fs-icon-step"
            :disabled="activeFloor.swipeIndex >= activeFloor.swipeCount - 1 || Boolean(workspace?.isGenerating)"
            aria-label="下一分支"
            @click="workspace?.switchSwipe(1)"
          >
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
          </button>
        </div>

        <button
          v-if="choiceAnalysisText"
          type="button"
          class="bp-fs-arona-btn bp-schale-control"
          :class="{ 'is-open': isAnalysisOpen }"
          :aria-expanded="isAnalysisOpen"
          @click="isAnalysisOpen = !isAnalysisOpen; moreOpen = false"
        >
          <SchaleKeycapPlate :variant="isAnalysisOpen ? 'azure' : 'arona'" shape="keycap" :active="isAnalysisOpen" />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3.2 8.7a7 7 0 0 1 11.1-4.4M16.8 11.3a7 7 0 0 1-11.1 4.4" stroke-width="1.1" opacity=".72" />
            <path d="M10 3.9c.9 3.8 2.3 5.2 6.1 6.1-3.8.9-5.2 2.3-6.1 6.1-.9-3.8-2.3-5.2-6.1-6.1 3.8-.9 5.2-2.3 6.1-6.1Z" fill="currentColor" fill-opacity=".16" />
            <circle cx="16.4" cy="5.2" r="1" fill="currentColor" stroke="none" />
          </svg>
          <span>选项分析</span>
        </button>

        <span v-if="workspace?.isGenerating" class="bp-fs-streaming-badge bp-schale-control" role="status">
          <SchaleKeycapPlate variant="arona" shape="pill" />
          <svg class="bp-fs-pulse-diamond" viewBox="0 0 8 8" aria-hidden="true"><path d="m4 0 4 4-4 4-4-4Z" fill="currentColor" /></svg>
          <span>正在续写剧情</span>
        </span>
      </div>

      <div class="bp-fs-tool-cluster is-right">
        <button
          type="button"
          class="bp-fs-act-btn bp-schale-control"
          :disabled="Boolean(workspace?.isGenerating)"
          @click="workspace?.triggerRegenerate()"
        >
          <SchaleKeycapPlate variant="steel" shape="keycap" />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M15.8 9.6A5.8 5.8 0 1 1 14 5.4M15.2 3.2v3.3h-3.3" />
          </svg>
          <span>重生成</span>
        </button>

        <button type="button" class="bp-fs-act-btn bp-schale-control" @click="isRawModalOpen = true">
          <SchaleKeycapPlate variant="steel" shape="keycap" />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M4 4.5h12v11H4ZM7 8h6M7 11.5h4.5" />
          </svg>
          <span>原文</span>
        </button>
      </div>
    </div>

    <!-- 本楼待触发 MomoTalk 邀约提示条：仅当有待发邀约时展示，支持一键撤回 -->
    <Transition name="bp-fs-pop">
      <div
        v-if="pendingInvitation && (!compact || (!isCompactChoiceDrawerOpen && !moreOpen))"
        class="bp-fs-invite-chip"
        role="status"
        aria-live="polite"
      >
        <svg class="bp-fs-invite-plate" viewBox="0 0 600 32" preserveAspectRatio="none" aria-hidden="true">
          <path
            class="bp-fs-invite-plate-bg"
            d="M8 1H592L599 8V24L592 31H8L1 24V8Z"
            vector-effect="non-scaling-stroke"
          />
          <path class="bp-fs-invite-plate-accent" d="M1 8L8 1H14L7 8V24L14 31H8L1 24Z" />
          <path
            class="bp-fs-invite-plate-stripes"
            d="M556 1L542 31M570 1L556 31"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <span class="bp-fs-invite-icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none">
            <rect x="2.5" y="4.2" width="15" height="11.6" rx="2.4" stroke="currentColor" stroke-width="1.6" />
            <path d="m3.8 5.8 6.2 4.6 6.2-4.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
            <path d="m16.2 1.8.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6Z" fill="currentColor" />
          </svg>
        </span>
        <span class="bp-fs-invite-tag">本楼将触发</span>
        <strong class="bp-fs-invite-title">
          {{ pendingInvitation.character }}<template v-if="pendingInvitation.seq"> · EP.{{ pendingInvitation.seq }}</template> · {{ pendingInvitation.title }}
        </strong>
        <span v-if="pendingInvitation.replyTag" class="bp-fs-invite-attitude">[{{ pendingInvitation.replyTag }}]</span>
        <button
          type="button"
          class="bp-fs-invite-cancel"
          title="撤回本楼邀约触发（不影响已输入的正文内容）"
          aria-label="撤回本楼邀约触发"
          @click="handleCancelPendingInvitation"
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          <span>撤回</span>
        </button>
      </div>
    </Transition>

    <!-- 主输入与发送栏 -->
    <div class="bp-fs-composer-row" :class="{ 'is-flashing': inputFlash }">
      <SchaleComposerFrame v-if="!compact" :active="isComposerFocused || inputFlash" />
      <button v-if="compact && showChoiceTray" type="button" class="bp-fs-route-key bp-schale-control"
        :aria-expanded="isCompactChoiceDrawerOpen" @click="toggleCompactChoices">
        <SchaleKeycapPlate variant="arona" shape="keycap" :active="isCompactChoiceDrawerOpen" />
        <svg v-if="!choiceAcknowledged" class="bp-fs-pulse-diamond" viewBox="0 0 12 12" aria-hidden="true"><path d="m6 0 1.4 4.6L12 6 7.4 7.4 6 12 4.6 7.4 0 6l4.6-1.4Z" fill="currentColor"/></svg>
        <span>路线</span><b>{{ choiceOptions.length }}{{ sexBattleChoiceEntry ? '+E' : '' }}</b>
      </button>
      <div class="bp-fs-input-box">
        <SchaleComposerFrame v-if="compact" :active="isComposerFocused || inputFlash" />
        <svg class="bp-fs-input-glyph" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m2.6 6.4 3.7 3.7-3.7 3.7m5.3-7.4 3.7 3.7-3.7 3.7m4.5.2h4" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" />
          <path d="m15.6 2 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z" fill="currentColor" />
        </svg>
        <textarea
          ref="composerTextarea"
          class="bp-fs-textarea"
          :rows="compact ? 1 : 2"
          aria-label="行动草稿"
          :placeholder="compact ? '输入行动…' : '输入行动，按 Ctrl + Enter 发送'"
          @input="onTextareaInput"
          @keydown="onTextareaKeydown"
          @focus="isComposerFocused = true"
          @blur="isComposerFocused = false"
        ></textarea>
        <button
          v-if="hasDraft"
          type="button"
          class="bp-fs-clear-btn bp-schale-control"
          title="清空输入草稿"
          aria-label="清空输入草稿"
          @click="clearDraft"
        >
          <SchaleKeycapPlate variant="steel" shape="pill" />
          <span>清空</span>
        </button>
      </div>

      <div class="bp-fs-composer-actions">
        <button v-if="compact" class="bp-fs-more-key bp-schale-control" type="button" aria-label="更多操作"
          :aria-expanded="moreOpen" @click="toggleMore">
          <SchaleKeycapPlate variant="steel" /><span>更多</span>
        </button>
        <button
          type="button"
          class="bp-fs-continue-btn bp-schale-control"
          :disabled="Boolean(workspace?.isGenerating)"
          @click="workspace?.triggerContinue()"
        >
          <SchaleKeycapPlate variant="sky-steel" shape="keycap" />
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m6 4.5 7.5 5.5L6 15.5ZM15 5v10" /></svg>
          <span>继续</span>
        </button>
        <button
          v-if="workspace?.isGenerating"
          type="button"
          class="bp-fs-send-btn is-stop bp-schale-control"
          @click="workspace.stopGeneration()"
        >
          <SchaleKeycapPlate variant="crimson" shape="keycap" />
          <svg class="bp-fs-send-icon" viewBox="0 0 20 20" aria-hidden="true">
            <rect x="4.3" y="4.3" width="11.4" height="11.4" rx="2.8" fill="currentColor" />
          </svg>
          <span>停止生成</span>
        </button>
        <button
          v-else
          type="button"
          class="bp-fs-send-btn bp-schale-control"
          :disabled="!hasDraft"
          @click="submitDraft"
        >
          <SchaleKeycapPlate :variant="hasDraft ? 'cobalt' : 'cobalt-standby'" shape="keycap" :active="hasDraft" />
          <svg class="bp-fs-send-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M2.6 8.6 17 3.1l-4.4 14-3.1-5.3-6.9-3.2Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
            <path d="m9.5 11.8 6.9-8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
          <span>发送行动</span>
        </button>
      </div>
    </div>
  </footer>

  <div
    v-if="isRawModalOpen"
    class="bp-fs-raw-modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-label="当前楼层原文"
    @click.self="isRawModalOpen = false"
  >
    <section class="bp-fs-raw-modal">
      <header class="bp-fs-raw-modal-head">
        <strong>当前楼层原文</strong>
        <button type="button" class="bp-fs-act-btn bp-schale-control" @click="isRawModalOpen = false">
          <SchaleKeycapPlate variant="steel" shape="keycap" />
          <span>关闭</span>
        </button>
      </header>
      <pre class="bp-fs-raw-modal-pre">{{ rawMessageText }}</pre>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useElementSize } from '@vueuse/core';
import { prewarmBattleEntrance } from '../map/shared-three-loader';
import TacticalArmorPlate from './TacticalArmorPlate.vue';
import ChoiceRoutePlate from './ChoiceRoutePlate.vue';
import type { ChoiceOptionEntry } from '../desktop/panel-runtime';
import AronaChoiceAnalysis from '../modules/AronaChoiceAnalysis.vue';
import { choiceChibiUrls } from '../stage/choice-portraits';
import { getHostSillyTavernContext, getRuntimeWindows } from '../state/host-context';
import { FULLSCREEN_WORKSPACE_KEY } from './fullscreen-controller';
import {
  MOMOTALK_INVITATIONS_UPDATED_EVENT,
  cancelPendingInvitationFromHost,
  readPendingInvitationFromHost,
  type PendingInvitationSummary,
} from './pending-invitation';
import SchaleComposerFrame from './SchaleComposerFrame.vue';
import SchaleKeycapPlate from './SchaleKeycapPlate.vue';
import './reply.css';

const props = defineProps<{
  choiceOptions: ChoiceOptionEntry[];
  sexBattleChoiceEntry: ChoiceOptionEntry | null;
  launchingSexBattle?: boolean;
  selectedChoiceOptionKey: string | null;
  choiceAnalysis?: string;
  isAtEnd?: boolean;
  stageOverlayActive: boolean;
}>();

const emit = defineEmits<{
  'select-choice': [entry: ChoiceOptionEntry];
  'select-sex-battle': [entry: ChoiceOptionEntry];
  'exit-fullscreen': [];
  'reading-source': [active: boolean];
}>();

const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);
const compact = computed(() => Boolean(workspace?.isCompactLandscape));
const isCompactChoiceDrawerOpen = ref(false);
const choiceAcknowledged = ref(false);
const moreOpen = ref(false);
const folded = ref(false);
const deck = ref<HTMLElement>();
const flight = ref<SVGSVGElement>();
const moreMenu = ref<HTMLElement>();
const choiceTray = ref<HTMLElement>();
const { width: menuWidth, height: menuHeight } = useElementSize(
  computed(() => compact.value ? moreMenu.value : undefined), { width: 280, height: 110 }, { box: 'border-box' },
);
const { width: trayWidth, height: trayHeight } = useElementSize(
  computed(() => compact.value ? choiceTray.value : undefined), { width: 760, height: 160 }, { box: 'border-box' },
);
const composerTextarea = ref<HTMLTextAreaElement | null>(null);
const isComposerFocused = ref(false);
const isAnalysisOpen = ref(false);
const isRawModalOpen = ref(false);
watch(isRawModalOpen, active => emit('reading-source', active));
const rawMessageText = computed(() => isRawModalOpen.value ? workspace?.rawMessageText ?? '' : '');
const inputFlash = ref(false);
let flightAnimation: Animation | undefined;
const localDraft = ref('');
const pendingInvitation = ref<PendingInvitationSummary | null>(null);
const pendingCleanups: Array<() => void> = [];

function handleCancelPendingInvitation() {
  if (cancelPendingInvitationFromHost()) pendingInvitation.value = null;
}

onMounted(() => {
  let timer: number | undefined;
  let lastVersion: number | string | undefined;
  let pendingAt: number | undefined;
  const scheduleRead = () => {
    timer ??= window.setTimeout(() => {
      timer = undefined;
      pendingAt = undefined;
      pendingInvitation.value = readPendingInvitationFromHost();
    }, 0);
  };
  const onUpdate = (event: Event) => {
    const commit = (event as CustomEvent<{ version?: number | string; at?: number }>).detail;
    if (commit?.version !== undefined && commit.version === lastVersion) return;
    if (commit?.version === undefined && commit?.at !== undefined && commit.at === pendingAt) return;
    lastVersion = commit?.version;
    pendingAt = commit?.at;
    scheduleRead();
  };
  pendingCleanups.push(() => window.clearTimeout(timer));
  const wins = getRuntimeWindows();
  if (wins.length === 0 && typeof window !== 'undefined') wins.push(window as any);
  for (const win of wins) {
    try {
      if (typeof win?.addEventListener === 'function') {
        win.addEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, onUpdate);
        pendingCleanups.push(() => win.removeEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, onUpdate));
      }
    } catch {
      // ignore cross-frame boundary
    }
  }
  const ctx = getHostSillyTavernContext() as Record<string, any> | undefined;
  const eventSource = ctx?.eventSource;
  const eventTypes = ctx?.event_types;
  if (eventSource && eventTypes && typeof eventSource.on === 'function') {
    const names = [
      eventTypes.CHARACTER_MESSAGE_RENDERED,
      eventTypes.GENERATION_ENDED,
      eventTypes.MESSAGE_SWIPED,
      eventTypes.MESSAGE_SWIPE_DELETED,
      eventTypes.MESSAGE_DELETED,
      eventTypes.CHAT_CHANGED,
    ].filter(Boolean);
    for (const name of new Set(names)) {
      const handler = () => {
        if (name === eventTypes.CHAT_CHANGED) lastVersion = undefined;
        scheduleRead();
      };
      eventSource.on(name, handler);
      pendingCleanups.push(() => eventSource.off?.(name, handler));
    }
  }
  pendingInvitation.value = readPendingInvitationFromHost();
});

onBeforeUnmount(() => {
  flightAnimation?.cancel();
  while (pendingCleanups.length > 0) {
    pendingCleanups.pop()?.();
  }
});

const choiceAnalysisText = computed(() => (props.choiceAnalysis ?? '').trim());
const hasAnyChoices = computed(() => props.choiceOptions.length > 0 || props.sexBattleChoiceEntry !== null);
// Keep the decoded card slices when paging across a floor with no choices.
const trayChoices = computed<{ regular: ChoiceOptionEntry[]; battle: ChoiceOptionEntry | null } | undefined>(previous =>
  hasAnyChoices.value ? { regular: props.choiceOptions, battle: props.sexBattleChoiceEntry } : previous,
);
const showChoiceTray = computed(() => hasAnyChoices.value && !props.stageOverlayActive);
const activeFloor = computed(
  () => workspace?.floors.find(item => item.messageId === workspace.activeMessageId) ?? null,
);
const draftValue = computed(() => (workspace ? workspace.composerDraft : localDraft.value));
const hasDraft = computed(() => draftValue.value.trim().length > 0);
watch([composerTextarea, draftValue], ([field, value]) => {
  if (field && field.value !== value) field.value = value;
}, { flush: 'sync' });

watch(
  () => props.stageOverlayActive,
  active => {
    if (active) { closeCompactChoices(); moreOpen.value = false; }
  },
);

watch(
  () => workspace?.activeMessageId,
  () => {
    closeCompactChoices();
    moreOpen.value = false;
    choiceAcknowledged.value = false;
  },
);

function closeCompactChoices() {
  isCompactChoiceDrawerOpen.value = false;
  isAnalysisOpen.value = false;
}
function toggleCompactChoices() {
  choiceAcknowledged.value = true;
  moreOpen.value = false;
  isAnalysisOpen.value = false;
  isCompactChoiceDrawerOpen.value = !isCompactChoiceDrawerOpen.value;
}
function toggleMore() {
  closeCompactChoices();
  moreOpen.value = !moreOpen.value;
}

function carryChoice(button: HTMLElement) {
  const host = deck.value!;
  if (compact.value || host.ownerDocument.defaultView!.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const origin = host.getBoundingClientRect();
  const card = button.getBoundingClientRect();
  const field = composerTextarea.value!.getBoundingClientRect();
  const x = card.right - origin.left - 27;
  const y = card.top - origin.top + card.height / 2;
  const endX = field.left - origin.left + 9;
  const endY = field.top - origin.top + 16;
  flightAnimation?.cancel();
  inputFlash.value = true;
  flightAnimation = flight.value!.animate([
    { transform:`translate(${x}px,${y}px) rotate(155deg) scale(.3)`,opacity:0 },
    { transform:`translate(${x*.79}px,${y-12}px) rotate(178deg)`,opacity:1,offset:.23 },
    { transform:`translate(${endX+24}px,${endY-24}px) rotate(133deg) scale(1.16)`,opacity:1,offset:.8 },
    { transform:`translate(${endX}px,${endY}px) rotate(124deg) scale(.18)`,opacity:0 },
  ],{duration:455,easing:'cubic-bezier(.29,.06,.24,1)'});
  flightAnimation.onfinish=()=>{inputFlash.value=false;};
}

function handleSelectChoice(entry: ChoiceOptionEntry, event: MouseEvent) {
  carryChoice(event.currentTarget as HTMLElement);
  emit('select-choice', entry);
  if (workspace) {
    workspace.setComposerDraft(entry.option.text.trim(), 'replace');
  } else {
    localDraft.value = entry.option.text.trim();
  }
  if (compact.value) closeCompactChoices();
  else composerTextarea.value?.focus();
}

function onTextareaInput(event: Event) {
  const next = (event.target as HTMLTextAreaElement).value;
  if (workspace) workspace.setComposerDraft(next, 'replace');
  else localDraft.value = next;
}

function clearDraft() {
  if (workspace) workspace.setComposerDraft('', 'replace');
  else localDraft.value = '';
  composerTextarea.value?.focus();
}

function submitDraft() {
  if (!hasDraft.value) return;
  workspace?.sendComposer();
}

function onTextareaKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    submitDraft();
  }
}
</script>
