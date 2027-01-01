<template>
  <svg class="am-seal-art am-amb" viewBox="0 0 460 370" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient :id="`${uid}-halo`" cx=".5" cy=".45" r=".5">
        <stop offset="0" stop-color="#c4feff" stop-opacity=".42" />
        <stop offset=".52" stop-color="#1fe5f7" stop-opacity=".18" />
        <stop offset="1" stop-color="#1fe5f7" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="`${uid}-floor`" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="#e4ffff" stop-opacity=".75" />
        <stop offset=".4" stop-color="#38ecff" stop-opacity=".34" />
        <stop offset="1" stop-color="#1fe5f7" stop-opacity="0" />
      </radialGradient>

      <linearGradient :id="`${uid}-spire`" x1=".12" y1="0" x2=".88" y2="1">
        <stop offset="0" stop-color="#dcfeff" stop-opacity=".62" />
        <stop offset=".36" stop-color="#48d8ff" stop-opacity=".48" />
        <stop offset=".76" stop-color="#1966ea" stop-opacity=".64" />
        <stop offset="1" stop-color="#0d39b4" stop-opacity=".74" />
      </linearGradient>
      <linearGradient :id="`${uid}-spire-back`" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff" stop-opacity=".75" />
        <stop offset=".48" stop-color="#3ceaff" stop-opacity=".55" />
        <stop offset="1" stop-color="#1656dc" stop-opacity=".52" />
      </linearGradient>
      <!-- 左右通透冰青水晶折光棱翼 -->
      <linearGradient :id="`${uid}-wing-l`" x1="1" y1="0" x2="0" y2=".9">
        <stop offset="0" stop-color="#d2fdff" stop-opacity=".66" />
        <stop offset=".52" stop-color="#36baff" stop-opacity=".52" />
        <stop offset="1" stop-color="#1450d4" stop-opacity=".68" />
      </linearGradient>
      <linearGradient :id="`${uid}-wing-r`" x1="0" y1="0" x2="1" y2=".9">
        <stop offset="0" stop-color="#d2fdff" stop-opacity=".66" />
        <stop offset=".52" stop-color="#36baff" stop-opacity=".52" />
        <stop offset="1" stop-color="#1450d4" stop-opacity=".68" />
      </linearGradient>
      <linearGradient :id="`${uid}-bezel`" x1=".2" y1="0" x2=".8" y2="1">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset=".32" stop-color="#7ef6ff" />
        <stop offset=".7" stop-color="#2168f0" />
        <stop offset="1" stop-color="#c6fcff" />
      </linearGradient>
      <radialGradient :id="`${uid}-sanctuary`" cx=".36" cy=".38" r=".7">
        <stop offset="0" stop-color="#2474f5" />
        <stop offset=".52" stop-color="#1242c2" />
        <stop offset=".88" stop-color="#0a268a" />
        <stop offset="1" stop-color="#071c6e" />
      </radialGradient>
      <radialGradient :id="`${uid}-crescent-glow`" cx=".38" cy=".46" r=".48">
        <stop offset="0" stop-color="#9cfaff" stop-opacity=".42" />
        <stop offset=".6" stop-color="#1fe5f7" stop-opacity=".14" />
        <stop offset="1" stop-color="#1fe5f7" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${uid}-orbit-front`" x1="0" y1=".8" x2="1" y2=".2">
        <stop offset="0" stop-color="#1fe5f7" stop-opacity=".28" />
        <stop offset=".24" stop-color="#b4fbff" stop-opacity=".95" />
        <stop offset=".55" stop-color="#ffffff" />
        <stop offset=".82" stop-color="#3ceaff" stop-opacity=".92" />
        <stop offset="1" stop-color="#4e94ff" stop-opacity=".35" />
      </linearGradient>
      <linearGradient :id="`${uid}-refract`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#ffffff" stop-opacity="0" />
        <stop offset=".5" stop-color="#ffffff" stop-opacity=".52" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </linearGradient>
      <linearGradient :id="`${uid}-scan`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1fe5f7" stop-opacity="0" />
        <stop offset=".8" stop-color="#7ef6ff" stop-opacity=".18" />
        <stop offset="1" stop-color="#ffffff" stop-opacity=".48" />
      </linearGradient>
      <clipPath :id="`${uid}-lens-clip`">
        <circle cx="230" cy="158" r="84" />
      </clipPath>
      <clipPath :id="`${uid}-spire-clip`">
        <polygon :points="SPIRE" />
      </clipPath>
    </defs>

    <!-- 背景水光晕场与水面涟漪基座 -->
    <ellipse cx="230" cy="160" rx="212" ry="156" :fill="`url(#${uid}-halo)`" />
    <polygon points="154,12 214,12 138,324 78,324" fill="#b4fbff" fill-opacity=".09" />
    <polygon points="282,12 316,12 240,324 206,324" fill="#64d8ff" fill-opacity=".1" />

    <ellipse cx="230" cy="342" rx="188" ry="20" :fill="`url(#${uid}-floor)`" />
    <ellipse cx="230" cy="342" rx="142" ry="9" stroke="#d8feff" stroke-opacity=".52" stroke-width="1" />
    <ellipse cx="230" cy="342" rx="92" ry="4.5" stroke="#8ef8ff" stroke-opacity=".4" stroke-width="1" />

    <g transform="rotate(-16 230 158)">
      <path d="M35 248 139 72 157 62 94 226z" :fill="`url(#${uid}-spire)`" stroke="#d2ffff" />
      <path d="m35 248 89-137-30 115z" fill="#a2fbff" fill-opacity=".65" />
      <path d="M268 210 425 25l-41 101-86 96z" :fill="`url(#${uid}-wing-r)`" stroke="#c4ffff" />
      <path d="m425 25-104 148 63-47z" fill="#e0ffff" fill-opacity=".58" />
      <path d="m293 231 123-127-64 91z" fill="#081d6a" stroke="#5ee7ff" />
      <path d="m293 231 59-36-10 11z" fill="#ff3455" />
    </g>

    <path :d="QUADRANT_ARCS" stroke="#b0faff" stroke-opacity=".46" stroke-width="1.2" />
    <path :d="QUADRANT_TICKS" stroke="#e4ffff" stroke-opacity=".72" stroke-width="1.25" />

    <!-- 顶部方位准星 -->
    <path d="M230 8v10" stroke="#f43252" stroke-width="2.6" />
    <polygon points="230,22 234,28 230,34 226,28" fill="#ffffff" />

    <!-- 慢速自转的星盘分段轨道环 -->
    <g class="am-seal-art__orbit am-amb">
      <circle
        cx="230"
        cy="158"
        r="128"
        stroke="#c8fdff"
        stroke-opacity=".56"
        stroke-width="1.4"
        stroke-dasharray="38 14 6 14 14 14"
      />
      <polygon points="230,26 234,31 230,36 226,31" fill="#ffffff" />
      <polygon points="230,280 234,285 230,290 226,285" fill="#7ef6ff" />
    </g>

    <!-- 3D 倾斜星环（后半弧） -->
    <g transform="rotate(-15 230 162)">
      <path
        d="M 34 162 A 196 60 0 0 1 426 162"
        stroke="#9efaff"
        stroke-opacity=".46"
        stroke-width="1.4"
        stroke-dasharray="8 5"
      />
      <path d="M 48 162 A 182 52 0 0 1 412 162" stroke="#d8feff" stroke-opacity=".32" stroke-width="1" />
    </g>

    <!-- 中轴修长通透冰青水晶折光背脊 -->
    <polygon :points="SPIRE" fill="#061f7a" fill-opacity=".36" transform="translate(9 9)" />
    <polygon
      :points="SPIRE"
      :fill="`url(#${uid}-spire-back)`"
      stroke="#dcfeff"
      stroke-opacity=".82"
      stroke-width="1.1"
      transform="translate(-7 -6)"
    />
    <polygon :points="SPIRE" :fill="`url(#${uid}-spire)`" stroke="#c8fdff" stroke-opacity=".86" stroke-width="1.4" />
    <g :clip-path="`url(#${uid}-spire-clip)`">
      <polygon points="154,280 188,280 298,24 264,24" :fill="`url(#${uid}-refract)`" opacity=".66" />
      <polygon points="204,284 216,284 318,34 306,34" fill="#ffffff" fill-opacity=".26" />
    </g>
    <path d="M188 42 292 31l16 17" stroke="#ffffff" stroke-opacity=".94" stroke-width="1.8" />
    <polygon points="196,41 258,34.5 256,40 194,46.5" fill="#ffffff" />
    <polygon points="263,34 290,31.2 288,36.7 261,39.5" fill="#f43252" />

    <g>
      <!-- 左水晶折光翼 -->
      <polygon
        points="34,164 98,122 132,126 126,184 62,192"
        fill="#06207e"
        fill-opacity=".32"
        transform="translate(6 7)"
      />
      <polygon
        points="34,164 98,122 132,126 126,184 62,192"
        :fill="`url(#${uid}-wing-l)`"
        stroke="#d8feff"
        stroke-opacity=".88"
        stroke-width="1.35"
      />
      <polygon points="34,164 98,122 114,124 72,188 62,192" fill="#ffffff" fill-opacity=".18" />
      <path d="M36 164 98 123h32" stroke="#ffffff" stroke-opacity=".95" stroke-width="1.7" />
      <polygon points="34,164 74,138 72,145 38,167" fill="#ffffff" />
      <path d="M62 156l56-6M56 169l60-6M68 180l46-5" stroke="#e4ffff" stroke-opacity=".52" stroke-width="1" />
      <!-- 左下副棱晶 -->
      <polygon
        points="56,204 118,194 114,212 68,218"
        fill="#2692f6"
        fill-opacity=".46"
        stroke="#d6fdff"
        stroke-opacity=".85"
      />
      <polygon points="56,204 78,200.5 76,206 59,209" fill="#f43252" />

      <!-- 右水晶折光翼 -->
      <polygon
        points="334,132 398,124 426,152 362,194 328,190"
        fill="#06207e"
        fill-opacity=".32"
        transform="translate(7 7)"
      />
      <polygon
        points="334,132 398,124 426,152 362,194 328,190"
        :fill="`url(#${uid}-wing-r)`"
        stroke="#d8feff"
        stroke-opacity=".88"
        stroke-width="1.35"
      />
      <polygon points="356,129 398,124 426,152 384,180" fill="#ffffff" fill-opacity=".18" />
      <path d="M335 132l63-8 27 27" stroke="#ffffff" stroke-opacity=".92" stroke-width="1.7" />
      <polygon points="386,178 426,152 421,147 383,172" fill="#f43252" />
      <path d="M342 146l56-6M340 159l60-6M340 172l46-5" stroke="#e4ffff" stroke-opacity=".52" stroke-width="1" />
      <!-- 右上副棱晶 -->
      <polygon
        points="346,104 392,98 404,112 342,122"
        fill="#2692f6"
        fill-opacity=".46"
        stroke="#d6fdff"
        stroke-opacity=".85"
      />
      <polygon points="380,99.5 392,98 396,103 382,105" fill="#ffffff" />
    </g>

    <!-- 中央星盘宝石蓝水光徽章内腔 -->
    <g transform="translate(230 158) rotate(26) scale(1 .44)">
      <circle r="156" stroke="#aaffff" stroke-width="3" />
      <g class="am-armillary-turn am-amb">
        <circle r="150" stroke="#87f7ff" stroke-dasharray="66 6 4 6" />
        <path d="m-156-10 7 10-7 10-7-10z" fill="#ff3358" />
      </g>
    </g>
    <g transform="translate(230 158) scale(.72) translate(-230 -158)">
      <g class="am-seal-art__medallion">
        <circle cx="236" cy="165" r="102" fill="#061e78" fill-opacity=".46" />
        <circle cx="230" cy="158" r="101" fill="#0e3bb8" :stroke="`url(#${uid}-bezel)`" stroke-width="2.4" />

        <!-- 反向慢转精密游标环 -->
        <g class="am-seal-art__spin am-amb">
          <circle
            class="am-seal-art__dial"
            cx="230"
            cy="158"
            r="92"
            stroke="#dcfeff"
            stroke-opacity=".9"
            stroke-width="2"
            stroke-dasharray="26 9 4 9 10 9"
          />
        </g>

        <circle cx="230" cy="158" r="84" :fill="`url(#${uid}-sanctuary)`" stroke="#9cfaff" stroke-width="1.5" />
        <circle cx="230" cy="158" r="84" :fill="`url(#${uid}-crescent-glow)`" />
        <g stroke="#aafaff" stroke-opacity=".65">
          <polygon :points="lattice(12, 119)" />
          <polygon :points="lattice(3, 116)" />
          <polygon :points="lattice(3, 116, 60)" />
        </g>
        <circle
          cx="230"
          cy="158"
          r="76"
          stroke="#dcfeff"
          stroke-opacity=".38"
          stroke-width="1"
          stroke-dasharray="1.5 5.5"
        />

        <path d="M230 74v8M230 234v8M146 158h8M306 158h8" stroke="#b8fcff" stroke-opacity=".9" stroke-width="1.6" />
        <path d="M230 74v5" stroke="#f43252" stroke-width="2.8" />

        <text
          x="230"
          y="97"
          text-anchor="middle"
          fill="#dcfeff"
          fill-opacity=".88"
          font-size="7.2"
          font-weight="800"
          letter-spacing="2.4"
        >
          AMAMI // ACADEMY
        </text>
        <g transform="translate(230 225)">
          <polygon points="-26,0 -22,-3 -18,0 -22,3" fill="#f43252" />
          <text
            x="4"
            y="2.6"
            text-anchor="middle"
            fill="#dcfeff"
            fill-opacity=".84"
            font-size="6.8"
            font-weight="800"
            letter-spacing="1.8"
          >
            SEAL.01
          </text>
          <polygon points="26,0 30,-3 34,0 30,3" fill="#7ef6ff" />
        </g>

        <g :clip-path="`url(#${uid}-lens-clip)`">
          <polygon points="146,238 182,238 272,72 236,72" :fill="`url(#${uid}-refract)`" opacity=".36" />
          <rect class="am-seal-art__scan am-amb" x="140" y="10" width="180" height="58" :fill="`url(#${uid}-scan)`" />
        </g>
      </g>

      <!-- 核心天海学园校徽（深群青水影 + 水青冷边 + 纯白本体） -->
      <AmamiMark
        x="151"
        y="113"
        width="164"
        height="99"
        style="position: static; width: 164px; height: 99px; color: #061c6e; transform: none; opacity: 0.72"
      />
      <AmamiMark
        x="145.5"
        y="110.5"
        width="164"
        height="99"
        style="position: static; width: 164px; height: 99px; color: #4ceeff; transform: none; opacity: 0.62"
      />
      <AmamiMark
        x="148"
        y="109"
        width="164"
        height="99"
        style="position: static; width: 164px; height: 99px; color: #ffffff; transform: none; opacity: 1"
      />
    </g>
    <g transform="translate(230 158) rotate(26) scale(1 .44)">
      <path d="M-156 0a156 156 0 0 0 312 0" stroke="#d9ffff" stroke-width="4" />
    </g>
    <g transform="translate(230 158) rotate(-33) scale(1 .36)">
      <ellipse rx="177" ry="177" stroke="#7feaff" stroke-width="2" />
      <g class="am-armillary-turn am-armillary-turn--reverse am-amb">
        <circle r="172" stroke="#c2ffff" stroke-dasharray="15 5 3 5" />
        <path d="m177-11 6 11-6 11-6-11z" fill="white" />
        <path d="m-177-11 6 11-6 11-6-11z" fill="#ff3458" />
      </g>
    </g>
    <path
      d="M230 19v24m-7-17h14M230 274v17m-7-9h14M76 158h20m-12-8v16M363 158h22m-11-8v16"
      stroke="#edffff"
      stroke-width="1.6"
    />
    <path d="m230 271 16 16h57l8 11M180 263l-25 27h-39l-8 9" stroke="#9afaff" />
    <g transform="rotate(-15 230 162)">
      <path d="M 34 162 A 196 60 0 0 0 426 162" :stroke="`url(#${uid}-orbit-front)`" stroke-width="2.3" />
      <path d="M 48 162 A 182 52 0 0 0 412 162" stroke="#dcfeff" stroke-opacity=".46" stroke-width="1" />
      <polygon points="362,202 369,207 362,212 355,207" fill="#ffffff" />
      <polygon points="88,196 93,200 88,204 83,200" fill="#7ef6ff" />
    </g>

    <!-- 外围遥测引线标注 -->
    <g stroke="#c4fdff" stroke-opacity=".62" stroke-width="1">
      <path d="M98 70 80 54H36" />
      <path d="M360 246l18 16h46" />
    </g>
    <g fill="#dcfeff" fill-opacity=".9" font-size="7.6" font-weight="800" letter-spacing="1.6">
      <text x="36" y="48">ARC // 01</text>
      <text x="424" y="256" text-anchor="end">CORE // 98.2</text>
    </g>

    <!-- 底部三枚 P3R × BA 斜切铭牌（纯白锋刃 + 电光水青 + 水光琉璃） -->
    <g transform="translate(79 298) skewX(-14)">
      <rect x="4" y="5" width="302" height="23" fill="#061d72" fill-opacity=".46" />

      <rect x="0" y="0" width="102" height="23" fill="#ffffff" />
      <rect x="0" y="0" width="5" height="23" fill="#f43252" />
      <text x="54" y="15" text-anchor="middle" fill="#07195c" font-size="8.6" font-weight="900" letter-spacing="1">
        SCHALE // ARCHIVE
      </text>

      <rect x="108" y="0" width="104" height="23" fill="#1fe5f7" />
      <path d="M108 1.5h104" stroke="#ffffff" stroke-opacity=".9" stroke-width="1.5" />
      <rect x="108" y="20.5" width="104" height="2.5" fill="#0d8fb0" />
      <text x="160" y="15" text-anchor="middle" fill="#07195c" font-size="8.6" font-weight="900" letter-spacing="1">
        SYNC // READY
      </text>

      <rect x="218" y="0" width="84" height="23" fill="#1456dc" fill-opacity=".76" stroke="#b4fbff" stroke-width="1" />
      <text x="260" y="15" text-anchor="middle" fill="#f4fcff" font-size="8.6" font-weight="800" letter-spacing="1">
        VER // 1.99
      </text>
    </g>

    <!-- 锐利四角星芒 -->
    <g fill="#ffffff">
      <path transform="translate(402 58) scale(.92)" d="M0-13 2.3-2.3 13 0 2.3 2.3 0 13-2.3 2.3-13 0-2.3-2.3Z" />
      <path
        transform="translate(44 106) scale(.68)"
        fill="#b4fbff"
        d="M0-13 2.3-2.3 13 0 2.3 2.3 0 13-2.3 2.3-13 0-2.3-2.3Z"
      />
    </g>
    <polygon points="386,214 392,220 386,226 380,220" fill="#9efaff" />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import AmamiMark from '../../vector/AmamiMark.vue';

const uid = `am-seal-${useId()}`;

const SPIRE = '188,42 292,31 308,48 272,276 168,287 152,270';

const CX = 230;
const CY = 158;

function lattice(sides: number, radius: number, offset = 0) {
  return Array.from({ length: sides }, (_, i) => polar(offset + (i * 360) / sides, radius)).join(' ');
}

function polar(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return `${(CX + Math.sin(rad) * radius).toFixed(1)} ${(CY - Math.cos(rad) * radius).toFixed(1)}`;
}

function arcSegment(startDeg: number, endDeg: number, radius: number) {
  return `M ${polar(startDeg, radius)} A ${radius} ${radius} 0 0 1 ${polar(endDeg, radius)}`;
}

const QUADRANTS: Array<[number, number]> = [
  [22, 66],
  [114, 156],
  [204, 246],
  [294, 338],
];

const QUADRANT_ARCS = QUADRANTS.map(([s, e]) => arcSegment(s, e, 146)).join(' ');

const QUADRANT_TICKS = Array.from({ length: 72 }, (_, i) => {
  return `M ${polar(i * 5, i % 6 === 0 ? 132 : 140)} L ${polar(i * 5, 145)}`;
}).join(' ');
</script>

<style scoped>
.am-armillary-turn {
  transform-origin: 0 0;
  animation: am-seal-turn 48s linear infinite;
}
.am-armillary-turn--reverse {
  animation-direction: reverse;
  animation-duration: 34s;
}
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
  animation: am-seal-lock 520ms cubic-bezier(0.23, 1, 0.32, 1) 120ms both;
}

@keyframes am-seal-lock {
  from {
    opacity: 0.25;
    transform: rotate(-54deg) scale(0.95);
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
