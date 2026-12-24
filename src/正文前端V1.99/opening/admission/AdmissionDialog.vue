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
        <span class="am-dialog__badge am-plate am-plate--ink">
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
  { tone: 'info', confirmLabel: '确认' },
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

// 普通通知已由根组件定位；生活模拟警示也要在长 iframe 的可见范围内居中。
useAdmissionDialogPlacement(toRef(props, 'open'), () => props.tone === 'warn');

watchPostEffect(() => dialog.value?.showModal());
watch(
  () => props.open,
  open => {
    if (!open) dialog.value?.close();
  },
);

function confirm() {
  // 普通提示只监听关闭；有确认操作的弹窗由调用方决定何时关闭。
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
    background: color-mix(in srgb, var(--am-void) 78%, transparent);
  }
}

.am-dialog__card {
  --am-dialog-tone: var(--am-cyan);
  --am-card-bg: linear-gradient(165deg, #1e348c 0%, #111f5c 52%, #09113a 100%);
  --am-card-line: var(--am-dialog-tone);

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
    --am-card-bg: linear-gradient(165deg, #2d1546 0%, #151854 48%, #09113a 100%);
    --am-card-top: #ff9fb0cc;
    --am-card-accent: var(--am-red);
    --am-card-glow: #f4325238;
  }
}

.am-dialog__head {
  gap: 12px;
  margin: 0;
}

.am-dialog__badge {
  padding: 8px 10px;
  color: var(--am-dialog-tone);
}

.am-dialog__body {
  display: grid;
  gap: 8px;
  min-width: 0;
  max-height: min(52vh, 360px);
  padding: 12px 14px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: linear-gradient(180deg, #040920 0%, #08123a 100%);
  box-shadow:
    inset 0 3px 10px #000000cc,
    inset 0 0 0 1px #283fa0,
    0 1px 0 #8af0ff1f;
  color: var(--am-text);
  font-size: var(--am-fs-14);
  line-height: 1.7;
  overflow-wrap: anywhere;
  white-space: pre-line;
  scrollbar-color: var(--am-line-2) #04081d;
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
    font-weight: 800;
  }

  .am-btn--quiet::before {
    background: linear-gradient(180deg, #223588 0%, #121e56 100%);
    box-shadow:
      inset 0 1px 0 #ffffff33,
      inset 0 0 0 1px #425ec7,
      0 3px 0 #050a24,
      3px 6px 0 #01030d;
  }

  .am-btn--accent::before {
    background: linear-gradient(180deg, #ff758f 0%, #f43252 48%, #c81b39 100%);
    box-shadow:
      inset 0 2px 0 #ffd6decc,
      0 3px 0 #6e0b1f,
      4px 7px 0 #01030d,
      0 10px 22px -6px #f4325299;
  }

  .am-btn--primary::before {
    background: linear-gradient(180deg, #c2faff 0%, #21dff3 48%, #0fb0d2 100%);
    box-shadow:
      inset 0 2px 0 #ffffffeb,
      0 3px 0 #096b82,
      4px 7px 0 #01030d;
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
