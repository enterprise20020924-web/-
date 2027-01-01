<template>
  <svg class="film-stock" viewBox="0 0 260 60" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern :id="id" width="11" height="5" patternUnits="userSpaceOnUse">
        <path d="M1 0H8V4H1Z" fill="#f1f8ff" />
      </pattern>
    </defs>
    <path d="M7 3H260L249 60H0Z" fill="#030820" />
    <path d="M9 0H257L246 56H0Z" :fill="accent" />
    <g transform="translate(11 2) skewX(-10)">
      <path d="M0 0H242V51H0Z" fill="#061435" />
      <path d="M3 2H239V7H3ZM3 44H239V49H3Z" :fill="'url(#' + id + ')'" />
      <path d="M4 9H238V42H4Z" fill="#1241d7" />
      <path d="M4 9H66L35 42H4ZM100 9H128L94 42H66Z" fill="#0a2ca2" />
      <path d="M120 9H238V42H101Z" fill="#0b2056" />
      <path d="M176 9H238V42H152Z" :fill="accent" />
      <path d="M149 42 170 9H164L143 42ZM221 42 238 29V42Z" fill="#fff" opacity=".67" />
      <g v-if="checked != null">
        <rect x="196" y="17" width="34" height="18" rx="9" :fill="checked ? '#082164' : '#77694a'" />
        <circle :cx="checked ? 221 : 205" cy="26" r="6.6" fill="white" />
      </g>
      <path v-else d="M225 16 234 25 225 35" stroke="#08163f" stroke-width="3" fill="none" />
    </g>
  </svg>
</template>
<script setup lang="ts">
import { computed, useId } from 'vue';
const props = withDefaults(defineProps<{ tone: 'cyan' | 'yellow' | 'white'; checked?: boolean }>(), { checked: undefined });
const id = 'reel-' + useId();
const accent = computed(() => ({ cyan: '#62faff', yellow: '#ffec65', white: '#fcfeff' })[props.tone]);
</script>
