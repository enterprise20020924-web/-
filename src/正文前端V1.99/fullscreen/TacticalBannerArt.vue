<template>
  <!-- 1. 校园地图：等轴测 3D 立体学园建筑沙盘 + 海岸等高线 + 真圆旋转扫描雷达 -->
  <svg
    v-if="variant === 'map'"
    class="bp-tb-art-svg"
    viewBox="0 0 116 68"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-map-bg`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0b2d75" />
        <stop offset="52%" stop-color="#1463b8" />
        <stop offset="100%" stop-color="#082058" />
      </linearGradient>
      <radialGradient :id="`${uid}-map-glow`" cx="56%" cy="50%" r="52%">
        <stop offset="0%" stop-color="#4ff0ff" stop-opacity="0.34" />
        <stop offset="68%" stop-color="#1b74d8" stop-opacity="0.08" />
        <stop offset="100%" stop-color="#082058" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-radar-sweep`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#7efaff" stop-opacity="0.54" />
        <stop offset="100%" stop-color="#7efaff" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="`${uid}-tower-top`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#d2fcff" />
        <stop offset="100%" stop-color="#48cbff" />
      </linearGradient>
      <linearGradient :id="`${uid}-tower-left`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#3084f0" />
        <stop offset="100%" stop-color="#10327e" />
      </linearGradient>
      <linearGradient :id="`${uid}-tower-right`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#194cb2" />
        <stop offset="100%" stop-color="#091b54" />
      </linearGradient>
    </defs>

    <!-- 深海战术蓝图基座与中心光晕 -->
    <rect width="116" height="68" :fill="`url(#${uid}-map-bg)`" />
    <ellipse cx="65" cy="34" rx="46" ry="30" :fill="`url(#${uid}-map-glow)`" />

    <!-- 等轴测 30° 透视坐标格网 -->
    <g stroke="#62dfff" stroke-opacity="0.2" stroke-width="0.65" fill="none">
      <path d="M4 46 72 6M14 62 104 10M34 66 116 18M62 66 116 34" />
      <path d="M22 4 114 58M8 18 90 66M4 36 58 66M50 4 116 42" />
    </g>

    <!-- 海岸半岛等高线 -->
    <g fill="none" stroke="#80ecff" stroke-linecap="round">
      <path d="M6 52q21 7 39-7t36 3 34-6" stroke-opacity="0.34" stroke-width="0.85" />
      <path d="M4 60q25 5 46-7t38 4 28-5" stroke-opacity="0.22" stroke-width="0.7" />
    </g>

    <!-- 等轴测 3D 校园建筑群（中央权力之塔 + 东西翼教学楼 + 前景实训馆 + 空中连廊） -->
    <g stroke="#96f6ff" stroke-opacity="0.62" stroke-width="0.6" stroke-linejoin="round">
      <!-- 后排辅助教学楼 -->
      <polygon points="40,28 51,22 62,28 51,34" :fill="`url(#${uid}-tower-top)`" opacity="0.84" />
      <polygon points="40,28 51,34 51,49 40,43" :fill="`url(#${uid}-tower-left)`" />
      <polygon points="62,28 51,34 51,49 62,43" :fill="`url(#${uid}-tower-right)`" />

      <!-- 东翼高楼 -->
      <polygon points="75,25 86,19 97,25 86,31" :fill="`url(#${uid}-tower-top)`" opacity="0.9" />
      <polygon points="75,25 86,31 86,50 75,44" :fill="`url(#${uid}-tower-left)`" />
      <polygon points="97,25 86,31 86,50 97,44" :fill="`url(#${uid}-tower-right)`" />

      <!-- 空中玻璃连廊 -->
      <path d="M62 34l13-2M62 37l13-2" stroke="#a6f9ff" stroke-opacity="0.7" stroke-width="0.85" />

      <!-- 中央权力之塔（视觉主锚） -->
      <polygon points="53,15 65,9 77,15 65,21" :fill="`url(#${uid}-tower-top)`" />
      <polygon points="53,15 65,21 65,53 53,47" :fill="`url(#${uid}-tower-left)`" />
      <polygon points="77,15 65,21 65,53 77,47" :fill="`url(#${uid}-tower-right)`" />
      <!-- 主塔发光立面窗线与塔尖信标 -->
      <path d="M56 22v22M60 24v22M69 24v22M73 22v22" stroke="#a8faff" stroke-opacity="0.56" stroke-width="0.72" />
      <path d="M65 9V3" stroke="#ffffff" stroke-width="1.05" />
      <circle cx="65" cy="3" r="1.5" fill="#ff486b" stroke="none" />

      <!-- 前景低矮实训舱 -->
      <polygon points="26,41 38,35 50,41 38,47" fill="#82f0ff" opacity="0.82" />
      <polygon points="26,41 38,47 38,56 26,50" :fill="`url(#${uid}-tower-left)`" />
      <polygon points="50,41 38,47 38,56 50,50" :fill="`url(#${uid}-tower-right)`" />
    </g>

    <!-- 校区坐标节点标记 -->
    <g>
      <circle cx="38" cy="41" r="1.5" fill="#ffe68c" />
      <circle cx="86" cy="25" r="1.5" fill="#6cf8ff" />
      <circle cx="51" cy="28" r="1.2" fill="#ffffff" opacity="0.9" />
    </g>

    <!-- 真圆旋转扫描雷达与定位准星 -->
    <g transform="translate(65 34)">
      <circle r="26" fill="none" stroke="#6cf8ff" stroke-opacity="0.34" stroke-dasharray="10 4 2 4" stroke-width="0.85" />
      <circle r="15" fill="none" stroke="#b0fcff" stroke-opacity="0.52" stroke-width="0.8" />
      <!-- 以透明外接圆锁死填充框中心为 (0,0)，确保扫描扇叶严格绕圆心旋转 -->
      <g class="bp-tb-spin">
        <circle r="26" fill="none" stroke="none" />
        <path d="M0 0L19.5 -17.2A26 26 0 0 1 26 0Z" :fill="`url(#${uid}-radar-sweep)`" />
        <line x1="0" y1="0" x2="26" y2="0" stroke="#b6ffff" stroke-width="0.95" />
      </g>
      <path d="M-30 0h8M22 0h8M0-26v6M0 20v6" stroke="#c2fcff" stroke-opacity="0.68" stroke-width="0.8" />
      <path d="M0-4 4 0 0 4-4 0Z" fill="#ffffff" stroke="#ff4265" stroke-width="0.85" />
    </g>
  </svg>

  <!-- 2. 什亭之匣：悬浮透视银蓝秘匣平板 + 呼吸双环光环（Halo）+ 全息折射棱晶 -->
  <svg
    v-else-if="variant === 'shittim'"
    class="bp-tb-art-svg"
    viewBox="0 0 116 68"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-sh-bg`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0a2274" />
        <stop offset="52%" stop-color="#1258cc" />
        <stop offset="100%" stop-color="#061856" />
      </linearGradient>
      <radialGradient :id="`${uid}-sh-glow`" cx="55%" cy="50%" r="54%">
        <stop offset="0%" stop-color="#60f8ff" stop-opacity="0.62" />
        <stop offset="58%" stop-color="#2894ff" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#061856" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-sh-cone`" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#58f5ff" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#58f5ff" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="`${uid}-tablet-rim`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="48%" stop-color="#c4f0ff" />
        <stop offset="100%" stop-color="#5aaae8" />
      </linearGradient>
      <linearGradient :id="`${uid}-tablet-screen`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1d82f6" />
        <stop offset="56%" stop-color="#0d38a4" />
        <stop offset="100%" stop-color="#07195d" />
      </linearGradient>
    </defs>

    <!-- 深海全息底面与核心辉光 -->
    <rect width="116" height="68" :fill="`url(#${uid}-sh-bg)`" />
    <ellipse cx="64" cy="35" rx="48" ry="31" :fill="`url(#${uid}-sh-glow)`" />

    <!-- 背景精密斜向光栅与投影底光束 -->
    <g stroke="#7cf4ff" stroke-opacity="0.18" stroke-width="0.7">
      <path d="M24 6 8 62M32 6 16 62M104 6 88 62M112 10 98 60" />
      <path d="M16 56h86" stroke-dasharray="14 4 3 4" />
    </g>
    <polygon points="40,56 88,56 78,24 50,24" :fill="`url(#${uid}-sh-cone)`" />

    <!-- 悬浮透视什亭之匣平板 + 呼吸双环 Halo -->
    <g class="bp-tb-float">
      <!-- 底部全息投影环 -->
      <ellipse cx="64" cy="57" rx="28" ry="4.6" fill="none" stroke="#58f8ff" stroke-opacity="0.62" stroke-width="0.95" />
      <ellipse cx="64" cy="57" rx="18" ry="2.7" fill="#58f8ff" opacity="0.25" />

      <!-- 倾斜透视金属平板机身（带物理厚度底边） -->
      <g transform="translate(64 37) rotate(-10)">
        <!-- 厚度暗边 -->
        <rect x="-26" y="-14.5" width="52" height="32" rx="3.6" fill="#071852" transform="translate(2.6 3.2)" />
        <!-- 银白金属外壳 -->
        <rect
          x="-26"
          y="-15.5"
          width="52"
          height="32"
          rx="3.4"
          :fill="`url(#${uid}-tablet-rim)`"
          stroke="#ffffff"
          stroke-width="0.95"
        />
        <!-- 蓝宝石全息屏幕 -->
        <rect
          x="-22.2"
          y="-12.2"
          width="44.4"
          height="25.6"
          rx="1.8"
          :fill="`url(#${uid}-tablet-screen)`"
          stroke="#54f2ff"
          stroke-width="0.75"
        />
        <!-- 屏内玻璃反光带与微型 UI 光轨 -->
        <path d="M-21.5 -12h16l-10 25h-6Z" fill="#ffffff" opacity="0.16" />
        <path d="M2 -12h8l-10 25h-8Z" fill="#82fbff" opacity="0.2" />
        <path d="M-16.5 -5.2h14.5M-16.5 0h22.5M-16.5 5.2h11" stroke="#82fbff" stroke-opacity="0.86" stroke-width="1.25" stroke-linecap="round" />
        <circle cx="13.5" cy="1.8" r="5.2" fill="none" stroke="#6af8ff" stroke-width="1.05" stroke-dasharray="9 3" />
        <path d="M13.5 -1.4 15 1.8 13.5 5 12 1.8Z" fill="#ffffff" />
        <!-- 右上绯红状态灯与左侧光条卡扣 -->
        <rect x="23.2" y="-9.2" width="1.6" height="6.4" fill="#ff3c5f" />
        <rect x="-24.8" y="-4.5" width="1.5" height="9.5" fill="#2ee8ff" />
      </g>

      <!-- 上方悬浮双环光环（Halo）+ 四芒星光核 -->
      <g transform="translate(66 13) rotate(-11)">
        <ellipse rx="24" ry="6.4" fill="none" stroke="#b4fdff" stroke-width="1.45" />
        <ellipse rx="17.5" ry="4.3" fill="none" stroke="#3ef0ff" stroke-width="0.9" stroke-dasharray="8 3" />
        <path d="M0 -6.8 1.8 -1.8 6.8 0 1.8 1.8 0 6.8 -1.8 1.8 -6.8 0 -1.8 -1.8Z" fill="#ffffff" />
      </g>

      <!-- 悬浮全息折射棱晶碎片与上升微粒 -->
      <polygon points="27,24 31,17 35,25 30,29" fill="#5af5ff" opacity="0.86" />
      <polygon points="94,27 98,21 101,28 97,32" fill="#ff5582" opacity="0.88" />
      <polygon points="34,47 37,42 40,48 36,51" fill="#b4a0ff" opacity="0.82" />
      <circle cx="91" cy="14" r="1.2" fill="#aefcff" opacity="0.85" />
      <circle cx="29" cy="36" r="1.1" fill="#ffffff" opacity="0.75" />
    </g>
  </svg>

  <!-- 3. 天赋星盘：深靛星穹真圆多层立体浑天星轨仪 + 星座折线 + 双层交叉主星辉芒 -->
  <svg
    v-else
    class="bp-tb-art-svg"
    viewBox="0 0 116 68"
    preserveAspectRatio="xMidYMid slice"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-st-bg`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0b0f44" />
        <stop offset="50%" stop-color="#1e1e70" />
        <stop offset="100%" stop-color="#070b36" />
      </linearGradient>
      <radialGradient :id="`${uid}-st-nebula`" cx="56%" cy="50%" r="54%">
        <stop offset="0%" stop-color="#a286ff" stop-opacity="0.54" />
        <stop offset="56%" stop-color="#3c8aff" stop-opacity="0.18" />
        <stop offset="100%" stop-color="#0b0f44" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-st-gold`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff8cc" />
        <stop offset="55%" stop-color="#dcc7ff" />
        <stop offset="100%" stop-color="#6ceaff" />
      </linearGradient>
      <marker :id="`${uid}-major`" markerUnits="userSpaceOnUse" markerWidth="1" markerHeight="1" orient="auto" overflow="visible">
        <path v-for="mark in majorTicks" :key="mark.angle" d="M0 -28.6v4.3" :transform="`rotate(${mark.angle})`" stroke="#f6fcff" stroke-width="1.25" />
      </marker>
      <marker :id="`${uid}-minor`" markerUnits="userSpaceOnUse" markerWidth="1" markerHeight="1" orient="auto" overflow="visible">
        <path v-for="mark in minorTicks" :key="mark.angle" d="M0 -28.6v2" :transform="`rotate(${mark.angle})`" stroke="#94bef8" stroke-width="0.62" />
      </marker>
    </defs>

    <!-- 深靛星海与星云极光 -->
    <rect width="116" height="68" :fill="`url(#${uid}-st-bg)`" />
    <ellipse cx="64" cy="34" rx="50" ry="32" :fill="`url(#${uid}-st-nebula)`" />

    <!-- 背景微星点阵与星座连线 -->
    <g fill="#daf5ff">
      <circle cx="24" cy="14" r="1.2" opacity="0.88" />
      <circle cx="34" cy="25" r="0.95" opacity="0.72" />
      <circle cx="20" cy="48" r="1.25" opacity="0.82" />
      <circle cx="99" cy="14" r="1.25" opacity="0.92" />
      <circle cx="104" cy="43" r="1.05" opacity="0.78" />
      <circle cx="92" cy="54" r="0.95" opacity="0.68" />
    </g>
    <path d="M24 14 34 25 20 48M99 14 104 43 92 54" fill="none" stroke="#94beff" stroke-opacity="0.38" stroke-width="0.68" />

    <!-- 真圆多层立体黄道浑天星轨仪 -->
    <g transform="translate(64 34)">
      <!-- 最外圈 48 刻度黄道度盘（顺时针慢转） -->
      <g class="bp-tb-spin">
        <circle r="31" fill="none" stroke="none" />
        <circle r="29" fill="none" stroke="#a494ff" stroke-opacity="0.78" stroke-width="0.95" />
        <circle r="25.4" fill="none" stroke="#68dcff" stroke-opacity="0.38" stroke-width="0.58" />
        <path :d="quadrantDirections" fill="none" :style="{ marker: `url(#${uid}-major)` }" />
        <path :d="quadrantDirections" fill="none" :style="{ marker: `url(#${uid}-minor)` }" />
        <!-- 四方位镀金楔形指针 -->
        <path d="M0 -31.2 2.1 -27h-4.2ZM0 31.2 2.1 27h-4.2ZM-31.2 0 -27 2.1v-4.2ZM31.2 0 27 2.1v-4.2Z" fill="#ffea9c" />
      </g>

      <!-- 双倾斜 3D 透视椭球星轨与六芒几何（逆时针慢转） -->
      <g class="bp-tb-spin is-reverse" fill="none">
        <circle r="26" fill="none" stroke="none" />
        <ellipse rx="25" ry="11.5" transform="rotate(-30)" stroke="#8ef0ff" stroke-width="1.05" stroke-opacity="0.9" />
        <ellipse rx="23" ry="10" transform="rotate(36)" stroke="#cca4ff" stroke-width="0.9" stroke-opacity="0.82" />
        <circle r="17.5" stroke="#ace7ff" stroke-dasharray="11 4 2 4" stroke-width="0.78" />
        <polygon points="0,-19 16.5,9.5 -16.5,9.5" stroke="#ffffff" stroke-opacity="0.35" stroke-width="0.62" />
        <polygon points="0,19 16.5,-9.5 -16.5,-9.5" stroke="#8eeeff" stroke-opacity="0.3" stroke-width="0.62" />
        <!-- 轨道发光星节点 -->
        <circle cx="21.6" cy="-12.5" r="2.2" fill="#ffffff" stroke="#62f2ff" stroke-width="0.85" />
        <circle cx="-18.6" cy="13.5" r="1.9" fill="#ffe89e" />
        <circle cx="14" cy="11" r="1.7" fill="#d4a8ff" />
      </g>

      <!-- 中央双层交叉主恒星辉芒 -->
      <path
        d="m0 -16 2.8 11.4 11.4 2.8 -11.4 2.8 -2.8 11.4 -2.8 -11.4 -11.4 -2.8 11.4 -2.8Z"
        transform="rotate(45) scale(.64)"
        fill="#a886ff"
        opacity="0.88"
      />
      <path
        d="m0 -18.5 3.3 14 14 3.3 -14 3.3 -3.3 14 -3.3 -14 -14 -3.3 14 -3.3Z"
        :fill="`url(#${uid}-st-gold)`"
      />
      <circle r="2.8" fill="#ffffff" />
    </g>
  </svg>
</template>

<script lang="ts">
import { TACTICAL_ASTROLABE_MARKS } from './tactical-svg';

const quadrantTicks = TACTICAL_ASTROLABE_MARKS.filter(mark => mark.angle < 90);
const majorTicks = quadrantTicks.filter(mark => mark.major);
const minorTicks = quadrantTicks.filter(mark => !mark.major);
// Both curves start and end at the dial centre. Their four tangents repeat the markings at exact quarter turns.
const quadrantDirections = 'M0 0C1 0 0 -1 0 0 M0 0C-1 0 0 1 0 0';
</script>

<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  variant: 'map' | 'shittim' | 'talent';
}>();

const uid = `bp-bart-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
</script>
