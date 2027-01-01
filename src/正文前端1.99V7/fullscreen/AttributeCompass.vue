<template>
  <div class="bp-compass">
    <svg class="bp-compass-plot" viewBox="-94 -94 188 188" fill="none" aria-hidden="true">
      <defs>
        <linearGradient :id="uid" x1=".2" y1=".1" x2=".8" y2="1">
          <stop stop-color="#38f7ff" stop-opacity=".83"/>
          <stop offset="1" stop-color="#2055f6" stop-opacity=".47"/>
        </linearGradient>
      </defs>
      <circle r="73" stroke="#477dda" stroke-width="2" stroke-dasharray="1 5"/>
      <circle r="65" fill="#081e62" stroke="#438dfe" stroke-width="1.2"/>
      <path d="M-52-52A73 73 0 0 1 65-33M67 29A73 73 0 0 1-55 48" stroke="#75faff" stroke-width="2.5"/>
      <g stroke="#79d2ff" stroke-opacity=".44" stroke-width=".85">
        <polygon v-for="n in 4" :key="n" :points="rings[n-1]"/>
        <path v-for="(end,i) in axes" :key="i" :d="'M0 0L'+end.x+' '+end.y"/>
      </g>
      <g class="bp-compass-shape">
        <polygon :points="shape" :fill="'url(#'+uid+')'" stroke="#5effff" stroke-linejoin="round" stroke-width="2.6"/>
        <circle v-for="(pt,i) in dots" :key="i" :cx="pt.x" :cy="pt.y" :r="current===i?5.4:2.8" :fill="current===i?'#ffef65':'white'" stroke="#052679" />
      </g>
      <g v-for="(pt,i) in marks" :key="i" :transform="'translate('+pt.x+' '+pt.y+')'">
        <text text-anchor="middle" dy="4" :fill="current===i?'#fff074':'#a7edff'">{{ (i+1).toString().padStart(2,'0') }}</text>
      </g>
    </svg>
    <div class="bp-compass-table">
      <div v-for="(param,i) in items" :key="param.label" class="bp-compass-row" :class="{'is-selected':i===current}"
        @pointerenter="current=i" @pointerleave="current=-1">
        <em>{{ (i+1).toString().padStart(2,'0') }}</em>
        <span>{{ param.label }}</span>
        <svg viewBox="0 0 80 11" fill="none" aria-hidden="true" preserveAspectRatio="none">
          <path d="M5 2H80L76 10H1Z" fill="#041745"/>
          <path d="M5 2H80L76 10H1Z" :style="{ transform:'scaleX('+ratio(param)+')' }" fill="currentColor"/>
        </svg>
        <strong>{{ param.display }}</strong>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import {computed,ref,useId} from 'vue';
import type {TacticalOverview} from './tactical-overview-data';
const props=defineProps<{items:TacticalOverview['sixParams']}>();
const uid='compass-'+useId();
const current=ref(-1);
const angles=Array.from({length:6},(_,i)=>i*Math.PI/3);
const point=(angle:number,r:number)=>({x:Math.sin(angle)*r,y:-Math.cos(angle)*r});
const asPoints=(points:{x:number;y:number}[])=>points.map(p=>p.x+','+p.y).join(' ');
const rings=[15,30,45,60].map(r=>asPoints(angles.map(a=>point(a,r))));
const axes=angles.map(a=>point(a,60));
const marks=angles.map(a=>point(a,83));
const ratio=(item:TacticalOverview['sixParams'][number])=>Math.max(0,Math.min(1,item.value/Math.max(item.max,1)));
const dots=computed(()=>props.items.map((item,i)=>point(angles[i],ratio(item)*60)));
const shape=computed(()=>asPoints(dots.value));
</script>
<style scoped>
.bp-compass{display:flex;align-items:center;justify-content:space-between;gap:2%;padding:3px 3% 0;color:#fff}
.bp-compass-plot{display:block;width:38%;max-height:188px;overflow:visible}
.bp-compass-plot text,.bp-compass-table em {font:400 12px/1 Impact,'Bahnschrift',sans-serif;letter-spacing:.055em}
.bp-compass-table {min-width:0;flex:1;display:grid;gap:2px}
.bp-compass-row{display:grid;align-items:center;grid-template-columns:18px auto 1fr minmax(42px,auto);gap:6px;min-height:clamp(23px,2.75vh,32px);font-size:13px;font-weight:800;padding-inline:4px}
.bp-compass-row em{color:#67e9ff;transform:skewX(-9deg)}
.bp-compass-row svg{color:#5df5ff;width:100%;height:9px;min-width:0}
.bp-compass-row strong{text-align:right;font:900 italic 17px/1.2 'Bahnschrift','Arial Narrow',sans-serif;font-variant-numeric:tabular-nums}
.bp-compass-row:nth-child(odd){background:#5086da22}
.bp-compass-row.is-selected {color:#fff38a;background:#466de666}
.bp-compass-row.is-selected svg{color:#ffec72}
@media(prefers-reduced-motion:no-preference){
 .bp-compass-shape{animation:chart-ink .56s cubic-bezier(.3,.81,.19,1.16) backwards}
 @keyframes chart-ink{from{scale:.1;opacity:.24;rotate:-22deg}}
}
@media(max-height:720px){
 .bp-compass-plot{max-height:136px}
 .bp-compass-row{min-height:20px}
}
</style>
