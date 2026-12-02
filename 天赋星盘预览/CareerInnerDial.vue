<template>
  <g class="career-inner-dial" transform="translate(450 450) scale(1.25)" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="career-scroll-enamel">
        <stop offset=".51" stop-color="#0c1b4b" stop-opacity="0"/>
        <stop offset=".64" stop-color="#224b99" stop-opacity=".38"/>
        <stop offset=".87" stop-color="#294fa1" stop-opacity=".32"/>
        <stop offset="1" stop-color="#1b3978" stop-opacity=".1"/>
      </radialGradient>
      <linearGradient id="career-scroll-fan-light" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#5c79f8" stop-opacity=".08"/>
        <stop offset=".22" stop-color="#6889ff" stop-opacity=".9"/>
        <stop offset=".72" stop-color="#7ca0ff" stop-opacity=".95"/>
        <stop offset="1" stop-color="#587bee" stop-opacity=".46"/>
      </linearGradient>
    </defs>
    <!-- Reuse the general astrolabe's actual enamel, curling ornament and four ray fans. -->
    <circle r="180" fill="url(#career-scroll-enamel)"/>
    <circle r="180" stroke="#99915a" stroke-width=".65" opacity=".65"/>
    <AstrolabeFiligree />
    <g v-for="angle in [0,90,180,270]" :key="angle" :transform="`rotate(${angle})`">
      <path v-for="(ray,index) in fanRays" :key="index" :d="ray" fill="url(#career-scroll-fan-light)"/>
    </g>
    <circle r="105" fill="#020b2b" fill-opacity=".26" stroke="#98915a" stroke-width=".65" stroke-opacity=".78"/>
  </g>
</template>

<script setup lang="ts">
import AstrolabeFiligree from './AstrolabeFiligree.vue';
// Same ray geometry as AstrolabeOrbits; only the whole ring is positioned/scaled for this page.
const polar=(radius:number,angle:number)=>[Math.cos(angle)*radius,Math.sin(angle)*radius];
const fanReach=[120,141,156,169,181,190,195,198,195,190,181,169,156,141,120];
const fanRays=fanReach.map((reach,index)=>{
  const offset=index-7,angle=-Math.PI/2+offset*.0465;
  const [sx,sy]=polar(105,angle),[ex,ey]=polar(reach,angle);
  const width=1.4-Math.abs(offset)*.075;
  const nx=-Math.sin(angle)*width/2,ny=Math.cos(angle)*width/2;
  const mx=sx+(ex-sx)*.78,my=sy+(ey-sy)*.78;
  return `M${sx-nx*.35} ${sy-ny*.35}L${mx-nx} ${my-ny}L${ex} ${ey}L${mx+nx} ${my+ny}L${sx+nx*.35} ${sy+ny*.35}Z`;
});
</script>
