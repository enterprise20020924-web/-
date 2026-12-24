<template>
  <svg class="tidal-rim" viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid" x1="0" x2="1" y1="0" y2="0">
        <stop stop-color="#4470ff" />
        <stop offset=".36" stop-color="#69fbff" />
        <stop offset=".62" stop-color="#f3fdff" />
        <stop offset="1" stop-color="#5694ff" />
      </linearGradient>
      <linearGradient :id="uid + '-night'" x1="0" x2=".91" y1="0" y2=".34">
        <stop stop-color="#060422" />
        <stop offset=".56" stop-color="#10082e" stop-opacity=".96"/>
        <stop offset=".74" stop-color="#171040" stop-opacity=".77" />
        <stop offset="1" stop-color="#301442" stop-opacity=".23" />
      </linearGradient>
      <pattern :id="uid + '-screen'" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
        <circle cx="2" cy="2" r="1" fill="#ffa3c3" />
      </pattern>
    </defs>
    <g v-if="tide === 'dark'" class="undertow">
      <path d="M0 41 283 0 239 15 480 14 428 26 860 88 831 69 937 81 1200 1V260H0Z" :fill="'url(#' + uid + '-night)'" />
      <path d="M0 41 283 0 239 15 480 14 428 26 860 88 831 69 937 81 1200 1V13L874 102 520 49 329 21 0 68Z" fill="#090323"/>
      <path d="M0 48 251 4 201 22 435 17 417 21 905 94 859 72 915 86 1200 2V10L898 99 366 24 0 65Z" fill="#ff3f77" />
      <path d="M0 61 93 43 0 126ZM1032 250 1200 209V260H1041Z" :fill="'url(#' + uid + '-screen)'" opacity=".55"/>
      <path d="M0 65 174 30 81 58ZM310 20 503 39 349 19ZM532 46 896 90 834 91ZM1051 51 1200 4 1200 13Z" fill="#ffdddd"/>
      <path d="M0 219 218 242 43 238 100 260H0ZM693 260 1200 180V229L1108 212Z" fill="#420b51" opacity=".46" />
      <path d="M881 108 1178 38 1017 84 1095 71 969 103 987 89Z" :fill="'url(#' + uid + '-screen)'" opacity=".7"/>
      <path d="M820 92 900 108 1186 26 902 112ZM958 223 1200 170 1200 178Z" fill="#ef588f"/>
      <path d="M0 240 171 260H0ZM975 260 1200 217 1200 229Z" fill="#ff4b74" />
    </g>
    <g v-else-if="waterPath">
      <path class="reading-curve" :d="waterPath" stroke-width="3" :stroke="'url(#' + uid + ')'" fill="none"/>
      <path class="reading-curve" :d="waterPath" stroke="#a8faff" opacity=".5" fill="none" transform="translate(0 12)" stroke-dasharray="50 7 5 15 2 30"/>
      <path d="M0 190 120 249 59 230 161 260H0Z" fill="#074bed" opacity=".4"/>
      <path d="M0 142 73 220 27 194 44 221 0 207Z" fill="#42f4ff" opacity=".52"/>
    </g>
    <g v-else class="surf-flow">
      <path d="M0 53C345-20 594 69 756 91S1072 81 1200 2Q1050 115 752 97C532 78 308-16 0 57Z" :fill="'url(#' + uid + ')'" />
      <path d="M0 62Q295 1 556 58T985 85Q1113 68 1200 20" fill="none" stroke="#dbffff" opacity=".84" stroke-dasharray="55 3 4 14 2 13 80 6" />
      <path d="M313 14Q428 8 632 57Q387 7 313 14ZM806 87Q1005 123 1196 0Q1044 118 806 87Z" fill="white" opacity=".7"/>
      <g v-if="tide === 'flood'" class="breaking-spray" fill="#bcffff">
        <circle v-for="i in 28" :key="i" :cx="(i*213)%1200" :cy="40+32*Math.cos((i*213%1200+315)/213)+(i%5)*7" :r=".95+i%4*.8" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import type { Tide } from '../engine/gal-camera';
defineProps<{ tide: Tide; waterPath?: string }>();
const uid = 'spray-' + useId();
</script>

<style>
.tidal-rim {
  position: absolute;
  z-index: 2;
  inset: auto 0 0;
  height: 117%;
  width: 100%;
  pointer-events: none;
  overflow: visible;
}
.breaking-spray { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .breaking-spray { animation: breakwater .88s .12s ease-out; }
  .undertow { animation: night-crest .46s var(--tide-ease) backwards; }
  @keyframes breakwater {
    0% { translate: 2% 9%; opacity: 0; }
    40% { translate: 1% -9%; opacity: .94; }
    100% { translate: -2% 2%; opacity: 0; }
  }
  @keyframes night-crest {
    from { clip-path: polygon(0 0,0 0,-25% 100%,0 100%); }
    to { clip-path: polygon(0 0,127% 0,100% 100%,0 100%); }
  }
}
</style>
