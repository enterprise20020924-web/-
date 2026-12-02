<template>
  <aside v-if="node && node.kind !== 'origin'" class="node-detail" :class="[`detail-${node.kind}`, { 'detail-collapsed': collapsed }]" aria-label="节点详情">
    <div class="detail-topline"><span :style="{color:branch?.highlight}"><i v-if="branch" class="branch-dot" :style="{background:branch.color}"></i>{{ branch?.name ?? '' }}</span><button :aria-label="collapsed ? '展开节点详情' : '收起节点详情'" @click="emit('toggle')"><StarIcon :name="collapsed ? 'list' : 'minus'"/></button></div>
    <div class="detail-scroll">
      <Transition name="detail-change" mode="out-in">
        <div :key="node.id" class="detail-content">
          <div class="detail-emblem" :class="`emblem-${status}`"><div class="emblem-ring"></div><div class="emblem-diamond"></div><StarIcon :name="node.icon"/><span class="emblem-spark spark-a"></span><span class="emblem-spark spark-b"></span></div>
          <div class="detail-kind"><span>{{ KIND_NAMES[node.kind] }}</span><i></i><span :class="`status-${status}`">{{ statusLabel }}</span></div>
          <h2>{{ node.name }}</h2>
          <div v-if="isMajor" class="node-rank-gate" :class="{'rank-met':rankMet}" aria-label="等阶要求">
            <span class="node-rank-seal">{{ node.requiredRank }}</span>
            <div class="node-rank-threshold"><strong>{{ node.requiredRank }} 阶解锁</strong></div>
            <div class="node-rank-current"><span>当前{{ currentRank==='无段位'?'无段位':`${currentRank} 阶` }}</span><b><StarIcon :name="rankMet?'check':'lock'"/>{{ rankMet?'已达成':'未达成' }}</b></div>
          </div>
          <div class="effect-description"><StarIcon :name="node.kind === 'stat' ? node.icon : 'star'"/><p>{{ node.text }}</p></div>
          <div v-if="node.skillCost != null" class="skill-costs"><span><StarIcon name="wave"/>耐力 <strong>{{ node.skillCost }}</strong></span><span><StarIcon name="clock"/>冷却 <strong>{{ node.cooldown }} 回合</strong></span></div>
          <div v-if="isMajor" class="node-major-gate" :class="{'quota-full':quotaBlocked}"><div><StarIcon :name="quotaBlocked?'lock':'star'"/><span>大星名额</span><strong>{{ usedMajors }}<small> / {{ allowedMajors }}</small></strong></div><p v-if="quotaBlocked">下一名额于 <b>Lv.{{ nextMajorLevel }}</b> 开放</p></div>
          <div v-if="parents.length" class="node-requirements"><h3><span>前置节点</span></h3><button v-for="parent in parents" :key="parent.id" :class="{ 'requirement-done': state.unlocked.includes(parent.id) }" @click="emit('select', parent.id)"><StarIcon :name="state.unlocked.includes(parent.id) ? 'check' : 'lock'"/><span>{{ parent.name }}</span><StarIcon name="chevron"/></button></div>
        </div>
      </Transition>
    </div>
    <div class="detail-actions">
      <template v-if="status === 'learned'"><div class="cost-line"><span><StarIcon name="check"/>已点亮</span><strong>{{ node.cost }} <small>点</small></strong></div><button class="refund-button" :disabled="blockers.length > 0" @click="emit('refund')"><StarIcon name="reset"/>{{ blockers.length ? '需先撤回后续节点' : '撤回此节点' }}</button></template>
      <template v-else><div class="cost-line"><span>点亮消耗</span><strong>{{ node.cost }} <small>天赋点</small></strong></div><button class="learn-button" :disabled="status !== 'available'" @click="emit('unlock')"><StarIcon :name="status === 'locked'||status==='level-locked'||status==='rank-locked' ? 'lock' : 'star'"/>{{ unlockLabel }}<StarIcon v-if="status === 'available'" name="chevron"/></button></template>
    </div>
  </aside>
</template>
<script setup lang="ts">
import { computed } from 'vue';
import StarIcon from './StarIcon.vue';
import { BRANCHES, NODE_MAP, KIND_NAMES } from './reference-data.mjs';
import { getNodeStatus, refundBlockers, majorStarCount, majorStarLimit, nextMajorUnlockLevel, effectiveRank, rankRequirementMet } from './talent-model.mjs';
const props = defineProps<{ node: any; state: any; collapsed: boolean }>();
const emit = defineEmits<{ select: [id: string]; unlock: []; refund: []; toggle: [] }>();
const branch = computed(() => BRANCHES.find(branch => branch.id === props.node.branch));
const parents = computed(() => props.node.requires.filter((id: string) => id !== 'origin').map((id: string) => NODE_MAP[id]));
const status = computed(() => getNodeStatus(props.node, props.state));
const blockers = computed(() => refundBlockers(props.state, props.node.id));
const isMajor=computed(()=>props.node.kind==='skill'||props.node.kind==='passive');
const currentRank=computed(()=>effectiveRank(props.state));
const rankMet=computed(()=>rankRequirementMet(props.node,props.state));
const usedMajors=computed(()=>majorStarCount(props.state));
const allowedMajors=computed(()=>majorStarLimit(props.state.level));
const nextMajorLevel=computed(()=>nextMajorUnlockLevel(props.state));
const quotaBlocked=computed(()=>isMajor.value&&status.value!=='learned'&&usedMajors.value>=allowedMajors.value);
const statusLabel = computed(() => ({ learned: '已点亮', available: '可点亮', locked: '尚未解锁', unaffordable: '点数不足', 'level-locked':`需 Lv.${nextMajorLevel.value}`, 'rank-locked':`需 ${props.node.requiredRank} 阶` })[status.value]);
const unlockLabel=computed(()=>status.value==='level-locked'?`Lv.${nextMajorLevel.value} 开放下一名额`:status.value==='rank-locked'?`达到 ${props.node.requiredRank} 阶后可点亮`:status.value==='locked'?'先点亮前置节点':status.value==='unaffordable'?'天赋点不足':'点亮此星');
</script>
