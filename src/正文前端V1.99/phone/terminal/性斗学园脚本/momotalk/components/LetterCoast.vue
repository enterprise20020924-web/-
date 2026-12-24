<template>
  <svg class="letter-coast" viewBox="0 0 460 201" preserveAspectRatio="xMidYMin slice" fill="none" aria-hidden="true">
    <path d="M0 160Q32 143 102 158T235 158Q336 139 460 158V201H0Z" fill="var(--mt-pink-line)"/>
    <path d="M0 190Q85 153 143 173T271 169Q356 143 460 168V201H0Z" fill="var(--mt-pink-soft)"/>
    <path d="M0 179 103 155 124 156 140 145 155 151 173 168 188 168 198 176 222 171 228 183 262 158 282 155 292 126 314 124 325 101 346 90 357 84 382 90 392 86 411 93 423 81 460 80V201H0Z" fill="var(--mt-pink)" opacity=".28" />
    <path d="M315 156 333 72H358L376 154Z" fill="var(--mt-surface)" />
    <path d="M336 72 330 105 366 94 363 81ZM326 121 323 135 373 125 369 111Z" fill="var(--mt-pink)" />
    <path d="M324 71 368 71V76H324ZM331 59V46L345 31 360 45V59ZM345 29V16" stroke="var(--mt-pink-ink)" stroke-width="3"/>
    <path d="M323 46 346 28 368 46ZM332 57H359V69H332Z" fill="var(--mt-pink-ink)" />
    <path class="lamp" d="M344 49 24 0 0 128 345 55" fill="var(--mt-pink-soft)"/>
    <path d="M346 39 348 49 359 52 348 55 346 64 343 55 332 52 343 49Z" fill="var(--mt-opt-accept-ink)" />
    <path d="M0 188H92L52 192H267L293 179 305 175 319 148 346 145 354 132 380 134 410 96 421 96 460 92V201H0Z" fill="var(--mt-pink)" />
    <path d="M42 170 166 167 129 173 190 174 72 178 101 175ZM185 189 250 180 268 181Z" fill="var(--mt-surface)"/>
    <g stroke="var(--mt-pink-ink)" stroke-width="2" opacity=".7">
      <path d="M89 66Q103 68 104 79 112 69 128 74M37 78Q51 80 53 89 61 80 76 85M125 34Q135 31 141 36 144 27 158 27"/>
    </g>
    <g class="letter-run">
      <path d="M10 113C95 179 236 113 121 98S61 178 196 101" stroke="var(--mt-pink-ink)" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="3 7"/>
      <g transform="rotate(-25 214 76)">
        <path d="M183 54H255V105H183Z" fill="var(--mt-surface)" stroke="var(--mt-pink-ink)" stroke-width="3" stroke-linejoin="round" />
        <path d="M184 103 218 75 253 104" fill="var(--mt-pink-soft)" stroke="var(--mt-pink-line)" stroke-width="3" />
        <path d="M183 57 218 85 254 57" fill="var(--mt-pink-soft)" stroke="var(--mt-pink-ink)" stroke-width="3"/>
        <path d="M219 78C209 66 196 82 219 94 242 82 227 67 219 78" fill="var(--mt-pink-deep)" />
        <path d="M178 64H154M179 82H168" stroke="var(--mt-pink)" stroke-width="4"/>
      </g>
    </g>
    <path d="M268 25 270 35 280 37 270 39 268 51 266 39 256 37 266 35ZM213 132 215 141 224 143 215 145 213 154 211 145 202 143 211 141Z" fill="var(--mt-pink)"/>
  </svg>
</template>

<style scoped>
.letter-coast {
  display: block;
  position: absolute;
  inset: auto 0 0 auto;
  width: min(100%, 580px);
  max-height: 36%;
  opacity: .49;
  pointer-events: none;
  z-index: -1;
}
.lamp { transform-origin: 346px 50px; }
@media (prefers-reduced-motion: no-preference) {
  .letter-run { animation: letter-tide 6s ease-in-out infinite alternate; }
  .lamp { animation: beacon 8.5s ease-in-out infinite; }
}
@keyframes letter-tide {
  from { transform: translate(-8px, 7px); }
  to { transform: translate(9px, -4px); }
}
@keyframes beacon {
  0%, 100% { transform: scaleX(.08); opacity: .15; }
  42%, 52% { transform: scaleX(1); opacity: 1; }
  71% { transform: scaleX(.38); opacity: .65; }
}
</style>
