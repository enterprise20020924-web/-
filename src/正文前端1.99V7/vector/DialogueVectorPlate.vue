<template>
  <svg
    v-if="variant === 'stage-panel'"
    ref="surface"
    class="bp-dv-plate is-stage-panel"
    :viewBox="`0 0 ${sg.w} ${sg.h}`"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <g :transform="`translate(${sg.s} ${sg.s})`">
      <path class="bp-dv-panel-back" :d="sg.b" />
      <path class="bp-dv-panel-hatch" :d="sg.z" :fill="`url(#${cyanHatch.id})`" />
    </g>
    <path class="bp-dv-panel-fill" :d="sg.b" :fill="`url(#${panelBg.id})`" />
    <path class="bp-dv-panel-sheen-a" :d="sg.sa" />
    <path class="bp-dv-panel-sheen-b" :d="sg.sb" />
    <path class="bp-dv-panel-bar" :d="sg.lb" />
    <path class="bp-dv-panel-top" :d="sg.te" />
    <path class="bp-dv-panel-top-accent" :d="sg.ta" />
    <path class="bp-dv-panel-rim" :d="sg.b" />
    <path class="bp-dv-panel-wedge" :d="sg.wg" />
  </svg>

  <svg
    v-else-if="variant === 'speaker'"
    ref="surface"
    class="bp-dv-plate is-speaker"
    :class="{ 'is-active': active }"
    :viewBox="`0 0 ${kg.w} ${kg.h}`"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path class="bp-dv-shadow" :d="kg.sh" />
    <path class="bp-dv-surface" :d="kg.b" fill="var(--dv-bg-1, #09185a)" />
    <path class="bp-dv-sheen" :d="kg.sn" :fill="`url(#${sheen.id})`" />
    <path class="bp-dv-glint" :d="kg.g" />
    <path class="bp-dv-bar" :d="kg.br" />
    <path class="bp-dv-slash" :d="kg.sl" />
    <path class="bp-dv-rim" :d="kg.b" />
  </svg>

  <svg
    v-else
    ref="surface"
    class="bp-dv-plate"
    :class="[`is-${variant}`, { 'is-active': active }]"
    :viewBox="spec.viewBox"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path v-if="spec.shadow" class="bp-dv-shadow" :d="spec.shadow" />
    <path class="bp-dv-surface" :d="spec.body" fill="var(--dv-bg-1, #09185a)" />
    <path class="bp-dv-sheen" :d="spec.sheen" :fill="`url(#${sheen.id})`" />
    <path class="bp-dv-glint" :d="spec.glint" />
    <path v-if="spec.bar" class="bp-dv-bar" :d="spec.bar" />
    <path v-if="spec.notch" class="bp-dv-notch" :d="spec.notch" />
    <path v-if="spec.rail" class="bp-dv-rail" :d="spec.rail" />
    <path class="bp-dv-rim" :d="spec.body" />
  </svg>
</template>

<script lang="ts">
const sheen = {
  id: 'bp-dv-shared-sheen',
  markup:
    '<linearGradient x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff" stop-opacity=".34"/><stop offset="52%" stop-color="#fff" stop-opacity=".02"/><stop offset="100%" stop-color="#24e2f8" stop-opacity=".18"/></linearGradient>',
};

const panelBg = {
  id: 'bp-dv-panel-bg',
  markup:
    '<linearGradient x1="0" y1="0" x2=".96" y2="1"><stop offset="0%" stop-color="#0b1d68" stop-opacity=".93"/><stop offset="54%" stop-color="#071248" stop-opacity=".96"/><stop offset="100%" stop-color="#0c2072" stop-opacity=".94"/></linearGradient>',
};

const cyanHatch = {
  id: 'bp-dv-cyan-hatch',
  markup:
    '<pattern width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="skewX(-12)"><line x1="0" y1="0" x2="0" y2="8" stroke="#24e2f8" stroke-width="2" stroke-opacity=".72"/></pattern>',
};

export type DialoguePlateVariant =
  | 'stage-panel'
  | 'speaker'
  | 'affiliation'
  | 'chip'
  | 'prev'
  | 'counter'
  | 'next'
  | 'restart';

interface PlateSpec {
  viewBox: string;
  body: string;
  shadow?: string;
  sheen: string;
  glint: string;
  bar?: string;
  notch?: string;
  rail?: string;
}

const nextPlate: PlateSpec = {
  viewBox: '0 0 112 34',
  shadow: 'M11.5 4H112L104.5 34H4Z',
  body: 'M9 1.5H109.5L102 31.5H1.5Z',
  sheen: 'M64 1.5H84L76.5 31.5H56.5Z',
  glint: 'M11 3H106',
  bar: 'M104 1.5H109.5L102 31.5H96.5Z',
  notch: 'M11.5 3.6H26L24.8 6.8H10.3Z',
  rail: 'M16 29.2H90',
};

const SPECS: Record<Exclude<DialoguePlateVariant, 'stage-panel' | 'speaker'>, PlateSpec> = {
  affiliation: {
    viewBox: '0 0 116 28',
    shadow: 'M6.5 4.2H116L110.4 28H1Z',
    body: 'M6.2 1.4H113.5L108 25.8H1Z',
    sheen: 'M68 1.4H90L84.5 25.8H62.5Z',
    glint: 'M8 2.8H109',
    bar: 'M108.5 1.4H113.5L108 25.8H103Z',
  },
  chip: {
    viewBox: '0 0 104 28',
    body: 'M8 1.4H102.5L96 26.6H1.5Z',
    sheen: 'M64 1.4H84L77.5 26.6H57.5Z',
    glint: 'M10 2.8H99',
    bar: 'M8 1.4H13.5L7 26.6H1.5Z',
  },
  prev: {
    viewBox: '0 0 112 34',
    shadow: 'M7.5 4H108L100.5 34H0Z',
    body: 'M10 1.5H110.5L103 31.5H2.5Z',
    sheen: 'M72 1.5H92L84.5 31.5H64.5Z',
    glint: 'M12 3H107',
    bar: 'M10 1.5H15.5L8 31.5H2.5Z',
    rail: 'M18 29.2H88',
  },
  counter: {
    viewBox: '0 0 92 34',
    body: 'M9 1.5H90.5L83 32.5H1.5Z',
    sheen: 'M56 1.5H74L66.5 32.5H48.5Z',
    glint: 'M11 3H87',
    notch: 'M11 3.5H26L24.8 6.8H9.8Z',
    rail: 'M15 30H75',
  },
  next: nextPlate,
  restart: nextPlate,
};
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { observeSvgSize, useSharedSvgDefinition } from './svg-size-observer';

const props = defineProps<{
  variant: DialoguePlateVariant;
  active?: boolean;
}>();

const surface = ref<SVGSVGElement | null>(null);
const dynamicTarget = computed(() =>
  props.variant === 'stage-panel' || props.variant === 'speaker' ? surface.value : null,
);
const { width: obsW, height: obsH } = observeSvgSize(dynamicTarget, {
  width: props.variant === 'stage-panel' ? 920 : 180,
  height: props.variant === 'stage-panel' ? 210 : 44,
});

useSharedSvgDefinition(surface, () => (props.variant === 'stage-panel' ? panelBg : sheen));
useSharedSvgDefinition(
  computed(() => (props.variant === 'stage-panel' ? surface.value : null)),
  () => cyanHatch,
);

const spec = computed(() =>
  props.variant === 'stage-panel' || props.variant === 'speaker' ? SPECS.chip : SPECS[props.variant],
);

const sg = computed(() => {
  const w = Math.max(240, Math.round(obsW.value || 920));
  const h = Math.max(96, Math.round(obsH.value || 210));
  const d = Math.min(14, Math.max(6, Math.round(w * 0.014)));
  const c = Math.min(28, Math.max(16, Math.round(h * 0.14)));
  const y = (x: number) => +(d * (1 - x / w)).toFixed(1);
  const sx = Math.round(h * 0.2126);
  const a0 = Math.round(w * 0.67);
  const a1 = Math.round(w * 0.8);
  const b0 = Math.round(w * 0.83);
  const b1 = Math.round(w * 0.88);
  const hx = Math.max(0, w - Math.max(128, Math.round(w * 0.22)));
  const wi = 6;
  return {
    w,
    h,
    s: w < 560 ? 4 : 6,
    b: `M0 ${d}L${w} 0V${h - c}L${w - c} ${h}H0Z`,
    z: `M${hx} ${y(hx)}L${w} 0V${h - c}L${w - c} ${h}H${hx - sx}Z`,
    sa: `M${a0} ${y(a0)}L${a1} ${y(a1)}L${a1 - sx} ${h}H${a0 - sx}Z`,
    sb: `M${b0} ${y(b0)}L${b1} ${y(b1)}L${b1 - sx} ${h}H${b0 - sx}Z`,
    lb: `M0 ${d}L4 ${y(4)}V${h}H0Z`,
    te: `M0 ${d}L${w} 0`,
    ta: `M${Math.round(w * 0.64)} ${y(w * 0.64)}L${w} 0`,
    wg: `M${w} ${h - c + wi}V${h}H${w - c + wi}Z`,
  };
});

const kg = computed(() => {
  const w = Math.max(68, Math.round(obsW.value || 180));
  const h = Math.max(24, Math.round(obsH.value || 44));
  const y1 = h - 2;
  const sk = +Math.max(4, (y1 - 1) * 0.2126).toFixed(1);
  const xR = +(w - (h <= 28 ? 2 : 9)).toFixed(1);
  const xRb = +(xR - sk).toFixed(1);
  const xL = +(sk + 1).toFixed(1);
  const bw = h <= 28 ? 4 : 6;
  const sA = +(w * 0.66).toFixed(1);
  const sB = +Math.min(xR - 4, w * 0.82).toFixed(1);
  const sl = +(xR + 2.5).toFixed(1);
  const sr = +(sl + 4).toFixed(1);
  return {
    w,
    h,
    sh: `M${(xL + 4).toFixed(1)} 4.5H${(xR + 4).toFixed(1)}L${(xRb + 4).toFixed(1)} ${(y1 + 3.5).toFixed(1)}H5Z`,
    b: `M${xL} 1H${xR}L${xRb} ${y1}H1Z`,
    sn: `M${sA} 1H${sB}L${(sB - sk).toFixed(1)} ${y1}H${(sA - sk).toFixed(1)}Z`,
    g: `M${(xL + 2).toFixed(1)} 2.4H${(xR - 3).toFixed(1)}`,
    br: `M${xL} 1H${(xL + bw).toFixed(1)}L${(1 + bw).toFixed(1)} ${y1}H1Z`,
    sl: h <= 28 ? '' : `M${sl} 1H${sr}L${(sr - sk).toFixed(1)} ${y1}H${(sl - sk).toFixed(1)}Z`,
  };
});
</script>
