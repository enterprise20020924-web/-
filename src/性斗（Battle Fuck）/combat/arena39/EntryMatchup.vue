<template>
  <section class="entry-matchup" :class="stellar ? 'star-meeting' : 'live-break'" aria-label="天海学园第 39 号竞技场">
    <template v-if="!stellar">
      <svg class="air-sky" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="radio-sky" x2=".89" y2=".33">
            <stop stop-color="#040d75" />
            <stop offset=".53" stop-color="#0049fc" />
            <stop offset="1" stop-color="#0098fc" />
          </linearGradient>
          <pattern id="radio-dots" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(21)">
            <circle cx="4" cy="4" r="1.75" fill="#77e7ff" />
          </pattern>
        </defs>
        <path d="M0 0H1440V810H0Z" fill="url(#radio-sky)" />
        <path d="M0 0H920Q337 277 0 706ZM844 810Q1361 386 1440 148V810Z" fill="#081779" />
        <path
          d="M-20 422Q193 96 484-10H1130Q689 93-20 422ZM851 810Q1312 411 1527 384V810Z"
          fill="url(#radio-dots)"
          opacity=".56"
        />
        <path
          d="M-80 768Q318 44 1150-32C348 109 168 568-80 768M532 848Q1243 613 1452 230Q1192 707 532 848"
          fill="#00eeff"
        />
        <path d="M476 842C1280 628 1495 91 1543 30Q1517 562 476 842Z" fill="#0153ef" />
        <path d="M-12 791Q265 242 823 34M869 797Q1332 536 1472 234" fill="none" stroke="#85f7ff" stroke-width="4" />
        <path
          d="M-19 600Q330 175 788 45M914 791Q1282 561 1508 114"
          fill="none"
          stroke="#e4fdff"
          stroke-width="10"
          stroke-dasharray="2 14"
        />
      </svg>
      <div class="broadcast-burst">
        <div class="anchor-art">
          <svg class="on-air-halo" viewBox="-350 -350 700 700" fill="none" aria-hidden="true">
            <circle r="296" fill="#3e37ea" stroke="#020d59" stroke-width="40" />
            <circle r="290" stroke="#00f5ff" stroke-width="12" />
            <circle r="312" stroke="#c6f9fe" stroke-width="10" stroke-dasharray="2 13" />
            <path d="M-315 23C-339-259 31-429 247-197Q-26-448-315 23Z" fill="#fcfbf1" />
            <path d="M-319 115Q-166 477 216 253C-113 526-391 245-319 115Z" fill="#fd4e96" />
            <path d="m192-245 9 41 42 8-42 11-9 47-13-47-43-11 44-8Z" fill="#ffea50" />
          </svg>
          <img
            v-if="announcer"
            :src="announcer"
            :class="{ connected }"
            class="live-guest"
            draggable="false"
            alt="极其猫"
            @load="connected = true"
            @error="fallback++"
          />
          <svg v-if="!connected" class="channel-cat" viewBox="0 0 260 240" fill="none" aria-hidden="true">
            <path
              d="M26 99 16 18 95 52Q120 40 168 49L231 9 224 92C273 204 177 228 119 226Q-10 216 26 99Z"
              fill="#b89cff"
              stroke="#16145c"
              stroke-width="8"
              stroke-linejoin="round"
            />
            <path d="M36 72 29 38 66 58M195 51 220 30 215 69" fill="#ff9dc8" />
            <path
              d="M53 114 91 128 56 140M153 151Q136 180 120 155 104 178 93 154M153 125Q178 101 199 120"
              stroke="#311a67"
              stroke-width="11"
              stroke-linecap="round"
            />
            <path
              d="M178 34 187 57 216 64 192 76 187 104 173 79 145 75 170 60Z"
              fill="#fff36a"
              stroke="#52388e"
              stroke-width="3"
            />
          </svg>
          <svg class="channel-mic" viewBox="0 0 148 230" aria-hidden="true">
            <g transform="rotate(15 74 108)" stroke="#050e42" stroke-width="7">
              <path d="M68 125H83V227H68Z" fill="#8cb9ed" />
              <path d="M21 72V89A53 53 0 0 0 127 89V70" fill="none" stroke-width="20" />
              <path d="M21 72V89A53 53 0 0 0 127 89V70" fill="none" stroke="#ffedaf" stroke-width="9" />
              <rect x="34" y="9" width="80" height="117" rx="39" fill="#fff6d8" />
              <rect x="44" y="19" width="60" height="97" rx="29" fill="#071345" stroke-width="3" />
              <path d="M61 35H87M54 48H94M54 61H94M54 74H94" stroke="#6ffaff" stroke-width="6" stroke-linecap="round" />
              <circle cx="74" cy="98" r="7" stroke="none" fill="#ff5499" />
            </g>
          </svg>
        </div>
        <div class="dispatch-type">
          <div class="station-sign"><i></i>极其猫实况台 <b>FM 39.0</b></div>
          <h1>
            <svg viewBox="0 0 710 212" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <path d="M0 194Q124 19 412 22L702 3 633 87 698 62 574 172 384 186 450 166 17 210Z" fill="#021250" />
              <path
                d="M10 172Q53 61 302 18Q128 62 10 172M102 200Q448 167 658 114L615 159 680 135 570 181Z"
                fill="#2ff9ff"
              />
              <path d="M12 45 73 29 99 1 101 23 158 21 94 47 64 100 60 55Z" fill="#ffed69" />
              <path d="M563 36Q682 15 692 1M55 192 407 161" stroke="#fff" stroke-width="4" />
            </svg>
            <span>临时<b>插播</b></span
            ><i>!</i>
          </h1>
          <div class="dispatch-pair" :class="{ 'long-call': longCall }">
            <b>{{ hero.name }}</b>
            <svg viewBox="0 0 46 48" aria-hidden="true" fill="#fff36a">
              <path d="M1 10 21 18 40 1 31 19 46 25 29 31 16 48 17 31 0 33 13 23Z" />
            </svg>
            <b>{{ opponent.name }}</b>
          </div>
          <div class="dispatch-site"><span>第 39 号竞技场</span></div>
        </div>
      </div>
      <div class="air-spectrum" aria-hidden="true">
        <i v-for="(h, i) in waveform" :key="i" :style="{ '--level': h, '--lag': (i % 7) * -27 + 'ms' }"></i>
      </div>
    </template>
    <template v-else>
      <svg class="star-dome" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
        <defs>
          <pattern id="pass-stars" patternUnits="userSpaceOnUse" width="221" height="171" patternTransform="rotate(16)">
            <circle cx="22" cy="9" r=".76" fill="#fff" />
            <circle cx="65" cy="94" r="1.31" fill="#ccfaff" />
            <path d="m146 14 1.4 4 4 1-4 1-1.4 4-1-4-4-1 4-1Z" fill="#ffeacc" />
            <circle cx="130" cy="118" r=".76" fill="#fff" />
            <circle cx="191" cy="151" r="1.2" fill="#dfddff" />
            <circle cx="28" cy="153" r="1.05" fill="#ffeab5" />
          </pattern>
          <linearGradient id="meridian-duel">
            <stop stop-color="#68e5f7" />
            <stop offset=".46" stop-color="#fffde1" />
            <stop offset="1" stop-color="#f9bb84" />
          </linearGradient>
        </defs>
        <path d="M0 0H1440V900H0Z" fill="url(#pass-stars)" />
        <g transform="translate(720 450)">
          <g class="ephemeris">
            <circle r="413" stroke="#ffdf9f" opacity=".35" />
            <circle r="390" stroke="#f4ddad" stroke-width="8" opacity=".47" stroke-dasharray="1 9.21" />
            <circle r="348" stroke="#ffdfa3" stroke-width="1.2" opacity=".68" stroke-dasharray="260 20 60 15" />
            <path
              v-for="n in 8"
              :key="n"
              :transform="'rotate(' + 45 * n + ') translate(0 -413)'"
              d="M0-18 4-5 15 0 3 5 0 18-4 5-16 0-4-5Z"
              fill="#fff0c5"
            />
          </g>
          <ellipse
            rx="818"
            ry="255"
            transform="rotate(-24)"
            stroke="url(#meridian-duel)"
            opacity=".51"
            stroke-width="1.5"
          />
          <ellipse rx="805" ry="258" transform="rotate(24)" stroke="url(#meridian-duel)" opacity=".4" />
          <path d="M-869 44Q-71-402 720 280M-810-38Q-34 386 785-188" stroke="#9dc4ed" stroke-opacity=".31" />
        </g>
      </svg>
      <div class="crossing">
        <div class="crossing-site">天海学园 <i></i> 第 39 号竞技场</div>
        <div
          v-for="(actor, i) in [hero, opponent]"
          :key="i"
          class="crossing-star"
          :class="[i ? 'sunset' : 'lagoon', { 'long-call': actor.name.length > 6 }]"
        >
          <div class="sighting">
            <div class="sighting-glass">
              <img
                v-if="actor.url && !missing.has(actor.url)"
                :src="actor.url"
                :style="avatarStyle(actor)"
                alt=""
                draggable="false"
                @error="missing.add(actor.url)"
              />
              <SteelSeal v-else />
            </div>
            <svg viewBox="-100 -100 200 200" fill="none" aria-hidden="true">
              <circle r="85" stroke="currentColor" stroke-width="2" />
              <circle r="92" stroke="currentColor" stroke-width="1.5" stroke-dasharray="130 14 20 13" />
              <path d="M-89 6A89 89 0 0 1 0-89M90 0A90 90 0 0 1 0 90" stroke="#ffe9c0" stroke-width="3" />
              <path d="M0-105 6-92 0-80-6-92ZM0 104 6 92 0 80-6 92Z" fill="#ffe0a1" />
            </svg>
          </div>
          <strong>{{ actor.name }}</strong>
        </div>
        <div v-for="n in 2" :key="'runner-' + n" class="star-runner" aria-hidden="true"><i></i></div>
      </div>
    </template>
    <div class="broadcast-iris" aria-hidden="true">
      <svg viewBox="-125 -125 250 250" fill="none">
        <defs>
          <linearGradient id="iris-rim" x2=".69" y2=".75">
            <stop stop-color="#fff3c6" />
            <stop offset=".25" stop-color="#e39d40" />
            <stop offset=".62" stop-color="#ffedb1" />
            <stop offset="1" stop-color="#c78434" />
          </linearGradient>
          <radialGradient id="iris-vault" cx=".52" cy=".06" r=".93">
            <stop stop-color="#355987" />
            <stop offset=".56" stop-color="#182c53" />
            <stop offset="1" stop-color="#061538" />
          </radialGradient>
        </defs>
        <circle r="105" fill="#0a132f" stroke="url(#iris-rim)" stroke-width="5" />
        <circle r="99" fill="url(#iris-vault)" stroke="#f5d8a3" />
        <circle r="93" stroke="#ffe1a2" stroke-width="6" stroke-dasharray="1.5 4.587" />
        <circle r="86" stroke="#e9b46b" stroke-width="2" />
        <circle r="79" stroke="#88f8ff" stroke-width="2" stroke-dasharray="18 13" />
        <circle r="71" stroke="url(#iris-rim)" stroke-width="3" />
        <g v-for="n in 4" :key="n" :transform="'rotate(' + (n * 90 + 45) + ')'">
          <path d="M0-104 4-95 0-86-4-95Z" fill="#a4f6ff" />
          <path d="M0-65 18-18 0 0-18-18Z" fill="url(#iris-rim)" />
          <path d="M0-65 0-21-18-18Z" fill="#fff6c8" />
          <path d="M0-65 18-18 0-21Z" fill="#df8d34" />
          <path d="M-33-33-8-17 0 0-17-8Z" fill="#87e9ff" />
          <path d="M-33-33-8-17 0 0Z" fill="#2c7eae" />
        </g>
        <ellipse rx="121" ry="66" stroke="url(#iris-rim)" stroke-width="1.2" transform="rotate(-32)" />
      </svg>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { JIKIMAO_CHIBI_URLS } from '../announcer/stage';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import { avatarStyle, type Subject } from './framing';
import SteelSeal from './SteelSeal.vue';

const props = defineProps<{ hero: Subject; opponent: Subject; stellar: boolean }>();
const fallback = ref(0);
const connected = ref(false);
const missing = ref(new Set<string>());
const announcer = computed(() => {
  const path = JIKIMAO_CHIBI_URLS[fallback.value];
  return path && (getEmbeddedCombatContext()?.peekCachedImage?.(path) ?? path);
});
const longCall = computed(() => Math.max(props.hero.name.length, props.opponent.name.length) > 6);
const waveform = Array.from({ length: 76 }, (_, i) => 0.13 + 0.84 * Math.abs(Math.sin(i * 0.27) * Math.cos(i * 1.42)));
</script>
<style src="./matchup.scss" lang="scss"></style>
