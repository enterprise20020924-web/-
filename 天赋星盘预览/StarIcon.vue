<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path v-for="(path,index) in paths[name] ?? paths.star" :key="index" :d="path" :stroke-width="index ? .95 : 1.6" :fill="index===0 && decorated.has(name)?'currentColor':'none'" fill-opacity="0.22"/>
  </svg>
</template>
<script setup lang="ts">
defineProps<{ name: string }>();
const paths: Record<string,string[]> = {
  star: ['M12 2 14.8 9.2 22 12 14.8 14.8 12 22 9.2 14.8 2 12 9.2 9.2Z','M12 6v12m-6-6h12'],
  origin: ['M12 1 14.2 8.3 21.7 5.6 16.6 11.6 22 16.8 14.5 15.7 12 23 9.5 15.7 2 16.8 7.4 11.6 2.3 5.6 9.8 8.3Z','M12 8 16 12 12 16 8 12Z'],
  sword: ['M7 14 16 4l5-2-1 6-10 9Z', 'M9 15 18 6M4 12l8 8M3 19l3 3 4-5M2 20l2 2'],
  shield: ['M12 2c2 2 5 3 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5c3 0 6-1 8-3Z', 'M12 5v13m0 0c4-3 6-5 6-10l-6-2-6 2q0 6 6 10Z'],
  wing: ['M2 18c1-6 4-9 9-10l11-5-3 7-5 3 4-1-4 5-5 1 2 1-5 2Z', 'M4 18q6-6 13-10M9 14l1-4m2 2 4-1'],
  wave: ['M12 2c-1 5-8 9-8 14a8 6 0 0 0 16-1c0-5-6-9-8-13Z', 'M7 14q3-3 6 0t5 0M8 17q2 3 6 2'],
  eye: ['M2 12q10-14 20 0-10 14-20 0Z', 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM12 10v4M6 4l1 2m10 0 1-2'],
  flower: ['M12 8c-4-9-10-5-6 1-8-1-6 7 1 6-4 8 4 9 5 2 3 8 10 5 5-2 8 1 9-7 1-6 3-7-4-9-6-1Z', 'M12 9a3 3 0 1 0 .1 0ZM8 7l2 2m5 6 2 2M5 12h2'],
  bloom: ['M12 2q11 10 0 19Q1 12 12 2Z', 'M12 20Q3 19 2 8q7 1 10 9 3-8 10-9-1 11-10 12Zm0-13v9'],
  comet: ['M3 2l13 7q6 2 5 7-1 6-7 5-4 0-6-5Z', 'M6 6l6 7m-9-3 4 7m1-14 7 4m1 4 1.3 3 3 1.2-3 1.2-1.3 3-1.2-3-3-1.2 3-1.2Z'],
  crest: ['M12 2l9 4-2 11-7 5-7-5L3 6Z', 'M7 8l3 2 2-4 2 4 3-2-1 6H8Zm2 8 3 3 3-3'],
  orbit: ['M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z', 'M19 4C12-1-2 15 4 20s21-12 15-16ZM4 4c5-4 20 10 16 15S0 9 4 4Zm13 0h3v3'],
  constellation: ['M4 7l8-4 8 7-5 10-9-4Z', 'M4 7l11 13-3-17m-9 4h2m-1-1v2m7-5h2m-1-1v2m7 6h2m-1-1v2m-6 9h2m-1-1v2m-10-5h2m-1-1v2'],
  spark:['M12 2l2.3 6.8L20 11l-5.7 2.2L12 21l-2.5-7.8L4 11l5.5-2.2Z','M18 3v4m-2-2h4M3 16v4m-2-2h4M12 7v8'],
  heart:['M12 21C9 18 2 13 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 5-7 10-10 13Z','M5 10h3l2-3 3 7 2-4h4'],
  lance:['M4 20 15 7l-1-3 8-2-2 8-3-1L6 22Z','M15 8l5-4M4 14l6 6'],
  ward:['M12 2l8 4v6q-1 6-8 10-7-4-8-10V6Z','M12 6l4 5-4 6-4-6Zm0 3v5'],
  pulse:['M12 2a10 10 0 1 0 .1 0Z','M3 13h4l3-6 3 11 3-7 2 2h3'],
  feather:['M4 18C3 9 12 2 21 2c0 9-6 18-15 17Z','M2 22 17 7M8 15h6m-2-5v-3'],
  coin:['M12 2a10 10 0 1 0 .1 0Z','M12 5a7 7 0 1 0 .1 0ZM12 7l3 5-3 5-3-5Z'],
  briefcase:['M2 8h20v12H2Z','M8 8V5q0-2 2-2h4q2 0 2 2v3M2 11q10 6 20 0M10 12h4v4h-4Z'],
  tea:['M3 9h13v5a6.5 6.5 0 0 1-13 0Z','M16 10h2a3 3 0 0 1 0 6h-2M2 22h17M7 7q-2-2 0-4m5 3q2-2 0-4'],
  moon:['M19 17A9 9 0 0 1 8 3a9.5 9.5 0 1 0 12 14Z','M16 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'],
  check: ['M5 12 10 17 20 6'],
  lock: ['M7 10V7a5 5 0 0 1 10 0v3M5 10h14v12H5Z','M12 14v4'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  fit: ['M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M9 12h6M12 9v6'],
  close: ['M6 6l12 12M18 6 6 18'],
  back: ['M19 12H5M11 6l-6 6 6 6'],
  chevron: ['m9 5 7 7-7 7'],
  reset: ['M4 9a9 9 0 1 1 0 7M4 3v6h6'],
  settings: ['M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z','M12 2v2M12 20v2M2 12h2M20 12h2M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2'],
  list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
  clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z','M12 7v5l3 2'],
};
const decorated=new Set('sword spark eye lance shield heart ward wing wave pulse feather flower star coin briefcase tea moon bloom comet crest orbit constellation'.split(' '));
</script>
