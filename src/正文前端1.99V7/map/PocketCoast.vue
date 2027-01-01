<template>
  <svg v-once class="chart-coast" viewBox="0 0 1672 941" fill="none" aria-hidden="true">
    <defs>
      <path :id="uid + '-land'" :d="coast" vector-effect="non-scaling-stroke"/>
      <clipPath :id="uid + '-coast'" clipPathUnits="objectBoundingBox">
        <path :d="coast" :transform="'scale(' + 1 / 1672 + ' ' + 1 / 941 + ')'"/>
      </clipPath>
    </defs>
    <g stroke-linejoin="round">
      <use :href="'#' + uid + '-land'" stroke="var(--bay-lagoon)" stroke-width="27" opacity=".23"/>
      <use :href="'#' + uid + '-land'" stroke="var(--bay-lagoon)" stroke-width="14" opacity=".41"/>
      <use :href="'#' + uid + '-land'" stroke="#f6ffff" stroke-width="6" opacity=".35" stroke-dasharray="34 4 9 2 15 3"/>
      <use :href="'#' + uid + '-land'" stroke="#edffff" stroke-width="2.5" opacity=".85"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ uid: string }>();
// Trace the island rather than the rectangular sea surrounding the 1672 × 941 map.
const coast = [
  'M0 613 12 574 25 570 68 486 76 455 90 449 131 366 136 331 154 324 203 225 210 199 227 195 248 150 264 130 279 100 333 81 348 71 368 80',
  'Q400 66 422 47L445 41 451 32 463 36 475 26 487 30 502 12 516 8 531 21 545 13 558 31 587 19 602 35 610 30 625 49 649 61 662 49 676 67 710 64 784 89',
  'H830L835 62 841 89H910V51L930 45 931 29 983 27 988 46 1002 48 1005 89H1042V48L1054 45 1056 30 1106 28 1111 46 1125 48 1136 89',
  'H1145L1152 77 1167 78 1170 89H1295L1305 78 1318 81 1321 96 1408 143 1424 138 1435 157 1464 210 1475 209 1486 232 1490 253 1576 408 1590 410 1599 447 1617 486 1629 490 1640 518 1639 532 1658 568 1672 580V661',
  'L1650 677 Q1639 737 1580 786L1531 808 1493 830 1479 846 1555 879 1548 904 1525 928 1417 883 1368 910Q1307 947 1256 890L1220 859 1169 857 1084 857 1058 839 1063 744 1010 721 962 717 937 750 891 749 886 806',
  'L911 808 925 765 938 815 964 839 970 879 945 895 883 894 872 941H763L770 891H706L679 865 702 832 713 815 728 765 748 811 779 806 781 742 724 752 713 714',
  'Q684 700 648 720L606 731 494 763 436 790 337 791 283 756 147 755 98 740 82 701 0 662Z',
].join(' ');
</script>
