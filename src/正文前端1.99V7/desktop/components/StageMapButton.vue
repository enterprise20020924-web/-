<template>
  <div class="bp-stage-map-dock" :style="dockStyle" role="group" aria-label="底部功能导航">
    <svg
      class="bp-stage-dock-shell"
      :viewBox="`0 0 ${dockRect.width} ${dockRect.height}`"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient :id="`${uid}-bg`" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stop-color="var(--bp-btm-bg-0, #07134b)" />
          <stop offset="50%" stop-color="var(--bp-btm-bg-1, #0d237a)" />
          <stop offset="100%" stop-color="var(--bp-btm-bg-2, #07134b)" />
        </linearGradient>
        <linearGradient :id="`${uid}-sheen`" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14" />
          <stop offset="55%" stop-color="#ffffff" stop-opacity="0" />
          <stop offset="100%" stop-color="#24e2f8" stop-opacity="0.16" />
        </linearGradient>
        <clipPath :id="`${uid}-clip`">
          <path :d="stageMapDockPath(dockRect, 2)" />
        </clipPath>
      </defs>

      <!-- Unified deep-navy trapezoid housing matching top time plate -->
      <path
        class="bp-stage-dock-rim"
        :d="stageMapDockPath(dockRect, 1)"
        :fill="`url(#${uid}-bg)`"
        vector-effect="non-scaling-stroke"
        stroke-linejoin="round"
      />

      <!-- Subtle diagonal sheen and top rim highlight inside the housing -->
      <g :clip-path="`url(#${uid}-clip)`">
        <path d="M350 0h48l-28 52h-48Z" :fill="`url(#${uid}-sheen)`" />
        <path
          class="bp-stage-dock-top-glint"
          :d="`M${outerCut * 0.4} 2.5H${dockRect.width - outerCut * 0.4}`"
          vector-effect="non-scaling-stroke"
        />
      </g>

      <!-- Symmetric crimson / cyan precision micro-accents on top-left & bottom rail -->
      <path class="bp-stage-dock-crimson" :d="`M${outerCut * 0.45 + 10} 2.5h34`" vector-effect="non-scaling-stroke" />
      <path
        class="bp-stage-dock-accent"
        :d="`M${outerCut + 18} ${dockRect.height - 2.5}H${dockRect.width - outerCut - 18}`"
        vector-effect="non-scaling-stroke"
      />

      <!-- Center precision vertical divider with diamond jewel -->
      <path
        class="bp-stage-dock-divider"
        :d="`M${dockRect.width / 2} 10V${dockRect.height - 10}`"
        vector-effect="non-scaling-stroke"
      />
      <path
        class="bp-stage-dock-jewel"
        :d="`M${dockRect.width / 2} ${dockRect.height / 2 - 4}l4 4-4 4-4-4Z`"
      />
    </svg>

    <button
      type="button"
      class="bp-stage-dock-button bp-stage-talent-button"
      aria-label="天赋星盘"
      @pointerenter="talentWarm.arm"
      @pointerleave="talentWarm.cancel"
      @focus="talentWarm.arm"
      @blur="talentWarm.cancel"
      @click="emit('open-talent', $event)"
    >
      <span class="bp-stage-dock-copy">
        <AmamiMark class="bp-stage-dock-icon bp-stage-talent-icon" aria-hidden="true" />
        <span class="bp-stage-dock-label">星盘</span>
      </span>
    </button>

    <button
      type="button"
      class="bp-stage-dock-button bp-stage-map-button"
      aria-label="地图"
      @pointerenter="mapWarm.arm"
      @pointerleave="mapWarm.cancel"
      @focus="mapWarm.arm"
      @blur="mapWarm.cancel"
      @click="emit('open', $event)"
    >
      <span class="bp-stage-dock-copy">
        <svg class="bp-stage-dock-icon bp-stage-map-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Z" />
          <path d="M9 3v16M15 5v16" />
        </svg>
        <span class="bp-stage-dock-label">地图</span>
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, useId } from 'vue';
import { stageLayouts, stageMapDockPath, stageDockCut } from '../../vector/stage-layout';
import AmamiMark from '../../vector/AmamiMark.vue';
import { createHoverPrewarmer, prewarmCampusMap, prewarmTalentStar } from '../../engine/prewarm';

const uid = `bp-btm-dock-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const dockRect = { ...stageLayouts.wide.map, x: 0, y: 0 };
const outerCut = stageDockCut(dockRect);
const dockStyle = {
  '--bp-dock-outer-cut': `${(outerCut / dockRect.width) * 100}%`,
};
const talentWarm = createHoverPrewarmer(prewarmTalentStar);
const mapWarm = createHoverPrewarmer(prewarmCampusMap);
onBeforeUnmount(() => {
  talentWarm.cancel();
  mapWarm.cancel();
});
const emit = defineEmits<{ open: [event: MouseEvent]; 'open-talent': [event: MouseEvent] }>();
</script>
