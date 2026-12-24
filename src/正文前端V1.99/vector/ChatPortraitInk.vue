<template>
  <!-- 同一聊天页的头像共用两套印版，侧边底色不同，角色图片保持原方向。 -->
  <svg class="chat-print-library" width="0" height="0" aria-hidden="true" focusable="false">
    <defs v-for="plate in [id + '-left', id + '-right']" :key="plate" class="chat-print-ink" :class="{ 'is-reverse': plate === id + '-right' }">
      <linearGradient :id="`${plate}-candy`" x1=".12" y1=".08" x2=".58" y2="1">
        <stop stop-color="var(--frame-shine)"/><stop offset=".31" stop-color="var(--frame-face)"/><stop offset=".65" stop-color="var(--frame-face)"/><stop offset="1" stop-color="var(--frame-shade)"/>
      </linearGradient>
      <linearGradient :id="`${plate}-steel`" x1=".1" y1=".25" x2=".91" y2=".69">
        <stop stop-color="var(--frame-face)"/><stop offset=".28" stop-color="#fff"/><stop offset=".45" stop-color="var(--frame-shade)"/><stop offset=".62" stop-color="var(--frame-face)"/><stop offset="1" stop-color="#fff"/>
      </linearGradient>
      <pattern :id="`${plate}-dots`" patternUnits="userSpaceOnUse" width="4.7" height="4.7" patternTransform="rotate(31)">
        <circle cx="2" cy="2" r=".95" fill="var(--chat-edge)" opacity=".42"/>
      </pattern>
      <pattern :id="`${plate}-speed`" patternUnits="userSpaceOnUse" width="5.5" height="5.5" patternTransform="rotate(43)">
        <path d="M0 0V6" stroke="#fffefa" stroke-width="2.2"/>
      </pattern>
      <clipPath :id="`${plate}-cut`"><path d="M17 55 167 31 151 49 199 42 173 130 150 141 42 153 26 139Z"/></clipPath>
      <g :id="plate + '-back'">
        <path d="M10 56 164 34 186 32 216 34 186 145 159 158 29 171 15 143Z" fill="var(--chat-blue)"/>
        <path d="M4 46 191 17 179 35 215 29 184 138 157 154 37 166 14 145Z" fill="var(--chat-edge)" stroke="var(--frame-key)" stroke-width="2.4"/>
        <path d="M13 52 175 27 160 44 204 38 176 132 153 144 40 156 23 141Z" fill="#fffefa"/>
        <path d="M17 55 167 31 151 49 199 42 173 130 150 141 42 153 26 139Z" :fill="`url(#${plate}-candy)`"/>
        <g :clip-path="`url(#${plate}-cut)`">
          <path :fill="`url(#${plate}-dots)`" d="M0 12H207V155H0Z"/>
          <path fill="var(--frame-shade)" d="m8 94 62-28 17-22L6 67Zm149 18 68-40-33 53-42 11Zm-20-38 69-40h-17Z"/>
          <path d="M0 114 63 73 23 111 2 115Zm115 1 106-57-76 53 26-29Z" fill="#fffefa" opacity=".82"/>
          <path d="M2 77 59 50 8 118Zm104 13 99-37-30 70Z" :fill="`url(#${plate}-speed)`" opacity=".43"/>
          <path d="M15 123 31 99 24 126 64 81 13 145Zm164-44 22-18 8-18-27 4Z" fill="var(--frame-flare)"/>
          <path d="m168 42 4 16 17 4-17 3-4 15-4-15-15-4 15-4Z" fill="#fffefa"/>
          <path d="M13 60 159 32M154 53 196 45 187 77" stroke="#fff" stroke-width="1.1" opacity=".7" fill="none"/>
        </g>
        <path fill="var(--chat-blue)" d="M2 45 92 31 39 44 10 51 13 88Z"/>
        <path d="M163 24 182 21 170 36 185 32" fill="none" stroke="var(--frame-face)" stroke-width="2"/>
        <path d="M20 54 82 41 22 58Z" fill="white"/>
      </g>
      <g :id="plate + '-front'">
        <path d="M14 123 23 135 42 152 151 140 176 126 189 115 184 138 157 154 37 166 14 145Z" fill="var(--chat-edge)"/>
        <path d="M19 134 43 150 151 138 180 123 175 132 155 144 40 156Z" fill="#fffefa"/>
        <path d="M13 125 40 156 122 148 75 160 38 164 17 145Z" fill="var(--chat-blue)"/>
        <path d="M13 125 25 132 40 156 17 139Z" fill="var(--frame-face)"/>
        <path d="M40 156 112 149 67 157Z" :fill="`url(#${plate}-steel)`"/>
        <path d="m138 149 6-5h6l-6 7-9 1Zm12 1 7-8 8-4-8 11Zm14-5 7-10 9-6-5 9Z" fill="#fffefa"/>
        <path d="m11 83 4 29M55 162 129 154" stroke="#fffefa" opacity=".42" fill="none"/>
        <path d="M37 166 157 154 184 138" stroke="var(--frame-key)" stroke-width="1.9" fill="none"/>
      </g>
    </defs>
  </svg>
</template>

<script setup lang="ts">
defineProps<{ id: string }>();
</script>

<style>
.chat-print-library {
  position: absolute;
  pointer-events: none;
  overflow: hidden;
}
.bp-chat-thread .chat-print-ink {
  --frame-key: color-mix(in srgb, var(--chat-card) 76%, white);
  --frame-face: var(--chat-blue);
  --frame-shine: var(--chat-pop);
  --frame-shade: color-mix(in srgb, var(--chat-blue) 35%, var(--chat-edge));
  --frame-flare: var(--chat-pop);
}
.bp-chat-thread .chat-print-ink.is-reverse {
  --frame-face: var(--chat-gold);
  --frame-shine: var(--pad-face);
  --frame-flare: var(--chat-blue);
}
.bp-chat-thread.is-midnight .chat-print-ink { --frame-key: #fffefa; }
</style>
