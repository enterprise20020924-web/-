<template>
  <g class="career-wheel-engraving" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="cwe-disc">
        <stop stop-color="#103e8c" stop-opacity=".38" />
        <stop offset=".63" stop-color="#152e70" stop-opacity=".72" />
        <stop offset="1" stop-color="#242b58" stop-opacity=".94" />
      </radialGradient>
      <linearGradient id="cwe-ivory" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#e1d4a3" />
        <stop offset=".35" stop-color="#c1b794" />
        <stop offset=".7" stop-color="#a9a28c" />
        <stop offset="1" stop-color="#d2c39d" />
      </linearGradient>
      <linearGradient id="cwe-band" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#3b3b64" />
        <stop offset=".5" stop-color="#30355e" />
        <stop offset="1" stop-color="#34365e" />
      </linearGradient>
      <path id="cwe-star" d="M0-19 4.2-4.8 18.3 0 4.3 4.1 0 19-4.2 4.6-18.3 0-4.4-4.2Z" />
      <g id="cwe-tangent-seal">
        <!-- A pair of six-sided pointed housings, bent along the circumference. -->
        <path :d="sealShell" fill="#a8a38c" fill-opacity=".12" stroke="#aaa58c" stroke-width="1.9" />
        <path :d="sealInner" stroke="#aaa58c" stroke-width="1.35" />
        <path :d="sealCaps" fill="#aaa58c" fill-opacity=".78" />
        <path :d="sealRails" stroke="#aaa58c" stroke-width="1.15" />
        <g fill="#bcb497">
          <use href="#cwe-star" :transform="`translate(-65 ${bendY(-65,0)}) scale(.77 .93)`" />
          <use href="#cwe-star" :transform="`translate(65 ${bendY(65,0)}) scale(.77 .93)`" />
        </g>
        <!-- The middle is a tall oval in the left/right seals, rather than a rosette. -->
        <ellipse rx="28.5" ry="22.5" stroke="#b1aa91" stroke-width="1.65" />
        <ellipse rx="22.5" ry="18.6" stroke="#b1aa91" stroke-width="1.05" />
        <path d="M-20-19Q0-27 20-19M-20 19Q0 27 20 19" stroke="#b1aa91" stroke-width="1.15" />
        <path d="M0-28-6-22 0-16 6-22ZM0 28-6 22 0 16 6 22Z" stroke="#b1aa91" stroke-width="1.8" />
        <path d="M0-29-3-26 0-23 3-26ZM0 29-3 26 0 23 3 26Z" stroke="#b1aa91" stroke-width="1.5" />
        <path d="M0-29V29M-30 0H30" stroke="#b1aa91" stroke-width="1.1" />
        <path d="M0-21.5 4.8-5.3 20 0 5 4.3 0 22-4.8 5.2-20 0-5-4.2Z" fill="#c4ba9b" />
        <g fill="#b9b196">
          <circle v-for="dot in sealPearls" :key="`${dot.x}-${dot.y}`" :cx="dot.x" :cy="dot.y" :r="dot.r" />
        </g>
      </g>
    </defs>

    <!-- Quiet, fairly opaque violet-grey band. Gold is an engraving, not a neon rim. -->
    <circle cx="450" cy="450" r="442" fill="url(#cwe-disc)" />
    <circle cx="450" cy="450" r="416" stroke="url(#cwe-band)" stroke-width="49" />
    <g stroke="url(#cwe-ivory)">
      <circle cx="450" cy="450" r="441.2" stroke-width="4.1" />
      <circle cx="450" cy="450" r="431.7" stroke-width="1.8" />
      <circle cx="450" cy="450" r="393.8" stroke-width="3.1" />
      <circle cx="450" cy="450" r="386.8" stroke-width="1.45" />
    </g>
    <g fill="#b9b196" opacity=".93">
      <use
        v-for="star in stars" :key="star.angle" href="#cwe-star"
        :transform="`translate(450 450) rotate(${star.angle}) translate(0 -414) scale(${star.scale})`"
      />
    </g>
    <g opacity=".93">
      <use
        v-for="angle in [0,90,180,270]" :key="angle" href="#cwe-tangent-seal"
        :transform="`translate(450 450) rotate(${angle}) translate(0 -414)`"
      />
    </g>

    <!-- The outside ruler is fine lavender; it has two rails and rectangular divisions. -->
    <g stroke="#9495e9" opacity=".69">
      <circle cx="450" cy="450" r="381" stroke-width="1.7" />
      <circle cx="450" cy="450" r="365" stroke-width="1.7" />
      <path :d="rulerPath" stroke-width=".87" />
    </g>
    <g stroke="#7a90e2" opacity=".43">
      <circle cx="450" cy="450" r="355" stroke-width="1.2" />
      <circle cx="450" cy="450" r="333" stroke-width="1" />
      <circle cx="450" cy="450" r="310" stroke-width="1" />
      <circle cx="450" cy="450" r="291" stroke-width="1.2" />
      <circle cx="450" cy="450" r="270" stroke-width="1.6" />
    </g>

    <CareerInnerDial />
  </g>
</template>

<script setup lang="ts">
import CareerInnerDial from './CareerInnerDial.vue';
// 900-unit normalization of the supplied cropped FGO dial. No raster artwork is used.
// Tangent x coordinates bend inward to follow the 414-unit star band, keeping the
// long heraldic end-caps inside the two gold rails instead of making a flat badge.
const bendY=(x:number,y:number)=>y+x*x/(2*414);
function bentPath(source:string) {
  return source.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,(_,xs,ys)=>{
    const x=Number(xs),y=Number(ys);
    return `${x} ${bendY(x,y).toFixed(3)}`;
  });
}
const sealShell=bentPath('M28 -15 L47 -18 L86 -18 L108 0 L86 18 L47 18 L28 15 L36 7 L52 10 L83 11 L97 0 L83 -11 L52 -10 L36 -7 Z M-28 -15 L-47 -18 L-86 -18 L-108 0 L-86 18 L-47 18 L-28 15 L-36 7 L-52 10 L-83 11 L-97 0 L-83 -11 L-52 -10 L-36 -7 Z');
const sealInner=bentPath('M35 -12 L48 -15 L83 -15 L102 0 L83 15 L48 15 L35 12 M-35 -12 L-48 -15 L-83 -15 L-102 0 L-83 15 L-48 15 L-35 12');
const sealCaps=bentPath('M80 -17 L87 -17 L106 0 L87 17 L80 17 L88 5 L94 0 L88 -5 Z M-80 -17 L-87 -17 L-106 0 L-87 17 L-80 17 L-88 5 L-94 0 L-88 -5 Z');
const sealRails=bentPath('M30 -7 L48 -12 L80 -12 M30 7 L48 12 L80 12 M-30 -7 L-48 -12 L-80 -12 M-30 7 L-48 12 L-80 12');
const sealPearls=[-1,1].flatMap(side=>[-11,0,11].map((y,index)=>({x:side*(index===1?34:32),y:bendY(side*32,y),r:index===1?2.7:2.25})));
const stars=Array.from({length:72},(_,i)=>({angle:i*5,scale:i%3===0?1:i%3===1?.54:.66})).filter(s=>Math.min(s.angle%90,90-s.angle%90)>16);
const polar=(r:number,a:number,cx=450,cy=450)=>[cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180)];
const point=(xy:number[])=>xy.map(v=>v.toFixed(3)).join(' ');
const segment=(r1:number,r2:number,a:number,cx=450,cy=450)=>`M${point(polar(r1,a,cx,cy))}L${point(polar(r2,a,cx,cy))}`;
const rulerPath=Array.from({length:240},(_,i)=>segment(365,381,i*1.5)).join('');
</script>

<style scoped>
.career-wheel-engraving{pointer-events:none;}
</style>
