<template>
  <button class="bp-return-battle" type="button" title="返回本楼层的战斗" @click="resume">
    <svg class="battle-ticket" viewBox="0 0 144 40" aria-hidden="true">
      <path d="M15 5H134L121 35H3Z" />
      <path d="M16 2H51L36 38H1ZM136 5H140L127 35H123ZM143 5 133 35H130Z" />
    </svg>
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M1 1 6 2 17 14 19 12 21 14 18 17 23 21 21 23 17 18 14 21 12 19 14 17 2 6ZM23 1 22 6 16 12 13 9 18 2ZM9 12 12 15 10 17 12 19 10 21 7 18 3 23 1 21 6 17 3 14 5 12 7 14Z" />
    </svg>
    <span>返回战斗</span>
  </button>
</template>

<script setup lang="ts">
const emit = defineEmits<{ resume: [] }>();
function resume(event: MouseEvent) {
  // The story header is hidden as soon as the session becomes visible.
  (event.currentTarget as HTMLButtonElement).blur();
  emit('resume');
}
</script>

<style scoped>
.bp-return-battle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55em;
  min-width: 0;
  padding: 0 0.8em;
  border: 1px solid #079bdb;
  border-radius: 4px 12px 4px 12px;
  background: linear-gradient(145deg, #26b8ed, #078aca);
  color: #fff;
  box-shadow:
    inset 0 1px 0 #ffffff70,
    0 2px 7px #159bd72b;
  font-family: inherit;
  font-size: var(--bp-battle-return-font-size, 14px);
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  pointer-events: auto;
  touch-action: manipulation;
  transition:
    background 160ms ease,
    box-shadow 160ms ease;
}
.battle-ticket {
  display: none;
}
.bp-return-battle svg:not(.battle-ticket) {
  flex: none;
  width: 1.2em;
  height: 1.2em;
}
.bp-return-battle:hover {
  background: linear-gradient(145deg, #3bc8f5, #079bdb);
  box-shadow:
    inset 0 1px 0 #ffffff90,
    0 2px 10px #159bd74d;
}
.bp-return-battle:active {
  background: #087fb9;
  box-shadow: inset 0 2px 4px #075d8640;
}
.bp-return-battle:focus-visible {
  outline: 2px solid #087fb9;
  outline-offset: 3px;
}
</style>
