<template>
  <template v-if="handheld">
    <aside class="hs-spine"><slot name="tools" /></aside>
    <section class="hs-sheets"><slot /></section>
  </template>
  <template v-else><slot name="tools" /><slot /></template>
</template>
<script setup lang="ts">
import { useHandset } from './handset';
const { handheld } = useHandset();
</script>
