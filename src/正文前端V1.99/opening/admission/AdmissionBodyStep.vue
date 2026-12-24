<template>
  <section class="am-body-wrap am-enter" aria-labelledby="am-body-title">
    <header class="am-stage-head">
      <div class="am-stage-head__lead">
        <span class="am-band am-stage-head__badge"><span>03</span></span>
        <div class="am-stage-head__titles">
          <h2 id="am-body-title" class="am-stage-head__title">{{ allowIdentitySelection ? '校园身份与身体数据' : '身体数据测绘' }}</h2>
        </div>
      </div>
    </header>

    <div class="am-body-step" :class="{ 'is-choose-first': allowIdentitySelection }">
      <section class="am-card am-card--marked am-body-step__measurements" aria-labelledby="am-body-metrics-title">
        <svg class="am-body-step__defs" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient :id="`${uid}-fill`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#f2feff" />
              <stop offset="0.45" stop-color="#21dff3" />
              <stop offset="1" stop-color="#0a8fb8" />
            </linearGradient>
            <pattern :id="`${uid}-seg`" width="5" height="20" patternUnits="userSpaceOnUse">
              <rect x="4.1" width="0.9" height="20" fill="#030820" />
            </pattern>
          </defs>
        </svg>

        <div class="am-body-step__panel-head">
          <h3 id="am-body-metrics-title" class="am-section">身体测量</h3>
          <span class="am-body-step__tool-badge">
            <AdmissionIcon class="am-body-step__section-icon" name="ruler" :size="17" />
          </span>
        </div>

        <div v-if="isOther" class="am-field am-body-step__subcard am-body-step__features" role="group" aria-labelledby="am-body-features">
          <span id="am-body-features" class="am-field__label">生理构造设置</span>
          <div class="am-chips">
            <button
              type="button"
              class="am-chip am-body-step__keycap"
              :aria-pressed="data.configFeatures.hasBreasts && data.configFeatures.hasPenis"
              @click="setFuta"
            >
              扶她（双性特征）
            </button>
            <button type="button" class="am-chip am-body-step__keycap" :aria-pressed="data.configFeatures.hasBreasts" @click="toggleFeature('hasBreasts')">
              女性性征
            </button>
            <button type="button" class="am-chip am-body-step__keycap" :aria-pressed="data.configFeatures.hasPenis" @click="toggleFeature('hasPenis')">
              男性性征
            </button>
          </div>
          <p v-if="!data.configFeatures.hasBreasts && !data.configFeatures.hasPenis" class="am-hint">当前为无性特征</p>
        </div>

        <div class="am-body-step__ranges">
          <label v-for="field in measurements" :key="field.key" class="am-field am-body-step__range-card">
            <span class="am-field__label am-body-step__range-label">
              <span>{{ field.label }}</span>
              <span class="am-body-step__reading am-num">{{ data[field.key] }} <small>cm</small></span>
            </span>
            <span class="am-body-step__range">
              <svg viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
                <rect y="4" width="100" height="10" fill="#030820" />
                <rect
                  y="5"
                  :width="rangePct(data[field.key], field.min, field.max)"
                  height="8"
                  :fill="`url(#${uid}-fill)`"
                  class="am-body-step__range-fill"
                />
                <rect y="4" width="100" height="10" :fill="`url(#${uid}-seg)`" />
                <rect y="4" width="100" height="0.7" fill="#8af0ff" fill-opacity=".24" />
                <path
                  d="M0 16v5m10-5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v5m10-5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v5"
                  stroke="#8af0ff"
                  stroke-opacity=".48"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <input
                class="am-input am-body-step__slider"
                type="range"
                :min="field.min"
                :max="field.max"
                step="1"
                :value="data[field.key]"
                :aria-label="field.label"
                :aria-valuetext="`${data[field.key]} 厘米`"
                @input="updateData({ [field.key]: ($event.target as HTMLInputElement).valueAsNumber })"
              />
            </span>
            <span class="am-body-step__scale am-num" aria-hidden="true">
              <span>{{ field.min }}</span>
              <span>{{ Math.round((field.min + field.max) / 2) }}</span>
              <span>{{ field.max }}</span>
            </span>
          </label>
        </div>

        <div v-if="showBreasts" class="am-field am-body-step__subcard" role="group" aria-labelledby="am-body-cup">
          <span id="am-body-cup" class="am-field__label am-body-step__subhead">
            <span>罩杯</span>
            <b class="am-tag am-tag--ink am-num">{{ data.cupSize }} CUP</b>
          </span>
          <div class="am-chips am-body-step__cups">
            <button
              v-for="size in CUP_SIZES"
              :key="size"
              type="button"
              class="am-chip am-body-step__keycap am-num"
              :aria-pressed="data.cupSize === size"
              @click="updateData({ cupSize: size })"
            >
              {{ size }}
            </button>
          </div>
        </div>

        <div v-if="showBreasts || showPenis" class="am-body-step__traits">
          <label v-if="showBreasts" class="am-field am-body-step__subcard">
            <span class="am-field__label">女性性器特征</span>
            <select
              class="am-select"
              :value="data.femaleGenitalType ?? ''"
              @change="updateData({ femaleGenitalType: ($event.target as HTMLSelectElement).value })"
            >
              <option value="" disabled>请选择</option>
              <option v-for="type in GENITAL_TYPES[Gender.FEMALE]" :key="type" :value="type">{{ type }}</option>
            </select>
          </label>
          <label v-if="showPenis" class="am-field am-body-step__subcard">
            <span class="am-field__label">男性性器特征</span>
            <select
              class="am-select"
              :value="data.maleGenitalType ?? ''"
              @change="updateData({ maleGenitalType: ($event.target as HTMLSelectElement).value })"
            >
              <option value="" disabled>请选择</option>
              <option v-for="type in GENITAL_TYPES[Gender.MALE]" :key="type" :value="type">{{ type }}</option>
            </select>
          </label>
        </div>

        <!-- 实时体型测绘速览控制台 -->
        <div class="am-body-step__telemetry" aria-label="体型测绘摘要">
          <div class="am-body-step__telemetry-head">
            <b class="am-num">{{ data.height }} CM</b>
          </div>
          <svg class="am-body-step__gauge" viewBox="0 0 240 20" preserveAspectRatio="none" aria-hidden="true">
            <rect width="240" height="8" y="6" fill="#020618" />
            <rect :width="heightRatio * 240" height="6" y="7" :fill="`url(#${uid}-fill)`" />
            <path
              d="M0 16v3M24 16v2M48 16v2M72 16v2M96 16v2M120 16v3M144 16v2M168 16v2M192 16v2M216 16v2M240 16v3"
              stroke="#8af0ff"
              stroke-opacity=".42"
              vector-effect="non-scaling-stroke"
            />
            <polygon :points="`${heightRatio * 240},1 ${heightRatio * 240 + 5},10 ${heightRatio * 240},19 ${heightRatio * 240 - 5},10`" fill="var(--am-lime)" />
          </svg>
          <div class="am-body-step__summary">
            <span class="am-tag am-tag--ink">性别 · {{ data.gender }}</span>
            <span v-if="showBreasts" class="am-tag am-tag--ink">臀围 <b class="am-num">{{ data.hips }}cm</b> · <b class="am-num">{{ data.cupSize }}</b> 杯</span>
            <span v-if="showPenis" class="am-tag am-tag--ink">长度 <b class="am-num">{{ data.cockLength }}cm</b></span>
          </div>
        </div>
      </section>

      <section class="am-card am-card--cyan am-body-step__identity" aria-labelledby="am-body-identity">
        <div class="am-body-step__panel-head">
          <h3 id="am-body-identity" class="am-section">校园身份</h3>
          <span class="am-tag" :class="allowIdentitySelection ? 'am-tag--ink' : 'am-tag--red'">
            {{ allowIdentitySelection ? '自由选择' : '角色绑定' }}
          </span>
        </div>

        <template v-if="allowIdentitySelection">
          <label v-if="currentArchetypes.length > 4" class="am-field am-body-step__subcard">
            <span class="am-field__label">筛选校园身份</span>
            <input v-model.trim="archetypeQuery" class="am-input" type="search" placeholder="筛选身份…" />
          </label>
          <p class="am-hint">选择 1 个核心身份（{{ filteredArchetypes.length }}/{{ currentArchetypes.length }}）</p>
          <div class="am-chips am-body-step__identities" role="group" aria-label="校园身份选项">
            <button
              v-for="identity in filteredArchetypes"
              :key="identity.id"
              type="button"
              class="am-chip am-body-step__keycap"
              :aria-pressed="data.archetypeId === identity.id"
              :disabled="isUpdating"
              @click="handleArchetypeSelect(identity.id)"
            >
              {{ identity.name }}
            </button>
          </div>
          <p v-if="!filteredArchetypes.length" class="am-hint">没有匹配的校园身份</p>
        </template>

        <div v-if="selectedArchetype" class="am-body-step__identity-detail">
          <div class="am-body-step__identity-banner">
            <span class="am-body-step__banner-icon">
              <AdmissionIcon :name="allowIdentitySelection ? 'id-card' : 'lock'" :size="17" />
            </span>
            <h4>{{ selectedArchetype.name }}</h4>
            <span v-if="selectedArchetype.fixedStart" class="am-tag am-tag--lime am-num">
              {{ selectedArchetype.fixedStart.rank }}-RANK
            </span>
            <span v-else-if="selectedArchetype.startingRank" class="am-tag am-tag--ink am-num">
              {{ selectedArchetype.startingRank }}-RANK
            </span>
          </div>
          <p class="am-body-step__desc">{{ selectedArchetype.description }}</p>
          <div class="am-body-step__effect-card">
            <div class="am-body-step__identity-effect">
              <span class="am-tag am-tag--ink">身份效果</span>
              <strong>{{ selectedArchetype.passiveSkill.name }}</strong>
            </div>
            <p v-for="mechanism in selectedArchetype.mechanisms" :key="mechanism.id">{{ mechanism.description }}</p>
          </div>
          <p v-if="selectedArchetype.fixedStart" class="am-note am-body-step__callout">
            <AdmissionIcon name="lock" :size="15" />
            <span>
              固定以 {{ selectedArchetype.fixedStart.level }} 级、{{ selectedArchetype.fixedStart.rank }}-rank、
              {{ selectedArchetype.fixedStart.potential }} 潜力开局，等级与潜力固定，加点额度另计。
            </span>
          </p>
          <p v-else-if="selectedArchetype.startingRank" class="am-hint">
            初始段位固定为 {{ selectedArchetype.startingRank }}-rank。
          </p>
          <div v-if="bonuses.length" class="am-field">
            <span class="am-field__label">永久状态加成</span>
            <dl class="am-body-step__bonuses">
              <div v-for="[key, value] in bonuses" :key="key" :class="value > 0 ? 'is-pos' : 'is-neg'">
                <div class="am-body-step__bonus-top">
                  <dt>{{ getBonusLabel(key) }}</dt>
                  <dd class="am-num">{{ value > 0 ? '+' : '' }}{{ value }}{{ getBonusUnit(key) }}</dd>
                </div>
                <span class="am-body-step__bonus-bar" aria-hidden="true">
                  <i :style="{ width: `${bonusMeterPct(value)}%` }"></i>
                </span>
              </div>
            </dl>
          </div>
        </div>
        <p v-else class="am-note am-body-step__callout">
          <AdmissionIcon name="info" :size="16" />
          <span>{{ allowIdentitySelection ? '请从上方名册选择一个校园身份查看加成与专属机制' : '身份待登记' }}</span>
        </p>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue';
import { Gender, type CharacterData } from '../../../性斗学园测试版/开局/types';
import { useBodyDraft } from '../../../性斗学园测试版/开局/useBodyDraft';
import AdmissionIcon from './AdmissionIcon.vue';

const props = defineProps<{
  data: CharacterData;
  allowIdentitySelection: boolean;
}>();

const emit = defineEmits<{
  (e: 'update-data', data: CharacterData): void;
}>();

const {
  CUP_SIZES,
  GENITAL_TYPES,
  isUpdating,
  archetypeQuery,
  currentArchetypes,
  filteredArchetypes,
  isOther,
  showBreasts,
  showPenis,
  selectedArchetype,
  getBonusLabel,
  getBonusUnit,
  updateData,
  handleArchetypeSelect,
  toggleFeature,
  setFuta,
} = useBodyDraft(props, (event, fields) => emit(event, { ...props.data, ...fields }));

const ranges = [
  { key: 'height', label: '身高', min: 135, max: 195 },
  { key: 'hips', label: '臀围', min: 75, max: 120 },
  { key: 'cockLength', label: '阴茎长度', min: 5, max: 30 },
] as const;

const measurements = computed(() =>
  ranges.filter(({ key }) => key === 'height' || (key === 'hips' ? showBreasts.value : showPenis.value)),
);
const uid = `am-body-${useId()}`;
const rangePct = (value: number, min: number, max: number) =>
  Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));
const bonusMeterPct = (value: number) => Math.max(16, Math.min(100, Math.round(Math.abs(value) * 3.2)));
const heightRatio = computed(() => Math.max(0.04, Math.min(0.96, (props.data.height - 135) / (195 - 135))));
const bonuses = computed(() =>
  selectedArchetype.value ? Object.entries(selectedArchetype.value.permanentState.bonus).filter(([, value]) => value !== 0) : [],
);
</script>

<style scoped lang="scss">
.am-body-wrap {
  display: grid;
  gap: 14px;
  min-width: 0;
}

.am-body-step {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  align-items: start;
  gap: 14px;

  &.is-choose-first {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);

    .am-body-step__identity {
      order: -1;
    }
  }
}

.am-body-step__measurements,
.am-body-step__identity {
  display: grid;
  min-width: 0;
  gap: 14px;
  --am-card-bg: linear-gradient(160deg, #16266b 0%, #0c1540 100%);

  :is(.am-section, .am-note) {
    margin: 0;
  }
}

.am-body-step__measurements {
  --am-card-bg: linear-gradient(160deg, #121f58 0%, #0a1238 100%);
}

.am-body-step__defs {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
}

.am-body-step__panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 10px;
  box-shadow: inset 0 -1px 0 var(--am-line);
}

.am-body-step__tool-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  background: #040920;
  box-shadow:
    inset 0 1px 0 #8af0ff33,
    inset 0 0 0 1px #2f48b4;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.16em;
  transform: skewX(var(--am-skew));
}

.am-body-step__section-icon {
  color: var(--am-cyan);
}

.am-body-step__ranges,
.am-body-step__traits {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
}

.am-body-step__range-card,
.am-body-step__subcard {
  gap: 8px;
  padding: 11px 13px 12px;
  background:
    linear-gradient(180deg, #ffffff10 0, transparent 44%),
    linear-gradient(180deg, #182a74 0%, #0d1748 100%);
  box-shadow:
    inset 0 1px 0 #8af0ff40,
    inset 0 0 0 1px #2f48b4,
    0 4px 0 #04081f;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
}

.am-body-step__subhead {
  justify-content: space-between;
}

.am-body-step__range-label {
  justify-content: space-between;
  align-items: center;
}

.am-body-step__reading {
  padding: 2px 9px;
  background: #040920;
  box-shadow:
    inset 0 2px 6px #000000b3,
    inset 0 0 0 1px #2b42a8;
  color: var(--am-cyan);
  font-size: var(--am-fs-20);
  line-height: 1.05;
  white-space: nowrap;
  filter: drop-shadow(1px 1px 0 #01030d);

  small {
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
  }
}

.am-body-step__range {
  position: relative;
  display: grid;
  align-items: center;
  min-width: 0;

  svg {
    position: absolute;
    top: 50%;
    left: 7.5px;
    width: calc(100% - 15px);
    height: 22px;
    min-width: 0;
    transform: translateY(-46%);
    pointer-events: none;
  }
}

.am-body-step__range-fill {
  filter: drop-shadow(0 0 3px #21dff380);
}

.am-body-step__slider.am-input {
  z-index: 1;
  height: 28px;
  margin: 0;
  padding: 0;
  appearance: none;
  border: 0;
  background: transparent;
  box-shadow: none;
  cursor: pointer;

  &::-webkit-slider-thumb {
    width: 15px;
    height: 19px;
    appearance: none;
    border: 2px solid #020618;
    background:
      linear-gradient(90deg, transparent 0 38%, #dce95e 38% 62%, transparent 62% 100%),
      linear-gradient(180deg, #ffffff 0%, #8af0ff 48%, #21dff3 100%);
    box-shadow: 2px 3px 0 #01030d;
    transform: skewX(var(--am-skew));
  }

  &::-moz-range-thumb {
    width: 12px;
    height: 16px;
    border: 2px solid #020618;
    background:
      linear-gradient(90deg, transparent 0 38%, #dce95e 38% 62%, transparent 62% 100%),
      linear-gradient(180deg, #ffffff 0%, #8af0ff 48%, #21dff3 100%);
    box-shadow: 2px 3px 0 #01030d;
    transform: skewX(var(--am-skew));
  }

  &:focus-visible {
    outline: 2px solid var(--am-cyan);
    outline-offset: 2px;
  }
}

.am-body-step__scale {
  display: flex;
  justify-content: space-between;
  padding: 0 5px;
  color: var(--am-text-3);
  font-size: var(--am-fs-10);
  line-height: 1;
}

.am-body-step__keycap {
  min-height: 36px;

  &::before {
    background: linear-gradient(180deg, #24388e 0%, #13205a 100%);
    box-shadow:
      inset 0 1px 0 #ffffff33,
      inset 0 0 0 1px #425dc7,
      0 3px 0 #050a24,
      3px 5px 0 #01030d;
  }

  &[aria-pressed='true']::before {
    background: linear-gradient(180deg, #c6fbff 0%, #21dff3 48%, #0fb0d2 100%);
    box-shadow:
      inset 0 2px 0 #ffffffeb,
      0 3px 0 #096b82,
      4px 6px 0 #01030d,
      0 8px 18px -5px #21dff3b3;
  }
}

.am-body-step__cups {
  gap: 7px;
  padding: 2px 2px 4px;

  .am-chip {
    min-width: 38px;
    padding: 0 9px;
  }
}

.am-body-step__telemetry {
  position: relative;
  display: grid;
  gap: 9px;
  margin-top: 2px;
  padding: 13px 15px;
  background:
    linear-gradient(var(--am-cyan), var(--am-cyan)) 6px 6px / 14px 2px no-repeat,
    linear-gradient(var(--am-cyan), var(--am-cyan)) 6px 6px / 2px 14px no-repeat,
    linear-gradient(var(--am-cyan), var(--am-cyan)) right 6px bottom 6px / 14px 2px no-repeat,
    linear-gradient(var(--am-cyan), var(--am-cyan)) right 6px bottom 6px / 2px 14px no-repeat,
    repeating-linear-gradient(90deg, #21dff30d 0 1px, transparent 1px 16px),
    linear-gradient(180deg, #040920 0%, #08123a 100%);
  box-shadow:
    inset 0 3px 10px #000000cc,
    inset 0 0 0 1px #2d45b0,
    0 1px 0 #8af0ff24;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
}

.am-body-step__telemetry-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  font-weight: 800;
  letter-spacing: 0.2em;

  span {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }

  i {
    width: 8px;
    height: 8px;
    background: var(--am-lime);
    transform: rotate(45deg);
  }

  b {
    padding: 1px 8px;
    background: #0b1748;
    box-shadow: inset 0 0 0 1px #3955ca;
    color: #fff;
    font-size: var(--am-fs-13);
    letter-spacing: 0.08em;
  }
}

.am-body-step__gauge {
  display: block;
  width: 100%;
  height: 18px;
}

.am-body-step__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.am-body-step__identities {
  padding: 3px 6px 6px;
}

.am-body-step__identity-detail {
  display: grid;
  gap: 11px;
  min-width: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-13);

  p {
    margin: 0;
    line-height: 1.65;
  }
}

.am-body-step__identity-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  background:
    repeating-linear-gradient(-14deg, #21dff314 0 2px, transparent 2px 9px),
    linear-gradient(95deg, #213ca0 0%, #112062 68%, #09133e 100%);
  box-shadow:
    inset 0 2px 0 #8af0ff99,
    inset 0 0 0 1px #4b6ef0,
    5px 5px 0 #02051a;
  color: var(--am-cyan-2);
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);

  h4 {
    flex: 1 1 auto;
    margin: 0;
    color: #fff;
    font-size: var(--am-fs-20);
    font-style: italic;
    font-weight: 900;
    text-shadow: 2px 2px 0 #01030d;
  }
}

.am-body-step__banner-icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  background: var(--am-cyan);
  box-shadow: 3px 3px 0 #01030d;
  color: var(--am-void);
  transform: skewX(var(--am-skew));

  :deep(.am-icon) {
    transform: skewX(calc(var(--am-skew) * -1));
  }
}

.am-body-step__desc {
  color: var(--am-text);
}

.am-body-step__effect-card {
  display: grid;
  gap: 8px;
  padding: 11px 13px;
  background: linear-gradient(180deg, #060d2e 0%, #091442 100%);
  box-shadow:
    inset 0 2px 8px #00000099,
    inset 0 0 0 1px #2c44ae,
    0 1px 0 #8af0ff24;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
}

.am-body-step__identity-effect {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;

  strong {
    color: #fff;
    font-size: var(--am-fs-15);
    font-style: italic;
  }
}

.am-body-step__callout {
  border-left: 0;
  background: linear-gradient(90deg, #132366 0%, #0b1440 100%);
  box-shadow:
    inset 0 1px 0 #8af0ff33,
    inset 0 0 0 1px #324cc0;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
}

.am-body-step__bonuses {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 10px;
  margin: 0;

  > div {
    display: grid;
    gap: 6px;
    padding: 8px 11px;
    background: linear-gradient(180deg, #102460 0%, #08133a 100%);
    box-shadow:
      inset 0 1px 0 #8af0ff33,
      inset 0 0 0 1px #2d46b2,
      3px 4px 0 #02051a;
    clip-path: polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%);
  }

  > div.is-pos {
    background: linear-gradient(180deg, #112c6e 0%, #081844 100%);
    box-shadow:
      inset 0 1px 0 #8af0ff59,
      inset 0 0 0 1px #21dff373,
      3px 4px 0 #02051a;

    dd {
      background: #04102e;
      box-shadow: inset 0 0 0 1px #21dff366;
      color: var(--am-cyan-2);
    }

    .am-body-step__bonus-bar i {
      background: linear-gradient(90deg, #21dff3, #b8f8ff);
    }
  }

  > div.is-neg {
    background: linear-gradient(180deg, #32123c 0%, #170928 100%);
    box-shadow:
      inset 0 1px 0 #ff9fb03d,
      inset 0 0 0 1px #f4325280,
      3px 4px 0 #02051a;

    dd {
      background: #18061c;
      box-shadow: inset 0 0 0 1px #f4325280;
      color: #ff9fb0;
    }

    .am-body-step__bonus-bar i {
      background: linear-gradient(90deg, #f43252, #ff8fa3);
    }
  }

  dt {
    color: var(--am-text);
    font-size: var(--am-fs-12);
    font-weight: 700;
  }

  dd {
    margin: 0;
    padding: 1px 7px;
    font-size: var(--am-fs-13);
    line-height: 1.25;
    transform: skewX(var(--am-skew));
  }
}

.am-body-step__bonus-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.am-body-step__bonus-bar {
  display: block;
  height: 3px;
  background: #03071b;

  i {
    display: block;
    height: 100%;
  }
}

@media (max-width: 900px) {
  .am-body-step,
  .am-body-step.is-choose-first {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .am-body-step__measurements,
  .am-body-step__identity {
    padding: 14px;
  }

  .am-body-step__ranges,
  .am-body-step__traits,
  .am-body-step__bonuses {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
