<template>
  <svg class="bp-schale-composer-frame" :class="{ 'is-active':active }" viewBox="0 0 1080 80" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M10 10H1080L1065 78 0 80Z" fill="var(--station-depth)"/>
    <path d="M9 4 1078 0 1066 73 0 75Z" fill="var(--bp-fs-card-bg)"/>
    <path d="M10 4 22 4 11 74H0Z" fill="var(--station-line)"/>
    <path d="m452 74 338-16-30 9 290-3 15 8Z" fill="var(--station-line)" opacity=".13"/>
    <path class="bp-schale-composer-index" d="M9 73 1065 71 1078 0" pathLength="1" stroke="var(--station-line)" stroke-width="2"/>
  </svg>
</template>
<script setup lang="ts">
defineProps<{active:boolean}>();
</script>
<style>
.bp-schale-composer-frame{--station-depth:#6babe1;--station-line:#477fd8;position:absolute;inset:0;z-index:0;width:100%;height:100%;pointer-events:none}
.bp-schale-composer-frame.is-active{--station-line:#08ecff;--station-depth:#147afa}
.bp-schale-composer-index {stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .43s var(--bp-ease)}
.bp-schale-composer-frame.is-active .bp-schale-composer-index {stroke-dashoffset:0}
</style>
