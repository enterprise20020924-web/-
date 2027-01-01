<template>
  <footer class="am-actions">
    <div ref="bar" class="am-actions__bar">
      <svg class="am-actions__edge" viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 .5h100" stroke="currentColor" />
      </svg>
      <span class="am-actions__pulse am-amb" aria-hidden="true"></span>

      <div class="am-actions__meta">
        <span class="am-actions__count am-num" role="img" :aria-label="`填报步骤 ${stepNumber} / ${total}`">
          <strong>{{ pad(stepNumber) }}</strong> / {{ pad(total) }}
        </span>
        <span v-if="statusHint" class="am-actions__status">
          <i aria-hidden="true"></i>
          <span>{{ statusHint }}</span>
        </span>
      </div>

      <div class="am-actions__buttons">
        <button type="button" class="am-btn am-btn--quiet" :disabled="!canPrev" @click="$emit('prev')">
          <AdmissionIcon name="chevron-left" :size="16" />
          <span>上一步</span>
        </button>
        <button
          type="button"
          class="am-btn"
          :class="submit ? 'am-btn--accent' : 'am-btn--primary'"
          :disabled="nextDisabled || loading"
          :aria-busy="loading || undefined"
          @click="$emit('next')"
        >
          <span v-if="submit" class="am-btn__mark am-btn__mark--cyan" aria-hidden="true"></span>
          <span class="am-btn__sheen" aria-hidden="true"><i class="am-amb"></i></span>
          <span>{{ loading ? '正在签发学籍…' : nextLabel }}</span>
          <span v-if="loading" class="am-actions__loader"><AdmissionIcon name="rotate" :size="16" /></span>
          <AdmissionIcon v-else :name="submit ? 'stamp' : 'arrow-right'" :size="16" />
        </button>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { ref, watchPostEffect } from 'vue';
import AdmissionIcon from './AdmissionIcon.vue';

defineProps<{
  canPrev: boolean;
  nextLabel: string;
  nextDisabled: boolean;
  submit: boolean;
  loading: boolean;
  stepNumber: number;
  total: number;
  statusHint?: string;
}>();

defineEmits<{
  (e: 'prev'): void;
  (e: 'next'): void;
}>();

const pad = (value: number) => String(value).padStart(2, '0');
const bar = ref<HTMLElement | null>(null);

watchPostEffect(onCleanup => {
  const element = bar.value;
  const iframe = window.frameElement as HTMLElement | null;
  if (!element || !iframe) return;
  const host = window.parent;
  const scrollports: HTMLElement[] = [];
  for (
    let ancestor = iframe.parentElement;
    ancestor && ancestor !== host.document.body;
    ancestor = ancestor.parentElement
  ) {
    if (/^(auto|scroll|hidden|clip)$/.test(host.getComputedStyle(ancestor).overflowY)) scrollports.push(ancestor);
  }

  let frame = 0;
  // 消息 iframe 随内容增高，栏底贴紧宿主当前可见区域的下沿，同时同步可见顶偏移供全屏转场锚定。
  const update = () => {
    frame = 0;
    const bounds = iframe.getBoundingClientRect();
    const scale = bounds.height / iframe.offsetHeight || 1;
    const top = bounds.top + iframe.clientTop * scale;
    let bottom = host.innerHeight;
    let viewportTop = 0;
    for (const port of scrollports) {
      const rect = port.getBoundingClientRect();
      viewportTop = Math.max(viewportTop, rect.top + port.clientTop);
      bottom = Math.min(bottom, rect.top + port.clientTop + port.clientHeight);
    }
    const inset = bottom > top ? Math.max(0, window.innerHeight - (bottom - top) / scale) : 0;
    const visibleTop = Math.max(0, (viewportTop - top) / scale);
    const visibleHeight = Math.max(320, Math.min(window.innerHeight - visibleTop, (bottom - Math.max(top, viewportTop)) / scale));
    element.style.setProperty('--am-actions-inset', `${Math.round(inset)}px`);
    const root = element.closest<HTMLElement>('.am-root');
    if (root) {
      root.style.setProperty('--am-view-top', `${Math.round(visibleTop)}px`);
      root.style.setProperty('--am-view-height', `${Math.round(visibleHeight)}px`);
      // 整块档案滚出宿主可见区时暂停氛围循环。
      root.toggleAttribute('data-offscreen', bounds.bottom < viewportTop || bounds.top > bottom);
    }
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  host.addEventListener('scroll', schedule, { capture: true, passive: true });
  host.addEventListener('resize', schedule);
  window.addEventListener('resize', schedule);
  update();
  onCleanup(() => {
    cancelAnimationFrame(frame);
    host.removeEventListener('scroll', schedule, true);
    host.removeEventListener('resize', schedule);
    window.removeEventListener('resize', schedule);
  });
});
</script>

<style scoped lang="scss">
.am-actions {
  --am-actions-height: calc(64px + env(safe-area-inset-bottom));

  min-height: var(--am-actions-height);
  margin-top: 16px;
}

.am-actions__bar {
  position: fixed;
  z-index: 10;
  inset: auto 0 var(--am-actions-inset, 0px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: var(--am-actions-height);
  padding: 10px 30px calc(10px + env(safe-area-inset-bottom)) 22px;
  background: linear-gradient(90deg, #070e30f2 0%, #0a1238eb 60%, #0d184cf2 100%);
  box-shadow: 0 -8px 20px #03061780;
}

.am-actions__edge {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 1px;
  color: var(--am-cyan);
  pointer-events: none;
}

.am-actions__pulse {
  position: absolute;
  top: -1px;
  left: 0;
  width: 22%;
  height: 3px;
  background: linear-gradient(90deg, #21dff300, var(--am-cyan-2) 70%, #fff 96%, #21dff300);
  transform: translateX(-100%);
  pointer-events: none;
  animation: am-actions-pulse 4.2s cubic-bezier(0.55, 0, 0.35, 1) infinite;
}

@keyframes am-actions-pulse {
  0% {
    transform: translateX(-100%);
  }
  45%,
  100% {
    transform: translateX(460%);
  }
}

.am-actions__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.am-actions__count {
  display: none;
  flex: 0 0 auto;
  color: var(--am-text-2);
  font-size: var(--am-fs-13);
  line-height: 1;
  white-space: nowrap;

  strong {
    color: var(--am-cyan);
    font-size: var(--am-fs-20);
  }
}

.am-actions__status {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-13);
  font-weight: 700;
  letter-spacing: 0.04em;

  i {
    flex: 0 0 auto;
    width: 10px;
    height: 14px;
    background: var(--am-cyan);
    box-shadow: 3px 0 0 var(--am-red);
    transform: skewX(var(--am-skew));
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.am-btn__mark--cyan {
  background: var(--am-cyan);
}

.am-actions__buttons {
  display: flex;
  flex: 0 0 auto;
  justify-content: flex-end;
  gap: 14px;
  min-width: 0;

  .am-btn {
    color: var(--am-btn-fg);
    font-weight: 800;
  }
}

.am-actions__loader {
  display: inline-flex;
}

:global(.am-root[data-motion='full'] .am-actions__loader .am-icon) {
  animation: am-actions-spin 0.9s linear infinite;
}

@keyframes am-actions-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .am-actions__count {
    display: inline-block;
  }

  .am-actions__status {
    display: none;
  }
}

@media (max-width: 600px) {
  .am-actions__bar {
    gap: 8px;
    padding-inline: 12px 18px;
  }

  .am-actions__buttons {
    gap: 10px;

    .am-btn {
      gap: 4px;
      padding-inline: 12px;
      font-size: var(--am-fs-13);
      letter-spacing: 0;
    }
  }
}
</style>
