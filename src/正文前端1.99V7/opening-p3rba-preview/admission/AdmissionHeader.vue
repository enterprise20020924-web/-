<template>
  <header class="am-header">
    <!-- 左上破框斜切主标翼：直接从屏幕左缘刺出，彻底告别常规网页水平抬头 -->
    <div class="am-header__wing">
      <span class="am-header__mark"><AmamiMark /></span>
      <div class="am-header__names">
        <span class="am-header__kicker"><i></i>SCHALE // AMAMI REGISTRY</span>
        <h1 class="am-header__title">入学档案<em>TERMINAL</em></h1>
      </div>
    </div>

    <!-- 中右：P3R 锯齿错位阶梯章节刃（高低错落咬合，激活项向下突刺破框） -->
    <nav class="am-rail" aria-label="入学档案填报步骤">
      <button
        v-for="(item, index) in items"
        :key="item.id"
        type="button"
        class="am-rail__tab"
        :class="{
          'is-current': item.id === activeStepId,
          'is-done': item.id < activeStepId,
        }"
        :disabled="item.id > activeStepId"
        :aria-current="item.id === activeStepId ? 'step' : undefined"
        :style="{ '--am-tab-i': index }"
        @click="$emit('go', item.id)"
      >
        <span v-if="item.id === activeStepId" class="am-rail__delta" aria-hidden="true"></span>
        <span v-if="item.id === activeStepId" class="am-btn__sheen" aria-hidden="true"><i class="am-amb"></i></span>
        <span class="am-rail__num am-num">{{ pad(index + 1) }}</span>
        <span class="am-rail__label">
          <strong>{{ item.label }}</strong>
          <small>{{ codes[item.id - 1] }}</small>
        </span>
        <AdmissionIcon v-if="item.id < activeStepId" class="am-rail__check" name="check" :size="13" />
      </button>
    </nav>

    <!-- 右上：什亭斜切遥测与系统开关舱（合并原刻度条信息，省去整层水平横条） -->
    <div class="am-tools">
      <div class="am-sync" role="img" :aria-label="`档案完整度 ${roundedProgress}%`">
        <svg class="am-sync__frame" viewBox="0 0 180 44" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            points="12,1 179,1 169,43 1,43"
            fill="rgba(9, 40, 140, 0.82)"
            stroke="rgba(176, 248, 255, 0.68)"
            stroke-width="1.2"
            vector-effect="non-scaling-stroke"
          />
          <polygon points="12,1 54,1 53,3 11,3" fill="#1fe5f7" />
        </svg>
        <div class="am-sync__top">
          <span class="am-sync__code">SYNC</span>
          <strong class="am-num">{{ roundedProgress }}<small>%</small></strong>
        </div>
        <span class="am-sync__track" aria-hidden="true">
          <i :style="{ transform: `scaleX(${roundedProgress / 100})` }"></i>
        </span>
        <span v-if="telemetry" class="am-sync__who">{{ telemetry }}</span>
      </div>

      <button
        type="button"
        class="am-tool"
        :aria-label="motionReduced ? '开启动效' : '减少动效'"
        :title="motionReduced ? '开启动效' : '减少动效'"
        @click="$emit('toggle-motion')"
      >
        <svg class="am-tool__frame" viewBox="0 0 36 38" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            points="8,1 35,1 28,37 1,37"
            fill="currentColor"
            stroke="rgba(182, 248, 255, 0.68)"
            stroke-width="1.2"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <AdmissionIcon :name="motionReduced ? 'play' : 'pause'" :size="16" />
      </button>
      <button
        type="button"
        class="am-tool"
        :class="{ 'is-active': cheatOpen }"
        aria-label="兑换码"
        title="兑换码"
        :aria-expanded="cheatOpen"
        @click="$emit('toggle-cheat')"
      >
        <svg class="am-tool__frame" viewBox="0 0 36 38" preserveAspectRatio="none" aria-hidden="true">
          <polygon
            points="8,1 35,1 28,37 1,37"
            fill="currentColor"
            stroke="rgba(182, 248, 255, 0.68)"
            stroke-width="1.2"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <AdmissionIcon name="help" :size="16" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import AmamiMark from '../../vector/AmamiMark.vue';
import AdmissionIcon from './AdmissionIcon.vue';

export interface AdmissionNavItem {
  id: number;
  label: string;
  icon: string;
}

const props = defineProps<{
  items: AdmissionNavItem[];
  current: number;
  activeId?: number;
  progress?: number;
  total: number;
  motionReduced: boolean;
  cheatOpen: boolean;
  telemetry?: string;
}>();

defineEmits<{
  (e: 'go', id: number): void;
  (e: 'toggle-motion'): void;
  (e: 'toggle-cheat'): void;
}>();

const codes = ['GUIDE', 'PROFILE', 'IDENTITY', 'PARAMETERS', 'ABILITIES'];
const pad = (value: number) => String(value).padStart(2, '0');
const activeStepId = computed(() => props.activeId ?? props.current);
const roundedProgress = computed(() => Math.round(props.progress ?? (props.current / Math.max(1, props.total)) * 100));
</script>

<style scoped lang="scss">
.am-header {
  position: relative;
  z-index: 6;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: start;
  gap: 10px 16px;
  padding: 0 22px 6px 0;
  color: var(--am-text);
}

/* 左上破框斜切校徽翼：从屏幕最左端切入，底部嵌电光水青与绯红激光刃 */
.am-header__wing {
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 12px 38px 14px 22px;
  background:
    linear-gradient(90deg, var(--am-red) 0 46px, #ffffff 46px 118px, var(--am-cyan) 118px 100%) 0 100% / 100% 3.5px
      no-repeat,
    linear-gradient(135deg, rgba(7, 30, 114, 0.94) 0%, rgba(16, 72, 206, 0.86) 72%, rgba(28, 126, 242, 0.74) 100%);
  clip-path: polygon(0 0, 100% 0, calc(100% - 26px) 100%, 0 100%);
  filter: drop-shadow(5px 6px 0 rgba(4, 18, 82, 0.44));
}

.am-header__mark {
  display: block;
  flex: 0 0 auto;
  width: 64px;
  height: 39px;
  color: #ffffff;

  :deep(.sk-amami-mark) {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.am-header__names {
  display: grid;
  gap: 2px;
}

.am-header__kicker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  font-weight: 800;
  letter-spacing: 0.22em;

  i {
    width: 14px;
    height: 5px;
    background: var(--am-red);
    transform: skewX(var(--am-skew));
  }
}

.am-header__title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0;
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-22);
  font-weight: 900;
  line-height: 1.05;
  letter-spacing: 0.04em;
  text-shadow: 2px 2px 0 rgba(4, 16, 74, 0.88);
  white-space: nowrap;

  em {
    padding: 2px 8px;
    background: var(--am-cyan);
    color: var(--am-ink);
    font-family: var(--am-font-num);
    font-size: var(--am-fs-10);
    font-style: italic;
    font-weight: 900;
    letter-spacing: 0.18em;
    text-shadow: none;
    transform: skewX(var(--am-skew));
  }
}

/* ── P3R 锯齿阶梯章节刀刃列 ── */
.am-rail {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding-top: 8px;
}

.am-rail__tab {
  position: relative;
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 7px;
  min-width: 0;
  height: 40px;
  padding: 0 18px 0 16px;
  border: 0;
  background: none;
  color: #eefaff;
  text-shadow: 0 1px 2px rgba(4, 16, 74, 0.88);
  isolation: isolate;
  filter: drop-shadow(3px 3px 0 rgba(4, 18, 82, 0.36));
  transition:
    transform 180ms var(--am-ease-out),
    color 160ms var(--am-ease-out);

  &:nth-child(even):not(.is-current) {
    transform: translateY(4px);
  }

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: linear-gradient(165deg, rgba(22, 92, 224, 0.8) 0%, rgba(8, 36, 132, 0.88) 100%);
    box-shadow: inset 0 1.2px 0 rgba(214, 252, 255, 0.62);
    clip-path: polygon(13px 0, 100% 0, calc(100% - 13px) 100%, 0 100%);
    transition:
      background 180ms var(--am-ease-out),
      transform 180ms var(--am-ease-out);
  }

  &.is-done {
    color: #ffffff;

    &::before {
      background: linear-gradient(165deg, rgba(32, 128, 244, 0.86) 0%, rgba(12, 56, 182, 0.9) 100%);
      box-shadow: inset 0 1.5px 0 #b8fcff;
    }
  }

  /* 当前章节刃：纯多边形平行绯红刀脊，彻底消除 106deg 渐变锯齿 */
  &.is-current {
    z-index: 2;
    height: 48px;
    padding: 0 24px 0 22px;
    color: var(--am-ink);
    text-shadow: none;
    transform: translateY(6px) scale(1.03);
    filter: drop-shadow(4px 5px 0 var(--am-cyan)) drop-shadow(5px 6px 0 rgba(4, 18, 84, 0.56));

    &::before {
      background: #ffffff;
      clip-path: polygon(15px 0, 100% 0, calc(100% - 15px) 100%, 0 100%);
    }

    &::after {
      content: '';
      position: absolute;
      top: 0;
      bottom: 0;
      left: 0;
      z-index: -1;
      width: 21.5px;
      background: var(--am-red);
      clip-path: polygon(15px 0, 21.5px 0, 6.5px 100%, 0 100%);
      pointer-events: none;
    }

    .am-rail__num {
      color: var(--am-red);
      font-size: var(--am-fs-20);
    }

    .am-rail__label strong {
      color: var(--am-ink);
      font-size: var(--am-fs-14);
    }

    .am-rail__label small {
      display: block;
      color: var(--am-cobalt);
    }
  }

  &:disabled {
    cursor: default;
    opacity: 0.78;
    color: #cdeeff;
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-rail__tab:hover:not(:disabled):not(.is-current) {
    color: #ffffff;
    transform: translateY(0);

    &::before {
      background: linear-gradient(165deg, rgba(128, 226, 255, 0.46) 0%, rgba(24, 98, 236, 0.76) 100%);
    }
  }
}

.am-rail__delta {
  width: 7px;
  height: 9px;
  margin-left: 4px;
  background: var(--am-red);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}

.am-rail__num {
  font-size: var(--am-fs-15);
  line-height: 1;
}

.am-rail__label {
  display: grid;
  text-align: left;
  line-height: 1.08;
  white-space: nowrap;

  strong {
    font-family: var(--am-font-display);
    font-size: var(--am-fs-13);
    font-weight: 900;
    letter-spacing: 0.02em;
  }

  small {
    display: none;
    font-family: var(--am-font-num);
    font-size: var(--am-fs-10);
    font-style: italic;
    font-weight: 800;
    letter-spacing: 0.16em;
  }
}

.am-rail__check {
  color: var(--am-cyan-2);
}

/* ── 右上斜切遥测与工具组 ── */
.am-tools {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-top: 8px;
}

.am-sync {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 3px;
  min-width: 138px;
  max-width: 196px;
  padding: 6px 16px 6px 18px;
  filter: drop-shadow(3px 3px 0 rgba(4, 18, 82, 0.42));
}

.am-sync__frame,
.am-tool__frame {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.am-sync__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  line-height: 1;

  strong {
    color: #ffffff;
    font-size: var(--am-fs-14);
  }

  small {
    color: var(--am-cyan-2);
    font-size: var(--am-fs-10);
  }
}

.am-sync__code {
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  font-weight: 800;
  letter-spacing: 0.2em;
}

.am-sync__track {
  display: block;
  height: 3px;
  background: rgba(182, 248, 255, 0.22);
  overflow: hidden;

  i {
    display: block;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, var(--am-red) 0 18%, #ffffff 18% 52%, var(--am-cyan) 52%);
    transform-origin: left center;
    transition: transform 240ms var(--am-ease-out);
  }
}

.am-sync__who {
  overflow: hidden;
  color: var(--am-text-2);
  font-size: var(--am-fs-10);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.am-tool {
  --am-tool-fill: rgba(10, 44, 152, 0.82);

  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 36px;
  height: 38px;
  border: 0;
  background: none;
  color: var(--am-cyan-2);
  filter: drop-shadow(3px 3px 0 rgba(4, 18, 82, 0.4));
  transition:
    color 150ms var(--am-ease-out),
    transform 140ms var(--am-ease-out);

  .am-tool__frame {
    color: var(--am-tool-fill);
  }

  &.is-active {
    --am-tool-fill: #ffffff;
    color: var(--am-ink);
  }

  &:active {
    transform: scale(0.95);
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-tool:hover:not(.is-active) {
    --am-tool-fill: rgba(28, 108, 242, 0.9);
    color: #ffffff;
  }
}

@media (max-width: 1180px) {
  .am-sync__who {
    display: none;
  }

  .am-sync {
    min-width: 96px;
  }
}

@media (max-width: 980px) {
  .am-header {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    padding-right: 12px;
  }

  .am-tools {
    grid-column: 2;
    grid-row: 1;
    padding-top: 4px;
  }

  .am-rail {
    grid-column: 1 / -1;
    grid-row: 2;
    justify-content: flex-start;
    overflow-x: auto;
    padding: 2px 12px 8px;
    scrollbar-width: none;

    &::-webkit-scrollbar {
      display: none;
    }
  }
}

@media (max-width: 600px) {
  .am-header__wing {
    padding: 9px 26px 11px 12px;
    gap: 9px;
  }

  .am-header__mark {
    width: 48px;
    height: 30px;
  }

  .am-header__title {
    font-size: var(--am-fs-17);

    em {
      display: none;
    }
  }

  .am-sync {
    display: none;
  }
}
</style>
