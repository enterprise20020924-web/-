<template>
  <div class="dossier-sky" :class="{ closeup }" aria-hidden="true">
    <svg class="constellations" viewBox="0 0 400 570" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <pattern :id="dustId" width="163" height="151" patternUnits="userSpaceOnUse" fill="#d3e7ff">
          <path d="M31 9h.1M71 31h.1M107 11h.1M59 101h.1M79 70h.1M19 68h.1M121 129h.1M153 105h.1M31 132h.1M142 34h.1"
            stroke="#dfedff" stroke-linecap="round" stroke-width="1.15" opacity=".54"/>
          <path d="M17 24h.1M45 17h.1M30 37h.1M83 23h.1M33 113h.1M85 47h.1M120 107h.1M27 95h.1M99 114h.1M112 33h.1M76 135h.1M117 81h.1M56 39h.1"
            stroke="#deefff" stroke-linecap="round" stroke-width="1.4" opacity=".27"/>
          <circle cx="6" cy="52" r=".86" opacity=".9"/>
          <circle cx="95" cy="104" r=".93" fill="#ffe0a0" opacity=".76"/>
          <circle cx="46" cy="73" r=".9" fill="#ffdb8a" opacity=".7"/>
          <circle cx="146" cy="130" r=".86" opacity=".65"/>
        </pattern>
      </defs>
      <rect width="400" height="570" :fill="'url(#' + dustId + ')'"/>
      <g stroke="#9cc5ed" opacity=".3" stroke-width=".8">
        <path d="M-7 19 22 96 84 57 147 76 197 -5M241 220 352 256 384 199 347 91 407 76M-27 441 53 425 124 482 28 536 26 461"/>
        <path d="M248 40 286 62 313 61 384 125M184 97l24 79-60 36M24 268 130 216 192 296 116 327 24 268"/>
      </g>
      <path v-for="[x,y,size] in lights" :key="x" :transform="'translate(' + x + ' ' + y + ') scale(' + size + ')'"
        d="M0-10 1.6-1.8 8 0 1.5 1.6 0 10-1.6 1.8-8 0-1.5-1.6Z" fill="#fff0cc" opacity=".92"/>
      <path d="M-40 253Q95 35 410 72" stroke="#bfdcff" stroke-opacity=".38" stroke-width=".7"/>
      <path d="M-40 257Q95 39 410 76" stroke="#bfdcff" stroke-opacity=".38" stroke-width=".7" stroke-dasharray="12 5 1 8"/>
    </svg>
    <svg class="astrolabe" viewBox="-180 -180 360 360" fill="none">
      <g stroke="currentColor">
        <circle r="169" stroke-opacity=".23"/>
        <circle r="158" stroke-dasharray="90 10 3 10 86 10" stroke-opacity=".8" stroke-width="1.3"/>
        <circle r="151" stroke-width="4" stroke-dasharray="1 7.18" stroke-opacity=".72"/>
        <circle r="139" stroke-width=".7" stroke-opacity=".67"/>
        <path d="M-138-1A138 138 0 0 1 1-138M138 1A138 138 0 0 1-1 138" stroke-width="2.6" stroke-opacity=".54"/>
        <path v-for="n in 12" :key="n" :transform="'rotate(' + n * 30 + ')'" d="M0-171v22m-3-9 3 10 3-10-3-4Z" fill="#ffe5a8" stroke-width=".8"/>
        <path d="M-149 72 136 7-60-155-114 105 82 144 158-60-149 72Z" stroke-width=".55" opacity=".42"/>
        <ellipse rx="173" ry="99" transform="rotate(38)" stroke-width=".55"/>
        <ellipse rx="174" ry="81" transform="rotate(-32)" stroke-width=".7"/>
      </g>
      <path d="m-91-115 2 9 8 2-8 2-2 9-2-9-8-2 8-2Zm202 14 2 10 8 2-8 2-2 10-2-10-8-2 8-2Zm-19 202 1 6 5 1-5 1-1 6-1-6-5-1 5-1Z" fill="#fff3ce"/>
    </svg>
    <svg class="star-landing" viewBox="0 0 260 78" fill="none">
      <g stroke="#dbedff" opacity=".65">
        <ellipse cx="130" cy="39" rx="123" ry="29" stroke-width=".6"/>
        <ellipse cx="130" cy="39" rx="113" ry="26" stroke-dasharray="1 5" stroke-width="2"/>
        <ellipse cx="130" cy="39" rx="92" ry="19"/>
        <path d="M23 29q34-18 110-17M27 52q66 19 150 12M176 57q66-9 44-21" stroke="#ffe1a7" stroke-width="2"/>
        <path d="M10 39h31m178 0h31M130 4v16m0 37v17"/>
      </g>
      <path d="m41 41 1 8 6 1-6 1-1 8-1-8-6-1 6-1Zm150-31 1 6 5 1-5 1-1 6-1-6-5-1 5-1Z" fill="#fff3ce"/>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ closeup: boolean }>();
const dustId = 'report-sky-' + useId();
const lights = [[22,96,.72], [84,57,.47], [147,76,.68], [384,199,.63], [353,256,.32], [53,425,.46], [313,61,.53], [27,359,.76], [169,296,.54]];
</script>

<style scoped>
.dossier-sky {
  position:absolute; inset:0; isolation:isolate; overflow:hidden; pointer-events:none;
  background:
    radial-gradient(ellipse 75% 41% at 15% 62%,#7dcced63,transparent 85%),
    radial-gradient(ellipse 78% 45% at 21% 36%,#4c90c3aa,transparent 86%),
    linear-gradient(125deg,#0a1428 9%,#1b2a50 39%,#151a31 65%,#101527);
}
.dossier-sky::before,.dossier-sky::after { position:absolute; content:''; }
.dossier-sky::before {
  inset:-50% -70% -18% -75%; transform:rotate(-28deg);
  background:radial-gradient(ellipse 40% 3% at 50% 47%,#7ac9ff21,transparent),
    radial-gradient(ellipse 40% 6% at 50% 43%,#dbf9ff1c,transparent),
    linear-gradient(176deg,transparent 46%,#baefff29 51%,transparent 54%,#6ca6f711 57%,transparent 73%);
}
.dossier-sky::after {
  inset:0; opacity:0;
  background:radial-gradient(ellipse 72% 55% at var(--close-x) 34%,var(--tint) 2%,transparent 84%),
    linear-gradient(145deg,#111d36 15%,color-mix(in srgb,var(--shade) 45%,#384768) 41%,#14213e 62%);
}
.dossier-sky.closeup::after { opacity:.94; }
.dossier-sky svg { z-index:1; position:absolute; }
.constellations { inset:0; width:100%; height:100%; }
.astrolabe {
  width:min(85cqw,65cqh); left:var(--full-x); top:calc(var(--full-y) + var(--figure-size)*.37);
  color:#bfdbfd; opacity:.6; transform:translate(-50%,-50%) rotate(17deg);
}
.closeup .astrolabe {
  top:calc(var(--figure-size)*.4); left:var(--close-x); color:var(--tint); opacity:.72;
  transform:translate(-50%,-50%) rotate(-13deg) scale(1.17);
}
.star-landing {
  width:min(65cqw,47cqh); left:var(--full-x); transform:translate(-50%,-50%);
  top:calc(var(--full-y) + var(--figure-size)*.949); filter:drop-shadow(0 0 6px #86dfff99);
}
.closeup .star-landing { opacity:0; }
@media (prefers-reduced-motion:no-preference) {
  .astrolabe { transition:transform .56s var(--zoom-ease),left .46s var(--zoom-ease),top .46s var(--zoom-ease),color .3s; }
  .dossier-sky::after { transition:opacity .4s; }
  .star-landing { transition:opacity .18s; }
}
</style>
