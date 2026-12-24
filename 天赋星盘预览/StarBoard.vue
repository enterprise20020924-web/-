<template>
  <section class="star-field reference-field" :class="{ 'is-dragging': dragging, 'is-moving': moving, 'is-interacting': interacting }" :data-track="activeBranch">
    <div
ref="viewport" class="star-viewport" tabindex="0" aria-label="天赋星盘，可拖动、滚轮或双指缩放，方向键平移，Home 恢复全览"
      @pointerdown="onPointerDown" @pointermove="onPointerMove" @wheel="onWheel" @keydown="handleKey" @click="selectFromViewport">
      <CosmosBackdrop :paused="interacting" />
      <div ref="worldLayer" class="star-world">
        <svg class="star-network" viewBox="0 0 1400 920" width="1400" height="920" aria-hidden="true">
          <defs v-once>
            <radialGradient id="badge-disc" cx=".38" cy=".3"><stop stop-color="#438cc8"/><stop offset=".7" stop-color="#164a8c"/><stop offset="1" stop-color="#092453"/></radialGradient>
            <radialGradient v-for="gradient in majorGradients" :id="gradient.id" :key="gradient.id">
              <stop v-for="(color, i) in gradient.colors" :key="i" :offset="gradient.offsets[i]" :stop-color="color"/>
            </radialGradient>
            <template v-for="branch in BRANCHES" :key="branch.id">
              <radialGradient :id="'enamel-' + branch.id" cx=".34" cy=".28">
                <stop :stop-color="branch.color" stop-opacity=".34"/><stop offset="1" stop-color="#08152b" stop-opacity=".08"/>
              </radialGradient>
              <radialGradient :id="'aura-' + branch.id">
                <stop offset=".45" :stop-color="branch.highlight" stop-opacity=".8"/>
                <stop offset=".74" :stop-color="branch.color" stop-opacity=".5"/><stop offset="1" :stop-color="branch.color" stop-opacity="0"/>
              </radialGradient>
            </template>
            <StarIcon v-for="icon in nodeIcons" :id="'badge-glyph-' + icon" :key="icon" :name="icon"/>
          </defs>
          <TideCompass v-if="pelagic" v-once />
          <AstrolabeOrbits v-else v-memo="[]" />
          <g class="reference-edges">
            <g v-for="edge in edgeRenderList" :key="edge.id" class="reference-edge" :class="edge.classes" :data-edge="edge.id" :data-branch="edge.branch">
              <path v-if="edge.learned" class="track-bloom" :d="EDGE_PATHS[edge.id]"/>
              <path class="track-blue" :d="EDGE_PATHS[edge.id]"/>
              <path class="track-white" :d="EDGE_PATHS[edge.id]"/>
              <template v-if="edge.learned">
                <path class="allocated-halo" :d="EDGE_PATHS[edge.id]"/>
                <path class="allocated-line" :d="EDGE_PATHS[edge.id]"/>
                <path class="allocated-current" :d="EDGE_PATHS[edge.id]"/>
              </template>
              <path v-for="corner in EDGE_CORNER_PATHS[edge.id]" :key="corner" class="corner-star" :d="corner" stroke-width=".7"/>
            </g>
          </g>
          <g class="reference-nodes-art">
            <ReferenceNodeArt
v-for="node in interactiveNodes" :key="node.id" :node="node" :status="nodeStatusMap[node.id].status"
              :hovered="hoveredId === node.id" :flash="flashId === node.id"/>
          </g>
        </svg>
        <div class="reference-node kind-origin" style="left:700px;top:460px;width:156px;height:156px" aria-hidden="true"><CoreEmblem/></div>
        <div v-if="pelagic&&flashId&&NODE_MAP[flashId]" :key="flashId" class="tide-blossom" :style="NODE_FIXED_STYLES[flashId]" aria-hidden="true">
          <svg viewBox="-164 -164 328 328" fill="none">
            <circle r="120" stroke="#93fdff" stroke-dasharray="4 5"/>
            <circle r="105" stroke="#ffefa8" stroke-width="2"/>
            <g v-for="i in 12" :key="i" :transform="'rotate('+i*30+')'">
              <path d="M0-56 2-112 0-148-2-112Z" fill="#b6f9ff"/>
              <path d="M32-80 35-71 43-69 35-67 32-58 29-67 21-69 29-71Z" fill="#fff0ac"/>
            </g>
          </svg>
        </div>
        <button
v-for="node in interactiveNodes" :key="node.id" type="button" class="reference-node" :data-branch="node.branch"
          :class="['kind-' + node.kind, 'state-' + nodeStatusMap[node.id].status, { 'is-selected': selectedId === node.id, 'just-unlocked': flashId === node.id }]"
          :style="NODE_FIXED_STYLES[node.id]" :aria-label="nodeStatusMap[node.id].aria" :aria-pressed="selectedId === node.id"
          @click="select(node, $event)" @pointerenter="hoveredId = node.id" @pointerleave="hoveredId = null" @focus="ensureVisible(node)">
          <span class="reference-state-ring"></span><span class="reference-selection"></span><span v-if="flashId === node.id" class="reference-ripple"></span>
        </button>
      </div>
      <span v-if="hoveredNode && !interacting" class="reference-tooltip" :style="tooltipStyle(hoveredNode)">
        {{ hoveredNode.name }}<small>{{ nodeStatusMap[hoveredNode.id].label }}<template v-if="hoveredNode.cost"> · {{ hoveredNode.cost }} 点</template></small>
        <small v-if="hoveredNode.requiredRank" class="tooltip-rank">{{ hoveredNode.requiredRank }} 阶解锁</small>
      </span>
    </div>
    <div class="map-controls">
      <button aria-label="缩小星盘" @click="zoom(1 / 1.2, undefined, true)"><StarIcon name="minus"/></button>
      <span><span ref="zoomLabel"></span><small>%</small></span>
      <button aria-label="放大星盘" @click="zoom(1.2, undefined, true)"><StarIcon name="plus"/></button>
      <button class="fit-control" aria-label="恢复星盘全览" @click="overview"><StarIcon name="fit"/></button>
    </div>
  </section>
</template>
<script lang="ts">
import { BRANCHES, NODES, NODE_MAP, EDGES, KIND_NAMES } from './reference-data.mjs';

const interactiveNodes = NODES.filter(node => node.kind !== 'origin');
const nodeIcons = [...new Set(interactiveNodes.map(node => node.icon))];
const NODE_FIXED_STYLES = Object.fromEntries(interactiveNodes.map(node => [
  node.id, { left: `${node.x}px`, top: `${node.y}px`, width: '72px', height: '72px' },
]));
const EDGE_PATHS: Record<string, string> = {};
const EDGE_CORNER_PATHS: Record<string, string[]> = {};
for (const edge of EDGES) {
  const a = NODE_MAP[edge.from], b = NODE_MAP[edge.to];
  EDGE_PATHS[edge.id] = `M${a.x} ${a.y}` + edge.bends.map(([x, y]) => `L${x} ${y}`).join('') + `L${b.x} ${b.y}`;
  EDGE_CORNER_PATHS[edge.id] = edge.bends.map(([x, y]) => `M${x} ${y - 4}l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2Z`);
}
const goldOffsets = [0, .45, .8, 1], offsets = [0, .5, 1];
const majorGradients = [
  { id: 'gold-star', offsets: goldOffsets, colors: ['#fffdea', '#ffffa8', '#dfdb3c', '#fff5ad'] },
  { id: 'gold-star-locked', offsets: goldOffsets, colors: ['#3d3d3b', '#3c3c33', '#343322', '#3b3a33'] },
  { id: 'gold-star-available', offsets: goldOffsets, colors: ['#6b6a66', '#6a6a56', '#5b5a35', '#696656'] },
  { id: 'cyan-star', offsets, colors: ['#eefeff', '#7ee9ff', '#37c2ff'] },
  { id: 'cyan-star-locked', offsets, colors: ['#3b3d3d', '#2a3537', '#1c2b32'] },
  { id: 'cyan-star-available', offsets, colors: ['#666a6a', '#455e63', '#2d4d5b'] },
  { id: 'red-star', offsets, colors: ['#fff4bd', '#f3ac89', '#ad4d4e'] },
  { id: 'red-star-locked', offsets, colors: ['#3c3a34', '#332b27', '#201515'] },
  { id: 'red-star-available', offsets, colors: ['#696659', '#5b4b43', '#3a2424'] },
];
const statusNames: Record<string, string> = { learned: '已点亮', available: '可点亮', locked: '未解锁', unaffordable: '点数不足', 'rank-locked': '等阶不足' };
</script>
<script setup lang="ts">
import { computed, inject, ref } from 'vue';
import StarIcon from './StarIcon.vue';
import TideCompass from './TideCompass.vue';
import CosmosBackdrop from './CosmosBackdrop.vue';
import AstrolabeOrbits from './AstrolabeOrbits.vue';
import CoreEmblem from './CoreEmblem.vue';
import ReferenceNodeArt from './ReferenceNodeArt.vue';
import { getNodeStatus, routeTo, nextMajorUnlockLevel } from './talent-model.mjs';
import { useStarCamera, type StarView } from './use-star-camera';

const props = defineProps<{ state: any; selectedId: string; activeBranch: string | null; flashId: string | null; initialView?: StarView | null }>();
const emit = defineEmits<{ select: [id: string];overview:[] }>();
const pelagic=inject('amami-pelagic',false);
const viewport = ref<HTMLElement | null>(null), worldLayer = ref<HTMLElement | null>(null), zoomLabel = ref<HTMLElement | null>(null);
const hoveredId = ref<string | null>(null);
const hoveredNode = computed(() => hoveredId.value ? NODE_MAP[hoveredId.value] : null);
const { dragging, moving, interacting, fit, center, focusBranch, zoom, captureView, refreshViewport, getCameraSnapshot, screenToWorld, worldToScreen,
  onPointerDown, onPointerMove, onWheel, onKeydown, canClick } = useStarCamera(viewport, worldLayer, zoomLabel, props.initialView,pelagic);

const unlockedSet = computed(() => new Set(props.state.unlocked));
const selectedRouteSet = computed(() => new Set(routeTo(props.selectedId, props.state)));
const edgeRenderList = computed(() => EDGES.map(edge => {
  const from = unlockedSet.value.has(edge.from), to = unlockedSet.value.has(edge.to);
  const learned = from && to;
  return { id: edge.id, branch: edge.branch, learned, classes: {
    learned, frontier: from !== to, 'is-bridge': edge.bridge,
    route: selectedRouteSet.value.has(edge.from) && selectedRouteSet.value.has(edge.to),
    'just-lit': props.flashId === edge.from || props.flashId === edge.to,
  } };
}));
const nodeStatusMap = computed(() => Object.fromEntries(interactiveNodes.map(node => {
  const status = getNodeStatus(node, props.state);
  const label = status === 'level-locked' ? `需 Lv.${nextMajorUnlockLevel(props.state)} 开放名额` : statusNames[status];
  const aria = `${node.name}，${KIND_NAMES[node.kind]}，${label}` + (node.requiredRank ? `，${node.requiredRank} 阶解锁` : '');
  return [node.id, { status, label, aria }];
})));
function nearestNode(event: MouseEvent, radius = Infinity) {
  const { x, y } = screenToWorld(event.clientX, event.clientY);
  let nearest = null, best = radius * radius;
  for (const node of interactiveNodes) {
    const distance = (node.x - x) ** 2 + (node.y - y) ** 2;
    if (distance <= best) { nearest = node; best = distance; }
  }
  return nearest;
}
function select(node: any, event: MouseEvent) {
  if (canClick()) emit('select', event.detail ? (nearestNode(event) ?? node).id : node.id);
}
function selectFromViewport(event: MouseEvent) {
  if (!canClick() || (event.target as Element).closest('button')) return;
  const node = nearestNode(event, Math.max(38, 28 / getCameraSnapshot().scale));
  if (node) emit('select', node.id);
}
function tooltipStyle(node: any) {
  const point = worldToScreen(node.x, node.y), rect = viewport.value!.getBoundingClientRect();
  if(pelagic){
    const offset=34*getCameraSnapshot().scale+9;
    const y=point.y-rect.top;
    return { left:Math.max(63,Math.min(rect.width-63,point.x-rect.left))+'px',top:(y>offset+82?y-offset:y+offset)+'px',transform:y>offset+82?'translate(-50%,-100%)':'translateX(-50%)' };
  }
  return { left: `${point.x - rect.left}px`, top: `${point.y - rect.top - 36 * getCameraSnapshot().scale - 8}px` };
}
function ensureVisible(node: any) {
  const cam = getCameraSnapshot();
  const x = cam.x + node.x * cam.scale, y = cam.y + node.y * cam.scale;
  if (x < 20 || x > cam.width - 20 || y < 20 || y > cam.height - 20) center(node.x, node.y);
}
function overview(){
  if(pelagic)emit('overview');
  else fit();
}
function handleKey(event:KeyboardEvent){
  if(pelagic && (event.key==='Home' || event.key==='0')){
    event.preventDefault();
    overview();
    return;
  }
  onKeydown(event);
}
function frameBranch(id:string|null){
  refreshViewport();
  if(id)focusBranch(id);
  else fit();
}
function revealNode(id:string){
 const host=viewport.value;
 if(!host||!NODE_MAP[id])return;
 refreshViewport();
 const node=NODE_MAP[id],cam=getCameraSnapshot();
 const x=cam.x+node.x*cam.scale,y=cam.y+node.y*cam.scale;
 const margin=Math.max(35,40*cam.scale);
 if(cam.scale>.61&&x>margin&&x<cam.width-margin&&y>margin&&y<cam.height-margin)return;
 center(node.x,node.y,Math.max(cam.scale,.77));
}
defineExpose({ fit,captureView,frameBranch,revealNode,focusNode: (id: string) => center(NODE_MAP[id].x, NODE_MAP[id].y, Math.max(getCameraSnapshot().scale, .8)) });
</script>
