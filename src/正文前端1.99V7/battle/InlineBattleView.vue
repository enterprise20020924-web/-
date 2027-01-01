<template>
  <section
    v-show="session.visible"
    class="bp-inline-battle"
    :class="{ 'is-fullscreen-battle': fullscreen, 'shows-story': beforeCut && phase !== 'error' }"
    aria-label="天海学园 · 临界"
    @keydown.esc.stop="returnToStory"
  >
    <div ref="frameSlot" class="bp-inline-battle-frame-mount"></div>
    <div v-if="phase !== 'ready'" class="bp-inline-battle-loading" role="status">
      <svg viewBox="0 0 90 90" aria-hidden="true">
        <circle cx="45" cy="45" r="38" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="94 21" />
        <path
          d="M45 3 51 36 73 17 54 39 87 45 54 51 73 73 51 54 45 87 39 54 17 73 36 51 3 45 36 39 17 17 39 36Z"
          fill="currentColor"
        />
      </svg>
      <strong>{{ phase === 'error' ? '暂时无法进入竞技场' : '第 39 号竞技场' }}</strong>
      <button v-if="phase === 'error'" type="button" @click="loadFrame">重新打开</button>
      <button type="button" @click="returnToStory">返回正文</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { THREE_INTRO_RUNTIME_URLS } from '../map/three-runtime-url';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useBattleUiScale } from './ui-scale';
import { bindStageSafeArea } from '../fullscreen/stage-safe-area';
import type { CombatFrameElement, CombatPageApi } from '../../性斗（Battle Fuck）/integration/embedded-context';
import { createCombatGlobals } from './combat-context';
import { settleTrial } from './trial-settlement';
import { trainingDisplayCharacter } from '../training/catalog';
import { isTrainingTier } from '../training/roster';
import { getBattleDocument } from './battle-document';
import {
  attachInlineCombatView,
  hideInlineCombat,
  startCampusChallenge,
  requestPlayerRefresh,
  type InlineCombatSession,
} from './inline-session';
import { readUserPortraitGender } from '../engine/tavern-variable-runtime';
import { resolveFullbodyPortraitProfile, getFullbodyPortraitUrl } from '../portrait-registry';
import { bindForkImageCache, peekForkCachedImage, retainForkCachedImage } from '../assets/image-preload-runtime';
import { readPlayerIdentityId } from '../identity/selection';
import { resolveIdentityPortraitProfile } from '../identity/presentation';

const props = defineProps<{
  session: InlineCombatSession;
  fullscreen?: boolean;
  fromDock?: boolean;
  stageLocationLabel?: string;
  stageTimeLabel?: string;
  midnightMode?: boolean;
}>();
const battleView = attachInlineCombatView(props.session, disposeFrame);
const trainingTier = isTrainingTier(props.session.challengeId) ? props.session.challengeId : undefined;
const origin = props.session.challengeId ? 'manual' : props.fromDock ? 'dock' : (props.session.narrationMeta?.origin ?? 'choice_e');
const beforeCut = ref(battleView.playEntrance && origin !== 'manual');
const frameSlot = ref<HTMLElement | null>(null);
const phase = ref<'loading' | 'ready' | 'error'>('loading');
const { uiScale, setUiScale } = useBattleUiScale();
const id = props.session.sourceMessageId;
const playerName = String(props.session.data.stat_data.角色基础?._姓名 || '玩家');
const identity = readPlayerIdentityId(id);
const defaultPortrait =
  getFullbodyPortraitUrl(readUserPortraitGender(id, 0) === 'male' ? '男主_黑西装校服_普通学生.png' : '女主.png') ?? '';
const playerPortrait =
  identity === null
    ? (resolveFullbodyPortraitProfile(playerName)?.portraitUrl ?? defaultPortrait)
    : (resolveIdentityPortraitProfile(identity)?.portraitUrl ?? defaultPortrait);

let api: CombatPageApi | undefined;
let frame: CombatFrameElement | undefined;
let unmount: (() => void) | undefined;
let stopSafeArea: (() => void) | undefined;
let disposed = false;
function syncVisibility(visible: boolean) {
  if (visible) api?.resume();
  else api?.pause();
}
watch(() => props.session.visible, syncVisibility, { flush: 'sync' });
function revealFrame() {
  const slot = frameSlot.value;
  if (!slot || !props.session.visible || disposed) return;
  const outer = slot.ownerDocument.defaultView?.frameElement;
  if (!props.fullscreen && outer) {
    const bounds = outer.getBoundingClientRect();
    const view = outer.ownerDocument.defaultView;
    if (view && (bounds.top < 0 || bounds.bottom > view.innerHeight)) {
      slot.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
  }
  const target = frame?.contentDocument?.querySelector<HTMLElement>(
    '.a39-move.chosen, .a39-open-skip, .orbit-command.lit:enabled',
  );
  (target ?? frame)?.focus({ preventScroll: true });
}
watch(
  () => props.session.visible,
  visible => {
    if (visible) revealFrame();
  },
  { flush: 'post' },
);
watch(uiScale, value => api?.setUiScale(value));
watch(
  () => props.fullscreen,
  full => api?.setDisplayMode?.(full ? 'fullscreen' : 'inline'),
);
watch(
  () => [props.stageLocationLabel, props.stageTimeLabel, props.midnightMode] as const,
  ([location, time, midnight]) => api?.setStageEnvironment?.({ location, time, midnight }),
);

function returnToStory() {
  hideInlineCombat(props.session.sourceMessageId);
}
function disposeFrame() {
  api?.pause();
  api = undefined;
  stopSafeArea?.();
  stopSafeArea = undefined;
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
    host.title = '临界 · ' + props.session.enemyName;
    host.style.cssText = 'display:block;width:100%;height:100%;border:0';
    host.__crossDistanceContext = {
      bindImageCache: target => bindForkImageCache(target),
      peekCachedImage: peekForkCachedImage,
      retainImage: retainForkCachedImage,
      threeRuntimeUrl: new URL(THREE_INTRO_RUNTIME_URLS[0], document.baseURI).href,
      presentation: 'inline',
      phone: battleView.phone,
      design: props.session.design ?? (battleView.phone ? 'stellar' : 'tide'),
      onDesignChange: battleView.setDesign,
      displayMode: props.fullscreen ? 'fullscreen' : 'inline',
      playerName,
      playerIdentity: identity,
      playerPortrait,
      enemyName: props.session.enemyName,
      enemyPortrait: trainingTier
        ? trainingDisplayCharacter.fullbodyUrl
        : resolveFullbodyPortraitProfile(props.session.enemyName)?.portraitUrl,
      challengeId: props.session.challengeId,
      onTrialResult: result => settleTrial(props.session, result),
      repeatTraining: trainingTier
        ? async () => { await startCampusChallenge(props.session.sourceMessageId, trainingTier); }
        : undefined,
      playEntrance: battleView.playEntrance,
      initiallyVisible: props.session.visible,
      entry: origin,
      onStoryCut: () => {
        beforeCut.value = false;
      },
      stageLocation: props.stageLocationLabel,
      stageTime: props.stageTimeLabel,
      midnightMode: props.midnightMode,
      narrationMeta: props.session.narrationMeta,
      uiScale: uiScale.value,
      onReturnToStory: returnToStory,
      onUiScaleChange: setUiScale,
      initialize: () => createCombatGlobals(props.session.sourceMessageId, props.session),
      mounted: (stop, battle) => {
        if (disposed || frame !== host) {
          stop();
          return;
        }
        api = battle;
        unmount = stop;
        syncVisibility(props.session.visible);
        phase.value = 'ready';
        revealFrame();
      },
      failed: error => {
        if (disposed || frame !== host) return;
        phase.value = 'error';
        api?.pause();
        console.error('[临界] 竞技场初始化失败', error);
      },
      ready: (_root, stop, battle) => {
        if (disposed || frame !== host) {
          stop();
          return;
        }
        if (phase.value === 'error') return;
        api = battle;
        unmount = stop;
        battleView.setApi(battle);
        syncVisibility(props.session.visible);
        battle.setUiScale(uiScale.value);
        battle.setDisplayMode?.(props.fullscreen ? 'fullscreen' : 'inline');
        battle.setStageEnvironment?.({
          location: props.stageLocationLabel,
          time: props.stageTimeLabel,
          midnight: props.midnightMode,
        });
        if (props.session.playerRefreshPending) requestPlayerRefresh(props.session);
        phase.value = 'ready';
      },
    };
    host.srcdoc = html;
    frameSlot.value.append(host);
    stopSafeArea = bindStageSafeArea(host, () => host.contentDocument?.documentElement);
  } catch (error) {
    if (disposed) return;
    phase.value = 'error';
    console.error('[临界] 打开战斗失败', error);
  }
}
onMounted(loadFrame);
onBeforeUnmount(() => {
  disposed = true;
  battleView.detach();
  disposeFrame();
});
</script>
<style scoped>
.bp-inline-battle,
.bp-inline-battle-frame-mount,
.bp-inline-battle-loading {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.bp-inline-battle {
  z-index: 60;
  background: #061638;
}
.bp-inline-battle.shows-story {
  background: transparent;
}
:global(.bp-narrative-panel.is-battle-open:has(> .bp-inline-battle.shows-story) > :not(.bp-inline-battle)) {
  visibility: visible !important;
  pointer-events: none;
}
.shows-story .bp-inline-battle-loading {
  background: #0a041b42;
  justify-content: flex-end;
  padding-bottom: 12%;
  flex-direction: row;
  align-items: flex-end;
  padding-right: 3%;
}
.shows-story .bp-inline-battle-loading svg {
  height: 22px;
  width: 22px;
  color: #58f7ff;
}
.shows-story .bp-inline-battle-loading strong {
  display: none;
}
.bp-inline-battle-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: #effaff;
  background: radial-gradient(ellipse at 50% 15%, #07408a, #040f31);
}
.bp-inline-battle-loading svg {
  width: 76px;
  height: 76px;
  color: #ffcd63;
}
.bp-inline-battle-loading strong {
  font-size: 18px;
  font-weight: 950;
  transform: skewX(-8deg);
}
.bp-inline-battle-loading button {
  color: white;
  background: #0748cd;
  padding: 9px 20px;
  clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
  border: 0;
  font-size: 14px;
}
</style>
