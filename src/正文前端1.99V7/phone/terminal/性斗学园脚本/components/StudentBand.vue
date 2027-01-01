<template>
  <span class="student-band" aria-hidden="true">
    <svg viewBox="0 0 420 130" preserveAspectRatio="none" fill="none">
      <path d="M0 0H275L195 130H0Z" fill="#092477" />
      <path d="M0 0H330L237 104 0 130Z" fill="#1054ee" />
      <path d="M0 0H293L215 105 0 121Z" fill="#0b349c" />
      <path d="M135 0H247L130 46Z" fill="#2b66ff" />
      <path d="M0 0H46L0 12ZM0 118 208 104 38 130H0Z" fill="#80ffff"/>
      <path d="M0 130H420V106L125 122 0 104Z" fill="#040f4a" opacity=".69"/>
      <path d="M192 130 420 95V99ZM317 0 247 87 323 0Z" fill="#e8fcff"/>
      <path d="M14 127 384 110 164 130Z" fill="#43f8ff"/>
      <path d="M48 104C233 120 265 58 312 0M281 125Q377 105 427 38" stroke="#e3faff" stroke-width=".9" />
      <g transform="translate(99 8)" stroke="#5bffff" stroke-width="1.5">
        <path d="M0 0H12M17 0H21M26 0H30M35 0H39M44 0H48M53 0H85" />
      </g>
      <path d="M46 13 102 5 38 19ZM0 44 18 31 0 83Z" fill="#17defd" />
    </svg>
  </span>
</template>

<style scoped>
.student-band {
  position: absolute;
  inset: 0;
  display: block;
  z-index: -1;
  pointer-events: none;
  background: #082979;
}
.student-band::before {
  content: '';
  position: absolute;
  inset: 0 0 0 44%;
  z-index: -1;
  background: var(--campus-print) 71% 46% / cover no-repeat;
}
.student-band svg {
  width: 100%;
  height: 100%;
  display: block;
}
</style>
