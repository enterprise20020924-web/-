<template>
  <svg
    ref="surface"
    class="bp-schale-plate"
    :class="['is-' + variant, 'is-' + shape, { 'is-active': active }]"
    :viewBox="`0 0 ${width} ${height}`"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient :id="`${uid}-face`" x1="0%" y1="0%" x2="16%" y2="100%">
        <stop stop-color="var(--schale-top)" />
        <stop offset=".54" stop-color="var(--schale-mid)" />
        <stop offset="1" stop-color="var(--schale-bottom)" />
      </linearGradient>
      <linearGradient :id="`${uid}-glass`" x1="0%" y1="0%" x2="25%" y2="100%">
        <stop stop-color="var(--schale-glass)" />
        <stop offset="1" stop-color="var(--schale-glass)" stop-opacity=".12" />
      </linearGradient>
      <clipPath :id="`${uid}-clip`"><path :d="outline" /></clipPath>
    </defs>

    <g :transform="`translate(${lean} 0) skewX(-6)`">
      <path class="bp-schale-key-base" :d="outline" transform="translate(0 2.8)" fill="var(--schale-base)" />
      <path :d="outline" :fill="`url(#${uid}-face)`" />
      <g :clip-path="`url(#${uid}-clip)`">
        <path :d="reflection" :fill="`url(#${uid}-glass)`" />
        <path
          :d="`M${radius + 2} 2.5 H${right - radius - 2}`"
          fill="none" stroke="var(--schale-mirror)" stroke-linecap="round" vector-effect="non-scaling-stroke"
        />
        <path
          :d="`M${radius + 2} ${bottom - 1.4} H${right - radius - 1}`"
          fill="none" stroke="var(--schale-base)" stroke-opacity=".35" stroke-width=".7" vector-effect="non-scaling-stroke"
        />
        <path
          v-if="variant === 'sky-steel'"
          :d="`M4.3 ${radius + 1} V${bottom - radius}`"
          fill="none" stroke="var(--schale-mark)" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"
        />
        <path
          v-if="shape === 'dock'"
          :d="`M8 ${bottom - 3} l2 -2 m2 2 2 -2 m2 2 2 -2`"
          fill="none" stroke="var(--schale-rim)" stroke-width=".8" vector-effect="non-scaling-stroke"
        />
      </g>
      <path :d="outline" fill="none" stroke="var(--schale-rim)" stroke-width="1" vector-effect="non-scaling-stroke" />
      <g :transform="`translate(${right - radius - 1} 4)`" fill="var(--schale-mark)">
        <path v-if="variant === 'arona'" d="M-2.7 0 -2 2.1.1 2.8-2 3.5-2.7 5.6-3.4 3.5-5.5 2.8-3.4 2.1Z" />
        <path v-else-if="variant === 'gold-standby'" d="M-9 0H0L-2.6 3.6H-11Z" />
        <path v-else d="M-5.8 0H0L-2 2.5H-7.8Z" />
        <circle v-if="variant !== 'gold-standby'" cx="-10.2" cy="1.3" r=".85" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';

const props = withDefaults(defineProps<{
  variant?: 'steel' | 'sky-steel' | 'azure' | 'gold' | 'gold-standby' | 'arona' | 'crimson';
  shape?: 'keycap' | 'dock' | 'pill';
  active?: boolean;
}>(), { variant: 'steel', shape: 'keycap', active: false });

const uid = `bp-schale-${useId()}`;
const surface = ref<SVGSVGElement | null>(null);
const { width, height } = observeSvgSize(surface, { width: 96, height: 34 });
const bottom = computed(() => height.value - 4);
// 在实际像素坐标里倾斜，长轨道和短徽标的侧面保持同一角度。
const lean = computed(() => bottom.value * Math.tan(Math.PI / 30));
const right = computed(() => width.value - lean.value - 1);
const radius = computed(() => ({ dock: 7, keycap: 5, pill: 3.5 })[props.shape]);
const outline = computed(() => {
  const r = radius.value;
  const x = right.value;
  const y = bottom.value;
  return `M${1 + r} 1 H${x - r} Q${x} 1 ${x} ${1 + r} V${y - r} Q${x} ${y} ${x - r} ${y}
    H${1 + r} Q1 ${y} 1 ${y - r} V${1 + r} Q1 1 ${1 + r} 1Z`;
});
const reflection = computed(() => {
  const x = right.value * 0.64;
  const band = right.value * 0.18;
  const shift = height.value * 0.64;
  return `M${x} 0 h${band} l${-shift} ${height.value} h${-band}Z
    M${x + band + 3} 0 h3 l${-shift} ${height.value} h-3Z`;
});
</script>

<style>
.bp-schale-plate {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.bp-schale-plate.is-active {
  filter: drop-shadow(0 0 2px color-mix(in srgb, var(--schale-mark) 55%, transparent));
}

/* 同一色板也供键面上的文字和图标取色。 */
:where(.bp-schale-plate, .bp-schale-control) {
  --schale-top: #e3f2ff;
  --schale-mid: #c9e5fd;
  --schale-bottom: #b8dcfa;
  --schale-base: #6fa4d6;
  --schale-rim: #5292d1;
  --schale-mark: #1dc8ff;
  --schale-glass: rgba(255, 255, 255, .48);
  --schale-mirror: #f4fdff;
  --schale-ink: #0e2d62;
  --schale-icon: #0a6ce2;
}
:where(.bp-schale-plate.is-sky-steel, .bp-schale-control:has(> .bp-schale-plate.is-sky-steel)) {
  --schale-top: #cbe7ff;
  --schale-mid: #b4dcfc;
  --schale-bottom: #9fd1fa;
  --schale-base: #4e90d2;
  --schale-rim: #3f88d4;
  --schale-mark: #1ce0ff;
  --schale-ink: #0b2b60;
}
:where(.bp-schale-plate.is-azure, .bp-schale-control:has(> .bp-schale-plate.is-azure)) {
  --schale-top: #1570e0;
  --schale-mid: #0d56c4;
  --schale-bottom: #0840a0;
  --schale-base: #05286e;
  --schale-rim: #64d2ff;
  --schale-mark: #8ef6ff;
  --schale-glass: rgba(186, 242, 255, .26);
  --schale-ink: #f4faff;
  --schale-icon: #f4faff;
}
:where(.bp-schale-plate.is-gold, .bp-schale-control:has(> .bp-schale-plate.is-gold)) {
  --schale-top: #fff275;
  --schale-mid: #ffdd2b;
  --schale-bottom: #ffc610;
  --schale-base: #c88900;
  --schale-rim: #df9e00;
  --schale-mark: #ff9800;
  --schale-mirror: #fffbd2;
  --schale-ink: #12264d;
  --schale-icon: #12264d;
}
:where(.bp-schale-plate.is-gold-standby, .bp-schale-control:has(> .bp-schale-plate.is-gold-standby)) {
  --schale-top: #d6ecff;
  --schale-mid: #c5e4fc;
  --schale-bottom: #b6dcfa;
  --schale-base: #74a8d8;
  --schale-rim: #5294d4;
  --schale-mark: #ffce26;
  --schale-ink: #275084;
  --schale-icon: #275084;
}
:where(.bp-schale-plate.is-arona, .bp-schale-control:has(> .bp-schale-plate.is-arona)) {
  --schale-top: #ccf4ff;
  --schale-mid: #afe9ff;
  --schale-bottom: #96dfff;
  --schale-base: #2f98dc;
  --schale-rim: #24b0f6;
  --schale-mark: #ff74a8;
  --schale-glass: rgba(211, 255, 252, .72);
  --schale-ink: #0a326e;
  --schale-icon: #167fb7;
}
:where(.bp-schale-plate.is-crimson, .bp-schale-control:has(> .bp-schale-plate.is-crimson)) {
  --schale-top: #e83566;
  --schale-mid: #cf1f50;
  --schale-bottom: #b61643;
  --schale-base: #7c0d2e;
  --schale-rim: #ff9eb8;
  --schale-mark: #ffcada;
  --schale-glass: rgba(255, 224, 234, .28);
  --schale-ink: #fff7fa;
  --schale-icon: #fff7fa;
}

:where(.bp-fs-workspace.is-midnight-ui, .is-midnight) :where(.bp-schale-plate, .bp-schale-control) {
  --schale-top: #1b376c;
  --schale-mid: #172e5c;
  --schale-bottom: #12264e;
  --schale-base: #081330;
  --schale-rim: #46b4f0;
  --schale-mark: #54d6ff;
  --schale-glass: rgba(154, 215, 252, .18);
  --schale-mirror: #6796c5;
  --schale-ink: #deeeff;
  --schale-icon: #8edcff;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-sky-steel, .bp-schale-control:has(> .bp-schale-plate.is-sky-steel)) {
  --schale-top: #254e80;
  --schale-mid: #1c3d6b;
  --schale-bottom: #173158;
  --schale-base: #0c1d3f;
  --schale-rim: #4e9dcf;
  --schale-mark: #32ddf8;
  --schale-ink: #d5ecff;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-azure, .bp-schale-control:has(> .bp-schale-plate.is-azure)) {
  --schale-top: #1b68a3;
  --schale-mid: #154d8e;
  --schale-bottom: #123670;
  --schale-base: #091d49;
  --schale-rim: #53c9ff;
  --schale-mark: #84f1ff;
  --schale-ink: #edf9ff;
  --schale-icon: #edf9ff;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-gold, .bp-schale-control:has(> .bp-schale-plate.is-gold)) {
  --schale-top: #8c641f;
  --schale-mid: #69491d;
  --schale-bottom: #48351e;
  --schale-base: #282136;
  --schale-rim: #ddac47;
  --schale-mark: #ffce56;
  --schale-glass: rgba(255, 215, 135, .24);
  --schale-mirror: #ddc27a;
  --schale-ink: #fff2b6;
  --schale-icon: #fff2b6;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-gold-standby, .bp-schale-control:has(> .bp-schale-plate.is-gold-standby)) {
  --schale-top: #253f64;
  --schale-mid: #1d3455;
  --schale-bottom: #182c49;
  --schale-base: #101c35;
  --schale-rim: #568ab6;
  --schale-mark: #ffce26;
  --schale-ink: #bcd8ef;
  --schale-icon: #bcd8ef;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-arona, .bp-schale-control:has(> .bp-schale-plate.is-arona)) {
  --schale-top: #205374;
  --schale-mid: #164461;
  --schale-bottom: #143450;
  --schale-base: #0c213d;
  --schale-rim: #44bcd7;
  --schale-mark: #ff86b3;
  --schale-glass: rgba(131, 251, 244, .23);
  --schale-ink: #c3f4ff;
  --schale-icon: #8de6ff;
}
:where(.bp-fs-workspace.is-midnight-ui, .is-midnight)
  :where(.bp-schale-plate.is-crimson, .bp-schale-control:has(> .bp-schale-plate.is-crimson)) {
  --schale-top: #983855;
  --schale-mid: #792b4a;
  --schale-bottom: #57203f;
  --schale-base: #321c32;
  --schale-rim: #e78aa9;
  --schale-mark: #ffabc4;
  --schale-mirror: #d693ab;
  --schale-ink: #ffedf5;
  --schale-icon: #ffedf5;
}
</style>
