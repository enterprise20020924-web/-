<template>
  <div class="sk-orbit" aria-hidden="true">
    <svg viewBox="0 0 240 240" fill="none">
      <g class="sk-orbit-outer">
        <circle cx="120" cy="120" r="107" stroke="currentColor" stroke-opacity=".18" />
        <circle cx="120" cy="120" r="99" stroke="currentColor" stroke-width="2" stroke-dasharray="64 12 8 80" />
        <path d="M120 4v18m116 98h-18M120 236v-18M4 120h18" stroke="currentColor" stroke-width="2" />
      </g>
      <g class="sk-orbit-inner">
        <circle cx="120" cy="120" r="78" stroke="currentColor" stroke-opacity=".4" stroke-dasharray="2 7" />
        <path d="M44 98a79 79 0 0 1 98-54m54 98a79 79 0 0 1-98 54" stroke="currentColor" stroke-width="4" />
      </g>
      <path d="m120 59 53 31v61l-53 30-53-30V90z" fill="currentColor" fill-opacity=".07" stroke="currentColor" />
      <path d="m120 79 36 21v41l-36 21-36-21v-41z" fill="currentColor" fill-opacity=".12" />
      <path d="m95 135 25-45 25 45-25 15z" fill="currentColor" />
      <path d="m95 135 25-10 25 10m-25-45v35" stroke="white" stroke-opacity=".8" />
      <circle class="sk-orbit-satellite" cx="120" cy="21" r="5" fill="currentColor" />
    </svg>
    <span class="sk-orbit-cross sk-orbit-cross-a">+</span>
    <span class="sk-orbit-cross sk-orbit-cross-b">+</span>
  </div>
</template>
