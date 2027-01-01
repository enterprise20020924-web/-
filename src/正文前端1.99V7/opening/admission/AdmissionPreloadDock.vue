<template>
  <aside class="am-preload am-card" :data-status="progress.status" aria-label="图片预载进度">
    <button
      type="button"
      class="am-preload__head"
      :aria-expanded="expanded"
      :aria-controls="detailsId"
      @click="expanded = !expanded"
    >
      <span class="am-preload__dot" aria-hidden="true">
        <AdmissionIcon :name="progress.status === 'complete' ? 'check' : 'download'" :size="13" />
      </span>
      <strong class="am-preload__status" aria-live="polite">{{ statusLabels[progress.status] }}</strong>
      <span class="am-preload__bar" aria-hidden="true">
        <i :style="{ width: `${overallPercent}%` }"></i>
      </span>
      <b class="am-preload__count am-num">{{ progress.loaded }} / {{ progress.total }}</b>
      <AdmissionIcon class="am-preload__chevron" :name="expanded ? 'minus' : 'chevron-down'" :size="15" />
    </button>

    <div :id="detailsId" v-show="expanded" class="am-preload__body">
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
            <rect width="100" height="6" fill="var(--am-line)" />
            <rect :width="percent(group.loaded, group.total)" height="6" fill="currentColor" />
            <path d="M25 0v6m25-6v6m25-6v6" stroke="var(--am-night)" vector-effect="non-scaling-stroke" />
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

const props = defineProps<{ controller: ImagePreloadController }>();
const progress = shallowRef(props.controller.snapshot());
const detailsId = useId();
// 默认单行磁贴收起，仅在出现失败项或用户主动点开时展开分组进度，避免冷启动高度跳变。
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
  restoring: '读取本地缓存',
  running: '后台资源预载',
  paused: '预载已暂停',
  complete: '图文资源就绪',
  partial: '资源待补全',
};

const percent = (loaded: number, total: number) => (total ? Math.min(100, (loaded / total) * 100) : 0);
const overallPercent = computed(() => percent(progress.value.loaded, progress.value.total).toFixed(1));
</script>

<style scoped lang="scss">
.am-preload {
  --am-cut-size: 14px;
  --am-card-bg: linear-gradient(160deg, #13205b 0%, #0b143c 100%);
  --am-card-line: var(--am-line-2);
  --am-card-drop: drop-shadow(4px 4px 0 var(--am-deep));

  width: 100%;
  min-width: 0;
  padding: 0;

  &[data-status='complete'] {
    --am-card-line: var(--am-cyan);
  }
}

.am-preload__head {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  padding: 10px 16px;
  border: 0;
  background: none;
  color: var(--am-text);
  text-align: left;

  &:hover .am-preload__status {
    color: var(--am-cyan-2);
  }
}

.am-preload__dot {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  background: #21dff324;
  color: var(--am-cyan);
  transform: skewX(var(--am-skew));

  :deep(.am-icon) {
    transform: skewX(calc(var(--am-skew) * -1));
  }

  .am-preload[data-status='complete'] & {
    background: var(--am-green);
    color: var(--am-void);
  }
}

.am-preload__status {
  flex: 0 0 auto;
  font-size: var(--am-fs-13);
  font-weight: 800;
  transition: color 0.14s ease;
}

.am-preload__bar {
  flex: 1 1 64px;
  min-width: 36px;
  height: 5px;
  background: var(--am-line);
  transform: skewX(var(--am-skew));
  overflow: hidden;

  i {
    display: block;
    height: 100%;
    background: var(--am-cyan);
    transition: width 0.28s ease;
  }
}

.am-preload__count {
  flex: 0 0 auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-13);
  white-space: nowrap;
}

.am-preload__chevron {
  flex: 0 0 auto;
  color: var(--am-text-3);
}

.am-preload__body {
  padding: 0 16px 14px;
}

.am-preload__groups {
  display: grid;
  gap: 7px;
  margin: 2px 0 0;
  padding: 10px 0 0;
  border-top: 1px solid var(--am-line);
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
    min-width: 0;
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
  align-items: center;
  margin: 10px 0 0;
  padding-block: 6px;
}
</style>
