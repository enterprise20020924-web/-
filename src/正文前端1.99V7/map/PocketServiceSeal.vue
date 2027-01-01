<template>
  <svg class="chart-service-art" viewBox="0 0 180 135" fill="none" aria-hidden="true">
    <path d="M2 125 179 6M27 133 175 36M0 88 123 3" stroke="currentColor" opacity=".38"/>
    <g transform="translate(100 59)">
      <circle r="51" stroke="currentColor" stroke-opacity=".64"/>
      <circle r="47" stroke="#ffefcf" stroke-width="2" stroke-dasharray="1 5.15" opacity=".65"/>
      <path d="m0-58 4 7-4 7-4-7Zm51 53 4 5-4 5-4-5ZM-51-5l4 5-4 5-4-5Z" fill="#fff3d1"/>
      <circle r="41" fill="#12203c" fill-opacity=".48" stroke="currentColor"/>
      <g v-if="kind === 'bank'" stroke-linejoin="round">
        <path d="M-30 22H30M-32 27H32M-34-12 0-30 34-12Z" stroke="#ffedbc" stroke-width="3"/>
        <path d="M-28-7H28M-23-2v20M-8-2v20M8-2v20M23-2v20" stroke="currentColor" stroke-width="6"/>
        <path d="M5-23a6 6 0 1 1-8 8 7 7 0 0 0 8-8" fill="#fff3d1"/>
      </g>
      <g v-else-if="kind === 'shop'">
        <path d="M-26 0V24H26V0M-22-28H22" stroke="#fff3d1" stroke-width="3"/>
        <path d="M-23-22H23L32-6Q26 2 19-5q-7 7-13 0Q0 2-6-5q-6 7-13 0-7 7-13-1Z" fill="currentColor"/>
        <path d="m-13-22-6 17q7 7 13 0l2-17ZM4-22 6-5q6 7 13 0l-6-17Z" fill="#ffefcf"/>
        <path d="M-18 3h21v13h-21Zm28 0h9v20h-9Z" fill="currentColor"/>
      </g>
      <g v-else-if="kind === 'jobs'" transform="rotate(9)">
        <path d="M-20-25H20V27H-20Z" fill="#152841" stroke="#ffefcf" stroke-width="3"/>
        <path d="M-11-30H11V-20H-11ZM-14-12H10V-9H-14Zm0 8H4v3h-18Zm0 8H-1v3H-14Z" fill="currentColor"/>
        <path d="m-3 20 2-8 25-26 6 6L4 18Z" fill="currentColor" stroke="#fff3d1" stroke-width="2"/>
      </g>
      <g v-else>
        <path d="M0-29Q14-18 30-17C29 4 21 20 0 31Q-28 16-30-17Q-13-19 0-29Z" fill="currentColor" fill-opacity=".42" stroke="currentColor" stroke-width="2"/>
        <path d="m-14-15 29 29m-30 0 29-29m-32 19 12 12M6 16 18 4" stroke="#fff2cb" stroke-width="5"/>
        <path d="M-21-20-11-17-17-11ZM21-20 11-17 17-11Z" fill="#fff2cb"/>
      </g>
    </g>
    <path d="m34 67 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm119-48 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff4cd"/>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ kind: 'bank' | 'shop' | 'jobs' | 'training' }>();
</script>
