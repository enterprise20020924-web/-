<template>
  <svg class="roster-vault" viewBox="0 0 440 254" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient :id="id + '-halo'">
        <stop stop-color="currentColor" stop-opacity=".45"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </radialGradient>
      <linearGradient :id="id + '-beam'" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="currentColor" stop-opacity="0"/>
        <stop offset="1" stop-color="currentColor" stop-opacity=".28"/>
      </linearGradient>
    </defs>
    <g stroke="currentColor" opacity=".48">
      <path d="M-12 188Q134 166 270 79T475 12M-20 195Q114 179 262 92T481 15"/>
      <path d="M-45 135Q103 137 226 213T450 231M1 237Q113 243 204 170T421 110" stroke-dasharray="22 5 2 5"/>
      <path d="m2 152 103 50 74-41 85 36M45 121l61 31 82-45 51 28M356 95l87-46M362 229l82-46" stroke-opacity=".54"/>
      <circle cx="105" cy="202" r="4"/><circle cx="180" cy="161" r="2.5"/>
      <circle cx="106" cy="152" r="2.5"/><circle cx="188" cy="107" r="3.5"/>
    </g>
    <g transform="translate(310 185)">
      <ellipse rx="143" ry="68" :fill="'url(#' + id + '-halo)'"/>
      <g stroke="currentColor">
        <ellipse rx="139" ry="54" stroke-dasharray="66 8 2 8" opacity=".56"/>
        <ellipse rx="112" ry="44" stroke-dasharray="2 4"/>
        <ellipse rx="103" ry="39" stroke-opacity=".66"/>
        <ellipse rx="71" ry="26" stroke-width="2"/>
        <path d="M-133 0h27m211 0h28M0 30v16M-88 0l88-34L88 0 0 35Z" stroke-opacity=".69"/>
        <path d="M-93-21q57-34 133-16m48 64Q35 52-30 42" stroke-width="2.5"/>
      </g>
      <path d="M-77-144H77L49 4Q0 27-49 4Z" :fill="'url(#' + id + '-beam)'"/>
      <path d="M-58-137V5M-45-111V9M-29-104V15M50-147V9M34-129V10" stroke="currentColor" opacity=".52"/>
    </g>
    <g transform="translate(310 108)" stroke="currentColor" stroke-linejoin="round">
      <path d="M0-59 54-29V30L0 59-54 30v-59Z" fill="currentColor" fill-opacity=".12" stroke-width="2"/>
      <path d="m-50-27 50 28v52l-50-26Z" fill="currentColor" fill-opacity=".17"/>
      <path d="M0 1v57M-54-29 0 1l54-30M-28-43l54 30v29" stroke-width="2.5"/>
      <path d="M4 4 49-21v46L4 49Z" stroke-dasharray="4 4"/>
      <path d="m-33-7 5 14 10 9-10 2-5 10-4-15-10-9 10-1Z" fill="currentColor"/>
      <path d="M-54-35 0-65l54 30M8 60l52-28v-49m-120 0v50l39 21"/>
    </g>
    <g fill="currentColor">
      <path d="m201 88 2 8 8 2-8 2-2 8-2-8-8-2 8-2Zm172-42 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm19 72 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>
      <path d="m82 108 1 5 5 1-5 1-1 5-1-5-5-1 5-1Zm53 82 3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/>
      <circle cx="49" cy="180" r="2.5"/><circle cx="147" cy="81" r="1.5"/><circle cx="242" cy="47" r="2"/>
      <circle cx="405" cy="80" r="1.5"/><circle cx="53" cy="213" r="1.5"/>
    </g>
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue';
const id = 'vault-' + useId();
</script>
