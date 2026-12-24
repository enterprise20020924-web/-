<template>
  <div class="entry-opponents" :class="{ 'with-note': !!note, waiting: hold, parting: release }">
    <svg v-if="cinematic && !hold" class="a39-aperture" viewBox="-540 -540 1080 1080" fill="none" aria-hidden="true">
      <g class="a39-aperture-wheel">
        <circle r="369" stroke="var(--entry-foil)" stroke-width="6" stroke-dasharray="109 15 5 12" />
        <circle r="389" stroke="#fffcdf" stroke-width="24" stroke-dasharray="2 15" />
        <circle r="414" stroke="var(--entry-foil)" stroke-width="1.5" />
        <g v-for="n in 8" :key="n" :transform="'rotate(' + n * 45 + ')'">
          <path d="M0-472 22-410 0-346-22-410Z" fill="var(--entry-foil)" />
          <path d="M0-472V-346L-22-410Z" fill="#fffbe8" />
          <path d="M0-332 11-58 0 0-11-58Z" fill="var(--cue-spark)" />
          <path d="M44-342Q100-348 201-275L78-300Z" fill="var(--cue-primary)" />
        </g>
      </g>
    </svg>
    <div
      v-for="(actor, i) in [hero, opponent]"
      :key="i"
      class="showdown"
      :class="[i ? 'visitor' : 'host', { 'has-story-art': actor.illustration }]"
      :data-grade="actor.grade"
    >
      <div v-if="cinematic && !hold" class="gaze-echo" aria-hidden="true">
        <img
          v-if="actor.url && !unavailable.has(actor.url)"
          :src="actor.url"
          :style="framingStyles(actor, 'profile')"
          alt=""
          draggable="false"
        />
      </div>
      <div class="theatre">
        <svg class="celestial-map" viewBox="-400 -400 800 800" fill="none" aria-hidden="true">
          <circle r="316" stroke="currentColor" stroke-width="2" opacity=".5" />
          <circle r="341" stroke="currentColor" stroke-width="16" stroke-dasharray="1.4 10" />
          <path d="M-362 4A362 362 0 0 1 217-289M362-4A362 362 0 0 1-217 289" stroke="currentColor" stroke-width="5" />
          <path
            d="M-379 20C-396-356 94-493 305-209Q33-498-379 20ZM-323-20Q-281 401 191 258Q-191 496-323-20Z"
            fill="currentColor"
          />
          <path
            d="M-418 93Q-181-101 391-91M-397 166Q-93-5 355-61"
            stroke="currentColor"
            stroke-opacity=".8"
            stroke-width="1.6"
          />
          <g v-for="n of 12" :key="n" :transform="'rotate(' + n * 30 + ') translate(337 0)'">
            <path v-if="n % 3 === 0" d="M0-29 5-6 33 1 5 6 0 29-6 6-28 0-6-6Z" fill="var(--entry-foil)" />
            <circle v-else r="5.8" fill="currentColor" stroke="var(--entry-foil)" stroke-width="2" />
          </g>
        </svg>
        <svg class="stage-streaks" viewBox="0 0 720 760" preserveAspectRatio="none" aria-hidden="true">
          <path
            d="M0 106 701 22 0 221ZM0 432 666 283 0 570ZM0 720 607 396 0 677Z"
            fill="var(--entry-rush)"
            opacity=".5"
          />
          <path d="M0 36 675 47 0 80ZM0 389 589 244 0 398ZM0 692 548 408 0 704Z" fill="currentColor" opacity=".84" />
        </svg>
        <div class="actor-dolly">
          <img
            v-if="actor.url && !unavailable.has(actor.url)"
            :src="actor.url"
            :style="framingStyles(actor, 'profile')"
            alt=""
            draggable="false"
            @error="unavailable.add(actor.url)"
          />
          <SteelSeal v-else class="hero-crest" />
          <div
            v-if="cinematic && !hold && actor.gaze && !unavailable.has(actor.url)"
            class="iris-plane"
            aria-hidden="true"
          >
            <svg viewBox="-24 -24 48 48" :style="irisPoint(actor, i === 0)">
              <path d="M-42 0-5-3 1-24 4-4 41-1 4 4-2 25-5 3Z" fill="var(--entry-lip)" />
              <path d="M-19 0-4-3 0-19 3-4 19 0 4 3 0 20-3 4Z" fill="#fff" />
              <circle cx="10" cy="-9" r="2" fill="white" />
            </svg>
          </div>
        </div>
        <svg class="entry-brilliance" viewBox="0 0 520 620" fill="none" aria-hidden="true">
          <path d="M20 20L110 21M36 579 66 516M494 22 438 67" stroke="currentColor" stroke-width="1.42" />
          <path
            v-for="(spark, n) in gleam"
            :key="n"
            d="M-17 0-3-3 0-25 3-3 17 0 3 3 0 25-3 3Z"
            :transform="'translate(' + spark[0] + ' ' + spark[1] + ') scale(' + spark[2] + ')'"
            fill="currentColor"
          />
        </svg>
      </div>
      <svg
        v-if="cinematic && !hold"
        class="gaze-trace"
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <g class="gaze-trace-north">
          <path d="M-5 42Q71 82 335 143L247 103 524 158 601 176-8 138Z" fill="var(--entry-night)" />
          <path d="M-10 5Q125 107 387 145L264 109 535 162Q67 119-10 70Z" fill="var(--entry-hue)" />
          <path d="M-12 115Q24 105 186 121L123 101 312 139 570 169-12 130Z" fill="var(--entry-lip)" />
          <path d="M-10 127 592 173M-15 67Q78 99 303 126" stroke="white" stroke-width="2.4" />
          <path d="M12 88Q109 115 303 134" stroke="var(--entry-lip)" stroke-width="8" stroke-dasharray="2 6" />
          <path d="M90 55 130 76 107 55 191 103M397 153 453 150 544 168Z" fill="var(--entry-foil)" />
          <path d="M243 60 246 79 262 84 245 87 239 109 236 89 217 84 237 78Z" fill="#ffffee" />
        </g>
        <g class="gaze-trace-south">
          <path d="M-4 321 551 361 380 376 405 363Q238 407-11 399Z" fill="var(--entry-night)" />
          <path d="M-12 425Q164 420 404 360L343 377 512 362Q277 470-12 458Z" fill="var(--entry-hue)" />
          <path
            d="M-10 324 394 352 97 351 160 373-10 365ZM-10 430Q242 415 378 373Q202 436-10 449Z"
            fill="var(--entry-lip)"
          />
          <path
            d="M0 349 21 373 41 374 20 350ZM29 350 49 374 62 374 45 350ZM53 352 69 374 74 374 60 352Z"
            fill="var(--entry-night)"
          />
          <path d="M-15 322 560 363M-24 417Q220 400 371 372" stroke="#fffdf4" stroke-width="2.5" />
          <path d="M4 405Q192 392 303 376" stroke="var(--entry-lip)" stroke-width="9" stroke-dasharray="2.2 7" />
          <path d="M198 367 269 360 223 379 219 372 158 387Z" fill="var(--entry-foil)" />
        </g>
      </svg>
    </div>
    <div v-if="cinematic && !hold" class="gaze-race" aria-hidden="true">
      <svg class="gaze-split" viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none">
        <path d="M542 163 483 365" stroke="#080e2a" stroke-width="11" />
        <path d="M542 163 528 228 483 365 499 297Z" fill="var(--entry-foil)" />
        <path d="M542 163 483 365" stroke="#ffffec" stroke-width="2.4" />
      </svg>
      <div v-for="n in 2" :key="n" class="gaze-comet" :class="n === 1 ? 'azure' : 'rose'">
        <svg viewBox="-100 -100 200 200" fill="none">
          <path
            d="M-91 0Q-12-5-8-23L0-85Q6-12 25-8L95 0 30 6Q7 9 0 90L-8 33Q-13 8-91 0Z"
            fill="#050d32"
            stroke="currentColor"
            stroke-width="3"
          />
          <path d="M-105 0-20-12 0-107 14-15 106 0 15 13 0 103-16 18Z" fill="currentColor" />
          <path d="M-64 0-11-9 0-63 8-9 64 0 9 9 0 69-8 11Z" fill="#fffef4" />
          <path d="M-52 9A53 53 0 0 1-10-52M53-8A54 54 0 0 1 9 53" stroke="var(--entry-foil)" stroke-width="3" />
          <path d="M-44 36 33-43-24 31Z" fill="#fffce2" />
        </svg>
      </div>
    </div>
    <svg class="versus-edge wide-edge" viewBox="0 0 1440 800" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M853-1 586 801M871-1 604 801" stroke="var(--bar-edge)" stroke-width="7" />
      <path d="M862-8 598 804" stroke="var(--entry-foil)" stroke-width="14" />
      <path d="M870-9 780 300 597 807 687 508Z" fill="#fffdec" />
    </svg>
    <svg class="versus-edge tall-edge" viewBox="0 0 440 840" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M-5 462 447 364M-5 475 447 377" stroke="var(--bar-edge)" stroke-width="4" />
      <path d="M-5 468 446 370" stroke="var(--entry-foil)" stroke-width="7" />
      <path d="M-5 470 163 429 452 367 274 412Z" fill="#fffeef" />
    </svg>
    <div
      v-for="(actor, i) in [hero, opponent]"
      :key="actor.name + i"
      class="a39-name-card"
      :class="[i ? 'visitor' : 'host', { 'wide-name': actor.name.length > 6 }]"
    >
      <svg class="name-stroke" viewBox="0 0 482 111" preserveAspectRatio="none" aria-hidden="true" fill="none">
        <path d="M2 96Q35 19 240 18L482 7 434 51 474 42 400 94 237 105 273 91 11 107Z" fill="var(--entry-hue)" />
        <path d="M12 87Q43 27 117 19L472 5 421 55 450 44 415 80 145 96 206 85Z" fill="#080f28" />
        <path d="M39 85 14 90Q52 22 124 22M33 92 15 103 5 101Z" fill="currentColor" />
        <path d="M86 28Q139 5 352 12M135 99 414 81" stroke="currentColor" stroke-width="2.5" />
        <path d="M427 61 460 40 447 45 475 33 423 76ZM89 96 324 86 285 93Z" fill="#fffcde" />
        <path d="m52 3 5 20 19 4-20 7-6 23-3-22-20-2 21-9Z" fill="var(--entry-foil)" />
      </svg>
      <strong>{{ actor.name }}</strong>
      <i v-if="cinematic && !hold" class="a39-label-spark" aria-hidden="true"></i>
    </div>
    <div v-if="cinematic && !hold" class="a39-vs-contact" aria-hidden="true">
      <svg viewBox="-500 -500 1000 1000" fill="none">
        <g class="vs-wake-blue">
          <path
            d="M-525-61Q-334 130-27 16C-122 87-398 162-525-61ZM-510-62Q-360 60-114 6Q-341 85-510-62Z"
            fill="currentColor"
          />
          <path d="M-531-37Q-364 132-107 58" stroke="white" stroke-width="4" />
        </g>
        <g class="vs-wake-red">
          <path
            d="M515 87Q334-156 20-16C139-124 385-140 515 87ZM496 64Q339-73 108-17Q364-106 496 64Z"
            fill="currentColor"
          />
          <path d="M523 34Q346-133 115-66" stroke="white" stroke-width="4" />
        </g>
        <g class="vs-splinters">
          <circle r="181" stroke="#fffbcb" stroke-width="3" stroke-dasharray="233 41 45 12" />
          <circle r="193" stroke="var(--entry-foil)" stroke-width="6" stroke-dasharray="1.25 7" />
          <g v-for="n in 12" :key="n" :transform="'rotate(' + (n * 30 + 11) + ')'">
            <path d="M-4-258 0-369 8-293Z" fill="#fff9db" />
            <path d="m26-220 14-63 4 28Z" fill="var(--cue-spark)" />
            <path v-if="n % 3" d="m-15-201 23-8 11-28 1 27 25 5-26 7-15 27 3-26Z" fill="var(--entry-foil)" />
          </g>
        </g>
      </svg>
    </div>
    <div class="duel-hub" role="img" aria-label="VS">
      <svg viewBox="-160 -160 320 320" fill="none" class="vertex" aria-hidden="true">
        <defs>
          <linearGradient id="arena-gilt" x1=".29" x2=".84" y1=".19" y2=".85">
            <stop stop-color="#fff9d7" />
            <stop offset=".3" stop-color="#f3b14d" />
            <stop offset=".5" stop-color="#fffdea" />
            <stop offset="1" stop-color="#ffca67" />
          </linearGradient>
          <path
            id="arena-versus"
            d="M-128-53-68-64-55 19-23-61 18-78-46 60-89 62-111-41Z M92-71Q37-65 10-30-5-10 22 5L51 19Q40 35-4 12L-25 47Q15 69 61 42L103 13Q114 1 102-6L57-30Q76-44 109-31L133-66Z"
          />
          <template v-if="cinematic && !hold">
            <clipPath id="a39-left-v"><path d="M-172-140H56L-63 130H-172Z" /></clipPath>
            <clipPath id="a39-right-s"><path d="M56-140H164V130H-63Z" /></clipPath>
          </template>
        </defs>
        <g class="vertex-scale">
          <circle r="104" fill="#0a122b" fill-opacity=".59" stroke="#ffebb6" stroke-width="1.6" />
          <circle r="108" stroke="url(#arena-gilt)" stroke-width="4.5" stroke-dasharray="125 8 55 10" />
          <circle r="118" stroke="#ffe29c" stroke-opacity=".78" stroke-width="7" stroke-dasharray="1 6.72" />
          <path
            d="M-134 30A137 137 0 0 1 73-115M134-30A137 137 0 0 1-73 115M-108 79Q61 65 155-42"
            stroke="url(#arena-gilt)"
            stroke-width="2"
          />
          <path
            v-for="n of 4"
            :key="n"
            :transform="'rotate(' + (n * 90 + 17) + ') translate(0 -117)'"
            d="m0-30 5 23L19 0 5 6 0 29-5 6-19 0-5-7Z"
            fill="#fff3cb"
          />
        </g>
        <g v-if="cinematic && !hold" class="a39-vs-halves" stroke-linejoin="round">
          <g v-for="(half, i) in ['a39-left-v', 'a39-right-s']" :key="half" :class="i ? 'from-right' : 'from-left'">
            <g :clip-path="'url(#' + half + ')'">
              <use href="#arena-versus" fill="currentColor" stroke="#071237" stroke-width="18" />
              <use href="#arena-versus" fill="currentColor" stroke="#fffbea" stroke-width="5" />
            </g>
          </g>
        </g>
        <g class="duel-type" stroke-linejoin="round">
          <use href="#arena-versus" fill="#0b1238" stroke="#0b1238" stroke-width="19" transform="translate(1 6)" />
          <use href="#arena-versus" stroke="#001139" stroke-width="15" fill="url(#arena-gilt)" />
          <use
            href="#arena-versus"
            stroke="url(#arena-gilt)"
            stroke-width="3.5"
            fill="#fffae7"
            transform="translate(0 -4)"
          />
          <path
            d="M-118-56-84-55-72-65-72-47ZM-42 52 6-66-7-48ZM21 43 76 23 54 41ZM63-40 115-44 121-58Z"
            fill="var(--entry-inset)"
          />
          <path d="M-145 99C-77 55 58 51 159-96Q114 23-145 99Z" fill="url(#arena-gilt)" />
          <path d="M99-73 105-96 111-79 130-73 111-68 102-46 100-65 80-71Z" fill="white" />
        </g>
      </svg>
    </div>
    <p v-if="note && !hold" class="a39-duel-note" :title="note">{{ note }}</p>
    <div v-if="hold" class="a39-wait" role="status">正在等候双方入场</div>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import type { Subject } from './framing';
import { framingStyles, irisPoint } from './framing';
import SteelSeal from './SteelSeal.vue';
defineProps<{ hero: Subject; opponent: Subject; note?: string; hold: boolean; release: boolean; cinematic: boolean }>();
const unavailable = ref(new Set<string>());
const gleam = [
  [31, 122, 0.32],
  [411, 51, 0.4],
  [102, 485, 0.7],
  [317, 560, 0.43],
  [112, 71, 0.26],
  [437, 401, 0.67],
  [36, 416, 0.95],
  [474, 322, 0.3],
];
</script>
<style src="./faceoff.scss" lang="scss"></style>
<style src="./duel-motion.scss" lang="scss"></style>
