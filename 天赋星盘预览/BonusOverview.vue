<template>
  <section id="bonus-overview" class="bonus-panel" aria-labelledby="bonus-panel-title">
    <div class="bonus-panel-surface">
      <header class="bonus-panel-header">
        <div class="bonus-panel-title"><StarIcon name="constellation"/><div><h2 id="bonus-panel-title">加成总览</h2><p>已点亮 <b>{{ summary.learned }}</b> 颗星辰<span></span>已投入 <b>{{ spent }}</b> 点</p></div></div>
        <button class="bonus-panel-close" aria-label="收起加成总览" @click="emit('close')"><StarIcon name="close"/></button>
      </header>
      <div class="bonus-panel-content">
        <section class="bonus-stat-section">
          <h3><span>属性合计</span><i></i><StarIcon name="star"/></h3>
          <div v-if="groupedStats.length" class="bonus-stat-list">
            <div v-for="stat in groupedStats" :key="stat.name" class="bonus-stat-row">
              <StarIcon :name="stat.icon"/><span class="bonus-stat-name">{{ stat.name }}</span>
              <div class="bonus-stat-values"><span v-for="value in stat.values" :key="value.key" :title="value.unit==='%'?'百分比加成':'固定值加成'"><b>+{{ value.value }}</b><small v-if="value.unit">{{ value.unit }}</small></span></div>
            </div>
          </div>
          <p v-else class="bonus-panel-empty">点亮属性节点后，加成会汇总在这里。</p>
        </section>
        <section v-for="group in abilityGroups" :key="group.label" class="bonus-ability-section">
          <h3><span>{{ group.label }}</span><i></i><small>{{ group.nodes.length }}</small></h3>
          <article v-for="node in group.nodes" :key="node.id" class="bonus-ability">
            <span class="bonus-ability-symbol" :class="{ passive:node.kind==='passive' }"><StarIcon :name="node.icon"/></span>
            <div><h4>{{ node.name }} <small v-if="node.majorTier">{{ ({gold:'金星',red:'红星',blue:'青星'})[node.majorTier] }} · {{ node.requiredRank }} 阶</small></h4><p>{{ node.text }}</p></div>
          </article>
          <p v-if="!group.nodes.length" class="bonus-panel-empty">{{ group.empty }}</p>
        </section>
      </div>
      <div class="bonus-panel-foot" aria-hidden="true"><i></i><span></span><i></i></div>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import StarIcon from './StarIcon.vue';
type Stat={key:string;name:string;icon:string;value:number;unit:string};
type Ability={id:string;name:string;text:string;icon:string;kind:string;majorTier?:string;requiredRank?:string};
const props=defineProps<{general:boolean;summary:{learned:number;stats:Stat[];skills:Ability[];passives:Ability[]};spent:number}>();
const emit=defineEmits<{close:[]}>();
const careerOrder=['性斗力','忍耐力','最大耐力','魅力','幸运','暴击率','闪避率'];
const generalOrder=[
  '独立最终伤害','暴击伤害','技能命中','越级破压',
  '最大快感','独立受击减伤','敏感与持续快感抗性',
  '最大耐力','闪避率','回合自然回耐','部分闪避额外减伤',
  '魅力','幸运','对话体力恢复','对话快感缓释','商店消费折扣','任务与打工信用点',
];
const groupedStats=computed(()=>{
  const groups=new Map<string,{name:string;icon:string;values:Stat[]}>();
  for(const stat of props.summary.stats){
    const group=groups.get(stat.name)??{name:stat.name,icon:stat.icon,values:[]};
    group.values.push(stat);groups.set(stat.name,group);
  }
  const order=props.general ? generalOrder : careerOrder;
  return [...groups.values()].sort((a,b)=>order.indexOf(a.name)-order.indexOf(b.name)).map(group=>({...group,values:[...group.values].sort((a,b)=>a.unit.length-b.unit.length)}));
});
const abilityGroups=computed(()=>[
  ...(props.general?[]:[{label:'主动技能',nodes:props.summary.skills,empty:'暂无已解锁技能'}]),
  {label:'核心被动',nodes:props.summary.passives,empty:'暂无已解锁被动'},
]);
</script>
<style scoped>
.bonus-panel { position:absolute; left:0; bottom:calc(100% + 11px); z-index:1; width:352px; max-width:calc(100cqw - 40px); max-height:min(580px,calc(100cqh - 185px)); padding:1px; display:flex; color:#dcecff; background:linear-gradient(135deg,#9bdcffb3,#39608a80 55%,#6395c7a1); clip-path:polygon(0 0,calc(100% - 15px) 0,100% 15px,100% 100%,0 100%); transform-origin:60px bottom; }
.bonus-panel-surface { display:flex; flex-direction:column; width:100%; min-height:0; max-height:inherit; clip-path:inherit; background:radial-gradient(ellipse at 0 0,#154b77b3,transparent 68%),linear-gradient(145deg,#0c2547fa,#07152dfc); }
.bonus-panel-header { display:flex; align-items:flex-start; gap:8px; padding:18px 15px 15px 18px; flex-shrink:0; border-bottom:1px solid #72b4e331; position:relative; }
.bonus-panel-header:before { content:""; position:absolute; left:18px; top:0; width:54px; height:2px; background:#bceeff; box-shadow:0 0 10px #7cdbff88; }
.bonus-panel-title { display:flex; align-items:center; gap:11px; flex:1; }
.bonus-panel-title>svg { width:27px; height:27px; color:#9ddfff; flex-shrink:0; }
.bonus-panel-title h2 { color:#edf8ff; font:700 18px/1.3 var(--sans); letter-spacing:2px; }
.bonus-panel-title p { margin-top:7px; font:11px/1.5 var(--sans); color:#91abc6; white-space:nowrap; }
.bonus-panel-title p b { font:14px Georgia,serif; color:#d2eaff; margin:0 2px; }
.bonus-panel-title p span { display:inline-block; width:1px; height:9px; background:#88aed143; margin:0 9px; }
.bonus-panel-close { display:grid; place-items:center; width:27px; height:27px; flex-shrink:0; padding:0; color:#8bb6d9; border:1px solid transparent; border-radius:2px; }
.bonus-panel-close svg { width:15px; height:15px; }
.bonus-panel-close:hover { color:white; background:#9adfff15; border-color:#9cd9ff35; }
.bonus-panel-content { padding:16px 19px 10px; overflow-y:auto; min-height:0; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#41678e transparent; }
.bonus-panel h3 { display:flex; align-items:center; gap:10px; margin:0 0 7px; color:#a8c8e3; font:600 12px/1.5 var(--sans); letter-spacing:1px; }
.bonus-panel h3 i { height:1px; background:#78abd42b; flex:1; }
.bonus-panel h3 svg { width:11px; height:11px; color:#90bad8; }
.bonus-panel h3 small { font:12px Georgia,serif; color:#a9d7ed; letter-spacing:0; }
.bonus-stat-row { display:flex; align-items:center; gap:10px; min-height:36px; border-bottom:1px solid #86b4d417; }
.bonus-stat-row:last-child { border-bottom:0; }
.bonus-stat-row>svg { width:16px; height:16px; color:#81bedf; flex-shrink:0; }
.bonus-stat-name { color:#cee0ef; font:13px var(--sans); }
.bonus-stat-values { margin-left:auto; display:flex; align-items:baseline; gap:8px; color:#b0f0ff; }
.bonus-stat-values>span { display:flex; align-items:baseline; }
.bonus-stat-values>span+span:before { content:"·"; color:#507794; margin-right:8px; font:12px var(--sans); }
.bonus-stat-values b { font:20px/1.3 Georgia,serif; text-shadow:0 0 12px #85ddff24; }
.bonus-stat-values small { margin-left:1px; color:#9cd5ec; font:11px var(--sans); }
.bonus-ability-section { margin-top:18px; }
.bonus-ability { display:flex; align-items:flex-start; gap:11px; padding:10px 0; }
.bonus-ability+.bonus-ability { border-top:1px solid #86b4d419; }
.bonus-ability-symbol { display:grid; place-items:center; width:32px; height:34px; flex-shrink:0; color:#a4def9; background:linear-gradient(145deg,#528db527,#213d681a); border:1px solid #94cce12b; border-radius:2px 8px 2px 2px; }
.bonus-ability-symbol.passive { color:#e6ce99; border-color:#ddc79636; }
.bonus-ability-symbol svg { width:20px; height:20px; }
.bonus-ability h4 { margin:0 0 5px; font:600 14px/1.4 var(--sans); color:#e0eef8; }
.bonus-ability p { color:#95b1ca; font:12px/1.75 var(--sans); margin:0; text-wrap:pretty; }
.bonus-panel-empty { margin:0; padding:7px 0 4px; color:#718fae; font:12px/1.7 var(--sans); }
.bonus-panel-foot { display:flex; align-items:center; justify-content:flex-end; gap:4px; height:14px; padding:0 19px 8px; flex-shrink:0; }
.bonus-panel-foot i { width:3px; height:3px; background:#658dab; transform:rotate(45deg); }.bonus-panel-foot span { width:28px; height:1px; background:#658dab; }
@container (max-width:600px) { .bonus-panel { width:min(352px,calc(100cqw - 24px)); max-width:calc(100cqw - 24px); max-height:min(540px,calc(100cqh - 170px)); }.bonus-panel-header { padding:15px 13px 13px 16px; }.bonus-panel-content { padding:13px 16px 8px; } }
@container astrolabe (max-height:520px) and (min-width:560px) {
  .bonus-panel {
    bottom:0; z-index:2;
    max-height:calc(100cqh - 58px - var(--bp-safe-top,0px) - var(--bp-safe-bottom,0px));
  }
  .bonus-panel-header { padding:8px 12px; }
  .bonus-panel-close { height:32px; width:32px; }
}
@container astrolabe (max-width:520px) {
  .bonus-panel { width:calc(100cqw - 16px); max-width:none; }
}
</style>
