<template>
  <svg class="amami-training-backdrop" :viewBox="'0 0 ' + span + ' 900'" aria-hidden="true">
    <defs>
      <radialGradient :id="id + '-space'" cx=".73" cy=".39" r=".96">
        <stop stop-color="var(--tr-enamel)" />
        <stop offset=".36" stop-color="var(--tr-deep)" />
        <stop offset="1" stop-color="#050813" />
      </radialGradient>
      <radialGradient :id="id + '-globe'" cx=".78" cy=".23" r=".78">
        <stop stop-color="var(--tr-body-light)" />
        <stop offset=".41" stop-color="var(--tr-body-mid)" />
        <stop offset=".84" stop-color="var(--tr-body-shadow)" />
        <stop offset="1" stop-color="#0a1521" />
      </radialGradient>
      <radialGradient :id="id + '-corona'">
        <stop offset=".86" stop-color="var(--tr-body-rim)" stop-opacity="0" />
        <stop offset=".932" stop-color="var(--tr-body-rim)" stop-opacity=".71" />
        <stop offset=".948" stop-color="var(--tr-body-rim)" stop-opacity=".29" />
        <stop offset="1" stop-color="var(--tr-body-rim)" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="id + '-terminator'" x1=".79" y1=".36" x2=".15" y2=".75">
        <stop stop-color="#101925" stop-opacity=".12" />
        <stop offset=".46" stop-color="#111b2b" stop-opacity=".32" />
        <stop offset=".72" stop-color="#08121e" stop-opacity=".75" />
        <stop offset="1" stop-color="#08101c" stop-opacity=".88" />
      </linearGradient>
      <linearGradient :id="id + '-metal'" x2=".80" y2=".95">
        <stop stop-color="var(--tr-deep)" />
        <stop offset=".17" stop-color="var(--tr-alloy-shade)" />
        <stop offset=".29" stop-color="var(--tr-foil)" />
        <stop offset=".312" stop-color="var(--tr-white-fire)" />
        <stop offset=".35" stop-color="var(--tr-alloy-shade)" />
        <stop offset=".58" stop-color="var(--tr-deep)" />
        <stop offset=".76" stop-color="var(--tr-foil)" />
        <stop offset=".869" stop-color="var(--tr-white-fire)" />
        <stop offset=".89" stop-color="var(--tr-alloy-shade)" />
        <stop offset="1" stop-color="var(--tr-deep)" />
      </linearGradient>
      <radialGradient :id="id + '-glass'">
        <stop stop-color="var(--tr-glass)" stop-opacity=".96" />
        <stop offset=".47" stop-color="var(--tr-deep)" stop-opacity=".88" />
        <stop offset=".85" stop-color="var(--tr-glass)" stop-opacity=".96" />
        <stop offset="1" stop-color="var(--tr-deep)" stop-opacity=".91" />
      </radialGradient>
      <radialGradient :id="id + '-light'">
        <stop stop-color="var(--tr-white-fire)" />
        <stop offset=".17" stop-color="var(--tr-rays)" stop-opacity=".92" />
        <stop offset="1" stop-color="var(--tr-ember)" stop-opacity="0" />
      </radialGradient>
      <clipPath :id="id + '-limb'"><circle r="516" /></clipPath>
      <linearGradient :id="id + '-sky'" x2="0" y2="1">
        <stop :offset="portrait ? 0.115 : 0.067" stop-color="black" />
        <stop :offset="portrait ? 0.23 : 0.17" stop-color="white" />
      </linearGradient>
      <mask :id="id + '-fan-mask'"><rect :width="span" height="900" :fill="paint('sky')" /></mask>
      <radialGradient :id="id + '-air'">
        <stop offset=".83" stop-color="var(--tr-energy)" stop-opacity="0" />
        <stop offset=".93" stop-color="var(--tr-energy)" stop-opacity=".16" />
        <stop offset=".953" stop-color="var(--tr-ember)" stop-opacity=".36" />
        <stop offset="1" stop-color="var(--tr-energy)" stop-opacity="0" />
      </radialGradient>
      <filter
        v-if="detailed"
        :id="id + '-vapor'"
        x="-.08"
        y="-.15"
        width="1.16"
        height="1.3"
        color-interpolation-filters="sRGB"
      >
        <feTurbulence type="fractalNoise" baseFrequency=".005 .015" numOctaves="4" seed="11" result="density" />
        <feColorMatrix
          in="density"
          type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.3 1.1 0 0 -1.17"
          result="gas"
        />
        <feComposite in="SourceGraphic" in2="gas" operator="in" />
      </filter>
      <filter
        v-if="detailed"
        :id="id + '-winds'"
        x="-.08"
        y="-.18"
        width="1.16"
        height="1.36"
        color-interpolation-filters="sRGB"
      >
        <feTurbulence type="fractalNoise" baseFrequency=".007 .014" numOctaves="3" seed="9" result="wind" />
        <feDisplacementMap in="SourceGraphic" in2="wind" scale="89" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <template v-if="kind === 'sol'">
        <radialGradient :id="id + '-plage'">
          <stop stop-color="#fff7d6" />
          <stop offset=".24" stop-color="#ffe59e" />
          <stop offset=".60" stop-color="#ffb03e" stop-opacity=".63" />
          <stop offset="1" stop-color="#ff7a21" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="id + '-solar-shade'" x1=".72" x2=".17" y2=".1">
          <stop stop-color="#6e1109" stop-opacity="0" />
          <stop offset=".68" stop-color="#650e06" stop-opacity=".57" />
          <stop offset="1" stop-color="#380708" stop-opacity=".83" />
        </linearGradient>
        <filter v-if="detailed" :id="id + '-plasma'" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".004 .006" numOctaves="4" seed="31" result="flow" />
          <feTurbulence type="fractalNoise" baseFrequency=".012 .023" numOctaves="4" seed="7" result="fibrils" />
          <feDisplacementMap in="fibrils" in2="flow" scale="168" xChannelSelector="R" yChannelSelector="G" />
          <feColorMatrix type="matrix" values="2.7 0 0 0 -.82  2.7 0 0 0 -.82  2.7 0 0 0 -.82  0 0 0 0 1" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues=".47 .85 1 1 1" />
            <feFuncG type="table" tableValues=".067 .20 .49 .73 .95" />
            <feFuncB type="table" tableValues=".012 .024 .058 .18 .70" />
          </feComponentTransfer>
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
      </template>
    </defs>
    <rect :width="span" height="900" :fill="paint('space')" />
    <g :transform="'scale(' + span / 1600 + ' 1)'" fill="none" :filter="detailed ? paint('vapor') : undefined">
      <path
        d="M410 660C840 335 938-29 1357 121s111 478-171 413c-107-28-79-141 25-144 83-2 88 74 43 73"
        stroke="var(--tr-energy)"
        stroke-width="104"
        opacity=".55"
      />
      <path
        d="M539 669C884 466 958 42 1383 161c282 80 126 421-145 359-91-19-104-100-26-118"
        stroke="var(--tr-cold)"
        stroke-width="37"
        opacity=".55"
      />
      <path
        d="M355 755C920 336 1041 14 1460 205c137 57 158 201 99 278"
        stroke="var(--tr-ember)"
        stroke-width="14"
        opacity=".59"
      />
    </g>
    <g :transform="'translate(' + span * 0.17 + ' 415) scale(' + bodyScale + ')'">
      <circle r="516" :fill="paint('globe')" />
      <g :clip-path="paint('limb')">
        <g v-if="kind === 'luna'">
          <g fill="#394552" opacity=".69" :filter="detailed ? paint('winds') : undefined">
            <path d="M-260-160Q-217-319-113-266T52-227Q88-144-22-117T-171-49Q-310-32-260-160Z" />
            <ellipse cx="132" cy="-180" rx="85" ry="71" />
            <ellipse cx="256" cy="-90" rx="66" ry="49" />
            <ellipse cx="14" cy="125" rx="82" ry="44" />
          </g>
          <g v-for="(pit, i) in craters" :key="i" :transform="pit">
            <circle r="1" fill="#4c5865" fill-opacity=".52" stroke="#c3cbd0" stroke-opacity=".47" stroke-width=".09" />
            <path d="M-.84.32A.90.90 0 0 1 .55-.69" fill="none" stroke="#42505d" stroke-width=".13" />
            <path d="M.91-.22A.92.92 0 0 1-.57.72" fill="none" stroke="#e1e4e1" stroke-width=".11" />
          </g>
        </g>
        <g v-else-if="kind === 'terra'" transform="rotate(-16)">
          <g fill="#73947e" stroke="#99aa83" stroke-width="2" :filter="detailed ? paint('winds') : undefined">
            <path
              d="M-229-142-174-210-62-205 27-178 69-147 111-76 167-64 137-16 91 21 61 105 17 165-21 185-64 102-76 23-120 4-187 12-237-37Z"
            />
            <path
              d="m-197-223 41-79 49 4-9-67 38-55 21 13-6 71 58-26 64-74 123-20 119 42 84 65 113 128-61 114-63-55-32 47-25-49-36 8-13 60-33-15-36-72-42-57-63-5-50-49-65 15-39-25-54 9Z"
            />
            <path d="M-495-81q73-20 107 25l46 28 30 63-24 80-34 19-33 91-28 26-15-96-44-77Z" />
          </g>
          <g fill="none" stroke="#e2eff1" :filter="detailed ? paint('winds') : undefined">
            <path
              v-for="(belt, i) in cloudBelts"
              :key="i"
              :d="belt"
              :stroke-width="i % 3 ? 6 : 16"
              :opacity="i % 3 ? 0.3 : 0.55"
            />
            <path
              d="M69 133c102-90 249-50 227 29-14 48-112 54-112 11 0-22 33-33 45-19"
              stroke-width="11"
              opacity=".73"
            />
          </g>
          <g fill="none" stroke="#b1d3d9" opacity=".26">
            <ellipse v-for="r in [102, 302, 461]" :key="r" :rx="r" ry="516" stroke-dasharray="24 3 1 4" />
            <ellipse v-for="r in [114, 332, 478]" :key="-r" rx="516" :ry="r" />
          </g>
        </g>
        <g v-else>
          <circle r="516" fill="#f99836" :filter="detailed ? paint('plasma') : undefined" />
          <g
            v-for="station in [
              'translate(157 -192) rotate(-27)',
              'translate(302 101) rotate(38) scale(.70)',
              'translate(-180 161) rotate(11) scale(.9)',
            ]"
            :key="station"
            :transform="station"
          >
            <ellipse rx="104" ry="61" :fill="paint('plage')" />
            <g fill="none" stroke="#fff0ac">
              <path d="M-33 8C-27-73 38-56 42 10M-29 8C-12-53 32-47 39 10" stroke-width="2.4" />
              <path d="M-28 6C-11-34 24-36 37 12" stroke-width="1.4" />
            </g>
            <path d="M-37 6q12-9 18 0l-2 7-12 2-6-3Zm67 4 9-4 6 5-3 6-8 1Z" fill="#85300d" />
            <ellipse cx="-28" cy="10" rx="5" ry="3" fill="#3f0c04" />
          </g>
        </g>
        <circle
          r="516"
          :fill="paint(kind === 'sol' ? 'solar-shade' : 'terminator')"
          :opacity="kind === 'sol' ? 1 : 0.91"
        />
      </g>
      <circle r="551" :fill="paint('corona')" />
      <g fill="none" :transform="'rotate(' + tilt + ')'">
        <ellipse rx="567" :ry="orbitHeight" stroke="var(--tr-body-rim)" stroke-width="2" opacity=".68" />
        <ellipse rx="578" :ry="orbitHeight + 6" stroke="var(--tr-body-rim)" stroke-dasharray="1 7" opacity=".49" />
        <ellipse
          v-if="kind !== 'luna'"
          rx="582"
          :ry="orbitHeight - 21"
          :transform="kind === 'terra' ? 'rotate(17)' : 'rotate(2)'"
          stroke="var(--tr-body-rim)"
          opacity=".68"
        />
        <path
          v-if="kind === 'sol'"
          d="M322-404c47-89 130-44 73 55m-53-76c48-49 86-21 60 32M460 226c101 5 97 68 6 40"
          stroke="#ffbe6b"
          stroke-width="4"
        />
      </g>
    </g>
    <path :d="smallStars" fill="var(--tr-white-fire)" opacity=".78" />
    <g :mask="paint('fan-mask')">
      <g :transform="'translate(' + span * (portrait ? 0.7 : 0.64) + ' ' + (portrait ? 219 : 187) + ') scale(.79)'">
        <circle r="313" :fill="paint('light')" opacity=".22" />
        <path :d="needles" :fill="paint('light')" opacity=".55" />
        <g stroke="var(--tr-foil)" fill="none" opacity=".29">
          <circle r="149" />
          <circle r="155" stroke-dasharray="1 6" />
          <circle r="209" stroke-dasharray="57 14 3 9" />
        </g>
      </g>
    </g>
    <g :transform="'translate(' + hubX + ' ' + hubY + ') scale(' + wheelScale + ') rotate(' + tilt * 0.34 + ')'">
      <circle r="318" :fill="paint('glass')" :stroke="paint('metal')" stroke-width="5" />
      <path :d="dialStars" fill="var(--tr-alloy-hi)" opacity=".70" />
      <circle r="304" fill="none" :stroke="paint('metal')" stroke-width="21" />
      <path :d="teeth" fill="var(--tr-deep)" stroke="var(--tr-foil)" stroke-width=".8" />
      <g :stroke="paint('metal')" fill="none">
        <circle
          v-for="r in [318, 314, 289, 281, 264, 242, 198, 183, 98]"
          :key="r"
          :r="r"
          :stroke-width="r % 3 === 0 ? 2.4 : 1"
        />
        <path :d="graduations" />
        <circle r="246" stroke-width="6" stroke-dasharray="1 7" />
        <ellipse rx="333" :ry="kind === 'terra' ? 123 : 241" transform="rotate(24)" stroke-width="8" />
        <ellipse rx="337" :ry="kind === 'terra' ? 127 : 245" transform="rotate(24)" />
        <ellipse rx="174" ry="299" transform="rotate(-28)" stroke-width="5" />
      </g>
      <g v-for="i in 8" :key="i" :transform="'rotate(' + 45 * i + ') translate(0 -221)'">
        <circle r="25" fill="var(--tr-deep)" :stroke="paint('metal')" stroke-width="3" />
        <circle r="19" :fill="paint('glass')" stroke="var(--tr-foil)" stroke-width="1" />
        <path :d="insignia[i % 4]" fill="none" stroke="var(--tr-ember)" stroke-width="1.5" />
      </g>
      <path :d="sunburst" :fill="paint('light')" opacity=".65" />
      <circle r="45" :fill="paint('light')" opacity=".29" />
      <svg v-if="detailed" x="-110" y="-110" width="220" height="220" viewBox="0 0 92 92">
        <TrainingEmblem :kind="kind" />
      </svg>
    </g>
    <g :transform="'scale(' + span / 1600 + ' 1)'" fill="none">
      <ellipse cx="1120" cy="1140" rx="1380" ry="421" :fill="paint('air')" />
      <path d="m1138 82-139 77m405-13-91 51M719 266l-168 91" stroke="var(--tr-cold)" opacity=".64" />
    </g>
    <g
      v-for="(star, i) in flares"
      :key="i"
      :transform="'translate(' + star[0] * span + ' ' + star[1] + ') scale(' + star[2] + ')'"
    >
      <circle r="19" :fill="paint('light')" opacity=".62" />
      <path d="M-27 0-2-1.3 0-22 2-1.3 29 0 2 1.3 0 21-2 1.3Z" fill="var(--tr-white-fire)" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import type { TrainingMode, TrainingEmblem as EmblemKind } from './catalog';
import TrainingEmblem from './TrainingEmblem.vue';
const props = defineProps<{
  mode: TrainingMode;
  kind: EmblemKind;
  width: number;
  height: number;
  detailed: boolean;
}>();
const id = 'training-field-' + useId(),
  paint = (name: string) => 'url(#' + id + '-' + name + ')';
const span = computed(() => (props.width && props.height ? (900 * props.width) / props.height : 1600));
const portrait = computed(() => span.value < 810);
const hubRadius = computed(() => Math.min(props.width * 0.072, props.height * 0.043));
const hubX = computed(() =>
  portrait.value ? span.value - ((12 + hubRadius.value) * 900) / props.height : span.value * 0.81,
);
const hubY = computed(() => (portrait.value ? ((143 + hubRadius.value * 1.25) * 900) / props.height : 429));
const tilt = computed(() => ({ luna: -13, terra: 26, sol: -31 })[props.kind]);
const orbitHeight = computed(() => ({ luna: 110, terra: 184, sol: 132 })[props.kind]);
const craters = Array.from({ length: 110 }, (_, i) => {
  const a = i * 2.39996,
    r = 493 * Math.sqrt((i + 0.4) / 110);
  const size = 6 + 32 * ((i * 0.732 + 0.21) % 1) ** 2;
  return `translate(${Math.cos(a) * r} ${Math.sin(a) * r}) rotate(${(a * 180) / Math.PI}) scale(${size * Math.sqrt(1 - (r / 516) ** 2)} ${size})`;
});
const bodyScale = computed(() => (portrait.value ? 0.72 : 1.12) * (props.kind === 'sol' ? 0.87 : 1));
const wheelScale = computed(() => (portrait.value ? 0.68 : 1) * (props.mode === 'training' ? 0.89 : 1));
const insignia = [
  'M0-14 9 0 0 14-9 0Zm0 6 4 8-4 8-4-8Z',
  'M-2-12a13 13 0 1 0 10 19A12 12 0 0 1-2-12Z',
  'M0-13 12 9h-24Zm0 7 5 10H-5Z',
  'M0-15 3-2 13 0 3 2 0 14-3 2-13 0-3-2Z',
];
const flares = [
  [0.069, 183, 0.55],
  [0.305, 87, 0.84],
  [0.484, 345, 0.64],
  [0.753, 109, 0.61],
  [0.93, 307, 0.88],
  [0.832, 622, 0.52],
  [0.354, 732, 0.73],
  [0.088, 651, 0.45],
];
function radial(count: number, point: (i: number) => number[][]) {
  return Array.from({ length: count }, (_, i) => {
    const a = (i * Math.PI * 2) / count,
      c = Math.cos(a),
      s = Math.sin(a);
    return (
      point(i)
        .map(([x, y], j) => (j ? 'L' : 'M') + (x * c - y * s).toFixed(2) + ' ' + (x * s + y * c).toFixed(2))
        .join('') + 'Z'
    );
  }).join('');
}
const needles = radial(56, i => [
  [-1.5, -68],
  [0, -205 - ((i * 0.618034) % 1) * 274],
  [i % 4 === 0 ? 4 : 1, -83],
]);
const sunburst = radial(16, i => [
  [-3.9, -27],
  [0, -(i % 4 === 0 ? 230 : i % 2 === 0 ? 160 : 103)],
  [3.4, -27],
]);
const dialStars = Array.from({ length: 162 }, (_, i) => {
  const a = i * 2.39996,
    r = 278 * Math.sqrt((i + 0.6) / 162),
    k = 0.58 + (i % 4) * 0.2;
  return `M${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}l${k} ${-k} ${k} ${k} ${-k} ${k}Z`;
}).join('');
const teeth = radial(48, () => [
  [0, -311],
  [2.4, -305],
  [9, -303],
  [2.4, -301],
  [0, -294],
  [-2.4, -301],
  [-9, -303],
  [-2.4, -305],
]);
const graduations = radial(120, i => [
  [0, -282],
  [0, i % 5 === 0 ? -263 : -275],
]);
const cloudBelts = Array.from({ length: 30 }, (_, i) => {
  const y = -514 + i * 36,
    swirl = Math.sin(i * 0.41) * 73;
  return `M-550 ${y}C-296 ${y + 70} -215 ${y - 102 + swirl} -65 ${y - 40}S195 ${y + 93 + swirl} 292 ${y + 23}S457 ${y - 24} 550 ${y + 52}`;
});
const smallStars = computed(() =>
  Array.from({ length: 280 }, (_, i) => {
    const x = ((i * 0.618034 + 0.17) % 1) * span.value,
      y = ((i * i * 0.0741 + i * 0.362 + 0.13) % 1) * 900,
      r = 0.56 + (i % 9) * 0.13;
    return `M${x.toFixed(1)} ${(y - r).toFixed(1)}l${r} ${r} -${r} ${r} -${r} -${r}Z`;
  }).join(''),
);
</script>
