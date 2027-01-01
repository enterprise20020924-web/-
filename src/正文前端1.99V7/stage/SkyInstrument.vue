<template>
  <svg v-if="part === 'dial'" class="sky-clock" viewBox="0 0 220 68" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid + '-ink'" x1="0" x2="1" y1="0" y2=".2">
        <stop stop-color="#0b132c"/>
        <stop offset=".61" stop-color="#17233f" stop-opacity=".96"/>
        <stop offset="1" stop-color="#0c1935" stop-opacity=".74"/>
      </linearGradient>
      <linearGradient :id="uid + '-brass'" x1="0" y1="0" x2=".58" y2="1">
        <stop stop-color="#b98445" />
        <stop offset=".32" stop-color="#fff8d5" />
        <stop offset=".67" stop-color="#e9bf75" />
        <stop offset="1" stop-color="#fff2cb" />
      </linearGradient>
      <radialGradient :id="uid + '-sky'" cx=".34" cy=".26" r=".8">
        <stop :stop-color="midnight ? '#6765b5' : '#41719b'" />
        <stop offset=".58" stop-color="#192d54" />
        <stop offset="1" stop-color="#0b1127" />
      </radialGradient>
    </defs>
    <path d="M0 0H219L205 30H196L170 57H55L47 62H0Z" :fill="'url(#' + uid + '-ink)'" />
    <path d="M0 62H47L55 57H170L196 30H205L219 0M53 30H185L202 13" stroke="#e9c991" stroke-width=".9"/>
    <path d="M55 54H170L189 35H54ZM59 3H205L179 28H59Z" fill="#a5cbff" opacity=".06"/>
    <path d="M49 60H111L86 62H46ZM182 49 198 32H202L186 49ZM205 26 214 5H218Z" :fill="'url(#' + uid + '-brass)'"/>
    <path d="M64 30H178M119 60H162" stroke="#ffebbe" stroke-dasharray="1 5" opacity=".64"/>
    <path d="M184 25 186 29 191 30 186 31 184 36 182 31 177 30 182 29Z" fill="#fff4da" />
    <g transform="translate(32 32)">
      <circle r="26" fill="#11172a" :stroke="'url(#' + uid + '-brass)'" stroke-width="1.3" />
      <circle r="22.7" stroke="#fce0a7" stroke-dasharray=".83 2.14" stroke-width="2.3"/>
      <circle r="19.6" :fill="'url(#' + uid + '-sky)'" stroke="#9f8967" stroke-width=".7"/>
      <path d="M0-29 2-25 0-19-2-25ZM-29 0-25-2-19 0-25 2ZM0 29 2 25 0 19-2 25ZM29 0 25-2 19 0 25 2Z" fill="#fff1c8" />
      <g :transform="'rotate(' + angle + ')'">
        <path d="M0-24 4-14 0-17-4-14ZM0 19 2 14-2 14Z" fill="#ffcf70" />
        <path d="M0-29V-19" stroke="white"/>
      </g>
      <ellipse rx="32" ry="9.3" transform="rotate(-33)" stroke="#ffe0a8" stroke-width=".85"/>
      <ellipse rx="18" ry="7.3" transform="rotate(51)" stroke="#b3d8ff" stroke-width=".7" opacity=".58"/>
      <g v-if="midnight">
        <path d="M2-10A10.5 10.5 0 1 0 10 4 10 10 0 0 1 2-10Z" fill="#fff7d8"/>
        <path d="M8-11 9-7 13-6 9-5 8-1 7-5 3-6 7-7Z" fill="#c1f5ff"/>
      </g>
      <g v-else>
        <path d="M0-15 3-7 11-11 7-3 15 0 7 3 11 11 3 7 0 15-3 7-11 11-7 3-15 0-7-3-11-11-3-7Z" :fill="'url(#' + uid + '-brass)'"/>
        <circle r="7" fill="#ffcf73" stroke="#463529" />
        <circle r="5.3" fill="#fff6d7" />
      </g>
      <circle cx="22" cy="-9" r="2" fill="#fff9d5" />
      <path d="M-22 7-21 13-15 14-21 15-22 21-23 15-29 14-23 13Z" fill="white" />
    </g>
  </svg>
  <svg v-else-if="part === 'dock'" class="sky-tools-art" viewBox="0 0 176 44" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid" x2="0" y2="1">
        <stop stop-color="#2c3c5b" stop-opacity=".96" />
        <stop offset="1" stop-color="#0a1025" stop-opacity=".93" />
      </linearGradient>
    </defs>
    <path d="M1 22 14 3H176V40H14Z" :fill="'url(#' + uid + ')'" stroke="#dec495" stroke-width=".9"/>
    <path d="M9 22 18 6H176M9 22 18 37H176" stroke="#8291a9" stroke-opacity=".38"/>
    <path d="M0 22 7 12 5 22 7 32ZM13 41H81L43 43H16Z" fill="#ffe0a0" />
  </svg>
  <svg v-else-if="part === 'reader'" class="reader-crown" viewBox="0 0 348 58" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M0 0H348V53H224L216 57H0Z" fill="#12213c" />
    <path d="M0 0H160L113 54H0ZM348 0H254L221 53H348Z" fill="#90bcff" opacity=".08" />
    <path d="M48 2Q74 66 203 23T354 31M78-6Q111 62 290 8" stroke="#ffe6b4" opacity=".21" />
    <path d="M0 55H147L155 51H348M0 52H97M186 54H339" stroke="#e7c28c" />
    <path d="m171 48 8 3-8 3-8-3Zm18-35 1 4 5 1-5 1-1 5-1-5-5-1 5-1Z" fill="#ffe6b4" />
    <g transform="translate(29 27)" stroke="#f6d69b">
      <circle r="19" stroke-dasharray="26 4 2 4" />
      <circle r="15.5" stroke-dasharray="1 3" />
      <path d="M0-13 12 0 0 13-12 0Z" />
      <path d="M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z" fill="#ffdfa2"/>
    </g>
  </svg>
  <svg v-else-if="part === 'track'" class="sky-track" viewBox="0 0 62 340" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M4 0Q58 170 4 340" stroke="#0b142d" stroke-width="3" opacity=".38"/>
    <path d="M4 0Q58 170 4 340" stroke="#ffdf9d" />
    <path d="M9 0Q66 170 9 340" stroke="#fff2cd" stroke-dasharray=".8 5" />
    <path d="M0 9 7 2 12 8 8 16ZM7 324 12 332 7 338 1 331Z" fill="#ffdf9d" stroke="#594735" />
  </svg>
  <svg v-else-if="part === 'badge'" class="sky-badge" viewBox="0 0 50 32" fill="none" aria-hidden="true">
    <g class="sky-bezel" stroke="var(--badge-tone)" opacity=".66">
      <path d="M5 26A21 21 0 0 1 45 26M8 26A18 18 0 0 1 42 26" opacity=".62" stroke-width=".8" stroke-dasharray="2 2"/>
      <path d="M8 26Q1 19 12 9M42 26Q49 19 38 9"/>
      <path d="m4 20 2-2 2 2-2 2Zm38 0 2-2 2 2-2 2Z" fill="var(--badge-tone)" stroke="none"/>
    </g>
    <g transform="translate(12.5 3.5) scale(.78125)">
      <g v-if="badge === 'chest'">
        <path d="M2.8 9 15 3l13 6-12.6 6.2Z" fill="currentColor"/>
        <path d="M3 11 14.5 17v12L3 22.8Z" fill="currentColor" opacity=".83"/>
        <path d="m17 17 11.8-6v11.8L17 29Z" fill="var(--badge-tone)"/>
        <path d="M7.7 6.7 20.4 13v5l3-1.5v-5L10.8 5.1Z" fill="var(--badge-shadow)"/>
        <path d="M8 18.5v4.8m-2.3-3.6 4.8 2.5" stroke="var(--badge-shadow)" stroke-width="1.5"/>
        <path d="M25.5 1 27 5l4 1.5-4 1.5-1.5 4L24 8l-4-1.5L24 5Z" fill="var(--badge-tone)" stroke="var(--badge-shadow)" stroke-width=".9"/>
      </g>
      <g v-else-if="badge === 'trace'">
        <path d="M3 21q-3 10 12 2T29 8Q28 4 16 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M13 2 16 11 24 14 16 17 13 26 10 17 2 14 10 11Z" fill="currentColor" stroke="var(--badge-shadow)" stroke-width="1"/>
        <path d="M13 6v8H6l5-2Zm0 15v-7h7l-5 2Z" fill="var(--badge-tone)"/>
        <path d="M23 0 24.5 4.7 29 6l-4.5 1.5L23 12l-1.5-4.5L17 6l4.5-1.3Zm2 18 1.8 4.6L31 24l-4.2 1.4L25 30l-1.5-4.6L19 24l4.5-1.4Z" fill="var(--badge-tone)"/>
        <circle cx="5" cy="25" r="2.4" fill="var(--badge-tone)" stroke="var(--badge-shadow)"/>
      </g>
      <g v-else-if="badge === 'star'">
        <g fill="none" stroke="var(--badge-tone)" stroke-width="1.6"><circle cx="16" cy="16" r="12" stroke-dasharray="16 3"/><ellipse cx="16" cy="16" rx="16.5" ry="7" transform="rotate(-34 16 16)"/></g>
        <path d="m16 0 2.5 11.5 6-3-4 5L30 16l-9.5 2.5 4 5-6-3L16 32l-2.5-11.5-6 3 4-5L2 16l9.5-2.5-4-5 6 3Z" fill="currentColor" stroke="var(--badge-shadow)" stroke-width=".9" stroke-linejoin="round"/>
        <path d="m16 11 4 5-4 5-4-5Z" fill="var(--badge-shadow)"/>
        <circle cx="28" cy="7" r="2.2" fill="var(--badge-tone)"/>
      </g>
      <g v-else-if="badge === 'map'">
        <path d="m2 10 8-4v18l-8 4Zm10-4 8 4v18l-8-4Zm10 4 8-4v18l-8 4Z" fill="currentColor"/>
        <path d="m3 23 5-5 8 2 4-3" stroke="var(--badge-shadow)" stroke-width="1.6" fill="none" stroke-dasharray="3 1.5"/>
        <path d="M22 20Q14 12 14 8a8 8 0 0 1 16 0q0 4-8 12Z" fill="var(--badge-tone)" stroke="var(--badge-shadow)" stroke-width="1.7"/>
        <circle cx="22" cy="8" r="3.2" fill="var(--badge-shadow)"/>
      </g>
      <g v-else-if="badge === 'overview'">
        <path d="M2 6h28v18l-3 3H2Z" fill="currentColor"/>
        <path d="M5 9h22v15H5Z" fill="var(--badge-shadow)"/>
        <path d="M11 3h10v5H11Zm8 10h6v2h-6Zm0 4h4v2h-4Z" fill="var(--badge-tone)"/>
        <circle cx="11.5" cy="14" r="3.4" fill="currentColor"/><path d="M6 22q.5-8 11 0Z" fill="currentColor"/>
        <path d="m26 18 1.7 4.3L32 24l-4.3 1.6L26 30l-1.7-4.4L20 24l4.3-1.7Z" fill="var(--badge-tone)" stroke="var(--badge-shadow)" stroke-width="1"/>
      </g>
      <path v-else d="M8 2H24V30H8ZM13 26h6M13 6h6" stroke="currentColor" stroke-width="2"/>
    </g>
  </svg>
  <svg v-else class="sky-facet" :viewBox="compact ? '9 0 44 44' : '0 0 62 58'" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid + '-metal'" x1=".2" x2=".6" y1="0" y2="1">
        <stop stop-color="#fff6d9"/>
        <stop offset=".39" stop-color="#d7b77b"/>
        <stop offset=".67" stop-color="#a58452"/>
        <stop offset="1" stop-color="#fff2c6"/>
      </linearGradient>
      <linearGradient :id="uid + '-face'" x2=".28" y2="1">
        <stop stop-color="var(--jewel, #414f6b)"/>
        <stop offset=".76" stop-color="#101a32" />
        <stop offset="1" stop-color="#20283c" />
      </linearGradient>
    </defs>
    <path d="M31 0 45 7 53 22 46 35 31 44 16 35 9 22 17 7Z" fill="#111b31" />
    <path d="M31 0 35 4H27ZM9 22 14 16V28ZM53 22 48 16V28Z" :fill="'url(#' + uid + '-metal)'" />
    <circle cx="31" cy="22" r="18.7" :fill="'url(#' + uid + '-face)'" :stroke="'url(#' + uid + '-metal)'" stroke-width="1.4" />
    <path d="M15 20A16 16 0 0 1 46 16Q28 14 15 28Z" fill="#e5eeff" opacity=".09"/>
    <circle class="sky-bezel" cx="31" cy="22" r="16.1" stroke="#f5dfa9" stroke-width=".8" stroke-dasharray="11 2 1 5 8 3 1 7 2 11" opacity=".76" />
    <path d="M31 0 34 4 31 8 28 4Z" fill="#fff3c3" />
    <g v-if="!compact">
      <path d="M0 46 7 38H55L62 46 55 55H7Z" fill="#091127" fill-opacity=".96" />
      <path d="M2 46 8 39H54L60 46 54 54H8Z" :stroke="'url(#' + uid + '-metal)'" stroke-width=".8"/>
      <path d="M0 46 5 43V49ZM62 46 57 43V49ZM27 55H35L31 58Z" fill="#eed198" />
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';

defineProps<{
  part: 'dial' | 'dock' | 'reader' | 'track' | 'key' | 'badge';
  angle?: number;
  midnight?: boolean;
  compact?: boolean;
  badge?: string;
}>();
const uid = 'instrument-' + useId();
</script>
