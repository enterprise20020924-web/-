<template>
  <svg
    class="tide-sign"
    :viewBox="`0 0 ${plate.width} 76`"
    preserveAspectRatio="xMinYMid meet"
    role="img"
    :aria-label="affiliation ? `${speaker}，${affiliation}` : speaker"
  >
    <g transform="rotate(-1.3)">
      <path :d="plate.face" fill="var(--sign-ink)" />
      <path :d="plate.fold" fill="var(--sign-fold)" />
      <path :d="plate.crest" fill="var(--sign-foam)" />
      <path :d="plate.highlight" fill="none" stroke="var(--sign-light)" stroke-width="1.35" />
      <path :d="plate.wake" fill="var(--sign-blue)" />
      <path :d="plate.edge" fill="var(--sign-foam)" />
      <text
        transform="translate(35 38) skewX(-6)"
        :font-size="name.size - 3"
        :textLength="name.width"
        lengthAdjust="spacingAndGlyphs"
        fill="white"
      >{{ speaker }}</text>
      <g v-if="ribbon" :transform="`translate(${ribbon.x} 0)`">
        <path d="M9 8Q29 5 56 -1L23 62 -1 75 2 65 -15 67Z" fill="#020722" />
        <path d="M11 10Q31 7 51 3L21 60 4 69 6 61 -11 64Z" fill="var(--tide-marker)" />
        <path d="M11 10Q31 7 51 3L47 10 40 7Z" fill="white" />
        <path d="M14 60 31 41 21 60 4 69Z" fill="var(--sign-shade)" />
        <text
          v-for="(glyph, index) in ribbon.glyphs"
          :key="index"
          :transform="glyph.transform"
          :font-size="ribbon.size"
          :textLength="ribbon.size"
          lengthAdjust="spacingAndGlyphs"
          fill="#030c2e"
        >{{ glyph.char }}</text>
      </g>
      <g v-else-if="club" :transform="`translate(${name.width + 44} 0)`">
        <path d="M2 32l-6 18" fill="none" stroke="var(--sign-foam)" stroke-width="1.7" />
        <text
          transform="translate(16 42) skewX(-6)"
          :font-size="club.size - 1"
          :textLength="club.width"
          lengthAdjust="spacingAndGlyphs"
          fill="var(--sign-light)"
        >{{ affiliation }}</text>
      </g>
      <path
        :d="spark"
        :transform="plate.spark"
        :fill="ribbon ? 'white' : 'var(--tide-marker)'"
      />
      <path v-if="!ribbon" :d="spark" :transform="plate.twinkle" fill="white" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ speaker: string; affiliation: string | null }>();
const spark = 'M-3 -2 2 -17 3 -3 16 -2 3 2 -2 17 -3 3 -15 2Z';

function fit(text: string, min: number, max: number, limit: number, spacing: number) {
  const units = Math.max(1, Array.from(text).reduce((length, char) => length + (/^[ -~]$/.test(char) ? .6 : 1), 0));
  const size = Math.min(max, Math.max(min, (limit + 4) / units));
  return { size, width: Math.min(limit, Math.round((size + spacing) * units)) };
}
const name = computed(() => fit(props.speaker, 24, 34, 247, .7));
const club = computed(() => props.affiliation ? fit(props.affiliation, 15, 16, 448, .9) : null);

const ribbon = computed(() => {
  const chars = Array.from(props.affiliation ?? '');
  if (!chars.length || chars.length > 4) return null;
  const size = chars.length === 4 ? 12.15 : 14.3;
  const glyphs = chars.map((char, index) => {
    const y = 35 + (index - (chars.length - 1) / 2) * (size + 1);
    // Interpolate between the two midpoints of the sloped ribbon, keeping each glyph upright.
    const x = 31 - 26 * (y - 6) / 56 - size / 2 - .5;
    return { char, transform: `translate(${x} ${y}) skewX(-10)` };
  });
  return { x: name.value.width + 56, size, glyphs };
});

const plate = computed(() => {
  if (ribbon.value) {
    // The ink ends inside the ribbon's black seam. Only the two crests continue past it.
    const x = ribbon.value.x;
    const mid = x * .54;
    return {
      width: x + 106,
      face: `M5 67C27 17 49 8 ${mid} 12C${x*.77} 15 ${x+8} 21 ${x+48} 5L${x+17} 58C${x-23} 66 ${mid+36} 62 ${mid} 63S38 60 5 67Z`,
      fold: `M12 56C37 22 60 13 ${mid} 16C${x*.79} 20 ${x} 25 ${x+47} 6L${x+32} 24C${x+4} 17 ${x-32} 26 ${mid} 21S38 24 12 56Z`,
      crest: `M5 57C37 12 47 9 ${mid} 11C${x*.77} 13 ${x+11} 21 ${x+103} -4C${x+47} 22 ${x*.88} 21 ${mid} 17C56 14 40 20 5 57Z`,
      highlight: `M18 33C46 5 64 4 ${mid} 7C${x*.82} 10 ${x+17} 14 ${x+90} -5`,
      wake: `M0 70C39 55 77 56 ${mid} 59C${x*.86} 63 ${x+37} 63 ${x+106} 35C${x+43} 68 ${x-29} 68 ${mid} 64S43 62 0 74Z`,
      edge: `M8 69C50 54 74 57 ${mid} 60C${x*.86} 64 ${x+32} 63 ${x+101} 37C${x+49} 62 ${x-14} 68 ${mid} 63C70 60 40 59 8 69Z`,
      spark: `translate(${x+61} 3) scale(.49)`,
    };
  }

  const end = name.value.width + (club.value ? club.value.width + 95 : 68);
  const tip = end + 66;
  const mid = end * .51;
  return {
    width: tip,
    face: `M6 66C19 33 32 10 ${mid} 12C${end*.71} 13 ${end-14} 21 ${end+13} 4L${end-11} 47L${end+4} 48Q${end-8} 65 ${mid} 63L17 68Z`,
    fold: `M12 56C48 16 ${mid*.6} 15 ${mid} 17C${end*.78} 20 ${end-18} 27 ${end+14} 5L${end-25} 40L${end-19} 31C${mid} 33 ${mid*.6} 7 12 56Z`,
    crest: `M5 57C37 12 42 10 ${mid} 11C${end*.73} 13 ${end-15} 24 ${tip} 1C${end-4} 28 ${end*.81} 21 ${mid} 18C62 13 44 20 5 57Z`,
    highlight: `M18 33C46 5 67 3 ${mid} 7S${end} 18 ${tip-9} 0`,
    wake: `M0 70C39 56 82 56 ${mid} 60S${end-6} 67 ${tip} 39C${end} 73 ${end*.78} 67 ${mid} 64C86 62 44 63 0 74Z`,
    edge: `M14 67Q${end*.21} 52 ${mid} 60C${end*.76} 67 ${end} 59 ${tip-12} 43Q${end-6} 73 ${mid} 63Q${end*.21} 57 14 67Z`,
    spark: `translate(${end-11} 18) scale(.58)`,
    twinkle: `translate(${end+2} 10) scale(.24)`,
  };
});
</script>

<style>
.amami-stage .has-route .tide-name {
  --sign-ink: #041136;
  --sign-fold: #1036aa;
  --sign-blue: #1645f8;
  --sign-foam: #20ecff;
  --sign-light: #c5fcff;
  --sign-shade: #ffbe2c;
}
.amami-stage .tide-dialogue.has-route .tide-name:has(> .tide-sign) {
  --sign-height: clamp(58px, 8.82cqh, 96px);
  top: min(calc(-.46 * var(--sign-height)), calc(var(--line-top) - var(--sign-height) - 2px));
  left: max(0px, var(--text-inset) - .445 * var(--sign-height));
  max-width: calc(100% - var(--text-inset));
  width: max-content;
  height: var(--sign-height);
  padding: 0;
  transform: none;
  transform-origin: 12% 50%;
  filter: none;
}
.amami-stage .has-route.is-user-line .tide-name { --sign-shade: #24c8f0; }
.amami-stage [data-tide='dark'] .has-route .tide-name {
  --sign-ink: #130b34;
  --sign-fold: #8c1755;
  --sign-blue: #d42c6d;
  --sign-foam: #ff557e;
  --sign-light: #ffe4ed;
  --sign-shade: #ff638b;
}
.tide-name > svg.tide-sign {
  position: static;
  display: block;
  height: 100%;
  width: auto;
  max-width: 100%;
  overflow: visible;
  z-index: auto;
}
.tide-sign text {
  font-family: var(--tide-face);
  font-weight: 1000;
  dominant-baseline: central;
}
/* Keep the plain speaker text available until the shared wave chunk is ready. */
.tide-name > .tide-sign ~ :is(strong, .tide-club) { display: none; }
</style>
