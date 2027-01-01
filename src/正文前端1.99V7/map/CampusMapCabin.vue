<template>
  <aside class="fmap-cabin" :class="{ 'is-collapsed': !open }" :inert="!open" aria-label="校园探索导览舱">
    <svg class="fmap-cabin-chassis" viewBox="0 0 370 860" fill="none" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g stroke="currentColor" opacity=".22">
        <circle cx="340" cy="762" r="267" />
        <circle cx="340" cy="762" r="252" stroke-dasharray="1 10" stroke-width="8" />
        <circle cx="340" cy="762" r="227" stroke-dasharray="80 18 16 8"/>
        <path d="M42 762H368M340 462V829M0 857 369 627M70 439 315 860"/>
      </g>
      <path d="M0 517 105 416 0 594ZM370 568 50 860H174L370 621Z" fill="currentColor" opacity=".065"/>
      <path d="M0 839 52 833 28 846 151 843 0 860Z" fill="#26d7ff" opacity=".4"/>
    </svg>

    <div class="fmap-cabin-head">
      <slot v-if="$slots.detail" name="detail" />
      <div v-else class="fmap-tabs" role="tablist">
        <button
          type="button"
          class="fmap-tab"
          :class="{ 'is-active': tab === 'places' }"
          role="tab"
          :aria-selected="tab === 'places'"
          @click="emit('tab', 'places')"
        >
          <svg class="fmap-icon"><use href="#ic-map" /></svg>
          <span>{{ handheld ? '导览' : '区域' }}</span>
          <b>12区</b>
        </button>
        <button
          type="button"
          class="fmap-tab"
          :class="{ 'is-active': tab === 'people' }"
          role="tab"
          :aria-selected="tab === 'people'"
          @click="emit('tab', 'people')"
        >
          <svg class="fmap-icon"><use href="#ic-radar" /></svg>
          <span>寻人</span>
          <b>{{ peopleCount }}</b>
        </button>
      </div>
      <button v-if="handheld" class="chart-expand" type="button" :aria-pressed="expanded" @click="emit('expand')">
        <svg class="fmap-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path :d="expanded ? 'M10 3v7H3m11 11v-7h7M3 3l7 7m11 11-7-7' : 'M3 10V3h7m11 11v7h-7M3 3l7 7m11 11-7-7'"/>
        </svg>
        {{ expanded ? '还原' : '展开' }}
      </button>
      <button type="button" class="fmap-cabin-collapse" aria-label="收起导览舱" @click="emit('toggle')">
        <svg class="fmap-icon" aria-hidden="true"><use href="#ic-close" /></svg>
      </button>
    </div>
    <template v-if="contents">
      <slot name="filters" />
      <div ref="body" class="fmap-cabin-body" :data-panel-scroll="handheld ? '' : null"
        @pointerdown="handheld && beginMousePan($event)" @pointerleave="emit('leave')">
        <slot />
      </div>
      <slot name="departure" />
    </template>
  </aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { beginMousePan } from '../mobile/reader-pan';

const props = defineProps<{
  open: boolean;
  contents: boolean;
  tab: 'places' | 'people';
  peopleCount: number;
  handheld?: boolean;
  expanded?: boolean;
}>();
const emit = defineEmits<{ toggle: []; leave: []; expand: []; tab: [tab: 'places' | 'people'] }>();
const body = ref<HTMLElement | null>(null);
let scrollTop = 0;
watch(() => props.contents, visible => {
  if (!visible && body.value) scrollTop = body.value.scrollTop;
});
watch(body, element => {
  if (element) element.scrollTop = scrollTop;
}, { flush: 'post' });
function scrollTo(top: number) {
  scrollTop = top;
  if (body.value) body.value.scrollTop = top;
}
defineExpose({ scrollToTop: () => scrollTo(0), scrollTo, getScroll: () => body.value?.scrollTop ?? scrollTop });
</script>
