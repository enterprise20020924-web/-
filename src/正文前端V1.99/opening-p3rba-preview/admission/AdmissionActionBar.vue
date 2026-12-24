<template>
  <footer class="am-actions">
    <div class="am-actions__hud">
      <!-- 左下：等宽 SVG 矢量斜尾端盖 + 无拉伸中段，任何字长下斜率恒定无锯齿 -->
      <div class="am-actions__telemetry">
        <span class="am-actions__tel-body" aria-hidden="true"></span>
        <svg class="am-actions__tel-cap" viewBox="0 0 28 44" preserveAspectRatio="none" aria-hidden="true">
          <polygon points="0,0 12,0 28,44 0,44" fill="rgba(7, 28, 108, 0.92)" />
          <path d="M0 0.8H12" stroke="#c8fdff" stroke-opacity=".55" vector-effect="non-scaling-stroke" />
          <polygon points="9,0 14,0 30,44 25,44" fill="#1fe5f7" />
        </svg>
        <span class="am-actions__count am-num" role="img" :aria-label="`填报步骤 ${stepNumber} / ${total}`">
          <strong>{{ pad(stepNumber) }}</strong><small>/{{ pad(total) }}</small>
        </span>
        <span v-if="statusHint" class="am-actions__status">
          <i aria-hidden="true"></i>
          <span>{{ statusHint }}</span>
        </span>
      </div>

      <!-- 右下：无任何外层深蓝包装盒的纯净 P3R 矢量指令刀刃组 -->
      <div class="am-actions__triggers">
        <button v-if="canPrev" type="button" class="am-btn am-btn--quiet am-actions__prev" @click="$emit('prev')">
          <AdmissionIcon name="chevron-left" :size="16" />
          <span>上一步</span>
        </button>

        <div class="am-actions__cta-wrap">
          <!-- 外置矢量精密瞄准翼线：与 13px 按钮斜边严格同斜率 -->
          <svg class="am-actions__bracket" viewBox="0 0 240 56" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M20 2H46M15 2L2 46H22M218 54H192M223 54L238 8H220"
              fill="none"
              stroke="#b8fcff"
              stroke-opacity=".82"
              stroke-width="1.5"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <button
            type="button"
            class="am-btn am-actions__next"
            :class="submit ? 'am-btn--accent' : 'am-btn--primary'"
            :disabled="nextDisabled || loading"
            :aria-busy="loading || undefined"
            @click="$emit('next')"
          >
            <span class="am-btn__mark" aria-hidden="true"></span>
            <span class="am-btn__sheen" aria-hidden="true"><i class="am-amb"></i></span>
            <span>{{ loading ? '正在签发学籍…' : nextLabel }}</span>
            <span v-if="loading" class="am-actions__loader"><AdmissionIcon name="rotate" :size="16" /></span>
            <AdmissionIcon v-else :name="submit ? 'stamp' : 'arrow-right'" :size="17" />
          </button>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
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
</script>

<style scoped lang="scss">
.am-actions {
  --am-actions-height: calc(66px + env(safe-area-inset-bottom));

  min-height: var(--am-actions-height);
  margin-top: 12px;
}

.am-actions__hud {
  position: fixed;
  z-index: 10;
  inset: auto 0 var(--am-actions-inset, 0px);
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  padding: 0 24px calc(10px + env(safe-area-inset-bottom)) 0;
  pointer-events: none;
}

.am-actions__telemetry {
  position: relative;
  isolation: isolate;
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  max-width: min(56vw, 540px);
  padding: 9px 32px 9px 20px;
  filter: drop-shadow(4px 4px 0 rgba(4, 18, 80, 0.44));
}

.am-actions__tel-body {
  position: absolute;
  inset: 0 27px 0 0;
  z-index: -1;
  border-left: 5px solid var(--am-red);
  background: rgba(7, 28, 108, 0.92);
  box-shadow: inset 0 1px 0 rgba(200, 253, 255, 0.55);
  pointer-events: none;
}

.am-actions__tel-cap {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: -1;
  width: 28px;
  height: 100%;
  pointer-events: none;
}

.am-actions__count {
  flex: 0 0 auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-13);
  line-height: 1;
  white-space: nowrap;

  strong {
    color: #ffffff;
    font-size: var(--am-fs-22);
  }

  small {
    color: var(--am-cyan-2);
    font-size: var(--am-fs-12);
  }
}

.am-actions__status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-12);
  font-weight: 800;
  letter-spacing: 0.02em;
  text-shadow: var(--am-text-halo-sm);

  i {
    flex: 0 0 auto;
    width: 7px;
    height: 7px;
    background: var(--am-cyan);
    transform: rotate(45deg);
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.am-actions__triggers {
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.am-actions__cta-wrap {
  position: relative;
  display: inline-flex;
  padding: 4px 6px;
}

.am-actions__bracket {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.am-actions__prev {
  min-height: 42px;
  padding-inline: 22px;
}

.am-actions__next {
  min-height: 46px;
  padding-inline: 30px;
  font-size: var(--am-fs-15);
}

.am-actions__loader {
  display: inline-grid;
  place-items: center;
  animation: am-spin 0.9s linear infinite;
}

@keyframes am-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 760px) {
  .am-actions__hud {
    padding: 6px 12px calc(8px + env(safe-area-inset-bottom));
    background: linear-gradient(90deg, rgba(7, 30, 114, 0.94), rgba(14, 62, 186, 0.94));
    box-shadow: inset 0 1px 0 rgba(196, 250, 255, 0.42);
    pointer-events: auto;
  }

  .am-actions__telemetry {
    padding: 0;
    filter: none;
  }

  .am-actions__tel-body,
  .am-actions__tel-cap,
  .am-actions__status,
  .am-actions__bracket {
    display: none;
  }

  .am-actions__cta-wrap {
    padding: 0;
  }

  .am-actions__next {
    min-height: 42px;
    padding-inline: 22px;
    font-size: var(--am-fs-14);
  }
}
</style>
