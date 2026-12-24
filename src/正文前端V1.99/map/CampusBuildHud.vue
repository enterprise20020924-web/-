<template>
  <section class="fmap-build-hud" aria-label="建造模式控制栏">
    <svg class="build-console-frame" viewBox="0 0 1200 92" preserveAspectRatio="none" aria-hidden="true">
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
    <div class="build-hud-tools" role="group" aria-label="建造印模">
      <button
        v-for="(tool, index) in tools"
        :key="tool"
        type="button"
        class="build-key"
        :aria-pressed="activeTool === index"
        :aria-label="tool"
        :title="index ? '放置 ' + tool + ' 规划建筑' : '检视占格'"
        @click="emit('tool', index)"
      >
        <svg class="parcel-symbol" viewBox="0 0 56 48" fill="none" aria-hidden="true">
          <g v-if="!index" stroke="currentColor" stroke-width="3.4">
            <path d="M5 16V5h11m24 0h11v11m0 16v11H40m-24 0H5V32" />
            <path d="m9 24 19-10 19 10-19 10Z" stroke-width="2.5" />
            <circle cx="28" cy="24" r="4.5" fill="currentColor" stroke="none" />
          </g>
          <template v-else>
            <path d="M2 34 27 23 54 34 54 37 28 48 2 37Z" fill="#3d9dd9" />
            <path d="M2 34 27 23 54 34 28 45Z" fill="#c3faff" />
            <g v-if="index === 1">
              <path d="M12 21V34L28 41 44 34V21" fill="#2883bf" />
              <path d="M12 21V34L28 41V24M10 20 27 12 47 21 28 29Z" fill="#f4ffff" />
              <path d="M15 26V33L25 37V30Z" fill="#17578c" />
              <path d="m9 21 19-13 19 13-19 6Z" fill="#46aaff" />
              <path d="M9 21 28 8V27Z" fill="#ffdd7f" />
              <path d="M28 11V2L39 5 28 7" fill="#f95477" stroke="#ffdf84" stroke-width="1.5" />
            </g>
            <g v-else-if="index === 2">
              <path d="M9 20V30C9 42 47 42 47 30V20" fill="#1460c6" stroke="white" stroke-width="1.5" />
              <path d="M9 20A19 15 0 0 1 47 20C47 30 9 30 9 20Z" fill="#57dbf2" />
              <path
                d="M9 19C9 30 47 30 47 19M26 6Q14 15 17 35M30 6Q42 15 39 35M28 25V37"
                stroke="#e9fbff"
                stroke-width="2"
              />
              <path d="M28 2V12M23 7H33" stroke="#ffda75" stroke-width="3" />
            </g>
            <g v-else-if="index === 3">
              <path d="M6 17 36 9 50 15V30L20 40 6 33Z" fill="#357fd2" />
              <path d="M6 17 20 23V40L6 33Z" fill="#a9d0ff" />
              <path d="M5 17 35 6 51 14 20 25Z" fill="#edfaff" />
              <path d="M8 17 20 22 47 13 35 8Z" fill="#1463be" />
              <path d="M23 28 47 20M23 34 47 26" stroke="#bbffff" stroke-width="2.5" />
              <path d="M11 35V27L16 29V37" fill="#103797" />
            </g>
            <g v-else>
              <path d="m6 19 23-7 21 7v12l-21 10L6 31Z" fill="#277bd1" />
              <path d="M6 20 29 29V41L6 31Z" fill="#d9f6ff" />
              <path d="M3 19 29 9 53 19 29 30Z" fill="#1451b9" stroke="#bafcff" stroke-width="1.5" />
              <path d="M18 18V12H38V18C38 26 18 26 18 18Z" fill="#fff" />
              <path d="M17 13Q28-5 39 13Q28 22 17 13Z" fill="#40e4f0" />
              <path d="M28 1V7" stroke="#ffce6f" stroke-width="2" />
              <path d="M32 32 46 25M32 37 46 30" stroke="#82faff" stroke-width="2" />
              <circle cx="17" cy="31" r="4" fill="#ffce6f" stroke="#25579d" stroke-width="1.5" />
            </g>
          </template>
        </svg>
        <span>{{ index ? tool : '检视' }}</span>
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
      <svg class="build-readout-mark" viewBox="0 0 14 14" aria-hidden="true">
        <path d="m1 7 5-5h6v6l-5 5H1Z" fill="none" stroke="currentColor" />
        <path :d="tone === 'conflict' ? 'm5 5 4 4m0-4L5 9' : 'm4 7 2 2 4-5'" fill="none" stroke="currentColor" />
      </svg>
      <output :title="locked || detail" aria-live="off">{{ locked || detail }}</output>
    </div>
    <div v-if="planned" class="build-hud-plans">
      <button v-if="canRemove" class="build-text-key" type="button" @click="emit('remove')">移除此块</button>
      <button class="build-text-key" type="button" @click="emit('clear')">
        清空规划 <b>{{ planned }}</b>
      </button>
    </div>
    <span class="fmap-sr-only" role="status">{{ announcement }}</span>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { gridStats } from './campus-build-grid';

const props = defineProps<{
  tools: readonly string[];
  activeTool: number;
  labels: boolean;
  highlight: boolean;
  planned: number;
  occupied: number;
  locked: string;
  canRemove: boolean;
  detail: string;
  tone: string;
  announcement: string;
}>();
const emit = defineEmits<{ tool: [index: number]; layer: [layer: 'labels' | 'highlight']; remove: []; clear: [] }>();
const uid = 'build-hud-' + useId();
const layers = computed(
  () =>
    [
      { key: 'labels', title: '建筑标注', icon: 'M3 4h8l6 6-7 7-7-7Zm4 3h.1', active: props.labels },
      {
        key: 'highlight',
        title: '空地高亮',
        icon: 'm2 12 5-8h7l4 8-8 5Zm2-1 6 3 6-3M8 7l5 2',
        active: props.highlight,
      },
    ] as const,
);
const legend = computed(() => [
  { label: '空地', count: gridStats.buildable - props.occupied, color: '#82ffcb', mark: 'M5 8h6M8 5v6' },
  { label: '建筑', count: gridStats.building, color: '#ffd890', mark: 'M5 11V6l3-2 3 2v5Z' },
  { label: '禁建', count: gridStats.blocked, color: '#ccdaff', mark: 'm3 10 7-7m-4 10 7-7' },
  { label: '规划', count: props.occupied, color: '#82faff', mark: 'm4 8 3 3 5-6' },
]);
</script>
