<template>
  <button type="button" class="challenge-route" :class="{ 'is-locked': lock }" :disabled="pending || !!lock" :aria-pressed="chosen">
    <svg viewBox="0 0 540 88" preserveAspectRatio="none" aria-hidden="true">
      <path d="M9 7 539 2 524 86H0Z" fill="#142377" />
      <path d="M25 2 536 0 521 78 3 82Z" fill="var(--crimson)"/>
      <path d="M3 82 20 1 130 2 71 81ZM282 79 536 0 523 57Z" fill="#d00d50" />
      <path d="M8 78 19 5 74 0 48 81Z" fill="#661049"/>
      <path d="M2 81 107 80 82 87H0ZM417 49 505 19 463 46 531 13 526 28Z" fill="#ffb664"/>
      <path d="M18 6 127 3 51 8ZM514 77 534 3 529 71Z" fill="#fff" />
    </svg>
    <b>E</b>
    <span>
      <strong><DuelLock v-if="lock" />{{ lock || (pending ? '正在发起性斗…' : '发起性斗') }}</strong>
      <span>{{ text.replace(/^发起性斗[：:]\s*/, '') }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
import DuelLock from '../vector/DuelLock.vue';
defineProps<{ chosen: boolean; pending?: boolean; text: string; lock?: string }>();
</script>

<style scoped>
.challenge-route {
  --crimson: #af123e;
  position: relative;
  isolation: isolate;
  display: flex;
  text-align: left;
  align-items: center;
  width: 100%;
  min-height: 73px;
  padding: .75em 12% 1em 0;
  border: none;
  background: none;
  color: #fff;
  font: 650 calc(clamp(13px,1.35cqi,19px) * var(--bp-reading-scale,1))/1.5 var(--bp-body-font);
  cursor: pointer;
  overflow-wrap: anywhere;
}
.challenge-route > svg { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
.challenge-route b {
  flex: 0 0 15%;
  font: 400 clamp(27px,3.4cqi,52px)/1 Impact,'Bahnschrift',sans-serif;
  color: #ffe55b;
  text-align: center;
  transform: skew(-9deg);
}
.challenge-route strong {
  display: block;
  font-size: 1.16em;
  font-weight: 950;
  transform: skew(-7deg);
}
.challenge-route:enabled:is(:focus-visible,:hover,[aria-pressed=true]) { --crimson: #6b0d48; }
.challenge-route:enabled:active { transform: scale(.99); }
.challenge-route:disabled { cursor: progress; }
.challenge-route.is-locked { cursor: not-allowed; filter: saturate(.22); }
.challenge-route strong svg { margin-inline-end: .3em; }
@container bp-host (min-width: 720px) {
  .challenge-route { padding-right: 18%; }
  .challenge-route strong { display: inline-block; margin-right: 1em; }
}
</style>
