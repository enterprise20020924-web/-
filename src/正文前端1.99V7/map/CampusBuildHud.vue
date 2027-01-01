<template>
  <section class="fmap-build-hud" :class="{ 'plan-board': handheld, 'plan-more': handheld && more }" aria-label="建造模式控制栏">
    <svg v-if="!handheld" class="build-console-frame" viewBox="0 0 1200 92" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="uid + '-plate'" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stop-color="#0e3193" />
          <stop offset=".64" stop-color="#0b236e" />
          <stop offset="1" stop-color="#071649" />
        </linearGradient>
      </defs>
      <path d="M0 0H1200V92H0Z" :fill="`url(#${uid}-plate)`" />
      <path d="M0 1H788L551 46 625 17 239 72 0 92Z" fill="#1239b3" />
      <path d="M0 0H1200V2H606L485 13 515 5 0 8Z" fill="#59ecff" />
      <path d="M1200 9 830 0H1200ZM0 56V0H174Z" fill="#125dff" />
      <path d="M1200 88 846 92H1200ZM0 19V0H90Z" fill="#68f4ff" />
    </svg>
    <div v-if="handheld && placing && !more" class="plan-shift" role="group" aria-label="微调占格">
      <button type="button" @click="emit('cancel')">取消</button>
      <button v-for="dir in arrows" :key="dir.name" type="button" :aria-label="dir.name" @click="emit('nudge',dir.x,dir.y)">
        <svg viewBox="0 0 24 24" :style="{ transform: 'rotate(' + dir.angle + 'deg)' }" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M4 12h16M13 5l7 7-7 7"/>
        </svg>
      </button>
      <button type="button" :disabled="!canPlace" class="confirm-plan" :class="{'cut-plan':cutCount}" @click="emit('place')">
        <span v-if="cutCount">砍 {{ cutCount }} 棵</span>{{ cutCount ? '并放置' : '放置' }}
      </button>
    </div>
    <div v-else class="build-hud-tools" role="group" aria-label="建造印模">
      <button
        v-for="(tool, index) in tools"
        :key="tool"
        type="button"
        class="build-key"
        :aria-pressed="!logging && activeTool === index"
        :disabled="!!index && !ready"
        :aria-label="tool"
        :title="index ? '放置 ' + tool + ' 规划建筑' : '检视占格'"
        @click="emit('tool', index)"
      >
        <svg v-if="!index" class="parcel-symbol" viewBox="0 0 56 48" fill="none" aria-hidden="true">
          <g stroke="currentColor" stroke-width="3.4">
            <path d="M5 16V5h11m24 0h11v11m0 16v11H40m-24 0H5V32" />
            <path d="m9 24 19-10 19 10-19 10Z" stroke-width="2.5" />
            <circle cx="28" cy="24" r="4.5" fill="currentColor" stroke="none" />
          </g>
        </svg>
        <img v-else class="parcel-symbol parcel-pixel" :src="prints[index-1]" draggable="false" alt=""/>
        <span>{{ index ? tool : '检视' }}</span>
        <svg v-if="handheld && !logging && activeTool === index" class="plan-choice" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M0 0H18V18Z" fill="currentColor"/>
          <path d="m8 5 2 2 4-4" fill="none" stroke="#ffe6aa" stroke-width="1.6"/>
        </svg>
      </button>
    </div>
    <div class="build-hud-layers" role="group" aria-label="地图图层">
      <button
        v-for="option in layers"
        :key="option.key"
        type="button"
        class="build-key"
        :aria-pressed="option.active"
        :title="option.title"
        @click="emit('layer', option.key)"
      >
        <svg class="build-glyph" viewBox="0 0 20 20" aria-hidden="true"><path :d="option.icon" /></svg>
        <span>{{ option.title }}</span>
      </button>
    </div>
    <div class="build-legend" aria-label="格子统计">
      <span v-for="entry in legend" :key="entry.label" :style="{ color: entry.color }">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m2 4 2-2h10v10l-2 2H2Z" fill="currentColor" fill-opacity=".28" stroke="currentColor" />
          <path :d="entry.mark" fill="none" stroke="currentColor" />
        </svg>
        <span>{{ entry.label }}</span
        ><b>{{ entry.count }}</b>
      </span>
    </div>
    <div class="build-hud-readout" :data-tone="tone">
      <svg v-if="handheld && (locked || !tone)" class="build-readout-mark" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
        <path v-if="locked" d="M4 8h12v10H4Zm2 0V6a4 4 0 1 1 8 0v2m-4 4v3"/>
        <path v-else d="M1 10h5m8 0h5M10 1v5m0 8v5m7-9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M9 10h2"/>
      </svg>
      <svg v-else class="build-readout-mark" viewBox="0 0 14 14" aria-hidden="true">
        <path d="m1 7 5-5h6v6l-5 5H1Z" fill="none" stroke="currentColor" />
        <path :d="tone === 'conflict' ? 'm5 5 4 4m0-4L5 9' : 'm4 7 2 2 4-5'" fill="none" stroke="currentColor" />
      </svg>
      <output :title="locked || detail" aria-live="off">{{ locked || detail }}</output>
    </div>
    <button v-if="handheld" class="plan-layers" type="button" :aria-expanded="more"
      :aria-label="more ? '返回印模' : '图层与规划管理'" @click="more = !more; clearArmed = false">
      <svg viewBox="0 0 22 22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
        <path :d="more ? 'M10 4 3 11l7 7M3 11h10q6 0 6 6' : 'm1 7 10-5 10 5-10 5Zm1 5 9 4 9-4M2 16l9 4 9-4'"/>
      </svg>
      {{ more ? '印模' : planned || removed ? '管理' : '图层' }}
    </button>
    <div v-if="planned || removed" class="build-hud-plans">
      <button v-if="canRemove" class="build-text-key" type="button" @click="emit('remove')">移除此块</button>
      <button class="build-text-key" :class="{ 'is-armed': clearArmed }" type="button" @click="requestClear" @blur="clearArmed=false">
        {{ clearArmed ? '确认清空' : '清空规划' }} <b v-if="planned">{{ planned }}</b>
      </button>
    </div>
    <span class="fmap-sr-only" role="status">{{ announcement }}</span>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { gridStats } from './campus-build-grid';

const props = defineProps<{
  tools: readonly string[];
  prints: readonly string[];
  activeTool: number;
  ready: boolean;
  logging: boolean;
  cutCount: number;
  removed: number;
  wooded: number;
  labels: boolean;
  highlight: boolean;
  planned: number;
  occupied: number;
  locked: string;
  canRemove: boolean;
  detail: string;
  tone: string;
  announcement: string;
  handheld?: boolean;
  placing?: boolean;
  canPlace?: boolean;
}>();
const emit = defineEmits<{
  tool: [index: number]; layer: [layer: 'labels' | 'highlight']; remove: []; clear: [];
  nudge: [dx: number, dy: number]; place: []; cancel: [];
}>();
const more = ref(false);
const clearArmed = ref(false);
const arrows = [
  { name: '向左一格', x: -1, y: 0, angle: 180 },
  { name: '向上一格', x: 0, y: -1, angle: -90 },
  { name: '向下一格', x: 0, y: 1, angle: 90 },
  { name: '向右一格', x: 1, y: 0, angle: 0 },
];
function requestClear() {
  if (!clearArmed.value) clearArmed.value = true;
  else emit('clear');
}
watch([() => props.planned, () => props.removed], () => { clearArmed.value = false; });
watch(() => props.logging, () => { more.value = false; });
watch(() => props.placing, active => { if (props.handheld && active) more.value = false; });
const uid = 'build-hud-' + useId();
const layers = computed(
  () =>
    [
      { key: 'labels', title: '建筑标注', icon: 'M3 4h8l6 6-7 7-7-7Zm4 3h.1', active: props.labels },
      {
        key: 'highlight',
        title: '地块高亮',
        icon: 'm2 12 5-8h7l4 8-8 5Zm2-1 6 3 6-3M8 7l5 2',
        active: props.highlight,
      },
    ] as const,
);
const legend = computed(() => [
  { label: '空地', count: props.ready ? gridStats.buildable - props.occupied - props.wooded : '…', color: '#82ffcb', mark: 'M5 8h6M8 5v6' },
  { label: '林地', count: props.ready ? props.wooded : '…', color: '#ffd073', mark: 'M8 3 4 10h8L8 3Zm0 7v3' },
  { label: '建筑', count: gridStats.building, color: '#ccdfff', mark: 'M5 11V6l3-2 3 2v5Z' },
  { label: '禁建', count: gridStats.blocked, color: '#ccdaff', mark: 'm3 10 7-7m-4 10 7-7' },
  { label: '规划', count: props.occupied, color: '#82faff', mark: 'm4 8 3 3 5-6' },
]);
</script>
