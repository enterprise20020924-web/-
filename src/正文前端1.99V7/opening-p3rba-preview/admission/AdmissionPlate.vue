<template>
  <span ref="host" class="am-plate-bg" :data-kind="kind" :data-tone="tone" aria-hidden="true">
    <svg
      class="am-plate-bg__svg"
      :viewBox="`0 0 ${safeWidth} ${safeHeight}`"
      preserveAspectRatio="none"
      focusable="false"
    >
      <defs>
        <clipPath :id="`${uid}-clip`">
          <path :d="geo.outerPath" />
        </clipPath>
        <linearGradient :id="`${uid}-face`" x1="0.06" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stop-color="var(--ap-face-0)" stop-opacity="var(--ap-alpha-0)" />
          <stop offset="52%" stop-color="var(--ap-face-1)" stop-opacity="var(--ap-alpha-1)" />
          <stop offset="100%" stop-color="var(--ap-face-2)" stop-opacity="var(--ap-alpha-2)" />
        </linearGradient>
        <linearGradient :id="`${uid}-rim`" x1="0" y1="0" x2="0.92" y2="1">
          <stop offset="0%" stop-color="var(--ap-rim-0)" />
          <stop offset="52%" stop-color="var(--ap-rim-1)" />
          <stop offset="100%" stop-color="var(--ap-rim-2)" />
        </linearGradient>
        <linearGradient :id="`${uid}-topglow`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ap-top-sheen-color)" stop-opacity="var(--ap-top-sheen-alpha)" />
          <stop offset="48%" stop-color="var(--ap-top-sheen-color)" stop-opacity="var(--ap-top-sheen-mid)" />
          <stop offset="100%" stop-color="var(--ap-top-sheen-color)" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="`${uid}-wellshade`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#020a36" stop-opacity="0.46" />
          <stop offset="55%" stop-color="#020a36" stop-opacity="0.14" />
          <stop offset="100%" stop-color="#020a36" stop-opacity="0" />
        </linearGradient>
        <linearGradient :id="`${uid}-diag`" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stop-color="var(--ap-sheen-color)" stop-opacity="var(--ap-sheen-alpha)" />
          <stop offset="65%" stop-color="var(--ap-sheen-color)" stop-opacity="var(--ap-sheen-mid)" />
          <stop offset="100%" stop-color="var(--ap-sheen-color)" stop-opacity="0" />
        </linearGradient>
        <pattern v-if="tone === 'locked'" :id="`${uid}-hatch`" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="5" height="12" fill="rgba(7, 26, 98, 0.34)" />
        </pattern>
        <pattern v-if="showDots" :id="`${uid}-dots`" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="var(--ap-reticle)" fill-opacity="0.32" />
        </pattern>
        <radialGradient v-if="showDots" :id="`${uid}-dotfade`" cx="0.94" cy="0.12" r="0.58">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
        </radialGradient>
        <mask v-if="showDots" :id="`${uid}-dotmask`">
          <rect :width="safeWidth" :height="safeHeight" :fill="`url(#${uid}-dotfade)`" />
        </mask>
      </defs>

      <!-- 贴合异形切角的几何硬偏影 -->
      <path
        v-if="geo.shadowPath"
        :d="geo.shadowPath"
        class="am-plate-bg__shadow"
        :transform="`translate(${geo.shadowDx} ${geo.shadowDy})`"
      />

      <!-- 键帽底边 3D 立体唇边（tab 专用） -->
      <path v-if="geo.lipPath" :d="geo.lipPath" class="am-plate-bg__lip" />

      <!-- 面板主底面 -->
      <path :d="geo.outerPath" :fill="`url(#${uid}-face)`" />

      <!-- 内部裁切装饰层：水光折射带、锁定斜纹、右上微网点、顶边受光与双色激光脊 -->
      <g :clip-path="`url(#${uid}-clip)`">
        <rect
          v-if="tone === 'locked'"
          :width="safeWidth"
          :height="safeHeight"
          :fill="`url(#${uid}-hatch)`"
        />
        <rect
          v-if="kind === 'well'"
          :width="safeWidth"
          :height="Math.min(safeHeight, 18)"
          :fill="`url(#${uid}-wellshade)`"
        />
        <rect
          v-else
          :width="safeWidth"
          :height="topGlowHeight"
          :fill="`url(#${uid}-topglow)`"
        />
        <path v-if="geo.sheenPath" :d="geo.sheenPath" :fill="`url(#${uid}-diag)`" />
        <rect
          v-if="showDots"
          :x="Math.max(0, safeWidth - 190)"
          y="0"
          width="190"
          :height="Math.min(safeHeight, 120)"
          :fill="`url(#${uid}-dots)`"
          :mask="`url(#${uid}-dotmask)`"
        />
        <path v-if="geo.spinePath" :d="geo.spinePath" :fill="accent || 'var(--ap-spine)'" />
        <path v-if="geo.spineEchoPath" :d="geo.spineEchoPath" class="am-plate-bg__echo" />
        <path v-if="geo.topCyanPath" :d="geo.topCyanPath" :fill="accent || 'var(--ap-top-cyan)'" />
        <path v-if="geo.topRedPath" :d="geo.topRedPath" class="am-plate-bg__top-red" />
      </g>

      <!-- 内衬平行细丝线框（与所有直边和 45° 斜切角严格等距） -->
      <path
        v-if="geo.innerPath"
        :d="geo.innerPath"
        class="am-plate-bg__inlay"
        stroke-width="0.75"
        vector-effect="non-scaling-stroke"
      />

      <!-- 机械 L 形取景角标与微缩条码刻度 -->
      <path
        v-if="geo.reticlePath"
        :d="geo.reticlePath"
        class="am-plate-bg__reticle"
        :stroke="accent || 'var(--ap-reticle)'"
        stroke-width="1.5"
        vector-effect="non-scaling-stroke"
      />
      <path
        v-if="geo.ticksPath"
        :d="geo.ticksPath"
        class="am-plate-bg__ticks"
        stroke-width="1"
        vector-effect="non-scaling-stroke"
      />

      <!-- 100% 闭合抗锯齿矢量外框线（彻底根治斜切角断边与毛刺） -->
      <path
        :d="geo.outerPath"
        fill="none"
        :stroke="`url(#${uid}-rim)`"
        :stroke-width="tone === 'paper' ? 1.5 : kind === 'well' ? 1.05 : 1.25"
        vector-effect="non-scaling-stroke"
      />
    </svg>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../../vector/svg-size-observer';
import {
  buildAdmissionPlateGeometry,
  type AdmissionPlateKind,
  type AdmissionPlateTone,
} from './admission-svg';

const props = withDefaults(
  defineProps<{
    kind?: AdmissionPlateKind;
    tone?: AdmissionPlateTone;
    accent?: string;
    defaultWidth?: number;
    defaultHeight?: number;
  }>(),
  {
    kind: 'panel',
    tone: 'glass',
    accent: '',
    defaultWidth: 360,
    defaultHeight: 112,
  },
);

const host = ref<HTMLElement | null>(null);
const uid = `am-pl-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const { width, height } = observeSvgSize(host, {
  width: props.defaultWidth,
  height: props.defaultHeight,
});

const safeWidth = computed(() => Math.max(36, Math.round(width.value || props.defaultWidth)));
const safeHeight = computed(() => Math.max(24, Math.round(height.value || props.defaultHeight)));
const topGlowHeight = computed(() => Math.round(Math.min(44, Math.max(18, safeHeight.value * 0.56))));
const showDots = computed(() => (props.kind === 'folio' || props.kind === 'panel') && props.tone !== 'well');
const geo = computed(() => buildAdmissionPlateGeometry(safeWidth.value, safeHeight.value, props.kind));
</script>

<style scoped lang="scss">
.am-plate-bg {
  /* 默认水光宝石蓝装甲底色与闭合冰青棱边（适度加深底色明度以托起纯白重黑文字反差） */
  --ap-face-0: #1b69de;
  --ap-face-1: #0e3fb2;
  --ap-face-2: #08237e;
  --ap-alpha-0: 0.84;
  --ap-alpha-1: 0.91;
  --ap-alpha-2: 0.96;
  --ap-rim-0: #ebfeff;
  --ap-rim-1: #7cf6ff;
  --ap-rim-2: rgba(138, 228, 255, 0.72);
  --ap-inlay: rgba(196, 252, 255, 0.24);
  --ap-sheen-color: #dcfeff;
  --ap-sheen-alpha: 0.11;
  --ap-sheen-mid: 0.04;
  --ap-top-sheen-color: #ffffff;
  --ap-top-sheen-alpha: 0.14;
  --ap-top-sheen-mid: 0.04;
  --ap-spine: var(--am-cyan);
  --ap-top-cyan: var(--am-cyan);
  --ap-top-red: var(--am-red);
  --ap-reticle: #9efaff;
  --ap-ticks: rgba(186, 248, 255, 0.45);
  --ap-shadow: rgba(4, 18, 82, 0.54);
  --ap-lip: rgba(4, 18, 86, 0.88);

  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;

  &[data-tone='raised'] {
    --ap-face-0: #2580ee;
    --ap-face-1: #134ecc;
    --ap-face-2: #0b2c98;
    --ap-alpha-0: 0.88;
    --ap-alpha-1: 0.93;
    --ap-alpha-2: 0.97;
    --ap-rim-0: #ffffff;
    --ap-rim-1: #9efaff;
    --ap-rim-2: rgba(164, 244, 255, 0.84);
    --ap-inlay: rgba(224, 254, 255, 0.3);
    --ap-sheen-alpha: 0.14;
    --ap-sheen-mid: 0.05;
    --ap-top-sheen-alpha: 0.17;
    --ap-top-sheen-mid: 0.05;
    --ap-spine: #ffffff;
    --ap-shadow: rgba(31, 229, 247, 0.36);
  }

  &[data-tone='paper'] {
    --ap-face-0: #ffffff;
    --ap-face-1: #f7fbff;
    --ap-face-2: #ecf4ff;
    --ap-alpha-0: 1;
    --ap-alpha-1: 1;
    --ap-alpha-2: 1;
    --ap-rim-0: #1644e8;
    --ap-rim-1: #1e62f0;
    --ap-rim-2: #0f38c2;
    --ap-inlay: rgba(22, 68, 232, 0.16);
    --ap-sheen-color: #1fe5f7;
    --ap-sheen-alpha: 0.13;
    --ap-sheen-mid: 0.05;
    --ap-top-sheen-color: #ffffff;
    --ap-top-sheen-alpha: 0.55;
    --ap-top-sheen-mid: 0.18;
    --ap-spine: var(--am-red);
    --ap-top-cyan: var(--am-red);
    --ap-reticle: #1644e8;
    --ap-ticks: rgba(22, 68, 232, 0.36);
    --ap-shadow: rgba(31, 229, 247, 0.8);
    --ap-lip: var(--am-cyan);
  }

  &[data-tone='well'] {
    --ap-face-0: #05165e;
    --ap-face-1: #071e76;
    --ap-face-2: #0a278f;
    --ap-alpha-0: 0.88;
    --ap-alpha-1: 0.84;
    --ap-alpha-2: 0.8;
    --ap-rim-0: rgba(138, 230, 255, 0.56);
    --ap-rim-1: rgba(164, 240, 255, 0.44);
    --ap-rim-2: rgba(214, 252, 255, 0.68);
    --ap-sheen-alpha: 0.05;
    --ap-sheen-mid: 0.02;
    --ap-spine: rgba(31, 229, 247, 0.78);
    --ap-top-cyan: rgba(176, 250, 255, 0.5);
    --ap-reticle: rgba(164, 244, 255, 0.58);
    --ap-ticks: rgba(164, 244, 255, 0.34);
  }

  &[data-tone='locked'] {
    --ap-face-0: #113b9e;
    --ap-face-1: #0c2b7c;
    --ap-face-2: #081e62;
    --ap-alpha-0: 0.72;
    --ap-alpha-1: 0.8;
    --ap-alpha-2: 0.86;
    --ap-rim-0: rgba(156, 224, 255, 0.54);
    --ap-rim-1: rgba(126, 198, 246, 0.44);
    --ap-rim-2: rgba(112, 184, 238, 0.38);
    --ap-inlay: rgba(176, 236, 255, 0.16);
    --ap-spine: rgba(148, 216, 255, 0.55);
    --ap-reticle: rgba(156, 224, 255, 0.44);
  }

  &[data-tone='ok'] {
    --ap-spine: var(--am-green);
    --ap-top-cyan: var(--am-green);
    --ap-rim-0: #dcfff0;
    --ap-rim-1: #5bf0b2;
  }

  &[data-tone='warn'] {
    --ap-face-0: #5a1c68;
    --ap-face-1: #3b145c;
    --ap-face-2: #241052;
    --ap-spine: var(--am-red);
    --ap-top-cyan: var(--am-red);
    --ap-rim-0: #ffd4de;
    --ap-rim-1: #ff7a96;
    --ap-rim-2: rgba(244, 50, 82, 0.65);
    --ap-reticle: #ff8ea6;
  }
}

.am-plate-bg__svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.am-plate-bg__shadow {
  fill: var(--ap-shadow);
}

.am-plate-bg__lip {
  fill: var(--ap-lip);
}

.am-plate-bg__echo {
  fill: #e4feff;
  opacity: 0.55;
}

.am-plate-bg__top-red {
  fill: var(--ap-top-red);
}

.am-plate-bg__inlay {
  fill: none;
  stroke: var(--ap-inlay);
}

.am-plate-bg__reticle {
  fill: none;
}

.am-plate-bg__ticks {
  fill: none;
  stroke: var(--ap-ticks);
}
</style>
