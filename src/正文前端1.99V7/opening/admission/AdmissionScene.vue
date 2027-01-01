<template>
  <div class="am-scene-wrap" aria-hidden="true">
    <img :src="shore" alt=""/>
    <svg viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id="am-bay-sky" x1="0" x2="0" y1="0" y2="1">
          <stop stop-color="#031765" />
          <stop offset=".25" stop-color="#1543d5" stop-opacity=".6"/>
          <stop offset="1" stop-color="#072564" stop-opacity=".88"/>
        </linearGradient>
        <pattern width="13" height="13" patternUnits="userSpaceOnUse" id="am-shore-dots">
          <circle r="1.4" cx="3" cy="3" fill="#baffff" />
        </pattern>
      </defs>
      <path d="M0 0H1440V900H0Z" fill="url(#am-bay-sky)"/>
      <path d="M-22 560Q374 147 1209 60Q662 65 325 141L0 272ZM1440 394 960 900H1440Z" fill="#083ff6" opacity=".46"/>
      <path d="M0 239Q482 115 1198 42M1440 677Q1058 856 0 775" stroke="#4dffff" opacity=".29" stroke-width="3"/>
      <path d="M0 248Q488 110 1198 42M1440 689Q1058 856 0 789" stroke="white" opacity=".64" stroke-dasharray="97 9 2 12"/>
      <path d="M0 237 327 129 0 575ZM1440 486 1009 860H1440Z" fill="url(#am-shore-dots)" opacity=".27"/>
      <path d="M0 880Q891 1001 1440 546V900H0Z" fill="#112395" opacity=".55"/>
    </svg>
  </div>
</template>
<script setup lang="ts">
import shore from './amami-rail.webp?asset-url';
</script>
<style scoped>
.am-scene-wrap{position:absolute;inset:0;pointer-events:none;overflow:hidden;background:#0b2878}
.am-scene-wrap img,.am-scene-wrap svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.am-scene-wrap img{object-position:68% center;opacity:.68}
</style>
