<template>
  <svg class="career-node-art" :class="{'is-lit':lit}" viewBox="-64 -64 128 128" fill="none" aria-hidden="true">
    <defs>
      <radialGradient :id="prefix + '-blue-face'"><stop stop-color="#0360ab"/><stop offset=".65" stop-color="#073b78"/><stop offset="1" stop-color="#001e53"/></radialGradient>
      <radialGradient :id="prefix + '-gold-face'"><stop stop-color="#626445"/><stop offset=".47" stop-color="#4e5a50"/><stop offset=".76" stop-color="#4d5848"/><stop offset="1" stop-color="#d0bb42"/></radialGradient>
      <radialGradient :id="prefix + '-blue-rim'"><stop offset=".73" stop-color="#347dc1" stop-opacity="0"/><stop offset=".85" stop-color="#8ce8ff"/><stop offset=".9" stop-color="#fff"/><stop offset=".94" stop-color="#4ea8e1"/><stop offset="1" stop-color="#003874"/></radialGradient>
      <radialGradient :id="prefix + '-gold-rim'"><stop offset=".72" stop-color="#dec22f" stop-opacity="0"/><stop offset=".83" stop-color="#e6cb26"/><stop offset=".89" stop-color="#fffcd5"/><stop offset=".93" stop-color="#fff"/><stop offset=".97" stop-color="#d4aa16"/><stop offset="1" stop-color="#5d632a"/></radialGradient>
    </defs>
    <g :stroke="lit ? '#fff37b' : '#59b9ff'">
      <circle r="58" :stroke-width="lit ? 12 : 8" :opacity="lit ? .13 : .08"/>
      <circle r="58" :stroke-width="lit ? 6 : 4" :opacity="lit ? .34 : .18"/>
    </g>
    <circle r="58" fill="#091c4f" stroke="#cabd85" stroke-width="1.2"/>
    <circle r="54" :fill="`url(#${prefix}-${lit ? 'gold' : 'blue'}-face)`"/>
    <circle r="56" :fill="`url(#${prefix}-${lit ? 'gold' : 'blue'}-rim)`"/>
    <circle r="46" :stroke="lit?'#fff0a6':'#d0faff'" stroke-width="1.4" :opacity="lit?.95:.8"/>
    <path d="M-48-20A52 52 0 0 1 33-40" :stroke="lit?'#ffffdf':'#fff'" stroke-width="2" stroke-linecap="round" opacity=".8"/>
    <path d="M47 23A52 52 0 0 1-24 46" :stroke="lit?'#ffe979':'#6acbff'" stroke-width="1.5" opacity=".7"/>
  </svg>
</template>
<script setup lang="ts">
import { useId } from 'vue';
defineProps<{lit:boolean}>();
const prefix = 'cn-' + useId();
</script>
<style scoped>.career-node-art{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;}</style>
