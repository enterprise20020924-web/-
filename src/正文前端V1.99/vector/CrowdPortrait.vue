<template>
  <svg
    viewBox="0 0 200 200" width="100%" height="100%"
    class="crowd-portrait" aria-hidden="true" focusable="false"
    style="--rim: var(--chat-pop, var(--p-strong, #27d7ff)); display: block; pointer-events: none"
    stroke-linejoin="round" fill="#080811"
  >
    <defs>
      <pattern :id="id + '-mesh'" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <circle cx="1.8" cy="1.8" r="1.05" fill="var(--rim)"/>
      </pattern>
      <path
        :id="id + '-bust'"
        d="M4 200Q6 175 24 166L62 149Q74 144 75 136L76 120
           L62 108Q57 103 54 86C48 87 46 83 44 77L40 65Q38 55 47 58
           L46 46Q45 27 60 16Q73 6 94 6H106Q127 6 140 16Q155 27 154 46
           L153 58Q162 55 160 65L156 77C154 83 152 87 146 86Q143 103 138 108
           L124 120 125 136Q126 144 138 149L176 166Q194 175 196 200Z"
      />
      <path
        :id="id + '-mark'"
        d="M73 65 79 44 93 38 124 36 141 45 138 63 126 77 111 84 104 96 89 98
           93 78 114 64 119 55 114 51 99 53 93 64ZM88 103 106 101 102 117 83 120Z"
      />
    </defs>
    <use :href="'#' + id + '-bust'" transform="translate(-3 2)" stroke="var(--rim)" stroke-width="6"/>
    <use :href="'#' + id + '-bust'" stroke="#fffef9" stroke-width="3.8" paint-order="stroke"/>
    <path fill="#222230" d="M49 56 49 39Q53 15 86 10L58 36 67 32ZM144 81 136 105 113 124Z
      M76 119 91 130Q100 134 109 130L124 119 125 136 92 155 106 139 89 136Z
      M10 197Q16 176 30 168L70 148 47 170 66 164 25 197Z"/>
    <path :fill="`url(#${id}-mesh)`" opacity=".58"
      d="M52 46 81 13 59 65 69 60 58 88ZM112 122 146 62 137 101Z
         M38 199 123 128 103 161 132 149 176 171 190 199Z"/>
    <path fill="var(--rim)" d="M50 47 52 30 62 20 81 12 62 27 69 25ZM144 90 137 106 120 118Z
      M12 197 27 175 81 147 44 175 60 171ZM136 153 165 164 178 180Z"/>
    <path fill="#fffef9" d="M53 32 61 20 74 16ZM24 177 37 165 69 152Z"/>
    <g transform="translate(-5 -6)">
      <use :href="'#' + id + '-mark'" fill="var(--rim)" transform="translate(4 3)" />
      <use :href="'#' + id + '-mark'" fill="#fffefa" stroke="#090811" stroke-width="2.8" paint-order="stroke"/>
      <path d="m73 65 13-16-6 13Zm45-29 15 7-6-1Z" fill="var(--rim)"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const id = 'crowd-' + useId();
</script>
