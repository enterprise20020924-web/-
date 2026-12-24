<template>
  <section class="am-attribute-step am-enter" aria-labelledby="am-attribute-title">
    <header class="status-title">
      <small>04 // PARAMETERS</small>
      <h2 id="am-attribute-title">能力评估</h2>
    </header>

    <div class="status-layout">
      <aside class="reactor">
        <div class="am-attribute-step__balance" :class="{ 'is-zero': remaining === 0, 'is-over': remaining < 0 }">
          <svg class="reactor-art" viewBox="0 0 236 236" fill="none" aria-hidden="true">
            <defs>
              <radialGradient :id="`${uid}-core`">
                <stop stop-color="#2e8fe2" />
                <stop offset="1" stop-color="#153c92" stop-opacity=".9" />
              </radialGradient>
              <mask :id="`${uid}-segments`">
                <circle
                  cx="118"
                  cy="118"
                  r="76"
                  pathLength="100"
                  stroke="white"
                  stroke-width="12"
                  stroke-dasharray="4.25 .75"
                  transform="rotate(-90 118 118)"
                />
              </mask>
            </defs>
            <circle cx="118" cy="118" r="69" :fill="`url(#${uid}-core)`" stroke="#b8f4ff" stroke-width="1.2" />
            <g stroke="#acf4fa">
              <ellipse cx="118" cy="118" rx="115" ry="55" transform="rotate(-34 118 118)" />
              <ellipse cx="118" cy="118" rx="109" ry="67" transform="rotate(54 118 118)" stroke-dasharray="134 7 8 4" />
              <path d="M23 153 113 31l94 116-184 6Z" opacity=".3" />
            </g>
            <g stroke="#b7efff">
              <path
                v-for="n in 60"
                :key="n"
                :d="n % 5 === 0 ? 'M118 23v10' : 'M118 26v4'"
                :transform="`rotate(${n * 6} 118 118)`"
              />
            </g>
            <g :mask="`url(#${uid}-segments)`" stroke-width="10">
              <circle cx="118" cy="118" r="76" stroke="#2454b4" />
              <circle
                cx="118"
                cy="118"
                r="76"
                stroke="var(--am-cyan)"
                pathLength="100"
                :stroke-dasharray="`${remainingRatio} 100`"
                transform="rotate(-90 118 118)"
              />
            </g>
            <path d="m111 18 7 22 7-22z" fill="var(--am-red)" />
            <path d="M6 173h32m160-108h32" stroke="#c8f7ff" />
          </svg>
          <div class="am-attribute-step__balance-label">
            <span>{{ remaining === 0 ? '分配完毕' : '剩余点数' }}</span>
            <strong class="am-attribute-step__points am-num" aria-hidden="true">{{
              Math.round(remainingDisplay)
            }}</strong>
            <span class="am-attribute-step__sr" role="status">剩余点数：{{ remaining }}</span>
          </div>
        </div>

        <!-- 左侧闭合矢量额度与段位遥测舱（取代单边裸条） -->
        <div class="am-attribute-step__readout">
          <AdmissionPlate kind="panel" :default-width="236" :default-height="142" />
          <div class="am-attribute-step__difficulty">
            <span>当前难度：<strong>{{ data.difficulty }}</strong></span>
            <span v-if="identity?.startingAttributePoints !== undefined" class="am-tag am-tag--ink">
              {{ identity.name }}特典
            </span>
          </div>
          <dl class="am-attribute-step__budget">
            <div>
              <dt>初始额度</dt>
              <dd class="am-num">{{ totalPointsAvailable }}</dd>
            </div>
            <div>
              <dt>已投入</dt>
              <dd class="am-num">{{ pointsUsed }}</dd>
            </div>
          </dl>
          <p v-if="timelineTalentBonus > 0" class="am-hint am-attribute-step__bonus-line">
            {{ data.mainlineTimeline }} <b class="am-num">+{{ timelineTalentBonus }}</b>
          </p>
          <p v-if="fixedStart" class="am-attribute-step__rank">
            固定开局：{{ fixedStart.level }} 级 · {{ fixedStart.rank }}-rank · {{ fixedStart.potential }} 潜力
          </p>
          <p v-else class="am-attribute-step__rank">开局固定段位：<b class="am-num">{{ startingRank }}-RANK</b></p>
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

        <p v-if="cheatMode || remaining < 0" class="am-note am-note--warn am-attribute-step__warning">
          <AdmissionIcon name="alert" :size="18" />
          <span v-if="remaining < 0">点数超出额度，请减回 {{ -remaining }} 点。</span>
          <span v-else-if="identity?.startingAttributePoints !== undefined">
            作弊模式已启用，当前身份使用专属点数额度。
          </span>
          <span v-else>作弊模式已启用，可超出常规难度的点数额度。</span>
        </p>
      </aside>

      <!-- 右侧：6 条四边全闭合抗锯齿矢量装甲属性长刃 -->
      <section class="am-attribute-step__allocation" aria-label="属性分配">
        <svg class="am-attribute-step__defs" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient :id="`${uid}-base`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#9cc6ff" />
              <stop offset=".5" stop-color="#3b78f6" />
              <stop offset="1" stop-color="#1c4ad0" />
            </linearGradient>
            <linearGradient :id="`${uid}-added`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#effaff" />
              <stop offset=".45" stop-color="#2ee8ff" />
              <stop offset="1" stop-color="#0ea6cf" />
            </linearGradient>
            <pattern :id="`${uid}-cell`" width="4" height="18" patternUnits="userSpaceOnUse">
              <path d="M1.4 3h3L3 15H0z" fill="white" />
            </pattern>
            <mask :id="`${uid}-track`"><rect width="100" height="18" :fill="`url(#${uid}-cell)`" /></mask>
          </defs>
        </svg>

        <ul class="am-attribute-step__stats">
          <li
            v-for="(stat, index) in rows"
            :key="stat.path"
            class="am-attribute-step__entry"
            :class="{ 'is-locked': stat.locked, 'is-raised': !stat.atBase }"
            :style="{ ...getStatMeterStyle(stat.path), '--stat-i': index }"
          >
            <div class="am-attribute-step__row">
              <AdmissionPlate
                kind="blade"
                :tone="stat.locked ? 'locked' : !stat.atBase ? 'raised' : 'glass'"
                :default-width="650"
                :default-height="64"
              />
              <div class="am-attribute-step__stat">
                <span class="am-attribute-step__icon-box" aria-hidden="true">
                  <AdmissionIcon :name="stat.locked ? 'lock' : stat.icon" :size="17" />
                </span>
                <div>
                  <strong>{{ stat.label }}</strong>
                  <small>{{ stat.locked ? '身份锁定 · 固定初始值' : stat.costText }}</small>
                </div>
              </div>

              <svg class="am-attribute-step__meter" viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true">
                <g :mask="`url(#${uid}-track)`">
                  <rect width="100" height="18" fill="rgba(5, 22, 92, 0.72)" />
                  <rect y="4" height="9" class="am-attribute-step__meter-added" :fill="`url(#${uid}-added)`" />
                  <rect y="4" height="9" class="am-attribute-step__meter-base-fill" :fill="`url(#${uid}-base)`" />
                </g>
                <rect
                  y="0"
                  width="1.7"
                  height="17"
                  class="am-attribute-step__meter-tip"
                  :class="{ 'is-raised': !stat.atBase }"
                />
                <path
                  d="M10 15.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5"
                  fill="none"
                  stroke="#c8fdff"
                  stroke-opacity=".6"
                  vector-effect="non-scaling-stroke"
                />
              </svg>

              <div v-if="stat.locked" class="am-attribute-step__locked-controls">
                <span class="am-attribute-step__value am-num" :aria-label="`${stat.label} ${stat.current}（已锁定）`">
                  <span aria-hidden="true">{{ displayedValues[index] }}</span>
                </span>
                <span class="am-tag am-tag--ink am-attribute-step__seal">
                  <AdmissionIcon name="lock" :size="11" />
                  <span>FIXED</span>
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
                <span
                  class="am-attribute-step__value am-num"
                  :class="{ 'is-raised': !stat.atBase }"
                  :aria-label="`${stat.label} ${stat.current}`"
                >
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
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { MAX_STATS } from '../../../性斗学园测试版/开局/constants';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
import { useAttributeAllocation } from '../../../性斗学园测试版/开局/useAttributeAllocation';
import AdmissionIcon from './AdmissionIcon.vue';
import AdmissionPlate from './AdmissionPlate.vue';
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
const remainingDisplay = useTween(() => remaining.value, 220);
const uid = `am-attr-${useId()}`;
const remainingRatio = computed(() => {
  const total = totalPointsAvailable.value;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, (remainingDisplay.value / total) * 100));
});
const statDisplays = stats.map(({ path }) => useTween(() => getCurrentValue(path), 220));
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
.status-title {
  position: relative;
  padding-left: 24px;

  &::before {
    content: '';
    position: absolute;
    inset: 0 auto 0 0;
    width: 20px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 22 44' preserveAspectRatio='none'%3E%3Cpolygon points='9,1 15.5,1 6.5,43 0,43' fill='%23f43252'/%3E%3Cpolygon points='18.5,8 22,8 14.5,43 11,43' fill='%231fe5f7'/%3E%3C/svg%3E")
      0 0 / 100% 100% no-repeat;
    pointer-events: none;
  }

  small {
    color: #e4fcff;
    font-size: var(--am-fs-10);
    letter-spacing: 0.19em;
    font-weight: 900;
    text-shadow: var(--am-text-halo-sm);
  }

  h2 {
    margin: 2px 0;
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-34);
    font-weight: 900;
    line-height: 1.04;
    font-style: italic;
    letter-spacing: 0.02em;
    text-shadow:
      3px 3px 0 var(--am-red),
      6px 6px 0 rgba(4, 15, 68, 0.88);
  }
}

.status-layout {
  display: grid;
  grid-template-columns: 244px minmax(0, 1fr);
  align-items: center;
  gap: 14px;
  margin-top: 14px;
}

.reactor {
  min-width: 0;
  display: grid;
  gap: 10px;
}

.am-attribute-step__balance {
  position: relative;
  width: 100%;
  aspect-ratio: 1;
}

.reactor-art {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 6px 14px rgba(8, 32, 118, 0.45));
}

.am-attribute-step__balance-label {
  position: absolute;
  inset: 0;
  display: grid;
  align-content: center;
  justify-items: center;
  font-family: var(--am-font-display);
  font-weight: 900;
  color: #ffffff;
  font-size: var(--am-fs-13);
  text-shadow: var(--am-text-halo);
}

.am-attribute-step__points {
  font-size: var(--am-fs-56);
  line-height: 0.98;
  letter-spacing: -0.05em;
  text-shadow:
    3px 3px 0 var(--am-red),
    5px 5px 0 rgba(3, 14, 68, 0.92);

  .is-over & {
    color: #ffadbd;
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

/* ── 左侧闭合矢量额度与段位遥测舱 ── */
.am-attribute-step__readout {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 8px;
  padding: 12px 14px 13px;
}

.am-attribute-step__difficulty {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);

  strong {
    color: #ffffff;
  }
}

.am-attribute-step__budget {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
  margin: 0;

  div {
    display: grid;
    gap: 2px;
    padding: 6px 9px;
    background: rgba(5, 22, 92, 0.68);
    box-shadow:
      inset 0 1px 0 rgba(214, 252, 255, 0.24),
      inset 0 0 0 1px rgba(158, 240, 255, 0.4);
  }

  dt {
    color: var(--am-text-3);
    font-size: var(--am-fs-10);
    font-weight: 800;
    letter-spacing: 0.08em;
  }

  dd {
    min-width: 0;
    margin: 0;
    color: #ffffff;
    font-size: var(--am-fs-20);
    line-height: 1.05;
  }
}

.am-attribute-step__bonus-line {
  margin: 0;
}

.am-attribute-step__rank {
  margin: 0;
  padding-top: 7px;
  border-top: 1px solid rgba(158, 240, 255, 0.28);
  color: var(--am-text-2);
  font-size: var(--am-fs-12);

  b {
    color: var(--am-cyan-2);
  }
}

.am-attribute-step__tools {
  display: flex;
  gap: 8px;
}

.am-attribute-step__multiplier {
  min-width: 58px;
  padding-inline: 12px;
}

.am-attribute-step__warning {
  margin: 0;
}

/* ── 右侧四边全闭合抗锯齿属性长刃 ── */
.am-attribute-step__allocation {
  min-width: 0;
}

.am-attribute-step__defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}

.am-attribute-step__stats {
  display: grid;
  gap: 10px;
  padding: 0 5px 0 0;
  list-style: none;
  margin: 0;
}

.am-attribute-step__entry {
  min-width: 0;
  margin-left: calc(var(--stat-i) * 10px);
  margin-right: calc((5 - var(--stat-i)) * 10px);
  transition: transform 160ms var(--am-ease-out);

  &.is-raised {
    transform: translateX(4px);
  }
}

.am-attribute-step__row {
  position: relative;
  isolation: isolate;
  min-height: 64px;
  padding: 8px 22px 8px 26px;
  display: grid;
  grid-template-columns: minmax(122px, auto) minmax(12px, 1fr) auto;
  align-items: center;
  gap: 12px;
}

.am-attribute-step__stat {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  div {
    display: grid;
    gap: 2px;
    min-width: 0;
    line-height: 1.15;
  }

  strong {
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-15);
    font-weight: 900;
    letter-spacing: 0.03em;
    text-shadow: var(--am-text-halo);
  }

  small {
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    text-shadow: var(--am-text-halo-sm);
  }
}

.am-attribute-step__icon-box {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  background: rgba(6, 26, 102, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(224, 254, 255, 0.42),
    inset 0 0 0 1px rgba(164, 242, 255, 0.56);
  color: var(--am-cyan-2);
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);

  .is-raised & {
    background: rgba(255, 255, 255, 0.22);
    box-shadow: inset 0 0 0 1px #ffffff;
    color: #ffffff;
  }

  .is-locked & {
    color: var(--am-text-3);
  }
}

.am-attribute-step__meter {
  width: 100%;
  height: 19px;
}

.am-attribute-step__meter-added {
  width: var(--stat-cur-pct);
  filter: drop-shadow(0 0 4px rgba(182, 252, 255, 0.72));
}

.am-attribute-step__meter-base-fill {
  width: var(--stat-base-pct);

  .is-locked & {
    fill: #5484df;
  }
}

.am-attribute-step__meter-tip {
  x: calc(var(--stat-cur-pct) - 0.8%);
  fill: #effaff;

  &.is-raised {
    fill: var(--am-lime);
    filter: drop-shadow(0 0 4px var(--am-lime));
  }

  .is-locked & {
    display: none;
  }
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

.am-attribute-step__controls {
  display: flex;
  align-items: center;
  gap: 5px;
}

.am-attribute-step__adjust {
  min-width: 34px;
  min-height: 36px;
  padding: 0;
  letter-spacing: 0;

  span {
    display: grid;
    place-items: center;
    line-height: 1;
  }
}

.am-attribute-step__value {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  min-width: 54px;
  font-size: var(--am-fs-26);
  line-height: 1;
  color: #ffffff;
  text-shadow: 2px 2px 0 rgba(3, 14, 68, 0.9);
}

.am-attribute-step__delta {
  color: var(--am-lime);
  font-size: var(--am-fs-11);
  font-style: italic;
  text-shadow: 0 0 5px #00bace;
}

@media (max-width: 1200px) {
  .am-attribute-step__row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 3px 10px;
  }

  .am-attribute-step__meter {
    grid-row: 2;
    height: 10px;
  }

  .am-attribute-step__controls,
  .am-attribute-step__locked-controls {
    grid-area: 1 / 2 / 3 / 3;
  }
}

@media (max-width: 860px) {
  .status-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .reactor {
    grid-template-columns: minmax(118px, 26%) minmax(0, 1fr);
    align-items: center;
  }

  .am-attribute-step__balance {
    grid-row: span 2;
  }

  .am-attribute-step__points {
    font-size: var(--am-fs-40);
  }

  .am-attribute-step__warning {
    grid-column: 1 / -1;
  }

  .am-attribute-step__entry {
    margin-left: calc(var(--stat-i) * 4px);
    margin-right: calc((5 - var(--stat-i)) * 4px);
  }
}

@media (max-width: 500px) {
  .reactor {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-attribute-step__balance {
    width: min(100%, 196px);
    justify-self: center;
  }

  .am-attribute-step__entry {
    margin-inline: 0;
  }

  .am-attribute-step__row {
    padding-inline: 16px;
  }

  .am-attribute-step__icon-box {
    display: none;
  }

  .am-attribute-step__value {
    font-size: var(--am-fs-22);
    min-width: 42px;
  }
}
</style>
