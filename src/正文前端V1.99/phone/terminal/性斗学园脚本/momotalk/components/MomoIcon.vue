<template>
  <svg
    class="mt-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <template v-if="name === 'invite'">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4.5 7 7.5 5.6L19.5 7" />
      <path d="m18.5 2.2.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z" fill="currentColor" stroke="none" />
    </template>
    <template v-else-if="name === 'chat'">
      <path d="M4.5 6.5a3 3 0 0 1 3-3h9a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H10l-4.5 3.5V16.5a2 2 0 0 1-1-1.7Z" />
      <path d="M8.5 9.2h7M8.5 12.6h4.5" />
    </template>
    <template v-else-if="name === 'contacts'">
      <circle cx="9.5" cy="8.2" r="3.2" />
      <path d="M4 18.8c.5-3.1 2.7-4.8 5.5-4.8s5 1.7 5.5 4.8" />
      <path d="M16.5 8.5h4M16.5 12h3.2" />
    </template>
    <template v-else-if="name === 'group'">
      <circle cx="9" cy="8.5" r="2.8" />
      <circle cx="16.2" cy="9.5" r="2.2" />
      <path d="M3.5 18.6c.5-2.8 2.5-4.4 5.5-4.4s5 1.6 5.5 4.4" />
      <path d="M15.2 14.8c2.2.2 4 1.4 4.8 3.8" />
    </template>
    <template v-else-if="name === 'rumor'">
      <path d="M4.5 11.5 17 6.5v11l-12.5-5Z" />
      <path d="M7.5 13.5 9 18.5h2.5l-1-4.2" />
      <path d="M20 9.5a4 4 0 0 1 0 5" />
    </template>
    <template v-else-if="name === 'heart'">
      <path
        d="M12 19.6s-7-4.4-8.4-8.6C2.6 7.9 4.7 5 7.7 5c1.8 0 3.3 1 4.3 2.5C13 6 14.5 5 16.3 5c3 0 5.1 2.9 4.1 6-1.4 4.2-8.4 8.6-8.4 8.6Z"
        :fill="filled ? 'currentColor' : 'none'"
      />
    </template>
    <template v-else-if="name === 'back'">
      <path d="m14.8 5.2-6.8 6.8 6.8 6.8" />
    </template>
    <template v-else-if="name === 'send'">
      <path d="M3.5 11.4 20 4.5l-5.6 15.5-2.8-5.7-8.1-2.9Z" fill="currentColor" stroke="none" />
      <path d="M20 4.5 11.6 14.3" stroke="#fff" stroke-width="1.4" />
    </template>
    <template v-else-if="name === 'image'">
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.6" />
      <circle cx="9" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
      <path d="m5.5 17 4.4-4.6 3.2 3.2 2.4-2.4 3 3.8" />
    </template>
    <template v-else-if="name === 'sticker'">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="9.2" cy="10" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="10" r="1" fill="currentColor" stroke="none" />
      <path d="M8.8 14.3c.9 1.3 2 2 3.2 2s2.3-.7 3.2-2" />
    </template>
    <template v-else-if="name === 'search'">
      <circle cx="10.8" cy="10.8" r="6.2" />
      <path d="m15.6 15.6 4.4 4.4" />
    </template>
    <template v-else-if="name === 'plus'">
      <path d="M12 5v14M5 12h14" />
    </template>
    <template v-else-if="name === 'close'">
      <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
    </template>
    <template v-else-if="name === 'edit'">
      <path d="m4.5 19.5 3.8-.9L18.7 8.2a1.7 1.7 0 0 0 0-2.4l-.5-.5a1.7 1.7 0 0 0-2.4 0L5.4 15.7l-.9 3.8Z" />
      <path d="m14.2 6.9 2.9 2.9" />
    </template>
    <template v-else-if="name === 'reroll'">
      <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
      <path d="M19.5 4.5v3.6h-3.6" />
    </template>
    <template v-else-if="name === 'trash'">
      <path d="M4.8 7h14.4M9.5 7V4.8h5V7M7.2 7l.9 12.2h7.8L16.8 7" />
      <path d="M10.4 11v5M13.6 11v5" />
    </template>
    <template v-else-if="name === 'check'">
      <path d="m5.2 12.4 4.4 4.4 9.2-9.6" />
    </template>
    <template v-else-if="name === 'pin'">
      <path d="M12 20.5s5.8-5.7 5.8-10a5.8 5.8 0 1 0-11.6 0c0 4.3 5.8 10 5.8 10Z" />
      <circle cx="12" cy="10.2" r="2" />
    </template>
    <template v-else-if="name === 'lock'">
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8.2 10.5V7.8a3.8 3.8 0 1 1 7.6 0v2.7" />
    </template>
    <template v-else-if="name === 'sparkle'">
      <path
        d="m12 2.5 2.2 6.8 6.8 2.2-6.8 2.2L12 20.5l-2.2-6.8L3 11.5l6.8-2.2L12 2.5Z"
        fill="currentColor"
        stroke="none"
      />
    </template>
    <template v-else-if="name === 'transfer'">
      <path d="M12 4v10M8.5 7.5 12 4l3.5 3.5" />
      <path d="M5 14.5v3.2A2.3 2.3 0 0 0 7.3 20h9.4a2.3 2.3 0 0 0 2.3-2.3v-3.2" />
    </template>
    <template v-else-if="name === 'eye'">
      <path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.4" />
    </template>
    <template v-else-if="name === 'eye-off'">
      <path d="M3 3 21 21" />
      <path d="M10.2 6.3A9.6 9.6 0 0 1 12 6c5.9 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.3 3.9M6.7 8.4A16.5 16.5 0 0 0 2.5 12s3.6 6 9.5 6c1.5 0 2.9-.3 4.1-.9" />
    </template>
    <template v-else-if="name === 'chevron-right'">
      <path d="m9.2 5.2 6.8 6.8-6.8 6.8" />
    </template>
    <template v-else-if="name === 'settings'">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18" />
    </template>
    <template v-else-if="name === 'burst'">
      <path d="M4.5 8h11M4.5 12h15M4.5 16h9" />
      <path d="m16.5 14 3 2-3 2" />
    </template>
    <template v-else-if="name === 'history'">
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
      <path d="M8.2 8.5h7.6M8.2 12.2h7.6M8.2 15.8h4.8" />
    </template>
    <template v-else-if="name === 'ban'">
      <circle cx="12" cy="12" r="8.2" />
      <path d="m6.4 6.4 11.2 11.2" />
    </template>
  </svg>
</template>

<script setup lang="ts">
export type MomoIconName =
  | 'invite'
  | 'chat'
  | 'contacts'
  | 'group'
  | 'rumor'
  | 'heart'
  | 'back'
  | 'send'
  | 'image'
  | 'sticker'
  | 'search'
  | 'plus'
  | 'close'
  | 'edit'
  | 'reroll'
  | 'trash'
  | 'check'
  | 'pin'
  | 'lock'
  | 'sparkle'
  | 'transfer'
  | 'eye'
  | 'eye-off'
  | 'chevron-right'
  | 'settings'
  | 'burst'
  | 'history'
  | 'ban';

withDefaults(
  defineProps<{
    name: MomoIconName;
    size?: number;
    filled?: boolean;
  }>(),
  { size: 16, filled: false },
);
</script>

<style scoped>
.mt-icon {
  display: inline-block;
  flex: none;
  vertical-align: middle;
}
</style>
