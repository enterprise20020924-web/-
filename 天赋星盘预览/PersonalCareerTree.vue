<template>
  <section class="career-screen" :data-career="profile.id" :aria-label="`${profile.name}的个人职业天赋树`">
    <CosmosBackdrop />
    <div class="career-vignette"></div>
    <div class="career-layout">
      <div class="career-portrait">
        <div class="portrait-halo"></div>
        <span class="portrait-index">PERSONAL CLASS / {{ profile.id==='torako'?'02':'01' }}</span>
        <img :src="portrait" :class="{'is-loaded':portraitLoaded}" :alt="`${profile.name}的个人天赋立绘`" decoding="async" fetchpriority="high" @load="handlePortraitLoaded" @error="handlePortraitError" />
        <div class="portrait-bottom-fade"></div>
        <div class="career-identity">
          <span class="identity-kicker">{{ profile.romanName }}</span>
          <h2>{{ profile.name }}</h2>
          <span class="identity-rule"></span>
          <div class="career-profession"><StarIcon name="orbit" /><strong>{{ profile.profession }}</strong><span>{{ profile.subtitle }}</span></div>
        </div>
      </div>
      <div class="career-canvas">
        <div class="career-chart-caption"><span>PERSONAL TALENTS</span><strong>个人职业</strong><small v-if="profile.pending">天赋待配置</small><small v-else>{{ state.unlocked.length }} / {{ CAREER_NODES.length }}</small></div>
        <div class="career-chart">
          <CareerWheelArt />
          <svg class="career-orbits" viewBox="0 0 900 900" fill="none" aria-hidden="true">
            <g v-for="edge in displayRoutes" :key="`${edge.from}-${edge.to}`" class="career-edge" :class="{'is-learned':edgeLearned(edge)}">
              <template v-if="edgeLearned(edge)">
                <path class="edge-bloom" :d="edgePath(edge)"/>
                <path class="edge-bloom-inner" :d="edgePath(edge)"/>
              </template>
              <path class="edge-under" :d="edgePath(edge)"/>
              <path class="edge-border" :d="edgePath(edge)"/>
              <path class="edge-light" :d="edgePath(edge)"/>
              <path class="edge-core" :d="edgePath(edge)"/>
            </g>
            <path v-for="edge in selectedRequirements" :key="`requires-${edge.from}`" class="career-requirement-line" :d="edgePath(edge)"/>
          </svg>
          <template v-if="profile.pending"><span v-for="node in CAREER_NODES" :key="`slot-${node.id}`" class="career-node career-node-pending" :style="{'left':`${node.x/9}%`,'top':`${node.y/9}%`}" aria-hidden="true"><CareerNodeArt :lit="false" /><StarIcon class="career-node-icon" name="star" /></span></template>
          <template v-else><button v-for="(node,index) in CAREER_NODES" :key="node.id" type="button" class="career-node" :class="[`is-${status(node)}`,`branch-${node.branch}`,{'is-selected':selectedId===node.id,'is-major':node.kind!=='stat','is-flashing':flashId===node.id}]" :style="{'left':`${node.x/9}%`,'top':`${node.y/9}%`,'--node-delay':`${index*18}ms`}" :aria-label="`${node.name}，${node.rank}阶，${statusLabels[status(node)]}`" :aria-pressed="selectedId===node.id" @click.stop="selectNode(node.id)" @mouseenter="hoverId=node.id" @mouseleave="hoverId=null" @focus="hoverId=node.id" @blur="hoverId=null">
            <CareerNodeArt :lit="status(node)==='learned'" />
            <span class="career-node-aura"></span>
            <StarIcon class="career-node-icon" :name="node.icon" />
            <span class="career-rank">{{ node.rank }}</span>
            <span v-if="status(node)==='learned'" class="career-node-check"><StarIcon name="check"/></span>
            <span v-if="hoverId===node.id" class="career-node-tip">{{ node.name }}<small>{{ kindLabels[node.kind] }} · {{ node.cost }} 点</small></span>
          </button></template>
        </div>
      </div>
    <Transition name="career-detail">
      <aside v-if="selected" class="career-node-detail" aria-label="职业节点详情" @click.stop>
        <div class="career-detail-heading"><span>{{ kindLabels[selected.kind] }} / {{ selected.branch==='light'?'月辉':'影月' }}</span><button aria-label="关闭职业节点详情" @click="dismissDetails"><StarIcon name="close"/></button></div>
        <div class="career-detail-body">
        <div class="career-detail-title"><StarIcon :name="selected.icon"/><h3>{{ selected.name }}</h3><span>{{ selected.rank }} 阶</span></div>
        <p>{{ selected.text }}</p>
        <div v-if="selected.kind==='skill'" class="career-skill-meta"><span>耐力 {{ selected.skillCost }}</span><span>冷却 {{ selected.cooldown }} 回合</span></div>
        <div class="career-required"><span>Lv.{{ rankLevel(selected.rank) }}</span><span v-if="selected.requires.length">前置：{{ selected.requires.map(id=>CAREER_NODE_MAP[id].name).join('、') }}</span><span v-else>职业起点</span></div>
        </div>
        <div class="career-detail-action"><strong>{{ selected.cost }}<small>职业点</small></strong><button v-if="selectedStatus==='learned'" class="career-refund" :disabled="refundBlocked" @click="emit('refund',selected.id)"><StarIcon name="reset"/>{{ refundBlocked?'需先撤回后续节点':'撤回节点' }}</button><button v-else :disabled="selectedStatus!=='available'" @click="emit('unlock',selected.id)"><StarIcon :name="selectedStatus==='available'?'star':'lock'"/>{{ learnLabel }}</button></div>
      </aside>
    </Transition>
    </div>
  </section>
</template>

<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref} from 'vue';
import CosmosBackdrop from './CosmosBackdrop.vue';
import CareerWheelArt from './CareerWheelArt.vue';
import CareerNodeArt from './CareerNodeArt.vue';
import StarIcon from './StarIcon.vue';
import type {CareerProfile} from './career-profiles';
import {CAREER_NODES,CAREER_NODE_MAP} from './career-data.mjs';
import {careerNodeStatus,careerRefundBlockers} from './career-model.mjs';
import {rankLevel} from './talent-model.mjs';
const props=defineProps<{profile:CareerProfile;state:any;level:number;flashId:string|null}>();
const emit=defineEmits<{unlock:[id:string];refund:[id:string]}>();
const portrait=ref(props.profile.portraitUrl);
const portraitLoaded=ref(false);
let portraitTimer:ReturnType<typeof setTimeout>|undefined;
function handlePortraitLoaded(){portraitLoaded.value=true;clearTimeout(portraitTimer);}
function handlePortraitError(){clearTimeout(portraitTimer);if(portrait.value!==props.profile.fallbackPortraitUrl)portrait.value=props.profile.fallbackPortraitUrl;}
onMounted(()=>{portraitTimer=setTimeout(()=>{if(!portraitLoaded.value)handlePortraitError();},8000);});
onBeforeUnmount(()=>clearTimeout(portraitTimer));
const selectedId=ref<string|null>(null),hoverId=ref<string|null>(null);
const selected=computed(()=>selectedId.value?CAREER_NODE_MAP[selectedId.value]:null);
const status=(node:any)=>careerNodeStatus(node,props.state,props.level);
const selectedStatus=computed(()=>selected.value?status(selected.value):'locked');
const refundBlocked=computed(()=>selected.value&&careerRefundBlockers(props.state,selected.value.id).length>0);
const kindLabels:Record<string,string>={stat:'属性',skill:'主动技能',passive:'职业被动'};
const statusLabels:Record<string,string>={learned:'已点亮',available:'可点亮',locked:'前置未解锁','rank-locked':'等阶不足',unaffordable:'点数不足'};
const learnLabel=computed(()=>selectedStatus.value==='rank-locked'?`达到 ${selected.value.rank} 阶后解锁`:selectedStatus.value==='locked'?'先点亮前置节点':selectedStatus.value==='unaffordable'?'职业点不足':'点亮节点');
// Four Y-shaped rails follow the reference's visual arrangement. Actual unlock requirements
// remain in the data model; selecting a node also reveals any additional prerequisite links.
const displayRoutes=[
  ['light-guard','moon-reserve'],['light-guard','moon-step'],['light-guard','light-awakening'],
  ['moon-shelter','night-vigil'],['moon-shelter','white-night'],['moon-shelter','quiet-sanctuary'],
  ['shadow-blade','shadow-reserve'],['shadow-blade','crescent-insight'],['shadow-blade','shadow-awakening'],
  ['shadow-return','eclipse-rhythm'],['shadow-return','final-night'],['shadow-return','dark-refrain'],
].map(([from,to])=>({from,to}));
const selectedRequirements=computed(()=>selected.value?selected.value.requires
  .filter((from:string)=>!displayRoutes.some(e=>(e.from===from&&e.to===selected.value.id)||(e.to===from&&e.from===selected.value.id)))
  .map((from:string)=>({from,to:selected.value.id})):[]);
function edgeLearned(edge:any){return props.state.unlocked.includes(edge.to)&&props.state.unlocked.includes(edge.from);}
function edgePath(edge:any){const a=CAREER_NODE_MAP[edge.from],b=CAREER_NODE_MAP[edge.to];return `M${a.x} ${a.y}L${b.x} ${b.y}`;}
function selectNode(id:string){selectedId.value=id;hoverId.value=null;}
function dismissDetails(){if(!selectedId.value)return false;selectedId.value=null;hoverId.value=null;return true;}
defineExpose({dismissDetails});
</script>

<style scoped>
.career-screen{position:absolute;inset:0;overflow:hidden;isolation:isolate;background:#030b26;}
.career-vignette{position:absolute;inset:0;background:linear-gradient(90deg,#0c22452b,transparent 38%,#050b2e45),linear-gradient(0deg,#030a27b0,transparent 22%);pointer-events:none;}
.career-layout{position:absolute;inset:70px 0 0;display:grid;grid-template-columns:40% 60%;}
.career-portrait{position:relative;min-width:0;overflow:visible;}
.portrait-halo{position:absolute;inset:6% -20% 0 -15%;background:radial-gradient(ellipse at 51% 46%,#6298da55,transparent 62%);}
.career-portrait>img{position:absolute;top:-10%;left:57%;height:135%;width:auto;max-width:none;transform:translateX(-50%);filter:drop-shadow(10px 8px 22px #010a207a);pointer-events:none;opacity:0;}
.career-portrait>img.is-loaded{opacity:1;animation:portrait-arrive .55s ease-out both;}
.career-screen[data-career="torako"] .career-portrait>img{top:auto;bottom:0;left:48%;height:auto;width:158%;}
.career-node-pending{opacity:.56;pointer-events:none;}
.career-node-pending>.career-node-icon{opacity:.25;}
.portrait-index{position:absolute;left:26px;top:12px;z-index:1;color:#a2c3dd9c;font:9px var(--sans);letter-spacing:2px;}
.portrait-bottom-fade{position:absolute;inset:65% -30% 0 -10%;background:linear-gradient(transparent,#040e2de8 94%);pointer-events:none;}
.career-identity{position:absolute;left:32px;right:-24px;bottom:116px;z-index:2;text-shadow:0 2px 15px #01091c,0 1px 3px #000;}
.identity-kicker{color:#bfdcf5;font:10px var(--sans);letter-spacing:3px;}
.career-identity h2{margin:9px 0 13px;color:#f4f8ff;font:700 clamp(24px,3cqi,43px)/1.2 var(--serif);letter-spacing:4px;white-space:nowrap;}
.identity-rule{display:block;width:175px;height:1px;background:linear-gradient(90deg,#eed69a,transparent);margin-bottom:12px;}
.career-profession{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
.career-profession>svg{width:20px;height:20px;color:#e9d49f;}
.career-profession strong{font:600 16px var(--serif);color:#f1dca9;letter-spacing:2px;}
.career-profession>span{font:10px var(--sans);color:#a9c8e5;flex-basis:100%;margin-left:28px;}
.career-canvas{position:relative;min-width:0;min-height:0;container-type:size;}
.career-chart-caption{position:absolute;right:33px;top:8px;display:flex;align-items:baseline;gap:12px;z-index:2;color:#dfefff;text-shadow:0 2px 8px #03112a;}
.career-chart-caption>span{font:9px var(--sans);letter-spacing:3px;color:#90b2d0;}
.career-chart-caption strong{font:600 25px var(--serif);letter-spacing:5px;}.career-chart-caption small{font:12px Georgia,serif;color:#d2c39e;}
.career-chart{position:absolute;left:50%;top:49%;width:min(107cqw,98cqh);aspect-ratio:1;transform:translate(-50%,-50%);isolation:isolate;}
.career-orbits{position:absolute;inset:0;z-index:1;width:100%;height:100%;overflow:visible;pointer-events:none;}
.career-edge{stroke-linecap:round;stroke-linejoin:round;}
.career-edge .edge-bloom{stroke:#efd13c;stroke-width:23;opacity:.15;}.career-edge .edge-bloom-inner{stroke:#fff13b;stroke-width:16;opacity:.36;}
.career-edge .edge-under{stroke:#071744;stroke-width:12;}.career-edge .edge-border{stroke:#b2b08a;stroke-width:8.5;opacity:.48;}.career-edge .edge-light{stroke:#244f91;stroke-width:6;}.career-edge .edge-core{stroke:#6fadd2;stroke-width:1.8;opacity:.6;}
.career-edge.is-learned .edge-border{stroke:#d7ac15;stroke-width:11;opacity:1;}.career-edge.is-learned .edge-light{stroke:#fff175;stroke-width:8;}.career-edge.is-learned .edge-core{stroke:#ffffe8;stroke-width:4.4;opacity:1;}
.career-requirement-line{stroke:#8be8ff;stroke-width:1.8;stroke-dasharray:4 7;opacity:.7;}
.career-node{position:absolute;display:grid;place-items:center;width:14.2%;aspect-ratio:1;height:auto;padding:0;border:0;border-radius:50%;transform:translate(-50%,-50%);color:#c2e8ff;background:none;box-shadow:none;z-index:3;transition:color .25s,filter .25s;animation:career-node-in .4s ease-out both;animation-delay:var(--node-delay);}
.career-node-aura{position:absolute;inset:0;border:1px solid #8bcdfb00;border-radius:50%;pointer-events:none;}
.career-node>.career-node-art{position:absolute;inset:0;width:100%;height:100%;}
.career-node>.career-node-icon{position:relative;width:41%;height:41%;stroke-width:1.35;filter:drop-shadow(0 1px 2px #010b27);}
.career-node.is-major>.career-node-icon{width:46%;height:46%;}
.career-node.is-learned{color:#fff8c8;}.career-node.is-learned>.career-node-icon{filter:drop-shadow(0 0 3px #d3a83170);}
.career-node.is-available{color:#e6fbff;}.career-node.is-available>.career-node-art{filter:drop-shadow(0 0 6px #4cbbff55);}
.career-node.is-locked>.career-node-icon,.career-node.is-rank-locked>.career-node-icon{opacity:.65;}
.career-node:hover,.career-node.is-selected{color:#fff8df;z-index:6;}.career-node:hover .career-node-aura,.career-node.is-selected .career-node-aura{border-color:#cfefff;box-shadow:0 0 13px #7dd1ff77;}
.career-node:focus-visible{outline:2px solid #fff3b5;outline-offset:2px;}.career-node.is-flashing{animation:career-node-flash .65s ease-out;}
.career-rank{position:absolute;right:1%;bottom:0;display:grid;place-items:center;min-width:21px;height:21px;padding:0 4px;color:#b1d4f8;background:#102b56;border:1px solid #8eb4d9;border-radius:50%;font:12px Georgia,serif;}
.is-learned .career-rank{color:#ffefbb;background:#45473c;border-color:#e1c77d;}.career-node-check{position:absolute;top:0;right:1%;display:grid;place-items:center;width:19px;height:19px;background:#e8d293;border:1px solid #fff8da;border-radius:50%;color:#263b4b;}.career-node-check svg{width:12px;height:12px;stroke-width:2;}
.career-node-tip{position:absolute;bottom:calc(100% + 13px);left:50%;transform:translateX(-50%);padding:9px 12px;min-width:max-content;border:1px solid #b8d8f47d;background:#08182ded;color:#f4f4e5;box-shadow:0 6px 20px #0006;font:12px var(--sans);pointer-events:none;}.career-node-tip small{display:block;margin-top:5px;font-size:10px;color:#94b6d3;}
.career-node-detail{position:absolute;right:26px;bottom:28px;width:330px;z-index:14;padding:13px 18px 17px;border:1px solid #b9cfdf70;border-top:2px solid #d4be88;background:linear-gradient(135deg,#102a52fa,#071630fc);box-shadow:0 15px 45px #010719aa;}
.career-detail-heading{display:flex;align-items:center;justify-content:space-between;color:#9eb9d4;font-size:10px;letter-spacing:1px;}.career-detail-heading>button{display:grid;place-items:center;width:27px;height:27px;color:#aac9e0;}.career-detail-heading svg{width:14px;height:14px;}
.career-detail-title{display:flex;align-items:center;gap:9px;margin:5px 0 12px;}.career-detail-title>svg{width:24px;height:24px;color:#e4ce92;}.career-detail-title h3{font:600 22px var(--serif);color:#f3f7ff;}.career-detail-title>span{margin-left:auto;border:1px solid #d6c08f66;padding:3px 6px;font-size:10px;color:#dfcb9f;}
.career-node-detail>p{font:12px/1.85 var(--sans);color:#c0d4e7;}.career-skill-meta{display:flex;gap:15px;font-size:10px;color:#9fbcd7;margin-top:8px;}.career-required{display:flex;gap:9px;margin:12px 0;color:#7f9ebd;font-size:9px;line-height:1.7;}.career-required span:first-child{white-space:nowrap;color:#d3bf97;}
.career-detail-action{display:flex;align-items:center;justify-content:space-between;border-top:1px solid #a8cce32e;padding-top:12px;gap:12px;}.career-detail-action>strong{font:24px Georgia,serif;color:#efdcad;white-space:nowrap;}.career-detail-action small{font:9px var(--sans);margin-left:4px;color:#809db9;}.career-detail-action>button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:35px;padding:6px 16px;border:1px solid #d8c28b91;background:linear-gradient(120deg,#7164498c,#213e58);color:#fff0c8;font:11px var(--sans);}.career-detail-action>button:disabled{color:#6b8ba6;border-color:#52718c55;background:#142a4166;}.career-detail-action>button svg{width:13px;height:13px;}.career-detail-action .career-refund{border-color:#87acc370;background:#29465d66;color:#b9d1e3;}
.career-detail-enter-active,.career-detail-leave-active{transition:opacity .16s,transform .2s;}.career-detail-enter-from,.career-detail-leave-to{opacity:0;transform:translateY(12px);}
@keyframes portrait-arrive{from{opacity:0;transform:translateX(-54%);}to{opacity:1;transform:translateX(-50%);}}@keyframes career-node-in{from{opacity:0;}to{opacity:1;}}@keyframes career-node-flash{30%{filter:brightness(2);}}
@container astrolabe (max-width:850px){.career-layout{grid-template-columns:34% 66%;}.career-identity{left:18px;bottom:112px;}.career-identity h2{font-size:27px;letter-spacing:1px;}.career-profession>span{max-width:170px;line-height:1.5;}.career-chart-caption>span{display:none;}.career-chart-caption strong{font-size:20px;}.career-node-detail{right:16px;bottom:20px;width:300px;}.career-rank{min-width:17px;height:17px;font-size:10px;}.career-node-check{width:15px;height:15px;}.career-node-check svg{width:10px;height:10px;}}
@container astrolabe (max-width:600px){.career-layout{inset:105px 0 0;display:block;}.career-portrait{position:absolute;inset:0 47% 0 0;opacity:.62;}.career-portrait>img{height:112%;left:20%;top:0;}.portrait-index{display:none;}.portrait-bottom-fade{inset:20% -120% 0 -20%;background:linear-gradient(transparent,#030c28e6);}.career-identity{position:absolute;left:16px;right:-160px;bottom:105px;}.identity-kicker{font-size:8px;letter-spacing:2px;}.career-identity h2{font-size:24px;margin:6px 0 8px;}.identity-rule{width:125px;margin-bottom:8px;}.career-profession strong{font-size:13px;}.career-profession>span{display:none;}.career-canvas{position:absolute;inset:0;}.career-chart{width:98cqw;top:39%;left:50%;}.career-chart-caption{top:5px;right:17px;}.career-chart-caption strong{font-size:16px;letter-spacing:3px;}.career-chart-caption small{font-size:10px;}.career-rank{min-width:14px;height:14px;font-size:9px;}.career-node-check{width:12px;height:12px;}.career-node-check svg{width:8px;height:8px;}.career-node-detail{left:12px;right:12px;bottom:100px;width:auto;padding:10px 15px 13px;}.career-detail-title h3{font-size:20px;}.career-node-tip{display:none;}}
@container astrolabe (max-width:600px){.career-screen[data-career="torako"] .career-portrait>img{top:auto;bottom:0;left:53%;width:220%;height:auto;}}
@container astrolabe (max-width:600px) {
  .career-layout { inset-block-start:116px; }
  .career-node-detail { bottom:64px; max-height:calc(100% - 180px); overflow-y:auto; }
  .career-detail-heading>button { width:44px; height:44px; }
  .career-detail-action>button { min-height:44px; }
}
.career-detail-body { display:contents; }
.career-detail-body > p { font:12px/1.85 var(--sans); color:#c0d4e7; }
@container astrolabe (max-height:520px) and (min-width:560px) {
  .career-layout { inset:calc(42px + var(--bp-safe-top,0px)) 0 0; display:grid; grid-template-columns:34% 66%; }
  .career-portrait, .career-canvas { position:relative; inset:auto; }
  .career-portrait > img, .career-screen[data-career="torako"] .career-portrait > img {
    top:0; left:50%; width:100%; height:100%; object-fit:contain; object-position:center top;
  }
  .career-identity { left:max(14px,var(--bp-safe-left,0px)); right:0; bottom:max(14px,var(--bp-safe-bottom,0px)); }
  .career-identity h2 { margin:3px 0; font-size:20px; }
  .career-profession > span, .portrait-index { display:none; }
  .career-chart-caption { top:0; right:12px; }
  .career-chart-caption strong { font-size:15px; }
  .career-layout:has(.career-node-detail) .career-canvas {
    margin-left:-8cqw; margin-right:calc(min(286px,40cqw) + max(8px,var(--bp-safe-right,0px)));
    margin-bottom:calc(38px + var(--bp-safe-bottom,0px));
  }
  .career-layout:has(.career-node-detail) .career-chart { left:50%; top:50%; width:min(98cqw,98cqh); }
  .career-layout:has(.career-node-detail) .career-chart-caption { display:none; }
  .career-node-detail {
    inset:8px max(8px,var(--bp-safe-right,0px)) max(8px,var(--bp-safe-bottom,0px)) auto;
    width:min(286px,40cqw); max-height:none; padding:6px 12px;
  }
}
@container astrolabe (max-width:520px) {
  .career-node-detail { height:min(230px,44cqh); max-height:min(230px,44cqh); }
}
@container astrolabe (max-width:520px) or ((max-height:520px) and (min-width:560px)) {
  .career-node-detail { display:flex; flex-direction:column; overflow:hidden; }
  .career-detail-body { display:block; flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; }
  .career-detail-action { flex:none; padding-top:4px; }
  .career-detail-action > button { min-height:44px; }
}
@media(prefers-reduced-motion:reduce){.career-portrait>img,.career-node{animation:none;}.career-detail-enter-active,.career-detail-leave-active{transition:none;}}
@container astrolabe (max-width:850px) {
  .career-portrait > img, .career-node > .career-node-icon, .career-node.is-learned > .career-node-icon { filter:none; }
}
@media (hover:none) and (pointer:coarse) {
  .career-portrait > img, .career-node > .career-node-icon, .career-node.is-learned > .career-node-icon { filter:none; }
}
</style>
