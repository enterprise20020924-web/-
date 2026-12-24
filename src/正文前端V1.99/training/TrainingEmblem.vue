<template>
  <svg class="amami-training-emblem" :data-kind="kind" viewBox="0 0 92 92" aria-hidden="true">
    <defs>
      <linearGradient :id="id" x1="0" x2="1" y1=".85" y2=".18">
        <stop stop-color="var(--tr-alloy-shade)" />
        <stop offset=".32" stop-color="var(--tr-alloy)" />
        <stop offset=".53" stop-color="var(--tr-alloy-hi)" />
        <stop offset=".57" stop-color="var(--tr-alloy)" />
        <stop offset="1" stop-color="var(--tr-alloy-hi)" />
      </linearGradient>
      <radialGradient v-if="!live" :id="id + '-surface'" cx=".33" cy=".27" r=".81">
        <stop stop-color="var(--tr-body-light)" />
        <stop offset=".49" stop-color="var(--tr-body-mid)" />
        <stop offset=".82" stop-color="var(--tr-body-shadow)" />
        <stop offset="1" stop-color="var(--tr-body-rim)" />
      </radialGradient>
    </defs>
    <g fill="none" :stroke="metal">
      <circle cx="46" cy="46" r="37.8" stroke-width=".8" opacity=".72" />
      <g class="tr-emblem-dial">
        <circle cx="46" cy="46" r="35.8" stroke-width="1.15" stroke-dasharray="12 5 1 9 3 7.49" />
        <path
          v-for="i in 24"
          :key="i"
          :transform="'rotate(' + i * 15 + ' 46 46)'"
          :d="i % 3 === 0 ? 'M46 7v4.5' : 'M46 8v1.8'"
          stroke-width="1.1"
        />
      </g>
      <g v-for="i in 4" :key="i" :transform="'rotate(' + i * 90 + ' 46 46)'">
        <path d="M18 15Q23 9 31 7l-1 3.1q-5.8 2-8.9 6.6Z" :fill="metal" stroke-width=".55" />
        <path d="m41.5 3.7 4.5-3 4.5 3-4.5 4Z" fill="var(--tr-glass)" stroke-width="1.25" />
        <path d="M46 1.8 48.3 3.8 46 5.9l-2.3-2.1Z" fill="var(--tr-alloy-hi)" stroke="none" />
      </g>
    </g>
    <g v-if="!live" transform="translate(46 46)" stroke-linejoin="round">
      <g v-if="kind === 'luna'">
        <ellipse rx="30" ry="12" transform="rotate(-31)" fill="none" :stroke="metal" stroke-width="1.1" />
        <circle r="21" :fill="'url(#' + id + '-surface)'" />
        <path d="M6-21A22 22 0 1 0 18 12C0 17-12-6 6-21Z" fill="#e0e6e8" stroke="#f4f2e9" stroke-width=".65" />
        <path d="M-17-6q4-8 9-5l-2 8-5 3Z" fill="#929ca5" opacity=".8" />
        <g fill="none" stroke="#8593a0" stroke-width=".9">
          <ellipse cx="-12" cy="7" rx="3.6" ry="2.5" />
          <circle cx="-4" cy="14" r="2" />
        </g>
        <path d="m19-22 1.4 4.7L25-16l-4.6 1.3L19-10l-1.4-4.7L13-16l4.6-1.3Z" fill="#e2ebef" />
      </g>
      <g v-else-if="kind === 'terra'" transform="rotate(18)">
        <circle r="21.5" :fill="'url(#' + id + '-surface)'" stroke="#9cd8e8" />
        <path
          d="m-14-11 5-5 10 1 4 4-5 2-4-2-1 3-6 1Zm6 6 9-2 7 5-4 4-2 7-4 4-3-8-4-4Zm14-7 7-2 6 4 2 6-6-2-3 4-4-4Z"
          fill="#a9bd8d"
        />
        <g fill="none" stroke="#c1e6e6" stroke-width=".68" opacity=".72">
          <ellipse rx="11" ry="21" />
          <path d="M0-21v42M-21 0h42M-18-10q18-6 36 0M-18 10q18 6 36 0" />
        </g>
        <path d="M-18-18A25 25 0 1 1 15 20" fill="none" :stroke="metal" stroke-width="2.1" />
        <ellipse rx="31" ry="8" transform="rotate(-34)" fill="none" :stroke="metal" stroke-width="1.1" />
        <circle cx="24" cy="-15" r="3.2" fill="#e1e8e8" />
      </g>
      <g v-else>
        <g v-for="i in 12" :key="i" :transform="'rotate(' + i * 30 + ')'">
          <path :d="i % 3 === 0 ? 'M-2-21 0-33 2-21Z' : 'M-1.5-21 0-28 1.5-21Z'" fill="#e9bc72" />
        </g>
        <circle r="22" fill="none" stroke="#f2cb86" stroke-width=".8" />
        <circle r="18.5" :fill="'url(#' + id + '-surface)'" stroke="#f9deab" />
        <path
          d="M-15-5q7-8 15-3t14-2M-12 5q6-4 12-2t13-1M-6 11q4-2 8-1"
          fill="none"
          stroke="#c27940"
          stroke-width=".9"
        />
        <path d="M8-16c13-18 20 0 9 6m-26 22c-13 16-18 1-10-5" fill="none" stroke="#ffce89" stroke-width="1.3" />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import type { TrainingEmblem } from './catalog';
defineProps<{ kind: TrainingEmblem; live?: boolean }>();
const id = 'training-bezel-' + useId();
const metal = 'url(#' + id + ')';
</script>
