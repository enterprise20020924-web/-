<template>
  <section class="am-loadout am-enter" aria-labelledby="am-loadout-title">
    <header class="rack-title">
      <small>05 // {{ isLifeSimMode ? 'INNATE TRAITS' : 'TACTICAL LOADOUT' }}</small>
      <h2 id="am-loadout-title">{{ isLifeSimMode ? '特质登记' : '特长登记' }}</h2>
    </header>

    <!-- 顶部闭合矢量 5+2 物理上浮弹出式卡带总舱 -->
    <div class="cartridge-belt" :class="{ solo: isLifeSimMode }">
      <AdmissionPlate kind="panel" tone="raised" :default-width="940" :default-height="98" />

      <section v-for="group in groups" :key="group.id" class="socket-bank" :aria-label="group.title">
        <h3>
          <AdmissionIcon :name="group.icon" :size="15" />
          <span>{{ group.title }}</span>
          <span class="socket-pips" aria-hidden="true">
            <i v-for="n in group.limit" :key="n" :class="{ 'is-on': n <= group.count }"></i>
          </span>
          <b class="am-num">{{ group.count }} / {{ group.limit }}</b>
        </h3>
        <div class="socket-rail" :style="{ '--sockets': group.limit }">
          <div v-for="slot in group.limit" :key="slot" class="socket">
            <svg class="socket-frame" viewBox="0 0 100 54" preserveAspectRatio="none" fill="none" aria-hidden="true">
              <path
                d="M7 2H98.5L96.5 41L87.5 52H1.5V9Z"
                fill="rgba(6, 26, 102, 0.74)"
                stroke="rgba(162, 238, 255, 0.62)"
                stroke-width="1.15"
                vector-effect="non-scaling-stroke"
              />
              <path
                d="M6 47.5H84.5L92.5 38M12 7h14m3 0h4m3 0h4"
                stroke="rgba(146, 224, 255, 0.55)"
                stroke-width="1.4"
                vector-effect="non-scaling-stroke"
              />
            </svg>
            <button
              v-if="group.selected[slot - 1]"
              type="button"
              class="am-loadout__slot is-filled"
              :aria-label="`卸下：${group.selected[slot - 1].name}`"
              @click="group.toggle(group.selected[slot - 1].id)"
            >
              <svg class="socket-cartridge" viewBox="0 0 100 54" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M7 1.5H98.5L96.2 42L87 52.5H1.5V8Z"
                  fill="#ffffff"
                  stroke="#1644e8"
                  stroke-width="1.4"
                  vector-effect="non-scaling-stroke"
                />
                <path d="M9 1.5H44V4.8H9Z" fill="#f43252" />
                <path d="M2.2 49.5H87.2L89.6 46.8H2.2Z" fill="#1fe5f7" />
              </svg>
              <span class="am-loadout__slot-idx am-num">0{{ slot }}</span>
              <span class="am-loadout__slot-name">{{ group.selected[slot - 1].name }}</span>
              <AdmissionIcon name="x" :size="13" />
            </button>
            <span v-else class="am-loadout__slot am-loadout__slot--empty" aria-hidden="true">
              <span class="am-loadout__slot-idx am-num">0{{ slot }}</span>
              <span>待装配</span>
            </span>
          </div>
        </div>
      </section>
    </div>

    <!-- 三舱立体键帽切换栏 -->
    <nav class="bay-switch" aria-label="选择登记库">
      <button
        v-for="group in groups"
        :key="group.id"
        type="button"
        class="bay-tab"
        :class="{ 'is-active': bay === group.id }"
        :aria-pressed="bay === group.id"
        @click="selectedBay = group.id"
      >
        <AdmissionPlate
          kind="tab"
          :tone="bay === group.id ? 'paper' : 'glass'"
          :default-width="228"
          :default-height="48"
        />
        <b class="bay-tab__num am-num">{{ group.id === 'active' ? '01' : '02' }}</b>
        <span class="bay-tab__title">{{ group.title }}库</span>
        <small class="am-num">{{ group.count }}/{{ group.limit }}{{ group.id === 'passive' ? ' · 必选' : '' }}</small>
      </button>
      <button
        type="button"
        class="bay-tab"
        :class="{ 'is-active': bay === 'presets' }"
        :aria-pressed="bay === 'presets'"
        @click="selectedBay = 'presets'"
      >
        <AdmissionPlate
          kind="tab"
          :tone="bay === 'presets' ? 'paper' : 'glass'"
          :default-width="228"
          :default-height="48"
        />
        <b class="bay-tab__num am-num">03</b>
        <span class="bay-tab__title">人物预设库</span>
        <small class="am-num">{{ playerPresets.length }} SAVED</small>
      </button>
    </nav>

    <!-- 六边全闭合抗锯齿矢量战术卡列表 -->
    <section
      v-for="group in groups"
      v-show="bay === group.id"
      :key="group.id"
      class="am-loadout__panel"
      :data-group="group.id"
      :aria-label="`${group.title}库`"
    >
      <p class="am-hint am-loadout__status-line" role="status">
        {{ group.full ? `${group.title}已选满，点击上方卡带可卸下。` : group.hint }}
      </p>
      <div class="am-loadout__choices">
        <button
          v-for="option in group.options"
          :key="option.id"
          type="button"
          class="am-loadout__choice"
          :data-rarity="option.rarity"
          :disabled="group.full && !group.selectedIds.has(option.id)"
          :aria-label="option.name"
          :aria-pressed="group.selectedIds.has(option.id)"
          :aria-describedby="`am-loadout-detail-${option.id}`"
          @click="group.toggle(option.id)"
        >
          <AdmissionPlate
            kind="card"
            :tone="group.selectedIds.has(option.id) ? 'paper' : 'glass'"
            :accent="group.selectedIds.has(option.id) ? '' : rarityAccent(option.rarity)"
            :default-width="450"
            :default-height="132"
          />
          <svg class="rarity-mark" viewBox="0 0 120 70" fill="none" aria-hidden="true">
            <path d="M0 64h47l40-55h29m-20 8h12m-12 4h8" stroke="currentColor" />
            <text
              x="112"
              y="75"
              text-anchor="end"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              font-size="82"
              font-weight="900"
              font-style="italic"
            >
              {{ option.rarity }}
            </text>
          </svg>
          <span class="am-loadout__choice-head">
            <AdmissionIcon :name="group.icon" :size="16" />
            <strong>{{ option.name }}</strong>
            <span class="am-tag am-loadout__rarity" :data-rarity="option.rarity">{{ option.rarity }}</span>
            <span v-if="group.selectedIds.has(option.id)" class="am-loadout__picked">
              <AdmissionIcon name="check" :size="14" />
            </span>
          </span>
          <span :id="`am-loadout-detail-${option.id}`" class="am-loadout__detail">
            <span class="am-loadout__effect">{{ option.effectDescription }}</span>
            <template v-if="'staminaCost' in option">
              <span class="am-loadout__metrics">
                <span><AdmissionIcon name="bolt" :size="13" />{{ option.staminaCost }} 耐力</span>
                <span v-if="option.cooldown > 0"
                  ><AdmissionIcon name="clock" :size="13" />{{ option.cooldown }} 回合</span
                >
                <span><AdmissionIcon name="target" :size="13" />命中 {{ option.accuracy }}%</span>
              </span>
              <span v-if="option.damageFormula?.length" class="am-loadout__formula">
                伤害：<span v-for="(term, termIdx) in option.damageFormula" :key="termIdx">
                  {{ termIdx > 0 ? ' + ' : '' }}{{ Math.round(term.coefficient * 100) }}%{{
                    getDamageSourceName(term.source)
                  }}<template v-if="(term.baseValue ?? 0) > 0">+{{ term.baseValue }}</template>
                </span>
              </span>
            </template>
            <span v-else class="am-loadout__modifiers">
              <span
                v-for="(mod, modIdx) in getConstitutionDisplayModifiers(option)"
                :key="`stat-${modIdx}`"
                class="am-tag"
                :class="mod.value > 0 ? 'am-tag--pos' : 'am-tag--neg'"
              >
                {{ getModifierLabel(mod.stat) }} {{ mod.value > 0 ? '+' : '' }}{{ mod.value
                }}{{ mod.isPercent ? '%' : '' }}
              </span>
              <span v-for="(sens, sensIdx) in option.sensitivityModifiers" :key="`sens-${sensIdx}`" class="am-tag">
                {{ sens.bodyPart === 'all' ? '全身' : sens.bodyPart }}敏感度 {{ sens.modifier > 0 ? '+' : ''
                }}{{ sens.modifier }}%
              </span>
            </span>
          </span>
        </button>
      </div>
    </section>

    <!-- 第三舱：闭合矢量人物预设管理舱 -->
    <section
      v-show="bay === 'presets'"
      data-group="presets"
      class="am-loadout__panel am-loadout__presets"
      aria-labelledby="am-loadout-preset-title"
    >
      <AdmissionPlate kind="panel" :default-width="940" :default-height="264" />
      <div class="am-loadout__preset-head">
        <h3 id="am-loadout-preset-title" class="am-section">人物预设 <small>PRESETS</small></h3>
        <span class="am-tag am-tag--ink am-num">{{ playerPresets.length }} SAVED</span>
      </div>
      <p class="am-lede">保存当前完整开局配置，或修改已保存的人物预设。</p>

      <div class="am-loadout__preset-row">
        <AdmissionPlate kind="well" tone="well" :default-width="900" :default-height="68" />
        <label class="am-field">
          <span class="am-field__label">新预设名称</span>
          <input v-model="presetName" type="text" class="am-input" placeholder="新预设名称" />
        </label>
        <button
          type="button"
          class="am-btn am-btn--sm am-btn--primary"
          @click="emit('save-player-preset', normalizedPresetName)"
        >
          <span class="am-btn__mark" aria-hidden="true"></span>
          <AdmissionIcon name="save" :size="15" />
          <span>保存当前人设</span>
        </button>
      </div>

      <div class="am-rule" aria-hidden="true"><span>SAVED RECORDS</span><i></i></div>
      <div class="am-loadout__preset-row">
        <AdmissionPlate kind="well" tone="well" :default-width="900" :default-height="68" />
        <label class="am-field">
          <span class="am-field__label">已保存的预设</span>
          <select
            :value="selectedPlayerPresetName"
            :disabled="playerPresets.length === 0"
            class="am-select"
            @change="emit('update-selected-player-preset', ($event.target as HTMLSelectElement).value)"
          >
            <option v-if="playerPresets.length === 0" value="">暂无预设</option>
            <option v-for="preset in playerPresets" :key="preset.name" :value="preset.name">{{ preset.name }}</option>
          </select>
        </label>
        <div v-if="playerPresets.length > 0" class="am-loadout__preset-actions">
          <button type="button" class="am-btn am-btn--sm am-btn--quiet" @click="emit('update-player-preset')">
            <AdmissionIcon name="save" :size="15" />
            <span>覆盖信息</span>
          </button>
          <button
            type="button"
            class="am-btn am-btn--sm am-btn--quiet am-loadout__delete"
            @click="emit('delete-player-preset')"
          >
            <AdmissionIcon name="trash" :size="15" />
            <span>删除</span>
          </button>
        </div>
      </div>

      <div v-if="playerPresets.length > 0" class="am-loadout__preset-row">
        <AdmissionPlate kind="well" tone="well" :default-width="900" :default-height="68" />
        <label class="am-field">
          <span class="am-field__label">选中预设的新名称</span>
          <input v-model="editingPresetName" type="text" class="am-input" placeholder="选中预设的新名称" />
        </label>
        <button
          type="button"
          class="am-btn am-btn--sm am-btn--quiet"
          @click="emit('rename-player-preset', normalizedEditingPresetName)"
        >
          <AdmissionIcon name="pen" :size="15" />
          <span>改名</span>
        </button>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
import { useSkillLoadout } from '../../../性斗学园测试版/开局/useSkillLoadout';
import type { PlayerPresetSummary } from '../../../性斗学园测试版/shared/playerPresetStore';
import AdmissionIcon from './AdmissionIcon.vue';
import AdmissionPlate from './AdmissionPlate.vue';

const props = defineProps<{
  data: CharacterData;
  isLifeSimMode: boolean;
  playerPresets: PlayerPresetSummary[];
  selectedPlayerPresetName: string;
}>();

const emit = defineEmits<{
  (e: 'update-data', data: CharacterData): void;
  (e: 'save-player-preset', name: string): void;
  (e: 'update-selected-player-preset', name: string): void;
  (e: 'update-player-preset'): void;
  (e: 'rename-player-preset', name: string): void;
  (e: 'delete-player-preset'): void;
}>();

const {
  MAX_ACTIVE_SKILLS,
  MAX_PASSIVE_SKILLS,
  STARTER_SKILLS,
  presetName,
  editingPresetName,
  normalizedPresetName,
  normalizedEditingPresetName,
  activeSkillIds,
  passiveSkillIds,
  currentConstitutions,
  selectedActiveSkillObjects,
  selectedConstitutionObjects,
  getConstitutionDisplayModifiers,
  getModifierLabel,
  getDamageSourceName,
  toggleActiveSkill,
  toggleConstitution,
} = useSkillLoadout(props, (_, fields: Partial<CharacterData>) => emit('update-data', { ...props.data, ...fields }));

const selectedBay = ref(props.isLifeSimMode ? 'passive' : 'active');
const bay = computed(() => (props.isLifeSimMode && selectedBay.value === 'active' ? 'passive' : selectedBay.value));

function rarityAccent(rarity?: string): string {
  switch (rarity) {
    case 'B':
      return '#1fe5f7';
    case 'A':
      return '#ecfb68';
    case 'S':
      return '#ffd043';
    case 'SS':
      return '#f43252';
    case 'EX':
      return '#ffffff';
    default:
      return '#8ad8ff';
  }
}

const groups = computed(() => {
  const activeCount = props.data.initialActiveSkills.length;
  const passiveCount = props.data.initialPassiveSkills.length;
  const active = {
    id: 'active',
    title: '主动技能',
    icon: 'bolt' as const,
    count: activeCount,
    limit: MAX_ACTIVE_SKILLS,
    full: activeCount >= MAX_ACTIVE_SKILLS,
    hint: `最多选择 ${MAX_ACTIVE_SKILLS} 个性斗手段`,
    options: STARTER_SKILLS,
    selected: selectedActiveSkillObjects.value,
    selectedIds: activeSkillIds.value,
    toggle: toggleActiveSkill,
  };
  const passive = {
    id: 'passive',
    title: '特殊体质',
    icon: 'dna' as const,
    count: passiveCount,
    limit: MAX_PASSIVE_SKILLS,
    full: passiveCount >= MAX_PASSIVE_SKILLS,
    hint: `选择 1 至 ${MAX_PASSIVE_SKILLS} 个永久体质（必选至少 1 项）`,
    options: currentConstitutions.value,
    selected: selectedConstitutionObjects.value,
    selectedIds: passiveSkillIds.value,
    toggle: toggleConstitution,
  };
  return props.isLifeSimMode ? [passive] : [active, passive];
});
</script>

<style scoped lang="scss">
.am-loadout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.rack-title {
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

/* ── 顶部闭合矢量 5+2 卡带总舱 ── */
.cartridge-belt {
  position: sticky;
  top: 0;
  z-index: 2;
  isolation: isolate;
  display: grid;
  grid-template-columns: 5fr 2fr;
  gap: 14px;
  padding: 11px 18px 14px;

  &.solo {
    grid-template-columns: minmax(0, 420px);
  }
}

.socket-bank {
  min-width: 0;

  h3 {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0 0 9px;
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-14);
    font-weight: 900;
    letter-spacing: 0.03em;
    text-shadow: var(--am-text-halo);

    :deep(.am-icon) {
      color: var(--am-cyan-2);
    }

    b {
      color: var(--am-cyan-2);
      font-size: var(--am-fs-13);
    }
  }
}

.socket-pips {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;

  i {
    width: 7px;
    height: 9px;
    background: rgba(6, 24, 96, 0.72);
    box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.44);
    transform: skewX(var(--am-skew));
  }

  i.is-on {
    background: var(--am-cyan);
    box-shadow: 0 0 6px rgba(31, 229, 247, 0.65);
  }
}

.socket-rail {
  display: grid;
  grid-template-columns: repeat(var(--sockets), minmax(0, 1fr));
  gap: 6px;
}

.socket {
  position: relative;
  isolation: isolate;
  min-width: 0;
}

.socket-frame,
.socket-cartridge {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.am-loadout__slot {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  width: 100%;
  min-width: 0;
  min-height: 50px;
  align-content: center;
  gap: 2px 4px;
  padding: 5px 10px 6px 11px;
  color: #e4f7ff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-12);
  line-height: 1.15;
  font-weight: 900;
  text-align: left;
  text-shadow: var(--am-text-halo-sm);
}

.am-loadout__slot-idx {
  grid-column: 1 / -1;
  letter-spacing: 0.12em;
  font-size: var(--am-fs-10);
  opacity: 0.84;
}

.am-loadout__slot-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.am-loadout__slot.is-filled {
  border: 0;
  background: none;
  color: #041146;
  text-shadow: none;
  transform: translateY(-3px);
  filter: drop-shadow(3px 3px 0 rgba(5, 22, 94, 0.42));
  transition:
    transform 150ms var(--am-ease-out),
    filter 150ms var(--am-ease-out);
  cursor: pointer;

  .am-loadout__slot-idx {
    color: var(--am-red);
    opacity: 1;
  }

  :deep(.am-icon) {
    color: var(--am-cobalt);
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-loadout__slot.is-filled:hover {
    transform: translateY(-5px);
    filter: drop-shadow(4px 4px 0 var(--am-cyan));
  }
}

/* ── 三舱立体矢量键帽栏 ── */
.bay-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.bay-tab {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 48px;
  padding: 6px 18px 9px 15px;
  border: 0;
  background: none;
  color: var(--am-text);
  text-align: left;
  transition:
    transform 150ms var(--am-ease-out),
    color 150ms var(--am-ease-out);

  &.is-active {
    color: var(--am-ink);
    transform: translateY(-2px);

    .bay-tab__num {
      background: rgba(244, 50, 82, 0.14);
      box-shadow: inset 0 0 0 1px rgba(244, 50, 82, 0.42);
      color: var(--am-red);
    }

    .bay-tab__title {
      text-shadow: none;
    }

    small {
      color: var(--am-cobalt);
      text-shadow: none;
    }
  }

  small {
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 800;
    text-shadow: var(--am-text-halo-sm);
  }
}

@media (hover: hover) and (pointer: fine) {
  .bay-tab:hover:not(.is-active) {
    color: #ffffff;
    transform: translateY(-1px);
  }
}

.bay-tab__num {
  padding: 1px 6px;
  background: rgba(6, 24, 96, 0.65);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.42);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.bay-tab__title {
  font-family: var(--am-font-display);
  font-size: var(--am-fs-13);
  font-weight: 900;
  letter-spacing: 0.02em;
  text-shadow: var(--am-text-halo-sm);
}

.am-loadout__panel {
  min-width: 0;
}

.am-loadout__status-line {
  margin: 0 0 4px 2px;
}

.am-loadout__choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px 14px;
  max-height: 356px;
  overflow: auto;
  padding: 6px 8px 14px 2px;
  mask-image: linear-gradient(180deg, transparent 0, #000 8px, #000 calc(100% - 14px), transparent 100%);
  scrollbar-color: var(--am-cyan) rgba(7, 30, 108, 0.5);
  scrollbar-width: thin;
}

/* ── 六边全闭合抗锯齿矢量战术卡 ── */
.am-loadout__choice {
  --am-choice-edge: #9ad8ff;

  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  align-items: start;
  gap: 8px;
  min-width: 0;
  padding: 12px 15px 13px 16px;
  border: 0;
  background: none;
  color: var(--am-text);
  text-align: left;
  transition: transform 140ms var(--am-ease-out);

  &[data-rarity='B'] {
    --am-choice-edge: var(--am-cyan);
  }
  &[data-rarity='A'] {
    --am-choice-edge: var(--am-lime);
  }
  &[data-rarity='S'] {
    --am-choice-edge: var(--am-gold);
  }
  &[data-rarity='SS'] {
    --am-choice-edge: var(--am-red);
  }
  &[data-rarity='EX'] {
    --am-choice-edge: #edfaff;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.48;
  }

  &:active:not(:disabled) {
    transform: scale(0.985);
  }

  &[aria-pressed='true'] {
    color: var(--am-ink);

    .am-loadout__choice-head {
      box-shadow: inset 0 -1px 0 rgba(22, 68, 232, 0.22);

      strong {
        color: var(--am-ink);
        text-shadow: none;
      }

      > .am-icon {
        color: var(--am-cobalt);
      }
    }

    .am-loadout__detail,
    .am-loadout__effect {
      color: var(--am-ink-2);
      text-shadow: none;
    }

    .am-loadout__metrics > span {
      background: #eef5ff;
      box-shadow: inset 0 0 0 1px #b8cefa;
      color: var(--am-cobalt);
    }

    .am-loadout__formula {
      border-top-color: rgba(22, 68, 232, 0.18);
      color: var(--am-ink-2);
      text-shadow: none;
    }

    .am-loadout__rarity:not([data-rarity='EX']) {
      background: var(--am-ink);
    }

    .am-loadout__modifiers .am-tag {
      background: #eef5ff;
      box-shadow: inset 0 0 0 1px #9ec2fa;
      color: var(--am-cobalt);
    }

    .am-loadout__modifiers .am-tag--pos {
      background: #e3fbf0;
      box-shadow: inset 0 0 0 1px #5ad9a0;
      color: #096e43;
    }

    .am-loadout__modifiers .am-tag--neg {
      background: #ffe8ee;
      box-shadow: inset 0 0 0 1px #ff8da3;
      color: #b81535;
    }

    .rarity-mark {
      color: var(--am-cobalt);
      opacity: 0.14;
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-loadout__choice:hover:not(:disabled):not([aria-pressed='true']) {
    transform: translateY(-2px);
  }
}

.rarity-mark {
  position: absolute;
  right: 2px;
  bottom: 2px;
  height: 62%;
  max-width: 46%;
  opacity: 0.18;
  color: var(--am-choice-edge);
  pointer-events: none;
}

.am-loadout__choice-head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding-bottom: 6px;
  box-shadow: inset 0 -1px 0 var(--am-line);

  strong {
    flex: 1 1 auto;
    min-width: 0;
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-14);
    font-weight: 900;
    letter-spacing: 0.02em;
    line-height: 1.25;
    text-shadow: var(--am-text-halo-sm);
  }

  > .am-icon {
    color: var(--am-cyan-2);
  }
}

.am-loadout__picked {
  display: grid;
  place-items: center;
  width: 22px;
  height: 20px;
  background: var(--am-red);
  box-shadow: 2px 2px 0 var(--am-cyan);
  color: #edfaff;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.am-loadout__rarity {
  min-width: 28px;
  justify-content: center;
  padding: 1px 8px;
  background: rgba(7, 30, 110, 0.72);
  box-shadow: inset 0 0 0 1px currentColor;
  color: #d6ecff;
  font-family: var(--am-font-num);
  font-style: italic;

  &[data-rarity='B'] {
    color: var(--am-cyan-2);
  }

  &[data-rarity='A'] {
    color: var(--am-lime);
  }

  &[data-rarity='S'] {
    color: var(--am-gold);
  }

  &[data-rarity='SS'] {
    color: #ffa6b6;
  }

  &[data-rarity='EX'] {
    background: var(--am-cyan);
    box-shadow: none;
    color: var(--am-ink);
  }
}

.am-loadout__detail {
  position: relative;
  display: grid;
  gap: 7px;
  min-width: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.am-loadout__effect {
  color: #ffffff;
  font-weight: 700;
  text-shadow: var(--am-text-halo-sm);
}

.am-loadout__metrics,
.am-loadout__modifiers {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 7px;

  &:empty {
    display: none;
  }
}

.am-loadout__metrics > span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  background: rgba(7, 30, 110, 0.62);
  box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.44);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  font-weight: 700;
  white-space: nowrap;
}

.am-loadout__modifiers .am-tag {
  padding: 2px 8px;
  box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.42);
  letter-spacing: normal;
  white-space: normal;

  &.am-tag--pos {
    background: rgba(14, 118, 128, 0.54);
    box-shadow: inset 0 0 0 1px rgba(118, 246, 190, 0.65);
  }

  &.am-tag--neg {
    background: rgba(142, 22, 72, 0.54);
    box-shadow: inset 0 0 0 1px rgba(255, 152, 174, 0.65);
  }
}

.am-loadout__formula {
  padding-top: 4px;
  border-top: 1px solid rgba(158, 240, 255, 0.28);
  color: var(--am-text-2);
  font-size: var(--am-fs-11);
}

/* ── 闭合矢量人物预设舱 ── */
.am-loadout__presets {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 11px;
  padding: 15px 18px 16px;

  .am-section {
    margin: 0;
  }

  .am-rule {
    margin-top: 2px;
  }

  .am-btn {
    min-height: 40px;
  }

  .am-loadout__delete .am-icon {
    color: #ff9cb0;
  }
}

.am-loadout__preset-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding-bottom: 10px;
  box-shadow: inset 0 -1px 0 var(--am-line);
}

.am-loadout__preset-row {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 16px;
  padding: 11px 14px;
}

.am-loadout__preset-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

@media (max-width: 900px) {
  .am-loadout__choices {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .cartridge-belt {
    position: relative;
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .am-loadout__presets {
    padding: 13px 12px;
  }

  .am-loadout__preset-row {
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    padding-inline: 10px;

    .am-field {
      width: 100%;
    }
  }
}
</style>
