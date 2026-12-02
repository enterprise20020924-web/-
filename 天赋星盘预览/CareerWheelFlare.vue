<template>
  <g class="career-wheel-flare" aria-hidden="true">
    <defs>
      <linearGradient id="cwf-beam-fade" x1="0" y1="-366" x2="0" y2="366" gradientUnits="userSpaceOnUse">
        <stop stop-color="#fff" stop-opacity="0"/><stop offset=".08" stop-color="#fff" stop-opacity=".18"/><stop offset=".19" stop-color="#fff" stop-opacity=".8"/><stop offset=".32" stop-color="#fff"/>
        <stop offset=".68" stop-color="#fff"/><stop offset=".81" stop-color="#fff" stop-opacity=".8"/><stop offset=".92" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="cwf-beam-light" x1="-8" y1="0" x2="8" y2="0" gradientUnits="userSpaceOnUse">
        <stop stop-color="#5abaff" stop-opacity=".2"/><stop offset=".18" stop-color="#75dfff" stop-opacity=".7"/><stop offset=".44" stop-color="#ddffff"/><stop offset=".65" stop-color="#c4f8ff"/><stop offset=".86" stop-color="#79dfff" stop-opacity=".68"/><stop offset="1" stop-color="#318aff" stop-opacity=".18"/>
      </linearGradient>
      <radialGradient id="cwf-hot-halo"><stop stop-color="#f5ffff" stop-opacity=".88"/><stop offset=".2" stop-color="#87eaff" stop-opacity=".65"/><stop offset=".53" stop-color="#289bff" stop-opacity=".18"/><stop offset="1" stop-color="#1169ff" stop-opacity="0"/></radialGradient>
      <mask id="cwf-beam-mask" x="-15" y="-368" width="30" height="736" maskUnits="userSpaceOnUse"><rect x="-15" y="-366" width="30" height="732" fill="url(#cwf-beam-fade)"/></mask>
      <clipPath id="cwf-beam-clip"><path :d="beamPath"/></clipPath>
      <pattern id="cwf-ice-pattern" patternUnits="userSpaceOnUse" x="0" y="0" width="18" height="128">
        <path v-for="facet in iceFacets" :key="facet.id" :d="facet.d" :fill="facet.fill" :opacity="facet.opacity" stroke="#d8fcff" stroke-width=".25"/>
        <path d="M-1 0 7 13 0 28 9 46 3 59 7 77-1 89 6 104 1 128M13 0 6 20 15 38 9 64 18 85 11 105 17 128" stroke="#e9ffff" stroke-width=".6" opacity=".8"/>
      </pattern>
      <pattern id="cwf-ice-flecks" patternUnits="userSpaceOnUse" x="0" y="0" width="16" height="93">
        <path d="M0 5 6 1 10 9 5 14ZM8 26 14 22 16 31 10 37ZM0 43 4 40 7 47 2 52ZM5 65 14 59 12 70 6 76ZM0 84 5 79 8 89 2 93Z" fill="#f4ffff" opacity=".76"/>
        <path d="M2 17 7 20 3 31M11 48 15 54 9 58M0 72 5 74" stroke="#63d3ff" stroke-width="1.1" opacity=".65"/>
      </pattern>
      <g id="cwf-beam-unit" mask="url(#cwf-beam-mask)">
        <path :d="beamPath" fill="#23adff" opacity=".14" stroke="#278aff" stroke-width="11"/>
        <path :d="beamPath" fill="#50bbff" opacity=".32" stroke="#359dff" stroke-width="5"/>
        <path :d="beamPath" fill="url(#cwf-beam-light)" opacity=".78"/>
        <g clip-path="url(#cwf-beam-clip)">
          <rect x="-9" y="-366" width="18" height="732" fill="url(#cwf-ice-pattern)"/>
          <rect class="cwf-fragment-sheen" x="-9" y="-366" width="18" height="732" fill="url(#cwf-ice-flecks)"/>
          <path d="M-.8-366V366M3.4-366V366" stroke="#efffff" stroke-width=".68" opacity=".8"/>
          <path d="M-4-366V366M5-366V366" stroke="#b8faff" stroke-width=".9" stroke-dasharray="5 11 3 23 6 7 2 19" class="cwf-thread-flow"/>
        </g>
        <path d="M-2.5-365V365M2.5-365V365" stroke="#e2ffff" stroke-width=".45" opacity=".42"/>
      </g>
    </defs>

    <circle class="cwf-center-halo" cx="450" cy="450" r="130" fill="url(#cwf-hot-halo)"/>
    <!-- The long axes are translucent, nearly parallel-sided strips, not white triangles. -->
    <g class="cwf-long-beams"><use href="#cwf-beam-unit" transform="translate(450 450)"/><use href="#cwf-beam-unit" transform="translate(450 450) rotate(90)"/></g>
    <g class="cwf-back-ray-glow" fill="#58c8ff" stroke="#58c8ff" stroke-width="4" stroke-linejoin="round"><path v-for="ray in mainRays" :key="ray.key" :d="ray.d"/></g>
    <g class="cwf-hairline-rays" fill="#b9efff" stroke="#429fff" stroke-width=".45">
      <path v-for="ray in fineRays" :key="ray.key" :d="ray.d" :opacity="ray.opacity"/>
    </g>
    <!-- Individual crisp facets leave deep-blue gaps all the way toward the star center. -->
    <g class="cwf-main-rays" fill="#f5ffff" stroke="#75d3ff" stroke-width=".8" stroke-linejoin="miter">
      <path v-for="ray in mainRays" :key="ray.key" :d="ray.d" :opacity="ray.opacity"/>
    </g>
    <path d="M450 410 457 438 476 424 462 445 490 450 462 455 476 477 456 463 450 490 444 463 423 477 438 456 410 450 438 444 423 424 444 438Z" fill="#e9ffff" stroke="#87e3ff" stroke-width="1" opacity=".9"/>
    <circle cx="450" cy="450" r="13" fill="#f6ffff"/>
    <g class="cwf-cross-sparks" fill="#efffff" stroke="#85deff" stroke-width="2.4" stroke-opacity=".24" stroke-linejoin="round">
      <path v-for="spark in beamSparks" :key="spark" :d="spark"/>
    </g>
  </g>
</template>

<script setup lang="ts">
// Normalized from the live MuMu image: outer-node radius 410 -> 312.
// The luminous ribbon is only 11–14 drawing units wide, independently of the short star rays.
const beamPath='M-1-366H1L3-324 5.5-279 6.3-196 6.7-110 6.5 0 6.7 110 6.3 196 5.5 279 3 324 1 366H-1L-3 324-5.5 279-6.3 196-6.7 110-6.5 0-6.7-110-6.3-196-5.5-279-3-324Z';
const polar=(r:number,a:number)=>[450+r*Math.cos(a*Math.PI/180),450+r*Math.sin(a*Math.PI/180)];
const coords=(p:number[])=>p.map(n=>n.toFixed(2)).join(' ');
const rayPath=(angle:number,length:number,width:number,base:number)=>{
  const a=angle*Math.PI/180,tip=polar(length,angle),foot=polar(base,angle),side=[Math.sin(a)*width,Math.cos(a)*width];
  return `M${coords([foot[0]-side[0],foot[1]+side[1]])}L${coords(tip)}L${coords([foot[0]+side[0],foot[1]-side[1]])}Z`;
};
const fan=[
  {a:5,l:158,w:1.5},{a:19,l:132,w:2.8},{a:33,l:109,w:4.6},{a:38,l:131,w:5.2},
  {a:43,l:119,w:4.1},{a:65,l:115,w:2.9},{a:80,l:138,w:1.6},{a:85,l:157,w:1.3},
];
const mainRays=Array.from({length:4},(_,quadrant)=>fan.map((ray,i)=>({key:`${quadrant}-${i}`,d:rayPath(quadrant*90+ray.a,ray.l,ray.w,19+(i%3)*4),opacity:i%4===0?.93:1}))).flat();
const fineRays=Array.from({length:4},(_,q)=>[10,25,49,72,87].map((a,i)=>({key:`f${q}-${i}`,d:rayPath(q*90+a,138+(i*19%49),.55+(i%2)*.3,31),opacity:i%3===0?.65:.4}))).flat();
const iceFacets=Array.from({length:84},(_,i)=>{
  const row=Math.floor(i/4),col=i%4,x=col*4.5,y=row*6,xj=(i*7%4)-1,yj=i*13%3;
  return {id:i,d:`M${x+xj} ${y+yj} ${x+4} ${y-1} ${x+5+(i%2)} ${y+3} ${x+2} ${y+7} ${x-1} ${y+4}Z`,fill:['#f5ffff','#c0f9ff','#62c9ff','#d9ffff','#389bfa'][i%5],opacity:.25+(i*17%58)/100};
});
const beamSparks=Array.from({length:12},(_,i)=>{
  const [x,y]=polar(106+(i%3)*76,Math.floor(i/3)*90),r=i%3===0?4.3:2.4;
  return `M${x} ${y-r} ${x+.7} ${y-.7} ${x+r} ${y} ${x+.7} ${y+.7} ${x} ${y+r} ${x-.7} ${y+.7} ${x-r} ${y} ${x-.7} ${y-.7}Z`;
});
</script>

<style scoped>
.cwf-center-halo{opacity:.7;}
.cwf-back-ray-glow{opacity:.25;}
.cwf-fragment-sheen{opacity:.76;}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
  .cwf-center-halo{animation:cwf-halo 5.5s ease-in-out infinite;}
  .cwf-cross-sparks{animation:cwf-shimmer 3.8s ease-in-out infinite;}
}
@keyframes cwf-halo{0%,100%{opacity:.5}50%{opacity:.78}}
@keyframes cwf-shimmer{0%,100%{opacity:.55}50%{opacity:.9}}
</style>
