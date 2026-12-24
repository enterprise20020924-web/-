<template>
  <section class="am-loadout am-enter" aria-labelledby="am-loadout-title">
    <header class="am-stage-head">
      <div class="am-stage-head__lead">
        <span class="am-band am-stage-head__badge"><span>05</span></span>
        <div class="am-stage-head__titles">
          <h2 id="am-loadout-title" class="am-stage-head__title">{{ isLifeSimMode ? '特质登记' : '特长登记' }}</h2>
        </div>
      </div>
    </header>

    <section
      v-for="(group, index) in groups"
      :key="group.id"
      class="am-card am-loadout__panel"
      :class="index === 0 ? 'am-card--raised am-card--marked' : 'am-card--marked'"
      :data-group="group.id"
      :aria-labelledby="`am-loadout-title-${group.id}`"
    >
      <header class="am-loadout__panel-head">
        <h3 :id="`am-loadout-title-${group.id}`" class="am-section">
          {{ group.title }}
        </h3>
        <div class="am-loadout__meter-box" :class="{ 'is-full': group.full }">
          <span class="am-loadout__pips" aria-hidden="true">
            <i v-for="n in group.limit" :key="n" :class="{ 'is-on': n <= group.count }"></i>
          </span>
          <span class="am-loadout__count am-num" :aria-label="`已选 ${group.count} 项，上限 ${group.limit} 项`">
            {{ group.count }}<small> / {{ group.limit }}</small>
          </span>
        </div>
        <p class="am-loadout__hint am-hint" :class="{ 'is-full': group.full }" role="status">
          <AdmissionIcon v-if="group.full" name="alert" :size="14" />
          {{ group.full ? `${group.title}已选满，点击下方卡带槽即可卸下更换。` : group.hint }}
        </p>
      </header>

      <!-- 高对比技能卡带插槽舱：已装配态亮青立体卡带 vs 未装配态深墨机械插座 -->
      <div class="am-loadout__slots" role="group" :aria-label="`已选${group.title}槽位`">
        <template v-for="slot in group.limit" :key="slot">
          <button
            v-if="group.selected[slot - 1]"
            type="button"
            class="am-btn am-btn--sm am-btn--ink am-loadout__slot is-filled"
            :aria-label="`卸下：${group.selected[slot - 1].name}`"
            @click="group.toggle(group.selected[slot - 1].id)"
          >
            <span class="am-loadout__slot-idx am-num">0{{ slot }}</span>
            <span>{{ group.selected[slot - 1].name }}</span>
            <AdmissionIcon name="x" :size="13" />
          </button>
          <span v-else class="am-loadout__slot am-loadout__slot--empty" aria-hidden="true">
            <span class="am-loadout__slot-idx am-num">0{{ slot }}</span>
            <span>待装配</span>
          </span>
        </template>
      </div>

      <!-- 直角切角战术卡列表 + 顶底渐隐滚动遮罩，彻底消除斜卡片腰斩与二次斜切畸变 -->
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
          <span class="am-loadout__choice-bar" aria-hidden="true"></span>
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
                <span v-if="option.cooldown > 0"><AdmissionIcon name="clock" :size="13" />{{ option.cooldown }} 回合</span>
                <span><AdmissionIcon name="target" :size="13" />命中 {{ option.accuracy }}%</span>
              </span>
              <span v-if="option.damageFormula?.length" class="am-loadout__formula">
                伤害：<span v-for="(term, index) in option.damageFormula" :key="index">
                  {{ index > 0 ? ' + ' : '' }}{{ Math.round(term.coefficient * 100) }}%{{ getDamageSourceName(term.source) }}<template v-if="(term.baseValue ?? 0) > 0">+{{ term.baseValue }}</template>
                </span>
              </span>
            </template>
            <span v-else class="am-loadout__modifiers">
              <span
                v-for="(mod, index) in getConstitutionDisplayModifiers(option)"
                :key="`stat-${index}`"
                class="am-tag"
                :class="mod.value > 0 ? 'am-tag--pos' : 'am-tag--neg'"
              >
                {{ getModifierLabel(mod.stat) }} {{ mod.value > 0 ? '+' : '' }}{{ mod.value }}{{ mod.isPercent ? '%' : '' }}
              </span>
              <span v-for="(sens, index) in option.sensitivityModifiers" :key="`sens-${index}`" class="am-tag">
                {{ sens.bodyPart === 'all' ? '全身' : sens.bodyPart }}敏感度 {{ sens.modifier > 0 ? '+' : '' }}{{ sens.modifier }}%
              </span>
            </span>
          </span>
        </button>
      </div>
    </section>

    <section class="am-card am-loadout__panel am-loadout__presets" aria-labelledby="am-loadout-preset-title">
      <div class="am-loadout__preset-head">
        <h3 id="am-loadout-preset-title" class="am-section">人物预设</h3>
        <span class="am-tag am-tag--ink am-num">{{ playerPresets.length }} SAVED</span>
      </div>
      <p class="am-lede">保存当前完整开局配置，或修改已保存的人物预设。</p>

      <div class="am-loadout__preset-row">
        <label class="am-field">
          <span class="am-field__label">新预设名称</span>
          <input v-model="presetName" type="text" class="am-input" placeholder="新预设名称" />
        </label>
        <button type="button" class="am-btn am-btn--sm am-btn--primary am-loadout__keycap" @click="emit('save-player-preset', normalizedPresetName)">
          <AdmissionIcon name="save" :size="15" />
          <span>保存当前人设</span>
        </button>
      </div>

      <div class="am-loadout__preset-row">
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
          <button type="button" class="am-btn am-btn--sm am-btn--quiet am-loadout__keycap" @click="emit('update-player-preset')">
            <AdmissionIcon name="save" :size="15" />
            <span>覆盖信息</span>
          </button>
          <button type="button" class="am-btn am-btn--sm am-btn--quiet am-loadout__keycap am-loadout__delete" @click="emit('delete-player-preset')">
            <AdmissionIcon name="trash" :size="15" />
            <span>删除</span>
          </button>
        </div>
      </div>

      <div v-if="playerPresets.length > 0" class="am-loadout__preset-row">
        <label class="am-field">
          <span class="am-field__label">选中预设的新名称</span>
          <input v-model="editingPresetName" type="text" class="am-input" placeholder="选中预设的新名称" />
        </label>
        <button type="button" class="am-btn am-btn--sm am-btn--quiet am-loadout__keycap" @click="emit('rename-player-preset', normalizedEditingPresetName)">
          <AdmissionIcon name="pen" :size="15" />
          <span>改名</span>
        </button>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
import { useSkillLoadout } from '../../../性斗学园测试版/开局/useSkillLoadout';
import type { PlayerPresetSummary } from '../../../性斗学园测试版/shared/playerPresetStore';
import AdmissionIcon from './AdmissionIcon.vue';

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
  gap: 14px;
}

.am-loadout__panel {
  --am-card-bg: linear-gradient(160deg, #132260 0%, #0a1238 100%);

  &.am-card--raised {
    --am-card-bg: linear-gradient(160deg, #1d338a 0%, #101e5a 48%, #0a133e 100%);
  }
}

.am-loadout__panel-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px 12px;
  padding-bottom: 10px;
  box-shadow: inset 0 -1px 0 var(--am-line);

  .am-section {
    margin: 0;
  }
}

.am-loadout__meter-box {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 4px 12px;
  background: #040920;
  box-shadow:
    inset 0 2px 6px #000000b3,
    inset 0 0 0 1px #2f48b4;
  transform: skewX(var(--am-skew));

  > * {
    transform: skewX(calc(var(--am-skew) * -1));
  }

  &.is-full {
    box-shadow:
      inset 0 1px 0 #8af0ff66,
      inset 0 0 0 1px var(--am-cyan),
      0 6px 18px -6px #21dff380;
  }
}

.am-loadout__pips {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  i {
    width: 9px;
    height: 12px;
    background: #132058;
    box-shadow: inset 0 0 0 1px #3650bd;
    transform: skewX(var(--am-skew));
    transition:
      background 0.16s ease,
      box-shadow 0.16s ease;
  }

  i.is-on {
    background: linear-gradient(180deg, #dcfeff 0%, #21dff3 100%);
    box-shadow:
      inset 0 1px 0 #fff,
      0 2px 8px #21dff399;
  }
}

.am-loadout__count {
  color: var(--am-cyan);
  font-size: var(--am-fs-26);
  line-height: 1;
  white-space: nowrap;
  filter: drop-shadow(2px 2px 0 #01030d);

  small {
    color: var(--am-text-3);
    font-size: var(--am-fs-14);
  }
}

.am-loadout__hint {
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  gap: 6px;
  color: var(--am-text-2);

  &.is-full {
    color: var(--am-cyan-2);

    .am-icon {
      color: var(--am-red);
    }
  }
}

.am-loadout__slots {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 12px 0 14px;
  padding: 10px 12px;
  background:
    repeating-linear-gradient(-14deg, #21dff308 0 2px, transparent 2px 10px),
    linear-gradient(180deg, #040920 0%, #08123c 100%);
  box-shadow:
    inset 0 3px 10px #000000cc,
    inset 0 0 0 1px #283e9e,
    0 1px 0 #8af0ff24;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
}

.am-loadout__slot {
  --am-skew: var(--am-skew-soft);

  min-width: 0;
  min-height: 36px;
  padding: 0 12px 0 8px;
  gap: 8px;
  font-size: var(--am-fs-12);

  &.is-filled {
    --am-btn-bg: linear-gradient(180deg, #2345a8 0%, #102160 100%);
    --am-btn-fg: #fff;
    --am-btn-shadow:
      inset 0 2px 0 #8af0ffb3,
      inset 0 0 0 1px var(--am-cyan),
      0 3px 0 #051038,
      4px 6px 0 #01030d,
      0 8px 18px -6px #21dff399;
    --am-btn-shadow-hover:
      inset 0 2px 0 #ff9fb0b3,
      inset 0 0 0 1px var(--am-red),
      0 3px 0 #26071c,
      5px 7px 0 #01030d;

    .am-loadout__slot-idx {
      background: var(--am-cyan);
      color: var(--am-void);
    }
  }
}

.am-loadout__slot-idx {
  padding: 1px 6px;
  background: #0d184c;
  box-shadow: inset 0 0 0 1px #2d44a8;
  color: #7994e8;
  font-size: var(--am-fs-11);
  line-height: 1.25;
}

.am-loadout__slot--empty {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 13px 0 8px;
  border: 1px dashed #3854c4;
  background: #04081d;
  box-shadow: inset 0 2px 6px #000000b3;
  color: var(--am-text-3);
  font-size: var(--am-fs-12);
  font-weight: 700;
  transform: skewX(var(--am-skew-soft));

  > * {
    transform: skewX(calc(var(--am-skew-soft) * -1));
  }
}

.am-loadout__choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 14px;
  max-height: 348px;
  overflow: auto;
  padding: 8px 8px 14px 2px;
  mask-image: linear-gradient(180deg, transparent 0, #000 8px, #000 calc(100% - 14px), transparent 100%);
  scrollbar-color: var(--am-line-2) var(--am-deep);
  scrollbar-width: thin;

  &::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }

  &::-webkit-scrollbar-track {
    background: #03071a;
  }

  &::-webkit-scrollbar-thumb {
    background: #3550c2;
  }

  &::-webkit-scrollbar-thumb:hover {
    background: var(--am-cyan);
  }
}

/* 直角切角战术技能卡：多层装甲质感、顶边受光棱、角饰刻度与已装配高亮态 */
.am-loadout__choice {
  --am-choice-edge: #5673e2;
  --am-choice-top: #8af0ff66;

  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  align-items: start;
  gap: 8px;
  min-width: 0;
  padding: 12px 14px 12px 16px;
  border: 0;
  background:
    linear-gradient(90deg, var(--am-choice-top), transparent 80%) 0 0 / 100% 2px no-repeat,
    linear-gradient(var(--am-choice-edge), var(--am-choice-edge)) right 7px bottom 7px / 14px 2px no-repeat,
    linear-gradient(var(--am-choice-edge), var(--am-choice-edge)) right 7px bottom 7px / 2px 14px no-repeat,
    repeating-linear-gradient(90deg, #8af0ff2e 0 1px, transparent 1px 5px) right 26px bottom 7px / 42px 4px no-repeat,
    linear-gradient(125deg, #ffffff12 0%, transparent 38%),
    linear-gradient(180deg, #1b2f80 0%, #111e58 54%, #0a133c 100%);
  box-shadow:
    inset 0 0 0 1px #2f48b8,
    inset 0 -18px 28px -20px #000000cc;
  color: var(--am-text);
  text-align: left;
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 11px 100%, 0 calc(100% - 11px));
  transition:
    background-color 0.14s ease,
    box-shadow 0.14s ease,
    transform 0.14s ease;

  &[data-rarity='B'] {
    --am-choice-edge: var(--am-cyan);
    --am-choice-top: #8af0ffb3;
  }
  &[data-rarity='A'] {
    --am-choice-edge: var(--am-lime);
    --am-choice-top: #dce95eb3;
  }
  &[data-rarity='S'] {
    --am-choice-edge: var(--am-gold);
    --am-choice-top: #ffc531cc;
  }
  &[data-rarity='SS'] {
    --am-choice-edge: var(--am-red);
    --am-choice-top: #ff8fa3cc;
  }
  &[data-rarity='EX'] {
    --am-choice-edge: var(--am-cyan-2);
    --am-choice-top: #ffffffe6;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow:
      inset 0 0 0 1px var(--am-cyan),
      0 8px 18px -10px #21dff380;
  }

  &[aria-pressed='true'] {
    --am-choice-top: #ffffffeb;
    background:
      linear-gradient(90deg, #ffffffeb, #21dff380 84%) 0 0 / 100% 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) right 7px bottom 7px / 16px 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) right 7px bottom 7px / 2px 16px no-repeat,
      repeating-linear-gradient(-14deg, #21dff314 0 2px, transparent 2px 9px),
      linear-gradient(180deg, #284cb8 0%, #162d7c 52%, #0c1950 100%);
    box-shadow:
      inset 0 0 0 1.5px var(--am-cyan),
      0 10px 24px -10px #21dff399;

    .am-loadout__choice-bar {
      width: 5px;
      background: var(--am-red);
    }
  }
}

.am-loadout__choice-bar {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: 3px;
  background: var(--am-choice-edge);
  transition:
    width 0.14s ease,
    background 0.14s ease;
}

.am-loadout__choice-head {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  padding-bottom: 6px;
  box-shadow: inset 0 -1px 0 #263c9e99;

  strong {
    flex: 1 1 auto;
    min-width: 0;
    color: #fff;
    font-size: var(--am-fs-14);
    font-style: italic;
    font-weight: 900;
    line-height: 1.25;
  }

  > .am-icon {
    color: var(--am-cyan);
  }
}

.am-loadout__picked {
  display: grid;
  place-items: center;
  width: 22px;
  height: 20px;
  background: var(--am-cyan);
  box-shadow: 2px 2px 0 #01030d;
  color: var(--am-void);
  transform: skewX(var(--am-skew));

  :deep(.am-icon) {
    transform: skewX(calc(var(--am-skew) * -1));
  }
}

.am-loadout__rarity {
  min-width: 28px;
  justify-content: center;
  padding: 1px 8px;
  background: #060d2e;
  box-shadow:
    inset 0 0 0 1px currentColor,
    2px 2px 0 #01030d;
  color: #9fb4f2;
  font-family: var(--am-font-num);
  font-style: italic;

  &[data-rarity='B'] {
    color: var(--am-cyan);
  }

  &[data-rarity='A'] {
    color: var(--am-lime);
  }

  &[data-rarity='S'] {
    color: var(--am-gold);
  }

  &[data-rarity='SS'] {
    color: #ff8fa3;
  }

  &[data-rarity='EX'] {
    background: var(--am-cyan-2);
    box-shadow: 2px 2px 0 #01030d;
    color: var(--am-void);
  }
}

.am-loadout__detail {
  display: grid;
  gap: 7px;
  min-width: 0;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.am-loadout__effect {
  color: var(--am-text);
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
  background: #050b26e6;
  box-shadow: inset 0 0 0 1px #283fa0;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  font-weight: 700;
  white-space: nowrap;
}

.am-loadout__modifiers .am-tag {
  padding: 2px 8px;
  box-shadow: inset 0 0 0 1px #2b42a6;
  letter-spacing: normal;
  white-space: normal;

  &.am-tag--pos {
    background: #0a2a38e6;
    box-shadow: inset 0 0 0 1px #12b76a8c;
  }

  &.am-tag--neg {
    background: #2b0f2ce6;
    box-shadow: inset 0 0 0 1px #f432528c;
  }
}

.am-loadout__formula {
  padding-top: 4px;
  border-top: 1px solid #24388e80;
  color: var(--am-text-3);
  font-size: var(--am-fs-11);
}

.am-loadout__presets {
  display: grid;
  gap: 11px;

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
    color: var(--am-red);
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

.am-loadout__keycap::before {
  box-shadow:
    inset 0 2px 0 #ffffff40,
    inset 0 0 0 1px #445fc8,
    0 3px 0 #060b29,
    3px 6px 0 #01030d;
}

.am-loadout__keycap.am-btn--primary::before {
  background: linear-gradient(180deg, #bcf9ff 0%, #21dff3 48%, #10b0d2 100%);
  box-shadow:
    inset 0 2px 0 #ffffffd9,
    0 3px 0 #0a6f86,
    4px 6px 0 #01030d;
}

.am-loadout__preset-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 16px;
  padding: 11px 14px;
  background:
    linear-gradient(180deg, #ffffff10 0, transparent 44%),
    linear-gradient(180deg, #172870 0%, #0d1748 100%);
  box-shadow:
    inset 0 1px 0 #8af0ff38,
    inset 0 0 0 1px #2e46b2,
    0 4px 0 #04081e;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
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

@media (max-width: 600px) {
  .am-loadout__panel {
    padding: 14px 12px;
  }

  .am-loadout__preset-row {
    grid-template-columns: minmax(0, 1fr);
    justify-items: start;
    padding-inline: 5px;

    .am-field {
      width: 100%;
    }
  }
}
</style>
