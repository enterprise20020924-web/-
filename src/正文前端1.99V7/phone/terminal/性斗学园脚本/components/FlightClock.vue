<template>
  <span class="flight-clock">
    <svg class="clock-orbit" viewBox="0 0 176 91" preserveAspectRatio="none" aria-hidden="true">
      <path d="M1 75 50 18 168 12 106 71Z" fill="#001c79" opacity=".72"/>
      <path d="m3 72 43-53 121-5-23 30Z" fill="#124aff" />
      <path d="M16 25 94 8 75 18Z" fill="#38f1ff"/>
      <path d="M32 76C-33 70 61 21 113 16Q168 8 169 30C166 50 87 78 37 76" fill="none" stroke="#adf9ff" />
      <path d="M146 37 117 70 57 79 96 63Z" fill="#0436e4" />
      <path d="M92 75 121 71 110 81 69 87Z" fill="#4df8ff" />
      <path d="M22 13Q22 21 31 22 23 22 22 32 22 23 13 22 21 21 22 13" fill="#fff"/>
    </svg>
    <svg class="clock-orbit clock-plane" viewBox="0 0 176 91" preserveAspectRatio="none" aria-hidden="true">
      <path d="M116 16 175 1 145 27 139 21Z" fill="#fff" />
      <path d="m135 20 40-19-36 20-5 10Z" fill="#68f4ff" />
      <path d="m139 21-5 10 10-6Z" fill="#168cfd"/>
    </svg>
    <time>{{ value }}</time>
  </span>
</template>
<script setup lang="ts">
defineProps<{ value: string }>();
</script>
<style scoped>
.flight-clock {
  display: inline-grid;
  place-items: center;
  position: relative;
  isolation: isolate;
  width: 2.94em;
  height: 1.5em;
  transform: rotate(-4deg);
  color: white;
  font: italic 900 var(--clock-size, 48px)/1 var(--sk-display);
  letter-spacing: -.045em;
  font-variant-numeric: tabular-nums;
  text-shadow: 2px 3px #031347, 0 1px 5px #01155972;
  filter: drop-shadow(0 4px 4px #080e6145);
}
.flight-clock time { margin: .04em .06em 0 0; }
.clock-orbit {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  z-index: -1;
  overflow: visible;
}
@media (prefers-reduced-motion: no-preference) {
  .clock-plane { animation: air-trim 4.6s ease-in-out infinite; }
}
@keyframes air-trim {
  0%,100% { transform: translate(0, calc(100% / 91)); }
  48% { transform: translate(calc(400% / 176), calc(-300% / 91)); }
}
</style>
