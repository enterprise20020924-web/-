<template>
  <section class="am-profile am-enter" aria-labelledby="am-profile-title">
    <header class="am-stage-head">
      <div class="am-stage-head__lead">
        <span class="am-band am-stage-head__badge"><span>02</span></span>
        <div class="am-stage-head__titles">
          <h2 id="am-profile-title" class="am-stage-head__title">{{ isLifeSimMode ? '身份登记' : '基础资料' }}</h2>
        </div>
      </div>
      <div class="am-stage-head__actions">
        <button
          v-if="!isLifeSimMode"
          type="button"
          class="am-btn am-btn--primary am-btn--sm am-profile__choose"
          @click="emit('choose-character')"
        >
          <span class="am-btn__mark" aria-hidden="true"></span>
          <AdmissionIcon name="id-card" :size="17" />
          <span>选择角色</span>
        </button>
        <button type="button" class="am-chip am-profile__mode" :aria-pressed="isLifeSimMode" @click="toggleLifeSimMode">
          <AdmissionIcon name="users" :size="16" />
          <span>生活模拟模式</span>
        </button>
      </div>
    </header>

    <section class="am-card am-card--raised am-card--marked am-profile__panel am-profile__panel--primary" aria-labelledby="am-profile-basics">
      <div class="am-profile__panel-head">
        <h3 id="am-profile-basics" class="am-section">
          {{ isLifeSimMode ? '选择你要扮演的角色' : '基本信息' }}
        </h3>
        <span class="am-tag am-tag--ink am-num">{{
          (isLifeSimMode ? Boolean(localSelectedNpc) : Boolean(data.name.trim())) ? '已填写' : '待填写'
        }}</span>
      </div>
      <div class="am-profile__fields">
        <template v-if="!isLifeSimMode">
          <label class="am-field am-profile__field-card am-profile__name">
            <span class="am-field__label">
              <span>登记姓名</span>
              <em>必填</em>
            </span>
            <input v-model="name" class="am-input" type="text" aria-required="true" placeholder="为角色命名…" />
          </label>
          <label class="am-field am-profile__field-card">
            <span class="am-field__label">
              <span>年龄</span>
            </span>
            <input
              class="am-input am-num"
              type="number"
              min="15"
              max="25"
              :value="data.age"
              @input="updateData({ age: parseInt(($event.target as HTMLInputElement).value) || 16 })"
            />
          </label>
          <div class="am-field am-profile__field-card">
            <span id="am-profile-gender" class="am-field__label">
              <span>性别</span>
            </span>
            <div class="am-chips am-profile__switches" role="group" aria-labelledby="am-profile-gender">
              <button
                v-for="gender in genders"
                :key="gender"
                type="button"
                class="am-chip am-profile__keycap"
                :aria-pressed="data.gender === gender"
                :disabled="gender === Gender.MALE && identity?.gender === Gender.FEMALE"
                @click="handleGenderChange(gender)"
              >
                {{ gender }}
              </button>
            </div>
          </div>
        </template>
        <template v-else>
          <label class="am-field am-profile__field-card">
            <span class="am-field__label">
              <span>角色分类</span>
            </span>
            <select v-model="npcCategory" class="am-select">
              <option v-for="category in npcCategories" :key="category">{{ category }}</option>
            </select>
          </label>
          <div class="am-field am-profile__field-card am-profile__wide">
            <span id="am-profile-npc" class="am-field__label">
              <span>角色</span>
            </span>
            <div class="am-chips am-profile__switches" role="group" aria-labelledby="am-profile-npc">
              <button
                v-for="npc in npcGroups[npcCategory]"
                :key="npc.id"
                type="button"
                class="am-chip am-profile__keycap"
                :aria-pressed="localSelectedNpc?.id === npc.id"
                @click="handleNpcSelect(npc)"
              >
                {{ npc.name }}
              </button>
            </div>
            <p v-if="localSelectedNpc" class="am-note am-profile__alert" role="status">
              <AdmissionIcon name="user" :size="16" />
              <span
                ><strong>{{ localSelectedNpc.name }}</strong> · Lv.{{ localSelectedNpc.level }} ·
                {{ localSelectedNpc.description }}</span
              >
            </p>
          </div>
        </template>

        <label v-if="!isLifeSimMode || localSelectedNpc" class="am-field am-profile__field-card">
          <span class="am-field__label">
            <span>游戏难度</span>
          </span>
          <select
            class="am-select"
            :value="data.difficulty"
            :disabled="data.difficulty === Difficulty.CHEATER"
            @change="updateData({ difficulty: ($event.target as HTMLSelectElement).value as Difficulty })"
          >
            <option v-for="difficulty in availableDifficulties" :key="difficulty" :value="difficulty">
              {{ getDifficultyDisplayName(difficulty) }}
            </option>
          </select>
          <span v-if="data.difficulty === Difficulty.CHEATER" class="am-hint">作弊模式已激活，难度已锁定</span>
          <span v-if="data.difficulty === Difficulty.MASOCHIST" class="am-hint">已选择抖M特化难度</span>
        </label>
      </div>
    </section>

    <section
      v-if="!isLifeSimMode && showUserProfile"
      class="am-card am-card--marked am-profile__panel"
      aria-labelledby="am-profile-notes"
    >
      <div class="am-profile__panel-head">
        <h3 id="am-profile-notes" class="am-section">用户设定</h3>
        <span class="am-tag am-tag--ink am-num">共 {{ totalPersonaChars }} 字</span>
      </div>
      <p v-if="hasPresetProfile" class="am-note am-note--warn am-profile__alert">
        <AdmissionIcon name="alert" :size="16" />
        <span>大幅改动预设人设可能影响剧情。</span>
      </p>
      <div class="am-profile__notes">
        <div
          v-for="(entry, index) in profileSections"
          :key="entry.key"
          class="am-field am-profile__note-card"
          :class="{ 'is-filled': entry.text.trim().length > 0 }"
        >
          <label :for="`am-profile-${entry.key}`" class="am-field__label am-profile__note-label">
            <span class="am-card__index" aria-hidden="true">0{{ index + 1 }}</span>
            <span>{{ entry.title }}</span>
            <small class="am-num">{{ entry.text.trim().length }} 字</small>
          </label>
          <textarea
            :id="`am-profile-${entry.key}`"
            class="am-textarea am-profile__textarea"
            :aria-describedby="`am-profile-hint-${entry.key}`"
            :rows="entry.text.length > 260 ? 7 : 3"
            :value="entry.text"
            :placeholder="`填写${entry.title}`"
            @input="updateUserProfile(entry.key, ($event.target as HTMLTextAreaElement).value)"
          ></textarea>
          <p :id="`am-profile-hint-${entry.key}`" class="am-hint am-profile__note-hint">{{ entry.hint }}</p>
        </div>
      </div>

      <template v-if="isCustomIdentity">
        <div class="am-profile__tools">
          <strong>一键生成用户信息</strong>
          <div class="am-profile__actions">
            <button
              v-for="option in generationOptions"
              :key="option.mode"
              type="button"
              class="am-btn am-btn--sm am-btn--quiet am-profile__tool-btn"
              :disabled="isGeneratingPalettePersona"
              @click="handleGeneratePalettePersona(option.mode)"
            >
              <AdmissionIcon :name="option.icon" :size="15" />
              <span>{{ generatingUserInfoMode === option.mode ? '生成中…' : option.label }}</span>
            </button>
          </div>
        </div>
        <p v-if="palettePersonaMessage" class="am-note am-profile__alert" :class="noteTone(palettePersonaMessageType)" role="status">
          {{ palettePersonaMessage }}
        </p>
      </template>

      <details
        v-if="palettePersonaDisplayText || isGeneratingPalettePersona"
        :open="isGeneratingPalettePersona || undefined"
        class="am-profile__preview"
      >
        <summary>用户设定预览</summary>
        <div ref="palettePersonaPreviewRef">{{ palettePersonaDisplayText }}</div>
      </details>
      <div class="am-profile__tools">
        <div>
          <strong>创建酒馆用户人设</strong>
          <p class="am-hint">将当前姓名和四项设定写入酒馆用户人设。</p>
        </div>
        <button
          type="button"
          class="am-btn am-btn--sm am-profile__tool-btn"
          :class="pendingUserPersonaOverwriteName ? 'am-btn--accent' : 'am-btn--primary'"
          :disabled="
            isGeneratingPalettePersona || isCreatingUserPersona || !data.name.trim() || !userInfoContent.trim()
          "
          :aria-busy="isCreatingUserPersona"
          @click="emit('create-user-persona')"
        >
          <AdmissionIcon :name="pendingUserPersonaOverwriteName ? 'alert' : 'save'" :size="16" />
          <span>{{ personaAction }}</span>
        </button>
      </div>
      <p
        v-if="userPersonaMessage || pendingUserPersonaOverwriteName"
        class="am-note am-profile__alert"
        :class="noteTone(userPersonaMessageType)"
        role="status"
      >
        {{ userPersonaMessage || `已存在名为「${pendingUserPersonaOverwriteName}」的酒馆用户人设。` }}
      </p>
    </section>

    <section class="am-card am-profile__panel" aria-labelledby="am-profile-arrival">
      <div class="am-profile__panel-head">
        <h3 id="am-profile-arrival" class="am-section">入学安排</h3>
      </div>
      <div class="am-profile__arrival-grid">
        <label class="am-field am-profile__field-card">
          <span class="am-field__label">
            <span>主线时间线</span>
          </span>
          <select
            class="am-select"
            :value="data.mainlineTimeline"
            @change="updateData({ mainlineTimeline: ($event.target as HTMLSelectElement).value as MainlineTimeline })"
          >
            <option v-for="timeline in timelines" :key="timeline">{{ timeline }}</option>
          </select>
          <span class="am-profile__brief">
            <AdmissionIcon name="clock" :size="14" />
            <span>{{ selectedTimelineConfig.summary }}</span>
          </span>
        </label>
        <label v-if="isLifeSimMode ? localSelectedNpc : isCustomIdentity" class="am-field am-profile__note-card">
          <span class="am-field__label am-profile__note-label">
            <span class="am-card__index" aria-hidden="true">SC</span>
            <span>开局情景大纲</span>
            <small v-if="!isLifeSimMode">可选</small>
          </span>
          <textarea
            class="am-textarea am-profile__textarea"
            :rows="data.openingSceneOutline.length > 220 ? 6 : 3"
            :value="data.openingSceneOutline"
            :placeholder="
              isLifeSimMode ? '例如：正在教室备课、刚从体育馆训练结束…' : '例如：刚到学园门口、深夜留在训练馆…'
            "
            @input="updateData({ openingSceneOutline: ($event.target as HTMLTextAreaElement).value })"
          ></textarea>
        </label>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { getIdentityById } from '../../../性斗学园测试版/开局/data/identityDatabase';
import {
  getNpcsByCategory,
  type NpcCategory,
  type NpcCharacter,
} from '../../../性斗学园测试版/开局/data/npcCharacters';
import { Difficulty, Gender, type CharacterData, type MainlineTimeline } from '../../../性斗学园测试版/开局/types';
import { useProfileDraft } from '../../../性斗学园测试版/开局/useProfileDraft';
import { personalizeUserInfo } from '../../../性斗学园测试版/开局/utils/userProfile';
import AdmissionIcon from './AdmissionIcon.vue';

const props = defineProps<{
  data: CharacterData;
  isLifeSimMode: boolean;
  isCreatingUserPersona: boolean;
  userPersonaMessage: string;
  userPersonaMessageType: string;
  isUsingTavernUserPersona: boolean;
  pendingUserPersonaOverwriteName: string;
}>();

const emit = defineEmits<{
  (e: 'update-data', data: CharacterData): void;
  (e: 'update-life-sim-mode', value: boolean): void;
  (e: 'select-npc', npc: NpcCharacter | null): void;
  (e: 'request-life-sim-confirm'): void;
  (e: 'choose-character'): void;
  (e: 'create-user-persona'): void;
}>();

const {
  USER_PROFILE_SECTIONS,
  timelines,
  localSelectedNpc,
  isGeneratingPalettePersona,
  generatingUserInfoMode,
  palettePersonaMessage,
  palettePersonaMessageType,
  palettePersonaPreviewRef,
  isCustomIdentity,
  hasPresetProfile,
  showUserProfile,
  userProfile,
  userInfoContent,
  palettePersonaDisplayText,
  availableDifficulties,
  selectedTimelineConfig,
  getDifficultyDisplayName,
  updateData,
  updateUserProfile,
  toggleLifeSimMode,
  handleNpcSelect,
  handleGeneratePalettePersona,
  handleGenderChange,
} = useProfileDraft(
  {
    get data() {
      return props.data;
    },
    get isLifeSimMode() {
      return props.isLifeSimMode;
    },
  },
  (event, payload) => {
    switch (event) {
      case 'update-data': {
        const fields: Partial<CharacterData> = payload;
        const data = { ...props.data, ...fields };
        if (data.name !== props.data.name && fields.palettePersona === undefined) data.palettePersona = '';
        emit(event, data);
        break;
      }
      case 'update-life-sim-mode':
        emit(event, payload);
        break;
      case 'select-npc':
        emit(event, payload);
        break;
      case 'request-life-sim-confirm':
        emit(event);
        break;
    }
  },
);

const genders = Object.values(Gender);
const identity = computed(() => getIdentityById(props.data.archetypeId));
const name = computed({ get: () => props.data.name, set: value => updateData({ name: value }) });
const profileSections = computed(() =>
  USER_PROFILE_SECTIONS.map(entry => ({
    ...entry,
    text: personalizeUserInfo(userProfile.value[entry.key], props.data.name, props.data),
  })),
);
const totalPersonaChars = computed(() =>
  profileSections.value.reduce((sum, entry) => sum + entry.text.trim().length, 0),
);

const npcGroups = getNpcsByCategory();
const npcCategories = Object.keys(npcGroups) as NpcCategory[];
if (props.isLifeSimMode) {
  localSelectedNpc.value =
    Object.values(npcGroups)
      .flat()
      .find(npc => npc.name === props.data.name) ?? null;
}
const npcCategory = ref<NpcCategory>(localSelectedNpc.value?.category ?? '学生会');

const generationOptions = [
  { mode: 'ai_reads_user', icon: 'shield', label: '生成不抢话' },
  { mode: 'ai_plays_user', icon: 'sparkle', label: '生成抢话' },
] as const;
const personaAction = computed(() => {
  if (props.isCreatingUserPersona) return '写入中…';
  if (props.pendingUserPersonaOverwriteName) return '确认覆盖用户人设';
  return props.isUsingTavernUserPersona ? '重新写入用户人设' : '创建用户人设';
});
const noteTone = (type: string) => (type === 'success' ? 'am-note--ok' : 'am-note--warn');
</script>

<style scoped lang="scss">
.am-profile {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}

.am-profile__choose::before {
  background: linear-gradient(180deg, #bcf9ff 0%, #21dff3 48%, #10b0d2 100%);
  box-shadow:
    inset 0 2px 0 #ffffffd9,
    0 3px 0 #0a6f86,
    4px 7px 0 #01030d;
}

.am-profile__mode,
.am-profile__keycap {
  min-height: 38px;

  &::before {
    background: linear-gradient(180deg, #24388e 0%, #13205a 100%);
    box-shadow:
      inset 0 1px 0 #ffffff33,
      inset 0 0 0 1px #415cc8,
      0 3px 0 #060b29,
      3px 6px 0 #01030d;
  }

  &[aria-pressed='true']::before {
    background: linear-gradient(180deg, #c2faff 0%, #21dff3 48%, #0fb0d2 100%);
    box-shadow:
      inset 0 2px 0 #ffffffeb,
      0 3px 0 #096b82,
      4px 7px 0 #01030d,
      0 10px 20px -6px #21dff3b3;
  }
}

.am-profile__mode {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.am-profile__panel {
  --am-card-bg: linear-gradient(160deg, #13225e 0%, #0a133b 100%);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;

  .am-section,
  .am-note {
    margin: 0;
  }
}

.am-profile__panel--primary {
  --am-card-bg: linear-gradient(160deg, #1d348c 0%, #101e5a 48%, #0a1440 100%);
}

.am-profile__panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding-bottom: 10px;
  box-shadow: inset 0 -1px 0 var(--am-line);
}

.am-profile__fields,
.am-profile__notes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 12px 16px;
}

.am-profile__wide {
  grid-column: 1 / -1;
}


.am-profile__field-card {
  gap: 7px;
  align-content:start;
  .am-field__label {color:white;font-size:var(--am-fs-14);font-weight:750}
}
.am-profile__switches {padding:3px 4px;gap:12px}
.am-profile__note-card {align-content:start;gap:0;isolation:isolate}
.am-profile__note-label {
  display:flex;align-items:center;gap:10px;padding:8px 11px;
  color:white;background:#1550c9;
  small{margin-left:auto;color:#ccf2ff;font-size:var(--am-fs-12)}
}
.am-profile__note-card .am-profile__textarea {
  min-height:132px;line-height:1.7;font-weight:500;scrollbar-color:#3175d6 #f3fbff;
}
.am-profile__note-hint {padding:5px 0;color:#cee5ff;line-height:1.48}
.am-profile__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  padding: 11px 14px;
  background: linear-gradient(90deg, #070f34 0%, #0d184c 100%);
  box-shadow:
    inset 0 1px 0 #8af0ff26,
    inset 0 0 0 1px #293fa0;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);

  strong {
    color: var(--am-text);
  }
}


.am-profile__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.am-profile__arrival-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}

.am-profile__brief {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 2px;
  padding: 8px 11px;
  background: #050b26;
  box-shadow: inset 0 0 0 1px #273d9c;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);
  line-height: 1.55;

  :deep(.am-icon) {
    flex: 0 0 auto;
    margin-top: 2px;
    color: var(--am-cyan-2);
  }
}

.am-profile__preview {
  padding: 10px 14px;
  background: #050b26;
  box-shadow:
    inset 0 1px 0 #8af0ff33,
    inset 0 0 0 1px var(--am-cyan);
  color: var(--am-text-2);
  font-size: var(--am-fs-13);

  summary {
    cursor: pointer;
    font-weight: 700;
  }
  div {
    max-height: 220px;
    overflow: auto;
    margin-top: 8px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
}

@media (max-width: 670px) {
  .am-profile__fields,
  .am-profile__notes {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 600px) {
  .am-profile {
    gap: 12px;
  }
  .am-profile__panel {
    padding: 14px;
  }
}
</style>
