<template>
  <svg class="reading-jacket" viewBox="0 0 360 300" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern :id="dots" width="5.5" height="5.5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <circle cx="2" cy="2" r="1.3" fill="#78eaff" />
      </pattern>
      <pattern :id="holes" width="13" height="7" patternUnits="userSpaceOnUse">
        <path d="M1 0h8v5H1Z" fill="#daf7ff" />
      </pattern>
      <linearGradient :id="ink" x2=".84" y2="1">
        <stop stop-color="#05143c" />
        <stop offset=".6" stop-color="#091849" />
        <stop offset="1" stop-color="#133fea" />
      </linearGradient>
    </defs>
    <path d="M3 22 53 8 319 2 360 10 356 283 341 298 28 300 2 282Z" fill="#020720"/>
    <path d="M-3 43 18 10 349 4 354 256 340 287 274 299 0 289Z" fill="#1545eb"/>
    <path d="M7 21 95 7 341 11 354 45 351 277 340 290 9 292 1 272Z" fill="#62f9ff"/>
    <path d="M8 20 340 7 352 26 348 279 341 288 16 288 5 276Z" :fill="'url(#'+ink+')'"/>
    <path d="M7 146 123 162 54 211 8 254ZM240 271 347 184 344 279 328 285H212Z" :fill="'url(#'+dots+')'" opacity=".3"/>
    <path d="M13 37 350 30 349 161C256 169 121 152 7 174Z" fill="#0d55ff"/>
    <path d="M8 32 352 26 348 157C258 164 171 152 8 170Z" fill="#66f6ff"/>
    <path d="M9 40 349 25 347 155C270 163 165 150 8 166Z" fill="var(--page)"/>
    <path d="M9 165 138 154 266 154 221 159ZM347 64 300 88 349 49Z" fill="var(--line)" opacity=".52"/>
    <path d="M-8 56 18 13 8 3 153 11 306 -2 359 14 345 55Q288 52 195 64T3 63Z" fill="#020719"/>
    <path d="M-8 58 35 0 166 9 320 1 352 16 345 53C242 42 169 89 1 62Z" fill="#55fbff"/>
    <path d="M-1 55 20 8 99 10 135 1 329 7 354 22 343 49C252 41 157 81 4 60Z" fill="#1439df"/>
    <path d="M88 63 209 6 342 4 354 24 341 47C235 42 210 66 88 63Z" fill="#050f38"/>
    <path d="M113 62 187 9 208 8 148 54 194 38 150 63Z" fill="#2061ff"/>
    <path d="M131 58 185 19 173 38 207 21 153 61Z" fill="#4cb3ff" opacity=".5"/>
    <path d="M208 8 237 9 158 57ZM286 48 325 8 350 9 326 42Z" :fill="'url(#'+dots+')'" opacity=".58"/>
    <path d="M16 9 115 10 57 16 7 40ZM153 61Q278 44 316 51L253 48Z" fill="#fbffff"/>
    <path d="M8 25 47 9 19 13 55 -2 22 4ZM288 11 307 1 294 13Z" fill="#ffeb5b"/>
    <path d="M0 72 64 62 22 71ZM35 4 134 -1 88 7Z" fill="#67ffff"/>
    <g transform="translate(12 17) rotate(-7 22 20)">
      <path d="M0 12 17 8 21 13 41 9 38 36 21 40 15 36 2 36Z" fill="#040d2a"/>
      <path d="M3 6Q14 4 22 10Q34 3 43 6L39 32Q29 30 20 36Q12 30 1 32Z" fill="#65ffff" stroke="#020e30" stroke-width="2"/>
      <path d="M6 4Q15 4 22 10L20 33Q14 27 4 28ZM25 9Q33 3 42 4L38 28Q30 27 22 33Z" fill="white"/>
      <path d="M8 23 13 11 17 23M10 19H16M27 13l10-3m-10 8 9-3m-10 8 6-2" fill="none" stroke="#1246c6" stroke-width="2.2"/>
    </g>
    <path d="M49 -5 52 9 67 11 52 14 48 27 46 14 35 12 46 10Z" fill="white"/>
    <path d="M172 1 184 -4 175 5ZM-5 53 12 45 1 62Z" fill="#60faff"/>
    <path d="M9 165C121 162 150 149 273 160L190 159 11 176Z" fill="#41eeff"/>
    <g transform="translate(18 170) rotate(-7 13 13)">
      <circle cx="13" cy="13" r="11.5" fill="#0d2f94" stroke="#fff" stroke-width="1.5"/>
      <g stroke="#75fcff" stroke-width="1.45">
        <path v-for="i in 6" :key="i" :transform="'rotate('+i*60+' 13 13)'" d="M13 2 6 14"/>
      </g>
      <path d="M11 10 16 13 11 16Z" fill="#ffe95b"/>
    </g>
    <path d="M115 183 139 174 127 182 164 177 144 184Z" fill="#1259f4"/>
    <path d="M120 185 139 179 132 185Z" fill="#62fdff"/>
    <path d="M10 200 125 192 349 190 343 282 9 286Z" fill="#030b27"/>
    <path d="M16 197H344V203H16ZM17 278H340V284H17Z" :fill="'url(#'+holes+')'"/>
    <path d="M-2 279 27 296 79 293 49 298 2 293ZM216 297 313 282 267 295Z" fill="#4cf7ff"/>
    <path d="M340 295 362 273 352 289 357 289 342 299Z" fill="#ffed5b"/>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const id = 'reading-' + useId();
const dots = id + '-dots';
const holes = id + '-holes';
const ink = id + '-ink';
</script>
