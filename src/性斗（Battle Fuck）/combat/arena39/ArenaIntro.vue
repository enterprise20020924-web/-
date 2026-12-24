<template>
  <div
    ref="viewport"
    class="a39-open"
    :class="['beat-' + beat, 'from-' + origin, { 'is-hold': hold, 'is-still': still, 'is-cinematic': plan.cinematic }]"
    :style="{
      '--play-time': plan.end + 'ms',
      '--contact-time': plan.flight + 'ms',
      '--launch-time': plan.end - plan.release + 'ms',
    }"
    :data-beat="beat"
    aria-label="入场"
  >
    <EntryMatchup v-if="beat === 'matchup'" :hero="heroArt" :opponent="opponentArt" :stellar="stellar" />
    <div v-else-if="beat === 'signal'" class="ingress">
      <div class="ingress-rift">
        <div class="ingress-light"></div>
        <svg viewBox="0 0 1060 308" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M0 36 1060 14V259L0 294Z" fill="var(--cue-depth)" />
          <path d="M0 32 986 21 120 52 0 104ZM1060 233 1060 269 0 286Z" fill="var(--cue-primary)" />
          <path d="M0 25 1060 10M0 299 1060 267" stroke="var(--cue-spark)" stroke-width="5" />
          <path d="M-10 91 732 32M243 246 1075 159" stroke="#fff" stroke-opacity=".38" />
          <path d="M0 65 1060 36M0 283 1060 241" stroke="var(--cue-foil)" stroke-width="11" stroke-dasharray="2 13" />
        </svg>
        <div class="incoming-portrait">
          <img
            v-if="opponentArt.url"
            :src="opponentArt.url"
            :style="framingStyles(opponentArt, opponentArt.grade === 'A' ? 'face' : 'profile')"
            :alt="opponent.name"
          />
          <SteelSeal v-else />
        </div>
        <strong>{{ opponent.name }}</strong>
        <div class="incoming-star"><SteelSeal /></div>
      </div>
    </div>

    <div v-else-if="beat === 'flight'" class="a39-flight" :class="{ 'with-film': playing }">
      <div v-if="!playing" class="a39-alternate-path">
        <img class="dome" :src="shots.dome[light]" alt="" />
        <img class="entry" :src="shots.entry[light]" alt="" />
        <SteelSeal />
        <i v-for="n of 3" :key="n" :style="{ '--orbit-n': n }"></i>
      </div>
      <svg class="burst-to-vs" viewBox="-200 -200 400 400" fill="none" aria-hidden="true">
        <circle r="136" stroke="var(--cue-foil)" stroke-width="2" />
        <path d="M0-200 16-12 200 0 16 12 0 205-16 12-200 0-16-12Z" fill="#fffdea" />
      </svg>
    </div>
    <video
      v-if="film && !hold && (beat === 'matchup' || beat === 'signal' || beat === 'flight')"
      ref="player"
      class="a39-flyby"
      :class="{ 'is-playing': beat === 'flight' && playing, 'has-frame': firstFrame }"
      :src="film"
      preload="auto"
      playsinline
      muted
      aria-hidden="true"
      @playing="playing = true"
      @canplay="onPlayable"
      @error="playing = firstFrame = false"
    />
    <EntryFaceoff
      v-if="beat === 'versus' || beat === 'release'"
      :hero="heroArt"
      :opponent="opponentArt"
      :note="challenge"
      :cinematic="plan.cinematic"
      :hold="hold"
      :release="beat === 'release'"
    />
    <div v-if="beat === 'versus' && !still && !hold" class="dawn-wash" aria-hidden="true"></div>
    <EntryLaunch v-if="beat === 'release' && plan.cinematic" />
    <div v-else-if="beat === 'release'" class="duel-pulse" aria-hidden="true">
      <svg viewBox="-505 -505 1010 1010" fill="none">
        <circle r="330" stroke="var(--cue-foil)" stroke-width="3" />
        <circle r="356" stroke="var(--cue-spark)" stroke-width="12" stroke-dasharray="2 16" />
        <path
          v-for="i in 24"
          :key="i"
          :transform="'rotate(' + 15 * i + ')'"
          d="M-6 395 0 361 6 395 0 490Z"
          fill="#fffcda"
        />
      </svg>
    </div>
    <button v-if="canReturn" type="button" class="a39-open-back" @click="emit('back')">
      <ArenaIcon name="back" />返回正文
    </button>
    <button v-if="!hold" type="button" class="a39-open-skip" @click="skip">
      跳过
      <svg viewBox="0 0 34 25" fill="none" aria-hidden="true">
        <path d="m3 2 12 10L3 23m11-21 12 10-12 11" stroke="currentColor" stroke-width="3" />
        <path d="M31 2v21" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
  </div>
</template>
<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch, nextTick } from 'vue';
import type { Subject } from './framing';
import { framingStyles } from './framing';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import { shots, approach, verticalApproach } from './cameras';
import ArenaIcon from './ArenaIcon.vue';
import SteelSeal from './SteelSeal.vue';
import EntryMatchup from './EntryMatchup.vue';
import EntryFaceoff from './EntryFaceoff.vue';
import EntryLaunch from './EntryLaunch.vue';
import type { ArenaTheme } from '../announcer/jikimaoAnnouncer';
import { arenaClock as clock } from './clock';
import { entryTimeline, openingBeat } from './entryTimeline';
import { useEntranceArt } from './entranceArt';
import { readPlayerIdentityId } from '../../../正文前端V1.99/identity/selection';

const props = defineProps<{
  hero: Subject;
  opponent: Subject;
  stellar: boolean;
  phone: boolean;
  light: ArenaTheme;
  ready: boolean;
  reduced: boolean;
  canReturn: boolean;
}>();
const emit = defineEmits<{ finish: []; back: [] }>();
const host = getEmbeddedCombatContext();
const identity = props.phone
  ? null
  : host?.playerIdentity !== undefined
    ? host.playerIdentity
    : readPlayerIdentityId('latest');
const heroArt = useEntranceArt(() => props.hero, props.phone, 'hero', identity);
const opponentArt = useEntranceArt(() => props.opponent, props.phone, 'rival');
const origin = host?.entry ?? host?.narrationMeta?.origin ?? 'manual';
const challenge = host?.narrationMeta?.challengeNote?.trim();
const still = props.reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const plan = entryTimeline(origin, still, challenge, props.phone);
const beat = ref(openingBeat(0, plan));
const hold = ref(false);
const viewport = ref<HTMLDivElement>();
const player = ref<HTMLVideoElement>();
const film = ref('');
const firstFrame = ref(false);
const playing = ref(false);
let epoch = 0,
  timer = 0;
let finished = false,
  handedOff = false,
  started = false;
let startingVideo = false;
function storyCut() {
  if (handedOff) return;
  handedOff = true;
  host?.onStoryCut?.();
}
function stop() {
  clock.cancel(timer);
  player.value?.pause();
}
function finish() {
  if (finished) return;
  finished = true;
  stop();
  emit('finish');
}
function skip() {
  if (finished || hold.value || clock.paused.value) return;
  // The stage still awaits both portraits in admit() before it accepts commands.
  storyCut();
  finish();
}
function keys(e: KeyboardEvent) {
  if (clock.paused.value || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space' || e.key === 'Enter') {
    if (e.target instanceof HTMLElement && e.target.closest('.a39-open-back')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    skip();
  } else if (e.key === 'Escape' && props.canReturn) {
    e.preventDefault();
    e.stopImmediatePropagation();
    emit('back');
  }
}
function onPlayable() {
  firstFrame.value = true;
  void tryFlight();
}
async function tryFlight() {
  const el = player.value;
  if (
    !el ||
    finished ||
    clock.paused.value ||
    beat.value !== 'flight' ||
    startingVideo ||
    el.readyState < 2 ||
    el.ended
  )
    return;
  const target = (clock.now() - epoch - plan.flight) / 1000;
  // Avoid changing cameras halfway through the fallback if a remote movie arrives late.
  if (target < 0 || (!playing.value && target > 0.43)) return;
  startingVideo = true;
  try {
    if (Math.abs(el.currentTime - target) > 0.085) el.currentTime = target;
    await el.play();
  } catch (e) {
    playing.value = false;
    if (!(e instanceof DOMException && ['AbortError', 'NotAllowedError', 'NotSupportedError'].includes(e.name)))
      throw e;
  } finally {
    startingVideo = false;
  }
}
function step() {
  if (finished || hold.value) return;
  const elapsed = Math.max(0, clock.now() - epoch);
  const stage = openingBeat(elapsed, plan);
  if (elapsed >= plan.flight) storyCut();
  if (stage === 'release' && (!props.ready || clock.paused.value)) {
    stop();
    hold.value = true;
    beat.value = 'versus';
    return;
  }
  if (elapsed >= plan.end) {
    finish();
    return;
  }
  if (stage !== beat.value) {
    beat.value = stage;
    if (stage === 'flight') void nextTick(tryFlight);
    else player.value?.pause();
  }
  const next =
    stage === 'flight' ? plan.versus : stage === 'versus' ? plan.release : stage === 'release' ? plan.end : plan.flight;
  timer = clock.later(step, Math.max(1, next - elapsed));
}
function start() {
  if (started || finished || clock.paused.value) return;
  started = true;
  epoch = clock.now();
  step();
}
watch([() => props.ready, clock.paused], ([ready, paused]) => {
  if (paused) player.value?.pause();
  else if (!started) start();
  else if (hold.value && ready) finish();
  else if (beat.value === 'flight') void tryFlight();
});
onMounted(() => {
  window.addEventListener('keydown', keys, true);
  const box = viewport.value!;
  const portrait = box.clientWidth < box.clientHeight * 0.82;
  if (!still) film.value = (portrait ? verticalApproach : approach)[props.light];
  start();
});
onBeforeUnmount(() => {
  finished = true;
  window.removeEventListener('keydown', keys, true);
  stop();
});
</script>
