<template>
  <svg class="gyaru24-sign" viewBox="0 0 300 94" role="img" aria-label="辣妹24">
    <defs>
      <g :id="id + 'type'" fill="none" stroke-linejoin="bevel" stroke-linecap="square">
        <path
          d="M16 4l2 6M4 13h26M9 20l4 10m13-11-5 11M2 34h28M4 47h24M16 34v29
          M36 12h30M38 23h25v15H38zM51 3v61M50 39q-6 12-18 20m19-20q6 12 15 19"
        />
        <path
          transform="translate(74 0)"
          d="M16 3 6 39l22 15M2 18h25Q26 51 2 63M37 15h27M33 32h34M50 2v62M49 33Q42 50 28 58M51 33q7 17 17 24"
        />
      </g>
      <path
        :id="id + 'number'"
        fill-rule="evenodd"
        d="M149 21C149 4 157-3 176-3c16 0 25 5 25 20v4c0 12-10 18-22 24l-11 6h30v15h-51V54c0-9 6-14 15-19l13-7c6-3 8-6 8-10 0-5-2-7-8-7s-8 4-8 10ZM225-2h23v39h7v15h-7v14h-18V52h-28V36Zm5 19-13 20h13Z"
      />
      <path :id="id + 'spark'" d="M0-15 4-4 15 0 4 4 0 15-4 4-15 0-4-4Z" />
    </defs>
    <path fill="#fee847" d="M2 40 65 36l44-30 28 21L256 5l-29 35 60 11-98 14L66 90l-9-24-56 3 24-17Z" />
    <g transform="translate(32 18) skewX(-11) rotate(-3 120 30)" stroke-linejoin="round">
      <use :href="'#' + id + 'type'" stroke="#160f47" stroke-width="17" transform="translate(2 4)" />
      <use :href="'#' + id + 'number'" stroke="#160f47" fill="#160f47" stroke-width="12" transform="translate(1 4)" />
      <use :href="'#' + id + 'type'" stroke="#160f47" stroke-width="16" />
      <use :href="'#' + id + 'type'" stroke="#fff" stroke-width="12.5" />
      <use :href="'#' + id + 'type'" stroke="#ee0c67" stroke-width="7" />
      <use :href="'#' + id + 'number'" stroke="#160f47" fill="#ffdf52" stroke-width="5" />
      <use :href="'#' + id + 'number'" fill="none" stroke="white" stroke-width="2" />
      <path fill="#fff5c9" d="m153 15 7-9 9-3-7 3-6 10ZM232 2h12v4h-11Z" />
    </g>
    <use
      :href="'#' + id + 'spark'"
      transform="translate(21 18) scale(.82)"
      fill="#ffff66"
      stroke="#160f47"
      stroke-width="3"
    />
    <use
      :href="'#' + id + 'spark'"
      class="gyaru24-spark"
      transform="translate(280 23)"
      fill="white"
      stroke="#ee1364"
      stroke-width="2"
    />
    <use :href="'#' + id + 'spark'" transform="translate(286 44) scale(.42)" fill="#ffff66" />
  </svg>
</template>
<script setup lang="ts">
import { useId } from 'vue';
const id = 'gyaru-' + useId();
</script>
