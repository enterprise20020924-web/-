<template>
  <div class="am-scene-wrap" aria-hidden="true">
    <!-- 远景深海层：晴空水青至皇家蔚蓝海层，植入贯穿全屏的 P3R 大斜角结构主轴 -->
    <svg class="am-scene" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
      <defs>
        <linearGradient :id="`${uid}-ocean`" x1="0.28" y1="0" x2="0.72" y2="1">
          <stop offset="0" stop-color="#1d8ef9" />
          <stop offset="0.38" stop-color="#135fe8" />
          <stop offset="0.76" stop-color="#0c3ac2" />
          <stop offset="1" stop-color="#072282" />
        </linearGradient>
        <radialGradient :id="`${uid}-sun`" cx="0.24" cy="0.02" r="0.74">
          <stop offset="0" stop-color="#d4feff" stop-opacity=".5" />
          <stop offset="0.42" stop-color="#2eeaff" stop-opacity=".24" />
          <stop offset="1" stop-color="#135fe8" stop-opacity="0" />
        </radialGradient>
        <radialGradient :id="`${uid}-sun2`" cx="0.84" cy="0.08" r="0.56">
          <stop offset="0" stop-color="#9efaff" stop-opacity=".34" />
          <stop offset="1" stop-color="#135fe8" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="`${uid}-spine`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#9cfaff" stop-opacity=".22" />
          <stop offset="0.52" stop-color="#1fe5f7" stop-opacity=".1" />
          <stop offset="1" stop-color="#082486" stop-opacity=".34" />
        </linearGradient>
        <pattern :id="`${uid}-dots`" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-16)">
          <circle cx="3" cy="3" r="1.25" fill="#c4feff" />
        </pattern>
        <linearGradient :id="`${uid}-fadegrad`" x1="0" y1="0" x2="0.86" y2="0.86">
          <stop offset="0" stop-color="#fff" stop-opacity="1" />
          <stop offset=".5" stop-color="#fff" stop-opacity=".38" />
          <stop offset="1" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <mask :id="`${uid}-fade`">
          <rect width="1440" height="900" :fill="`url(#${uid}-fadegrad)`" />
        </mask>
      </defs>

      <rect width="1440" height="900" :fill="`url(#${uid}-ocean)`" />
      <rect width="1440" height="900" :fill="`url(#${uid}-sun)`" />
      <rect width="1440" height="900" :fill="`url(#${uid}-sun2)`" />

      <!-- 贯穿全屏的 P3R 大斜角结构水光巨刃（不设红线，避免与前景红色尾翼产生视觉穿插打架） -->
      <g class="am-scene__spine" :style="{ transform: `translateX(${spineShift}px)` }">
        <polygon points="620,0 1040,0 710,900 290,900" :fill="`url(#${uid}-spine)`" />
        <path d="M620 0 290 900" stroke="#dcfeff" stroke-opacity=".42" stroke-width="1.8" />
        <path d="M634 0 304 900" stroke="#7ef6ff" stroke-opacity=".28" stroke-width="2.5" />
        <path d="M1040 0 710 900" stroke="#7ef6ff" stroke-opacity=".3" stroke-width="1.5" stroke-dasharray="16 8" />
      </g>

      <polygon points="940,0 1440,0 1440,540 620,0" fill="#8ef8ff" fill-opacity=".08" />
      <polygon points="0,900 0,500 540,900" fill="#061b6e" fill-opacity=".34" />
      <path d="M-240 660 1680 90v120L-240 780z" fill="#6ef4ff" fill-opacity=".07" />
      <path d="M-240 390 1680 -118v4L-240 394z" fill="#dcfeff" fill-opacity=".2" />

      <g :mask="`url(#${uid}-fade)`">
        <rect width="1440" height="900" :fill="`url(#${uid}-dots)`" opacity=".16" />
      </g>
    </svg>

    <!-- 顶部海面焦散、丁达尔斜光束与跨层超采样章节大字背板 -->
    <svg class="am-scene__stage" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMin slice" focusable="false">
      <defs>
        <linearGradient :id="`${uid}-ray`" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0" stop-color="#e8ffff" stop-opacity=".4" />
          <stop offset="0.45" stop-color="#48eeff" stop-opacity=".16" />
          <stop offset="1" stop-color="#1fe5f7" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="`${uid}-caustic`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ecffff" stop-opacity=".44" />
          <stop offset="0.52" stop-color="#6ef6ff" stop-opacity=".18" />
          <stop offset="1" stop-color="#1fe5f7" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="`${uid}-wing`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#0b32a8" stop-opacity=".38" />
          <stop offset="1" stop-color="#061d74" stop-opacity=".54" />
        </linearGradient>
      </defs>

      <!-- 右侧什亭档案夹托底折面 -->
      <path d="M1080 0h360v820H850z" :fill="`url(#${uid}-wing)`" />
      <path d="M1080 0 850 820" stroke="#b0faff" stroke-opacity=".5" stroke-width="1.8" />

      <!-- 双相海面折线焦散 -->
      <g class="am-scene__caustic-a am-amb" :stroke="`url(#${uid}-caustic)`" fill="none">
        <path
          d="M-120 26 L60 8 L210 38 L390 12 L560 44 L740 14 L920 40 L1110 10 L1290 36 L1560 12"
          stroke-width="2.4"
        />
        <path
          d="M-80 68 L110 42 L280 82 L470 48 L650 86 L830 50 L1020 84 L1210 46 L1390 78 L1580 50"
          stroke-width="1.6"
        />
        <polygon points="110,42 210,38 280,82 174,94" fill="#d8feff" fill-opacity=".11" stroke="none" />
        <polygon points="740,14 920,40 830,50 710,34" fill="#d8feff" fill-opacity=".13" stroke="none" />
      </g>

      <g class="am-scene__caustic-b am-amb" :stroke="`url(#${uid}-caustic)`" fill="none">
        <path
          d="M-140 46 L40 22 L230 54 L420 24 L610 58 L790 26 L980 56 L1170 22 L1360 52 L1580 24"
          stroke-width="1.5"
        />
      </g>

      <polygon points="140,-10 330,-10 510,560 200,560" :fill="`url(#${uid}-ray)`" />
      <polygon points="520,-10 640,-10 810,520 620,520" :fill="`url(#${uid}-ray)`" opacity=".76" />
      <polygon points="880,-10 1050,-10 1220,580 960,580" :fill="`url(#${uid}-ray)`" opacity=".88" />

      <!-- 呼应什亭光环与天海星轨的斜置双环 -->
      <g transform="translate(1030 210) rotate(-14)">
        <ellipse rx="320" ry="96" fill="none" stroke="#c4feff" stroke-opacity=".22" stroke-width="1.6" />
        <ellipse rx="276" ry="78" fill="none" stroke="#1fe5f7" stroke-opacity=".18" stroke-dasharray="18 9 3 9" />
      </g>

      <!-- 切入背景海面的巨幅 P3R 动态章节大字与序号（替代老版呆板的步骤标题横条框） -->
      <g transform="rotate(-8 540 220)">
        <text
          x="36"
          y="238"
          font-size="168"
          font-weight="900"
          font-style="italic"
          fill="#c4feff"
          fill-opacity=".065"
          stroke="#dcfeff"
          stroke-opacity=".2"
          stroke-width="1.5"
          letter-spacing="6"
        >
          {{ stepCode }}
        </text>
        <text
          x="972"
          y="310"
          text-anchor="end"
          font-size="250"
          font-weight="900"
          font-style="italic"
          fill="none"
          stroke="#b8fcff"
          stroke-opacity=".2"
          stroke-width="2"
        >
          {{ stepNum }}
        </text>
      </g>
    </svg>

    <div class="am-scene__mid">
      <span class="am-scene__beam am-amb"></span>
      <span class="am-scene__beam am-scene__beam--thin am-amb"></span>
      <span class="am-scene__beam am-scene__beam--red am-amb"></span>
    </div>

    <div class="am-scene__near">
      <svg class="am-scene__ring am-amb" viewBox="0 0 200 200" fill="none">
        <circle cx="100" cy="100" r="96" stroke="#9efaff" stroke-opacity=".4" stroke-dasharray="2 6" />
        <circle cx="100" cy="100" r="78" stroke="#dcfeff" stroke-opacity=".46" stroke-dasharray="40 10 4 10" stroke-width="1.4" />
        <path d="M100 0v14M100 186v14M0 100h14M186 100h14" stroke="#b0faff" stroke-opacity=".75" stroke-width="1.6" />
        <path d="M100 4v8" stroke="#f43252" stroke-width="3" />
      </svg>
      <i
        v-for="star in stars"
        :key="star.id"
        class="am-scene__star am-amb"
        :class="{ 'is-cyan': star.cyan }"
        :style="{ left: star.left, top: star.top, '--am-s': star.scale, animationDelay: star.delay }"
      ></i>
    </div>

    <div class="am-scene__bubbles">
      <i
        v-for="bubble in bubbles"
        :key="bubble.id"
        class="am-amb"
        :style="{
          left: bubble.left,
          top: bubble.top,
          width: bubble.size,
          height: bubble.size,
          animationDuration: bubble.duration,
          animationDelay: bubble.delay,
        }"
      ></i>
    </div>

    <div class="am-scene__spot"></div>
  </div>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    stepCode?: string;
    stepNum?: string;
    stepIndex?: number;
  }>(),
  {
    stepCode: 'GUIDE',
    stepNum: '01',
    stepIndex: 1,
  },
);

const uid = `am-scene-${useId()}`;
const spineShift = computed(() => (props.stepIndex - 1) * -38);

const stars = [
  { id: 0, left: '91.5%', top: '170px', scale: 0.9, delay: '0s', cyan: false },
  { id: 1, left: '47%', top: '190px', scale: 0.52, delay: '1.4s', cyan: true },
  { id: 2, left: '7%', top: '760px', scale: 0.66, delay: '2.6s', cyan: true },
  { id: 3, left: '71%', top: '560px', scale: 0.68, delay: '0.8s', cyan: true },
  { id: 4, left: '28%', top: '660px', scale: 0.48, delay: '2s', cyan: false },
];

const bubbles = Array.from({ length: 18 }, (_, index) => ({
  id: index,
  left: `${4 + ((index * 53) % 92)}%`,
  top: `${140 + ((index * 157) % 860)}px`,
  size: `${5 + (index % 4) * 3}px`,
  duration: `${10 + (index % 5) * 2.4}s`,
  delay: `${-((index * 1.9) % 13)}s`,
}));
</script>

<style scoped lang="scss">
.am-scene-wrap {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.am-scene {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: translate3d(calc(var(--am-px, 0) * -6px), calc(var(--am-py, 0) * -4px), 0) scale(1.02);
  transition: transform 0.3s ease-out;
}

.am-scene__spine {
  transition: transform 420ms var(--am-ease-out);
}

.am-scene__stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: min(100%, 820px);
  transform: translate3d(calc(var(--am-px, 0) * -10px), calc(var(--am-py, 0) * -6px), 0) scale(1.02);
  transition: transform 0.25s ease-out;
}

.am-scene__caustic-a {
  animation: am-caustic-drift-a 19s ease-in-out infinite alternate;
}

.am-scene__caustic-b {
  animation: am-caustic-drift-b 26s ease-in-out infinite alternate;
}

@keyframes am-caustic-drift-a {
  from {
    transform: translate3d(-24px, 0, 0);
  }
  to {
    transform: translate3d(28px, 6px, 0);
  }
}

@keyframes am-caustic-drift-b {
  from {
    transform: translate3d(26px, 4px, 0);
  }
  to {
    transform: translate3d(-22px, -3px, 0);
  }
}

.am-scene__mid {
  position: absolute;
  inset: -10%;
  transform: translate3d(calc(var(--am-px, 0) * -14px), calc(var(--am-py, 0) * -9px), 0);
  transition: transform 0.25s ease-out;
}

.am-scene__beam {
  position: absolute;
  top: -20%;
  bottom: -20%;
  left: 30%;
  width: 160px;
  background: linear-gradient(90deg, transparent, rgba(176, 250, 255, 0.14) 50%, transparent);
  transform: skewX(-22deg);
  animation: am-beam-drift 15s ease-in-out infinite alternate;
}

.am-scene__beam--thin {
  left: 64%;
  width: 64px;
  background: linear-gradient(90deg, transparent, rgba(224, 254, 255, 0.2) 50%, transparent);
  animation-duration: 19s;
  animation-direction: alternate-reverse;
}

.am-scene__beam--red {
  left: 80%;
  width: 3px;
  background: linear-gradient(180deg, transparent, rgba(244, 50, 82, 0.42) 38%, transparent 82%);
  animation-duration: 22s;
}

@keyframes am-beam-drift {
  from {
    transform: translateX(-80px) skewX(-22deg);
  }
  to {
    transform: translateX(90px) skewX(-22deg);
  }
}

.am-scene__near {
  position: absolute;
  inset: 0;
  transform: translate3d(calc(var(--am-px, 0) * -22px), calc(var(--am-py, 0) * -14px), 0);
  transition: transform 0.2s ease-out;
}

.am-scene__ring {
  position: absolute;
  top: -46px;
  right: -46px;
  width: 248px;
  height: 248px;
  opacity: 0.72;
  animation: am-ring-turn 52s linear infinite;
}

@keyframes am-ring-turn {
  to {
    transform: rotate(360deg);
  }
}

.am-scene__star {
  position: absolute;
  width: 22px;
  height: 22px;
  background: #ffffff;
  clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%);
  transform: scale(var(--am-s, 1));
  animation: am-star-pulse 4.4s ease-in-out infinite;

  &.is-cyan {
    background: var(--am-cyan-2);
  }
}

@keyframes am-star-pulse {
  0%,
  100% {
    opacity: 0.34;
    transform: scale(calc(var(--am-s, 1) * 0.84));
  }
  50% {
    opacity: 0.92;
    transform: scale(calc(var(--am-s, 1) * 1.12));
  }
}

.am-scene__bubbles {
  position: absolute;
  inset: 0;

  i {
    position: absolute;
    border-radius: 50%;
    border: 1px solid rgba(214, 252, 255, 0.62);
    background: radial-gradient(
      circle at 32% 30%,
      rgba(255, 255, 255, 0.75) 0 18%,
      rgba(164, 248, 255, 0.14) 58%,
      transparent 100%
    );
    opacity: 0;
    animation: am-bubble-rise 12s linear infinite;
  }
}

@keyframes am-bubble-rise {
  0% {
    opacity: 0;
    transform: translate3d(0, 26px, 0) scale(0.75);
  }
  20%,
  75% {
    opacity: 0.68;
  }
  100% {
    opacity: 0;
    transform: translate3d(12px, -135px, 0) scale(1.08);
  }
}

.am-scene__spot {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    480px circle at var(--am-spot-x, 32%) var(--am-spot-y, 18%),
    rgba(182, 252, 255, 0.16),
    transparent 68%
  );
}

:global(.am-root[data-motion='reduced']) {
  .am-scene,
  .am-scene__spine,
  .am-scene__stage,
  .am-scene__mid,
  .am-scene__near {
    transform: none;
    transition: none;
  }

  .am-scene__spot {
    display: none;
  }
}
</style>
