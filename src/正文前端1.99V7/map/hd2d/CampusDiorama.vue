<template>
  <div class="campus-diorama" aria-hidden="true">
    <svg class="campus-approach" viewBox="0 0 6400 1232" preserveAspectRatio="none" fill="none">
      <path d="M3020 0H3380L3459 1232H2941Z" fill="#536d87" />
      <path d="M3032 0H3368L3444 1232H2956Z" fill="#f0ddba" />
      <path d="M3041 0H3359L3431 1232H2969Z" stroke="#fffaf1" stroke-width="11" />
      <path d="M3064 0H3336L3398 1232H3002Z" stroke="#61738c" stroke-width="5" />
      <path d="M3096 0H3304L3351 1232H3049Z" fill="#8197a7" />
      <path
        d="M3106 0L3063 1232M3294 0L3337 1232M3200 0V1232"
        stroke="#ffefcd"
        stroke-width="6"
        stroke-dasharray="38 22"
      />
      <path
        v-if="phase !== 'daytime'"
        d="M3020 0H3380L3459 1232H2941Z"
        :fill="phase === 'home' ? '#0e1d55b8' : '#60266861'"
      />
      <g v-for="s in [-1, 1]" :key="s">
        <g
          v-for="n in 13"
          :key="n"
          :transform="'translate(' + (3200 + s * (157 + 5.2 * n)) + ' ' + (n * 90 - 21) + ')'"
        >
          <path fill="#15314a" d="M-4 0h8v-56h-8ZM-9 -65H9v18H-9Z" />
          <path fill="#fde398" d="M-6-62H6v11H-6Z" />
          <circle v-if="phase !== 'daytime'" cy="-56" r="29" opacity=".18" fill="#ffb449" />
        </g>
      </g>
    </svg>
    <canvas ref="canvas" />
    <svg v-if="!still" :viewBox="'0 0 ' + grounds.width + ' ' + grounds.height" fill="none">
      <!-- Local strokes use the same integer grid as the building sprites. -->
      <g :transform="'scale(' + 1 / rasterScale + ')'" pointer-events="none">
        <g :transform="arenaRing" class="atrium-rings" stroke-linecap="round">
          <ellipse rx="53" ry="27" pathLength="100" stroke="#eafbff" stroke-width="2.2" stroke-dasharray="8 18 3 21"/>
          <ellipse rx="97" ry="52" cy="14" pathLength="100" stroke="#73eaff" stroke-width="2" stroke-dasharray="5 45"/>
        </g>
        <g v-if="phase !== 'home'" :transform="towerFace" shape-rendering="crispEdges">
          <svg v-for="dx in [-30,0,30]" :key="dx" :x="dx - 9" y="-214" width="18" height="209" overflow="hidden">
            <path class="tower-reflection" :style="{ animationDelay: (dx * .005) + 's' }"
              d="M0 0L18-16V-6L0 10ZM0 14 18-2V1L0 17Z" fill="#e7faff"/>
          </svg>
        </g>
        <path v-else :transform="conservatory" class="atrium-growlights" stroke="#95ffea" stroke-width="1.8"
          d="M-44 0l21-8L-2 0M2 0l21-8L44 0"/>
      </g>
      <g class="glints" fill="#fffbe0">
        <path
          v-for="([x, y], i) in reflections"
          :key="i"
          :transform="'translate(' + x + ' ' + y + ')'"
          :style="{ animationDelay: -i * 0.73 + 's' }"
          d="M0-23 3-4 29 0 3 4 0 23-3 4-29 0-3-4Z"
        />
      </g>
      <g
        class="campus-fountain"
        transform="translate(3200 2326) scale(.55 .48)"
        stroke="#f1ffff"
        stroke-linecap="round"
        stroke-width="5"
      >
        <path d="M-34-156Q-91-239-102-69M34-156Q91-239 102-69M-50-104Q-146-201-151-14M50-104Q146-201 151-14" />
        <path d="M-17-159Q0-294 17-159" />
      </g>
      <g v-if="phase !== 'home'" class="gull-flight" stroke="#fffce9" stroke-linecap="round" stroke-width="6">
        <path d="M210 712l20-7 17 12 18-8 20 10M128 750l15-6 13 9 12-6 16 9M162 674l14-4 10 7 13-4 10 7" />
      </g>
      <g v-if="phase !== 'home'" shape-rendering="crispEdges">
        <g v-for="([x, y], i) in walkers" :key="i" :transform="'translate(' + x + ' ' + y + ') scale(1.13)'">
          <g class="quay-walker" :style="{ animationDelay: -i * 2.5 + 's', animationDuration: 11 + (i % 3) * 3 + 's' }">
            <ellipse cx="4" cy="1" rx="8" ry="2" fill="#0f344759" />
            <path fill="#192942" d="M-4-13h8v11h-8ZM-4-3h3v4h-3ZM2-3h3v4H2Z" />
            <path fill="#fff8e2" d="M-4-13h8v6h-8ZM-6-12h2v6h-2Z" />
            <path fill="#f4c59a" d="M-3-20h8v7h-8Z" />
            <path :fill="i % 3 === 1 ? '#a65732' : '#302a49'" d="M-3-22h6v2h2v3h-6v6h-4v-9h2Z" />
            <path :fill="i % 2 ? '#c2374c' : '#31669c'" d="M1-13h3v4H1ZM-6-11h4v5h-4Z" />
          </g>
        </g>
      </g>
      <g v-for="([x, y], i) in flowers" :key="i" :transform="'translate(' + x + ' ' + y + ')'">
        <path
          class="petal"
          :fill="phase === 'home' ? '#ffe581' : '#ffe0e8'"
          d="M0 0h9v5H4v3H0Z"
          :style="{ animationDelay: -i * 0.91 + 's', animationDuration: 5 + (i % 4) + 's' }"
        />
      </g>
    </svg>
  </div>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue';
import type { CampusSchedulePeriod } from '../campus-character-schedule';
import { exposeCampus, type CampusScene, type CampusOverlay } from './campus';
import { at, lottery } from './glasswork';
import { grounds, rasterScale } from './grounds';

const props = defineProps<{ scene: CampusScene; phase: CampusSchedulePeriod; still: boolean; resolution: number; overlays?:readonly CampusOverlay[] }>();
const emit = defineEmits<{ paint: [canvas: HTMLCanvasElement] }>();
const canvas = ref<HTMLCanvasElement>();
const arenaRing = `translate(${at(413,159)[0]} ${at(413,159,66)[1] - 12})`;
const towerFace = `translate(${at(0,294)[0]} ${at(0,294)[1] - 11})`;
const conservatory = `translate(${at(-355,375)[0]} ${at(-355,375)[1] - 18})`;
const reflections = [
  [312, 783],
  [168, 1604],
  [140, 2407],
  [213, 3607],
  [774, 3930],
  [1530, 4145],
  [2058, 3955],
  [2676, 3836],
  [3026, 3926],
  [3457, 4038],
  [4020, 4055],
  [4832, 4222],
  [5663, 4113],
  [6178, 3892],
  [6291, 2862],
  [6209, 2030],
  [6081, 1505],
  [5820, 615],
  [4330, 142],
  [2810, 267],
  [2499, 1742],
  [2337, 1855],
  [2560, 2104],
  [2275, 2252],
  [2487, 2583],
  [2410, 1454],
  [3128, 2335],
  [3306, 2279],
  [3200, 710],
  [5321, 1532],
  [5478, 2576],
  [971, 1350],
  [1891, 1639],
  [1900, 2550],
];
const rand = lottery(771);
const walkers = [
  [1000, 2466],
  [1014, 1745],
  [1905, 2474],
  [2314, 2299],
  [2609, 2299],
  [3191, 1888],
  [3197, 2514],
  [3172, 2788],
  [4114, 1041],
  [5015, 1080],
  [4090, 1878],
  [5273, 2210],
  [4353, 3432],
  [4904, 2841],
  [5503, 3806],
  [5859, 3451],
];
const flowers = Array.from({ length: 24 }, (_, i) => [
  Math.round((i % 2 ? 3855 : 1690) + rand() * 370),
  Math.round((i % 2 ? 1617 : 2460) + rand() * 178),
]);
watch(
  [canvas, () => props.scene, () => props.phase, () => props.resolution,()=>props.overlays],
  ([target, scene, phase, resolution, overlays]) => {
    if (!target) return;
    if (target.width !== resolution) {
      target.width = resolution;
      target.height = (resolution * grounds.height) / grounds.width;
    }
    exposeCampus(target, scene, phase, overlays);
    emit('paint', target);
  },
  { flush: 'post' },
);
</script>
