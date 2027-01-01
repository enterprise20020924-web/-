<template>
  <svg class="kisaragi-panel-art" viewBox="0 0 600 274" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs>
      <linearGradient :id="uid+'wine'" x2="1" y2=".3">
        <stop stop-color="var(--bill-base)"/>
        <stop offset=".53" stop-color="var(--bill-mid)"/>
        <stop offset="1" stop-color="var(--bill-base)"/>
      </linearGradient>
      <linearGradient :id="uid+'gold'" x2=".81" y2=".74">
        <stop stop-color="#ffdc76"/>
        <stop offset=".32" stop-color="#ffefa9"/>
        <stop offset=".44" stop-color="#fff8d6"/>
        <stop offset=".65" stop-color="#b9751c"/>
        <stop offset=".81" stop-color="#ffe487"/>
        <stop offset="1" stop-color="#e5a43c"/>
      </linearGradient>
      <pattern :id="uid+'thread'" x="0" y="0" width="30" height="12" patternUnits="userSpaceOnUse">
        <path d="M-15 6Q-7.5 -4 0 6T15 6 30 6 45 6" stroke="#ffe8a6" stroke-width=".67"/>
      </pattern>
      <g :id="uid+'rose'" stroke="#ffdb86">
        <ellipse v-for="i in 16" :key="i" :transform="'rotate('+i*11.25+')'" rx="81" ry="42.5"/>
        <circle r="91" stroke-width="1.4"/>
        <circle r="88" stroke-width="5" stroke-dasharray="1 4"/>
        <circle r="36"/>
      </g>
    </defs>
    <path d="M19 6H593L584 256 0 272Z" fill="#081443" opacity=".8"/>
    <path d="M9 2H580L599 21V252L582 269H24L2 247V11Z" :fill="'url(#'+uid+'gold)'"/>
    <path d="M12 6H578L595 23V250L580 265H26L6 245V13Z" :fill="'url(#'+uid+'wine)'"/>
    <path d="M16 12H573L589 27V245L575 259H30L12 241V17Z" stroke="#ffe59a" stroke-width="1.3"/>
    <path d="M17 16H569L583 30V241L570 252H32L18 238Z" stroke="#ffe59a" stroke-opacity=".52"/>
    <path d="M18 18H179L65 253H30L17 236ZM457 17H566L582 35V244L569 253H432L544 79Z" :fill="'url(#'+uid+'thread)'" opacity=".15"/>
    <use :href="'#'+uid+'rose'" transform="translate(109 132) scale(.93 1.22)" opacity=".13"/>
    <use :href="'#'+uid+'rose'" transform="translate(481 131) scale(1.1 1.19)" opacity=".13"/>
    <path d="M13 65V18H80L68 22H21V58ZM587 199V243L574 257H535L544 251H571L581 240V208Z" fill="#ffe594"/>
    <path d="M175 5H421L402 11H193ZM180 266H419L396 260H195Z" fill="#f8ca63"/>
    <path d="M50 8H124M480 266H545" stroke="#ff4665" stroke-width="6"/>
  </svg>
</template>
<script setup lang="ts">
import {useId} from 'vue';
const uid = 'note-' + useId();
</script>
