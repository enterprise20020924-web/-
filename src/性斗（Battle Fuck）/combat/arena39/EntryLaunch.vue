<template>
  <div class="a39-launch" role="img" aria-label="开战">
    <div v-for="i in 2" :key="i" class="a39-curtain" :class="{ opposite: i === 2 }">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <path d="M0 0H1092L479 900H0Z" fill="var(--ink)" />
        <path d="M0 0H1020L1000 29Q377 9 0 480M0 661Q201 410 821 325L428 900H0Z" fill="var(--pool)" />
        <path d="M0 5Q359 99 775-3H0M-10 871Q64 382 689 156Q232 199-10 401" fill="var(--wash)" />
        <path d="M-7 646Q291 107 934 78Q355 145-7 716M49 963Q212 571 614 518L502 900Z" fill="var(--line)" />
        <path d="M0 519Q181 166 716 95Q270 137-1 426M-18 780Q73 506 504 296Q107 503-18 829" fill="var(--wash)" />
        <path d="M-1 632Q291 108 914 73M-11 688Q197 314 493 251" stroke="#f4ffff" stroke-width="3" />
        <path d="M-23 629Q280 79 922 64" stroke="#acecff" stroke-width="9" stroke-dasharray="1.8 9" />
        <path d="M1093-9 511 943 360 962ZM927 83 606 604 634 507Z" fill="var(--flare)" />
        <path d="M1088-9 509 935M1013-9 462 923" stroke="#fffced" stroke-width="3" />
        <path d="M986-9 434 923" stroke="var(--line)" stroke-width="9" stroke-dasharray="2 12" />
        <path
          d="M151 107 157 142 195 147 157 155 148 189 140 156 107 148 142 142ZM341 590 348 618 377 624 347 630 341 669 334 634 298 626 334 618Z"
          fill="var(--flare)"
        />
      </svg>
    </div>
    <div class="a39-starcharge" aria-hidden="true"></div>
    <svg class="a39-orbit-lock" viewBox="-450 -450 900 900" fill="none" aria-hidden="true">
      <g class="rotate-rim">
        <circle r="327" stroke="#fef8da" stroke-width="1.8" stroke-dasharray="326 26 140 18" />
        <circle r="344" stroke="#ffd990" stroke-width="13" stroke-dasharray="2.6 11.6" />
        <circle r="373" stroke="var(--line)" stroke-width="3.5" stroke-dasharray="348 42" />
        <g v-for="i in 8" :key="i" :transform="'rotate(' + i * 45 + ')'">
          <path d="M0-419 14-373-2-335-17-374Z" fill="var(--flare)" />
          <path d="M0-419 14-373-2-335Z" fill="#fffbde" />
          <path d="M-3-314-32-280 0-189 26-280Z" fill="var(--line)" opacity=".4" />
        </g>
      </g>
      <g class="rotate-lens">
        <path d="M-308-3A308 308 0 0 1-25-307Q-283-242-308-3M308 3A308 308 0 0 1 25 307Q283 242 308 3" fill="#fff9dc" />
        <circle r="286" stroke="var(--line)" stroke-width="6" stroke-dasharray="99 12 19 10" />
        <path
          d="M-310 38C-317 368 207 457 307 77Q124 463-310 38M300-62Q243-316-126-337C122-350 272-300 300-62"
          fill="var(--line)"
        />
      </g>
    </svg>
    <svg class="a39-takeoff" viewBox="-460 -210 920 420" fill="none" aria-hidden="true">
      <defs>
        <path
          id="a39-kai"
          d="M17 30 241 6 218 43 0 65ZM-7 106 243 77 220 113-31 148ZM54 53 99 43 94 102Q93 196-29 237 48 171 49 108ZM145 41 187 33 181 193 133 237Z"
        />
        <path
          id="a39-zhan"
          d="M39 26 75 10 69 96 33 108ZM60 49 117 34 104 67 58 78ZM10 108 119 85 108 188-5 215ZM41 132 36 173 77 163 80 123ZM97 90 255 34 235 75 104 127ZM114 10 153-1C155 89 175 162 213 181L242 134 229 237C156 220 126 142 114 10ZM198 85 231 98Q171 212 69 244 168 167 198 85ZM173 3 224 15 202 43 172 24Z"
        />
        <path
          id="a39-brush"
          d="M-457 129Q-295-104-49-112L436-152 353-48 449-66 277 99 65 128 112 101-404 169-317 98Z"
        />
        <clipPath id="a39-high"><path d="M-60-65H340V44L-60 109Z" /></clipPath>
        <clipPath id="a39-mid"><path d="M-60 108 340 43V112L-60 174Z" /></clipPath>
        <clipPath id="a39-low"><path d="M-60 173 340 111V315H-60Z" /></clipPath>
      </defs>
      <g class="a39-ink-splash">
        <use href="#a39-brush" fill="var(--line)" transform="translate(-4 21)" />
        <use href="#a39-brush" fill="var(--stroke)" />
        <path d="M-425 85Q-234-118 60-130L-175-89Q-313-46-425 85M118 132Q253 102 402-16L296 95Z" fill="var(--flare)" />
        <path d="M-366 139 189 70-422 196ZM94-142 431-177 361-152Z" fill="#fffbd5" />
        <path d="M-418 178Q74 192 447-80Q197 183-418 178Z" fill="var(--line)" />
      </g>
      <g class="a39-letters">
        <g
          v-for="(letter, i) in ['#a39-kai', '#a39-zhan']"
          :key="letter"
          :transform="i ? 'translate(22 -127) skewX(-12)' : 'translate(-219 -113) skewX(-12)'"
        >
          <g :class="i ? 'a39-glyph right' : 'a39-glyph left'">
            <use class="a39-type-echo" :href="letter" stroke="currentColor" stroke-width="3" />
            <g v-for="part in ['high', 'mid', 'low']" :key="part" :class="'band-' + part">
              <g :clip-path="'url(#a39-' + part + ')'">
                <use
                  :href="letter"
                  fill="var(--stroke)"
                  stroke="var(--stroke)"
                  stroke-width="18"
                  transform="translate(-3 9)"
                />
                <use :href="letter" fill="var(--edge)" stroke="var(--stroke)" stroke-width="14" />
                <use :href="letter" fill="currentColor" transform="translate(0 -5)" />
              </g>
            </g>
            <use class="a39-whole-letter" :href="letter" fill="currentColor" transform="translate(0 -5)" />
          </g>
        </g>
      </g>
      <g class="a39-finish-mark">
        <path d="M-351-28C-186 242 254 133 428-28Q216 206-122 115Q-302 76-351-28Z" fill="var(--flare)" />
        <path d="M-238 83Q40 199 327 46Q62 215-238 83Z" fill="#fffde7" />
        <path d="M315-120 324-60 386-45 325-33 306 34 297-28 246-39 297-55Z" fill="#fffef4" />
        <path d="M-318-101-307-54-250-46-313-37-330 16-337-34-390-42-338-56Z" fill="var(--flare)" />
      </g>
    </svg>
    <svg class="a39-leaving-stars" viewBox="-640 -360 1280 720" fill="none" aria-hidden="true">
      <g
        v-for="n in 15"
        :key="n"
        :transform="'rotate(' + (24 * n + 6) + ') translate(0 -' + (156 + (n % 4) * 51) + ')'"
      >
        <path v-if="n % 3" d="M-3-72 7 7-7-3Z" fill="#fffee4" />
        <path v-else d="M-29 1-7-5 0-43 8-5 34 0 6 7-3 38-9 7Z" fill="var(--flare)" />
        <path d="M14-40 21-69 20-39 14-23Z" fill="var(--line)" />
      </g>
    </svg>
  </div>
</template>

<style src="./launch.scss" lang="scss"></style>
