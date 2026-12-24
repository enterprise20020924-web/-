<template>
  <svg v-if="cell" class="gyaru24-product-glyph" viewBox="-12 -12 464 464" aria-hidden="true">
    <svg :width="cell.w" :height="cell.h" :x="220 - cell.w / 2" :y="220 - cell.h / 2" overflow="hidden">
      <image :href="cell.src" :x="-cell.x" :y="-cell.y" width="1254" height="1254" />
    </svg>
  </svg>
  <svg
    v-else
    class="gyaru24-product-glyph"
    viewBox="0 0 104 104"
    aria-hidden="true"
    fill="none"
    stroke="#182253"
    stroke-width="2"
    stroke-linejoin="round"
    stroke-linecap="round"
    :style="{ color: tint }"
  >
    <g v-if="item.id === 'con_s_medal_muxinlan'" transform="rotate(-8 52 52)">
      <path fill="#186bde" d="M25 11h54L63 49H41Z" />
      <path fill="#fffcf1" d="M34 11h36L59 48H45Z" />
      <path fill="#e92558" d="M42 11h20l-7 37h-6Z" />
      <path fill="#ffe77c" d="M23 8h58v6H23Z" />
      <circle cx="52" cy="64" r="29" fill="#ffa92d" />
      <circle cx="52" cy="62" r="28" fill="#ffed94" />
      <circle cx="52" cy="62" r="23" stroke="#bd6519" stroke-width="4" stroke-dasharray=".5 3" />
      <path fill="#fffbe5" stroke="#b9620e" d="m52 42 5 13 15 1-11 10 3 14-12-8-12 8 3-14-11-10 15-1Z" />
      <path fill="#db2856" d="m52 52 3 7 8 1-6 5 1 7-6-4-6 4 1-7-6-5 8-1Z" stroke="none" />
    </g>
    <g v-else transform="rotate(-9 52 52)">
      <g v-if="item.slot === '主装备'">
        <path fill="#f5faff" d="M33 17 15 25 9 53l15 4 5-9-4 35q26 10 54 0l-4-35 5 9 15-4-6-28-18-8-19-3Z" />
        <path
          fill="#a2bcdf"
          stroke="none"
          d="M29 48 27 75l14 3-6-29 3-9ZM75 48l3 34-19 4 10-11 2-36 6-8 9-4-9 15 10 10-7 3Z"
        />
        <path
          fill="currentColor"
          d="m10 47 16 4-2 6-15-4ZM94 47l-16 4 2 6 15-4ZM26 76q26 8 52 0l1 7q-27 10-54 0ZM34 17l18-4 18 4-18 16Z"
        />
        <path fill="#fff" d="m34 17-5 7 13 16 10-11 10 11 13-16-5-7-18 11Z" />
        <path fill="currentColor" d="m47 36-5 26 10 13 10-13-5-26Z" />
        <path stroke="#fff4ac" stroke-width="3" d="m45 56 13-7m-14 14 15-8" />
        <path fill="#ffd454" d="m44 34 8-6 8 6-8 9Z" />
        <path d="m32 62 5 4m35-4-5 4" />
      </g>
      <g v-else-if="item.slot === '饰品'">
        <path stroke-width="4" d="M45 32C26 23-2 49 17 73c22 27 85-24 67-48C74 10 46 16 37 31" />
        <path stroke="#ffd369" stroke-width="2.5" d="M45 32C26 23-2 49 17 73c22 27 85-24 67-48C74 10 46 16 37 31" />
        <circle cx="55" cy="38" r="11" fill="#ffcd58" />
        <circle cx="55" cy="38" r="6" fill="#fff" />
        <path fill="#ffcf51" d="m55 34 9 10 13 1 1 14 10 9-12 9-3 11-15-2-12 7-7-11-14-4 3-14-8-11 14-6 6-12Z" />
        <path fill="#fff4b7" d="M55 35l5 16 16-5-13 15 12 16-17-8-12 21-3-25-22-12 23 1Z" stroke="none" />
        <path fill="currentColor" d="m55 42 14 10 1 17-17 14-18-12-1-18Z" />
        <path fill="#fff" opacity=".65" stroke="none" d="m35 54 19-10 14 8-14 7-13 11Z" />
        <path fill="#fff" opacity=".85" stroke="none" d="m52 47-6 10 8 2 7-9Z" />
      </g>
      <g v-else-if="item.slot === '副装备'">
        <path fill="#21295a" d="M52 10 89 25 85 58Q83 75 52 93 21 75 19 58L15 25Z" />
        <path fill="#ffdb69" d="M52 6 89 22 85 54Q83 73 52 89 21 73 19 54L15 22Z" />
        <path fill="currentColor" d="m52 15 29 12-3 26q-2 15-26 27-24-12-26-27l-3-26Z" />
        <path fill="#fff" opacity=".55" stroke="none" d="m52 17 26 11-43 33q-8-12-10-32Z" />
        <path fill="#17295a" opacity=".42" stroke="none" d="M52 17v61q25-14 25-26l3-24Z" />
        <path fill="#fff3af" d="M52 24 60 39 76 43 64 54 65 68 52 62 39 68 40 54 28 43 44 39Z" />
        <path fill="currentColor" d="M52 34 59 47 52 58 45 47Z" />
        <path stroke="#fff" d="M20 26 52 13l23 10" />
      </g>
      <g v-else>
        <path fill="#31407c" d="M30 21 58 13 87 34 73 74 48 88 15 71V37Z" />
        <path fill="currentColor" d="m15 37 44-5 28 2v34L48 88 15 71Z" />
        <path fill="#fff" opacity=".4" d="M15 37 48 51v37L15 71Z" />
        <path fill="#fff6cd" d="M11 30 52 13 92 29v11L48 61 11 41Z" />
        <path fill="currentColor" d="m11 30 41-17 40 16-44 21Z" />
        <path fill="#ffcf51" d="m25 24 39 18v38l10-5V37L36 20Zm49-3L37 45v38l-9-5V42L64 18Z" />
        <path
          fill="#fff"
          stroke-width="2"
          d="M51 28C44-6 7 12 38 26L23 37l18-2 10-7 16 10 10-4-12-9C95 3 56 1 51 28Z"
        />
        <circle cx="51" cy="25" r="7" fill="#ffd561" />
      </g>
    </g>
    <path
      v-if="item.grade === 'SS' || item.grade === 'S'"
      fill="#fff3ad"
      stroke="#bf7210"
      stroke-width="1.5"
      d="m86 6 3 9 9 3-9 3-3 9-3-9-9-3 9-3Zm-68 59 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"
    />
    <path fill="white" stroke="none" d="m36 17 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" />
  </svg>
</template>

<script lang="ts">
import citrus from './shelf-citrus.png?asset-url';
import rose from './shelf-rose.png?asset-url';
import charm from './shelf-charm.png?asset-url';
import star from './shelf-star.png?asset-url';
import crest from './shelf-crest.png?asset-url';
import azure from './shelf-azure.png?asset-url';

const tints: Record<string, string> = {
  C: '#2daeb5',
  B: '#2e74ed',
  A: '#9152e3',
  S: '#e81961',
  SS: '#f88914',
  SSS: '#dc9630',
};
const cells = new Map<string, { src: string; x: number; y: number; w: number; h: number }>();
const regular = [0, 418, 836, 1254];
function atlas(src: string, ids: string[], xs = regular, ys = regular) {
  ids.forEach((id, i) => {
    const col = i % 3,
      row = Math.floor(i / 3);
    cells.set(id, { src, x: xs[col], y: ys[row], w: xs[col + 1] - xs[col], h: ys[row + 1] - ys[row] });
  });
}
atlas(citrus, ['r_1', 'r_2', 'r_3', 'r_4', 'r_5', 's_1', 'neg_1', 'neg_2', 'neg_3']);
atlas(rose, ['d_1', 'd_2', 'd_3', 'd_4', 'd_5', 'd_6', 'd_7', 'd_8', 'd_9']);
atlas(charm, ['d_10', 'd_11', 'd_12', 'd_13', 'd_14', 'd_15', 't_3', 't_4', 't_5']);
atlas(
  star,
  ['t_6', 't_7', 'p_3', 'p_4', 'p_5', 'p_6', 'p_7', 'p_8', 'p_lucky_envelope'],
  [0, 414, 816, 1254],
  [0, 411, 815, 1254],
);
atlas(
  crest,
  ['crystal', 'heart', 'orb', 'charm', 'star', 'ring', 'medal', 'crown', 'jade'],
  [0, 411, 847, 1254],
  [0, 394, 801, 1254],
);
atlas(
  azure,
  ['wings', 'ribbon', 'cape', 'cuff', 'chain', 'moon', 'fan', 'suit', 'robe'],
  [0, 425, 820, 1254],
  [0, 411, 808, 1254],
);

const motifs: [RegExp, string][] = [
  [/羽|翼/, 'wings'],
  [/扇/, 'fan'],
  [/璧|绳|玉/, 'jade'],
  [/宝珠|珍珠|衔珠/, 'orb'],
  [/心|泪滴/, 'heart'],
  [/手套|护腕|圣腕|饰环|脚环/, 'cuff'],
  [/宝石|神石|圣石/, 'crystal'],
  [/冠|至尊魅力/, 'crown'],
  [/戒|环|圈/, 'ring'],
  [/链|吊坠/, 'chain'],
  [/香囊|护符|神符|圣符|卷轴/, 'charm'],
  [/圣章|神章|徽章|烙印|印记|圣印|神印/, 'medal'],
  [/星|主宰|意志|庇佑/, 'star'],
  [/披风|神袍|圣袍/, 'cape'],
  [/带|眼罩/, 'ribbon'],
  [/帝王|神皇|女神|绅士|骑士|征服者/, 'suit'],
  [/圣衣|神装|女王|战袍|霓裳/, 'robe'],
  [/杖|命运|永恒/, 'moon'],
];
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { StoreItem } from './types';
const props = defineProps<{ item: Pick<StoreItem, 'name' | 'id' | 'grade' | 'slot'> }>();
const cell = computed(() => {
  if (props.item.id?.startsWith('con_')) return cells.get(props.item.id.slice(4));
  const motif = motifs.find(([key]) => key.test(props.item.name));
  return motif && cells.get(motif[1]);
});
const tint = computed(() => tints[props.item.grade ?? 'C']);
</script>
