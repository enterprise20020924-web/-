<template>
  <section class="settings-section chat-usage" :aria-busy="busy">
    <div class="usage-header">
      <h3>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
          <ellipse cx="12" cy="5.5" rx="8" ry="3" />
          <path d="M4 5.5v13c0 4 16 4 16 0v-13M4 12c0 4 16 4 16 0" />
        </svg>
        本局占用
      </h3>
      <button type="button" :disabled="busy" @click="measure">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor"
             stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M13 6A5.3 5.3 0 1 0 13 10M13 2v4H9" />
        </svg>
        {{ busy ? '统计中' : usage ? '刷新' : '查看明细' }}
      </button>
    </div>
    <p v-if="error" class="usage-error" role="alert">{{ error }}</p>
    <template v-if="usage">
      <div class="usage-total" aria-live="polite">
        <strong>{{ formatStorageSize(usage.bytes) }}</strong>
        <span>{{ usage.messages }} 条消息</span>
      </div>
      <svg class="usage-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
        <rect v-for="item in bars" :key="item.label" :x="item.x" :width="item.width" height="6" :fill="item.color" />
      </svg>
      <dl>
        <div v-for="item in bars" :key="item.label">
          <dt>
            <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden="true">
              <path d="M2 0h7L7 9H0Z" :fill="item.color" />
            </svg>
            {{ item.label }}
          </dt>
          <dd>{{ formatStorageSize(item.bytes) }}</dd>
        </div>
      </dl>
      <p v-if="usage.saved > 0" class="usage-saving">
        <span>账本与邀约去重</span>
        <strong>节省 {{ formatStorageSize(usage.saved) }}</strong>
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onScopeDispose, ref, shallowRef } from 'vue';
import { formatStorageSize, measureChatUsage, type ChatUsage } from '../../../../../state/chat-usage';

const usage = shallowRef<ChatUsage>();
const busy = ref(false);
const error = ref('');
let controller: AbortController | undefined;
const changed = typeof eventOn === 'function' && typeof tavern_events !== 'undefined'
  ? eventOn(tavern_events.CHAT_CHANGED, () => {
      controller?.abort();
      usage.value = undefined;
      error.value = '';
      busy.value = false;
    })
  : undefined;
onScopeDispose(() => {
  changed?.stop();
  controller?.abort();
});

const colors = ['#388ef0', '#16b7a3', '#986fea', '#ef9957', '#d85e94', '#7d9c3b', '#8295ae'];
const bars = computed(() => {
  const result = usage.value;
  if (!result) return [];
  let x = 0;
  return result.parts.map((part, i) => {
    const width = 100 * part.bytes / result.bytes;
    const item = { ...part, x, width, color: colors[i] };
    x += width;
    return item;
  });
});

async function measure() {
  const request = controller = new AbortController();
  busy.value = true;
  error.value = '';
  try {
    const result = await measureChatUsage(request.signal);
    if (!request.signal.aborted) usage.value = result;
  } catch (reason) {
    if (request.signal.aborted) return;
    usage.value = undefined;
    error.value = reason instanceof Error ? reason.message : '统计失败，请重试';
  } finally {
    if (controller === request) busy.value = false;
  }
}
</script>

<style scoped lang="scss">
.chat-usage {
  color: var(--sk-ink, #21313b);
  font-variant-numeric: tabular-nums;
  .usage-header, .usage-total, .usage-saving, dl > div {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  h3, dt, button {
    margin: 0;
    display: inline-flex;
    gap: 7px;
    align-items: center;
  }
  h3 { font-size: 15px; font-weight: 900; }
  h3 svg { color: var(--sk-blue, #248697); }
  button {
    border: 0;
    border-radius: 9px;
    padding: 8px 10px;
    color: var(--sk-ink, #21313b);
    background: var(--sk-soft, #edf5fa);
    font: 800 12px/1.35 var(--sk-body, sans-serif);
    cursor: pointer;
    &:hover, &:focus-visible { color: var(--sk-blue, #176190); }
    &:disabled { cursor: progress; opacity: .65; }
  }
  .usage-total {
    margin: 12px 0 6px;
    align-items: baseline;
    font-size: 12px;
    strong { font-size: 23px; font-weight: 900; line-height: 1.2; }
  }
  .usage-bar { display: block; width: 100%; height: 8px; border-radius: 4px; }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 168px), 1fr));
    margin: 12px 0 0;
    gap: 6px 20px;
    font-size: 12px;
    line-height: 1.5;
  }
  dd { margin: 0; font-weight: 800; }
  p { margin: 12px 0 0; font-size: 12px; line-height: 1.5; }
  .usage-saving { color: #16725f; }
  .usage-error { color: var(--sk-danger, #ac3546); }
}
:global(.theme-midnight .chat-usage .usage-saving) { color: #69dec3; }
</style>
