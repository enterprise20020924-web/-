<template>
  <main ref="appRoot" class="astro-app" :class="{'is-embedded':embedded,'is-career-view':activeTree==='career','pelagic-chart':pelagic}" :data-glow="glow" @click="closeSettings">
    <header class="astro-header">
      <button v-if="embedded" class="astro-return" aria-label="返回正文" @click="emit('close')"><StarIcon name="chevron"/><span>返回</span></button>
      <div class="astro-brand"><div class="brand-seal"><StarIcon name="origin"/></div><h1>天赋星盘</h1></div>
      <nav class="astro-tree-switch" aria-label="天赋树切换"><button :aria-pressed="activeTree==='general'" @click="switchTree('general')"><StarIcon name="constellation"/><span>通用星盘</span></button><button v-if="careerProfile" :aria-pressed="activeTree==='career'" @click="switchTree('career')"><StarIcon name="crest"/><span>个人职业</span></button></nav>
      <div class="header-actions">
        <button class="progression-trigger" aria-label="调整等级与大星名额" :aria-expanded="settingsOpen" :title="`Lv.${state.level} · ${currentRank === '无段位' ? currentRank : `${currentRank}阶`}`" @click.stop="settingsOpen = !settingsOpen"><span class="progression-rank" :title="currentRank === '无段位' ? currentRank : `${currentRank}阶`">{{ currentRank }}</span><span class="progression-level">Lv.<b>{{ state.level }}</b></span><template v-if="activeTree==='general'"><i></i><span class="progression-quota" :class="{'is-full':majorUsed>=majorLimit}"><StarIcon name="star"/><b>{{ majorUsed }}</b><small>/ {{ majorLimit }}</small></span></template></button>
        <div class="point-counter" :aria-label="activeTree==='career'?'可用职业点':'可用天赋点'"><StarIcon name="star"/><div><span>{{ activeTree==='career'?'职业点':'天赋点' }}</span><strong :key="remaining">{{ remaining }}</strong></div></div>
        <button class="settings-trigger icon-button" aria-label="预览设置" :aria-expanded="settingsOpen" @click.stop="settingsOpen = !settingsOpen"><StarIcon name="settings"/></button>
      </div>
      <Transition name="popover"><section v-if="settingsOpen" class="preview-settings" aria-label="预览设置" @click.stop>
        <h2>星盘设置</h2>
        <LevelPreviewControls :state="state" :show-major-quota="activeTree==='general'" :minimum-level-override="allocationMinimumLevel" :available-points-override="activeTree==='career'?remaining:undefined" :point-total-override="activeTree==='career'?careerTotalPoints(careerState,state.level):undefined" @change-level="changeLevel" @change-rank="changeRank"/>
        <span class="setting-label">星光亮度</span><div class="glow-options"><button v-for="option in glowOptions" :key="option.id" :aria-pressed="glow === option.id" @click="glow = option.id">{{ option.label }}</button></div>
        <button class="setting-action" @click="addPoints"><StarIcon name="plus"/>补充 12 {{ activeTree==='career'?'职业点':'天赋点' }}</button><button class="setting-action" @click="openOverlay('reset')"><StarIcon name="reset"/>{{ activeTree==='career'?'重置职业树':'重置星盘' }}</button>
      </section></Transition>
    </header>
    <div class="astro-workspace" :class="{ 'with-collapsed-detail': detailCollapsed }">
      <StarBoard v-if="activeTree==='general'" ref="board" :initial-view="generalView" :state="state" :selected-id="selectedId" :active-branch="activeBranch" :flash-id="flashId" @select="selectNode" @overview="setBranch(null)"/>
      <PersonalCareerTree v-else-if="careerProfile" :key="careerId" ref="careerBoard" :profile="careerProfile" :state="careerState" :level="state.level" :flash-id="flashId" @unlock="learnCareer" @refund="refundCareer"/>
      <nav v-if="pelagic&&activeTree==='general'" class="pelagic-track-picker" aria-label="定位星轨">
        <button
v-for="branch in tracks" :key="branch.id" type="button" :data-branch="branch.id"
          :aria-pressed="activeBranch===branch.id" :aria-label="activeBranch===branch.id?'恢复星盘全览':'定位'+branch.name"
          :title="branch.constellation" @click="setBranch(activeBranch===branch.id?null:branch.id)">
          <StarIcon :name="branch.symbol"/><span>{{branch.name.slice(0,2)}}</span>
        </button>
      </nav>
      <div class="bonus-overview-dock">
        <Transition name="bonus-rise"><BonusOverview v-if="bonusOpen" :general="activeTree==='general'" :summary="summary" :spent="spent" @close="closeBonus"/></Transition>
        <button ref="bonusTrigger" class="bonus-overview-trigger" aria-label="查看加成总览" :aria-expanded="bonusOpen" aria-controls="bonus-overview" @click="toggleBonus"><StarIcon name="list"/><span>加成总览</span><small :aria-label="`已点亮 ${summary.learned} 个节点`">{{ summary.learned }}</small><StarIcon class="bonus-toggle-arrow" name="chevron"/></button>
      </div>
      <NodeDetail v-if="activeTree==='general'" :node="selectedNode" :state="state" :collapsed="detailCollapsed" @select="focusNode" @unlock="learnSelected" @refund="refundSelected" @toggle="detailCollapsed = !detailCollapsed"/>
    </div>
    <Transition name="toast"><div v-if="toastMessage" class="star-toast" role="status"><StarIcon name="star"/><span>{{ toastMessage }}</span></div></Transition>
    <dialog ref="dialog" class="astro-modal" @cancel.prevent="closeOverlay" @click="onDialogClick">
      <div v-if="overlay === 'reset'" class="reset-dialog"><StarIcon class="reset-emblem" name="orbit"/><h2>{{ activeTree==='career'?'重新选择职业路线？':'重新选择星轨？' }}</h2><p>撤回已点亮的 {{ summary.learned }} 个节点，返还 {{ spent }} {{ activeTree==='career'?'职业点':'天赋点' }}。</p><div><button class="cancel-reset" @click="closeOverlay">保留当前分配</button><button class="learn-button" @click="resetTree">重新分配</button></div></div>
    </dialog>
  </main>
</template>
<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import StarIcon from './StarIcon.vue';
import StarBoard from './StarBoard.vue';
import type { StarView } from './use-star-camera';
import NodeDetail from './NodeDetail.vue';
import BonusOverview from './BonusOverview.vue';
import LevelPreviewControls from './LevelPreviewControls.vue';
import PersonalCareerTree from './PersonalCareerTree.vue';
import {CAREER_NODE_MAP} from './career-data.mjs';
import {CAREER_PROFILES} from './career-profiles';
import {normalizeCareerState,careerRemaining,careerSpent,careerTotalPoints,summarizeCareer,unlockCareerNode,refundCareerNode,addCareerPoints,minimumCareerLevel} from './career-model.mjs';
import { BRANCHES, NODE_MAP, STORAGE_KEY } from './reference-data.mjs';
import { createInitialState, normalizeState, remainingPoints, spentPoints, summarizeState, unlockNode, refundNode, majorStarCount, majorStarLimit, setPreviewLevel, minimumLevelForState, addPreviewPoints, playerRank, effectiveRank, setPreviewRank } from './talent-model.mjs';
const pelagic = inject('amami-pelagic', false);
const symbols: Record<string,string> = {offense:'comet', rhythm:'wing', defense:'shield', campus:'bloom'};
const tracks = BRANCHES.filter(b=>b.id in symbols).map(b=>({...b, symbol:symbols[b.id]}));
const props=defineProps<{ embedded?: boolean; identity?:string }>();
const emit=defineEmits<{ close:[] }>();
const appRoot = ref<HTMLElement | null>(null);
function readStorage(key: string) {
  try { return window.localStorage.getItem(key); }
  catch (error) { console.warn('[星盘] 无法读取本地分配记录', error); return null; }
}
function writeStorage(key: string, value: string) {
  try { window.localStorage.setItem(key, value); }
  catch (error) { console.warn('[星盘] 这次分配只保留在当前页面', error); }
}
const state = ref(createInitialState());
try {
  const saved=readStorage(STORAGE_KEY);
  if(saved){
    const parsed=JSON.parse(saved);
    const backupKey=`${STORAGE_KEY}:before-v5-quadrants`;
    if([1,2,3,4].includes(parsed?.version) && readStorage(backupKey)===null) writeStorage(backupKey,saved);
    state.value=normalizeState(parsed);writeStorage(STORAGE_KEY,JSON.stringify(state.value));
  }
} catch (error) { console.warn('[星盘] 无法解析原有星轨分配', error); }
const query = new URLSearchParams(props.embedded ? '' : location.search);
// The embedded page receives the current chat identity from its host. URL parameters
// only select a simulated identity in the standalone visual preview.
const identity=computed(()=>props.embedded ? props.identity || '' : query.get('identity') || 'f_magic_girl');
const careerProfile=computed(()=>CAREER_PROFILES.find(profile=>profile.archetypeId===identity.value));
const careerId=computed(()=>careerProfile.value?.id ?? 'shizuya');
const activeTree=ref<'general'|'career'>(query.get('tree')==='career'&&careerProfile.value?'career':'general');
const careerStates=ref(Object.fromEntries(CAREER_PROFILES.map(profile=>{
  let saved:any=null;
  try{const value=readStorage(profile.storageKey);if(value)saved=JSON.parse(value);}
  catch(error){console.warn('[星盘] 无法解析职业分配',profile.id,error);}
  if(profile.pending)saved={version:1,bonusPoints:saved?.bonusPoints ?? 4,unlocked:[]};
  return [profile.id,normalizeCareerState(saved,state.value.level)];
})));
const careerState=computed({get:()=>careerStates.value[careerId.value],set:value=>{careerStates.value[careerId.value]=value;}});
const careerBoard=ref<InstanceType<typeof PersonalCareerTree>|null>(null);
const allocationMinimumLevel=computed(()=>Math.max(minimumLevelForState(state.value),careerProfile.value ? minimumCareerLevel(careerState.value) : 1));
const selectedId = ref('gold-of');
const selectedNode = computed(() => NODE_MAP[selectedId.value]);
const activeBranch = ref<string | null>(null);
const detailCollapsed = ref(true);
const remaining = computed(() => activeTree.value==='career'?careerRemaining(careerState.value,state.value.level):remainingPoints(state.value));
const spent = computed(() => activeTree.value==='career'?careerSpent(careerState.value):spentPoints(state.value));
const summary = computed(() => activeTree.value==='career'?summarizeCareer(careerState.value):summarizeState(state.value));
const majorUsed = computed(() => majorStarCount(state.value));
const majorLimit = computed(() => majorStarLimit(state.value.level));
const currentRank = computed(() => activeTree.value==='career'?playerRank(state.value.level):effectiveRank(state.value));
const board = ref<InstanceType<typeof StarBoard> | null>(null);
const generalView = ref<StarView | null>(null);
const settingsOpen = ref(false);
const bonusOpen = ref(false);
const bonusTrigger = ref<HTMLButtonElement | null>(null);
const glow = ref('standard');
const glowOptions = [{ id: 'quiet', label: '静夜' }, { id: 'standard', label: '星辉' }, { id: 'bright', label: '璀璨' }];
const flashId = ref<string | null>(null);
const toastMessage = ref('');
const dialog = ref<HTMLDialogElement | null>(null);
const overlay = ref<'reset' | null>(null);
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let flashTimer: ReturnType<typeof setTimeout> | undefined;
let returnFocus: HTMLElement | null = null;
watch(state, value => writeStorage(STORAGE_KEY, JSON.stringify(value)), { deep: true });
watch(careerStates,value=>{for(const profile of CAREER_PROFILES)writeStorage(profile.storageKey,JSON.stringify(value[profile.id]));},{deep:true});
function switchTree(tree:'general'|'career'){
  if (tree==='career' && board.value) generalView.value=board.value.captureView();
  activeTree.value=tree;settingsOpen.value=false;bonusOpen.value=false;detailCollapsed.value=true;
}
function toast(message: string) { toastMessage.value = message; clearTimeout(toastTimer); toastTimer = setTimeout(() => toastMessage.value = '', 2300); }
function selectNode(id: string) {
 if (id === 'origin') { detailCollapsed.value=true;return; }
 selectedId.value=id;detailCollapsed.value=false;
 if(pelagic)void nextTick(()=>board.value?.revealNode(id));
}
function focusNode(id: string) { selectNode(id); nextTick(() => board.value?.focusNode(id)); }
function setBranch(id:string|null){
 detailCollapsed.value=true;bonusOpen.value=false;activeBranch.value=id;
 void nextTick(()=>board.value?.frameBranch(id));
}
function learnSelected() {
  const next = unlockNode(state.value, selectedId.value); if (!next) return;
  state.value = next; flashId.value = selectedId.value;
  clearTimeout(flashTimer); flashTimer = setTimeout(() => flashId.value = null, 1100);
  toast(`「${selectedNode.value.name}」已点亮`);
}
function refundSelected() {
  const next = refundNode(state.value, selectedId.value); if (!next) return;
  const points = selectedNode.value.cost; state.value = next;
  toast(`已撤回「${selectedNode.value.name}」，返还 ${points} 点`);
}
function addPoints() {
  if(activeTree.value==='career')careerState.value=addCareerPoints(careerState.value);
  else state.value = addPreviewPoints(state.value,12);
  settingsOpen.value = false; toast(`已补充 12 ${activeTree.value==='career'?'职业点':'天赋点'}`);
}
function changeRank(rank:string) {
  const next=setPreviewRank(state.value,rank);
  if(next) state.value=next;
}
function changeLevel(level:number) {
  const next=level>=allocationMinimumLevel.value?setPreviewLevel(state.value,level):null;
  if(!next){toast(`当前点亮进度至少需要 Lv.${allocationMinimumLevel.value}，可先撤回节点再降低等级`);return;}
  if(next.level===state.value.level)return;
  state.value=next;const rank=currentRank.value;toast(`Lv.${next.level} · ${rank==='无段位'?rank:`${rank}阶`}${activeTree.value==='general'?` · ${majorStarLimit(next.level)} 个大星名额`:''}`);
}
function learnCareer(id:string){const next=unlockCareerNode(careerState.value,id,state.value.level);if(!next)return;careerState.value=next;flashId.value=id;clearTimeout(flashTimer);flashTimer=setTimeout(()=>flashId.value=null,850);toast(`「${CAREER_NODE_MAP[id].name}」已点亮`);}
function refundCareer(id:string){const next=refundCareerNode(careerState.value,id);if(!next)return;careerState.value=next;toast(`已撤回「${CAREER_NODE_MAP[id].name}」`);}
function openBonus() { settingsOpen.value = false; detailCollapsed.value = true; careerBoard.value?.dismissDetails(); bonusOpen.value = true; }
function toggleBonus() { if (bonusOpen.value) bonusOpen.value = false; else openBonus(); }
function closeBonus() { bonusOpen.value = false; nextTick(() => bonusTrigger.value?.focus({ preventScroll:true })); }
async function openOverlay(type: 'reset') {
  returnFocus = (appRoot.value?.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement;
  settingsOpen.value = false; bonusOpen.value = false; overlay.value = type;
  await nextTick(); dialog.value?.showModal();
}
function closeOverlay() { dialog.value?.close(); overlay.value = null; nextTick(() => returnFocus?.isConnected && returnFocus.focus({ preventScroll: true })); }
function onDialogClick(event: MouseEvent) {
  if (event.target !== dialog.value) return;
  const bounds = dialog.value.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeOverlay();
}
function resetTree() { if(activeTree.value==='career')careerState.value={...careerState.value,unlocked:[]};else state.value = { ...state.value, unlocked: ['origin'] }; closeOverlay(); toast('节点已撤回，点数已返还'); }
function closeSettings(event: MouseEvent) { const target=event.target as HTMLElement; if (!target.closest('.preview-settings, .settings-trigger, .progression-trigger')) settingsOpen.value = false; if (!target.closest('.bonus-overview-dock')) bonusOpen.value = false; }
function keydown(event: KeyboardEvent) {
 if(event.key!=='Escape'||overlay.value)return;
 if(settingsOpen.value)settingsOpen.value=false;
 else if(bonusOpen.value)closeBonus();
 else if(pelagic&&!detailCollapsed.value)detailCollapsed.value=true;
 else if(pelagic&&activeBranch.value&&activeTree.value==='general')setBranch(null);
 else if(!careerBoard.value?.dismissDetails())return;
 event.preventDefault();
}
let ownerDoc: Document;
onMounted(() => { ownerDoc = appRoot.value?.ownerDocument ?? document; ownerDoc.addEventListener('keydown', keydown); });
onBeforeUnmount(() => { clearTimeout(toastTimer); clearTimeout(flashTimer); ownerDoc.removeEventListener('keydown', keydown); });
</script>
