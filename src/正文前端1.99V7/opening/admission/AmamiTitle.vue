<template>
  <svg class="amami-logotype" viewBox="0 0 758 268" fill="none" role="img" aria-label="天海学园">
    <defs>
      <g :id="keyId">
        <g transform="translate(60 71) scale(1.03 1.1)">
          <path d="M18 5h118l-9 20H83l-3 27h69l-8 20H85q16 39 67 49l-12 23Q93 130 69 91q-20 35-74 54l-7-23q44-14 61-50H2l8-20h44l3-27H10Z" />
        </g>
        <g transform="translate(219 69)">
          <path d="m7 5 31 14-7 20L0 24ZM-1 45l31 12-8 20-30-12Zm17 42 15 11-24 56-19-12Z"/>
          <path d="m54 0 24 2-6 12h84l-8 18H60L46 50 29 40Z" />
          <path d="M51 42h89l-1 37h14l-5 18h-10l-1 19h11l-4 18h-8q-1 22-21 23h-14l-5-17h15q4 0 4-6H31l9-37H26l5-18h12Zm18 17-4 20h52l1-20Zm-8 38-5 19h60l1-19Z" fill-rule="evenodd" />
          <path d="m79 67 16-8 13 15-17 7ZM74 104l16-8 14 15-17 7Z" />
        </g>
        <g transform="translate(381 54) scale(1.04 1.11)">
          <path d="m13 12 20-8 14 24-20 8Zm42-5 22-7 11 26-21 6Zm42 24 18-30 25 4-23 29Z" />
          <path d="M4 33h139v34h-20V51H23v18H4Zm24 28h88v15L87 94h60l-8 19H84v19q0 18-19 18H41l-6-20h21q6 0 6-5v-12H-3l7-19h58v-7l21-10H28Z" />
        </g>
        <g transform="translate(549 57)">
          <path fill-rule="evenodd" d="M1 9h147v150h-23v-7H23v9H1Zm22 19v105h102V28Z" />
          <path d="M42 38h72l-7 16H35ZM32 63h88l-6 16h-22v25q0 5 5 5h5q4 0 4-13l15 5q0 24-14 25H87q-15 0-15-13V79h-9q-1 34-27 49l-12-15q18-11 19-34H27Z" />
        </g>
      </g>
    </defs>
    <g transform="rotate(-4 375 134)">
      <g class="amami-orbits">
        <ellipse cx="389" cy="138" rx="342" ry="62" transform="rotate(-9 389 138)" stroke="#7effff" stroke-width="2" />
        <ellipse cx="389" cy="138" rx="358" ry="70" transform="rotate(-9 389 138)" stroke="white" stroke-dasharray="30 5 2 5 76 13 128 34" />
        <path d="M0 213Q111 174 315 151Q78 201 0 213ZM321 105 717 44 419 102Z" fill="#60fcff"/>
      </g>
      <g class="amami-type">
        <g transform="translate(18 0) skewX(-11)">
          <use :href="'#'+keyId" fill="#12eaff" stroke="#12eaff" stroke-width="8" transform="translate(4 9)"/>
          <use :href="'#'+keyId" fill="#002691" stroke="#072466" stroke-width="7" stroke-linejoin="bevel" transform="translate(3 6)"/>
          <use :href="'#'+keyId" fill="white"/>
        </g>
        <path d="M33 245Q218 215 624 219Q456 221 277 237L80 258Z" fill="#042680"/>
        <path d="M51 241Q280 212 693 213Q360 216 165 237Z" fill="#52ffff"/>
        <path d="M115 244Q366 217 689 218Q365 222 115 244Z" fill="white"/>
      </g>
      <g class="amami-flight">
        <path d="m541 28 173-13-78 55-23-26Z" fill="#082c90"/>
        <path d="m547 20 176-13-98 34Zm71 24 105-37-70 57Z" fill="#fff"/>
        <path d="m618 44-6 22 17-14L723 7Z" fill="#45fcff"/>
        <path d="M304 38Q417 18 608 35Q457 24 304 38ZM718 178q0 22 23 24-21 0-23 24-1-23-25-24 22-1 25-24Z" fill="#fff396"/>
      </g>
      <path d="M70 38q1 24 25 26-22 2-25 25-2-24-27-25 24-2 27-26Zm278 141q1 14 15 15-14 1-15 15-2-14-15-15 13-1 15-15Z" fill="#fff"/>
    </g>
  </svg>
</template>
<script setup lang="ts">
import { useId } from 'vue';
const keyId = 'amami-type-' + useId();
</script>
<style scoped>
.amami-logotype {overflow:visible;display:block;width:100%;filter:drop-shadow(0 6px 17px #052b9773)}
.amami-type,.amami-flight,.amami-orbits {transform-box:fill-box;transform-origin:center}
:global(.am-root[data-motion='full'] .amami-type){animation:amami-sign .76s cubic-bezier(.17,.86,.19,1.18) both}
:global(.am-root[data-motion='full'] .amami-flight){animation:amami-fold 1.1s .16s cubic-bezier(.12,.67,.16,1) both}
:global(.am-root[data-motion='full'] .amami-orbits){animation:amami-trail 1.36s ease-out both}
@keyframes amami-sign{from{opacity:0;translate:-36% 9%;scale:1.22;rotate:-7deg}}
@keyframes amami-fold{from{opacity:0;translate:-130% 42%;scale:.36;rotate:14deg}}
@keyframes amami-trail{from{opacity:0;rotate:-12deg;scale:.56}}
</style>
