<template>
  <header class="am-header">
    <div class="am-header__lead">
      <svg viewBox="0 0 305 92" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4h305l-56 76L0 91Z" fill="#032675"/>
        <path d="M0 0h303l-56 75L0 86Z" fill="#fff"/>
        <path d="M0 82Q166 72 254 66L233 82 0 90Z" fill="#4eeaff"/>
        <path d="M0 0h105L62 79 0 82Z" fill="#134fea"/>
      </svg>
      <AmamiMark />
      <h1>入学档案</h1>
    </div>
    <nav class="am-rail" aria-label="入学档案填报步骤">
      <svg viewBox="0 0 600 8" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M0 3H600" stroke="#b9eeff" stroke-width="2" stroke-dasharray="3 5"/>
        <path d="M0 3H600" stroke="#50fcff" stroke-width="5" pathLength="100" :stroke-dasharray="track+' 100'"/>
      </svg>
      <button v-for="(item,index) in items" :key="item.id" type="button" class="am-rail__tab"
         :class="{ 'is-current':item.id === activeStepId, 'is-done':item.id < activeStepId }"
         :aria-label="item.label" :disabled="item.id > activeStepId"
         :aria-current="item.id===activeStepId?'step':undefined" @click="$emit('go',item.id)">
        <svg v-if="item.id===activeStepId" viewBox="0 0 160 62" aria-hidden="true" preserveAspectRatio="none">
          <path d="M17 7H160L140 58 4 62Z" fill="#003497"/>
          <path d="M19 3 159 0 140 53 2 58Z" fill="#60fbff"/>
          <path d="M17 2 157 0 143 46 0 52Z" fill="#fff"/>
          <path d="M25 51 120 52 112 61 41 60Z" fill="#ffe86e"/>
        </svg>
        <b>{{ pad(index + 1) }}</b>
        <span>{{ item.id===1?'入学指南':item.label }}</span>
        <AdmissionIcon v-if="item.id < activeStepId" name="check" :size="14"/>
      </button>
    </nav>
    <div class="am-tools">
      <div class="am-counter" role="img" :aria-label="`档案完整度 ${roundedProgress}%`">
        <svg viewBox="0 0 50 50" fill="none" aria-hidden="true">
          <circle cx="25" cy="25" r="23" stroke="white" stroke-opacity=".3" stroke-width="3"/>
          <circle cx="25" cy="25" r="23" stroke="#6efcff" stroke-width="4" pathLength="100" :stroke-dasharray="roundedProgress+' 100'" transform="rotate(-90 25 25)"/>
        </svg>
        <strong>{{roundedProgress}}%</strong>
      </div>
      <button type="button" class="am-tool" :aria-label="motionReduced ? '开启动效' : '减少动效'"
        :title="motionReduced ? '开启动效' : '减少动效'" @click="$emit('toggle-motion')">
        <AdmissionIcon :name="motionReduced ? 'play' : 'pause'" :size="18"/>
      </button>
      <button type="button" class="am-tool" aria-label="兑换码" title="兑换码" :aria-expanded="cheatOpen" @click="$emit('toggle-cheat')">
        <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
          <path d="M2 6h20v4a2 2 0 0 0 0 4v4H2v-4a2 2 0 0 0 0-4ZM15 6v3m0 2v2m0 2v3M6 12h6m-3-3v6"/>
        </svg>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AmamiMark from '../../vector/AmamiMark.vue';
import AdmissionIcon from './AdmissionIcon.vue';
export interface AdmissionNavItem {id:number;label:string;icon:string}
const props=defineProps<{items:AdmissionNavItem[];current:number;activeId?:number;progress?:number;total:number;motionReduced:boolean;cheatOpen:boolean}>();
defineEmits<{go:[id:number];'toggle-motion':[];'toggle-cheat':[]}>();
const pad=(i:number)=>(''+i).padStart(2,'0');
const activeStepId=computed(()=>props.activeId??props.current);
const roundedProgress=computed(()=>Math.round(props.progress??props.current/props.total*100));
const track=computed(()=>100*(props.current-1)/Math.max(props.total-1,1));
</script>
<style scoped lang="scss">
.am-header{position:relative;display:grid;align-items:center;grid-template-columns:min(22vw,284px) 1fr 148px;gap:2vw;color:white;padding:0 14px 18px 0}
.am-header__lead{isolation:isolate;position:relative;display:flex;align-items:center;height:clamp(66px,7vw,88px);padding:0 0 9px 3%;gap:6%;
  >svg:first-child{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
  >:nth-child(2){width:25%;height:50%}
  h1{font-size:clamp(14px,1.7vw,25px);font-weight:1000;transform:skew(-12deg) rotate(-2deg);letter-spacing:.04em;color:#052876;margin:0}
}
.am-rail{display:flex;position:relative;align-items:center;justify-content:space-around;gap:3px;padding-top:10px;max-width:1000px;width:100%;margin:auto;isolation:isolate;
 >svg{position:absolute;top:100%;left:10%;width:80%;height:3px;z-index:-1}
 path{transition:stroke-dasharray .45s ease}
}
.am-rail .am-rail__tab{
 display:flex;align-items:center;justify-content:center;isolation:isolate;position:relative;gap:6px;flex:1 1 0;min-width:0;height:46px;border:0;background:none;color:#d2e5ff;padding:0;font-size:var(--am-fs-13);line-height:1;
 >svg:first-child{position:absolute;inset:-12% -5%;width:110%;height:132%;z-index:-1}
 b{font:italic 400 1.35em/1 Impact,'Bahnschrift',sans-serif}
 span{font-weight:850;white-space:nowrap}
 &.is-current{color:#03165b;rotate:-3deg;font-size:var(--am-fs-15);z-index:1}
 &.is-done{color:#77ffff}
 &:disabled{cursor:default;color:#c1d6ff}
 &:hover:not(:disabled,.is-current){color:white}
}
.am-tools{display:flex;align-items:center;gap:2px;justify-content:flex-end;padding-top:7px}
.am-counter{display:grid;place-items:center;width:48px;aspect-ratio:1;margin-right:4px;
 svg,strong{grid-area:1/1}
 svg{width:100%;height:100%}
 strong{font:850 var(--am-fs-13)/1 var(--am-font-num)}
}
.am-tools button{border:0;background:none;display:grid;place-items:center;width:42px;aspect-ratio:1;
 &:hover,&[aria-expanded=true]{color:#60faff;background:#04164a99}
}
@media(max-width:1080px){
 .am-header{grid-template-columns:202px 1fr 126px;gap:10px;padding-right:8px}
 .am-rail .am-rail__tab{gap:3px;font-size:var(--am-fs-12)}
 .am-rail .am-rail__tab.is-current{font-size:var(--am-fs-13)}
 .am-rail .am-rail__tab.is-done b{display:none}
 .am-counter{width:41px}
}
@media(max-width:870px){
 .am-header{grid-template-columns:185px 1fr;gap:0 6px}
 .am-header__lead{height:52px;padding-bottom:4px}
 .am-rail{grid-row:2;grid-column:1/-1;max-width:640px;padding:2px 7px}
 .am-rail .am-rail__tab{height:39px}
}
@media(max-width:550px){
 .am-header{grid-template-columns:min(48vw,180px) 1fr}
 .am-header__lead h1{font-size:var(--am-fs-15)}
 .am-header__lead>:nth-child(2){width:24%}
 .am-tools{padding-top:2px}
 .am-rail{padding:4px 0 1px 6px}
 .am-rail .am-rail__tab{height:42px;flex-direction:column;gap:1px;font-size:var(--am-fs-11)}
 .am-rail .am-rail__tab.is-current{flex:1.24;font-size:var(--am-fs-12)}
 .am-rail .am-rail__tab.is-done svg{order:-1}
}
</style>
