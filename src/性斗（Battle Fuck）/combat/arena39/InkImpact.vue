<template>
  <div
    class="a39-action-scene"
    aria-hidden="true"
    :data-side="cue.side"
    :data-fx="cue.style"
    :data-scene="cue.decision"
    :class="{ 'is-critical': cue.critical, 'is-self': cue.self }"
    :style="{ '--life': cue.duration + 'ms' }"
  >
    <template v-if="cue.decision === 'vacuum'">
      <div v-for="(subject, i) in [player, enemy]" :key="i" class="a39-vacuum-pane">
        <img :src="subject.url" alt="" :style="glance(subject, closeEyes)" />
      </div>
      <i class="a39-vacuum-line"></i>
    </template>
    <template v-else-if="cue.decision">
      <div v-if="cue.decision === 'break'" class="a39-last-frame">
        <div class="a39-trichrome"></div>
        <img :src="opposite.url" :style="framingStyles(opposite, 'profile')" alt="" />
        <svg class="a39-print" viewBox="0 0 1400 800" preserveAspectRatio="none">
          <defs>
            <pattern id="a39-screen" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(22)">
              <circle cx="4" cy="4" r="2.35" fill="#190e23" />
            </pattern>
          </defs>
          <path
            d="M0 85H540L0 390ZM0 680L344 557 251 790H0Zm1400-33L766 484l634-94ZM1400 52l-372 121L1400 94Z"
            fill="url(#a39-screen)"
          />
          <g v-for="i in 19" :key="i" :transform="'rotate(' + (i * 19 + 3) + ' 628 319)'">
            <path
              :d="'M' + (946 + 47 * (i % 7)) + ' 314 1530 ' + (249 + (i % 7) * 9) + 'l-121 34 270-20-54 30Z'"
              :fill="i % 4 === 0 ? '#ffcd63' : i % 3 === 0 ? '#160b1a' : '#fff5e8'"
            />
          </g>
        </svg>
      </div>
      <div v-if="cue.decision === 'undertow' || cue.decision === 'tide'" class="a39-tide-panel">
        <svg viewBox="0 0 1200 600" preserveAspectRatio="none">
          <g v-for="i in 9" :key="i" :transform="'translate(0 ' + (i - 1) * 36 + ')'">
            <path
              d="M0 107Q104 5 255 82T539 63T891 79T1200 54V600H0Z"
              :fill="i % 2 ? '#037191' : '#165484'"
              fill-opacity=".35"
              stroke="#9eecf8"
              stroke-width="5"
            />
          </g>
        </svg>
      </div>
      <div v-else-if="cue.decision === 'mirror' || cue.decision === 'release'" class="a39-mirror-panel">
        <div v-for="i in 7" :key="i" :style="{ '--slot': i - 4 }">
          <img :src="enemy.url" alt="" :style="framingStyles(enemy, 'full')" />
        </div>
      </div>
      <div v-if="cue.rank === 6" class="a39-ruling"><SteelSeal :broken="cue.decision !== 'break'" /></div>
      <div class="a39-decision-label">
        <strong>{{ cue.name }}</strong
        ><small>{{ cue.label }}</small>
      </div>
    </template>
    <template v-else>
      <svg
        v-if="cue.style === 'impact' || cue.critical"
        class="a39-speed-ink"
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="a39-dots" patternUnits="userSpaceOnUse" width="11" height="11">
            <circle cx="5.5" cy="5.5" r="2.6" fill="#130f1c" />
          </pattern>
        </defs>
        <path fill="url(#a39-dots)" d="M0 0h1029L0 313ZM0 450l493 270H0Zm1200-362L873 719h327Z" />
        <path
          v-for="i in 73"
          :key="i"
          :transform="'rotate(' + (i * 360) / 73 + ' 600 360)'"
          :d="'M' + (741 + ((i * 29) % 207)) + ' 361 1543 ' + (306 + (i % 8) * 4) + 'V360Z'"
          :fill="i % 3 === 0 ? 'var(--strike-color)' : i % 2 ? '#f7fcff' : '#040a39'"
        />
      </svg>
      <div v-if="cue.style === 'spirit'" class="a39-type-cut">
        <strong>{{ cue.name }}</strong>
        <img v-if="actor.url" :src="actor.url" :style="framingStyles(actor, 'bust')" alt="" />
      </div>
      <svg
        v-if="cue.style === 'bind'"
        class="a39-lock-cut"
        viewBox="0 0 1200 720"
        fill="none"
        preserveAspectRatio="none"
      >
        <g
          v-for="i in 4"
          :key="i"
          :transform="'translate(600 ' + (232 + 55 * i) + ') rotate(' + (i % 2 === 1 ? 16 : -18) + ')'"
        >
          <path d="M-900 0H900" stroke="#1d1021" stroke-width="32" />
          <path d="M-900 0H900" stroke="var(--strike-color)" stroke-width="23" />
          <path d="M-900 0H900" stroke="#250b1a" stroke-width="20" stroke-dasharray="37 5" />
          <path d="M-900 0H900" stroke="#ffcd63" stroke-width="4" stroke-dasharray="21 21" />
        </g>
      </svg>
      <svg
        v-if="cue.style === 'charm' || cue.style === 'recover'"
        class="a39-prism"
        viewBox="-265 -265 530 530"
        fill="none"
        stroke="currentColor"
      >
        <g v-for="i in 4" :key="i" :style="{ '--i': i }">
          <circle :r="i * 45" stroke-width="3.6" />
          <circle :r="i * 45 + 7" stroke-width="1.4" stroke-dasharray="5 12" />
          <path
            v-for="k in 9"
            :key="k"
            d="M0-12 3-3 13 0 3 3 0 12-3 3-13 0-3-3Z"
            fill="currentColor"
            :transform="'rotate(' + (k * 40 + 17 * i) + ') translate(0 ' + i * 45 + ')'"
          />
        </g>
      </svg>
      <div v-if="cue.critical" class="a39-crit-frame">
        <img :src="actor.url" alt="" :style="framingStyles(actor, actor.grade === 'A' ? 'eyes' : 'bust')" />
      </div>
      <div class="a39-tagline">
        <span>{{ cue.label }}</span
        ><strong>{{ cue.name }}</strong>
      </div>
      <div v-if="cue.contract" class="a39-gold-price">
        <SteelSeal />
        <strong>×{{ cue.contract.rate }}</strong>
        <b>下次耐力</b>
        <span v-if="cue.contract.debt">债务 {{ cue.contract.debt }}</span>
      </div>
      <div v-if="cue.charge" class="a39-charged">
        <span>倒计时</span>
        <b>{{ cue.charge[0] }} → {{ cue.charge[1] }}</b>
        <svg
          v-for="i in EDEN.turns"
          :key="i"
          :class="{ filled: i <= cue.charge[1], gained: i > cue.charge[0] && i <= cue.charge[1] }"
          :style="{ '--i': i }"
          viewBox="0 0 28 28"
        >
          <path d="m14 1 4 8 9 2-6 6 2 10-9-5-9 5 2-10-6-6 9-2Z" fill="currentColor" />
        </svg>
      </div>
      <div v-if="contact" :key="contact.index" class="a39-contact" :class="{ 'is-dodge': contact.hit.isDodged }">
        <b v-if="!contact.hit.isDodged">{{ contact.hit.damage }}</b>
        <span v-if="contact.hit.isDodged">完全闪避</span><span v-else-if="contact.hit.isPartiallyDodged">部分闪避</span>
        <small v-if="cue.hits.length > 1">{{ contact.index + 1 }} / {{ cue.hits.length }}</small>
      </div>
    </template>
  </div>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import type { SceneCue, Hit } from './director';
import { framingStyles, glance, type Subject } from './framing';
import { EDEN } from '../encounterRules';
import SteelSeal from './SteelSeal.vue';
const props = defineProps<{ cue: SceneCue; contact?: { hit: Hit; index: number }; player: Subject; enemy: Subject }>();
const actor = computed(() => props[props.cue.side]);
const opposite = computed(() => (props.cue.side === 'player' ? props.enemy : props.player));
const closeEyes = computed(() => props.player.grade === 'A' && props.enemy.grade === 'A');
</script>
<style src="./impact.css"></style>
