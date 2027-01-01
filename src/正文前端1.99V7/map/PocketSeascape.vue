<template>
  <div class="chart-waters" aria-hidden="true">
    <svg class="soundings" viewBox="0 0 440 440" preserveAspectRatio="xMidYMid slice" fill="none">
      <defs>
        <pattern :id="id" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 28V0H28" stroke="currentColor" stroke-width=".75" opacity=".38"/>
          <path d="M13 14h2m-1-1v2" stroke="currentColor" stroke-width=".8" opacity=".5"/>
        </pattern>
      </defs>
      <rect width="440" height="440" :fill="'url(#' + id + ')'" opacity=".55"/>
      <g stroke="currentColor">
        <g opacity=".48" stroke-width=".8">
          <path d="M-8 61Q34 37 76 50t80-8Q186 20 225 26t72-8Q342-10 396 5M-2 68Q26 48 70 56t90-8Q193 29 221 32t69-3Q361-11 414 15"/>
          <path d="M451 66q-22-18-51-14t-59 23q-42 19-83 3t-57 4M445 58Q398 20 336 68t-119-4"/>
          <path d="M-5 348q39-32 76 5t89 28q61-17 88 7t88 15q41-9 88 9M-6 357q34-29 72 1t90 30q58-16 86 6t92 17"/>
          <path d="M-10 408q30-34 79-8t95 4q29-10 52 3M458 288q-46 28-29 62t-87 36"/>
        </g>
        <g opacity=".58">
          <ellipse cx="220" cy="222" rx="248" ry="158" stroke-dasharray="20 6 1 6" stroke-width=".8"/>
          <ellipse cx="220" cy="222" rx="260" ry="168" stroke-width=".6"/>
          <circle cx="220" cy="220" r="201" stroke-width=".65"/>
          <circle cx="220" cy="220" r="196" stroke-dasharray=".9 5.25" stroke-width="3.6"/>
          <path d="M-15 89Q262 66 444 404M148-4Q370 89 336 457" stroke-width=".55"/>
        </g>
        <path d="M-7 355Q85 420 158 369T231 302M454 25Q328 49 284 132" stroke-width="1.4" stroke-dasharray="5 4"/>
      </g>
      <g fill="currentColor">
        <path d="M92 69q9-6 17 0 1-8 14-8-10-3-15 4-7-6-16 4Zm-29-6q7-6 14-2 5-7 13-5-7-4-14 2-7-3-13 5Z"/>
        <path d="M294 56l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5Zm77 28 1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM178 388l1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5Z"/>
        <circle cx="121" cy="42" r="1.8"/><circle cx="390" cy="35" r="1.5"/><circle cx="304" cy="49" r="1.1"/>
      </g>
      <g transform="translate(217 25)" class="chart-north">
        <path d="M-68 7A190 190 0 0 1 68 7" stroke="currentColor" stroke-width=".75"/>
        <path d="M3 -11 9 7 3 4-3 7Z" fill="#ffedb6"/><path d="M3-11V4l6 3Z" fill="#9f724c"/>
        <text x="3" y="21" text-anchor="middle" fill="currentColor" font-size="11" font-family="Georgia" font-weight="bold">N</text>
      </g>
    </svg>
    <svg class="chart-ferry" viewBox="0 0 118 60" fill="none">
      <g transform="rotate(-14 65 28)">
        <path d="m87 38-66 6 18-5L3 43l28-7-15-3 59-1Z" fill="#e2fbff" opacity=".38"/>
        <path d="M17 45q40-10 63-4m-51-7q15 0 42-3m-21 13 14-1M8 40l10-2" stroke="#e5fffd" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M47 29 108 26 94 38 54 40Z" fill="#183f63"/>
        <path d="M49 30 108 26 99 33 51 36Z" fill="#f8fffd"/>
        <path d="M57 29v-9h30l9 9Z" fill="#dffaff"/>
        <path d="M58 23h28l4 4H58Zm10-6h12v4H68Z" fill="#36668d"/>
        <path d="M69 11h8v6h-8Zm11 5 8 4H64Z" fill="#ed785d"/>
        <path d="M84 18V3m-4 10h8" stroke="#f6fbff" stroke-width="1.6"/>
        <path d="m84 3 11 3-11 3Z" fill="#ffcf71"/>
        <path d="m62 25 21-.1" stroke="#fff6c7" stroke-width="1.7" stroke-dasharray="3 2"/>
        <path d="M47 40q7-2 12 0t12 0 13-1 17-2m-17 5 15-2" stroke="#d8faff" stroke-width="2" stroke-linecap="round"/>
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const id = 'fmap-grid-' + useId();
</script>
