<template>
  <svg width="32" height="22" viewBox="0 0 56 36" role="img" :aria-label="type || '招式'">
    <path d="M9 2H56L46 34H0Z" fill="#0b224c" />
    <path d="M26 2H56L46 34Z" :fill="mark.color" opacity=".25" />
    <path :d="mark.path" :fill="mark.color" fill-rule="evenodd" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ type: string }>();
const marks = [
  { types: /被动/, color: '#afaaff', path: 'm27 6 16 10-5 14H18L13 16Zm0 6-8 6 3 8h11l3-8Z' },
  { types: /回复|恢复|治疗/, color: '#4df7e7', path: 'M24 7h10l-3 9h10l-3 8H28l-2 7H16l3-7H9l3-8h9Z' },
  { types: /削弱|减益|控制/, color: '#d992ef', path: 'm11 11 8-6 8 9 9-7 9 12-7 7-8-8-10 8Z' },
  { types: /辅助|增益|强化/, color: '#75cfff', path: 'm12 25 13-13 8 8 8-10 5 5-13 16-8-8-8 8Z' },
  { types: /精神/, color: '#cda2ff', path: 'M9 18Q27-2 45 18 27 38 9 18Zm6 0q12 13 24 0-12-13-24 0Zm7 0a5 5 0 1 0 10 0 5 5 0 1 0-10 0Z' },
  { types: /物理|攻击/, color: '#ffcc55', path: 'M41 4 24 17 36 18 11 33 20 20 9 20Z' },
];
const mark = computed(() => marks.find(mark => mark.types.test(props.type)) ??
  { color: '#75cfff', path: 'm28 6 13 12-13 13-13-13Zm0 6-6 6 6 7 6-7Z' });
</script>
