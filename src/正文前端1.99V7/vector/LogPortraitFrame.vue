<template>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <defs>
      <g :id="`${id}-back`">
        <circle cx="36" cy="37.5" r="32" fill="var(--medal-ink)" opacity=".28" />
        <circle cx="36" cy="36" r="31.5" fill="var(--medal-ink)" stroke="var(--medal-gilt)" stroke-width="1.6"/>
        <circle cx="36" cy="36" r="28.5" fill="var(--medal-base)" stroke="var(--medal-lit)" stroke-width="1.3"/>
        <path d="M8 36A28 28 0 0 1 64 36Q35 27 12 50Z" fill="var(--medal-sky)" />
        <path d="M10 46Q23 17 62 25M12 51Q22 29 64 29" stroke="#fff" opacity=".5"/>
        <ellipse cx="36" cy="36" rx="38" ry="17" transform="rotate(-31 36 36)" stroke="var(--medal-gilt)" stroke-width="1.3"/>
      </g>
      <g :id="`${id}-front`">
        <path d="M5 46A32.5 32.5 0 0 0 67 46" stroke="var(--medal-ink)" stroke-width="3.3"/>
        <path d="M5 46A32.5 32.5 0 0 0 67 46" stroke="var(--medal-gilt)" stroke-width="1.5"/>
        <path d="M8 44A29.3 29.3 0 0 0 64 44" stroke="var(--medal-lit)" />
        <path d="M7 52 14 57 11 65 4 60Z" fill="var(--medal-ink)"/>
        <path d="M9 49 11 56 17 58 11 60 9 67 7 60 1 58 7 56Z" fill="var(--medal-gilt)" />
        <path d="M9 53 10 58 9 63 8 58Z" fill="var(--medal-lit)" />
        <circle cx="61" cy="17" r="2" fill="var(--medal-lit)" />
      </g>
    </defs>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ id: string }>();
</script>
