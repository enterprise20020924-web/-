<template>
  <svg class="amami-training-stage-frame" viewBox="0 0 384 116" preserveAspectRatio="none" aria-hidden="true">
    <path d="m70 22 314-18-47 98-268 4Z" fill="#030b2b" opacity=".58" />
    <path d="M64 15 371 7l-31 88L67 106Z" :fill="selected ? '#f8ffff' : '#081537'" :opacity="selected ? 1 : 0.87" />
    <path
      d="m91 15 23-1-10 25Zm211 46L371 7l-11 31-56 46-23 9 22-21-36 24-55 4Z"
      :fill="selected ? 'var(--tr-energy)' : '#3458b1'"
      opacity=".25"
    />
    <path
      d="M63 113 227 94l77 2 43-13-15 17ZM305 14l65-14-34 14 48-10-15 21-2-9Z"
      :fill="selected ? 'var(--tr-cold)' : 'var(--tr-foil)'"
    />
    <path d="M0 78 63 110 14 104Zm75 25 35-13 81 5 77-1-114 8Z" :fill="selected ? '#fff' : 'var(--tr-energy)'" />
    <path
      class="tr-index-rail"
      :d="rail[kind]"
      :stroke="selected ? 'var(--tr-enamel)' : 'var(--tr-cold)'"
      opacity=".46"
      fill="none"
      stroke-width="1.3"
    />
    <path v-if="selected" class="tr-glint" d="m253 12 75-6 9-6-4 6 38-1-37 4-4 8-1-7Z" fill="white" />
  </svg>
</template>
<script setup lang="ts">
import type { TrainingEmblem } from './catalog';
defineProps<{ kind: TrainingEmblem; selected: boolean }>();
const rail = {
  luna: 'M312 18a37 37 0 1 0 23 61q-44-4-23-61ZM269 83q-48 20 12-20m52-24q40-17-4 15M318 25v17m-9-9h18',
  terra:
    'M302 17a37 37 0 1 0 1 0Zm0 0a18 37 0 1 0 1 0m-36 48 70-22m-63 33 63-21m-70-5 65-21M264 58q-33 29 10 20t74-44q4-9-15-4',
  sol: 'M302 29a26 26 0 1 0 1 0Zm0-15v11m0 60v9m-41-39h11m60 0h11m-70-29 8 8m42 42 9 8m-59 0 8-8m42-42 9-9m-18-5-3 8m-18 54-3 8m-23-48 8 3m53 19 8 3m-48-47 4 9m20 52 4 9m-49-22 9-4m53-19 7-3',
};
</script>
