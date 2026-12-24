<template>
  <div
    v-show="active"
    class="a39-action-scene a39-console-shot"
    aria-hidden="true"
    data-side="enemy"
    :data-scene="cue?.decision"
    :style="{ '--life': (cue?.duration ?? 0) + 'ms' }"
  >
    <div class="a39-hijack"></div>
    <svg viewBox="0 0 1200 720" class="a39-bezel" preserveAspectRatio="none">
      <g fill="none" stroke="#8be8ff" stroke-width="3">
        <path d="M14 249V69h78V16h315m368 0h327v53h84v181M14 476v170h108v56h298m360 0h309v-56h97V476" />
        <path d="M20 236V76h80V25h202M813 25h282v50h82v126" />
      </g>
      <g
        v-for="i in 12"
        :key="i"
        :transform="'translate(' + (i * 88 - 8) + ' ' + (i % 2 ? 50 : 643) + ')'"
        fill="#635de8"
      >
        <path d="M0 0h49v12H0zm55 0h9v12h-9ZM14 18h21v5H14Z" />
      </g>
    </svg>
    <div class="a39-pressure-eye" :class="{ 'is-pad': deadline, 'is-playing': playing }">
      <img
        v-if="active && !deadline"
        :src="enemy.url"
        alt=""
        :style="framingStyles(enemy, enemy.grade === 'A' ? 'eyes' : 'bust')"
      />
      <template v-if="deadline">
        <img :src="padZero" class="a39-device" alt="" />
        <img v-if="!reduced" :src="padStandby" class="a39-device is-on" alt="" />
      </template>
      <video
        v-if="lastStar && warm && !reduced"
        v-show="deadline && playing"
        ref="film"
        class="a39-device"
        :src="lastStar"
        muted
        playsinline
        preload="auto"
        aria-hidden="true"
        @playing="playing = true"
        @ended="playing = false"
      />
    </div>
    <template v-if="active && cue">
      <div v-if="!deadline" class="a39-stolen-seal"><SteelSeal broken /></div>
      <svg class="a39-fractures" viewBox="0 0 1200 720" preserveAspectRatio="none" fill="none" stroke="white">
        <path
          v-for="i in 12"
          :key="i"
          :transform="'rotate(' + (i * 30 + (i % 3) * 7) + ' 600 360)'"
          :d="cracks[i % 3]"
          pathLength="100"
        />
      </svg>
      <div class="a39-eden-cue">
        <span
          >{{ cue.label }}<template v-if="cue.charge"> {{ cue.charge[0] }} → {{ cue.charge[1] }} 星</template></span
        >
        <strong>{{ cue.name }}</strong>
        <b v-if="!deadline">忍耐力成算 +{{ EDEN.awakeningDefense }}% 每回合 −{{ EDEN.defenseDecay }}%</b>
        <b v-else class="a39-five">
          <i v-for="n in EDEN.finishHits" :key="n" :style="{ '--n': n }"></i>
          {{ EDEN.finishHits }} 连击
        </b>
      </div>
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed, watch, ref, onBeforeUnmount } from 'vue';
import { bossState } from '../bossSystem';
import { EDEN } from '../encounterRules';
import { framingStyles, type Subject } from './framing';
import type { SceneCue } from './director';
import { arenaClock } from './clock';
import { lastStar, padStandby, padZero } from './cameras';
import SteelSeal from './SteelSeal.vue';

const props = defineProps<{ enemy: Subject; cue?: SceneCue; reduced: boolean }>();
const film = ref<HTMLVideoElement>();
const playing = ref(false),
  warm = ref(false);
const active = computed(() => props.cue?.decision === 'eden' || props.cue?.decision === 'deadline');
const deadline = computed(() => props.cue?.decision === 'deadline');
const cracks = [
  'M609 354 652 335l53 10 84-37 33 27 65-40 21-3 77-36 130 10 300-73M781 310l47-61 77-20',
  'M601 361l143-22 87-40 83 8 79 17 183-96 205-48m-548 119 43-51 18-74',
  'M608 356l70 8 54-88 120 30 79-83 230 7 170-109',
];
watch(
  () => bossState.edenCountdown,
  count => {
    if (count <= EDEN.bindCost + EDEN.turnCost) warm.value = true;
  },
  { immediate: true },
);
watch(deadline, show => {
  if (!show || props.reduced) return;
  warm.value = true;
});
watch(
  [deadline, film, arenaClock.paused],
  async ([show, video, paused]) => {
    if (!video) return;
    if (!show || paused) {
      video.pause();
      if (!show) {
        playing.value = false;
        video.currentTime = 0;
      }
      return;
    }
    try {
      await video.play();
    } catch (e) {
      if (e instanceof DOMException && ['AbortError', 'NotAllowedError', 'NotSupportedError'].includes(e.name)) {
        playing.value = false;
        return;
      }
      throw e;
    }
  },
  { flush: 'post' },
);
onBeforeUnmount(() => film.value?.pause());
</script>
