<template>
  <div
    ref="root"
    class="arena-view"
    aria-hidden="true"
    :data-light="light"
    :data-winner="winner"
    :class="{ 'is-focused': focused, 'is-covered': covered }"
    @transitionend="afterMove"
  >
    <div class="arena-bowl">
      <img class="arena-scene" :src="shots.court[light]" alt="" draggable="false" />
      <CrownTicker
        v-if="!handset"
        :player="player.name"
        :enemy="enemy.name"
        :turn="model.turnState.currentTurn"
        :report="report"
        :still="model.motionReduced"
        :covered="covered || opening || !!winner"
      />
    </div>
    <div class="arena-tint"></div>
    <StellarHorizon v-if="stellar && selecting" />
    <canvas ref="surface" class="arena-light" :data-ready="!!projector" hidden></canvas>
    <svg class="lunar-trace" viewBox="-430 -460 920 920" aria-hidden="true" fill="none">
      <path
        d="M-407 252Q-568-218-82-413C231-514 529-244 411-6 475-308 114-459-172-275-376-147-415 38-407 252Z"
        fill="#0033ff"
      />
      <path d="M-437 162C-436-241-87-443 130-388-141-407-443-148-437 162Z" fill="#6effff" />
      <path d="M-391 61A424 354-21 1 1 352 174" stroke="#80ffff" stroke-width="2" />
      <path d="M-354-45C-251-214-82-349 209-305-77-312-243-206-354-45Z" fill="#35dfff" />
      <path d="M-427 27C-335-212-149-329 41-348" stroke="#fff" stroke-dasharray="2 13" stroke-width="6" />
      <path d="M218 167C-40 311-278 289-384 252-141 467 411 227 510-139Z" fill="#001ed3" />
      <path d="M-477 129Q-330 438 350 119-122 435-477 129Z" fill="#006aff" />
      <path d="M-412 159Q-201 378 300 149Q-215 425-412 159Z" fill="#28edff" />
      <g stroke="white" stroke-width="2" fill="#01d9ff">
        <circle cx="-393" cy="-89" r="9" />
        <circle cx="-252" cy="-263" r="5" />
        <circle cx="-326" cy="-155" r="3.5" />
      </g>
    </svg>
    <div
      v-for="{ actor, switcher, side } in roster"
      :key="side"
      class="arena-fighter"
      :class="[
        side,
        {
          'is-bound': model[side === 'player' ? 'playerBoundTurns' : 'enemyBoundTurns'] > 0 && !winner,
          'in-motion': attack && attack.side === side,
          defending: attack && attack.side !== side && !attack.self,
          'is-hot': model[side].stats.currentPleasure >= model[side].stats.maxPleasure * 0.7,
        },
      ]"
      :data-grade="actor.grade"
      :data-facing="actor.facing"
      :style="fighterStyle(actor)"
    >
      <svg class="stage-pad" viewBox="0 0 240 52" preserveAspectRatio="none">
        <ellipse cx="120" cy="26" rx="102" ry="19" fill="currentColor" opacity=".18" />
        <g fill="none" stroke="currentColor">
          <ellipse cx="120" cy="26" rx="108" ry="21" stroke-width="2.4" />
          <ellipse cx="120" cy="26" rx="90" ry="17" stroke-width="1.3" stroke-dasharray="82 15 25 24" />
          <path d="M3 26Q7 4 119 1M235 27Q227 51 115 51" />
        </g>
        <path fill="currentColor" d="M108 43h24l-12 9zm0-35h24l-12-8Z" />
      </svg>
      <div class="actor-art">
        <img
          v-for="layer in switcher.layers.value"
          :key="layer.key"
          :src="layer.src"
          :class="{ visible: switcher.visible.value?.src === layer.src }"
          alt=""
          draggable="false"
          @load="layer.load"
          @error="layer.error"
        />
        <div v-if="switcher.unavailable.value || !actor.url" class="actor-sigil">
          <SteelSeal /><strong>{{ actor.name }}</strong>
        </div>
      </div>
      <svg
        v-if="side === 'enemy' && stellar && !winner"
        class="locked-target"
        :class="{ 'is-focused': focused }"
        viewBox="-72 -72 144 144"
        fill="none"
      >
        <g stroke="currentColor">
          <circle r="44" stroke-width="1.5" />
          <circle r="32" stroke-dasharray="2 6" />
          <path d="M-58 0h28M58 0H30M0-58v28M0 58V30" stroke-width="2" />
        </g>
        <path d="M0-20 4-6 20 0 4 5 0 20-5 5-20 0-5-6Z" fill="#fff7cb" />
        <g v-for="n of [0, 90, 180, 270]" :key="n" :transform="'rotate(' + n + ')'">
          <path d="M-20-51 0-61 20-51 0-55Z" fill="currentColor" />
        </g>
      </svg>
      <svg v-else-if="side === 'enemy' && focused" class="sight" viewBox="-56 -56 112 112" fill="none">
        <circle r="41" stroke="currentColor" stroke-width="1.5" />
        <circle r="36" stroke="white" stroke-width=".8" stroke-dasharray="2 4" />
        <path d="M0-54v24M0 54V30M-54 0h24M54 0H30" stroke="white" stroke-width="2" />
        <path d="M0-18 5-5 18 0 5 5 0 18-5 5-18 0-5-5Z" fill="currentColor" stroke="#fff" />
      </svg>
      <svg
        v-if="model[side === 'player' ? 'playerBoundTurns' : 'enemyBoundTurns']"
        class="bind-ring"
        viewBox="0 0 280 138"
        fill="none"
      >
        <g v-for="i in [-1, 1]" :key="i" :transform="'rotate(' + i * 14 + ' 140 69)'">
          <path d="M8 69c12 28 252 28 264 0" stroke="#00216e" stroke-width="15" />
          <path d="M8 69c12 28 252 28 264 0" stroke="#5cf1ff" stroke-dasharray="18 4" stroke-width="9" />
        </g>
        <path d="m139 58 29 29-29 29-29-29Z" fill="#093892" stroke="#ffe39a" stroke-width="3" />
      </svg>
    </div>
    <div class="arena-lens"></div>
    <svg class="current-stroke" viewBox="0 0 1440 800" preserveAspectRatio="none" aria-hidden="true">
      <path d="M471 800Q1224 832 1440 377V800Z" fill="#000842" />
      <path d="M280 800Q1128 856 1440 466 1187 696 280 800Z" fill="#002eff" />
      <path d="M903 742Q1347 637 1440 401V503Q1282 665 903 742Z" fill="#0ceaff" />
      <path d="M813 780Q1180 685 1365 602L1440 574V641Z" fill="#0438eb" />
      <path d="M0 800V707Q142 688 757 800Z" fill="#001061" />
      <path d="M0 722Q167 694 518 794L0 742Z" fill="#073dff" />
    </svg>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, shallowRef, watchPostEffect } from 'vue';
import { observeSvgSize } from '../../../正文前端V1.99/vector/svg-size-observer';
import { arenaClock } from './clock';
import { createProjector } from './projector';
import { bossState } from '../bossSystem';
import { shots } from './cameras';
import { createPortraitSwitch } from '../../../正文前端V1.99/engine/portrait-switch';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import { layout, type Subject } from './framing';
import type { SceneCue, Hit } from './director';
import SteelSeal from './SteelSeal.vue';
import StellarHorizon from './StellarHorizon.vue';
import CrownTicker from '../announcer/CrownTicker.vue';
import type { Broadcast } from '../announcer/broadcast';
import type { ArenaTheme } from '../announcer/jikimaoAnnouncer';
import type { StageProps } from './stage-types';
const props = defineProps<{
  player: Subject;
  enemy: Subject;
  light: ArenaTheme;
  camera: string;
  model: StageProps;
  stellar: boolean;
  report?: Broadcast;
  opening: boolean;
  focused: boolean;
  covered: boolean;
  winner?: 'player' | 'enemy';
  attack?: SceneCue;
  contact?: { hit: Hit; index: number };
  selecting: boolean;
}>();
const root = ref<HTMLElement | null>(null);
const surface = ref<HTMLCanvasElement>();
const size = observeSvgSize(root);
const handset = computed(() => {
  const w = size.width.value;
  const h = size.height.value;
  return props.stellar && (w <= h * 0.8 || (w > h && w <= 1000 && h <= 540));
});
const projector = shallowRef<Awaited<ReturnType<typeof createProjector>>>();
const life = new AbortController();
const awake = computed(
  () =>
    !props.opening &&
    !props.covered &&
    !props.winner &&
    !props.model.motionReduced &&
    !arenaClock.paused.value &&
    (!props.selecting || (props.stellar && !handset.value)),
);
let initializing = false;
function calibrate() {
  const scene = root.value;
  if (!scene || !projector.value || !awake.value) return;
  const rect = scene.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  function anchor(side: string) {
    const b = scene!.querySelector('.arena-fighter.' + side)!.getBoundingClientRect();
    return {
      x: (b.left - rect.left) / rect.width,
      feet: (b.bottom - rect.top) / rect.height,
      height: b.height / rect.height,
    };
  }
  projector.value.resize(rect.width, rect.height, { player: anchor('player'), enemy: anchor('enemy') });
}
function afterMove(event: TransitionEvent) {
  if (
    ['left', 'top', 'height'].includes(event.propertyName) &&
    (event.target as Element).classList.contains('arena-fighter')
  )
    calibrate();
}
watch([size.width, size.height, awake, projector, () => props.stellar], calibrate, { flush: 'post' });
watch(
  () => [props.selecting, props.stellar] as const,
  (_, __, cleanup) => {
    const id = arenaClock.later(calibrate, 445);
    cleanup(() => arenaClock.cancel(id));
  },
  { flush: 'post' },
);
watchPostEffect(() => {
  if (surface.value && awake.value && !initializing) {
    initializing = true;
    void createProjector(surface.value, life.signal).then(
      renderer => {
        projector.value = renderer;
      },
      error => {
        if (!life.signal.aborted) console.error('[竞技场] 场内光效未能初始化', error);
      },
    );
  }
  projector.value?.setState({
    stellar: props.stellar,
    light: props.light,
    focused: props.focused,
    visible: awake.value,
    boss: bossState.bossId || undefined,
    pressure: props.model.enemy.stats.maxPleasure
      ? props.model.enemy.stats.currentPleasure / props.model.enemy.stats.maxPleasure
      : 0,
  });
});
watch(
  () => props.contact,
  contact => {
    const cue = props.attack;
    if (!contact || !cue || contact.hit.isDodged) return;
    projector.value?.hit(
      cue.self ? cue.side : cue.side === 'player' ? 'enemy' : 'player',
      cue.style,
      contact.hit.isCritical,
    );
  },
);
onBeforeUnmount(() => life.abort());
function cast(actor: () => Subject, backup: () => string | undefined) {
  const lease = getEmbeddedCombatContext()?.retainImage;
  watch(
    () => actor().key,
    (url, _, cleanup) => {
      if (!url || !lease || !url.startsWith('http')) return;
      const ticket = lease(url);
      cleanup(ticket.release);
    },
    { immediate: true },
  );
  const current = computed(() => {
    const unit = actor();
    const alternative = backup();
    const fallbackUrl = alternative?.includes('picsum.photos') ? undefined : alternative;
    return unit.url ? { src: unit.url, label: unit.name, fallbackUrl } : null;
  });
  return createPortraitSwitch(
    () => current.value,
    () => null,
  );
}
const lead = cast(
  () => props.player,
  () => props.model.magicGirlUltimate?.transformedPortraitFallbackUrl || props.model.player.avatarUrl,
);
const rival = cast(
  () => props.enemy,
  () => props.model.enemy.avatarUrl,
);
const roster = computed(
  () =>
    [
      { side: 'player', actor: props.player, switcher: lead },
      { side: 'enemy', actor: props.enemy, switcher: rival },
    ] as const,
);
function fighterStyle(actor: Subject) {
  const fill = Math.max(0.25, actor.bottom - actor.top);
  const near = layout(actor, 'profile');
  const ratio = actor.sourceHeight ? actor.sourceWidth / actor.sourceHeight : 0.6;
  // Fit the visible silhouette around the face, ignoring transparent margins.
  const reach = (Math.max(near.x - actor.left, actor.right - near.x) * ratio) / fill;
  return {
    '--reach': Math.max(0.1, reach),
    '--duet-height': near.height * 100 + '%',
    '--duet-offset': -100 * near.x + '% ' + -100 * near.y + '%',
    '--actor-h': 100 / fill + '%',
    '--actor-bottom': ((actor.bottom - 1) * 100) / fill + '%',
    '--actor-x': -100 * (actor.grade === 'C' ? 0.5 : actor.x) + '%',
    '--actor-width': ratio / fill,
  };
}
function decoding() {
  return Promise.all([...lead.layers.value, ...rival.layers.value].map(layer => layer.ready));
}
defineExpose({ decoding });
</script>
