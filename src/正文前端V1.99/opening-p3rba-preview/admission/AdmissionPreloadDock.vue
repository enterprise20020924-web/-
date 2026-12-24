<template>
  <aside class="am-preload" :data-status="progress.status" aria-label="图片预载进度">
    <button
      type="button"
      class="am-preload__capsule"
      :aria-expanded="expanded"
      :aria-controls="detailsId"
      @click="expanded = !expanded"
    >
      <AdmissionPlate
        kind="capsule"
        :tone="progress.status === 'complete' ? 'ok' : 'glass'"
        :default-width="460"
        :default-height="44"
      />
      <span class="am-preload__dot" aria-hidden="true">
        <AdmissionIcon :name="progress.status === 'complete' ? 'check' : 'download'" :size="12" />
      </span>
      <strong class="am-preload__status" aria-live="polite">{{ statusLabels[progress.status] }}</strong>
      <small class="am-preload__tag">资源队列</small>
      <svg class="am-preload__meter" viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern :id="`${detailsId}-cells`" width="10" height="10" patternUnits="userSpaceOnUse">
            <polygon points="2.2,1 9.2,1 7.8,9 0.8,9" fill="#ffffff" />
          </pattern>
          <mask :id="`${detailsId}-mask`">
            <rect width="120" height="10" :fill="`url(#${detailsId}-cells)`" />
          </mask>
          <linearGradient :id="`${detailsId}-grad`" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1fe5f7" />
            <stop offset="100%" stop-color="#ffffff" />
          </linearGradient>
        </defs>
        <g :mask="`url(#${detailsId}-mask)`">
          <rect width="120" height="10" fill="rgba(6, 24, 96, 0.72)" />
          <rect :width="overallBarWidth" height="10" :fill="`url(#${detailsId}-grad)`" />
        </g>
      </svg>
      <b class="am-preload__count am-num">{{ progress.loaded }}/{{ progress.total }}</b>
      <AdmissionIcon class="am-preload__chevron" :name="expanded ? 'minus' : 'chevron-down'" :size="14" />
    </button>

    <div v-show="expanded" :id="detailsId" class="am-preload__drawer">
      <AdmissionPlate kind="well" tone="well" :default-width="460" :default-height="112" />
      <ul class="am-preload__groups">
        <li v-for="group in progress.groups" :key="group.id">
          <span>{{ group.label }}</span>
          <svg
            viewBox="0 0 100 6"
            preserveAspectRatio="none"
            role="progressbar"
            :aria-label="`${group.label}预载进度`"
            :aria-valuenow="Math.round(percent(group.loaded, group.total))"
            :aria-valuetext="`已就绪 ${group.loaded} / ${group.total}`"
          >
            <rect width="100" height="6" fill="rgba(5, 20, 84, 0.72)" />
            <rect :width="percent(group.loaded, group.total)" height="6" fill="currentColor" />
            <path d="M25 0v6m25-6v6m25-6v6" stroke="rgba(182, 248, 255, 0.35)" vector-effect="non-scaling-stroke" />
          </svg>
          <b class="am-num" aria-hidden="true">{{ group.loaded }} / {{ group.total }}</b>
        </li>
      </ul>
      <p v-if="progress.failed > 0" class="am-preload__warning am-note am-note--warn" role="status">
        <AdmissionIcon name="alert" :size="14" />
        <span>{{ progress.failed }} 张图片预载未完成，将在使用到对应画面时自动补载。</span>
      </p>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue';
import type { ImagePreloadController, ImagePreloadStatus } from '../../assets/image-preload-types';
import AdmissionIcon from './AdmissionIcon.vue';
import AdmissionPlate from './AdmissionPlate.vue';

const props = defineProps<{ controller: ImagePreloadController }>();
const progress = shallowRef(props.controller.snapshot());
const detailsId = `am-pld-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const expanded = ref(progress.value.failed > 0);
watch(
  () => progress.value.failed,
  failed => {
    if (failed > 0) expanded.value = true;
  },
);

const unsubscribe = props.controller.subscribe(value => (progress.value = value));
onBeforeUnmount(unsubscribe);

const statusLabels: Record<ImagePreloadStatus, string> = {
  idle: '等待预载',
  restoring: '读取缓存',
  running: '资源预载',
  paused: '预载暂停',
  complete: '图文就绪',
  partial: '资源补全',
};

const percent = (loaded: number, total: number) => (total ? Math.min(100, (loaded / total) * 100) : 0);
const overallBarWidth = computed(() => ((percent(progress.value.loaded, progress.value.total) / 100) * 120).toFixed(1));
</script>

<style scoped lang="scss">
.am-preload {
  position: relative;
  min-width: 0;
}

.am-preload__capsule {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  min-height: 44px;
  padding: 6px 15px 6px 14px;
  border: 0;
  background: none;
  color: #ffffff;
  text-align: left;
  transition: transform 150ms var(--am-ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .am-preload__capsule:hover {
    transform: translateY(-1px);
  }
}

.am-preload__dot {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  background: rgba(31, 229, 247, 0.24);
  box-shadow: inset 0 0 0 1px rgba(186, 250, 255, 0.56);
  color: var(--am-cyan-2);
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);

  .am-preload[data-status='complete'] & {
    background: var(--am-green);
    box-shadow: none;
    color: var(--am-ink);
  }
}

.am-preload__status {
  flex: 0 0 auto;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-13);
  font-weight: 900;
  text-shadow: var(--am-text-halo-sm);
}

.am-preload__tag {
  flex: 0 0 auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  font-weight: 800;
  text-shadow: var(--am-text-halo-sm);

  @media (max-width: 1120px) {
    display: none;
  }
}

.am-preload__meter {
  flex: 1 1 56px;
  min-width: 36px;
  height: 10px;
}

.am-preload__count {
  flex: 0 0 auto;
  padding: 2px 8px;
  background: rgba(5, 22, 92, 0.72);
  box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.44);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-12);
  line-height: 1.2;
  white-space: nowrap;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.am-preload__chevron {
  flex: 0 0 auto;
  color: var(--am-cyan-2);
}

.am-preload__drawer {
  position: relative;
  isolation: isolate;
  margin-top: 7px;
  padding: 12px 15px 13px;
}

.am-preload__groups {
  display: grid;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: grid;
    grid-template-columns: 2.8em minmax(0, 1fr) minmax(4.6em, auto);
    align-items: center;
    gap: 10px;
    color: var(--am-text-2);
    font-size: var(--am-fs-12);
  }

  svg {
    display: block;
    width: 100%;
    height: 6px;
    color: var(--am-cyan);
  }

  b {
    color: var(--am-cyan-2);
    text-align: right;
    white-space: nowrap;
  }
}

.am-preload__warning {
  margin: 9px 0 0;
}
</style>
