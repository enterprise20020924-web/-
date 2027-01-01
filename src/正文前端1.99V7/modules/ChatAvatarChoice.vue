<template>
  <div class="bp-reading-portrait-section">
    <strong>聊天头像</strong>
    <div class="bp-reading-size-presets bp-reading-portrait-presets" role="group" aria-label="聊天头像">
      <button type="button" :aria-pressed="avatarStyle === 'avatar'" @click="setAvatarStyle('avatar')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 5C10 1 19 3 21 10c2 8-3 11-9 11S1 18 3 10L1 5l5 1ZM8 12v2m8-2v2M11 17h2M4 10q6 0 8-6 1 5 7 6"/>
        </svg>
        Q版
      </button>
      <button type="button" :aria-pressed="avatarStyle === 'portrait'" @click="setAvatarStyle('portrait')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4"/>
          <path d="M5 21a7 7 0 0 1 14 0M2 7V2h5m10 0h5v5"/>
        </svg>
        立绘
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChatAvatarStyle } from './narrative-chat-avatar';
const { avatarStyle, setAvatarStyle } = useChatAvatarStyle();
</script>

<style scoped>
.bp-reading-portrait-presets {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.bp-reading-portrait-presets button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font: inherit;
  cursor: pointer;
}
</style>
