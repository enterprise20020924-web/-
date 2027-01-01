<template>
  <svg class="radio-atlas" viewBox="0 0 400 650" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
    <defs>
      <pattern :id="uid" width="142" height="162" patternUnits="userSpaceOnUse">
        <path d="M20 17 21 21 25 22 21 23 20 27 19 23 15 22 19 21ZM112 63 115 68 112 73 109 68Z" fill="currentColor" />
        <path d="M56 86l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" stroke="currentColor" />
        <circle cx="96" cy="18" r="1.3" fill="currentColor" />
        <circle cx="90" cy="130" r="2" stroke="currentColor" />
        <circle cx="7" cy="121" r="1" fill="currentColor" />
      </pattern>
      <path :id="uid+'-spark'" d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z" fill="currentColor"/>
    </defs>
    <path d="M0 0H400V650H0Z" :fill="'url(#'+uid+')'" opacity=".14"/>
    <g stroke="currentColor" opacity=".17">
      <path d="M-26 362Q135 337 435 65M-20 323Q68 345 420 113M40 660Q280 300 455 432"/>
      <circle cx="373" cy="590" r="151"/>
      <circle cx="373" cy="590" r="142" stroke-width="5" stroke-dasharray=".8 7.25"/>
      <circle cx="373" cy="590" r="126"/>
      <ellipse cx="373" cy="590" rx="236" ry="68" transform="rotate(-38 373 590)"/>
      <path d="M206 569 305 527 343 432 398 391M268 657 305 527 411 553M-2 215 56 230 95 179 215 151" stroke-dasharray="2 3"/>
    </g>
    <g opacity=".42">
      <use :href="'#'+uid+'-spark'" x="305" y="527"/>
      <use :href="'#'+uid+'-spark'" x="56" y="230"/>
      <circle cx="95" cy="179" r="2" fill="currentColor"/>
      <circle cx="343" cy="432" r="3" stroke="currentColor"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const uid = 'radio-sky-' + useId();
</script>

<style scoped>
.radio-atlas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--radio-sky);
  pointer-events: none;
}
</style>
