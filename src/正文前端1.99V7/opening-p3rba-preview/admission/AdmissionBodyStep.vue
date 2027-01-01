<template>
  <section class="am-body-wrap am-enter" aria-labelledby="am-body-title">
    <header class="body-title">
      <small>03 // {{ allowIdentitySelection ? 'ARCHETYPE & METRICS' : 'SOMATIC METRICS' }}</small>
      <h2 id="am-body-title">{{ allowIdentitySelection ? '校园身份与身体数据' : '身体数据测绘' }}</h2>
    </header>

    <div class="am-body-step" :class="{ 'is-choose-first': allowIdentitySelection }">
      <section class="am-body-step__measurements" aria-labelledby="am-body-metrics-title">
        <svg class="am-body-step__defs" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient :id="`${uid}-fill`" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#ffffff" />
              <stop offset="0.45" stop-color="#38ecff" />
              <stop offset="1" stop-color="#119ad6" />
            </linearGradient>
            <pattern :id="`${uid}-seg`" width="5" height="20" patternUnits="userSpaceOnUse">
              <rect x="4.1" width="0.9" height="20" fill="#072282" />
            </pattern>
          </defs>
        </svg>

        <div class="am-body-step__panel-head">
          <h3 id="am-body-metrics-title" class="am-section">身体测量 <small>METRICS</small></h3>
          <span class="am-body-step__tool-badge">
            <AdmissionIcon class="am-body-step__section-icon" name="ruler" :size="15" />
            <b class="am-num">CALIPER</b>
          </span>
        </div>

        <figure class="am-scanner">
          <svg viewBox="0 0 300 264" fill="none" aria-hidden="true">
            <defs>
              <pattern :id="`${uid}-grid`" width="18" height="18" patternUnits="userSpaceOnUse">
                <path d="M0 18V0h18" stroke="#9bffff" stroke-opacity=".18" />
              </pattern>
            </defs>
            <path d="M68 7h220l-63 234H5z" fill="#071e69" fill-opacity=".76" />
            <path d="M68 7h220l-63 234H5z" :fill="`url(#${uid}-grid)`" />
            <path d="M68 7h220l-63 234H5z" stroke="#9efaff" stroke-opacity=".68" stroke-width="1.25" />
            <path d="M71 11h212l-61 226H10z" stroke="#9efaff" stroke-opacity=".22" stroke-width=".75" />
            <path d="M68 7h76l-1 2.5H67z" fill="#1fe5f7" />
            <path d="M146 7h22l-1 2.5h-22z" fill="#f43252" />
            <g stroke="#8af7ff">
              <path d="M77 18v204h146M88 27h127M88 87h115" opacity=".36" />
              <path
                v-for="n in 61"
                :key="n"
                :d="`M77 ${26 + n}h${(n - 1) % 10 === 0 ? 13 : (n - 1) % 5 === 0 ? 8 : 3}`"
              />
              <ellipse cx="157" cy="222" rx="48" ry="8" />
              <ellipse cx="157" cy="222" rx="61" ry="12" stroke-dasharray="18 4 2 4" opacity=".6" />
            </g>
            <g fill="#d7ffff" font-size="8" font-weight="700" text-anchor="end">
              <text v-for="n in 7" :key="n" x="72" :y="30 + (n - 1) * 10">{{ 205 - n * 10 }}</text>
            </g>
            <g :transform="`translate(157 222) scale(1 ${data.height / 180})`">
              <ellipse cy="-184" rx="15" ry="4" stroke="#fff" />
              <path d="M-8-178l8-2 8 2 2 10-4 9-6 3-6-3-4-9z" fill="#efffff" />
              <path
                d="M-6-154l-15 5-8 32-7 27 5 3 13-31 4-13 5 28-5 16 4 38 3 46h7l4-79 6 79h7l4-46 2-38-7-16 3-28 7 18 10 26 5-3-7-31-9-28-15-5z"
                fill="#63d8f5"
                stroke="#e4ffff"
                stroke-width="1.2"
              />
              <path d="M-20-148l20 8 14-12-8 45-15 4zM-14-85l17 4-8 35zM5-80l16-8-6 44z" fill="#3976bd" />
              <g stroke="#9affff" fill="#41edff" fill-opacity=".13">
                <ellipse v-if="showBreasts" cy="-132" :rx="23 + CUP_SIZES.indexOf(data.cupSize) * 1.6" ry="6" />
                <ellipse v-if="showBreasts" cy="-88" :rx="21 + (data.hips - 75) * 0.38" ry="7" />
                <path v-if="showPenis" :d="`M29 -83h6v${data.cockLength}h-6`" stroke="#fff" fill="none" />
              </g>
            </g>
            <g :transform="`translate(0 ${222 - data.height})`">
              <path d="M77 0h125l9-9h38" stroke="#eaffff" />
              <path d="M78 0l-10-4v8z" fill="#ff3458" />
              <text x="216" y="-12" fill="white" font-size="10" font-weight="900">{{ data.height }} CM</text>
            </g>
            <path d="M22 216v19h16M269 16h-15m10-6v19" stroke="#9dfcff" />
            <text x="81" y="251" fill="#ceffff" font-size="8" letter-spacing="2">SOMATIC / {{ data.gender }}</text>
          </svg>
          <figcaption>
            <b class="am-num">{{ data.height }}</b> CM <small v-if="showBreasts">{{ data.cupSize }} CUP</small>
          </figcaption>
        </figure>

        <!-- 右侧闭合矢量测绘卡尺控制台 -->
        <div class="am-calipers">
          <AdmissionPlate kind="panel" :default-width="560" :default-height="252" />

          <div v-if="isOther" class="am-field am-body-step__features" role="group" aria-labelledby="am-body-features">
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
              <button
                type="button"
                class="am-chip am-body-step__keycap"
                :aria-pressed="data.configFeatures.hasBreasts"
                @click="toggleFeature('hasBreasts')"
              >
                女性性征
              </button>
              <button
                type="button"
                class="am-chip am-body-step__keycap"
                :aria-pressed="data.configFeatures.hasPenis"
                @click="toggleFeature('hasPenis')"
              >
                男性性征
              </button>
            </div>
            <p v-if="!data.configFeatures.hasBreasts && !data.configFeatures.hasPenis" class="am-hint">
              当前为无性特征
            </p>
          </div>

          <div class="am-body-step__ranges">
            <label v-for="field in measurements" :key="field.key" class="am-field am-body-step__range-cell">
              <span class="am-field__label am-body-step__range-label">
                <span>{{ field.label }}</span>
                <span class="am-body-step__reading am-num">{{ data[field.key] }} <small>cm</small></span>
              </span>
              <span class="am-body-step__range">
                <svg viewBox="-2 0 104 22" preserveAspectRatio="none" aria-hidden="true">
                  <g transform="skewX(-16)">
                    <rect y="4" width="100" height="10" fill="#061b6d" fill-opacity=".86" />
                    <rect
                      y="5"
                      :width="rangePct(data[field.key], field.min, field.max)"
                      height="8"
                      :fill="`url(#${uid}-fill)`"
                      class="am-body-step__range-fill"
                    />
                    <rect y="4" width="100" height="10" :fill="`url(#${uid}-seg)`" />
                    <rect y="4" width="100" height="0.8" fill="#c4feff" fill-opacity=".48" />
                    <path
                      d="M0 16v5m10-5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v5m10-5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v2.5m10-2.5v5"
                      stroke="#c4feff"
                      stroke-opacity=".62"
                      vector-effect="non-scaling-stroke"
                    />
                  </g>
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

          <div v-if="showBreasts" class="am-field" role="group" aria-labelledby="am-body-cup">
            <span id="am-body-cup" class="am-field__label am-body-step__subhead">
              <span>罩杯规格</span>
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
            <label v-if="showBreasts" class="am-field">
              <span class="am-field__label">女性性器特征</span>
              <select
                class="am-line-select"
                :value="data.femaleGenitalType ?? ''"
                @change="updateData({ femaleGenitalType: ($event.target as HTMLSelectElement).value })"
              >
                <option value="" disabled>请选择</option>
                <option v-for="type in GENITAL_TYPES[Gender.FEMALE]" :key="type" :value="type">{{ type }}</option>
              </select>
            </label>
            <label v-if="showPenis" class="am-field">
              <span class="am-field__label">男性性器特征</span>
              <select
                class="am-line-select"
                :value="data.maleGenitalType ?? ''"
                @change="updateData({ maleGenitalType: ($event.target as HTMLSelectElement).value })"
              >
                <option value="" disabled>请选择</option>
                <option v-for="type in GENITAL_TYPES[Gender.MALE]" :key="type" :value="type">{{ type }}</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <section class="am-body-step__identity" aria-labelledby="am-body-identity">
        <div class="am-body-step__panel-head">
          <h3 id="am-body-identity" class="am-section">校园身份 <small>ARCHETYPE</small></h3>
          <span class="am-tag" :class="allowIdentitySelection ? 'am-tag--ink' : 'am-tag--red'">
            {{ allowIdentitySelection ? '自由选择' : '角色绑定' }}
          </span>
        </div>

        <div v-if="allowIdentitySelection" class="am-roster">
          <AdmissionPlate kind="panel" :default-width="360" :default-height="236" />
          <label v-if="currentArchetypes.length > 4" class="am-field">
            <span class="am-field__label">
              <span>筛选校园身份</span>
              <b class="am-body-step__count am-num">{{ filteredArchetypes.length }}/{{ currentArchetypes.length }}</b>
            </span>
            <input v-model.trim="archetypeQuery" class="am-line-input" type="search" placeholder="筛选身份…" />
          </label>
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
        </div>

        <!-- 右侧闭合矢量校园身份档案舱 -->
        <div v-if="selectedArchetype" class="am-body-step__identity-detail">
          <AdmissionPlate kind="panel" tone="raised" :default-width="560" :default-height="242" />

          <div class="am-body-step__identity-banner">
            <AdmissionPlate kind="well" tone="well" :default-width="524" :default-height="60" />
            <svg class="am-rank-crest" viewBox="0 0 116 74" aria-hidden="true">
              <path d="M0 74 27 0h85L85 74z" fill="#6ff4ff" />
              <path d="M10 74 37 0h6L16 74zM96 7l10-7h9l-11 9z" fill="#ffffff" />
              <text
                x="62"
                y="63"
                text-anchor="middle"
                font-size="74"
                font-weight="900"
                font-style="italic"
                fill="#072282"
              >
                {{ rank }}
              </text>
            </svg>
            <span class="am-body-step__banner-icon">
              <AdmissionIcon :name="allowIdentitySelection ? 'id-card' : 'lock'" :size="16" />
            </span>
            <h4>{{ selectedArchetype.name }}</h4>
            <span class="am-tag am-tag--lime am-num">{{ rank }}-RANK</span>
          </div>

          <p class="am-body-step__desc">{{ selectedArchetype.description }}</p>

          <div class="am-body-step__effect-card">
            <AdmissionPlate kind="well" tone="well" :default-width="524" :default-height="68" />
            <div class="am-body-step__identity-effect">
              <span class="am-tag am-tag--ink">身份效果</span>
              <strong>{{ selectedArchetype.passiveSkill.name }}</strong>
              <span class="am-body-step__effect-code am-num" aria-hidden="true">EFFECT // PASSIVE</span>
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
          <span>{{ allowIdentitySelection ? '请从左侧名册选择一个校园身份查看加成与专属机制' : '身份待登记' }}</span>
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
import AdmissionPlate from './AdmissionPlate.vue';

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
const rank = computed(
  () =>
    selectedArchetype.value?.fixedStart?.rank ??
    selectedArchetype.value?.startingRank ??
    props.data.attributes.角色基础._段位,
);
const bonuses = computed(() =>
  selectedArchetype.value
    ? Object.entries(selectedArchetype.value.permanentState.bonus).filter(([, value]) => value !== 0)
    : [],
);
</script>

<style scoped lang="scss">
.body-title {
  position: relative;
  display: grid;
  gap: 2px;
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
    font-weight: 900;
    letter-spacing: 0.19em;
    text-shadow: var(--am-text-halo-sm);
  }

  h2 {
    margin: 2px 0;
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-34);
    font-style: italic;
    font-weight: 900;
    line-height: 1.04;
    letter-spacing: 0.02em;
    text-shadow:
      3px 3px 0 var(--am-red),
      6px 6px 0 rgba(4, 15, 68, 0.88);
  }
}

.am-body-wrap,
.am-body-step,
.am-calipers,
.am-roster,
.am-body-step__identity-detail {
  display: grid;
  min-width: 0;
  gap: 12px;
}

.am-body-step {
  gap: 12px;
}

.am-body-step__measurements,
.am-body-step__identity {
  display: grid;
  grid-template-columns: minmax(180px, 0.72fr) minmax(0, 1.48fr);
  align-items: start;
  gap: 10px 20px;
  min-width: 0;
}

.am-body-step__identity {
  grid-template-columns: minmax(0, 0.96fr) minmax(0, 1.54fr);
}

.am-body-step:not(.is-choose-first) .am-body-step__identity-detail {
  grid-column: 1 / -1;
}

.am-body-step__defs {
  position: absolute;
  width: 0;
  height: 0;
}

.am-body-step__panel-head {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--am-line);

  h3 {
    margin: 0;
  }
}

.am-body-step__tool-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  background: rgba(6, 24, 96, 0.68);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.45);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  letter-spacing: 0.14em;
  clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);
}

.am-scanner {
  position: relative;
  align-self: center;
  margin: 0;
  min-width: 0;
  color: white;
  filter: drop-shadow(5px 6px 0 rgba(4, 18, 82, 0.44));

  svg {
    display: block;
    width: 100%;
  }

  figcaption {
    display: flex;
    align-items: baseline;
    gap: 6px;
    margin: 2px 0 0 10%;
    font-weight: 900;
    font-style: italic;
    color: var(--am-cyan-2);

    b {
      font-size: var(--am-fs-46);
      color: white;
      line-height: 0.92;
      text-shadow: 3px 3px 0 rgba(5, 22, 94, 0.6);
    }

    small {
      padding-left: 8px;
      border-left: 2px solid currentColor;
      font-size: var(--am-fs-13);
    }
  }
}

.am-calipers,
.am-roster,
.am-body-step__identity-detail {
  position: relative;
  isolation: isolate;
  gap: 9px;
  padding: 11px 16px 13px;
}

.am-calipers {
  align-self: center;

  .am-field {
    min-width: 0;
    gap: 5px;
  }
}

.am-body-step__ranges,
.am-body-step__traits,
.am-body-step__bonuses {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 148px), 1fr));
  gap: 10px 12px;
}

.am-body-step__range-cell {
  padding: 8px 11px 9px;
  background: rgba(6, 24, 96, 0.44);
  box-shadow:
    inset 0 1px 0 rgba(224, 254, 255, 0.22),
    inset 0 0 0 1px rgba(154, 236, 255, 0.3);
}

.am-body-step__range-label,
.am-body-step__subhead,
.am-body-step__scale,
.am-body-step__bonus-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.am-body-step__reading {
  padding: 1px 8px;
  background: rgba(5, 20, 86, 0.72);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.44);
  font-size: var(--am-fs-20);
  color: #ffffff;
  line-height: 1.1;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);

  small {
    font-size: var(--am-fs-10);
    color: var(--am-cyan-2);
  }
}

.am-body-step__scale {
  font-size: var(--am-fs-10);
  color: var(--am-cyan-2);
}

.am-body-step__range {
  display: grid;
  align-items: center;
  position: relative;
  min-width: 0;

  svg {
    position: absolute;
    inset-inline: 7px;
    width: calc(100% - 14px);
    height: 18px;
    pointer-events: none;
  }
}

.am-input.am-body-step__slider {
  position: relative;
  appearance: none;
  width: 100%;
  min-width: 0;
  height: 26px;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  cursor: pointer;

  @mixin thumb {
    appearance: none;
    width: 16px;
    height: 22px;
    border: 0;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 22'%3E%3Cpolygon points='4,1 15,1 12,21 1,21' fill='%23071e69' stroke='%23ffffff' stroke-width='1.8'/%3E%3Cpolygon points='9.5,2.2 14,2.2 11.3,19.8 6.8,19.8' fill='%23f43252'/%3E%3C/svg%3E")
      center / 100% 100% no-repeat;
  }

  &::-webkit-slider-thumb {
    @include thumb;
  }

  &::-moz-range-thumb {
    @include thumb;
  }
}

.am-body-step__count {
  margin-left: auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
}

.am-body-step__identities,
.am-body-step__cups {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 2px 2px 4px;
}

.am-body-step__keycap {
  min-height: 34px;
  padding: 0 12px;
}

.am-body-step__cups .am-chip {
  min-width: 36px;
  padding: 0 9px;
}

.am-body-step__identity-banner {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  overflow: hidden;
  gap: 10px;
  min-height: 58px;
  padding: 8px 16px 8px min(23%, 98px);
  color: #ffffff;

  h4 {
    margin: 0;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-22);
    font-weight: 900;
    letter-spacing: 0.02em;
    text-shadow: var(--am-text-halo);
  }

  .am-tag {
    margin-left: auto;
  }
}

.am-rank-crest {
  position: absolute;
  z-index: -1;
  left: -6px;
  top: -4%;
  height: 112%;
  max-width: 23%;
}

.am-body-step__banner-icon {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  background: rgba(31, 229, 247, 0.22);
  box-shadow: inset 0 0 0 1px rgba(176, 250, 255, 0.55);
  color: var(--am-cyan-2);
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.am-body-step__identity-detail p,
.am-roster p {
  margin: 0;
  font-size: var(--am-fs-13);
  line-height: 1.55;
}

.am-body-step__desc {
  color: #ffffff;
  font-weight: 600;
  text-shadow: var(--am-text-halo-sm);
}

.am-body-step__effect-card {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 6px;
  padding: 10px 14px;
}

.am-body-step__identity-effect {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;

  strong {
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-15);
    font-weight: 900;
    letter-spacing: 0.02em;
    text-shadow: var(--am-text-halo-sm);
  }
}

.am-body-step__effect-code {
  margin-left: auto;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.16em;
  opacity: 0.78;
}

.am-body-step__bonuses {
  margin: 2px 0 0;

  > div {
    display: grid;
    gap: 5px;
    padding: 8px 11px;
    background: rgba(6, 24, 96, 0.56);
    box-shadow:
      inset 0 1px 0 rgba(224, 254, 255, 0.28),
      inset 0 0 0 1px rgba(154, 236, 255, 0.42);
  }

  > div.is-pos {
    border-left: 3px solid var(--am-cyan);
  }

  > div.is-neg {
    border-left: 3px solid var(--am-red);
    background: rgba(84, 20, 78, 0.48);
    box-shadow:
      inset 0 1px 0 rgba(255, 198, 212, 0.25),
      inset 0 0 0 1px rgba(255, 138, 162, 0.52);

    dd {
      color: #ffc8d4;
    }
  }

  dt {
    color: var(--am-text);
    font-size: var(--am-fs-12);
    font-weight: 700;
  }

  dd {
    margin: 0;
    color: var(--am-cyan-2);
    font-size: var(--am-fs-13);
  }
}

.am-body-step__bonus-bar {
  display: block;
  height: 5px;
  background: rgba(4, 16, 68, 0.72);
  transform: skewX(-20deg);

  i {
    display: block;
    height: 100%;
    background: repeating-linear-gradient(90deg, #65f0ff 0 8px, transparent 8px 10px);
  }

  .is-neg & i {
    background: repeating-linear-gradient(90deg, #ff7997 0 8px, transparent 8px 10px);
  }
}

@media (max-width: 860px) {
  .am-body-step__measurements {
    grid-template-columns: minmax(0, 0.72fr) minmax(0, 1fr);
    gap: 12px;
  }

  .am-body-step__identity {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 620px) {
  .am-body-step__measurements {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-scanner {
    justify-self: center;
    width: min(100%, 272px);

    figcaption b {
      font-size: var(--am-fs-40);
    }
  }

  .am-calipers,
  .am-roster,
  .am-body-step__identity-detail {
    padding-inline: 12px;
  }
}
</style>
