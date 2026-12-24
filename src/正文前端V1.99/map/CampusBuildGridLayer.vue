<template>
  <svg
    ref="surface"
    class="fmap-build-grid"
    viewBox="0 0 1672 941"
    role="img"
    aria-label="校园建造占格地图"
    @pointermove="trackPointer"
    @pointerleave="leave"
  >
    <defs>
      <clipPath :id="uid + '-land'"><path v-for="(d, i) in landOutlines" :key="i" :d="d" /></clipPath>
      <pattern :id="uid + '-slope'" width="9" height="9" patternUnits="userSpaceOnUse">
        <path d="m-2 2 4-4m-3 12 11-11m-3 12 4-4" stroke="#accbd7" opacity=".56" stroke-width=".85" />
      </pattern>
      <pattern :id="uid + '-plan'" width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 5h10m-5-5v10" fill="none" stroke="#94e7ff" opacity=".6" stroke-width=".9" />
      </pattern>
    </defs>
    <g :clip-path="`url(#${uid}-land)`" pointer-events="none">
      <g
        v-for="paint in gridPaint"
        :key="paint.kind"
        :class="['build-cells', 'build-' + paint.kind, { 'is-quiet': paint.kind === 'buildable' && !highlight }]"
      >
        <path :d="paint.fill" class="build-cell-fill" />
        <path v-if="paint.kind === 'blocked'" :d="paint.fill" :fill="`url(#${uid}-slope)`" />
        <path :d="paint.lines" class="build-cell-lines" fill="none" vector-effect="non-scaling-stroke" />
      </g>
      <path :d="buildingOutlines" fill="none" stroke="#ffcf91" stroke-width="1.3" vector-effect="non-scaling-stroke" />
      <g v-for="plan in planGraphics" :key="plan.id">
        <path :d="plan.path" fill="#1689bc" fill-opacity=".62" stroke="#acf0ff" stroke-width="2" />
        <path :d="plan.path" :fill="`url(#${uid}-plan)`" />
        <text :x="plan.x" :y="plan.y" class="build-plan-id">#{{ plan.id }}</text>
      </g>
      <g v-if="lockedPaint">
        <path :d="lockedPaint.fill" fill="#ffc069" fill-opacity=".28" />
        <path
          :d="lockedPaint.outline"
          fill="none"
          stroke="#fff0b8"
          stroke-width="2.2"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <g v-if="hoverPaint">
        <path :d="hoverPaint.fill" fill="#ffcd8a" fill-opacity=".25" />
        <path
          :d="hoverPaint.outline"
          fill="none"
          stroke="#fff5c7"
          stroke-width="1.8"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <path
        v-if="hit && hit.onLand && !activeTool"
        :d="tilePath(hit.col, hit.row)"
        fill="#eefeff"
        fill-opacity=".28"
        stroke="white"
        stroke-width="1.7"
        vector-effect="non-scaling-stroke"
      />
    </g>
    <g v-if="labels" class="build-labels" pointer-events="none" aria-hidden="true">
      <g v-for="b in labelsOnMap" v-once :key="b.id">
        <path v-if="b.leader" :d="b.leader" stroke="#ffe2ae" fill="none" />
        <g :transform="b.transform">
          <path :d="b.plate" fill="#102839" fill-opacity=".94" stroke="#b99b74" stroke-width=".7" />
          <path :d="b.accent" stroke="#ffb477" stroke-width="1.6" />
          <text y="4" text-anchor="middle">{{ b.text }}</text>
        </g>
      </g>
    </g>
    <g v-if="stamp" pointer-events="none" stroke-linejoin="round">
      <path
        :d="stamp.free"
        fill="#39ff91"
        fill-opacity=".53"
        stroke="#bdffd9"
        stroke-width="1.25"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="stamp.busy"
        fill="#fc394e"
        fill-opacity=".66"
        stroke="#ffd2bd"
        stroke-width="1.25"
        vector-effect="non-scaling-stroke"
      />
      <path :d="stamp.crosses" fill="none" stroke="#ffe1cf" stroke-width="1.2" vector-effect="non-scaling-stroke" />
      <path
        :d="stamp.outline"
        fill="none"
        :stroke="stamp.ok ? '#c7ffe3' : '#ff938c'"
        stroke-width="2.2"
        vector-effect="non-scaling-stroke"
      />
    </g>
  </svg>
  <Teleport v-if="viewport" :to="viewport">
    <CampusRelief
      v-if="relief"
      :phase="phase"
      :reduce="reduce"
      :plans="plans"
      :sites="sites"
      :labels="showReliefLabels"
      :mark="selection"
      @hover="pointOnModel"
      @tap="tapModel"
      @fallback="usePlan(true)"
    />
    <div class="campus-projection" role="group" aria-label="地图视角" @pointerdown.stop @click.stop>
      <button type="button" :aria-pressed="relief" title="立体沙盘" @click="useModel">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m2 7 10-5 10 5v10l-10 5-10-5Zm0 0 10 5 10-5M12 12v10" /></svg
        >立体
      </button>
      <button type="button" :aria-pressed="!relief" title="平面图" @click="usePlan()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3Zm7-3v15m6-12v15" /></svg
        >平面
      </button>
    </div>
  </Teleport>
  <Teleport v-if="hudHost" :to="hudHost">
    <CampusBuildHud
      :tools="toolNames"
      :active-tool="activeTool"
      :labels="relief ? showReliefLabels : labels"
      :highlight="highlight"
      :planned="planGraphics.length"
      :occupied="occupiedCount"
      :locked="lockedDetail"
      :can-remove="locked?.kind === 'planned'"
      :detail="feedback || detail"
      :tone="feedback ? 'free' : tone"
      :announcement="announcement"
      @tool="selectTool"
      @layer="toggleLayer"
      @remove="removeLocked"
      @clear="clearPlans"
    />
  </Teleport>
</template>

<script lang="ts">
import {
  buildings,
  buildingOutlines,
  buildingPaths,
  cellAt,
  checkPlacement,
  createCampusPlan,
  gridPaint,
  gridToPixel,
  landOutlines,
  onCampusLand,
  pixelToGrid,
  tilePath,
  vacantPlots,
  type CampusPlan,
} from './campus-build-grid';
import buildStyles from './campus-build-grid.css?raw';

const buildSheets = new WeakMap<Document, CSSStyleSheet>();
const specs = [
  [0, 0],
  [2, 2],
  [3, 3],
  [4, 3],
  [5, 4],
] as const;
const toolNames = Object.freeze(['检视占格', ...specs.slice(1).map(([w, h]) => `${w}×${h}`)]);
const labelsOnMap = Object.freeze(
  buildings.map(b => {
    const [x, y] = b.caption;
    const [ax, ay] = b.anchor;
    const text = `${b.label} ${b.cols}×${b.rows}`;
    const w = Math.ceil(Array.from(text).reduce((sum, s) => sum + (s.charCodeAt(0) > 255 ? 12 : 7), 10) / 2);
    return {
      id: b.id,
      text,
      transform: `translate(${x} ${y})`,
      plate: `M${-w} -5l4 -4H${w}V5l-4 4H${-w}Z`,
      accent: `M${3 - w} -8h14`,
      leader: ax === x && ay === y ? '' : `M${ax} ${ay}L${x} ${y}`,
    };
  }),
);
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, triggerRef, useId, watch } from 'vue';
import CampusBuildHud from './CampusBuildHud.vue';
import CampusRelief from './diorama/CampusRelief.vue';
import type { CellPoint } from './diorama/scene';
import type { CampusSchedulePeriod } from './campus-character-schedule';
import type { useMapCamera } from './use-map-camera';

const props = defineProps<{
  hudHost: HTMLElement | null;
  viewport: HTMLElement | null;
  phase: CampusSchedulePeriod;
  reduce: boolean;
  session?: CampusPlan;
  camera: ReturnType<typeof useMapCamera>;
}>();
const emit = defineEmits<{ session: [value: CampusPlan] }>();
const model = shallowRef(props.session ?? createCampusPlan());
if (!props.session) emit('session', model.value);
const uid = 'build-grid-' + useId();
const surface = shallowRef<SVGSVGElement | null>(null);
let shadow: ShadowRoot;
let sheet: CSSStyleSheet;
onMounted(() => {
  shadow = surface.value!.getRootNode() as ShadowRoot;
  const doc = shadow.ownerDocument;
  const cached = buildSheets.get(doc);
  if (cached) sheet = cached;
  else {
    sheet = new (doc.defaultView! as Window & typeof globalThis).CSSStyleSheet();
    sheet.replaceSync(buildStyles);
    buildSheets.set(doc, sheet);
  }
  shadow.adoptedStyleSheets = [...shadow.adoptedStyleSheets, sheet];
});
onBeforeUnmount(() => {
  shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(s => s !== sheet);
});
const activeTool = ref(0);
const relief = ref(true);
const showReliefLabels = ref(true);
const feedback = ref('');
const compactOverview = computed(() => props.camera.baseSize.value.width < 760);
const labels = ref(!compactOverview.value);
const highlight = ref(true);
const announcement = ref('');
const hit = shallowRef<{ col: number; row: number; onLand: boolean } | null>(null);
type Occupant = Extract<ReturnType<typeof cellAt>, { kind: 'building' | 'planned' }>;
const locked = shallowRef<Occupant | null>(null);
const selection = computed(() => ({
  hit: hit.value,
  locked: locked.value?.kind === 'planned' ? 'plan-' + locked.value.plan.id : (locked.value?.building.id ?? ''),
  tool: specs[activeTool.value],
  highlight: highlight.value,
  permitted: !!stamp.value?.ok,
}));
const plans = computed(() => Array.from(model.value.items.values()));
const sites = computed(() => {
  const [w, h] = specs[activeTool.value];
  return w ? vacantPlots(w, h, model.value.reservations) : [];
});
let pointer: { x: number; y: number } | null = null;

function pointOnModel(point: CellPoint | null) {
  const prior = hit.value;
  if (point?.col === prior?.col && point?.row === prior?.row && point?.onLand === prior?.onLand) return;
  feedback.value = '';
  hit.value = point;
}
function useModel() {
  leave();
  relief.value = true;
}
function usePlan(fallback = false) {
  leave();
  relief.value = false;
  if (fallback) feedback.value = '立体视图暂不可用，已切换到平面图';
}
function tapModel(point: CellPoint | null) {
  pointOnModel(point);
  if (!point) {
    locked.value = null;
    return;
  }
  actOnCell();
}

function locate() {
  if (!pointer || !surface.value) return;
  const ctm = surface.value.getScreenCTM();
  if (!ctm) return;
  const p = new DOMPoint(pointer.x, pointer.y).matrixTransform(ctm.inverse());
  if (p.x < 0 || p.y < 0 || p.x >= 1672 || p.y >= 941) {
    leave();
    return;
  }
  const pos = pixelToGrid(p.x, p.y);
  const col = Math.floor(pos.col),
    row = Math.floor(pos.row);
  const onLand = onCampusLand(p.x, p.y);
  pointOnModel({ col, row, onLand });
}
function trackPointer(event: PointerEvent) {
  if (event.buttons) {
    leave();
    return;
  }
  pointer = { x: event.clientX, y: event.clientY };
  locate();
}
function leave() {
  pointer = null;
  hit.value = null;
  feedback.value = '';
}
watch(props.camera.boardMetrics, locate, { flush: 'post' });

const here = computed(() => {
  if (!hit.value) return null;
  return hit.value.onLand
    ? cellAt(hit.value.col, hit.value.row, model.value.reservations)
    : ({ kind: 'outside', reason: '岛外海域' } as const);
});
const occupiedCount = computed(() => model.value.reservations.size);
const planGraphics = computed(() =>
  Array.from(model.value.items.values(), p => ({
    id: p.id,
    path: tilePath(p.col, p.row, p.cols, p.rows),
    ...gridToPixel(p.col + p.cols / 2, p.row + p.rows / 2),
  })),
);
const stamp = computed(() => {
  if (!activeTool.value || !hit.value) return null;
  const [w, h] = specs[activeTool.value];
  const { col, row } = hit.value;
  const result = checkPlacement(col, row, w, h, model.value.reservations);
  let free = '',
    busy = '',
    crosses = '';
  const reasons = new Map<string, number>();
  for (const t of result.tiles) {
    const path = tilePath(t.col, t.row);
    if (t.cell.kind === 'buildable') {
      free += path;
      continue;
    }
    busy += path;
    const p = gridToPixel(t.col + 0.5, t.row + 0.5);
    crosses += `M${p.x - 3},${p.y - 3}l6,6m-6,0l6,-6`;
    const reason = t.cell.kind === 'building' ? `与「${t.cell.reason}」重叠` : t.cell.reason;
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  return {
    free,
    busy,
    crosses,
    ok: result.ok,
    outline: tilePath(col, row, w, h),
    message: result.ok
      ? `可建造 ${w}×${h}（${w * h} 格）`
      : '格子冲突 · ' + Array.from(reasons, ([reason, n]) => `${reason} ${n} 格`).join('、'),
  };
});
function footprint(cell: Occupant) {
  if (cell.kind === 'planned') {
    const p = cell.plan;
    const path = tilePath(p.col, p.row, p.cols, p.rows);
    return { fill: path, outline: path };
  }
  return buildingPaths.get(cell.building.id)!;
}
const lockedPaint = computed(() => locked.value && footprint(locked.value));
const hoverPaint = computed(() => {
  const h = here.value;
  return !activeTool.value && (h?.kind === 'building' || h?.kind === 'planned') && h.reason !== locked.value?.reason
    ? footprint(h)
    : null;
});
function summary(cell: Occupant) {
  const b = cell.kind === 'building' ? cell.building : cell.plan;
  const count = cell.kind === 'building' ? cell.building.cellCount : b.cols * b.rows;
  return `${b.name} · 占 ${b.cols}×${b.rows}（共 ${count} 格）`;
}
const lockedDetail = computed(() => (locked.value ? '已锁定 · ' + summary(locked.value) : ''));
const tone = computed(() => (stamp.value ? (stamp.value.ok ? 'free' : 'conflict') : (here.value?.kind ?? '')));
const detail = computed(() => {
  const h = here.value,
    p = hit.value;
  if (!h || !p) {
    if (relief.value)
      return activeTool.value
        ? '点空地放置，拖动平移 · 规划仅在本次地图中保留'
        : compactOverview.value
          ? '拖动旋转，双指缩放，点建筑可锁定'
          : '拖动旋转 · 滚轮缩放 · 点选建筑后可聚焦';
    if (compactOverview.value)
      return activeTool.value ? '轻点地图放置，点「检视」收起印模' : '轻点格子检视地基，双指缩放地图';
    return activeTool.value ? '轻点地图放置印模 · 右键或 Esc 返回检视' : '移到格子上检视，轻点建筑可锁定地基';
  }
  const description =
    stamp.value?.message ??
    (h.kind === 'building' || h.kind === 'planned'
      ? summary(h)
      : h.kind === 'blocked'
        ? '地形禁建 · ' + h.reason
        : h.reason);
  return `(${p.col}, ${p.row})  ${description}`;
});
function selectTool(index: number) {
  leave();
  activeTool.value = index;
  locked.value = null;
  announcement.value = toolNames[index];
}
function toggleLayer(layer: 'labels' | 'highlight') {
  if (layer === 'labels' && relief.value) showReliefLabels.value = !showReliefLabels.value;
  else if (layer === 'labels') labels.value = !labels.value;
  else highlight.value = !highlight.value;
}
function tap(event: PointerEvent) {
  if (relief.value) return;
  pointer = { x: event.clientX, y: event.clientY };
  locate();
  actOnCell();
}
function actOnCell() {
  feedback.value = '';
  if (!hit.value) return;
  if (!activeTool.value) {
    const h = here.value;
    locked.value = h?.kind === 'building' || h?.kind === 'planned' ? h : null;
    announcement.value = lockedDetail.value || detail.value;
    return;
  }
  const [w, h] = specs[activeTool.value];
  const plan = model.value.place(hit.value.col, hit.value.row, w, h);
  if (plan) {
    triggerRef(model);
    feedback.value = `已放置${plan.name} · ${w}×${h}`;
    hit.value = null;
  }
  announcement.value = plan ? `已放置${plan.name}，${w}×${h}` : detail.value;
}
function removeLocked() {
  if (locked.value?.kind !== 'planned') return;
  model.value.remove(locked.value.plan.id);
  announcement.value = '已移除' + locked.value.reason;
  feedback.value = announcement.value;
  locked.value = null;
  triggerRef(model);
}
function clearPlans() {
  model.value.clear();
  if (locked.value?.kind === 'planned') locked.value = null;
  triggerRef(model);
  announcement.value = '已清空规划';
  feedback.value = announcement.value;
}
function inspect() {
  if (!activeTool.value && !locked.value) return false;
  selectTool(0);
  return true;
}
defineExpose({ tap, inspect, leave });
</script>
