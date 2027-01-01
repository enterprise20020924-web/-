<template>
  <svg class="souvenir" viewBox="0 0 124 96" fill="none" aria-hidden="true">
    <g class="halo" stroke="#fff">
      <circle cx="62" cy="48" r="44" stroke-dasharray="51 12 2 2 2 4 56 8" opacity=".9" />
      <circle cx="62" cy="48" r="37" stroke-dasharray="2 4" stroke-width="3" opacity=".48" />
    </g>
    <g class="object" transform="rotate(-10 62 48)" stroke="#0a205b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <g v-if="page === 'dashboard'">
        <path d="M54 13V4H70V13M83 24 90 17 96 24 90 31" fill="var(--sky)" />
        <circle cx="62" cy="48" r="34" fill="#e5faff" />
        <circle cx="62" cy="48" r="29" fill="#1155e3" />
        <path d="M32 48H92M62 19V77M43 29 81 67M43 67 81 29" stroke="#fff" stroke-width="1.4"/>
        <circle cx="62" cy="48" r="24" fill="#071962" stroke="none" />
        <path d="M62 26V48L77 54" stroke="#fff" stroke-width="4.1" />
        <path d="M50 60 83 27" stroke="var(--sky)" stroke-width="2.6"/>
        <circle cx="62" cy="48" r="4" fill="#ffe444" />
      </g>
      <g v-else-if="page === 'skills'">
        <path d="M20 24 58 33 77 80Q49 66 16 68Z" fill="#957bff"/>
        <path d="M22 15 62 30 97 15 106 65 72 76 22 64Z" fill="#fff"/>
        <path d="M62 30 72 76 106 65 97 15Z" fill="#dcbcff"/>
        <path d="M30 30 46 36M31 39 49 44M34 49 53 54M85 56 96 52" stroke="#7968e3"/>
        <path d="M68 6 76 30 99 38 76 45 67 70 60 45 37 38 60 30Z" fill="#fff"/>
        <path d="M68 18 71 34 88 38 71 41 68 58 64 41 51 38 64 34Z" fill="#ffd33b" stroke="none" />
      </g>
      <g v-else-if="page === 'inventory'">
        <path d="M46 32V21Q46 13 54 13H71Q79 13 79 21V32H72V22H53V32Z" fill="#81f9ff" />
        <path d="M24 35H96V77H29L24 74Z" fill="#ff991d"/>
        <path d="M31 35H102V74H31Z" fill="#ffe657"/>
        <path d="M24 29H100L102 49 31 51 24 46Z" fill="#fff"/>
        <path d="M24 29 31 32V51L24 46Z" fill="#93e6ff"/>
        <path d="M43 29H50V75H43ZM85 29H92V75H85Z" fill="#1848df"/>
        <rect x="58" y="44" width="17" height="14" rx="2.5" fill="#fff" />
        <path d="M64 51H69" stroke-width="4"/>
      </g>
      <g v-else-if="page === 'quest'">
        <path d="M36 78 48 13" stroke-width="5" stroke="#fff"/>
        <path d="M47 16Q68 8 78 24 91 38 108 28L94 56Q75 69 63 50 56 39 40 44Z" fill="#f9fffc" />
        <path d="M79 25 66 52Q78 68 94 56L108 28Q92 38 79 25" fill="#00cbb7"/>
        <path d="M45 24Q55 19 65 26" stroke="#2ccfb8" stroke-width="5" />
        <path d="M62 56 73 69 101 46" stroke="#15216c" stroke-width="11"/>
        <path d="M62 56 73 69 101 46" stroke="#ffda41" stroke-width="6"/>
      </g>
      <g v-else-if="page === 'relationship'">
        <path d="M19 33 59 8 98 33V75H19Z" fill="#fe6a93"/>
        <path d="M29 21H91V61H29Z" fill="#fff"/>
        <path d="M59 32C49 13 20 33 59 59 101 33 69 13 59 32Z" fill="#f92973"/>
        <path d="M19 33 60 58 98 33V75H19Z" fill="#ffc2da"/>
        <path d="M19 75 53 53Q59 49 65 53L98 75Z" fill="#fff"/>
        <path d="M96 14C88 1 69 16 96 30 122 14 103 1 96 14Z" fill="#fff"/>
      </g>
      <g v-else-if="page === 'map'">
        <path d="M27 24 53 13 79 26 100 17 105 68 81 79 55 66 22 77Z" fill="#feffff"/>
        <path d="M53 13 79 26 81 79 55 66Z" fill="#93fddf"/>
        <path d="M30 58Q40 32 53 48 65 67 87 43" stroke="#1559d9" stroke-dasharray="4 4" stroke-width="3"/>
        <path d="M84 55S64 32 64 24C64-1 103-2 103 24Q103 35 84 55Z" fill="#ff4e7d"/>
        <circle cx="84" cy="23" r="8" fill="#fff" />
        <circle cx="30" cy="58" r="5" fill="#ffd349"/>
      </g>
      <g v-else-if="page === 'shop'">
        <path d="M32 29H88L101 75 82 82 23 73Z" fill="#ffbb21"/>
        <path d="M32 29H84L82 82 23 73Z" fill="#fff"/>
        <path d="M44 36V21C44 1 72 1 72 21V36" stroke="#092b7a" stroke-width="5"/>
        <path d="M42 46 69 48 60 67 44 65Z" fill="#ffcc31"/>
        <path d="M84 32 99 20 112 37 96 54 84 45Z" fill="#ff6591"/>
        <circle cx="93" cy="33" r="2" fill="white"/>
      </g>
      <g v-else-if="page === 'cg'">
        <path d="M41 21 101 24 96 82 36 80Z" fill="#ffaedb" />
        <path d="M22 15H89V77H22Z" fill="#fff" />
        <path d="M27 20H84V62H27Z" fill="#72f8ff"/>
        <circle cx="69" cy="33" r="8" fill="#ffda4a" stroke="none" />
        <path d="M27 60 45 33 61 53 72 45 84 57V62H27Z" fill="#1058e5" />
        <path d="M31 69H53" stroke-width="2"/>
        <path d="M90 3 95 19 111 24 95 28 90 45 85 28 69 24 85 19Z" fill="#fff" />
      </g>
      <g v-else>
        <path d="M27 25H99M27 49H99M27 73H99" stroke-width="7" stroke="var(--sky)"/>
        <g fill="white"><circle cx="48" cy="25" r="10"/><circle cx="83" cy="49" r="10"/><circle cx="57" cy="73" r="10"/></g>
        <path d="M48 22V28M83 46V52M57 70V76" stroke-width="3"/>
      </g>
    </g>
    <path d="m13 42 2 8 7 2-7 2-2 8-2-8-8-2 8-2Zm92 10 3 9 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="#fff"/>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ page: string }>();
</script>

<style scoped>
.souvenir {
  width: 33%;
  height: 100%;
  margin-inline: 1% 6%;
  flex: none;
  overflow: visible;
  pointer-events: none;
  filter: drop-shadow(1px 3px #0509344d);
}
.halo { transform-origin: 62px 48px; }
@media (prefers-reduced-motion: no-preference) {
  .halo { animation: page-spin 16s linear infinite; }
  .object { animation: page-drop .55s cubic-bezier(.22,1.3,.5,1) backwards; }
}
@keyframes page-spin { to { transform: rotate(360deg); } }
@keyframes page-drop { from { opacity: 0; translate: 30px -9px; rotate: 12deg; } }
</style>
