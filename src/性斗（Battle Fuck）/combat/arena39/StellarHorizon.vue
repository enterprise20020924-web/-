<template>
  <svg class="duel-sky" viewBox="0 0 400 260" fill="none" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="mirror-vault" x1=".03" x2=".99" y1=".14" y2=".58">
        <stop stop-color="#1a4465" />
        <stop offset=".22" stop-color="#1a344f" />
        <stop offset=".5" stop-color="#142344" />
        <stop offset="1" stop-color="#46334c" />
      </linearGradient>
      <radialGradient id="lagoon">
        <stop stop-color="#cfedff" stop-opacity=".63" />
        <stop offset=".57" stop-color="#27dce5" stop-opacity=".43" />
        <stop offset="1" stop-color="#50d3ff" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="ecliptic">
        <stop stop-color="#ffe9cc" stop-opacity=".81" />
        <stop offset=".64" stop-color="#f49e85" stop-opacity=".38" />
        <stop offset="1" stop-color="#fd8195" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="sidereal-edge">
        <stop stop-color="#a4e6f8" />
        <stop offset=".58" stop-color="#fbf5e3" />
        <stop offset="1" stop-color="#ffe1a6" />
      </linearGradient>
    </defs>
    <path fill="url(#mirror-vault)" opacity=".78" d="M0 0H400V260H0Z" />
    <path d="M0 0H234L165 260H0Z" fill="#0c345e" fill-opacity=".36" />
    <ellipse ry="147" rx="124" cx="69" cy="133" fill="url(#lagoon)" />
    <ellipse ry="150" rx="122" cx="339" cy="125" fill="url(#ecliptic)" />
    <path
      d="M0 182C117-56 276-14 414 76M-20 233C97-38 320-22 430 112"
      stroke="url(#sidereal-edge)"
      stroke-opacity=".52"
      stroke-width="1.25"
    />
    <path
      d="M-25 231C90-43 312-31 429 107"
      stroke="url(#sidereal-edge)"
      stroke-opacity=".58"
      stroke-width="4.4"
      stroke-dasharray="1 7"
    />
    <path d="M0 82Q87-19 400 156V147Q124-23 0 61Z" fill="#e7faff" opacity=".052" />
    <path d="M159 265 237-7H244L183 260Z" fill="#effdff" opacity=".058" />
    <path d="M163 265 236-8M156 265 224-4" stroke="url(#sidereal-edge)" stroke-opacity=".39" />
    <g fill="#fff1ca">
      <path
        v-for="(star, i) in glints"
        :key="i"
        d="M0-9 2-2 8 0 2 2 0 9-2 2-9 0-2-2Z"
        :transform="'translate(' + star[0] + ' ' + star[1] + ') scale(' + star[2] + ')'"
      />
    </g>
  </svg>
</template>
<script setup lang="ts">
const glints = [
  [12, 53, 0.46],
  [152, 22, 0.67],
  [237, 29, 0.92],
  [248, 37, 0.26],
  [197, 60, 0.39],
  [167, 90, 0.28],
  [219, 163, 0.48],
  [179, 192, 0.83],
  [324, 36, 0.54],
  [381, 27, 0.37],
];
</script>
