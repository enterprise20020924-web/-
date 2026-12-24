<template>
  <span class="shot-window" :class="'shot-' + scale" aria-hidden="true">
    <svg class="shot-field" viewBox="0 0 100 65" preserveAspectRatio="none">
      <path d="M0 0H100V65H0Z" fill="var(--cell)"/>
      <path d="M0 0H54L0 44ZM100 12 31 65H100Z" fill="var(--flare)"/>
      <path d="M0 18 42 0H6ZM78 0 42 32 94 0ZM20 65 100 9 71 24Z" fill="#fff" opacity=".21"/>
      <path d="M2 57Q37 42 65 49T100 32V65H0Z" fill="#1a55dc" opacity=".5"/>
    </svg>
    <img v-if="portrait" :src="portrait" alt="" draggable="false" class="shot-subject" />
    <svg v-else class="shot-subject" viewBox="0 0 48 100" fill="#0a1d57" stroke="#c2faff" stroke-width="1.4">
      <path d="M16 17Q10 1 24 1T34 18L28 20 39 24 38 38 44 48 35 55 28 43H19L14 72 17 94 11 99 23 99 24 73 25 61 30 74 31 94 28 99H40L36 93 37 71 33 50 28 40 33 31 34 43 41 47M18 21 10 24 5 41 10 56 16 50 14 40 18 31"/>
      <path d="M17 14 12 18 16 6 24 3 31 7 33 18 26 16 22 19Z" fill="#30aafa" stroke="none"/>
      <path d="M17 8 24 12 30 8 28 17 24 20 19 17ZM15 22 24 27 33 22 24 39Z" fill="#e8ffff" stroke="none"/>
      <path d="M21 27 24 28 27 27 25 31 26 35 24 39 22 35 23 31Z" fill="#ffdb53" stroke="none"/>
      <path d="M16 41 32 41 40 61Q22 66 8 60Z"/>
    </svg>
    <svg class="shot-corners" viewBox="0 0 100 65" preserveAspectRatio="none" fill="none">
      <path d="M7 16V6H19M81 6H93V16M7 45V55H19M81 55H93V45" stroke="white" stroke-width="2.5"/>
      <g class="shot-tick">
        <path d="M69 0H100V16L85 24 67 15Z" fill="#07123c"/>
        <path d="m76 9 7 6 11-11" stroke="#fff171" stroke-width="4"/>
      </g>
    </svg>
  </span>
</template>

<script setup lang="ts">
defineProps<{ scale: number; portrait?: string }>();
</script>
