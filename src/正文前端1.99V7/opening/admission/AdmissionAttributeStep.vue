<template>
  <section class="am-attribute-step am-enter" aria-labelledby="am-attribute-title">
    <header class="am-stage-head">
      <div class="am-stage-head__lead">
        <span class="am-band am-stage-head__badge"><span>04</span></span>
        <div class="am-stage-head__titles">
          <h2 id="am-attribute-title" class="am-stage-head__title">能力评估</h2>
        </div>
      </div>
    </header>

    <div class="am-card am-card--cyan am-attribute-step__console">
      <div class="am-attribute-step__summary">
        <p class="am-attribute-step__difficulty">
          <span>当前难度：<strong>{{ data.difficulty }}</strong></span>
          <span v-if="identity?.startingAttributePoints !== undefined" class="am-tag am-tag--ink">{{ identity.name }}特典</span>
        </p>
        <dl class="am-attribute-step__budget">
          <div><dt>初始额度</dt><dd class="am-num">{{ totalPointsAvailable }}</dd></div>
          <div><dt>已投入</dt><dd class="am-num">{{ pointsUsed }}</dd></div>
        </dl>
        <p v-if="timelineTalentBonus > 0" class="am-hint">{{ data.mainlineTimeline }} <b class="am-num">+{{ timelineTalentBonus }}</b></p>
      </div>
      <div class="am-attribute-step__balance" :class="{ 'is-zero': remaining === 0, 'is-over': remaining < 0 }">
        <svg viewBox="0 0 220 120" fill="none" aria-hidden="true" class="am-attribute-step__balance-art">
          <defs>
            <linearGradient :id="`${uid}-ring`" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#e9fdff" />
              <stop offset=".45" stop-color="currentColor" />
              <stop offset="1" stop-color="#2a4bd8" />
            </linearGradient>
            <linearGradient :id="`${uid}-plinth`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#2a46b4" />
              <stop offset="1" stop-color="#050a26" />
            </linearGradient>
            <radialGradient :id="`${uid}-pool`" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="currentColor" stop-opacity=".7" />
              <stop offset="1" stop-color="currentColor" stop-opacity="0" />
            </radialGradient>
            <radialGradient :id="`${uid}-core`" cx=".5" cy=".5" r=".5">
              <stop offset="0" stop-color="#1b3192" />
              <stop offset="1" stop-color="#040924" />
            </radialGradient>
          </defs>
          <ellipse cx="110" cy="108" rx="104" ry="14" :fill="`url(#${uid}-pool)`" />
          <path d="M40 88h158l-18 24H22z" :fill="`url(#${uid}-plinth)`" />
          <path d="M40 88h158" stroke="#e9fdff" stroke-opacity=".8" stroke-width="1.5" />
          <path d="M30 104h40m100 0h28" stroke="currentColor" stroke-opacity=".6" stroke-width="2" />
          <circle cx="110" cy="56" r="58" stroke="currentColor" stroke-opacity=".45" stroke-dasharray="1.2 3.4" stroke-width="4" />
          <circle cx="110" cy="56" r="49" :fill="`url(#${uid}-core)`" stroke="#0a1446" stroke-width="10" />
          <circle
            class="am-attribute-step__balance-arc"
            cx="110"
            cy="56"
            r="49"
            pathLength="100"
            :stroke="`url(#${uid}-ring)`"
            stroke-width="10"
            :stroke-dasharray="`${remainingRatio} 100`"
            transform="rotate(-90 110 56)"
          />
          <circle cx="110" cy="56" r="42" stroke="#8af0ff" stroke-opacity=".3" />
          <path d="M110 0v10" :stroke="remaining === 0 ? 'var(--am-cyan)' : 'var(--am-red)'" stroke-width="4" />
        </svg>
        <div class="am-attribute-step__balance-label">
          <span>{{ remaining === 0 ? '分配完毕' : '剩余点数' }}</span>
          <strong class="am-attribute-step__points am-num" aria-hidden="true">{{ Math.round(remainingDisplay) }}</strong>
          <span class="am-attribute-step__sr" role="status">剩余点数：{{ remaining }}</span>
        </div>
      </div>
    </div>

    <p v-if="cheatMode || remaining < 0" class="am-note am-note--warn am-attribute-step__warning">
      <AdmissionIcon name="alert" :size="18" />
      <span v-if="remaining < 0">点数超出额度，请减回 {{ -remaining }} 点。</span>
      <span v-else-if="identity?.startingAttributePoints !== undefined">作弊模式已启用，当前身份使用专属点数额度。</span>
      <span v-else>作弊模式已启用，可超出常规难度的点数额度。</span>
    </p>

    <section class="am-card am-card--marked am-attribute-step__allocation" aria-labelledby="am-attribute-allocation">
      <div class="am-attribute-step__toolbar">
        <div class="am-attribute-step__legend-wrap">
          <h3 id="am-attribute-allocation" class="am-section">属性分配</h3>
          <span class="am-attribute-step__legend" aria-hidden="true">
            <i class="is-base"></i>先天基础
            <i class="is-added"></i>加点增量
          </span>
        </div>
        <div class="am-attribute-step__tools">
          <button
            type="button"
            class="am-btn am-btn--quiet am-btn--sm"
            :disabled="pointsUsed <= 0 || isUpdating"
            title="将本页可分配属性恢复为初始值"
            @click="handleResetStats"
          >
            <AdmissionIcon name="rotate" :size="14" />
            <span>重置</span>
          </button>
          <button
            type="button"
            class="am-btn am-btn--sm am-attribute-step__multiplier"
            :class="x10Mode ? 'am-btn--primary' : 'am-btn--quiet'"
            aria-label="十倍步长"
            :aria-pressed="x10Mode"
            @click="x10Mode = !x10Mode"
          >
            <span class="am-num">{{ x10Mode ? '×10' : '×1' }}</span>
          </button>
        </div>
      </div>
      <p v-if="fixedStart" class="am-hint am-attribute-step__rank">
        身份固定开局：{{ fixedStart.level }} 级 · {{ fixedStart.rank }}-rank · {{ fixedStart.potential }} 潜力，加点额度另计。
      </p>
      <p v-else class="am-hint am-attribute-step__rank">开局固定段位：{{ startingRank }}-rank。</p>

      <svg class="am-attribute-step__defs" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient :id="`${uid}-base`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#6f8dff" />
            <stop offset=".5" stop-color="#2f55e6" />
            <stop offset="1" stop-color="#1a2f9a" />
          </linearGradient>
          <linearGradient :id="`${uid}-added`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f2feff" />
            <stop offset=".45" stop-color="#21dff3" />
            <stop offset="1" stop-color="#0a8fb8" />
          </linearGradient>
          <pattern :id="`${uid}-seg`" width="4" height="18" patternUnits="userSpaceOnUse">
            <rect x="3.3" width=".7" height="18" fill="#030820" />
          </pattern>
        </defs>
      </svg>
      <ul class="am-attribute-step__stats">
        <li
          v-for="(stat, index) in rows"
          :key="stat.path"
          class="am-attribute-step__entry"
          :class="{ 'is-locked': stat.locked, 'is-raised': !stat.atBase }"
          :style="getStatMeterStyle(stat.path)"
        >
          <div class="am-attribute-step__row">
            <span class="am-chip am-attribute-step__row-face" aria-hidden="true"></span>
            <div class="am-attribute-step__stat">
              <AdmissionIcon :name="stat.locked ? 'lock' : stat.icon" :size="19" />
              <div>
                <strong>{{ stat.label }}</strong>
                <small>{{ stat.locked ? '身份锁定 · 固定初始值' : stat.costText }}</small>
              </div>
            </div>

            <!-- 双段式高对比计量槽：底层亮青总长 + 上层深钴蓝先天基础段 + 增量游标 -->
            <svg class="am-attribute-step__meter" viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true">
              <rect y="3" width="100" height="11" fill="#030820" />
              <rect y="4" height="9" class="am-attribute-step__meter-added" :fill="`url(#${uid}-added)`" />
              <rect y="4" height="9" class="am-attribute-step__meter-base-fill" :fill="`url(#${uid}-base)`" />
              <rect y="3" width="100" height="11" :fill="`url(#${uid}-seg)`" />
              <rect y="3" width="100" height=".6" fill="#8af0ff" fill-opacity=".22" />
              <rect y="1.5" width=".8" height="14" class="am-attribute-step__meter-base" fill="#e9fdff" />
              <rect y="0" width="1.6" height="17" class="am-attribute-step__meter-tip" :class="{ 'is-raised': !stat.atBase }" />
              <path
                d="M10 15.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5"
                fill="none"
                stroke="#8af0ff"
                stroke-opacity=".45"
                vector-effect="non-scaling-stroke"
              />
            </svg>

            <div v-if="stat.locked" class="am-attribute-step__locked-controls">
              <span class="am-attribute-step__value am-num" :aria-label="`${stat.label} ${stat.current}（已锁定）`">
                <span aria-hidden="true">{{ displayedValues[index] }}</span>
              </span>
              <span class="am-tag am-tag--ink am-attribute-step__seal">
                <AdmissionIcon name="lock" :size="11" />
                <span>固定</span>
              </span>
            </div>

            <div v-else class="am-attribute-step__controls">
              <button
                type="button"
                class="am-btn am-btn--quiet am-btn--sm am-attribute-step__adjust"
                :aria-label="`减少${stat.label}${x10Mode ? '（十倍步长）' : ''}`"
                :disabled="stat.atBase || isUpdating"
                @click="handleStatChange(stat.path, -1)"
              >
                <span v-if="x10Mode" class="am-num">−10</span>
                <span v-else><AdmissionIcon name="minus" :size="18" /></span>
              </button>
              <span class="am-attribute-step__value am-num" :class="{ 'is-raised': !stat.atBase }" :aria-label="`${stat.label} ${stat.current}`">
                <span aria-hidden="true">{{ displayedValues[index] }}</span>
                <em v-if="stat.delta" class="am-attribute-step__delta am-num">{{ stat.delta }}</em>
              </span>
              <button
                type="button"
                class="am-btn am-btn--primary am-btn--sm am-attribute-step__adjust"
                :aria-label="`增加${stat.label}${x10Mode ? '（十倍步长）' : ''}`"
                :disabled="stat.atMax || remaining <= 0 || isUpdating"
                @click="handleStatChange(stat.path, 1)"
              >
                <span v-if="x10Mode" class="am-num">+10</span>
                <span v-else><AdmissionIcon name="plus" :size="18" /></span>
              </button>
            </div>
          </div>
        </li>
      </ul>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { MAX_STATS } from '../../../性斗学园测试版/开局/constants';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
import { useAttributeAllocation } from '../../../性斗学园测试版/开局/useAttributeAllocation';
import AdmissionIcon from './AdmissionIcon.vue';
import type { AdmissionIconName } from './icon-paths';
import { useTween } from './useTween';

const props = defineProps<{
  data: CharacterData;
  cheatMode: boolean;
}>();

const emit = defineEmits<{
  (e: 'update-data', data: CharacterData): void;
}>();

const {
  stats,
  isUpdating,
  x10Mode,
  identity,
  fixedStart,
  startingRank,
  timelineTalentBonus,
  totalPointsAvailable,
  pointsUsed,
  remaining,
  isStatLocked,
  getCurrentValue,
  getInitialValue,
  getStatMeterStyle,
  getStatDeltaLabel,
  handleStatChange,
  handleResetStats,
} = useAttributeAllocation(props, (event, fields) => emit(event, { ...props.data, ...fields }));

defineExpose({ remaining });

const icons: Record<(typeof stats)[number]['path'], AdmissionIconName> = {
  '角色基础._等级': 'arrow-up',
  '核心状态._潜力': 'star',
  '核心状态.$最大耐力': 'shield',
  '核心状态.$最大快感': 'heart',
  '基础属性._魅力': 'smile',
  '基础属性._幸运': 'sparkle',
};
const remainingDisplay = useTween(() => remaining.value, 260);
const uid = `am-attr-${useId()}`;
const remainingRatio = computed(() => {
  const total = totalPointsAvailable.value;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (remainingDisplay.value / total) * 100));
});
const statDisplays = stats.map(({ path }) => useTween(() => getCurrentValue(path), 260));
const displayedValues = computed(() =>
  stats.map(({ path }, index) => statDisplays[index].value.toFixed(path === '核心状态._潜力' ? 1 : 0)),
);
const rows = computed(() =>
  stats.map(({ path, label, costText }) => {
    const current = getCurrentValue(path);
    const locked = isStatLocked(path);
    return {
      path,
      label,
      costText,
      current,
      icon: icons[path],
      locked,
      delta: locked ? '' : getStatDeltaLabel(path),
      atBase: current <= getInitialValue(path),
      atMax: current >= MAX_STATS[path],
    };
  }),
);
</script>

<style scoped lang="scss">
.am-attribute-step {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.am-attribute-step__console {
  --am-card-bg: linear-gradient(155deg, #17286e 0%, #0d1848 100%);
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(148px, 34%, 226px);
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
}

.am-attribute-step__summary {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.am-attribute-step__difficulty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-13);

  strong {
    color: var(--am-text);
  }
}

.am-attribute-step__budget {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 22px;
  margin: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);

  div {
    display: flex;
    align-items: baseline;
    gap: 7px;
  }

  dd {
    min-width: 0;
    margin: 0;
    color: var(--am-cyan-2);
    font-size: var(--am-fs-20);
    line-height: 1;
  }
}

.am-attribute-step__balance {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 0;
  aspect-ratio: 220 / 120;
  color: var(--am-line-2);
  filter: drop-shadow(0 0 14px #21dff333);

  &.is-zero {
    color: var(--am-cyan);
  }

  &.is-over {
    color: var(--am-red);
  }
}

.am-attribute-step__balance-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  min-width: 0;
}

.am-attribute-step__balance-arc {
  filter: drop-shadow(0 0 4px #21dff3);
}

.am-attribute-step__balance-label {
  position: absolute;
  top: 46.6%;
  left: 50%;
  display: grid;
  justify-items: center;
  gap: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-10);
  font-weight: 800;
  letter-spacing: 0.14em;
  transform: translate(-50%, -50%);

  .is-zero & span {
    color: var(--am-cyan-2);
  }
}

.am-attribute-step__points {
  color: #fff;
  font-size: var(--am-fs-34);
  line-height: 0.95;
  letter-spacing: 0;
  filter: drop-shadow(2px 2px 0 #01030d) drop-shadow(0 0 10px #21dff399);

  .is-zero & {
    color: var(--am-cyan);
  }

  .is-over & {
    color: var(--am-red);
  }
}

.am-attribute-step__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.am-attribute-step__warning {
  margin: 0;
}

.am-attribute-step__allocation {
  --am-card-bg: linear-gradient(160deg, #111e56 0%, #0a1238 100%);
  min-width: 0;
}

.am-attribute-step__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 14px;
}

.am-attribute-step__legend-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;

  .am-section {
    margin: 0;
  }
}

.am-attribute-step__legend {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--am-text-3);
  font-size: var(--am-fs-11);
  font-weight: 700;

  i {
    display: inline-block;
    width: 12px;
    height: 7px;
    margin-left: 6px;
    transform: skewX(var(--am-skew));
  }

  i.is-base {
    margin-left: 0;
    background: #2b50d8;
  }

  i.is-added {
    background: var(--am-cyan);
  }
}

.am-attribute-step__tools {
  display: flex;
  gap: 8px;
  padding-inline: 6px;
}

.am-attribute-step__multiplier {
  min-width: 54px;
  padding-inline: 10px;
}

.am-attribute-step__rank {
  margin: 6px 0 12px;
}

.am-attribute-step__defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}

.am-attribute-step__stats {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0 6px;
  list-style: none;
}

.am-attribute-step__entry {
  min-width: 0;
}

.am-attribute-step__row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(136px, 0.5fr) minmax(0, 1fr) 138px;
  align-items: center;
  gap: 16px;
  min-width: 0;
  min-height: 54px;
  padding: 6px 12px;
  isolation: isolate;

  &:focus-within .am-attribute-step__row-face::before {
    box-shadow: inset 0 0 0 1px var(--am-cyan);
  }
}

.am-attribute-step__row-face {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;

  &::before {
    background:
      linear-gradient(180deg, #ffffff14 0, #ffffff00 46%),
      linear-gradient(90deg, #1b2c74 0%, #121f5c 60%, #0d1748 100%);
    box-shadow:
      inset 0 1px 0 #8af0ff40,
      inset 0 0 0 1px #2f47b4,
      inset 0 -2px 0 #01030d80;
  }

  /* 悬停扫光：一道斜向冷光从左到右横扫整行 */
  &::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 40%;
    background: linear-gradient(90deg, #21dff300, #21dff333 60%, #8af0ff59 80%, #21dff300);
    transform: translateX(-120%);
    transition: transform 0s;
  }

  .am-attribute-step__row:hover &::after {
    transform: translateX(300%);
    transition: transform 0.7s cubic-bezier(0.3, 0.6, 0.2, 1);
  }

  .is-raised &::before {
    background:
      linear-gradient(90deg, var(--am-cyan) 0 4px, transparent 4px),
      linear-gradient(180deg, #ffffff1c 0, #ffffff00 46%),
      linear-gradient(90deg, #1f3a8e 0%, #142468 60%, #0d1748 100%);
    box-shadow:
      inset 0 1px 0 #8af0ff80,
      inset 0 0 0 1px var(--am-cyan),
      0 0 20px -6px #21dff380;
  }

  /* 锁定行：-45deg 机械斜纹封条底板，与可调行一眼区分 */
  .is-locked &::before {
    background: repeating-linear-gradient(-45deg, #0b143b 0 8px, #122058 8px 16px);
    box-shadow: inset 0 0 0 1px #2f459e;
  }
}

.am-attribute-step__stat {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  .am-icon {
    color: var(--am-cyan-2);

    .is-locked & {
      color: var(--am-text-3);
    }
  }

  div {
    display: grid;
    gap: 3px;
    min-width: 0;
    line-height: 1.15;
  }

  strong {
    color: var(--am-text);
    font-size: var(--am-fs-15);
    font-weight: 900;
    font-style: italic;
  }

  small {
    color: var(--am-text-3);
    font-size: var(--am-fs-11);
  }
}

.am-attribute-step__meter {
  display: block;
  width: 100%;
  min-width: 0;
  height: 20px;
  overflow: visible;
  transform: skewX(var(--am-skew));
}

.am-attribute-step__meter-added {
  width: var(--stat-cur-pct);
  filter: drop-shadow(0 0 3px #21dff3);
}

.am-attribute-step__meter-base-fill {
  width: var(--stat-base-pct);

  .is-locked & {
    fill: #374e9e;
  }
}

.am-attribute-step__meter-base {
  x: var(--stat-base-pct);
}

.am-attribute-step__meter-tip {
  x: calc(var(--stat-cur-pct) - 0.8%);
  fill: #e9fdff;
  filter: drop-shadow(0 0 3px #8af0ff);

  &.is-raised {
    fill: var(--am-lime);
    filter: drop-shadow(0 0 4px #dce95e);
  }

  .is-locked & {
    display: none;
  }
}

.am-attribute-step__controls {
  display: grid;
  grid-template-columns: 38px minmax(54px, 1fr) 38px;
  align-items: center;
  gap: 4px;
}

.am-attribute-step__locked-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-inline: 4px;
}

.am-attribute-step__seal {
  padding: 3px 9px;
  color: var(--am-text-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.14em;
}

.am-attribute-step__adjust {
  min-height: 38px;
  padding: 0;
  letter-spacing: 0;

  span {
    display: grid;
    place-items: center;
    line-height: 1;
  }

  /* 厚键帽：顶面渐变 + 底部厚度 + 墨色落影，按下时压平厚度 */
  &::before {
    background: linear-gradient(180deg, #34489c 0%, #1c2a6c 100%);
    box-shadow:
      inset 0 2px 0 #ffffff40,
      inset 0 0 0 1px #4a62c4,
      0 4px 0 #080f38,
      3px 7px 0 #01030d;
  }

  &.am-btn--primary::before {
    background: linear-gradient(180deg, #b8f8ff 0%, #21dff3 48%, #10b0d2 100%);
    box-shadow:
      inset 0 2px 0 #ffffffd9,
      0 4px 0 #0a6f86,
      3px 7px 0 #01030d,
      0 0 18px -4px #21dff3b3;
  }

  &:hover:not(:disabled)::before {
    transform: translateY(-1px);
    box-shadow:
      inset 0 2px 0 #ffffff59,
      inset 0 0 0 1px var(--am-cyan),
      0 5px 0 #080f38,
      3px 8px 0 #01030d;
  }

  &.am-btn--primary:hover:not(:disabled)::before {
    box-shadow:
      inset 0 2px 0 #fff,
      0 5px 0 #0a6f86,
      3px 8px 0 #01030d,
      0 0 26px -2px #21dff3;
  }

  &:active:not(:disabled)::before,
  &.am-btn--primary:active:not(:disabled)::before {
    transform: translateY(3px);
    box-shadow:
      inset 0 2px 6px #00000066,
      0 1px 0 #080f38,
      1px 3px 0 #01030d;
  }
}

.am-attribute-step__value {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 3px;
  color: var(--am-text);
  font-size: var(--am-fs-20);
  line-height: 1.15;
  text-align: center;
  filter: drop-shadow(2px 2px 0 #01030d);

  &.is-raised {
    color: var(--am-cyan-2);
    filter: drop-shadow(2px 2px 0 #01030d) drop-shadow(0 0 8px #21dff399);
  }
}

.am-attribute-step__delta {
  color: var(--am-lime);
  font-size: var(--am-fs-11);
  font-style: italic;
}

:global(.am-root[data-motion='full'] .am-attribute-step__meter-added) {
  transition: width 0.26s cubic-bezier(0.16, 0.9, 0.2, 1);
}

:global(.am-root[data-motion='full'] .am-attribute-step__balance.is-over .am-attribute-step__points) {
  animation: am-attribute-over 0.36s ease-out;
}

@keyframes am-attribute-over {
  25%, 65% { transform: translateX(-4px) skewX(-5deg); }
  45%, 85% { transform: translateX(4px) skewX(5deg); }
}

@media (max-width: 640px) {
  .am-attribute-step__console {
    grid-template-columns: minmax(0, 1fr) minmax(128px, 42%);
    gap: 8px;
  }

  .am-attribute-step__points {
    font-size: var(--am-fs-26);
  }

  .am-attribute-step__console,
  .am-attribute-step__allocation {
    padding: 14px;
  }

  .am-attribute-step__row {
    grid-template-columns: minmax(82px, auto) minmax(0, 1fr) 118px;
    gap: 8px;
    padding-inline: 8px;
  }

  .am-attribute-step__stat .am-icon {
    display: none;
  }

  .am-attribute-step__controls {
    grid-template-columns: 34px minmax(42px, 1fr) 34px;
    gap: 3px;
  }
}
</style>
