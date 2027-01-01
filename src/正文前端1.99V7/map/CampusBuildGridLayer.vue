<template>
  <svg v-if="seaVisible" class="parcel-sea" viewBox="0 0 6400 4400" aria-hidden="true" overflow="visible">
    <defs>
      <linearGradient :id="uid + '-water'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-150" y2="4650">
        <stop v-for="(color, i) in seaColors[phase]" :key="i" :offset="i / 6" :stop-color="color" />
      </linearGradient>
      <radialGradient
        :id="uid + '-shoal'"
        gradientUnits="userSpaceOnUse"
        cx="3200"
        cy="2150"
        r="4300"
        gradientTransform="translate(0 860) scale(1 .6)"
      >
        <stop :stop-color="phase === 'home' ? '#0a81c1' : '#29bcd9'" offset=".51" stop-opacity=".19" />
        <stop :stop-color="phase === 'home' ? '#207fc0' : '#26d4dd'" offset=".73" stop-opacity=".16" />
        <stop stop-color="#041436" offset="1" stop-opacity=".43" />
      </radialGradient>
      <pattern :id="uid + '-ripples'" width="1240" height="800" patternUnits="userSpaceOnUse">
        <path
          v-for="(d, i) in ripples"
          :key="i"
          :d="d"
          fill="none"
          :stroke="i === 0 ? '#04234f' : '#9fedff'"
          :stroke-opacity="i === 2 ? 0.58 : 0.23"
          stroke-width="3.2"
          shape-rendering="crispEdges"
        />
      </pattern>
    </defs>
    <rect
      v-for="part in ['water', 'shoal', 'ripples']"
      :key="part"
      x="-10000"
      y="-11000"
      width="26400"
      height="26400"
      :fill="'url(#' + uid + '-' + part + ')'"
    />
  </svg>
  <svg
    ref="surface"
    class="fmap-build-grid"
    :viewBox="'0 0 ' + grounds.width + ' ' + grounds.height"
    role="img"
    aria-label="校园建造占格地图"
    @pointermove="trackPointer"
    @pointerleave="!handheld && !suggested && leave()"
  >
    <defs>
      <clipPath :id="uid + '-land'"><path v-for="(d, i) in landOutlines" :key="i" :d="d" /></clipPath>
    </defs>
    <g :clip-path="`url(#${uid}-land)`" pointer-events="none">
      <g v-if="highlight && !relief" :opacity="reviewing ? 0.21 : 1">
        <g v-for="area in lots" :key="area.color">
          <path :d="area.fill" :fill="area.color" :opacity="activeTool ? 0.51 : 0.25" />
          <path :d="area.lines" stroke="#fffbec" stroke-width=".74" fill="none" vector-effect="non-scaling-stroke" />
          <path :d="area.outline" stroke="#092949" stroke-width="2.45" fill="none" vector-effect="non-scaling-stroke" />
          <path
            :d="area.outline"
            :stroke="area.edge"
            stroke-width="1.14"
            fill="none"
            vector-effect="non-scaling-stroke"
          />
        </g>
      </g>
      <g
        v-for="plan in planGraphics"
        :key="plan.id"
        :transform="'translate(' + (plan.x + plan.width / 2) + ' ' + (plan.y + plan.height) + ')'"
      >
        <path d="M-20 -7H20L15 1H-15Z" fill="#073467" stroke="#72ffff" stroke-width="3" />
      </g>
      <path
        v-for="c in clearing"
        :key="c.key"
        :d="tilePath(c.col, c.row)"
        fill="#77fce1"
        fill-opacity=".23"
        stroke="#adfff6"
        stroke-dasharray="5 3"
        stroke-width="1.6"
        vector-effect="non-scaling-stroke"
      />
      <g v-if="lockedPaint">
        <path :d="lockedPaint.fill" fill="#ffc069" fill-opacity=".12" />
        <path
          :d="lockedPaint.outline"
          fill="none"
          stroke="#fff0b8"
          stroke-width="2.2"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <g v-if="hoverPaint">
        <path :d="hoverPaint.fill" fill="#ffcd8a" fill-opacity=".11" />
        <path
          :d="hoverPaint.outline"
          fill="none"
          stroke="#fff5c7"
          stroke-width="1.8"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <path
        v-if="hit && hit.onLand && !activeTool && !logging && !hit.treeId && !hoverPaint && !lockedPaint"
        :d="tilePath(hit.col, hit.row)"
        fill="#eefeff"
        fill-opacity=".28"
        stroke="white"
        stroke-width="1.7"
        vector-effect="non-scaling-stroke"
      />
    </g>
    <g
      v-if="labels && !activeTool && !logging && !districts"
      class="build-labels"
      pointer-events="none"
      aria-hidden="true"
    >
      <g v-for="b in labelsOnMap" :key="b.id">
        <g :transform="b.transform">
          <path
            :d="b.plate"
            :fill="b.selected ? '#ffe29c' : '#0b2042'"
            fill-opacity=".95"
            :stroke="handheld ? '#ffdc96' : '#99eaff'"
            stroke-width=".95"
          />
          <path d="M-4 10H4L0 14Z" :fill="handheld ? '#ffdc96' : '#99eaff'" />
          <text y="4" text-anchor="middle" :fill="b.selected ? '#0b2042' : '#fff'">{{ b.text }}</text>
        </g>
      </g>
    </g>
    <g v-if="stamp" pointer-events="none" stroke-linejoin="round">
      <path
        v-if="stamp.woods"
        :d="stamp.woods"
        fill="#ffad24"
        fill-opacity=".35"
        stroke="#fff6b2"
        stroke-width="1.2"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="stamp.free"
        fill="#34efc6"
        fill-opacity=".44"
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
      <image
        v-if="stamp.preview"
        class="parcel-preview"
        :href="stamp.preview.url"
        :x="stamp.preview.x"
        :y="stamp.preview.y"
        :width="stamp.preview.width"
        :height="stamp.preview.height"
        :opacity="stamp.toCut.length ? 0.22 : 0.86"
      />
      <path
        v-if="stamp.toCut.length"
        :d="stamp.outline"
        fill="none"
        stroke="#432342"
        stroke-width="4"
        vector-effect="non-scaling-stroke"
      />
      <path
        :d="stamp.outline"
        fill="none"
        :stroke="stamp.ok ? (stamp.toCut.length ? '#ffef8e' : '#bcfff3') : '#ff938c'"
        stroke-width="2.2"
        vector-effect="non-scaling-stroke"
      />
    </g>
    <g
      v-if="!relief && (marks.length || rootDots)"
      :transform="'scale(' + 1 / rasterScale + ')'"
      pointer-events="none"
      aria-hidden="true"
    >
      <path
        v-if="rootDots"
        :d="rootDots"
        fill="#9affeb"
        stroke="#033850"
        stroke-width="1.35"
        vector-effect="non-scaling-stroke"
      />
      <g v-for="m in marks" :key="m.id" :data-tree="m.id">
        <path
          :d="m.shape.fill"
          :fill="m.selected ? '#ff9919' : '#55ffff'"
          :opacity="m.selected ? 0.54 : 0.42"
          shape-rendering="crispEdges"
        />
        <path
          :d="m.shape.outline"
          fill="none"
          :stroke="m.selected ? '#fff487' : '#c7ffff'"
          stroke-linecap="square"
          stroke-width="1.15"
          vector-effect="non-scaling-stroke"
        />
      </g>
      <g v-for="m in marks" :key="'pin-' + m.id" :transform="m.point" stroke-linejoin="round">
        <circle v-if="!m.shape.fill" r="11.5" fill="none" stroke="#fff8c4" stroke-dasharray="4 2" stroke-width="1.5" />
        <path d="M0 -8 8 0 0 8 -8 0Z" :fill="m.selected ? '#ffe06b' : '#67fffd'" stroke="#092343" stroke-width="2" />
        <path v-if="m.selected" d="M-3 -3 3 3M3 -3 -3 3" fill="none" stroke="#712725" stroke-width="2" />
        <circle v-else r="2.3" fill="#08254f" />
      </g>
    </g>
  </svg>
  <Teleport v-if="viewport" :to="viewport">
    <CampusRelief
      v-if="relief && campusArt && model.forest"
      ref="modelView"
      :campus-art="campusArt"
      :initial-view="initialView"
      :phase="phase"
      :reduce="reduce"
      :plans="plans"
      :forest="model.forest"
      :suggested="suggested"
      :labels="labels && !logging"
      :mark="selection"
      @hover="!handheld && hoverModel($event)"
      @tap="tapModel"
      @fallback="usePlan(true)"
    />
    <div class="campus-projection" role="group" aria-label="地图视角" @pointerdown.stop @click.stop>
      <button type="button" :aria-pressed="!relief" title="像素校园地图" @click="usePlan()">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3Zm7-3v15m6-12v15" /></svg
        >地图
      </button>
      <button
        type="button"
        :aria-pressed="relief"
        :disabled="!campusArt || !model.forest"
        title="可旋转的立体沙盘"
        @click="useModel"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="m2 7 10-5 10 5v10l-10 5-10-5Zm0 0 10 5 10-5M12 12v10" /></svg
        >立体
      </button>
      <button class="shore-phase" type="button" :title="'切换光照，当前' + periodNames[phase]" @click="cycleLight">
        <svg class="fmap-icon" aria-hidden="true"><use :href="'#' + phaseIcons[phase]" /></svg>
        <span>{{ periodNames[phase] }}</span>
      </button>
    </div>
    <div
      v-if="!relief || (!activeTool && !selection.locked && !selected.length)"
      class="shore-tools forest-tools"
      :class="{ 'on-model': relief }"
      role="group"
      aria-label="林木管理"
      @pointerdown.stop
      @click.stop
    >
      <button v-if="model.last" type="button" :title="model.last.plan ? '撤销上次建造' : '撤销上次砍伐'" @click="undo">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M10 4 3 10l7 6v-4c5 0 8 1 11 7-1-8-4-11-11-11Z" /></svg
        ><span>撤销</span>
      </button>
      <button
        v-if="logging && !relief"
        type="button"
        :aria-pressed="roots"
        title="显示并点选树根"
        @click="
          roots = !roots;
          leave();
        "
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linejoin="round"
          stroke-width="1.7"
          aria-hidden="true"
        >
          <path d="M12 2 4 13h16L12 2Zm0 11v9m0-7-8 5m8-5 8 5" /></svg
        ><span>树根</span>
      </button>
      <button
        type="button"
        class="wood-key"
        :disabled="!model.forest"
        :aria-pressed="logging"
        :title="logging ? '退出伐木' : '点选树木砍伐'"
        @click="logging ? selectTool(0) : startLogging()"
      >
        <svg
          viewBox="0 0 24 24"
          stroke="currentColor"
          fill="none"
          stroke-width="1.8"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m4 19 12-15 3 2L7 22Zm9-12-5-3-6 7q4 3 9 2l4-5m3-3 2-2 2 2-2 3Z" />
          <path d="m3 10 4 1" /></svg
        ><span>{{ logging ? '完成' : '伐木' }}</span>
      </button>
    </div>
    <div
      v-if="logging && selected.length"
      class="shore-sites cut-actions"
      role="group"
      aria-label="砍伐确认"
      @pointerdown.stop
      @click.stop
    >
      <button type="button" class="cut-cancel" @click="resetCuts">取消</button>
      <button v-if="alternatives.length" type="button" @click="cycleTree">换一棵</button>
      <button v-if="sameCell.length" type="button" @click="selectCell">同格 +{{ sameCell.length }}</button>
      <button type="button" class="cut-confirm" @click="fell">砍伐 {{ selected.length }} 棵</button>
    </div>
    <button v-else-if="selection.locked" class="shore-track" type="button" @pointerdown.stop @click.stop="focus">
      <svg class="fmap-icon" aria-hidden="true"><use href="#ic-fit" /></svg>聚焦
    </button>
    <div
      v-else-if="activeTool"
      class="shore-sites"
      :class="{ 'has-cut': suggested && !handheld && stamp?.toCut.length }"
      role="group"
      aria-label="候选地块"
      @pointerdown.stop
      @click.stop
    >
      <button v-if="suggested && !handheld" type="button" class="cut-cancel" @click="leave">取消</button>
      <button
        v-if="!suggested || !stamp?.toCut.length"
        type="button"
        :disabled="!clearSites.length"
        @click="suggest(false)"
      >
        <svg viewBox="0 0 22 22" stroke="currentColor" fill="none" stroke-width="1.9" aria-hidden="true">
          <path d="m2 9 9-6 9 6-9 6zM2 14l9 6 9-6" />
        </svg>
        {{ !clearSites.length ? '无空地' : suggested ? '下一处' : '找空地' }}
      </button>
      <button
        v-if="woodSites.length && (!suggested || stamp?.toCut.length)"
        type="button"
        class="wood-site"
        @click="suggest(true)"
      >
        {{ suggested ? '下一片' : '找林地' }}
      </button>
      <button
        v-if="suggested && !handheld && stamp?.ok"
        type="button"
        :class="stamp.toCut.length ? 'cut-confirm' : 'site-confirm'"
        @click="actOnCell(true)"
      >
        {{ stamp.toCut.length ? '砍 ' + stamp.toCut.length + ' 棵并放置' : '放置' }}
      </button>
    </div>
  </Teleport>
  <Teleport v-if="hudHost" :to="hudHost">
    <CampusBuildHud
      :tools="toolNames"
      :prints="toolPrints"
      :active-tool="activeTool"
      :logging="logging"
      :ready="!!model.forest"
      :removed="model.forest?.removed.size || 0"
      :wooded="woodCells"
      :cut-count="stamp?.toCut.length || 0"
      :labels="labels"
      :highlight="highlight"
      :planned="planGraphics.length"
      :occupied="occupiedCount"
      :locked="lockedDetail"
      :can-remove="locked?.kind === 'planned'"
      :detail="feedback || detail"
      :tone="feedback ? 'free' : tone"
      :announcement="announcement"
      :handheld="handheld"
      :placing="!!stamp"
      :can-place="!!stamp?.ok"
      @nudge="nudge"
      @place="actOnCell(true)"
      @cancel="leave"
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
  GRID_COLS,
  landmarks,
  matchSites,
  paintLots,
  buildingPaths,
  cellAt,
  east,
  north,
  checkPlacement,
  createCampusPlan,
  gridToPixel,
  landOutlines,
  onCampusLand,
  pixelToGrid,
  siteOnClearing,
  tilePath,
  vacantPlots,
  type CampusPlan,
} from './campus-build-grid';
import buildStyles from './campus-build-grid.css?raw';
import { frames, grounds, rasterScale, shoreLots } from './hd2d/grounds';
import { lottery } from './hd2d/glasswork';
import { specs, blueprintSheets, behindTrees, hitsPrint, pickPrint, projectBuilding } from './campus-build-art';
import { mapTrees, type CampusTree } from './campus-build-woods';

const buildSheets = new WeakMap<Document, CSSStyleSheet>();
const seaColors = {
  daytime: ['#174678', '#0d5a91', '#0368a5', '#02609d', '#00599a', '#004589', '#032455'],
  afterSchool: ['#765478', '#6e5486', '#60518c', '#3c477e', '#263973', '#202863', '#141e51'],
  home: ['#122d58', '#112859', '#0b2c5a', '#0c2e5b', '#0d2550', '#0b204b', '#08163b'],
};
const random = lottery(7185);
const ripples = [182, 190, 26].map((n, index) =>
  Array.from({ length: n }, (_, j) => {
    const x = Math.round(32 + random() * 1130),
      y = Math.round(28 + random() * 742);
    return `M${x} ${y}h${Math.round(random() * 49 + 6)}` + (index === 2 && j % 7 === 0 ? 'm-11-9v19' : '');
  }).join(''),
);
const toolNames = Object.freeze(['检视占格', ...specs.slice(1).map(([w, h]) => `${w}×${h}`)]);
const origin = gridToPixel(0, 0),
  cellWidth = gridToPixel(1, 0).x - origin.x,
  cellHeight = gridToPixel(0, 1).y - origin.y;
const periodNames = { daytime: '日间', afterSchool: '放学', home: '夜间' };
const phaseIcons = { daytime: 'ic-sun', afterSchool: 'ic-sunset', home: 'ic-moon' };
const byImportance = buildings
  .slice()
  .sort((a, b) => (landmarks.indexOf(a.id) >>> 0) - (landmarks.indexOf(b.id) >>> 0));
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, triggerRef, useId, watch } from 'vue';
import CampusBuildHud from './CampusBuildHud.vue';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import CampusRelief from './diorama/CampusRelief.vue';
import type { CellPoint, SceneView } from './diorama/scene';
import type { CampusSchedulePeriod } from './campus-character-schedule';
import type { useMapCamera } from './use-map-camera';

const props = defineProps<{
  hudHost: HTMLElement | null;
  campusArt?: HTMLCanvasElement;
  viewport: HTMLElement | null;
  phase: CampusSchedulePeriod;
  reduce: boolean;
  session?: CampusPlan;
  camera: ReturnType<typeof useMapCamera>;
}>();
const emit = defineEmits<{ session: [value: CampusPlan]; phase: [value: CampusSchedulePeriod] }>();
const model = shallowRef<CampusPlan>(props.session ?? createCampusPlan());
if (!props.session) emit('session', model.value);
const uid = 'build-grid-' + useId();
const surface = shallowRef<SVGSVGElement | null>(null);
let shadow: ShadowRoot;
let sheet: CSSStyleSheet;
let disposed = false;
onMounted(async () => {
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
  if (!model.value.forest) {
    const index = await mapTrees(doc, () => disposed);
    if (!index || disposed) return;
    model.value.attach(index);
    triggerRef(model);
  }
});
onBeforeUnmount(() => {
  disposed = true;
  shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(s => s !== sheet);
});
const activeTool = ref(0);
const logging = ref(false);
const roots = ref(false);
const selected = shallowRef<number[]>([]);
const clearing = shallowRef<Pick<CampusTree, 'col' | 'row' | 'key'>[]>([]);
const handheld = usePhonePresentation();
const relief = ref(false);
const seaVisible = computed(() => {
  const { width, height } = props.camera.boardMetrics.value,
    frame = props.camera.viewportSize.value;
  return !relief.value && (width < frame.width + 54 || height < frame.height + 54);
});
const prints = blueprintSheets(props.viewport?.ownerDocument ?? document);
const toolPrints = prints.map(p => p.url);
const modelView = shallowRef<InstanceType<typeof CampusRelief>>();
const initialView = shallowRef<SceneView>();
const suggested = ref(false);
const feedback = ref('');
const compactOverview = computed(() => props.camera.baseSize.value.width < 760);
const labels = ref(true);
const inspectLots = ref(false),
  placingLots = ref(true);
const highlight = computed(() => !!model.value.forest && (activeTool.value ? placingLots.value : inspectLots.value));
const announcement = ref('');
const hit = shallowRef<CellPoint | null>(null);
type Occupant = Extract<ReturnType<typeof cellAt>, { kind: 'building' | 'planned' }>;
const locked = shallowRef<Occupant | null>(null);
const districts = computed(
  () =>
    !relief.value &&
    labels.value &&
    !activeTool.value &&
    !logging.value &&
    !locked.value &&
    !highlight.value &&
    props.camera.zoom.value <= 2.6,
);
const selection = computed(() => ({
  hit: hit.value,
  timber: logging.value ? selected.value : null,
  locked: locked.value?.kind === 'planned' ? 'plan-' + locked.value.plan.id : (locked.value?.building.id ?? ''),
  tool: specs[activeTool.value],
  highlight: highlight.value,
  matches: matches.value,
  permitted: !!stamp.value?.ok,
}));
const plans = computed(() => Array.from(model.value.items.values()));
const standing = computed(() => {
  const f = model.value.forest;
  return f ? f.index.trees.filter(t => !f.removed.has(t.id)) : [];
});
const sites = computed(() => {
  const [w, h] = specs[activeTool.value || 1];
  return model.value.forest ? vacantPlots(w, h, model.value.reservations, model.value.forest) : [];
});
const clearSites = computed(() => {
  const rest = sites.value.filter(p => !p.cuts);
  const [w, h] = specs[activeTool.value || 1];
  const leads: typeof rest = [];
  for (const [l, b, r, t] of shoreLots) {
    const left = east(l),
      right = east(r),
      top = north(t),
      bottom = north(b);
    let best = -1,
      distance = Infinity;
    for (const [i, p] of rest.entries()) {
      if (p.col < left || p.row < top || p.col + w > right || p.row + h > bottom) continue;
      const score = (2 * p.col + w - left - right) ** 2 + (2 * p.row + h - top - bottom) ** 2;
      if (score < distance) {
        distance = score;
        best = i;
      }
    }
    if (best >= 0) leads.push(...rest.splice(best, 1));
  }
  return leads.concat(rest);
});
const woodSites = computed(() => {
  const [w, h] = specs[activeTool.value];
  const distance = (p: CellPoint) => (p.col + w / 2 - 59.4) ** 2 + (p.row + h / 2 - 23.4) ** 2;
  const places = sites.value.filter(p => p.cuts);
  if (places.length) {
    const first = places.reduce((a, b) => (distance(b) < distance(a) ? b : a));
    places.splice(places.indexOf(first), 1);
    places.unshift(first);
  }
  return places;
});
const matches = computed(() => {
  const [w, h] = specs[activeTool.value || 1];
  return matchSites(w, h, sites.value);
});
const woodCells = computed(() => {
  const f = model.value.forest;
  let n = 0;
  if (f)
    for (const key of f.index.cells.keys())
      if (cellAt(key % GRID_COLS, Math.floor(key / GRID_COLS), model.value.reservations, f).kind === 'woodland') n++;
  return n;
});
const lots = computed(() => {
  const free = new Map(),
    wood = new Map();
  for (const [key, p] of matches.value) (p.cuts ? wood : free).set(key, p);
  return [
    { ...paintLots(free), color: '#05ccad', edge: '#55ffe0' },
    { ...paintLots(wood), color: '#ffac28', edge: '#ffe67d' },
  ];
});
let nextSite = 0,
  nextWood = 0;
watch(sites, () => {
  nextSite = nextWood = 0;
});
const labelsOnMap = computed(() => {
  if (relief.value || (highlight.value && !locked.value)) return [];
  const { width, left, top } = props.camera.boardMetrics.value;
  const { width: vw, height: vh } = props.camera.viewportSize.value;
  const s = width / grounds.width;
  const chosen = locked.value?.kind === 'building' ? locked.value.building.id : '';
  const cached: {
    id: string;
    text: string;
    plate: string;
    transform: string;
    selected: boolean;
    x: number;
    y: number;
    w: number;
  }[] = [];
  const major = width < 561 ? 3 : width < 880 ? 6 : width < 1300 ? 9 : landmarks.length;
  const ordered = chosen
    ? byImportance.filter(b => b.id === chosen).concat(byImportance.filter(b => b.id !== chosen))
    : byImportance;
  for (const b of ordered) {
    const selected = b.id === chosen;
    if (!selected && width < 2130 && landmarks.indexOf(b.id) >>> 0 >= major) continue;
    const [u, v] = b.caption,
      x = left + u * s,
      y = top + v * s - 14,
      text = b.name;
    const w = Math.ceil(text.length * 6.3 + 10);
    if (
      planGraphics.value.some(
        p => u + w / s >= p.x && u - w / s <= p.x + p.width && v >= p.y && v - 26 / s < p.y + p.height,
      )
    )
      continue;
    if (x - w < 3 || x + w > vw - 3 || y < 12 || y > vh - 12) continue;
    if (!selected && ((y < 72 && (x - w < 272 || x + w > vw - 260)) || (y > vh - 64 && x + w > vw - 201))) continue;
    if (cached.some(q => Math.abs(q.x - x) < q.w + w + 11 && Math.abs(q.y - y) < 34)) continue;
    cached.push({
      id: b.id,
      x,
      y,
      w,
      text,
      selected,
      transform: `translate(${u} ${v - 14 / s})scale(${1 / s})`,
      plate: `M${-w} -6l4 -4H${w}V6l-4 4H${-w}Z`,
    });
    if (cached.length >= Math.max(4, Math.round(vw / 88))) break;
  }
  return cached;
});
let pointer: { x: number; y: number } | null = null;

function cycleLight() {
  emit('phase', props.phase === 'daytime' ? 'afterSchool' : props.phase === 'afterSchool' ? 'home' : 'daytime');
}
function focus() {
  if (relief.value) return modelView.value?.focus();
  const o = locked.value;
  if (!o) return;
  if (o.kind === 'building') {
    const [l, t, r, b] = o.building.image;
    const size = props.camera.viewportSize.value;
    const fit = Math.min((size.width * 0.6) / (r - l), (size.height * 0.64) / (b - t));
    props.camera.focusPoint(
      [(l + r) / 2, (t + b) / 2],
      Math.min(7, (fit * grounds.width) / props.camera.baseSize.value.width),
      !props.reduce,
    );
  } else showPlot(o.plan, o.plan.cols, o.plan.rows);
}
function focusRegion(id: string) {
  const [l, t, r, b] = frames[id];
  const { width, height } = props.camera.viewportSize.value;
  const ratio = grounds.width / props.camera.baseSize.value.width;
  const fit = Math.min((width * 0.91) / (r - l), (height * 0.78) / (b - t));
  leave();
  props.camera.focusPoint([(l + r) / 2, (t + b) / 2], Math.max(2.75, Math.min(fit * ratio, 5.8)), !props.reduce);
}
function showPlot(p: { col: number; row: number }, cols: number, rows: number) {
  if (relief.value) return modelView.value?.showPlot({ ...p, onLand: true });
  const at = gridToPixel(p.col + cols / 2, p.row + rows / 2);
  const magnify =
    (Math.min(212, props.camera.viewportSize.value.width * 0.44) * grounds.width) /
    (cellWidth * cols * props.camera.baseSize.value.width);
  props.camera.focusPoint(
    [at.x, at.y],
    stamp.value?.toCut.length ? magnify : handheld.value ? 6.48 : 4.76,
    !props.reduce,
  );
}
function suggest(wooded: boolean) {
  const choices = wooded ? woodSites.value : clearSites.value;
  if (!choices.length) return;
  reviewSite(choices[(wooded ? nextWood++ : nextSite++) % choices.length]);
}
function reviewSite(target: CellPoint) {
  pointer = null;
  suggested.value = true;
  pointOnModel(target);
  const [cols, rows] = specs[activeTool.value];
  if (relief.value) void nextTick(() => modelView.value?.showPlot(target));
  else showPlot(target, cols, rows);
  announcement.value = detail.value;
}
function snapped(p: CellPoint | null) {
  if (!p || !p.onLand || !activeTool.value) return p;
  return matches.value.get(p.row * GRID_COLS + p.col) ?? p;
}
function hoverModel(p: CellPoint | null) {
  if (!p) suggested.value = false;
  pointOnModel(snapped(p));
}

function pointOnModel(point: CellPoint | null) {
  const prior = hit.value;
  if (
    point?.col === prior?.col &&
    point?.row === prior?.row &&
    point?.onLand === prior?.onLand &&
    point?.treeId === prior?.treeId
  )
    return;
  feedback.value = '';
  hit.value = point;
}
function useModel() {
  if (relief.value) return;
  roots.value = false;
  if (!handheld.value && !suggested.value) leave();
  pointer = null;
  const { width, height, left, top } = props.camera.boardMetrics.value;
  const { width: vw, height: vh } = props.camera.viewportSize.value;
  const p = pixelToGrid(((vw / 2 - left) / width) * grounds.width, ((vh / 2 - top) / height) * grounds.height);
  const zoom = props.camera.zoom.value / props.camera.overviewZoom.value;
  initialView.value =
    zoom > 1.02
      ? {
          x: p.col,
          z: p.row,
          zoom: Math.min(6.5, zoom),
          yaw: initialView.value?.yaw ?? 0,
          pitch: activeTool.value ? 1.174 : Math.asin(cellHeight / cellWidth),
        }
      : undefined;
  relief.value = true;
}
function usePlan(fallback = false) {
  if (!relief.value) return;
  if (!handheld.value && !suggested.value) leave();
  const view = modelView.value?.captureView();
  initialView.value = view;
  relief.value = false;
  if (activeTool.value && hit.value) {
    const [w, h] = specs[activeTool.value];
    showPlot(hit.value, w, h);
  } else if (locked.value) focus();
  else if (view) {
    const p = gridToPixel(view.x, view.z);
    props.camera.focusPoint([p.x, p.y], view.zoom, false);
  }
  if (fallback) feedback.value = '立体视图暂不可用，已切换到像素地图';
}
function tapModel(point: CellPoint | null) {
  if (logging.value || point?.treeId) {
    if (point?.treeId) {
      if (!logging.value) startLogging(model.value.forest!.index.get(point.treeId));
      toggleTree(point.treeId);
    }
    pointOnModel(handheld.value ? null : point);
    return;
  }
  const p = hit.value,
    [w, h] = specs[activeTool.value];
  const inside =
    p && point && point.col >= p.col && point.row >= p.row && point.col < p.col + w && point.row < p.row + h;
  if (!(suggested.value && inside)) {
    suggested.value = false;
    pointOnModel(snapped(point));
  }
  if (!point) {
    locked.value = null;
    return;
  }
  actOnCell();
}

function pick(): CellPoint | null {
  if (!pointer || !surface.value) return null;
  const ctm = surface.value.getScreenCTM();
  if (!ctm) return null;
  const p = new DOMPoint(pointer.x, pointer.y).matrixTransform(ctm.inverse());
  if (p.x < 0 || p.y < 0 || p.x >= grounds.width || p.y >= grounds.height) return null;
  const f = model.value.forest;
  if (f && !activeTool.value) {
    const tree = roots.value
      ? f.index.nearest(p.x, p.y, 10 * units.value, f.removed)
      : f.index.pick(p.x, p.y, f.removed);
    if (tree && (roots.value || !planGraphics.value.some(ink => hitsPrint(ink, p.x, p.y))))
      return { col: tree.col, row: tree.row, onLand: true, treeId: tree.id };
    if (logging.value) return null;
  }
  if (!activeTool.value) return pickPrint(p.x, p.y, planGraphics.value);
  const pos = pixelToGrid(p.x, p.y);
  const col = Math.floor(pos.col),
    row = Math.floor(pos.row);
  if (f && !matches.value.has(row * GRID_COLS + col)) {
    const tree = f.index.pick(p.x, p.y, f.removed);
    if (tree && matches.value.has(tree.key) && !planGraphics.value.some(ink => hitsPrint(ink, p.x, p.y)))
      return { col: tree.col, row: tree.row, onLand: true };
  }
  return { col, row, onLand: onCampusLand(p.x, p.y) };
}
function trackPointer(event: PointerEvent) {
  if (handheld.value) return;
  if (event.buttons) {
    leave();
    return;
  }
  if (suggested.value) return;
  pointer = { x: event.clientX, y: event.clientY };
  hoverModel(pick());
}
function leave() {
  suggested.value = false;
  pointer = null;
  hit.value = null;
  feedback.value = '';
}
watch(
  props.camera.boardMetrics,
  () => {
    if (pointer && !relief.value && !suggested.value) hoverModel(pick());
  },
  { flush: 'post' },
);

const here = computed(() => {
  if (!hit.value) return null;
  return hit.value.onLand
    ? cellAt(hit.value.col, hit.value.row, model.value.reservations, model.value.forest)
    : ({ kind: 'outside', reason: '岛外海域' } as const);
});
const occupiedCount = computed(() => model.value.reservations.size);
const woods = computed(() => {
  const f = model.value.forest;
  return f && { ...f, patches: f.index.overlays(prints[0].base.ownerDocument, f.removed, relief.value) };
});
const planGraphics = computed(() => {
  const f = relief.value ? undefined : woods.value;
  return plans.value
    .slice()
    .sort((a, b) => a.row + a.rows - b.row - b.rows)
    .map(p => {
      const print = projectBuilding(p, prints);
      return f ? behindTrees(print, f) : print;
    });
});
const overlays = computed(() => {
  const ground = woods.value?.patches ?? [];
  return ground.concat(planGraphics.value.map(p => p.ink));
});
const stamp = computed(() => {
  if (!activeTool.value || !hit.value) return null;
  const [w, h] = specs[activeTool.value];
  const { col, row } = hit.value;
  const result = checkPlacement(col, row, w, h, model.value.reservations, model.value.forest);
  let free = '',
    woods = '',
    busy = '',
    crosses = '';
  const reasons = new Map<string, number>();
  for (const t of result.tiles) {
    const path = tilePath(t.col, t.row);
    if (t.cell.kind === 'woodland') {
      woods += path;
      continue;
    }
    if (t.cell.kind === 'buildable') {
      free += path;
      continue;
    }
    busy += path;
    const p = gridToPixel(t.col + 0.5, t.row + 0.5);
    crosses += `M${p.x - 8},${p.y - 8}l16,16m-16,0l16,-16`;
    const reason = t.cell.kind === 'building' ? `与「${t.cell.reason}」重叠` : t.cell.reason;
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
  }
  return {
    free,
    woods,
    toCut: result.toCut,
    busy,
    crosses,
    ok: result.ok,
    preview:
      result.ok && !relief.value ? projectBuilding({ id: 0, name: '', col, row, cols: w, rows: h }, prints) : null,
    outline: tilePath(col, row, w, h),
    message: result.ok
      ? result.toCut.length
        ? `林地 ${w}×${h} · 需砍伐 ${result.toCut.length} 棵`
        : `可建造 ${w}×${h}（${w * h} 格）`
      : '格子冲突 · ' + Array.from(reasons, ([reason, n]) => `${reason} ${n} 格`).join('、'),
  };
});
const units = computed(() => grounds.width / props.camera.boardMetrics.value.width);
const reviewing = computed(() => Boolean(stamp.value?.toCut.length && (suggested.value || handheld.value)));
const rootDots = computed(() => {
  if (!roots.value) return '';
  const { left, top } = props.camera.boardMetrics.value;
  const { width, height } = props.camera.viewportSize.value;
  const scale = units.value * rasterScale,
    radius = Math.min(4.2, scale * 3.2);
  const dots: string[] = [];
  for (const t of standing.value) {
    if (t.x < -left * scale || t.x > (width - left) * scale || t.y < -top * scale || t.y > (height - top) * scale)
      continue;
    const x = Math.round(t.x) + 0.5,
      y = Math.round(t.y) + 0.5;
    dots.push(`M${x} ${y - radius}l${radius} ${radius} -${radius} ${radius} -${radius} -${radius}Z`);
  }
  return dots.join('');
});
const marks = computed(() => {
  if (relief.value) return [];
  const f = woods.value;
  if (!f) return [];
  const ids = stamp.value?.toCut ?? selected.value;
  const hover = hit.value?.treeId;
  if (!ids.length && !hover) return [];
  const density = Math.min(1, Math.max(0.53, Math.sqrt(5 / Math.max(1, ids.length))));
  const scale = Math.min(1.36, units.value * rasterScale * (handheld.value ? 1.12 : 1)) * density;
  const marked = hover && !ids.includes(hover) ? [...ids, hover] : ids;
  return marked.map(id => {
    const tree = f.index.get(id);
    const walls = planGraphics.value.filter(
      ({ ink: p }) =>
        tree.y < p.y + p.base.height &&
        tree.y >= p.y &&
        tree.left < p.x + p.base.width &&
        tree.left + tree.image.width > p.x,
    );
    const covered = walls.length
      ? (x: number, y: number) => walls.some(p => hitsPrint(p, (x + 0.5) / rasterScale, (y + 0.5) / rasterScale))
      : undefined;
    return {
      id,
      selected: ids.includes(id),
      point: `translate(${Math.round(tree.x) + 0.5} ${Math.round(tree.y) + 0.5})scale(${scale})`,
      shape: f.index.silhouette(id, f.removed, covered),
    };
  });
});
const sameCell = computed(() => {
  const f = model.value.forest;
  const id = selected.value.at(-1);
  if (!id || !f) return [];
  const tree = f.index.get(id);
  return f.index.cells.get(tree.key)!.filter(n => !f.removed.has(n) && !selected.value.includes(n));
});
const alternatives = computed(() => {
  const f = model.value.forest,
    id = selected.value.at(-1);
  if (!f || !id) return [];
  const tree = f.index.get(id);
  const aligned = f.index.projectedPeers(tree).filter(n => !f.removed.has(n) && !selected.value.includes(n));
  return [...sameCell.value, ...aligned].sort((a, b) => a - b);
});
function startLogging(tree?: CampusTree) {
  if (!model.value.forest) return;
  selectTool(0);
  logging.value = true;
  if (!relief.value && props.camera.zoom.value < 2.5) {
    const at: [number, number] = tree ? [tree.x / rasterScale, tree.y / rasterScale] : [2945, 720];
    props.camera.focusPoint(at, handheld.value ? 10 : 4.7, !props.reduce);
  }
  announcement.value = relief.value ? '伐木 · 点选树冠' : '伐木 · 点选树冠或树根';
}
function toggleTree(id: number) {
  clearing.value = [];
  const ids = selected.value;
  selected.value = ids.includes(id) ? ids.filter(n => n !== id) : [...ids, id];
  feedback.value = '';
  announcement.value = `已选 ${selected.value.length} 棵`;
}
function cycleTree() {
  const id = selected.value.at(-1)!;
  const next = alternatives.value.find(n => n > id) ?? alternatives.value[0];
  selected.value = [...selected.value.slice(0, -1), next];
  leave();
  announcement.value = detail.value;
}
function selectCell() {
  selected.value = [...selected.value, ...sameCell.value];
  leave();
  announcement.value = `已选 ${selected.value.length} 棵`;
}
function resetCuts() {
  selected.value = [];
  clearing.value = [];
  leave();
}
function fell() {
  const n = selected.value.length;
  const f = model.value.forest;
  if (!f || !model.value.fell(selected.value)) return;
  const cells = new Map(
    selected.value.map(id => {
      const t = f.index.get(id);
      return [t.key, t];
    }),
  );
  resetCuts();
  const opened: typeof clearing.value = [];
  let remaining = 0;
  for (const { col, row, key } of cells.values()) {
    const cell = cellAt(col, row, model.value.reservations, f);
    if (cell.kind === 'buildable') opened.push({ col, row, key });
    else if (cell.kind === 'woodland') remaining += cell.trees.length;
  }
  clearing.value = opened;
  triggerRef(model);
  const status = opened.length
    ? `腾出 ${opened.length} 格，选建筑就地预览`
    : remaining
      ? `选区还剩 ${remaining} 棵`
      : '此处禁建';
  feedback.value = announcement.value = `已砍伐 ${n} 棵 · ${status}`;
}
function undo() {
  const action = model.value.last;
  if (!action) return;
  model.value.undo();
  if (locked.value?.kind === 'planned' && locked.value.plan.id === action.plan) locked.value = null;
  resetCuts();
  triggerRef(model);
  feedback.value = announcement.value =
    (action.plan ? '已撤销建造' : '') +
    (action.plan && action.cuts.length ? ' · ' : '') +
    (action.cuts.length ? `已恢复 ${action.cuts.length} 棵树` : '');
}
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
  return !activeTool.value &&
    !logging.value &&
    !hit.value?.treeId &&
    (h?.kind === 'building' || h?.kind === 'planned') &&
    h.reason !== locked.value?.reason
    ? footprint(h)
    : null;
});
function summary(cell: Occupant) {
  const b = cell.kind === 'building' ? cell.building : cell.plan;
  const count = cell.kind === 'building' ? cell.building.cellCount : b.cols * b.rows;
  return `${b.name} · ${b.cols}×${b.rows} · ${count} 格`;
}
const lockedDetail = computed(() => (locked.value ? '已锁定 · ' + summary(locked.value) : ''));
const tone = computed(() =>
  logging.value || stamp.value?.toCut.length
    ? 'woodland'
    : stamp.value
      ? stamp.value.ok
        ? 'free'
        : 'conflict'
      : (here.value?.kind ?? ''),
);
const detail = computed(() => {
  const h = here.value,
    p = hit.value;
  const f = model.value.forest;
  if (!f) return '正在定位树木…';
  const id = p?.treeId ?? selected.value.at(-1);
  if (id) {
    const tree = f.index.get(id);
    const cell = cellAt(tree.col, tree.row, model.value.reservations, f);
    const land = cell.kind === 'woodland' ? '可建林地' : cell.reason + ' · 禁建';
    return `${tree.name} #${id} · (${tree.col}, ${tree.row}) · ${land}`;
  }
  if (clearing.value.length) return '已标出空地 · 选建筑就地预览';
  if (logging.value && relief.value) return '点选树冠，可多选 · 旋转查看遮挡处';
  if (logging.value) return roots.value ? '点选树根标记 · 再点取消' : '点选树冠，可多选 · 密林可切换树根';
  if (!h || !p) {
    if (activeTool.value) {
      const guide = handheld.value ? '轻点预览' : '点击放置';
      return `${guide} · 绿色空地 · 金色林地需确认砍伐`;
    }
    if (handheld.value) {
      return relief.value ? '拖动旋转或平移 · 双指缩放' : '点选建筑检视占地 · 双指缩放';
    }
    if (compactOverview.value) return '点选建筑检视占地 · 双指缩放';
    return relief.value ? '拖动旋转 · 滚轮缩放 · 点选建筑后可聚焦' : '拖动平移 · 滚轮缩放 · 点选建筑后可聚焦';
  }
  const description =
    stamp.value?.message ??
    (h.kind === 'building' || h.kind === 'planned'
      ? summary(h)
      : h.kind === 'blocked'
        ? '地形禁建 · ' + h.reason
        : h.reason);
  if (handheld.value) return description;
  return `(${p.col}, ${p.row})  ${description}`;
});
function selectTool(index: number) {
  if (index && !model.value.forest) return;
  const cleared = clearing.value;
  logging.value = roots.value = false;
  resetCuts();
  activeTool.value = index;
  locked.value = null;
  announcement.value = toolNames[index];
  if (!index || !cleared.length) return;
  const [cols, rows] = specs[index];
  const best = siteOnClearing(cols, rows, sites.value, cleared);
  if (best) reviewSite(best);
  else feedback.value = announcement.value = '这块地放不下，试试更小的建筑';
}
function toggleLayer(layer: 'labels' | 'highlight') {
  if (layer === 'labels') labels.value = !labels.value;
  else if (activeTool.value) placingLots.value = !placingLots.value;
  else inspectLots.value = !inspectLots.value;
}
function tap(event: PointerEvent) {
  if (relief.value) return;
  pointer = { x: event.clientX, y: event.clientY };
  tapModel(pick());
  if (handheld.value) pointer = null;
}
function nudge(dx: number, dy: number) {
  if (!hit.value || !activeTool.value) return;
  const yaw = modelView.value?.captureView()?.yaw ?? 0;
  const quarter = Math.round(yaw / (Math.PI * 0.5)) * Math.PI * 0.5;
  const col = hit.value.col + Math.round(dx * Math.cos(quarter) + dy * Math.sin(quarter)),
    row = hit.value.row + Math.round(dy * Math.cos(quarter) - dx * Math.sin(quarter));
  const at = gridToPixel(col + 0.5, row + 0.5);
  if (at.x < 0 || at.x >= grounds.width || at.y < 0 || at.y >= grounds.height) return;
  pointOnModel({ col, row, onLand: onCampusLand(at.x, at.y) });
  announcement.value = detail.value;
}
function actOnCell(confirm = false) {
  feedback.value = '';
  if (!hit.value) return;
  if (!activeTool.value) {
    const h = here.value;
    locked.value = h?.kind === 'building' || h?.kind === 'planned' ? h : null;
    announcement.value = lockedDetail.value || detail.value;
    return;
  }
  const cut = stamp.value?.toCut ?? [];
  if (cut.length && !confirm) {
    suggested.value = true;
    pointer = null;
    if (!relief.value && props.camera.zoom.value < 2.25) {
      const [cols, rows] = specs[activeTool.value];
      showPlot(hit.value, cols, rows);
    }
    announcement.value = detail.value;
    return;
  }
  if (!model.value.forest || (handheld.value && (!confirm || !stamp.value?.ok))) {
    announcement.value = detail.value;
    return;
  }
  const [w, h] = specs[activeTool.value];
  const plan = model.value.place(hit.value.col, hit.value.row, w, h, cut);
  if (plan) {
    triggerRef(model);
    feedback.value = (cut.length ? `已砍伐 ${cut.length} 棵 · ` : '') + `已放置${plan.name} · ${w}×${h}`;
    hit.value = null;
    suggested.value = false;
    pointer = null;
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
  resetCuts();
  model.value.clear();
  if (locked.value?.kind === 'planned') locked.value = null;
  triggerRef(model);
  announcement.value = '已清空规划';
  feedback.value = announcement.value;
}
function inspect() {
  if (!activeTool.value && !locked.value && !logging.value) return false;
  selectTool(0);
  return true;
}
defineExpose({ tap, inspect, leave, districts, focusRegion, relief, overlays });
</script>
