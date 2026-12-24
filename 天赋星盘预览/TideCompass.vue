<template>
  <g class="tidal-compass" fill="none" transform="translate(700 460)">
    <defs>
      <radialGradient id="tide-shadow">
        <stop stop-color="#072052" stop-opacity=".70" />
        <stop offset=".63" stop-color="#062351" stop-opacity=".72" />
        <stop offset=".92" stop-color="#061638" stop-opacity=".46" />
        <stop offset="1" stop-color="#05112a" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="tide-gilt" x1=".02" y1=".04" x2=".87" y2=".74">
        <stop stop-color="#ffe4a5" /><stop offset=".29" stop-color="#8c7658" /><stop
          offset=".50"
          stop-color="#fff8d0"
        />
        <stop offset=".65" stop-color="#f9bd73" /><stop offset=".89" stop-color="#8a7da7" /><stop
          offset="1"
          stop-color="#ffde9e"
        />
      </linearGradient>
      <linearGradient id="tide-metal" x1=".1" y1="0" x2=".75" y2="1">
        <stop stop-color="#d2ffff" /><stop offset=".16" stop-color="#3c84d7" /><stop
          offset=".53"
          stop-color="#88ecff"
        />
        <stop offset=".66" stop-color="#2866b1" /><stop offset=".99" stop-color="#72efff" />
      </linearGradient>
      <path id="tide-pointer" d="M-6-89 0-125 6-89 0-96Z" fill="url(#tide-gilt)" stroke="#fff3c4" stroke-width="1.3" />
      <path id="tide-frame" d="M-91-379A390 390 0 0 1 91-379M-103-382A396 396 0 0 1 103-382" />
      <g id="tide-station"
        ><path d="M0-13 3-3 12 0 3 3 0 13-3 3-12 0-3-3Z" fill="#ffda9a" /><circle r="3" fill="#fff9d7"
      /></g>
    </defs>
    <circle r="411" fill="url(#tide-shadow)" />
    <g class="tide-rose" opacity=".65" stroke="url(#tide-metal)">
      <ellipse rx="630" ry="161" transform="rotate(-12)" stroke-opacity=".58" stroke-width=".92" />
      <ellipse rx="616" ry="143" transform="rotate(-12)" stroke-opacity=".64" stroke-dasharray="27 6 1 8" />
      <ellipse rx="581" ry="281" transform="rotate(15)" stroke-opacity=".35" />
      <circle r="392" stroke-dasharray="4 24" stroke-width="1.7" />
      <circle r="354" opacity=".52" />
      <circle r="279" opacity=".42" />
      <path
        v-for="a in [0, 90, 180, 270]"
        :key="a"
        :transform="`rotate(${a})`"
        d="M0-374V-127M-7-314 0-326 7-314 0-302Z"
        stroke-width="1"
        opacity=".5"
      />
    </g>
    <g v-for="(x, i) in [-1, 1]" :key="x" :transform="`scale(${x},1)`">
      <g v-for="y in [-1, 1]" :key="y" :transform="`translate(406 ${y * 216})`" :stroke="colors[y + 1 + i]">
        <circle r="186" stroke-dasharray="36 12 2 4" stroke-width=".85" opacity=".52" />
        <circle r="159" stroke-width="1.34" opacity=".5" />
        <circle r="153" stroke-dasharray="1.5 4" opacity=".55" />
        <path d="M-76 0H76M0-74V74" opacity=".38" />
        <path
          d="M-7-27 0-46 7-27 0-20Z M-8 27 0 46 8 27 0 20Z M-27-7-46 0-27 7-20 0Z M27-7 46 0 27 7 20 0Z"
          opacity=".84"
        />
        <circle r="17" stroke-width="1" opacity=".87" />
        <circle r="5" stroke-width="3" />
      </g>
      <g transform="translate(608 0)" stroke="url(#tide-gilt)">
        <circle r="55" stroke-width="1.2" /><circle r="62" stroke-dasharray="11.4 4.8" stroke-width="3" />
        <path d="M48 0H87M-30 52 0 78 30 52M-30-52 0-78 30-52" />
      </g>
    </g>
    <circle r="315" stroke="#2f79d7" stroke-width="3" />
    <circle r="303" stroke="url(#tide-gilt)" stroke-width="1.2" />
    <path :d="ticks" stroke="url(#tide-metal)" stroke-width="1.48" />
    <g class="tide-calendar">
      <use
        v-for="a in [0, 90, 180, 270]"
        :key="a"
        href="#tide-frame"
        :transform="`rotate(${a})`"
        stroke="url(#tide-gilt)"
        stroke-width="2"
      />
      <circle r="366" stroke="#ffddaa" opacity=".3" stroke-dasharray="3 16" />
    </g>
    <g class="tide-sidereal">
      <circle r="238" stroke="#beefff" opacity=".27" stroke-dasharray="29 4 1 4" />
      <circle r="173" stroke="#88d3ff" stroke-width="1.5" opacity=".4" />
      <path :d="azimuth" stroke="url(#tide-gilt)" opacity=".82" stroke-width="2.1" />
    </g>
    <circle r="115" stroke="#60defa" stroke-width="1" opacity=".68" />
    <path d="M-93-21a95 95 0 0 1 68-71M93 21a95 95 0 0 1-68 71" stroke="url(#tide-gilt)" stroke-width="4" />
    <circle r="87" stroke="url(#tide-metal)" stroke-width="2.3" stroke-dasharray="4.5 3.09" />
    <use v-for="a in [0, 90, 180, 270]" :key="a" href="#tide-pointer" :transform="`rotate(${a})`" />
    <g class="tide-comet" transform="rotate(27)">
      <path d="M0-207a207 207 0 0 1 207 207" stroke="url(#tide-metal)" stroke-width="2" />
      <use href="#tide-station" x="207" y="0" />
    </g>
  </g>
</template>
<script setup lang="ts">
const colors = ['#ffb067', '#70fff2', '#59b7ff', '#cea7ff'];
function dial(radius: number, amount: number, short: number, long: number) {
  const points = [];
  for (let i = 0; i < amount; i++) {
    const a = (Math.PI * 2 * i) / amount,
      inner = radius - (i % 5 === 0 ? long : short);
    const pt = (r: number) => [(r * Math.sin(a)).toFixed(2), (r * Math.cos(a)).toFixed(2)].join(' ');
    points.push('M' + pt(radius) + 'L' + pt(inner));
  }
  return points.join('');
}
const ticks = dial(314, 200, 5, 15);
const azimuth = dial(128, 80, 5, 11);
</script>
<style scoped>
.tide-calendar,
.tide-sidereal,
.tide-comet {
  transform-origin: 0 0;
}
.tide-calendar {
  animation: meridian 185s linear infinite;
}
.tide-sidereal {
  animation: meridian 110s linear infinite reverse;
}
.tide-comet {
  animation: meridian 27s linear infinite;
}
@keyframes meridian {
  to {
    rotate: 360deg;
  }
}
@media (prefers-reduced-motion: reduce) {
  .tide-calendar,
  .tide-sidereal,
  .tide-comet {
    animation: none;
  }
}
</style>
