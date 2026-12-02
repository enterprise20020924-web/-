<template>
  <section
    v-show="session.visible"
    class="bp-inline-battle"
    :class="{
      'has-entrance': entranceVisible,
      'is-arena-revealed': arenaRevealed,
      'is-motion-reduced': header.motionReduced,
      'is-fullscreen-battle': fullscreen,
      'is-normal-battle': !fullscreen,
    }"
    :style="{ '--bp-battle-ui-scale': uiScale }"
    aria-label="性斗（Battle Fuck）"
    @keydown.esc.stop="returnToStory"
  >
    <div class="bp-inline-battle-body" :inert="entranceVisible" :aria-hidden="entranceVisible || undefined">
      <div ref="frameSlot" class="bp-inline-battle-frame-mount"></div>
      <div v-if="phase !== 'ready'" class="bp-inline-battle-loading" role="status">
        <span>{{ phase === 'error' ? '战斗页面未能打开' : '正在进入性斗（Battle Fuck）…' }}</span>
        <button v-if="phase === 'error'" type="button" @pointerenter="prewarmBattleEntrance" @focus="prewarmBattleEntrance" @click="loadFrame">重新打开</button>
        <button type="button" @click="returnToStory">返回正文</button>
      </div>
    </div>
    <BattleEntrance
      v-if="entranceVisible"
      :key="entranceAttempt"
      class="bp-inline-battle-entrance"
      :player-name="entrancePlayerName"
      :enemy-name="session.enemyName"
      :player-portrait="entrancePlayerPortrait"
      :player-fallback-portrait="entrancePlayerFallback"
      :enemy-portrait="entranceEnemyPortrait"
      :ready="phase === 'ready'"
      :failed="phase === 'error'"
      :reduced-motion="header.motionReduced"
      @reveal="revealArena"
      @complete="completeEntrance"
      @retry="retryFrame"
      @return="returnToStory"
    />
  </section>
</template>

<script setup lang="ts">
import { prewarmBattleEntrance } from '../map/shared-three-loader';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useBattleUiScale } from './ui-scale';
import { bindStageSafeArea } from '../fullscreen/stage-safe-area';
import type { CombatFrameElement, CombatHeaderState } from '../../性斗（Battle Fuck）/integration/embedded-context';
import { createCombatGlobals } from './combat-context';
import { getBattleDocument } from './battle-document';
import {
  attachInlineCombatView,
  hideInlineCombat,
  requestPlayerRefresh,
  type InlineCombatSession,
} from './inline-session';
import BattleEntrance from './BattleEntrance.vue';
import { resolveEntrancePortrait } from './entrance-portraits';
import { readUserPortraitGender } from '../engine/tavern-variable-runtime';
import { getFullbodyPortraitUrl } from '../portrait-registry';
import { bindForkImageCache } from '../assets/image-preload-runtime';
import { readPlayerIdentityId } from '../identity/selection';
import { resolveIdentityPortraitProfile } from '../identity/presentation';
import { admissionIdentityArt } from '../opening/admission-identity-art';

const props = defineProps<{
  session: InlineCombatSession;
  fullscreen?: boolean;
  stageLocationLabel?: string;
  stageTimeLabel?: string;
  midnightMode?: boolean;
}>();
const battleView = attachInlineCombatView(props.session, disposeFrame);
const entranceVisible = ref(battleView.playEntrance);
const arenaRevealed = ref(!entranceVisible.value);
const entranceAttempt = ref(0);
const entrancePlayerName = String(props.session.data.stat_data.角色基础?._姓名 || '玩家');
const entranceIdentity = readPlayerIdentityId(props.session.sourceMessageId);
const entranceDefaultPortrait =
  getFullbodyPortraitUrl(
    readUserPortraitGender(props.session.sourceMessageId, 0) === 'male' ? '男主_黑西装校服_普通学生.png' : '女主.png',
  ) ?? '';
const entrancePlayerFallback =
  entranceIdentity === null
    ? undefined
    : (resolveIdentityPortraitProfile(entranceIdentity)?.portraitUrl ?? entranceDefaultPortrait);
const entrancePlayerPortrait =
  entranceIdentity === null
    ? resolveEntrancePortrait(entrancePlayerName, entranceDefaultPortrait)
    : (admissionIdentityArt[entranceIdentity]?.battleUrl ?? entrancePlayerFallback ?? entranceDefaultPortrait);
const entranceEnemyPortrait = resolveEntrancePortrait(props.session.enemyName);
const { uiScale, setUiScale } = useBattleUiScale();
watch(uiScale, value => {
  props.session.api?.setUiScale(value);
});
watch(
  () => props.fullscreen,
  isFull => {
    props.session.api?.setDisplayMode?.(isFull ? 'fullscreen' : 'inline');
  },
);
watch(
  () => [props.stageLocationLabel, props.stageTimeLabel, props.midnightMode] as const,
  ([location, time, midnight]) => {
    props.session.api?.setStageEnvironment?.({ location, time, midnight });
  },
);
const frameSlot = ref<HTMLElement | null>(null);
const phase = ref<'loading' | 'ready' | 'error'>('loading');
const header = ref<CombatHeaderState>({
  playerName: props.session.data.stat_data.角色基础?._姓名 || '玩家',
  enemyName: props.session.enemyName,
  turn: 1,
  phase: '准备中',
  isBoss: false,
  motionReduced: false,
});
let frame: CombatFrameElement | undefined;
let unmount: (() => void) | undefined;
let stopHeaderSync: (() => void) | undefined;
let stopSafeArea: (() => void) | undefined;
let releaseEntrance: ((beginCombat: boolean) => void) | undefined;
let disposed = false;

function revealArena() {
  arenaRevealed.value = true;
}
function completeEntrance() {
  revealArena();
  entranceVisible.value = false;
  releaseEntrance?.(true);
  releaseEntrance = undefined;
}
function returnToStory() {
  completeEntrance();
  hideInlineCombat(props.session.sourceMessageId);
}
watch(
  () => props.session.visible,
  visible => {
    if (!visible) completeEntrance();
  },
);
function disposeFrame() {
  stopSafeArea?.();
  stopSafeArea = undefined;
  releaseEntrance?.(false);
  releaseEntrance = undefined;
  stopHeaderSync?.();
  stopHeaderSync = undefined;
  unmount?.();
  unmount = undefined;
  frame?.remove();
  frame = undefined;
  battleView.setApi(undefined);
}
async function loadFrame() {
  disposeFrame();
  phase.value = 'loading';
  try {
    const html = await getBattleDocument();
    if (disposed || !frameSlot.value) return;
    const host = frameSlot.value.ownerDocument.createElement('iframe') as CombatFrameElement;
    frame = host;
    host.title = `性斗（Battle Fuck） · ${props.session.enemyName}`;
    host.style.cssText = 'display:block;width:100%;height:100%;border:0';
    const entranceGate = new Promise<boolean>(resolve => {
      if (!entranceVisible.value) resolve(true);
      else releaseEntrance = resolve;
    });
    host.__crossDistanceContext = {
      bindImageCache: target => bindForkImageCache(target),
      presentation: 'inline',
      displayMode: props.fullscreen ? 'fullscreen' : 'inline',
      stageLocation: props.stageLocationLabel,
      stageTime: props.stageTimeLabel,
      midnightMode: props.midnightMode,
      uiScale: uiScale.value,
      onReturnToStory: returnToStory,
      onUiScaleChange: setUiScale,
      initialize: () => createCombatGlobals(props.session.sourceMessageId, props.session),
      waitForEntrance: () => entranceGate,
      mounted: stop => {
        if (disposed || frame !== host) stop();
        else unmount = stop;
      },
      failed: error => {
        if (disposed || frame !== host) return;
        releaseEntrance?.(false);
        releaseEntrance = undefined;
        phase.value = 'error';
        console.error('[性斗（Battle Fuck）] 战斗页面初始化失败', error);
      },
      ready: (_root, stop, api) => {
        if (disposed || frame !== host) {
          stop();
          return;
        }
        unmount = stop;
        battleView.setApi(api);
        api.setUiScale(uiScale.value);
        api.setDisplayMode?.(props.fullscreen ? 'fullscreen' : 'inline');
        api.setStageEnvironment?.({
          location: props.stageLocationLabel,
          time: props.stageTimeLabel,
          midnight: props.midnightMode,
        });
        stopHeaderSync = api.subscribeHeader(state => {
          header.value = state;
        });
        if (props.session.playerRefreshPending) requestPlayerRefresh(props.session);
        if (phase.value !== 'error') phase.value = 'ready';
      },
    };
    host.srcdoc = html;
    frameSlot.value.append(host);
    stopSafeArea = bindStageSafeArea(host, () => host.contentDocument?.documentElement);
  } catch (error) {
    phase.value = 'error';
    console.error('[性斗（Battle Fuck）] 打开同层战斗失败', error);
  }
}
function retryFrame() {
  entranceAttempt.value += 1;
  arenaRevealed.value = !entranceVisible.value;
  void loadFrame();
}
onMounted(loadFrame);
onBeforeUnmount(() => {
  disposed = true;
  battleView.detach();
  disposeFrame();
});
</script>

<style scoped>
.bp-inline-battle {
  position: absolute;
  inset: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #d8edfb;
  color: #102a43;
}
.bp-inline-battle.is-normal-battle {
  border: 1px solid rgba(59, 224, 255, 0.55);
}
.bp-inline-battle.is-fullscreen-battle {
  border: 0;
}
.bp-inline-battle-entrance {
  position: absolute;
  inset: 0;
  z-index: 5;
}
.bp-inline-battle.has-entrance:not(.is-arena-revealed) > .bp-inline-battle-body {
  opacity: 0;
  transform: scale(1.02);
}
.bp-inline-battle.is-arena-revealed > .bp-inline-battle-body {
  transition:
    opacity 240ms ease-out,
    transform 520ms cubic-bezier(0.16, 1, 0.3, 1);
}
.bp-inline-battle.is-motion-reduced > .bp-inline-battle-body {
  transform: none !important;
  transition-duration: 120ms;
}
@media (prefers-reduced-motion: reduce) {
  .bp-inline-battle > .bp-inline-battle-body {
    transform: none !important;
    transition-duration: 120ms !important;
  }
}
.bp-inline-battle-body {
  position: relative;
  flex: 1;
  min-height: 0;
}
.bp-inline-battle-frame-mount {
  width: 100%;
  height: 100%;
}
.bp-inline-battle-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  justify-content: center;
  background: #eef8fc;
  font-size: calc(14px * var(--bp-battle-ui-scale, 1));
}
.bp-inline-battle-loading button {
  zoom: var(--bp-battle-ui-scale, 1);
  border: 1px solid #80cde4;
  background: #fff;
  color: #102a43;
  padding: 10px 16px;
  cursor: pointer;
}
</style>
