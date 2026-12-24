<template>
  <section v-if="activeEvent" class="mt-active-banner" aria-label="下一楼待发邀约">
    <svg class="mt-active-bg" viewBox="0 0 360 54" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient :id="gradId" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="var(--mt-pink-deep)" stop-opacity="0.16" />
          <stop offset="100%" stop-color="var(--mt-pink)" stop-opacity="0.06" />
        </linearGradient>
      </defs>
      <rect width="360" height="54" rx="12" :fill="`url(#${gradId})`" />
      <path d="M0 0h5v54H0z" fill="var(--mt-pink-deep)" />
    </svg>

    <div class="mt-active-row">
      <span class="mt-active-pulse" aria-hidden="true"></span>
      <div class="mt-active-copy">
        <div class="mt-active-meta">
          <span class="mt-active-tag">下一楼触发</span>
          <strong class="mt-active-char">{{ activeEvent.character }}</strong>
          <span class="mt-active-hint">生成后自动完结</span>
        </div>
        <div class="mt-active-title">EP.{{ activeEvent.seq }} · {{ activeEvent.title }}</div>
      </div>

      <button
        type="button"
        class="mt-btn-abort"
        title="撤回本次赴约注入"
        @click="emit('cancel')"
      >
        <MomoIcon name="close" :size="12" />
        <span>取消</span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useId } from 'vue';
import type { MomoInvitationEvent } from '../types';
import MomoIcon from './MomoIcon.vue';

defineProps<{
  activeEvent: MomoInvitationEvent | null;
}>();

const emit = defineEmits<{
  (event: 'cancel'): void;
}>();

const gradId = `mt-act-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
</script>

<style scoped>
.mt-active-banner {
  position: relative;
  margin: 8px 10px 4px;
  padding: 9px 11px 9px 14px;
  border-radius: 12px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  overflow: hidden;
  flex: none;
}
.mt-active-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-active-row {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 9px;
}
.mt-active-pulse {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--mt-pink-deep);
  box-shadow: 0 0 0 3px var(--mt-pink-soft);
  flex: none;
}
.mt-active-copy {
  min-width: 0;
  flex: 1;
}
.mt-active-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  flex-wrap: wrap;
}
.mt-active-tag {
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-weight: 800;
}
.mt-active-char {
  color: var(--mt-ink);
  font-weight: 800;
}
.mt-active-hint {
  color: var(--mt-muted);
  font-size: 10.5px;
}
.mt-active-title {
  margin-top: 2px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--mt-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-btn-abort {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 28px;
  padding: 0 9px;
  border: 1px solid var(--mt-line);
  border-radius: 8px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  font-size: 11.5px;
  font-weight: 700;
  flex: none;
  cursor: pointer;
}
.mt-btn-abort:hover {
  border-color: var(--mt-pink-line);
  color: var(--mt-pink-ink);
}
</style>
