<template>
  <section class="am-profile am-enter" aria-labelledby="am-profile-title">
    <header class="dossier-title">
      <div>
        <small>02 // {{ isLifeSimMode ? 'CAST SELECTION' : 'PERSONAL DOSSIER' }}</small>
        <h2 id="am-profile-title">{{ isLifeSimMode ? '身份登记' : '基础资料' }}</h2>
      </div>
      <div class="dossier-actions">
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

    <!-- 上舱：闭合矢量身份登记主舱 -->
    <section class="identity-wing" aria-labelledby="am-profile-basics">
      <AdmissionPlate kind="panel" tone="raised" :default-width="940" :default-height="196" />

      <header class="identity-wing__head">
        <span class="am-card__index">01</span>
        <h3 id="am-profile-basics" class="identity-wing__title">
          {{ isLifeSimMode ? '扮演角色名册' : '基本信息' }}
        </h3>
        <span class="identity-wing__code am-num" aria-hidden="true">{{ isLifeSimMode ? 'CAST // ROSTER' : 'BASIC // IDENTITY' }}</span>
        <i class="identity-wing__rule" aria-hidden="true"></i>
        <span class="identity-wing__status am-num" :class="{ 'is-ready': isIdReady }">
          {{ isIdReady ? 'ID // READY' : 'ID // STANDBY' }}
        </span>
      </header>

      <div class="am-profile__fields">
        <template v-if="!isLifeSimMode">
          <label class="am-field am-profile__cell am-profile__name">
            <span class="am-field__label">
              <span>登记姓名</span>
              <em>必填</em>
              <b class="am-profile__field-code am-num" aria-hidden="true">ID.01</b>
            </span>
            <input v-model="name" class="am-line-input" type="text" aria-required="true" placeholder="为角色命名…" />
          </label>
          <label class="am-field am-profile__cell">
            <span class="am-field__label">
              <span>年龄</span>
              <b class="am-profile__field-code am-num" aria-hidden="true">AGE.YR</b>
            </span>
            <input
              class="am-line-input am-num"
              type="number"
              min="15"
              max="25"
              :value="data.age"
              @input="updateData({ age: parseInt(($event.target as HTMLInputElement).value) || 16 })"
            />
          </label>
          <div class="am-field am-profile__cell">
            <span id="am-profile-gender" class="am-field__label">
              <span>性别</span>
              <b class="am-profile__field-code am-num" aria-hidden="true">SEX.TYPE</b>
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
          <div class="am-field am-profile__cell am-profile__wide">
            <span class="am-field__label">
              <span>角色分类</span>
              <b class="am-profile__field-code am-num" aria-hidden="true">CAST.GRP</b>
            </span>
            <div class="dossier-actions" role="group" aria-label="角色分类">
              <button
                v-for="category in npcCategories"
                :key="category"
                type="button"
                class="am-chip"
                :aria-pressed="category === npcCategory"
                @click="npcCategory = category"
              >
                {{ category }}
              </button>
            </div>
          </div>
          <div class="am-field am-profile__cell am-profile__wide">
            <span id="am-profile-npc" class="am-field__label">
              <span>角色</span>
              <b class="am-profile__field-code am-num" aria-hidden="true">CAST.ID</b>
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
        <label v-if="!isLifeSimMode || localSelectedNpc" class="am-field am-profile__cell">
          <span class="am-field__label">
            <span>游戏难度</span>
            <b class="am-profile__field-code am-num" aria-hidden="true">DIFF.LV</b>
          </span>
          <select
            class="am-line-select"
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

      <div class="timeline-ribbon">
        <AdmissionPlate kind="well" tone="well" :default-width="900" :default-height="52" />
        <label class="am-field timeline-ribbon__select">
          <span class="am-field__label">
            <AdmissionIcon name="clock" :size="14" />
            <span>主线时间线</span>
          </span>
          <select
            class="am-line-select"
            :value="data.mainlineTimeline"
            @change="updateData({ mainlineTimeline: ($event.target as HTMLSelectElement).value as MainlineTimeline })"
          >
            <option v-for="timeline in timelines" :key="timeline">{{ timeline }}</option>
          </select>
        </label>
        <span class="timeline-summary">{{ selectedTimelineConfig.summary }}</span>
        <details v-if="isLifeSimMode ? localSelectedNpc : isCustomIdentity" class="outline-slip">
          <summary>开局情景大纲</summary>
          <textarea
            aria-label="开局情景大纲"
            class="am-textarea am-profile__textarea"
            :rows="data.openingSceneOutline.length > 220 ? 6 : 3"
            :value="data.openingSceneOutline"
            :placeholder="
              isLifeSimMode ? '例如：正在教室备课、刚从体育馆训练结束…' : '例如：刚到学园门口、深夜留在训练馆…'
            "
            @input="updateData({ openingSceneOutline: ($event.target as HTMLTextAreaElement).value })"
          ></textarea>
        </details>
      </div>
    </section>

    <!-- 下舱：三层精密矢量「用户设定」四分卷总舱（闭合装甲外框 + 立体键帽页签 + 内嵌下沉编辑深槽） -->
    <section v-if="!isLifeSimMode && showUserProfile" class="folio" aria-labelledby="am-profile-notes">
      <AdmissionPlate kind="folio" :default-width="940" :default-height="310" />

      <header class="folio-heading">
        <span class="am-card__index">02</span>
        <h3 id="am-profile-notes">用户设定</h3>
        <small class="folio-code am-num">PERSONA // DOSSIER</small>
        <i class="folio-rule" aria-hidden="true"></i>
        <span class="folio-count am-num">共 {{ totalPersonaChars }} 字</span>
        <button class="am-chip folio-toggle" type="button" :aria-pressed="unfolded" @click="unfolded = !unfolded">
          {{ unfolded ? '分卷聚焦' : '全卷展开' }}
        </button>
      </header>

      <div class="folder-tabs" role="group" aria-label="设定分卷">
        <button
          v-for="(entry, index) in profileSections"
          :key="entry.key"
          type="button"
          class="folder-tab"
          :class="{ 'is-active': !unfolded && activeSection === index }"
          :aria-pressed="!unfolded && activeSection === index"
          :aria-controls="`folio-${entry.key}`"
          @click="
            activeSection = index;
            unfolded = false;
          "
        >
          <AdmissionPlate
            kind="tab"
            :tone="!unfolded && activeSection === index ? 'paper' : 'glass'"
            :default-width="216"
            :default-height="52"
          />
          <span class="folder-tab__num am-num">0{{ index + 1 }}</span>
          <span class="folder-tab__copy">
            <strong>{{ entry.title }}</strong>
            <small class="am-num">
              <i :class="{ filled: entry.text.trim() }" />{{
                entry.text.trim().length ? `${entry.text.trim().length} 字` : '待填'
              }}
            </small>
          </span>
        </button>
      </div>

      <p v-if="hasPresetProfile" class="am-note am-note--warn am-profile__alert">
        <AdmissionIcon name="alert" :size="16" />
        <span>大幅改动预设人设可能影响剧情。</span>
      </p>

      <div class="am-profile__notes" :class="{ 'is-unfolded': unfolded }">
        <div
          v-for="(entry, index) in profileSections"
          v-show="unfolded || activeSection === index"
          :id="`folio-${entry.key}`"
          :key="entry.key"
          class="folio-page"
          :class="{ 'is-filled': entry.text.trim().length > 0 }"
        >
          <AdmissionPlate kind="well" tone="well" :default-width="904" :default-height="146" />
          <label :for="`am-profile-${entry.key}`" class="folio-page__head">
            <span class="am-card__index" aria-hidden="true">0{{ index + 1 }}</span>
            <strong>{{ entry.title }}</strong>
            <small class="am-num">{{ entry.text.trim().length }} 字</small>
          </label>
          <textarea
            :id="`am-profile-${entry.key}`"
            class="am-textarea am-profile__textarea"
            :aria-label="entry.title"
            :aria-describedby="`am-profile-hint-${entry.key}`"
            rows="4"
            :value="entry.text"
            :placeholder="`填写${entry.title}`"
            @input="updateUserProfile(entry.key, ($event.target as HTMLTextAreaElement).value)"
          ></textarea>
          <p :id="`am-profile-hint-${entry.key}`" class="am-hint am-profile__note-hint">{{ entry.hint }}</p>
        </div>
      </div>

      <div class="folio-tools">
        <template v-if="isCustomIdentity">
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
        </template>
        <button
          type="button"
          class="am-btn am-btn--sm am-profile__tool-btn am-profile__save-btn"
          :class="pendingUserPersonaOverwriteName ? 'am-btn--accent' : 'am-btn--primary'"
          :disabled="
            isGeneratingPalettePersona || isCreatingUserPersona || !data.name.trim() || !userInfoContent.trim()
          "
          :aria-busy="isCreatingUserPersona"
          @click="emit('create-user-persona')"
        >
          <span class="am-btn__mark" aria-hidden="true"></span>
          <AdmissionIcon :name="pendingUserPersonaOverwriteName ? 'alert' : 'save'" :size="16" />
          <span>{{ personaAction }}</span>
        </button>
      </div>

      <p
        v-if="isCustomIdentity && palettePersonaMessage"
        class="am-note am-profile__alert"
        :class="noteTone(palettePersonaMessageType)"
        role="status"
      >
        {{ palettePersonaMessage }}
      </p>

      <details
        v-if="palettePersonaDisplayText || isGeneratingPalettePersona"
        :open="isGeneratingPalettePersona || undefined"
        class="am-profile__preview"
      >
        <summary>
          <AdmissionIcon name="file" :size="14" />
          <span>用户设定预览</span>
          <b class="am-num" aria-hidden="true">COMPILED // PREVIEW</b>
          <AdmissionIcon class="am-profile__preview-chevron" name="chevron-down" :size="14" />
        </summary>
        <div ref="palettePersonaPreviewRef">{{ palettePersonaDisplayText }}</div>
      </details>

      <p
        v-if="userPersonaMessage || pendingUserPersonaOverwriteName"
        class="am-note am-profile__alert"
        :class="noteTone(userPersonaMessageType)"
        role="status"
      >
        {{ userPersonaMessage || `已存在名为「${pendingUserPersonaOverwriteName}」的酒馆用户人设。` }}
      </p>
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
import AdmissionPlate from './AdmissionPlate.vue';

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

const activeSection = ref(0);
const unfolded = ref(false);
const genders = Object.values(Gender);
const identity = computed(() => getIdentityById(props.data.archetypeId));
const name = computed({ get: () => props.data.name, set: value => updateData({ name: value }) });
const isIdReady = computed(() => (props.isLifeSimMode ? Boolean(localSelectedNpc.value) : Boolean(props.data.name.trim())));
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
  return props.isUsingTavernUserPersona ? '重新写入用户人设' : '写入酒馆用户人设';
});
const noteTone = (type: string) => (type === 'success' ? 'am-note--ok' : 'am-note--warn');
</script>

<style scoped lang="scss">
.am-profile {
  display: grid;
  gap: 13px;
  min-width: 0;
}

.dossier-title {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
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

.dossier-actions,
.am-profile__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
}

/* ── 上舱：闭合矢量身份登记主舱 ── */
.identity-wing {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 11px;
  padding: 12px 18px 14px;
}

.identity-wing__head,
.folio-heading {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  min-width: 0;
  padding: 1px 2px 7px;
  box-shadow: inset 0 -1px 0 rgba(164, 242, 255, 0.34);
}

.identity-wing__title,
.folio-heading h3 {
  margin: 0;
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-15);
  font-weight: 900;
  letter-spacing: 0.04em;
  text-shadow: var(--am-text-halo);
}

.identity-wing__code,
.folio-code {
  padding: 1px 7px;
  background: rgba(6, 24, 96, 0.62);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.38);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-10);
  letter-spacing: 0.18em;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.identity-wing__rule,
.folio-rule {
  flex: 1 1 20px;
  height: 1px;
  background: linear-gradient(90deg, rgba(164, 242, 255, 0.5), transparent);
}

.identity-wing__status,
.folio-count {
  padding: 2px 9px;
  background: rgba(6, 24, 96, 0.74);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.48);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-11);
  letter-spacing: 0.12em;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);

  &.is-ready {
    background: rgba(16, 118, 128, 0.76);
    box-shadow: inset 0 0 0 1px rgba(118, 246, 190, 0.72);
    color: #dcfff0;
  }
}

.am-profile__fields {
  display: grid;
  grid-template-columns: minmax(120px, 1.1fr) minmax(68px, 0.48fr) minmax(148px, 1.12fr) minmax(142px, 1.18fr);
  align-items: start;
  gap: 12px;
}

.am-profile__cell {
  min-width: 0;
  padding: 8px 11px 9px;
  background: rgba(6, 26, 104, 0.42);
  box-shadow:
    inset 0 1px 0 rgba(224, 254, 255, 0.24),
    inset 0 0 0 1px rgba(154, 236, 255, 0.32);

  &:focus-within {
    background: rgba(10, 40, 144, 0.58);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.55),
      inset 0 0 0 1px var(--am-cyan-2);
  }
}

.am-profile__wide {
  grid-column: 1 / -1;
}

.am-profile__switches {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.am-profile__field-code {
  margin-left: auto;
  color: var(--am-cyan-2);
  opacity: 0.8;
  font-size: var(--am-fs-10);
  letter-spacing: 0.12em;
}

.timeline-ribbon {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  padding: 8px 14px;
}

.timeline-ribbon__select {
  display: flex;
  align-items: center;
  gap: 10px;

  .am-field__label {
    white-space: nowrap;
    color: var(--am-cyan-2);
  }

  select {
    width: auto;
    max-width: 100%;
    padding-block: 3px 5px;
    font-size: var(--am-fs-15);
  }
}

.timeline-summary {
  flex: 1 1 180px;
  color: #ffffff;
  font-size: var(--am-fs-12);
  font-weight: 600;
  line-height: 1.5;
  text-shadow: var(--am-text-halo-sm);
}

.outline-slip {
  summary {
    padding: 3px 10px;
    background: rgba(24, 106, 232, 0.52);
    box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.5);
    color: #ffffff;
    font-size: var(--am-fs-12);
    font-weight: 800;
    cursor: pointer;
    list-style: none;
    clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);

    &::-webkit-details-marker {
      display: none;
    }
  }

  &[open] {
    flex-basis: 100%;

    summary {
      display: inline-block;
      margin-bottom: 6px;
    }
  }
}

/* ── 下舱：三层精密矢量「用户设定」四分卷总舱 ── */
.folio {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 9px;
  min-width: 0;
  padding: 12px 18px 14px;
}

.folio-toggle {
  min-height: 30px;
  padding: 0 14px;
  font-size: var(--am-fs-11);
}

.folder-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.folder-tab {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  min-height: 52px;
  padding: 7px 14px 10px 14px;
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

    .folder-tab__num {
      background: rgba(244, 50, 82, 0.14);
      box-shadow: inset 0 0 0 1px rgba(244, 50, 82, 0.42);
      color: var(--am-red);
    }

    .folder-tab__copy strong {
      text-shadow: none;
    }

    .folder-tab__copy small {
      color: var(--am-cobalt);
      text-shadow: none;
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .folder-tab:hover:not(.is-active) {
    color: #ffffff;
    transform: translateY(-1px);
  }
}

.folder-tab__num {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 26px;
  height: 24px;
  background: rgba(6, 24, 96, 0.65);
  box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.42);
  color: var(--am-cyan-2);
  font-size: var(--am-fs-12);
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
}

.folder-tab__copy {
  display: grid;
  gap: 2px;
  min-width: 0;
  line-height: 1.22;

  strong {
    overflow: hidden;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-13);
    font-weight: 900;
    letter-spacing: 0.02em;
    text-overflow: ellipsis;
    text-shadow: var(--am-text-halo-sm);
    white-space: nowrap;
  }

  small {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 800;
    text-shadow: var(--am-text-halo-sm);
  }

  i {
    width: 5px;
    height: 5px;
    border: 1px solid currentColor;
    transform: rotate(45deg);
  }

  i.filled {
    background: currentColor;
  }
}

.am-profile__notes {
  display: grid;
  gap: 10px;

  &.is-unfolded {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.folio-page {
  position: relative;
  isolation: isolate;
  display: grid;
  gap: 0;
  min-width: 0;
  padding: 2px 3px 3px;
}

.folio-page__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 12px 6px;
  background: linear-gradient(90deg, rgba(31, 229, 247, 0.16), transparent 78%);
  box-shadow: inset 0 -1px 0 rgba(154, 236, 255, 0.26);
  font-size: var(--am-fs-12);

  .am-card__index {
    min-width: 28px;
    height: 19px;
    padding: 0 6px;
    font-size: var(--am-fs-11);
  }

  strong {
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-13);
    font-weight: 900;
    letter-spacing: 0.02em;
    text-shadow: var(--am-text-halo-sm);
  }

  small {
    margin-left: auto;
    padding: 1px 8px;
    background: rgba(6, 24, 96, 0.76);
    box-shadow: inset 0 0 0 1px rgba(164, 242, 255, 0.42);
    color: var(--am-cyan-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
  }
}

.am-profile__textarea {
  width: 100%;
  min-height: 86px;
  padding: 4px 12px;
  border: 0;
  box-shadow: none;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='27'%3E%3Cpath d='M0 26.5h32' stroke='%238ee8ff' opacity='.26'/%3E%3C/svg%3E");
  color: #ffffff;
  font-weight: 600;
  line-height: var(--am-rule-step);
  resize: vertical;

  &:focus {
    background-color: rgba(18, 76, 208, 0.24);
    box-shadow: inset 0 -2px 0 var(--am-cyan);
    outline: none;
  }
}

.am-profile__note-hint {
  padding: 6px 12px 7px;
  box-shadow: inset 0 1px 0 rgba(154, 236, 255, 0.2);
  color: var(--am-text-2);
  line-height: 1.45;
}

.folio-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding-top: 4px;
}

.am-profile__save-btn {
  margin-left: auto;
}

.am-profile__alert {
  margin: 0;
}

.am-profile__preview {
  padding: 7px 14px;
  background: rgba(5, 22, 92, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(214, 252, 255, 0.28),
    inset 0 0 0 1px rgba(158, 240, 255, 0.42);

  summary {
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--am-cyan-2);
    font-size: var(--am-fs-12);
    font-weight: 800;
    cursor: pointer;
    list-style: none;

    &::-webkit-details-marker {
      display: none;
    }

    b {
      margin-left: auto;
      font-size: var(--am-fs-10);
      letter-spacing: 0.16em;
      opacity: 0.72;
    }
  }

  &[open] .am-profile__preview-chevron {
    transform: rotate(180deg);
  }

  div {
    max-height: 180px;
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid rgba(154, 236, 255, 0.24);
    overflow: auto;
    color: var(--am-text);
    font-size: var(--am-fs-12);
    white-space: pre-wrap;
  }
}

.am-profile__preview-chevron {
  transition: transform 150ms var(--am-ease-out);
}

@media (max-width: 1100px) {
  .am-profile__fields,
  .am-profile__notes.is-unfolded {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .folder-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .identity-wing__code,
  .folio-code {
    display: none;
  }
}

@media (max-width: 620px) {
  .am-profile__notes.is-unfolded {
    grid-template-columns: minmax(0, 1fr);
  }

  .identity-wing,
  .folio {
    padding-inline: 12px;
  }

  .timeline-ribbon__select {
    flex-wrap: wrap;
  }
}

@media (max-width: 440px) {
  .am-profile__fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
