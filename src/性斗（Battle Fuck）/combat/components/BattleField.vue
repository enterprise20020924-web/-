<template>
  <svg class="duel-field" viewBox="0 0 1600 1000" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="`${uid}-sky`" x1="0" y1="0" x2=".7" y2="1">
        <stop stop-color="#f6fcff" />
        <stop offset=".55" stop-color="#d3ebf6" />
        <stop offset="1" stop-color="#aecfdf" />
      </linearGradient>
      <linearGradient :id="`${uid}-floor`" x1=".6" y1="0" x2=".3" y2="1">
        <stop stop-color="#a8c9d9" />
        <stop offset=".3" stop-color="#d2e6ee" />
        <stop offset="1" stop-color="#f1f8fb" />
      </linearGradient>
      <linearGradient :id="`${uid}-glass`" x1="0" y1="0" x2="1" y2=".8">
        <stop stop-color="#f9feff" stop-opacity=".96" />
        <stop offset=".6" stop-color="#c9e8f8" stop-opacity=".68" />
        <stop offset="1" stop-color="#8bbbd3" stop-opacity=".5" />
      </linearGradient>
      <linearGradient :id="`${uid}-wall`" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#345f7d" />
        <stop offset=".5" stop-color="#164563" />
        <stop offset="1" stop-color="#173850" />
      </linearGradient>
      <linearGradient :id="`${uid}-lane`" x1="0" y1="0" x2="1" y2="0">
        <stop stop-color="#07b9eb" stop-opacity=".65" />
        <stop offset=".6" stop-color="#3ecdf1" stop-opacity=".18" />
        <stop offset="1" stop-color="#ecfcff" stop-opacity=".05" />
      </linearGradient>
      <radialGradient :id="`${uid}-daylight`" cx=".2" cy=".05" r=".9">
        <stop stop-color="#ffffff" stop-opacity=".95" />
        <stop offset=".55" stop-color="#f5fdff" stop-opacity=".35" />
        <stop offset="1" stop-color="#ffffff" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="`${uid}-landing`">
        <stop stop-color="#8be4f5" stop-opacity=".1" />
        <stop offset=".65" stop-color="#edfaff" stop-opacity=".35" />
        <stop offset=".86" stop-color="#64b5cc" stop-opacity=".2" />
        <stop offset="1" stop-color="#59bddd" stop-opacity="0" />
      </radialGradient>
      <pattern :id="`${uid}-dots`" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1" fill="#6babc8" opacity=".24" />
      </pattern>
      <clipPath :id="`${uid}-floor-clip`">
        <path d="M0 500 970 260l630 168v572H0Z" />
      </clipPath>
      <clipPath :id="`${uid}-glass-clip`">
        <path d="M0 105 962 252 0 484Z" />
      </clipPath>
    </defs>

    <path d="M0 0h1600v1000H0Z" :fill="`url(#${uid}-sky)`" />

    <!-- Architectural planes converge behind the distant participant. -->
    <path d="M0 0h650l314 231L0 70Z" fill="#fff" opacity=".86" />
    <path d="M0 70 964 231l-2 21L0 105Z" fill="#91bed3" opacity=".38" />
    <path d="M0 66 965 229" stroke="white" stroke-width="5" />
    <g stroke="#b4d4e2" stroke-width="2" opacity=".7">
      <path d="m80 0 870 227M420 0l536 223M768 0l195 223" />
    </g>
    <path d="M1270 0h330v428L970 260l-8-29Z" :fill="`url(#${uid}-wall)`" />
    <g fill="#345f7b" stroke="#83b1c9" stroke-opacity=".35">
      <path d="m1340 0-260 229 142 37L1510 0Z" />
      <path d="m1600 12-312 271 157 42 155-143Z" />
    </g>
    <path d="m1306 0-297 232 591 159" stroke="#edfaff" stroke-width="8" />
    <path d="m1321 0-294 226 573 153" stroke="#44bde6" stroke-width="2" />
    <path d="m1484 0-264 271m380-42-168 112" stroke="#5987a0" stroke-width="7" />
    <path d="m1500 0-265 275m365-26-149 98" stroke="#c2dce7" stroke-width="2" />
    <path d="m971 260 629 168v-28L973 237Z" fill="#f0f9fd" />
    <path d="m981 254 619 166" stroke="#78d7ef" stroke-width="3" />

    <g :clip-path="`url(#${uid}-glass-clip)`">
      <path d="M0 105 962 252 0 484Z" :fill="`url(#${uid}-glass)`" />
      <g fill="#a6d3e7" opacity=".28">
        <path
          d="M0 354V212h65v142m28 0V173h49v181m19 0V228h69v126m29-21V193h42v140m18-5V214h79v98m25-8v-91h51v80m24-4v-77h33v69m24-5v-48h37v40"
        />
      </g>
      <path
        d="m50 90 221 355H158L0 180V90Zm346 43 122 249h-42L339 125Zm200 31 72 169h-19l-85-180Z"
        fill="white"
        opacity=".44"
      />
      <path d="M0 379 962 252 0 484Z" :fill="`url(#${uid}-dots)`" />
      <g stroke="#fafefe" stroke-width="9">
        <path d="m44 89 135 354m109-322 88 278m147-251 51 211m151-182 24 142" />
      </g>
      <g stroke="#78b0cd" stroke-width="2" opacity=".6">
        <path d="m50 90 135 354m109-322 88 278m147-251 51 211m151-182 24 142M0 289l962-37M0 403l962-151" />
      </g>
    </g>
    <path d="M0 484 966 251" stroke="#91b8ca" stroke-width="16" />
    <path d="M0 478 966 247" stroke="#f9feff" stroke-width="7" />
    <path d="M0 502 970 260" stroke="#5ca7c8" stroke-width="2" />

    <g :clip-path="`url(#${uid}-floor-clip)`">
      <path d="M0 260h1600v740H0Z" :fill="`url(#${uid}-floor)`" />
      <path d="m970 260-885 740h248l637-740 162 740h293L970 260Z" fill="white" opacity=".25" />
      <path d="m0 764 970-504L0 887Zm970-504 630 225v38L970 260Z" fill="#7aa7be" opacity=".09" />
      <g stroke="#6f9fb7" stroke-opacity=".22" stroke-width="1.2">
        <path
          d="M970 260 0 741m970-481L78 1000m892-740-535 740m535-740-156 740m156-740 285 740m-285-740 630 591m-630-591 630 323"
        />
        <path d="M0 898h1600M0 728h1600M0 600h1600M0 496h1600M0 417h1600M0 355h1600M0 307h1600" />
      </g>
      <path d="m164 1000 779-660 513 160 144 367" stroke="#ffffff" stroke-width="5" stroke-opacity=".86" />
      <path d="m235 1000 719-621 457 139 155 391" stroke="#57b5d4" stroke-width="2" stroke-opacity=".55" />
      <path d="m370 1000 601-535 348 102 115 323" :stroke="`url(#${uid}-lane)`" stroke-width="18" />
      <path d="m376 1000 595-530 342 103 113 321" stroke="white" stroke-width="2" stroke-opacity=".8" />
      <g fill="none" stroke="#f9feff">
        <ellipse cx="982" cy="645" rx="334" ry="111" stroke-width="2" opacity=".6" />
        <ellipse cx="982" cy="645" rx="291" ry="97" stroke-width="1" opacity=".5" />
        <path d="m739 695 46-12m414-60 43-8m-183-56 9-19m-174 203-15 22" stroke-width="5" opacity=".65" />
      </g>
      <g stroke="#5894b0" stroke-width="1.2" opacity=".42">
        <path d="m1010 621-42 39m-20-38 80 34" />
        <path d="M1198 754h58m-29-8v16M451 692h40m-20-6v12M1454 657h35m-18-6v12" />
      </g>
      <g class="field-lane-flow" stroke="#f3ffff" stroke-width="4" stroke-linecap="round">
        <path d="m235 1000 719-621 457 139 155 391" />
      </g>
      <path d="m0 820 512 180H0Z" fill="#15435e" opacity=".035" />
      <path d="m0 990 402-232M30 1000l384-241" stroke="#ffffff" stroke-width="3" opacity=".7" />
    </g>

    <g class="field-landing-marks">
      <ellipse cx="227" cy="967" rx="240" ry="45" :fill="`url(#${uid}-landing)`" />
      <ellipse cx="1398" cy="563" rx="154" ry="30" :fill="`url(#${uid}-landing)`" />
      <g stroke="#ecfdff" stroke-width="2.5">
        <path d="M25 966c30-32 322-45 421-2M52 981c86 30 268 25 350-1" />
        <path d="M1270 559c51-25 172-27 252 1m-224 16c61 15 158 11 194-2" />
      </g>
      <g stroke="#189bc6" stroke-width="3" opacity=".6">
        <path d="m36 955-10 7 24 1m367 14 16-8-24-1m873-220-11 4 19 2m224 7 12 5-18 1" />
      </g>
    </g>

    <path d="M0 0h1600v1000H0Z" :fill="`url(#${uid}-daylight)`" />
    <g class="field-light-motes" fill="#fff">
      <circle cx="326" cy="218" r="2" />
      <circle cx="617" cy="305" r="2.4" />
      <circle cx="1120" cy="384" r="1.8" />
      <circle cx="1232" cy="774" r="2.5" />
      <circle cx="773" cy="727" r="1.5" />
    </g>
    <g class="field-identity" font-family="Bahnschrift, sans-serif">
      <text x="1560" y="961" fill="#508199" font-size="10" text-anchor="end" letter-spacing="3">
        BATTLE FUCK / SKYLINK
      </text>
    </g>
    <g stroke="#e8f8ff" stroke-width="2" opacity=".8">
      <path d="M10 34v-24h24m1532 0h24v24M10 947v32h24m1532 0h24v-32" />
    </g>
    <g class="field-base-rim">
      <path d="M0 996h1600" stroke="#164e6b" stroke-width="8" />
      <path d="M38 987h170m1320 0h35" stroke="#24b6df" stroke-width="2" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const uid = useId();
</script>

<style scoped>
.field-lane-flow {
  stroke-dasharray: 70 1700;
  animation: field-lane-flow 12s linear infinite;
  opacity: 0.8;
}
.field-light-motes {
  animation: field-light-drift 9s ease-in-out infinite alternate;
}
.field-landing-marks {
  animation: field-landing-breathe 6s ease-in-out infinite;
}
@keyframes field-lane-flow {
  to {
    stroke-dashoffset: -1770;
  }
}
@keyframes field-light-drift {
  from {
    opacity: 0.2;
    transform: translateY(6px);
  }
  to {
    opacity: 0.7;
    transform: translateY(-12px);
  }
}
@keyframes field-landing-breathe {
  0%,
  100% {
    opacity: 0.65;
  }
  50% {
    opacity: 1;
  }
}
</style>
