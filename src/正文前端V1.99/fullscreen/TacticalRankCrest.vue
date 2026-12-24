<template>
  <div class="bp-tb-crest" tabindex="0" :aria-label="tooltipText">
    <svg viewBox="0 0 76 78" aria-hidden="true">
      <defs>
        <linearGradient :id="`${uid}-enamel`" x2="0.84" y2="1">
          <stop offset="0%" :stop-color="tier.color[0]" />
          <stop offset="43%" :stop-color="tier.color[0]" />
          <stop offset="68%" :stop-color="tier.color[1]" />
          <stop offset="100%" :stop-color="tier.color[tier.color.length - 1]" />
        </linearGradient>
        <linearGradient :id="`${uid}-metal`" x2="0.8" y2="1">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="19%" :stop-color="tier.trim" />
          <stop offset="34%" stop-color="#456284" />
          <stop offset="47%" stop-color="#ffffff" />
          <stop offset="55%" :stop-color="tier.trim" />
          <stop offset="75%" :stop-color="tierIndex === 7 ? '#7a60e6' : '#51708a'" />
          <stop offset="100%" :stop-color="tier.trim" />
        </linearGradient>
        <linearGradient :id="`${uid}-type`" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="52%" stop-color="#ffffff" />
          <stop offset="64%" stop-color="#e0f1ff" />
          <stop offset="100%" :stop-color="tier.trim" />
        </linearGradient>
        <clipPath :id="`${uid}-cut`">
          <path :d="tier.shell" />
        </clipPath>
      </defs>

      <!-- SSS 级外环星轨光环 -->
      <g v-if="tierIndex === 7" transform="rotate(-21 38 34)" fill="none">
        <ellipse cx="38" cy="34" rx="36" ry="26" :stroke="`url(#${uid}-metal)`" stroke-width="1.3" />
        <ellipse cx="38" cy="34" rx="34" ry="23" stroke="#a16ade" stroke-width="0.6" />
      </g>

      <!-- 左右对称羽翼 -->
      <g v-if="wingLayers.length > 0">
        <g v-for="(wing, idx) in wingLayers" :key="`l-${idx}`">
          <path
            :d="wing.outer"
            :fill="`url(#${uid}-metal)`"
            stroke="#253c6b"
            stroke-width="0.8"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
          <g transform="translate(19 35) scale(.79) translate(-19 -35)">
            <path
              :d="wing.outer"
              :fill="`url(#${uid}-enamel)`"
              :stroke="tier.trim"
              stroke-width="0.5"
              stroke-linejoin="round"
              vector-effect="non-scaling-stroke"
            />
          </g>
          <path :d="wing.vein" :fill="tier.trim" />
        </g>
        <g transform="translate(76 0) scale(-1 1)">
          <g v-for="(wing, idx) in wingLayers" :key="`r-${idx}`">
            <path
              :d="wing.outer"
              :fill="`url(#${uid}-metal)`"
              stroke="#253c6b"
              stroke-width="0.8"
              stroke-linejoin="round"
              vector-effect="non-scaling-stroke"
            />
            <g transform="translate(19 35) scale(.79) translate(-19 -35)">
              <path
                :d="wing.outer"
                :fill="`url(#${uid}-enamel)`"
                :stroke="tier.trim"
                stroke-width="0.5"
                stroke-linejoin="round"
                vector-effect="non-scaling-stroke"
              />
            </g>
            <path :d="wing.vein" :fill="tier.trim" />
          </g>
        </g>
      </g>

      <!-- 偏移硬底影 + 金属外盾壳 -->
      <g transform="translate(1.4 2.3)">
        <path :d="tier.shell" fill="#132b57" stroke="#193461" stroke-width="0.65" stroke-linejoin="round" />
      </g>
      <path
        :d="tier.shell"
        :fill="`url(#${uid}-metal)`"
        :stroke="tier.trim"
        stroke-width="1"
        stroke-linejoin="round"
        vector-effect="non-scaling-stroke"
      />

      <!-- 内嵌珐琅盾面与斜向镜面高光 -->
      <g transform="translate(38 36) scale(.83 .85) translate(-38 -36)">
        <path
          :d="tier.shell"
          :fill="`url(#${uid}-enamel)`"
          :stroke="tier.trim"
          stroke-width="0.85"
          stroke-linejoin="round"
        />
        <g :clip-path="`url(#${uid}-cut)`">
          <path d="M5 8H56L20 63H3Z" fill="#ffffff19" />
          <path d="M31 8h7L6 63H0Z" fill="#ffffff4d" />
          <path d="M38 63 58 17 68 23 64 64Z" fill="#12194e48" />
          <path d="M16 20 38 14 59 21 38 17Z" :fill="tierIndex === 4 ? '#ff517c' : tier.trim" />
          <path d="M26 49 38 56 50 49 38 60Z" fill="#eefaff55" />
          <path d="M7 9h8L-8 66h-8Zm12 0h3L-1 66h-3Z" class="bp-tb-crest-glint" fill="#ffffff" />
        </g>
      </g>

      <!-- S/SS/SSS 顶部王冠 -->
      <g v-if="tier.crown">
        <path
          d="M23 16 19 5 30 10 38 2 46 10 57 5 53 16 38 12Z"
          :fill="`url(#${uid}-metal)`"
          :stroke="tier.trim"
          stroke-width="0.65"
          stroke-linejoin="round"
        />
        <path d="M25 13 22 8 31 12 38 5 45 12 54 8 51 13 38 10Z" :fill="tier.color[1]" />
        <g :transform="`translate(38 6) scale(${tierIndex === 7 ? 5 : 2.7})`">
          <path
            d="M0 -1 .27 -.29 1 0 .27 .26 0 1 -.27 .26 -1 0 -.27 -.29Z"
            fill="#fff6cb"
            stroke="#3b4882"
            stroke-width="0.55"
            stroke-linejoin="round"
          />
          <path d="M0 -1V0L-1 0 -.27 -.29Z" fill="#ffffff" />
        </g>
      </g>

      <!-- A 级顶部冠托 -->
      <path
        v-if="tierIndex === 4"
        d="M24 13 27 8 31 11 38 4 45 11 49 8 52 13 38 10Z"
        fill="#42419d"
        :stroke="tier.trim"
        stroke-width="0.45"
        stroke-linejoin="round"
      />

      <!-- 顶部阶梯菱星 -->
      <g v-for="(star, idx) in starMarks" :key="`s-${idx}`" :transform="`translate(${star.x} ${star.y}) scale(${star.r})`">
        <path
          d="M0 -1 .27 -.29 1 0 .27 .26 0 1 -.27 .26 -1 0 -.27 -.29Z"
          :fill="star.fill"
          stroke="#3b4882"
          stroke-width="0.55"
          stroke-linejoin="round"
        />
        <path d="M0 -1V0L-1 0 -.27 -.29Z" fill="#ffffff" />
      </g>

      <!-- SS/SSS 侧方星芒点缀 -->
      <template v-if="tierIndex >= 6">
        <g transform="translate(7 44) scale(3.3)">
          <path
            d="M0 -1 .27 -.29 1 0 .27 .26 0 1 -.27 .26 -1 0 -.27 -.29Z"
            :fill="tier.trim"
            stroke="#3b4882"
            stroke-width="0.55"
            stroke-linejoin="round"
          />
          <path d="M0 -1V0L-1 0 -.27 -.29Z" fill="#ffffff" />
        </g>
        <g transform="translate(69 19) scale(3.8)">
          <path
            d="M0 -1 .27 -.29 1 0 .27 .26 0 1 -.27 .26 -1 0 -.27 -.29Z"
            :fill="tier.trim"
            stroke="#3b4882"
            stroke-width="0.55"
            stroke-linejoin="round"
          />
          <path d="M0 -1V0L-1 0 -.27 -.29Z" fill="#ffffff" />
        </g>
      </template>

      <!-- 中央段位文字 -->
      <text
        x="37"
        :y="textMetrics.y"
        text-anchor="middle"
        :textLength="textMetrics.length"
        lengthAdjust="spacingAndGlyphs"
        font-family="Bahnschrift, 'Arial Narrow', 'Microsoft YaHei', sans-serif"
        :font-size="textMetrics.size"
        :font-style="tierIndex === 0 ? 'normal' : 'italic'"
        font-weight="900"
        :fill="`url(#${uid}-type)`"
        stroke="#152450"
        stroke-width="1.5"
        paint-order="stroke"
      >
        {{ displayWord }}
      </text>

      <!-- 底部「段位」中文斜切铭牌 -->
      <path
        :d="platePath"
        fill="#19345b"
        :stroke="tier.trim"
        stroke-width="0.8"
        stroke-linejoin="round"
        vector-effect="non-scaling-stroke"
      />
      <text x="38" y="72.8" text-anchor="middle" fill="#ffffff" font-size="8.4" letter-spacing="0.9" font-weight="750">
        段位
      </text>
    </svg>
    <span class="bp-tb-crest-tip" aria-hidden="true">{{ tooltipText }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

interface RankTierSpec {
  name: string;
  color: string[];
  trim: string;
  shell: string;
  wings?: number;
  stars?: number;
  crown?: boolean;
}

const RANK_TIERS: RankTierSpec[] = [
  { name: '无段位', color: ['#6c7f99', '#9eb2cc'], trim: '#d7e1eb', shell: 'M22 21H54V45L38 58 22 45Z' },
  { name: 'D', color: ['#7e8fa6', '#4b5c78'], trim: '#c6ae91', shell: 'M19 21 26 17H50L57 21 54 43 38 60 22 43Z' },
  { name: 'C', color: ['#4ea8de', '#1e5f99'], trim: '#bbebff', shell: 'M18 21 38 15 58 21 54 44 38 61 22 44Z', wings: 1, stars: 1 },
  { name: 'B', color: ['#17d4eb', '#0b6fb8'], trim: '#95ffff', shell: 'M16 21 25 15H51L60 21 54 46 38 62 22 46Z', wings: 2, stars: 2 },
  {
    name: 'A',
    color: ['#2434b5', '#6d32e8'],
    trim: '#78f2ff',
    shell: 'M15 22 23 16 38 12 53 16 61 22 56 43 49 53 38 63 27 53 20 43Z',
    wings: 2,
    stars: 3,
  },
  {
    name: 'S',
    color: ['#ffca4b', '#d97706'],
    trim: '#fff2af',
    shell: 'M15 21 24 14 31 17 38 13 45 17 52 14 61 21 56 45 38 63 20 45Z',
    wings: 3,
    crown: true,
  },
  {
    name: 'SS',
    color: ['#ff3358', '#c81448'],
    trim: '#ffd477',
    shell: 'M14 20 23 14 30 17 38 12 46 17 53 14 62 20 57 44 52 49 50 54 38 64 26 54 24 49 19 44Z',
    wings: 2,
    crown: true,
  },
  {
    name: 'SSS',
    color: ['#13d1e0', '#7144d4', '#ffc763'],
    trim: '#fff1b5',
    shell: 'M13 22 21 15 30 17 38 10 46 17 55 15 63 22 58 44 51 51 50 55 38 65 26 55 25 51 18 44Z',
    wings: 4,
    crown: true,
  },
];

const props = defineProps<{
  rank: string;
}>();

const uid = `bp-crest-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

function resolveTierIndex(raw: string): number {
  const cleaned = raw.trim().toUpperCase().replace(/[-_\s]*RANK$/i, '').replace(/级$/i, '');
  if (!cleaned || cleaned === '无段位' || cleaned === '未定级' || cleaned === '未定' || cleaned === 'NONE') return 0;
  if (cleaned === 'SSS' || cleaned === 'EX') return 7;
  if (cleaned === 'SS') return 6;
  if (cleaned === 'S') return 5;
  if (cleaned === 'A') return 4;
  if (cleaned === 'B') return 3;
  if (cleaned === 'C') return 2;
  if (cleaned === 'D') return 1;
  const match = cleaned.match(/^(SSS|SS|S|A|B|C|D)\b/);
  if (match) return RANK_TIERS.findIndex(t => t.name === match[1]);
  return 0;
}

const tierIndex = computed(() => resolveTierIndex(props.rank || ''));
const tier = computed(() => RANK_TIERS[tierIndex.value] ?? RANK_TIERS[0]);
const displayWord = computed(() => (tierIndex.value === 0 ? '未定' : tier.value.name));
const tooltipText = computed(() =>
  tierIndex.value === 0 ? '学园段位 · 未定（独立进阶评价）' : `学园段位 · ${displayWord.value} 级（独立进阶评价）`,
);
const platePath = computed(() => (tierIndex.value === 0 ? 'M15 64H64L60 75H11Z' : 'M23 64H57L53 75H19Z'));

const textMetrics = computed(() => {
  const idx = tierIndex.value;
  return {
    y: idx === 0 ? 42 : idx >= 6 ? 44 : 48,
    size: idx === 0 ? 13 : idx === 7 ? 18 : idx === 6 ? 23 : 34,
    length: idx >= 6 ? 35 : idx === 0 ? 27 : 24,
  };
});

const wingLayers = computed(() => {
  const count = tier.value.wings ?? 0;
  if (count <= 0) return [];
  const rich = tierIndex.value >= 4;
  const cuts = [
    rich ? (tierIndex.value === 4 ? 'M24 26 2 14 6 27 23 37Z' : 'M24 25 2 11 5 25 23 37Z') : 'M23 27 9 21 12 32 24 39Z',
    rich ? 'M24 34 4 26 10 39 26 46Z' : 'M24 34 8 28 12 41 26 45Z',
    'M25 40 9 36 17 48 29 52Z',
    'M27 46 13 44 21 55 31 57Z',
  ];
  const veins = [
    rich ? 'M4 16 22 27 21 30Z' : 'M11 23 22 28 21 30Z',
    'M10 31 23 36 23 38Z',
    'M11 38 24 43 26 45Z',
    'M15 46 27 50 28 52Z',
  ];
  return cuts.slice(0, count).map((outer, i) => ({ outer, vein: veins[i] }));
});

const starMarks = computed(() => {
  const count = tier.value.stars ?? 0;
  return Array.from({ length: count }, (_, i) => {
    const k = i - (count - 1) / 2;
    return {
      x: 38 + k * 9,
      y: 7 + Math.abs(k) * 2,
      r: k === 0 ? 4.9 : 3.4,
      fill: tierIndex.value === 4 ? '#f4bce2' : tier.value.trim,
    };
  });
});
</script>
