<template>
  <g class="astrolabe-vector" fill="none" aria-hidden="true">
    <g v-for="q in quadrants" :key="q.id" :stroke="q.color" transform="translate(700 460)">
      <g :transform="`scale(${q.sx} ${q.sy})`" opacity=".20">
        <circle cx="410" cy="210" r="147"/><circle cx="410" cy="210" r="141" stroke-dasharray="2 10"/>
      </g>
    </g>
    <g v-for="x in [NODE_MAP['blue-west'].x,NODE_MAP['blue-east'].x]" :key="x" :transform="`translate(${x} 460)`" stroke="#7ce9ff" opacity=".32">
      <circle r="43"/><circle r="37" stroke-dasharray="6 3 1 3"/><path v-for="angle in [0,90,180,270]" :key="angle" :transform="`rotate(${angle})`" d="M0-48v15m-3-12 3 4 3-4"/>
    </g>
    <g transform="translate(700 460)">
      <circle v-for="r in [382,386,432]" :key="r" :r="r" stroke="#baa46f" stroke-width=".8" opacity=".42"/>
      <defs>
        <radialGradient id="armillary-shadow">
          <stop offset=".48" stop-color="#010a2b" stop-opacity=".7"/>
          <stop offset=".76" stop-color="#010a2b" stop-opacity=".15"/>
          <stop offset="1" stop-color="#020a2c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="armillary-rim" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#758cff"/><stop offset=".45" stop-color="#5574df"/><stop offset="1" stop-color="#8d8cf4"/>
        </linearGradient>
        <radialGradient id="armillary-enamel">
          <stop offset=".51" stop-color="#0c1b4b" stop-opacity="0"/>
          <stop offset=".64" stop-color="#224b99" stop-opacity=".38"/>
          <stop offset=".87" stop-color="#294fa1" stop-opacity=".32"/>
          <stop offset="1" stop-color="#1b3978" stop-opacity=".1"/>
        </radialGradient>
        <linearGradient id="fan-ray-light" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#5c79f8" stop-opacity=".08"/>
          <stop offset=".22" stop-color="#6889ff" stop-opacity=".9"/>
          <stop offset=".72" stop-color="#7ca0ff" stop-opacity=".95"/>
          <stop offset="1" stop-color="#587bee" stop-opacity=".46"/>
        </linearGradient>
      </defs>
      <circle r="308" fill="url(#armillary-shadow)"/>
      <circle r="180" fill="url(#armillary-enamel)"/>
      <g class="clock-rim" stroke="url(#armillary-rim)">
        <circle r="308" stroke-width="1.3" opacity=".95"/>
        <circle r="296" stroke-width="1.3" opacity=".95"/>
        <path :d="rimTicks" stroke-width=".8" opacity=".84"/>
      </g>
      <g class="inner-orbits" stroke="#3463d8" stroke-width="1.05">
        <circle v-for="radius in ringRadii" :key="radius" :r="radius" opacity=".87"/>
        <path :d="outerSpokes" stroke="#6379db" stroke-width=".55" opacity=".4"/>
        <circle r="180" stroke="#99915a" stroke-width=".65" opacity=".65"/>
        <path :d="diagonalAxes" stroke="#6779ed" stroke-width="2.3" opacity=".76"/>
      </g>
      <AstrolabeFiligree/>
      <g class="cardinal-fans">
        <g v-for="angle in [0,90,180,270]" :key="angle" :transform="`rotate(${angle})`">
          <path d="M0-105V-242M0-269V-296" stroke="#6b87f5" stroke-width="1.8" opacity=".67"/>
          <path v-for="(ray,index) in fanRays" :key="index" :d="ray" fill="url(#fan-ray-light)"/>
        </g>
      </g>
      <circle r="105" fill="#020b2b" fill-opacity=".26" stroke="#98915a" stroke-width=".65" stroke-opacity=".78"/>
    </g>
  </g>
</template>
<script setup lang="ts">
import AstrolabeFiligree from './AstrolabeFiligree.vue';
import { BRANCHES,NODE_MAP } from './reference-data.mjs';
const quadrants=[
  {id:'offense',sx:-1,sy:-1},{id:'rhythm',sx:1,sy:-1},{id:'defense',sx:-1,sy:1},{id:'campus',sx:1,sy:1},
].map(item=>({...BRANCHES.find(branch=>branch.id===item.id),...item}));
const polar=(radius:number,angle:number)=>[Math.cos(angle)*radius,Math.sin(angle)*radius];
const point=(radius:number,angle:number)=>polar(radius,angle).map(value=>value.toFixed(2)).join(' ');
const line=(inner:number,outer:number,angle:number)=>`M${point(inner,angle)}L${point(outer,angle)}`;
// Measured from the enlarged reference: two rails, 384 equal rectangular cells and five inner blue rails.
const rimTicks=Array.from({length:384},(_,index)=>line(296,308,index*Math.PI/192)).join('');
const ringRadii=[218,228,242,246,258];
const outerSpokes=Array.from({length:32},(_,index)=>line(105,296,index*Math.PI/16)).join('');
const diagonalAxes=Array.from({length:4},(_,index)=>line(208,296,Math.PI/4+index*Math.PI/2)).join('');
const fanReach=[120,141,156,169,181,190,195,198,195,190,181,169,156,141,120];
const fanRays=fanReach.map((reach,index)=>{
  const offset=index-7,angle=-Math.PI/2+offset*.0465;
  const [sx,sy]=polar(105,angle),[ex,ey]=polar(reach,angle);
  const width=1.4-Math.abs(offset)*.075;
  const nx=-Math.sin(angle)*width/2,ny=Math.cos(angle)*width/2;
  // A pointed outer end and a fine base give each ray the feathered profile of the reference.
  const mx=sx+(ex-sx)*.78,my=sy+(ey-sy)*.78;
  return `M${sx-nx*.35} ${sy-ny*.35}L${mx-nx} ${my-ny}L${ex} ${ey}L${mx+nx} ${my+ny}L${sx+nx*.35} ${sy+ny*.35}Z`;
});
</script>
