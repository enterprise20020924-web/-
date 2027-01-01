<template>
  <svg class="kisaragi-moon" viewBox="-60 -60 120 120" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid+'rim'" x1=".1" x2=".84" y2=".98">
        <stop stop-color="#995020"/><stop offset=".16" stop-color="#ffed8a"/>
        <stop offset=".32" stop-color="#fff"/>
        <stop offset=".48" stop-color="#d38425"/><stop offset=".69" stop-color="#ffcf5d"/>
        <stop offset=".76" stop-color="#fff7b2"/><stop offset="1" stop-color="#bd641b"/>
      </linearGradient>
      <linearGradient :id="uid+'coin'" x1="0" y1="1" x2=".5" y2="0">
        <stop stop-color="#ffd562"/><stop offset=".4" stop-color="#fff3a6"/>
        <stop offset=".77" stop-color="#eb992b"/><stop offset="1" stop-color="#ffdf72"/>
      </linearGradient>
      <clipPath :id="uid+'shine'"><circle r="48"/></clipPath>
      <g :id="uid+'insignia'">
        <path d="M9-32A33 33 0 1 0 28 13C-5 38-33-14 9-32Z"/>
        <path d="M18-25C26-31 34-21 28-15 37-16 39-2 27-3 34 7 22 13 18 4 15 13 1 7 10-3 0-4-2-16 10-15 4-24 13-30 18-25Z"/>
        <path d="M-7-1 1 3 -7 7-10 15-14 7-21 3-14-1-10-8Z"/>
      </g>
    </defs>
    <circle cy="3" r="52" fill="#7d390e"/>
    <circle r="52.5" :fill="'url(#'+uid+'rim)'"/>
    <circle r="44" :fill="'url(#'+uid+'coin)'" stroke="#ae5b24" stroke-width="1.5"/>
    <circle r="47" stroke="#ad6720" stroke-width="4" stroke-dasharray=".9 3.2"/>
    <circle r="39" stroke="#fff4ae" stroke-width="1.5"/>
    <circle r="37" stroke="#b36720" stroke-width="1" stroke-dasharray="2.6 2"/>
    <use :href="'#'+uid+'insignia'" transform="translate(1 1.8)" fill="#fffbe4"/>
    <use :href="'#'+uid+'insignia'" fill="#a54b1a"/>
    <circle cx="18.5" cy="-10.8" r="5.6" fill="#ffc746" stroke="#fffac1" stroke-width="1.4"/>
    <g :clip-path="'url(#'+uid+'shine)'">
      <path class="kisaragi-polish" d="M-96 52-34-55H-16L-79 52ZM-71 52-8-55H1L-61 52Z" fill="white" opacity=".67"/>
    </g>
    <path d="M36-54 38-43 49-40 38-38 36-27 33-38 23-40 33-43Z" fill="#fff"/>
  </svg>
</template>
<script setup lang="ts">
import {useId} from 'vue';
const uid = 'moon-' + useId();
</script>
