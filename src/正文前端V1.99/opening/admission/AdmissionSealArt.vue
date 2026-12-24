<template>
  <svg class="am-seal-art am-amb" viewBox="0 0 460 370" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient :id="`${uid}-halo`" cx=".5" cy=".45" r=".5">
        <stop offset="0" stop-color="#21dff3" stop-opacity=".3" />
        <stop offset=".52" stop-color="#2a4bd8" stop-opacity=".12" />
        <stop offset="1" stop-color="#21dff3" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="`${uid}-floor`" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#bdf7ff" stop-opacity=".68" />
        <stop offset=".34" stop-color="#21dff3" stop-opacity=".3" />
        <stop offset="1" stop-color="#21dff3" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-spire`" x1=".15" y1="0" x2=".85" y2="1">
        <stop offset="0" stop-color="#3558dc" />
        <stop offset=".38" stop-color="#182c86" />
        <stop offset=".78" stop-color="#0b1548" />
        <stop offset="1" stop-color="#050b2c" />
      </linearGradient>
      <linearGradient :id="`${uid}-spire-back`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#21dff3" stop-opacity=".62" />
        <stop offset=".45" stop-color="#2244b8" stop-opacity=".85" />
        <stop offset="1" stop-color="#07103c" stop-opacity=".9" />
      </linearGradient>
      <linearGradient :id="`${uid}-wing-l`" x1="1" y1="0" x2="0" y2=".9">
        <stop offset="0" stop-color="#2e4fd0" />
        <stop offset=".55" stop-color="#142574" />
        <stop offset="1" stop-color="#081140" />
      </linearGradient>
      <linearGradient :id="`${uid}-wing-r`" x1="0" y1="0" x2="1" y2=".9">
        <stop offset="0" stop-color="#2e4fd0" />
        <stop offset=".55" stop-color="#142574" />
        <stop offset="1" stop-color="#081140" />
      </linearGradient>
      <linearGradient :id="`${uid}-bezel`" x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stop-color="#9cf3ff" />
        <stop offset=".28" stop-color="#3b63e8" />
        <stop offset=".7" stop-color="#13236e" />
        <stop offset="1" stop-color="#21dff3" />
      </linearGradient>
      <radialGradient :id="`${uid}-sanctuary`" cx=".38" cy=".44" r=".66">
        <stop offset="0" stop-color="#173494" />
        <stop offset=".48" stop-color="#0a1650" />
        <stop offset=".85" stop-color="#050b2b" />
        <stop offset="1" stop-color="#03071e" />
      </radialGradient>
      <radialGradient :id="`${uid}-crescent-glow`" cx=".36" cy=".48" r=".46">
        <stop offset="0" stop-color="#21dff3" stop-opacity=".28" />
        <stop offset=".6" stop-color="#2a4bd8" stop-opacity=".1" />
        <stop offset="1" stop-color="#21dff3" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-orbit-front`" x1="0" y1=".8" x2="1" y2=".2">
        <stop offset="0" stop-color="#21dff3" stop-opacity=".2" />
        <stop offset=".24" stop-color="#8af0ff" stop-opacity=".92" />
        <stop offset=".55" stop-color="#ffffff" />
        <stop offset=".82" stop-color="#21dff3" stop-opacity=".9" />
        <stop offset="1" stop-color="#2a4bd8" stop-opacity=".25" />
      </linearGradient>
      <linearGradient :id="`${uid}-refract`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0" />
        <stop offset=".5" stop-color="#ffffff" stop-opacity=".38" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="`${uid}-scan`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#21dff3" stop-opacity="0" />
        <stop offset=".82" stop-color="#21dff3" stop-opacity=".12" />
        <stop offset="1" stop-color="#e9fdff" stop-opacity=".38" />
      </linearGradient>
      <clipPath :id="`${uid}-lens-clip`">
        <circle cx="230" cy="158" r="84" />
      </clipPath>
      <clipPath :id="`${uid}-spire-clip`">
        <polygon :points="SPIRE" />
      </clipPath>
    </defs>

    <!-- 背景冷光场、斜向微光束与底部投射基座 -->
    <ellipse cx="230" cy="160" rx="212" ry="156" :fill="`url(#${uid}-halo)`" />
    <polygon points="154,12 214,12 138,324 78,324" fill="#21dff3" fill-opacity=".045" />
    <polygon points="282,12 316,12 240,324 206,324" fill="#2a4bd8" fill-opacity=".08" />

    <ellipse cx="230" cy="342" rx="188" ry="20" :fill="`url(#${uid}-floor)`" />
    <path d="M78 342h304M122 353h216M172 362h116" stroke="#8af0ff" stroke-opacity=".3" stroke-width="1" />
    <path d="M230 322 136 364M230 322l94 42M230 322v42" stroke="#21dff3" stroke-opacity=".2" stroke-width="1" />

    <!-- 外层星盘分象限刻度环：避开上下尖顶与左右翼尖，彻底零遮挡 -->
    <path :d="QUADRANT_ARCS" stroke="#21dff3" stroke-opacity=".28" stroke-width="1.1" />
    <path :d="QUADRANT_TICKS" stroke="#8af0ff" stroke-opacity=".56" stroke-width="1.2" />

    <!-- 顶部与四角精密方位准星 -->
    <path d="M230 8v10" stroke="#f43252" stroke-width="2.6" />
    <polygon points="230,22 234,28 230,34 226,28" fill="#21dff3" />

    <!-- 慢速自转的星盘分段轨道环 -->
    <g class="am-seal-art__orbit am-amb">
      <circle
        cx="230"
        cy="158"
        r="128"
        stroke="#8af0ff"
        stroke-opacity=".42"
        stroke-width="1.4"
        stroke-dasharray="38 14 6 14 14 14"
      />
      <polygon points="230,26 234,31 230,36 226,31" fill="#8af0ff" />
      <polygon points="230,280 234,285 230,290 226,285" fill="#21dff3" />
    </g>

    <!-- 3D 倾斜星环（后半弧）：穿行在中央徽章背侧，与校徽行星环同倾角呼应 -->
    <g transform="rotate(-15 230 162)">
      <path
        d="M 34 162 A 196 60 0 0 1 426 162"
        stroke="#21dff3"
        stroke-opacity=".28"
        stroke-width="1.4"
        stroke-dasharray="8 5"
      />
      <path d="M 48 162 A 182 52 0 0 1 412 162" stroke="#4a70f0" stroke-opacity=".24" stroke-width="1" />
    </g>

    <!-- 中轴修长斜切棱晶背脊（上下探出冠顶与龙骨，告别呆板方砖） -->
    <polygon :points="SPIRE" fill="#01030d" transform="translate(11 11)" />
    <polygon
      :points="SPIRE"
      :fill="`url(#${uid}-spire-back)`"
      stroke="#21dff3"
      stroke-opacity=".72"
      stroke-width="1"
      transform="translate(-7 -6)"
    />
    <polygon :points="SPIRE" :fill="`url(#${uid}-spire)`" stroke="#4a70f0" stroke-width="1.4" />
    <g :clip-path="`url(#${uid}-spire-clip)`">
      <polygon points="154,280 186,280 296,24 264,24" :fill="`url(#${uid}-refract)`" opacity=".5" />
    </g>
    <path d="M188 42 292 31l16 17" stroke="#e9fdff" stroke-opacity=".8" stroke-width="1.8" />
    <polygon points="196,41 258,34.5 256,40 194,46.5" fill="#21dff3" />
    <polygon points="263,34 290,31.2 288,36.7 261,39.5" fill="#f43252" />

    <!-- 左右对称掠翼装甲片（锐利收尖双层掠翼，取代原本突兀的方形小耳朵） -->
    <g>
      <!-- 左翼硬投影与主副翼 -->
      <polygon points="34,164 98,122 132,126 126,184 62,192" fill="#01030d" transform="translate(7 8)" />
      <polygon
        points="34,164 98,122 132,126 126,184 62,192"
        :fill="`url(#${uid}-wing-l)`"
        stroke="#5578f2"
        stroke-width="1.3"
      />
      <path d="M36 164 98 123h32" stroke="#bdf7ff" stroke-opacity=".8" stroke-width="1.6" />
      <polygon points="34,164 74,138 72,145 38,167" fill="#21dff3" />
      <path d="M62 156l56-6M56 169l60-6M68 180l46-5" stroke="#8af0ff" stroke-opacity=".34" stroke-width="1" />
      <!-- 左下副羽 -->
      <polygon points="56,204 118,194 114,212 68,218" fill="#0b1752" stroke="#21dff3" stroke-opacity=".65" />
      <polygon points="56,204 78,200.5 76,206 59,209" fill="#f43252" />

      <!-- 右翼硬投影与主副翼 -->
      <polygon points="334,132 398,124 426,152 362,194 328,190" fill="#01030d" transform="translate(8 8)" />
      <polygon
        points="334,132 398,124 426,152 362,194 328,190"
        :fill="`url(#${uid}-wing-r)`"
        stroke="#5578f2"
        stroke-width="1.3"
      />
      <path d="M335 132l63-8 27 27" stroke="#bdf7ff" stroke-opacity=".78" stroke-width="1.6" />
      <polygon points="386,178 426,152 421,147 383,172" fill="#f43252" />
      <path d="M342 146l56-6M340 159l60-6M340 172l46-5" stroke="#8af0ff" stroke-opacity=".34" stroke-width="1" />
      <!-- 右上副羽 -->
      <polygon points="346,104 392,98 404,112 342,122" fill="#0b1752" stroke="#21dff3" stroke-opacity=".65" />
      <polygon points="380,99.5 392,98 396,103 382,105" fill="#21dff3" />
    </g>

    <!-- 中央星盘主徽章外环与纯净深海内腔（无杂线穿字、无刺眼白斑） -->
    <g class="am-seal-art__medallion">
      <!-- 徽章墨色落影 -->
      <circle cx="238" cy="167" r="102" fill="#01030d" fill-opacity=".86" />
      <!-- 金属切面外圈 -->
      <circle cx="230" cy="158" r="101" fill="#091446" stroke="url(#${uid}-bezel)" stroke-width="2" />
      <circle cx="230" cy="158" r="101" :stroke="`url(#${uid}-bezel)`" stroke-width="2.2" />

      <!-- 反向慢转的精密游标环 -->
      <g class="am-seal-art__spin am-amb">
        <circle
          class="am-seal-art__dial"
          cx="230"
          cy="158"
          r="92"
          stroke="#8af0ff"
          stroke-opacity=".82"
          stroke-width="2"
          stroke-dasharray="26 9 4 9 10 9"
        />
      </g>

      <!-- 纯净深宝石蓝圣殿底盘：衬托纯白校徽达到最高对比度 -->
      <circle cx="230" cy="158" r="84" :fill="`url(#${uid}-sanctuary)`" stroke="#3f64e8" stroke-width="1.5" />
      <circle cx="230" cy="158" r="84" :fill="`url(#${uid}-crescent-glow)`" />
      <circle cx="230" cy="158" r="76" stroke="#8af0ff" stroke-opacity=".26" stroke-width="1" stroke-dasharray="1.5 5.5" />

      <!-- 内腔四向短准星（严格停在外圈，绝不触碰校徽） -->
      <path d="M230 74v8M230 234v8M146 158h8M306 158h8" stroke="#21dff3" stroke-opacity=".8" stroke-width="1.6" />
      <path d="M230 74v5" stroke="#f43252" stroke-width="2.8" />

      <!-- 内腔上下留白区微铭文（与校徽及圆环均留足安全间距） -->
      <text
        x="230"
        y="97"
        text-anchor="middle"
        fill="#8af0ff"
        fill-opacity=".76"
        font-size="7.2"
        font-weight="800"
        letter-spacing="2.4"
      >
        AMAMI // ACADEMY
      </text>
      <g transform="translate(230 225)">
        <polygon points="-26,0 -22,-3 -18,0 -22,3" fill="#f43252" />
        <text x="4" y="2.6" text-anchor="middle" fill="#8af0ff" fill-opacity=".68" font-size="6.8" font-weight="800" letter-spacing="1.8">
          SEAL.01
        </text>
        <polygon points="26,0 30,-3 34,0 30,3" fill="#21dff3" />
      </g>

      <!-- 柔和玻璃扫光：仅作低透明度镜面掠影，不发白糊字 -->
      <g :clip-path="`url(#${uid}-lens-clip)`">
        <polygon points="146,238 178,238 268,72 236,72" :fill="`url(#${uid}-refract)`" opacity=".28" />
        <rect class="am-seal-art__scan am-amb" x="140" y="10" width="180" height="58" :fill="`url(#${uid}-scan)`" />
      </g>
    </g>

    <!-- 核心天海学园校徽（墨底硬投影 + 电青色散冷边 + 纯亮白本体） -->
    <AmamiMark
      x="151"
      y="113"
      width="164"
      height="99"
      style="position: static; width: 164px; height: 99px; color: #020518; transform: none; opacity: 0.88"
    />
    <AmamiMark
      x="145.5"
      y="110.5"
      width="164"
      height="99"
      style="position: static; width: 164px; height: 99px; color: #21dff3; transform: none; opacity: 0.46"
    />
    <AmamiMark
      x="148"
      y="109"
      width="164"
      height="99"
      style="position: static; width: 164px; height: 99px; color: #f6faff; transform: none; opacity: 1"
    />

    <!-- 3D 倾斜星环（前半亮弧）：从徽章下方前侧优雅掠过，形成真实前后景深包络 -->
    <g transform="rotate(-15 230 162)">
      <path d="M 34 162 A 196 60 0 0 0 426 162" :stroke="`url(#${uid}-orbit-front)`" stroke-width="2.2" />
      <path d="M 48 162 A 182 52 0 0 0 412 162" stroke="#8af0ff" stroke-opacity=".35" stroke-width="1" />
      <!-- 轨道游弋菱星 -->
      <polygon points="362,202 369,207 362,212 355,207" fill="#e9fdff" />
      <polygon points="88,196 93,200 88,204 83,200" fill="#21dff3" />
    </g>

    <!-- 外围无碰撞遥测引线标注 -->
    <g stroke="#8af0ff" stroke-opacity=".48" stroke-width="1">
      <path d="M98 70 80 54H36" />
      <path d="M360 246l18 16h46" />
    </g>
    <g fill="#9eeeff" fill-opacity=".82" font-size="7.6" font-weight="800" letter-spacing="1.6">
      <text x="36" y="48">ARC // 01</text>
      <text x="424" y="256" text-anchor="end">CORE // 98.2</text>
    </g>

    <!-- 底部三枚立体斜切状态铭牌 -->
    <g transform="translate(79 298) skewX(-14)">
      <rect x="4" y="5" width="302" height="23" fill="#01030d" />

      <rect x="0" y="0" width="102" height="23" fill="#060c28" stroke="#21dff3" stroke-width="1" />
      <rect x="0" y="0" width="5" height="23" fill="#f43252" />
      <path d="M6 1.2h95" stroke="#8af0ff" stroke-opacity=".45" stroke-width="1" />
      <text x="53" y="15" text-anchor="middle" fill="#eaf1ff" font-size="8.6" font-weight="800" letter-spacing="1">
        ID // ARCHIVE
      </text>

      <rect x="108" y="0" width="104" height="23" fill="#21dff3" />
      <path d="M108 1.5h104" stroke="#ffffff" stroke-opacity=".85" stroke-width="1.5" />
      <rect x="108" y="20.5" width="104" height="2.5" fill="#0a7f9c" />
      <text x="160" y="15" text-anchor="middle" fill="#050c2a" font-size="8.6" font-weight="900" letter-spacing="1">
        SYNC // READY
      </text>

      <rect x="218" y="0" width="84" height="23" fill="#060c28" stroke="#3f62de" stroke-width="1" />
      <path d="M219 1.2h82" stroke="#8af0ff" stroke-opacity=".35" stroke-width="1" />
      <text x="260" y="15" text-anchor="middle" fill="#8af0ff" font-size="8.6" font-weight="800" letter-spacing="1">
        VER // 1.99
      </text>
    </g>

    <!-- 四角星锐利点缀 -->
    <g fill="#dce95e">
      <path transform="translate(402 58) scale(.92)" d="M0-13 2.3-2.3 13 0 2.3 2.3 0 13-2.3 2.3-13 0-2.3-2.3Z" />
      <path transform="translate(44 106) scale(.68)" d="M0-13 2.3-2.3 13 0 2.3 2.3 0 13-2.3 2.3-13 0-2.3-2.3Z" />
    </g>
    <polygon points="386,214 392,220 386,226 380,220" fill="#21dff3" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import AmamiMark from '../../vector/AmamiMark.vue';

const uid = `am-seal-${useId()}`;

// 修长斜切棱晶背脊（高宽比挺拔，仅在徽章上下露出冠顶与底座棱角）
const SPIRE = '188,42 292,31 308,48 272,276 168,287 152,270';

const CX = 230;
const CY = 158;

function polar(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return `${(CX + Math.sin(rad) * radius).toFixed(1)} ${(CY - Math.cos(rad) * radius).toFixed(1)}`;
}

function arcSegment(startDeg: number, endDeg: number, radius: number) {
  return `M ${polar(startDeg, radius)} A ${radius} ${radius} 0 0 1 ${polar(endDeg, radius)}`;
}

// 四段象限外环与刻度：刻意让开顶部冠顶、底部铭牌与左右掠翼区
const QUADRANTS: Array<[number, number]> = [
  [22, 66],
  [114, 156],
  [204, 246],
  [294, 338],
];

const QUADRANT_ARCS = QUADRANTS.map(([s, e]) => arcSegment(s, e, 146)).join(' ');

const QUADRANT_TICKS = QUADRANTS.flatMap(([s, e]) => {
  const paths: string[] = [];
  for (let deg = s; deg <= e; deg += 4) {
    const inner = (deg - s) % 12 === 0 ? 134 : 139;
    paths.push(`M ${polar(deg, inner)} L ${polar(deg, 144)}`);
  }
  return paths;
}).join(' ');
</script>

<style scoped>
.am-seal-art {
  display: block;
  width: 100%;
  max-width: 424px;
  height: auto;
  overflow: visible;
  animation: am-seal-float 6.4s ease-in-out infinite;
}

.am-seal-art__dial,
.am-seal-art__orbit,
.am-seal-art__spin {
  transform-box: view-box;
  transform-origin: 230px 158px;
}

:global(.am-root[data-motion='full'] .am-seal-art__dial) {
  animation: am-seal-lock 0.72s cubic-bezier(0.16, 0.9, 0.2, 1) 0.14s both;
}

@keyframes am-seal-lock {
  from {
    opacity: 0.2;
    transform: rotate(-72deg) scale(0.94);
  }
  to {
    opacity: 1;
    transform: rotate(0deg) scale(1);
  }
}

@keyframes am-seal-float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-7px);
  }
}

.am-seal-art__orbit {
  animation: am-seal-turn 64s linear infinite;
}

.am-seal-art__spin {
  animation: am-seal-turn 36s linear infinite reverse;
}

@keyframes am-seal-turn {
  to {
    transform: rotate(360deg);
  }
}

.am-seal-art__scan {
  animation: am-seal-scan 5.2s cubic-bezier(0.5, 0, 0.5, 1) 1s infinite;
}

@keyframes am-seal-scan {
  0% {
    transform: translateY(0);
  }
  58%,
  100% {
    transform: translateY(210px);
  }
}
</style>
