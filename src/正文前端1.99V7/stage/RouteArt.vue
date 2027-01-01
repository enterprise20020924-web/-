<template>
  <div class="route-wing" :class="index ? 'wing-plana' : 'wing-arona'" aria-hidden="true">
    <svg class="wing-panel" viewBox="0 0 170 208" preserveAspectRatio="none" fill="none">
      <defs>
        <pattern :id="id" width="6.5" height="6.5" patternUnits="userSpaceOnUse" patternTransform="rotate(-11)">
          <circle cx="2.2" cy="2.2" r="1.32" fill="var(--wing-deep)" />
        </pattern>
      </defs>
      <path fill="var(--wing-strike)" d="M0 29 97 39 38 28 160 10 124 42 164 25 141 180 79 208H0Z" />
      <path fill="var(--wing-deep)" d="M0 20 50 41 17 13 115 55 163 20 141 56 170 44 128 159 156 144 134 193 0 202Z" />
      <path fill="var(--wing-color)" d="M0 30 62 53 33 27 117 64 150 37 139 78 158 54 132 151 144 147 104 188 0 194Z" />
      <path fill="var(--wing-strike)" d="M0 48 66 75 0 67ZM0 84 77 104 0 163Z" />
      <path :fill="'url(#' + id + ')'" opacity=".6" d="M0 45 61 68 29 44 134 91 155 67 113 160 0 173Z" />
      <path fill="white" d="M0 24 66 52 33 24 125 62 44 35 85 65 0 31ZM0 59 58 90 0 69ZM171 33 132 86 141 59Z" />
      <path fill="var(--brief-spark)" d="M0 8 44 44 23 32 49 56 0 36ZM0 166 71 149 0 179Z" />
      <path d="M0 166 72 117 0 152ZM65 194 169 104 159 146Z" fill="var(--wing-deep)" />
    </svg>
    <div class="wing-crop">
      <img :src="choiceChibiUrls[index]" alt="" decoding="async" loading="lazy" draggable="false" />
    </div>
    <svg class="wing-ink" viewBox="0 0 170 208" preserveAspectRatio="none" fill="none">
      <path
        fill="var(--wing-deep)"
        d="M0 143 33 177 16 168 31 182 126 168 164 134 144 167 170 155 125 193 62 205 75 197 0 207Z"
      />
      <path fill="white" d="M0 157 34 183 98 175 65 182 128 171 147 153 136 172 162 161 126 182 39 193 62 185 0 196Z" />
      <path
        fill="var(--wing-strike)"
        d="M0 147 36 180 18 172 40 180 2 186ZM0 200 116 185 91 194 65 196 74 192ZM134 179 153 171 123 191 52 202Z"
      />
      <path
        d="M18 85 20 96 30 100 19 102 15 118 13 104 3 100 14 97ZM143 140 145 148 154 150 144 152 141 161 140 153 132 151 141 148Z"
        fill="#fff"
      />
      <path d="M1 190 47 186 10 189ZM112 182 168 147 156 166 155 160Z" fill="var(--brief-spark)" />
    </svg>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import './routes.css';
import { choiceChibiUrls } from './choice-portraits';
defineProps<{ index: number }>();
const id = 'cut-in-' + useId();
</script>
