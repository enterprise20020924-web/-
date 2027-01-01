<template>
  <div class="tablet-rail">
    <svg class="tablet-case" viewBox="0 0 1400 128" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern :id="mesh" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(23)">
          <circle cx="2" cy="2" r="1.26" fill="currentColor"/>
        </pattern>
        <linearGradient :id="finish" x1="0" x2=".9" y1=".25" y2=".35">
          <stop stop-color="var(--pad-tone)"/>
          <stop offset=".35" stop-color="var(--pad-deep)"/>
          <stop offset=".7" stop-color="var(--pad-deep)"/>
          <stop offset="1" stop-color="var(--pad-tone)"/>
        </linearGradient>
      </defs>
      <path fill="var(--pad-ink)" d="M0 0H1400V117H966L927 126H458L434 117H99L0 128Z"/>
      <path fill="var(--pad-pop)" d="M0 20H1400V114H938L921 122H467L443 112H0Z"/>
      <path :fill="`url(#${finish})`" d="M0 22H1400V109H1008L974 100 914 118H479L411 108H0Z"/>
      <path fill="var(--pad-tone)" d="M0 30H491L319 109H0ZM1400 28H907L1104 108H1400Z"/>
      <path fill="var(--pad-ink)" opacity=".63" d="m296 111 144-79h-49l-95 43 30-30-123 66ZM1400 104 989 73l130 37h281Z"/>
      <path :fill="`url(#${mesh})`" opacity=".39" d="M0 26h213L0 90Zm245 83L466 29h52l-129 80Zm654-79h252l-143 22 66 26Z"/>
      <path fill="var(--pad-pop)" d="m0 125 142-25-42 12 131-9Zm279-17 121-70-38 37 37-10ZM903 30h97l81 21Z"/>
      <path fill="#fff" d="M0 36h62L0 66Zm392 70 79-47-70 28 42-11ZM1398 97l-87 12h89Z"/>
      <path fill="var(--pad-ink)" d="M451 30H957L908 113H492Z"/>
      <path fill="var(--pad-pop)" d="M449 30 485 75 440 39Zm513 0-31 41 22-40Z"/>
      <path d="M481 99 493 114H910L923 95" fill="none" stroke="#fff" stroke-width="1.6"/>
      <path d="m449 68 19 24m-26-15 12 16m488-23-18 25m26-16-10 14" stroke="var(--pad-hot)" stroke-width="4"/>
      <path fill="var(--pad-ink)" d="M0 0H1400V31H0Z"/>
      <path d="M0 30h596l20 5h168l20-5h596" stroke="var(--pad-pop)" stroke-opacity=".68" fill="none" stroke-width="1.5"/>
    </svg>

    <div class="tablet-system">
      <div class="tablet-time">
        <template v-if="bar.date">
          <time>{{ bar.date[5] || bar.date[1] }}</time>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="midnight" fill="var(--pad-pop)" d="M12 1A11 11 0 1 0 23 14 10 10 0 0 1 12 1Zm6 1 1.1 4.9L24 8l-4.9 1-1.1 5-1-5-5-1 5-1.1Z"/>
            <g v-else fill="var(--pad-hot)">
              <circle cx="12" cy="12" r="6.2"/>
              <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" stroke="var(--pad-hot)" stroke-width="2.4"/>
            </g>
          </svg>
          <b>{{ bar.date[2] }}<i>/</i>{{ bar.date[3] }}</b>
          <span>{{ bar.date[4] }}</span>
        </template>
        <time v-else>{{ bar.time }}</time>
      </div>
      <svg class="tablet-camera" viewBox="0 0 148 27" aria-hidden="true">
        <path d="M0 0h148l-13 19q-4 6-12 6H25q-8 0-12-6Z" fill="#020617" stroke="#2d4265" stroke-width="1.4"/>
        <rect x="30" y="10" width="64" height="4" rx="2" fill="#20304c"/>
        <path d="M33 11h56" stroke="#53647d" stroke-width=".7"/>
        <circle cx="111" cy="12" r="7" fill="#0b1325" stroke="#405477" stroke-width="1.4"/>
        <circle cx="111" cy="12" r="4" fill="#163466"/>
        <circle cx="109.5" cy="10" r="1.8" fill="#95effe"/>
      </svg>
      <svg class="tablet-signal" viewBox="0 0 109 22" fill="currentColor" aria-hidden="true">
        <path d="M1 15h4v5H1zm6-4h4v9H7zm6-4h4v13h-4zm6-5h4v18h-4Z"/>
        <path d="M35 8q11-10 23 0m-19 4q7-7 15 0m-11 4q3-3 7 0" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="3.1"/>
        <circle cx="46.5" cy="19" r="1.65"/>
        <rect x="71" y="3" width="32" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2.2"/>
        <path d="M106 8q4 3 0 7ZM74 6h26v10H74Z"/>
        <path d="M88 3 82 12h5l-1 7 7-10h-5Z" fill="var(--pad-ink)"/>
      </svg>
    </div>

    <button
      type="button" class="tablet-place" :aria-label="bar.location + '，' + bar.time + '，打开校园地图'"
      :title="bar.location + ' · 打开校园地图'"
      @pointerenter="bar.mapWarm.arm" @pointerleave="bar.mapWarm.cancel"
      @focus="bar.mapWarm.arm" @blur="bar.mapWarm.cancel" @click="bar.openMap">
      <svg class="place-mark" viewBox="0 0 90 78" aria-hidden="true">
        <path fill="var(--pad-ink)" d="M10 18 86 2 78 61 47 62 14 78 21 63 0 66Z"/>
        <path fill="var(--pad-pop)" d="m8 37 3-19L85 6 73 56 44 61 18 73l8-13-22 3Z"/>
        <path fill="#fff" d="M8 9 72 5 80 43 33 51 7 65 12 49 0 50Z"/>
        <path fill="var(--pad-ink)" d="M16 15 66 9 73 39 31 46 14 56 17 44 7 45Z"/>
        <path fill="#fff" d="m21 25 8-1-1 8-8 1Zm14-2 8-1-1 8-8 1Zm14-2 8-1-1 8-8 1Z"/>
        <path fill="var(--pad-hot)" d="M70 77Q55 62 55 53a15 15 0 1 1 30 0Q85 62 70 77Z" stroke="var(--pad-ink)" stroke-width="3"/>
        <circle cx="70" cy="53" r="5.2" fill="var(--pad-ink)"/>
      </svg>
      <strong :class="{ 'is-long': bar.location.length > 7 }">{{ bar.location }}</strong>
      <svg class="place-jump" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M2 5h7l8 11-11 11H0l10-11ZM15 5h7l8 11-11 11h-7l11-11Z" fill="currentColor"/>
      </svg>
    </button>

    <nav class="tablet-apps" aria-label="剧情功能">
      <button
        v-for="tool in bar.tools"
        :key="tool.id"
        :class="['tablet-launch', 'is-' + tool.id]"
        :title="tool.title"
        :aria-label="tool.title"
        type="button"
        @click="tool.open($event)"
        @pointerenter="tool.warm?.arm()" @pointerleave="tool.warm?.cancel()"
        @focus="tool.warm?.arm()" @blur="tool.warm?.cancel()">
        <svg viewBox="0 0 60 58" aria-hidden="true" class="app-sticker">
          <path fill="var(--pad-ink)" d="M9 3h44l6 7-4 38-7 9H4L0 48l3-37Z"/>
          <path fill="var(--app-shadow)" d="M6 10 52 6l5 4-3 36-8 8H7l-5-7Z"/>
          <path fill="#fff" d="M12 1h40l6 7-5 35-8 6H7l-5-6 4-35Z"/>
          <path fill="var(--app-face)" d="M13 4h37l5 5-5 32-6 5H9l-4-5L9 9Z"/>
          <path fill="var(--app-shadow)" opacity=".54" d="m5 41 50-32-5 32-6 5H9Z"/>
          <path fill="#fff" opacity=".38" d="M13 5h29L8 24 10 9Z"/>
          <path fill="var(--app-edge)" d="M8 49h33l-3 3H10ZM45 46l8-9-2 7Z"/>
          <g v-if="tool.id === 'chest'" stroke="var(--pad-ink)" stroke-linejoin="round" stroke-width="2.4">
            <path fill="#ffffff" d="m15 16 16-8 15 8-2 17-15 9-15-9Z"/>
            <path fill="var(--pad-pin)" d="m31 23 15-7-2 17-15 9Z"/>
            <path fill="var(--pad-hot)" d="m15 16 16-8 15 8-15 7Z"/>
            <path d="m23 12 15 8-1 8" fill="none"/>
          </g>
          <g v-else-if="tool.id === 'trace'" stroke="var(--pad-ink)" stroke-width="2.5" stroke-linejoin="round">
            <path fill="#fff" d="M27 9 31 22 44 26 31 30 24 42 21 30 10 26 23 22Z"/>
            <path fill="var(--pad-hot)" d="m43 6 1 7 7 2-7 3-3 7-1-7-7-2 7-3Z"/>
            <path d="M42 33v9m-5-5h10" stroke="#fff"/>
          </g>
          <g v-else-if="tool.id === 'star'" stroke-linejoin="round">
            <ellipse cx="30" cy="25" rx="22" ry="7.8" fill="none" stroke="var(--pad-ink)" stroke-width="3.7" transform="rotate(-31 30 25)"/>
            <path fill="var(--pad-hot)" stroke="var(--pad-ink)" stroke-width="2.5" d="M35 7 37 20 49 24 36 29 28 44 24 31 12 25 27 20Z"/>
            <path fill="#fff" d="m34 11-3 15-15-1 12-4ZM31 26 44 24 35 28 28 40Z"/>
            <circle cx="15" cy="13" r="2.8" fill="#fff"/>
          </g>
          <g v-else stroke="var(--pad-ink)" stroke-width="2.2" stroke-linejoin="round">
            <path fill="#fff" d="m13 16 12-4 10 5 13-5-3 24-13 5-11-5-11 4Z"/>
            <path fill="var(--pad-leaf)" d="m25 12 10 5-3 24-11-5Z"/>
            <path fill="var(--pad-pin)" d="M36 31c-4-6-9-10-9-16a10 10 0 0 1 20 0c0 6-5 10-11 16Z"/>
            <circle cx="37" cy="15" r="3.6" fill="#fff" stroke="none"/>
          </g>
        </svg>
        <span>{{ tool.label }}</span>
        <sup v-if="tool.badge">{{ tool.badge }}</sup>
      </button>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import type { ChatTabletContext } from './SkyHeader.vue';

defineProps<{ bar: ChatTabletContext; midnight: boolean }>();
const mesh = 'tablet-grid-' + useId();
const finish = 'tablet-case-' + useId();
</script>
