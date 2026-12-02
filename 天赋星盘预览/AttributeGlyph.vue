<template>
  <StarIcon class="attribute-glyph" :name="name" :x="-size/2" :y="-size/2" :width="size" :height="size"/>
</template>
<script setup lang="ts">
import StarIcon from './StarIcon.vue';
withDefaults(defineProps<{name:string;size?:number}>(),{size:21});
</script>
