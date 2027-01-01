<template>
  <div class="speaker-print" :class="{ 'is-player': player, 'is-chibi': avatars[attempt] }">
    <svg class="print-back" viewBox="0 0 360 252" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern :id="uid" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <circle cx="2" cy="2" r="1.85" fill="#05229c" />
        </pattern>
      </defs>
      <g class="print-burst">
        <path d="M0 63 78 22 37 25 128 4 262-14 241 3 429-46 305 32 377 9 258 142 340 99 208 248 0 242Z" fill="#02061e"/>
        <path d="M0 74 119 10 249-8 216 16 407-37 279 52 360 19 236 165 34 245 0 238Z" fill="#fff"/>
        <path d="M0 82 175 7 128 49 387-26 274 61 351 30 171 209 0 221Z" fill="var(--print-splash)"/>
        <path d="M0 109 337-7 268 47 306 45 0 218Z" :fill="'url(#' + uid + ')'" opacity=".53"/>
        <path d="M0 144 105 92 67 137 351 30 243 119 296 92 151 241H0Z" fill="#073bff"/>
        <path d="M0 182 199 100 136 164 306 67 168 232H0Z" fill="#001678"/>
        <path d="M0 6 113-4 0 28ZM0 35 85 13 0 53ZM226-6 326-50 283-20Z" fill="#06143f"/>
        <path d="M0 2 106-3 0 15ZM0 39 72 23 0 47ZM241-8 317-44 284-21ZM323 39 391-5 345 32Z" fill="#fff"/>
        <path d="M0 21 55 10 0 36ZM290-32 401-61 329-34Z" fill="var(--print-splash)"/>
        <path d="M0 104 36 91 0 118ZM0 126 22 113 0 135Z" fill="#fff"/>
      </g>
    </svg>
    <button type="button" class="print-mask" :disabled="!url" :aria-label="url ? '放大' + name + '的立绘' : name" @click="emit('preview', $event)">
      <img v-if="avatars[attempt]" :src="avatars[attempt]" alt="" decoding="async" draggable="false" @error="attempt++" />
      <DialoguePortrait v-else-if="url" :src="url" :line="line" alt="" decoding="async" draggable="false" />
      <CrowdPortrait v-else />
    </button>
    <svg v-if="mood && mood !== 'neutral'" class="print-mood" viewBox="0 0 360 252" fill="none" aria-hidden="true">
      <g v-if="mood === 'happy'" fill="#ffe84d" stroke="#142463" stroke-width="3.5" stroke-linejoin="round">
        <path d="m57 13 12 13 17-4-8 16 8 16-17-4-12 14-2-18-16-8 16-8Z" />
        <path d="M24 60 28 73 42 77 29 82 24 96 19 82 6 77 19 73Z"/>
      </g>
      <path v-else-if="mood === 'surprised'" d="M49 59 20 16 45 7 61 55ZM28 77 4 68 11 49 38 68ZM74 44 73 5 93 10 84 46Z" fill="#ffe950" stroke="#0a184e" stroke-width="4"/>
      <g v-else-if="mood === 'angry'" stroke-linecap="round" stroke-linejoin="round">
        <path
          v-for="(color, i) in ['#fff','#ff415b']" :key="color" :stroke="color" :stroke-width="i ? 7 : 13"
          d="M54 10Q56 34 35 38M70 9Q69 31 91 30M36 55Q57 48 63 72M81 66Q69 45 97 43" />
      </g>
      <path v-else-if="mood === 'sad'" d="M48 15Q19 46 28 61C39 81 65 67 59 47Z M75 21Q61 40 70 46C82 53 87 38 75 21Z"
        fill="#76deff" stroke="#12316f" stroke-width="4" />
      <path v-else-if="mood === 'shy'" d="M26 62 40 36M48 59 62 33M70 56 84 30"
        stroke="#ff7997" stroke-width="9" stroke-linecap="round" />
      <path v-else-if="mood === 'smug'" d="m48 7 6 26 24 4-23 7-5 26-7-25-24-4 23-8Z"
        fill="#ffe84d" stroke="#142463" stroke-width="4" stroke-linejoin="round" />
    </svg>
    <svg class="print-foam" viewBox="0 0 360 252" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 157 59 193 20 187 88 222 198 217 334 92 288 166 356 131 260 220 326 201 224 253 0 241Z" fill="#030722" />
      <path d="M0 165 41 188 0 178ZM0 191 97 228 206 221 311 124 273 184 343 144 226 241 0 233Z" fill="white" />
      <path d="M0 205 96 231 228 224 341 146 271 211 312 200 222 247 0 235Z" fill="var(--print-splash)"/>
      <path d="M0 219 154 238 90 246 286 225 205 246 45 250 0 246Z" fill="#1344ed"/>
      <path d="M0 245 137 246 41 254ZM175 252 342 225 290 242Z" fill="white"/>
      <path d="m0 137 45 34-45-20ZM238 196 293 125 279 165 347 90 305 159 317 149 265 206 282 173Z" fill="#ffed56"/>
      <g class="print-flare">
        <path d="M253 55 283 47 299 9 300 43 349 31 304 55 299 94 288 62Z" fill="#081241"/>
        <path d="M234 60 288 48 297 15 301 46 355 34 298 56 296 89 287 58Z" fill="#fff"/>
        <path d="m325 64 4 10 16-2-16 7-4 14-2-12-16 2 16-8Z" fill="var(--print-splash)"/>
        <path d="m48 202 5 12 28 5-28 1-6 19-4-20-25-4 25-1Z" fill="#fff"/>
      </g>
    </svg>
  </div>
</template>
<script setup lang="ts">
import { ref, useId } from 'vue';
import type { DialogueMood, DialogueSegment } from '../types/narrative';
import { DialoguePortrait } from './DialoguePortrait';
import { CrowdPortrait } from '../vector/crowd-portrait';
defineProps<{ url?: string; name: string; player: boolean; avatars: string[]; mood?: DialogueMood; line?: DialogueSegment | null }>();
const attempt = ref(0);
const emit = defineEmits<{ preview: [event: MouseEvent] }>();
const uid = 'print-' + useId();
</script>

<style>
.speaker-print {
  --print-splash: #48e8ff;
  position: absolute;
  bottom: var(--rail-space);
  left: max(0px, var(--bp-safe-left, 0px));
  width: var(--print-width);
  height: calc(100% - var(--rail-space) + 2.4cqh);
  z-index: 3;
  pointer-events: none;
  display: none;
}
[data-portrait-size='100'] .has-route:has(.speaker-print) {
  --print-width: min(17.5cqw, 32cqh);
  --text-inset: calc(var(--print-width) + max(.4cqw, var(--bp-safe-left, 0px)));
}
[data-portrait-size='100'] .has-route .speaker-print {
  display: block;
  isolation: isolate;
}
[data-portrait-size='100'] .has-route:has(.speaker-print) .tide-bottom {
  left: max(3.8cqw, var(--bp-safe-left, 0px));
}
[data-portrait-size='100'] .has-route:has(.speaker-print) .tide-name {
  left: calc(var(--text-inset) - 1.6cqw);
  max-width: 30%;
}
[data-portrait-size='100'] .has-route:has(.speaker-print) .tide-line {
  margin-left: var(--text-inset);
}
.speaker-print.is-player { --print-splash: #76ffdf; }
.speaker-print > * {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.speaker-print > svg { overflow: visible; pointer-events: none; }
.tide-dialogue .print-mask {
  appearance: none;
  border: 0;
  padding: 0;
  background: transparent;
  pointer-events: auto;
  cursor: zoom-in;
  clip-path: polygon(0 38%, 5% 15%, 14% -5%, 75% -5%, 82% 18%, 87% 48%, 59% 91%, 21% 92%, 0 74%);
}
.print-mask:focus-visible { background: #ffeb5363; }
.tide-dialogue .print-mask:disabled { cursor: default; pointer-events: none; opacity: 1; }
.print-mask .crowd-portrait { position: absolute; inset: 0 auto auto 2%; width: 74%; height: 108%; }
.print-mask > :is(img, [data-outfit]) {
  position: absolute;
  left: 43%;
  top: -2%;
  height: 388%;
  width: auto;
  max-width: none;
  max-inline-size: none;
  transform: translateX(-50%);
  filter: drop-shadow(-3px 1px #fff) drop-shadow(-6px 4px #041338);
}
.is-midnight-ui .print-mask > :is(img, [data-outfit]) { filter: brightness(.94) drop-shadow(-3px 1px #a1eaff) drop-shadow(-6px 4px #041338); }
.speaker-print.is-chibi .print-mask img {
  left: 41%;
  top: -2%;
  height: 143%;
  filter: drop-shadow(-2px 1px #fff) drop-shadow(2px 2px #041338);
}
@media (prefers-reduced-motion: no-preference) {
  .print-mood { animation: print-mood .36s .14s var(--tide-ease) backwards; transform-origin: 17% 18%; }
  @keyframes print-mood {
    from { scale: .3; rotate: -20deg; opacity: 0; }
    65% { scale: 1.15; }
  }
  .print-burst { transform-origin: 14% 69%; animation: print-in .34s var(--tide-ease) backwards; }
  .print-mask { animation: print-cast .35s var(--tide-ease) backwards; }
  .print-foam { animation: print-ink .3s .055s var(--tide-ease) backwards; }
  .print-flare { transform-box: fill-box; transform-origin: 82% 19%; animation: print-spark .45s .12s ease-out backwards; }
  @keyframes print-in {
    from { scale: .32 .72; opacity: 0; }
    62% { scale: 1.045 1.01; }
  }
  @keyframes print-spark {
    from { scale: .2; opacity: 0; }
    42% { scale: 1.24; }
  }
  @keyframes print-cast { from { translate: -12% 2%; } }
  @keyframes print-ink { from { translate: 12% 8%; opacity: 0; } }
}
</style>
