<template>
  <dialog
    v-if="open"
    ref="dialog"
    data-admission-dialog
    class="am-dialog"
    :aria-labelledby="title ? titleId : undefined"
    :aria-label="title ? undefined : '登记提示'"
    :aria-describedby="content || $slots.default ? contentId : undefined"
    @click.self="$emit('close')"
    @cancel.prevent="$emit('close')"
    @keydown.esc.stop.prevent="$emit('close')"
  >
    <section class="am-dialog__card am-card am-card--cyan am-enter" :data-tone="tone">
      <header v-if="title" class="am-dialog__head am-card__head">
        <span class="am-dialog__badge am-plate am-plate--paper">
          <AdmissionIcon :name="tone === 'warn' ? 'alert' : 'info'" :size="20" />
        </span>
        <h2 :id="titleId" class="am-title">{{ title }}</h2>
      </header>
      <div v-if="content || $slots.default" :id="contentId" class="am-dialog__body">
        <p v-if="content">{{ content }}</p>
        <slot />
      </div>
      <footer class="am-dialog__actions">
        <button v-if="cancelLabel" type="button" class="am-btn am-btn--quiet" autofocus @click="$emit('close')">
          <span>{{ cancelLabel }}</span>
        </button>
        <button
          type="button"
          class="am-btn"
          :class="tone === 'warn' ? 'am-btn--accent' : 'am-btn--primary'"
          @click="confirm"
        >
          <span>{{ confirmLabel }}</span>
          <AdmissionIcon name="check" :size="16" />
        </button>
      </footer>
    </section>
  </dialog>
</template>

<script setup lang="ts">
import { getCurrentInstance, ref, toRef, useId, watch, watchPostEffect } from 'vue';
import { useAdmissionDialogPlacement } from '../useAdmissionDialogPlacement';
import AdmissionIcon from './AdmissionIcon.vue';

const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    content?: string;
    tone?: 'info' | 'warn';
    cancelLabel?: string;
    confirmLabel?: string;
  }>(),
  { title: '', content: '', tone: 'info', cancelLabel: '', confirmLabel: '确认' },
);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'confirm'): void;
}>();

const instance = getCurrentInstance();
const dialog = ref<HTMLDialogElement | null>(null);
const id = useId();
const titleId = `${id}-title`;
const contentId = `${id}-content`;

// 对 info 与 warn 全类型启用酒馆可见视窗居中，避免长 iframe 下弹窗落到可视区外。
useAdmissionDialogPlacement(toRef(props, 'open'), () => true);

watchPostEffect(() => dialog.value?.showModal());
watch(
  () => props.open,
  open => {
    if (!open) dialog.value?.close();
  },
);

function confirm() {
  const hasConfirm = instance?.vnode.props?.onConfirm || instance?.vnode.props?.onConfirmOnce;
  emit('confirm');
  if (!hasConfirm) emit('close');
}
</script>

<style scoped lang="scss">
.am-dialog {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 20px;
  overflow: hidden;
  border: 0;
  background: none;
  color: var(--am-text);

  &[open] {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    place-items: center;
  }

  &::backdrop {
    background: rgba(6, 26, 102, 0.64);
  }
}

/* 通透水光琉璃简报弹窗：告别黑紫暗盒 */
.am-dialog__card {
  --am-dialog-tone: var(--am-cyan);
  --am-card-bg: linear-gradient(160deg, rgba(44, 136, 250, 0.92) 0%, rgba(18, 76, 210, 0.94) 52%, rgba(10, 42, 148, 0.96) 100%);
  --am-card-line: #c8fdff;
  --am-card-shadow: rgba(5, 20, 88, 0.52);

  display: grid;
  gap: 16px;
  width: min(100%, 480px);
  min-width: 0;
  max-height: calc(100vh - 40px);
  padding: 22px 24px;
  overflow: visible;
  translate: 0 var(--am-dialog-shift, 0px);

  &[data-tone='warn'] {
    --am-dialog-tone: var(--am-red);
    --am-card-bg: linear-gradient(162deg, rgba(38, 118, 240, 0.94) 0%, rgba(18, 68, 196, 0.95) 54%, rgba(11, 40, 142, 0.97) 100%);
    --am-card-top: #ffd2dc;
    --am-card-accent: var(--am-red);
    --am-card-line: #ff9cb0;
    --am-card-glow: rgba(244, 50, 82, 0.24);
  }
}

.am-dialog__head {
  gap: 12px;
  margin: 0;
}

.am-dialog__badge {
  padding: 8px 10px;
  color: var(--am-ink);

  [data-tone='warn'] & {
    color: var(--am-red);
  }
}

.am-dialog__body {
  display: grid;
  gap: 8px;
  min-width: 0;
  max-height: min(52vh, 360px);
  padding: 13px 15px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: rgba(7, 30, 112, 0.56);
  box-shadow:
    inset 0 2px 8px rgba(4, 16, 72, 0.4),
    inset 0 0 0 1px rgba(164, 242, 255, 0.46);
  color: #ffffff;
  font-size: var(--am-fs-14);
  line-height: 1.7;
  overflow-wrap: anywhere;
  white-space: pre-line;
  scrollbar-color: var(--am-cyan) rgba(7, 30, 108, 0.5);
  scrollbar-width: thin;

  p,
  :slotted(p) {
    margin: 0;
  }
}

.am-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
  padding-inline: 6px;

  .am-btn {
    color: var(--am-btn-fg);
    font-weight: 900;
  }
}

@media (max-width: 600px) {
  .am-dialog {
    padding: 14px;
  }

  .am-dialog__card {
    padding: 18px;
  }

  .am-dialog__head .am-title {
    font-size: var(--am-fs-20);
  }
}
</style>
