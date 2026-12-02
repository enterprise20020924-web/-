<template>
  <svg class="career-wheel-art" viewBox="0 0 900 900" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="cw-eccentric-light" x1="450" y1="177" x2="450" y2="573" gradientUnits="userSpaceOnUse">
        <stop stop-color="#174bfa"/><stop offset=".32" stop-color="#1179ff"/><stop offset=".64" stop-color="#28c9ff"/><stop offset=".92" stop-color="#b3ffff"/><stop offset="1" stop-color="#74f6ff"/>
      </linearGradient>
      <clipPath id="cw-mote-clip"><circle cx="450" cy="450" r="304"/></clipPath>
    </defs>
    <CareerWheelEngraving />
    <!-- The bright orbit and the engraved geometry have different centers in the reference. -->
    <g class="cw-eccentric-orbit">
      <circle cx="450" cy="375" r="198" stroke="#1468ff" stroke-width="24" opacity=".14"/>
      <circle cx="450" cy="375" r="198" stroke="#217dff" stroke-width="14" opacity=".28"/>
      <circle cx="450" cy="375" r="207" stroke="#3f7bff" stroke-width="1" opacity=".29"/>
      <circle cx="450" cy="375" r="198" stroke="url(#cw-eccentric-light)" stroke-width="6.8" opacity=".98"/>
      <circle cx="450" cy="375" r="193.5" stroke="#a0eaff" stroke-width=".9" opacity=".67"/>
      <circle cx="450" cy="375" r="178" stroke="url(#cw-eccentric-light)" stroke-width="1.2" opacity=".75"/>
      <path :d="orbitTicks" stroke="url(#cw-eccentric-light)" stroke-width="1.45" opacity=".85"/>
      <path d="M252 375A198 198 0 0 0 648 375" stroke="#73e5ff" stroke-width="1.2" opacity=".65"/>
    </g>
    <g class="cw-field-sparks" clip-path="url(#cw-mote-clip)">
      <g v-for="(group, i) in sparkGroups" :key="i" class="cw-spark-group" :style="{ animationDelay: `${-i * 1.27}s`, animationDuration: `${3.5 + i * .63}s` }">
        <circle v-for="spark in group" :key="spark.id" :cx="spark.x" :cy="spark.y" :r="spark.r" :fill="spark.id%4===0?'#b7ffff':'#27cbff'" stroke="#63dcff" stroke-opacity=".18" stroke-width="1.5"/>
      </g>
    </g>
    <CareerWheelFlare />
  </svg>
</template>

<script setup lang="ts">
import CareerWheelEngraving from './CareerWheelEngraving.vue';
import CareerWheelFlare from './CareerWheelFlare.vue';
const p=(r:number,a:number,cx=450,cy=450)=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)];
const point=(xy:number[])=>xy.map(v=>v.toFixed(2)).join(' ');
const orbitTicks=Array.from({length:96},(_,i)=>`M${point(p(178,i*3.75,450,375))}L${point(p(194,i*3.75,450,375))}`).join('');
const sparks=Array.from({length:74},(_,i)=>{
  const xy=p(105+Math.sqrt((i*37%101)/101)*178,i*137.508);
  return {id:i,x:xy[0],y:xy[1],r:i%13===0?3.1:i%5===0?1.9:.85+(i%3)*.25};
});
const sparkGroups = [0, 1, 2].map(group => sparks.filter(spark => spark.id % 3 === group));
</script>

<style scoped>
.career-wheel-art{position:absolute;inset:0;z-index:0;width:100%;height:100%;overflow:visible;pointer-events:none;}
.cw-spark-group{animation:cw-spark 4s ease-in-out infinite;}
@keyframes cw-spark{0%,100%{opacity:.2}45%{opacity:.96}70%{opacity:.54}}
@media(prefers-reduced-motion:reduce), (hover:none) and (pointer:coarse){.cw-spark-group{animation:none;opacity:.8;}}
</style>
