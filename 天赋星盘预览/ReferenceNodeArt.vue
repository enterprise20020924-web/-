<template>
  <g class="vector-node-art" :class="['art-' + status, { 'is-hovered': hovered, 'just-unlocked': flash }]" :data-branch="node.branch" :transform="nodeTransform" fill="none">
    <template v-if="node.kind==='stat'">
      <circle class="badge-aura" r="24" :fill="auraFill"/>
      <circle r="22" stroke="var(--branch)" stroke-width=".8" opacity=".58"/>
      <path v-for="i in 12" :key="i" :transform="`rotate(${i*30})`" d="M0-23v4" stroke="#c5b594" stroke-width="1.2"/>
      <template v-if="status==='learned'">
        <path v-for="a in [0,90,180,270]" :key="a" :transform="`rotate(${a})`" d="M0-29l1.4 6L0-20l-1.4-3Z" fill="#e1faff"/>
      </template>
      <circle class="badge-frame" r="17.9" stroke-width="1.7"/>
      <circle class="badge-face" r="15.2" stroke-width=".9"/>
      <circle r="14.8" :fill="`url(#enamel-${node.branch})`"/>
      <path class="badge-engraving" d="M-11-12A16.2 16.2 0 0 1 11-12M-11 12A16.2 16.2 0 0 0 11 12" stroke-width=".7"/>
      <use class="property-glyph" :href="glyph" x="-10.5" y="-10.5" width="21" height="21"/>
      <path v-if="isPercent" class="badge-percent" d="M-2 12h4" stroke-width="1.3"/>
    </template>
    <template v-else>
      <circle r="27" stroke="var(--branch)" opacity=".55" stroke-width=".7"/><circle r="29" stroke="#bda985" opacity=".42" stroke-dasharray="2 7"/>
      <path v-for="i in 8" :key="i" :transform="`rotate(${45*i})`" d="M0-31v6" stroke="#c4b591"/>
      <g class="major-aura"><circle r="31" :fill="auraFill"/><path :d="starPath" fill="var(--branch)" stroke="var(--branch)" stroke-width="5" stroke-linejoin="round" opacity=".26"/></g>
      <path class="major-face" :d="starPath" :fill="fill" stroke="#c9ffff" stroke-width="1.5"/>
      <path class="major-facet" :d="innerPath" fill="none" :stroke="node.majorTier==='gold'?'#fffadb':node.majorTier==='blue'?'#e7ffff':'#ffecd0'" stroke-width="1.3"/>
      <path v-for="facet in facetPaths" :key="facet" :d="facet" fill="#081a30" opacity=".28"/>
      <g v-if="status==='learned'"><circle r="11.5" fill="#0b2549" stroke="var(--branch)"/><use :href="glyph" x="-7" y="-7" width="14" height="14" color="#ffffff"/></g>
      <g v-else class="major-lock" stroke-linejoin="round"><path d="M-4-1v-4a4 4 0 0 1 8 0v4" fill="none" stroke="#e0dcc4" stroke-width="2.6"/><path d="M-6-1H6V10H-6Z" fill="#d8d5ba" stroke="#182237" stroke-width="1.1"/><path d="M0 2V7" stroke="#182237" stroke-width="2.1"/></g>
    </template>
    <path v-if="status==='available'" class="frontier-glint" d="M18-27 20-21 26-19 20-17 18-11 16-17 10-19 16-21Z" fill="#fff4a0" stroke="#fff9ce" stroke-width=".5"/>
  </g>
</template>
<script setup lang="ts">
import {computed,inject} from 'vue';
import {STAT_META} from './reference-data.mjs';
const props=defineProps<{node:any;status:string;hovered:boolean;flash:boolean}>();
const pelagic=inject('amami-pelagic',false);
const nodeTransform = computed(() => `translate(${props.node.x} ${props.node.y})`+(pelagic?(props.node.kind==='stat'?' scale(1.26)':' scale(1.23)'):''));
const auraFill = computed(() => `url(#aura-${props.node.branch})`);
const glyph = computed(() => '#badge-glyph-' + props.node.icon);
const isPercent=computed(()=>Object.keys(props.node.bonuses??{}).some(key=>STAT_META[key]?.unit==='%'));
function starVertices(points:number, outer:number, inner:number) {
  const xScale=points===4 ? .78 : 1;
  return Array.from({length:points*2},(_,index)=>{
    const angle=-Math.PI/2+index*Math.PI/points;
    const radius=index%2 ? inner : outer;
    return `${Math.cos(angle)*radius*xScale} ${Math.sin(angle)*radius}`;
  });
}
function outline(vertices:string[]) { return 'M'+vertices.join('L')+'Z'; }
const pointCount=computed(()=>props.node.majorTier==='gold'?5:props.node.majorTier==='blue'?8:4);
const vertices=computed(()=>starVertices(pointCount.value,pointCount.value===4?25:24,pointCount.value===4?6:9));
const starPath=computed(()=>outline(vertices.value));
const facetPaths=computed(()=>Array.from({length:pointCount.value},(_,i)=>
  outline(['0 0',vertices.value[2*i],vertices.value[2*i+1]])));
const innerPath=computed(()=>outline(starVertices(pointCount.value,17,pointCount.value===4?3.8:5.5)));
const fill = computed(() => {
  const tier = props.node.majorTier === 'blue' ? 'cyan' : props.node.majorTier;
  const suffix = props.status === 'learned' ? '' : props.status === 'available' ? '-available' : '-locked';
  return `url(#${tier}-star${suffix})`;
});
</script>
<style scoped>
.badge-aura,.major-aura { opacity:0; transition:opacity .5s; }
.badge-frame { fill:#0b1126; stroke:#73715c; }
.badge-face { fill:#0a1229; stroke:#7a786456; }
.badge-engraving { stroke:#a9a58d; opacity:.35; }
.property-glyph { color:#8c8771; opacity:.78; }
.badge-percent { stroke:currentColor; color:#8c8771; }
.major-face { stroke:#363c3c; }
.major-facet { opacity:.27; }
.major-lock { opacity:.78; }
.art-learned .badge-aura { opacity:.7; }
.art-learned .badge-frame { fill:#3e9fea; stroke:#d5faff; }
.art-learned .badge-face { fill:url(#badge-disc); stroke:#86d6ff; }
.art-learned .badge-engraving { stroke:#fff; opacity:.9; }
.art-learned .property-glyph { color:#fff8d4; opacity:1; }
.art-learned .badge-percent { color:#fff8d4; }
.art-learned .major-aura { opacity:.9; }
.art-learned .major-face { stroke:#c9ffff; }
.art-learned .major-facet { opacity:1; }
.art-available .badge-frame { stroke:#b2b6b5; }
.art-available .property-glyph { color:#b9bcae; }
.art-available .major-face { stroke:#5c6969; }
.art-available .major-lock { opacity:1; }
.art-unaffordable .badge-frame { stroke:#898d91; }
.art-locked .badge-frame { opacity:.75; }
.is-hovered .badge-frame,.is-hovered .major-face { stroke:#d8f4ff; }
.just-unlocked .badge-aura,.just-unlocked .major-aura { animation:unlock-aura .8s ease-out; }
@keyframes unlock-aura { 20% { opacity:1; } }
.frontier-glint { animation:frontier-pulse 2.8s ease-in-out infinite; transform-origin:18px -19px; }
@keyframes frontier-pulse { 50% { opacity:.45; transform:scale(.78); } }
@media(prefers-reduced-motion:reduce) { .frontier-glint { animation:none; } }
</style>
