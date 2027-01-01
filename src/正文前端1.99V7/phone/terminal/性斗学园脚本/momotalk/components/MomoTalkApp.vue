<template>
  <div ref="appRootRef" class="momotalk-app" :class="{ 'is-wide-split': isWideSplit }">
    <!-- 顶部 MomoTalk 标志性樱花粉品牌栏（隐藏于窄屏已进聊天室时，由聊天室自带顶栏接管） -->
    <header v-if="showMainHeader" class="mt-header">
      <svg class="mt-header-art" viewBox="0 0 420 56" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient :id="hdrGradId" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--mt-hdr-a)" />
            <stop offset="60%" stop-color="var(--mt-hdr-b)" />
            <stop offset="100%" stop-color="var(--mt-hdr-c)" />
          </linearGradient>
          <pattern :id="hdrDotId" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.2" fill="#ffffff" fill-opacity="0.18" />
          </pattern>
        </defs>
        <rect width="420" height="56" :fill="`url(#${hdrGradId})`" />
        <path d="M0 0H315L216 56H0Z" :fill="`url(#${hdrDotId})`" />
        <path d="M140 56 339 0H420V56Z" fill="#fff" fill-opacity=".15"/>
        <path d="M267 56 315 0H420V56Z" fill="#231951" fill-opacity=".5" />
        <path d="M56 55Q252 55 274 0M0 11 76 0" fill="none" stroke="#ffbcd7"/>
        <path d="M15 56 303 47 298 54 419 50V56Z" fill="#fffbfd" opacity=".95" />
        <path d="M135 56 296 43 267 56Z" fill="#58f4ff" />
        <g class="mt-flight">
          <path d="M205 19 275 5 238 38 229 28Z" fill="#fff" />
          <path d="M229 28 275 5 231 31 224 44Z" fill="#4cd8ff"/>
          <path d="M231 31 224 44 238 38Z" fill="#963d87" />
          <path d="M245 0 247 7 254 9 247 10 245 18 243 11 236 9 243 7Z" fill="white"/>
        </g>
      </svg>

      <div class="mt-header-inner">
        <div class="mt-brand">
          <svg width="36" height="36" viewBox="0 0 28 28" aria-hidden="true">
            <path
              d="M11 9.5h10a3.5 3.5 0 0 1 3.5 3.5v5.5A3.5 3.5 0 0 1 21 22h-1.2l.5 3.5-4.6-3.5H11A3.5 3.5 0 0 1 7.5 18.5V13A3.5 3.5 0 0 1 11 9.5Z"
              fill="#ffc3d8"
              stroke="#fff4f9"
              stroke-width="0.9"
            />
            <path
              d="M5.8 4h10.4a3.5 3.5 0 0 1 3.5 3.5v5.6a3.5 3.5 0 0 1-3.5 3.5H10l-5.3 3.8.8-3.8A3.5 3.5 0 0 1 2.3 13.1V7.5A3.5 3.5 0 0 1 5.8 4Z"
              fill="#ffffff"
              stroke="#dc5c87"
              stroke-width="0.9"
            />
            <path d="M6.8 9.2h8.4M6.8 12.2h5.4" stroke="#ec6d99" stroke-width="1.4" stroke-linecap="round" />
            <path d="m22.2 1.2 1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1Z" fill="#ffffff" />
          </svg>
          <div class="mt-brand-text">
            <strong>MomoTalk</strong>
          </div>
        </div>

        <div class="mt-header-actions">
          <button v-if="handheld" type="button" class="mt-home-pill" @click="toolsOpen = true">
            <MomoIcon name="settings" :size="15" />管理
          </button>
          <button
            v-else
            type="button"
            class="mt-hdr-btn"
            title="备份或恢复聊天记录"
            aria-label="备份或恢复聊天记录"
            @click="openBackupModal"
          >
            <MomoIcon name="transfer" :size="15" />
          </button>
          <button type="button" class="mt-home-pill" @click="emit('backHome')">
            <MomoIcon name="back" :size="13" />
            <span>桌面</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 下一楼待发邀约轻量提示条（该楼生成完毕后自动消失） -->
    <MomoActiveBanner
      :active-event="activeInvitationEvent"
      @cancel="handleCancelInvitation"
    />

    <!-- 主舞台：宽屏支持分栏并排无留白，窄屏自动切单栏满宽 -->
    <div class="mt-stage">
      <!-- 列表/导航区（邀约页在宽屏下自身采用左右主从满宽布局） -->
      <div
        v-if="handheld || showListPane"
        v-show="showListPane"
        class="mt-list-pane"
        :class="{ 'is-full-hub': activeTab === 'invitations' }"
      >
        <!-- 1. 邀约视图 -->
        <MomoInvitationHub
          v-if="activeTab === 'invitations'"
          :evaluation="evaluatedInvitations"
          :history="invitationHistory"
          :prefs="prefs"
          :player-name="playerName"
          :player-avatar-url="playerAvatarUrl"
          :is-player-chibi-avatar="isPlayerChibiAvatar"
          :mark-player-avatar-failed="markPlayerAvatarFailed"
          :wide-split="isWideSplit"
          :external-selected-id="selectedInvitationId"
          :get-avatar-url="getAvatarUrl"
          :is-chibi-avatar="isChibiAvatar"
          :mark-avatar-failed="markAvatarFailed"
          @accept="handleAcceptInvitation"
          @reject="handleRejectInvitation"
          @seen="handleMarkSeen"
          @open-chat="openChatByName"
          @close-phone="emit('closePhone')"
          @select-id="onInvitationSelection"
          @update-prefs="handleUpdatePrefs"
        />

        <!-- 2. 消息视图 -->
        <div v-else-if="activeTab === 'messages'" class="mt-threads-wrap">
          <LetterCoast />
          <div class="mt-threads-bar">
            <div class="mt-search-box">
              <MomoIcon name="search" :size="14" />
              <input v-model="threadSearch" type="text" placeholder="搜索私聊或群聊" />
              <button v-if="handheld" type="button" class="mt-make-thread" @click="toolsOpen = true">
                <MomoIcon name="plus" :size="14" />新建
              </button>
            </div>
            <div class="mt-filter-row">
              <button
                type="button"
                class="mt-filter-chip"
                :class="{ active: threadFilter === 'all' }"
                @click="threadFilter = 'all'"
              >
                全部 {{ contacts.length }}
              </button>
              <button
                type="button"
                class="mt-filter-chip"
                :class="{ active: threadFilter === 'private' }"
                @click="threadFilter = 'private'"
              >
                私聊 {{ privateContacts.length }}
              </button>
              <button
                type="button"
                class="mt-filter-chip"
                :class="{ active: threadFilter === 'group' }"
                @click="threadFilter = 'group'"
              >
                群聊 {{ groupContacts.length }}
              </button>
              <button
                v-if="!handheld"
                type="button"
                class="mt-add-btn"
                title="添加联系人"
                @click="toggleAddContactForm"
              >
                <MomoIcon name="plus" :size="13" />
                <span>联系人</span>
              </button>
              <button
                v-if="!handheld"
                type="button"
                class="mt-add-btn"
                title="创建群聊"
                @click="toggleCreateGroupForm"
              >
                <MomoIcon name="group" :size="13" />
                <span>建群</span>
              </button>
            </div>
          </div>

          <!-- 添加联系人内联表单 -->
          <form v-if="showAddContact" class="mt-inline-form" @submit.prevent="submitAddContact">
            <input v-model="newContactName" type="text" maxlength="32" placeholder="输入角色完整姓名" />
            <button type="submit" class="mt-form-ok" :disabled="!newContactName.trim()">添加</button>
            <button type="button" class="mt-form-no" @click="showAddContact = false">取消</button>
          </form>

          <!-- 创建群聊内联表单 -->
          <form v-if="showCreateGroup" class="mt-inline-form is-group" @submit.prevent="submitCreateGroup">
            <input v-model="newGroupName" type="text" maxlength="24" placeholder="输入群聊名称" />
            <div class="mt-group-pick">
              <button
                v-for="c in privateContacts"
                :key="c.id"
                type="button"
                class="mt-pick-chip"
                :class="{ selected: newGroupMembers.includes(c.name) }"
                @click="toggleNewGroupMember(c.name)"
              >
                {{ c.name }}
              </button>
            </div>
            <div class="mt-form-row-end">
              <span>已选 {{ newGroupMembers.length }} 人（至少 2 人）</span>
              <button type="button" class="mt-form-no" @click="showCreateGroup = false">取消</button>
              <button
                type="submit"
                class="mt-form-ok"
                :disabled="!newGroupName.trim() || newGroupMembers.length < 2"
              >
                创建
              </button>
            </div>
          </form>

          <div ref="threadViewport" class="mt-thread-list">
            <div v-if="filteredThreads.length" :style="threadCanvas">
              <button
                v-for="{ item: c, start } in threadRows"
                :key="c.id"
                v-measure-thread
                :data-momo-key="c.id"
                :style="rowStyle(start)"
                type="button"
                class="mt-thread-item"
                :class="{ active: activeContactId === c.id }"
                @click="openThread(c.id)"
              >
                <span
                  class="mt-thread-av"
                  @click.stop="c.type !== 'group' && openAvatarPicker(c.name)"
                >
                  <MomoIcon v-if="c.type === 'group'" name="group" :size="18" />
                  <ContactPrint v-else :name="c.name" :src="getAvatarUrl(c.name)" :chibi="isChibiAvatar(c.name)" @error="markAvatarFailed" />
                  <i
                    v-if="c.type !== 'group' && evaluatedInvitations.byCharacter.get(c.name)?.actionable.length"
                    class="mt-inv-pip"
                    title="有可接取的邀约"
                  ></i>
                </span>

                <span class="mt-thread-main">
                  <span class="mt-thread-top">
                    <strong>{{ c.name }}</strong>
                    <span v-if="c.type === 'group'" class="mt-group-tag">{{ c.members?.length || 0 }}人</span>
                    <span v-else-if="evaluatedInvitations.byCharacter.get(c.name)?.actionable.length" class="mt-invite-mini">邀约</span>
                    <time v-if="c.lastTime">{{ c.lastTime }}</time>
                  </span>
                  <span class="mt-thread-preview">
                    {{ c.lastMessage || (c.type === 'group' ? c.members?.join('、') : '点击开始对话') }}
                  </span>
                </span>
              </button>
            </div>

            <div v-if="filteredThreads.length === 0" class="mt-empty">
              <MomoIcon name="chat" :size="26" />
              <strong>暂无会话</strong>
              <button v-if="handheld" class="mt-form-ok" type="button" @click="switchTab('contacts')">前往通讯录</button>
              <p v-else>点击上方「联系人」或前往「通讯录」向认识的角色发一条消息吧。</p>
            </div>
          </div>
        </div>

        <!-- 3. 通讯录视图 -->
        <MomoContactList
          v-else
          :contacts="contacts"
          :character-data="characterData"
          :invitations="evaluatedInvitations"
          :get-avatar-url="getAvatarUrl"
          :is-chibi-avatar="isChibiAvatar"
          :mark-avatar-failed="markAvatarFailed"
          @open-chat="openChatByName"
          @open-invitation="openInvitationDetail"
          @pick-avatar="openAvatarPicker"
        />
      </div>

      <!-- 聊天窗口 -->
      <div v-if="showChatPane || returnToChat" v-show="showChatPane" class="mt-chat-pane">
        <MomoChatView
          v-if="activeContactId"
          :key="handheld ? activeContactId : undefined"
          :initial-draft="drafts.get(activeContactId)"
          :contact-id="activeContactId"
          :contact="activeContactObj"
          :all-private-contacts="privateContacts"
          :character-data="characterData"
          :invitations="evaluatedInvitations"
          :show-back="!isWideSplit"
          :player-avatar-url="playerAvatarUrl"
          :is-player-chibi-avatar="isPlayerChibiAvatar"
          :mark-player-avatar-failed="markPlayerAvatarFailed"
          :get-avatar-url="getAvatarUrl"
          :is-chibi-avatar="isChibiAvatar"
          :mark-avatar-failed="markAvatarFailed"
          @back="activeContactId = ''"
          @save-draft="saveDraft"
          @open-invitation="openFromChat"
          @accept-invitation="handleAcceptInvitation"
        />
        <div v-else class="mt-chat-placeholder">
          <MomoIcon name="invite" :size="32" />
          <strong>选择一位联系人</strong>
          <p>消息和邀约进度会保存在当前聊天里。</p>
        </div>
      </div>
    </div>

    <!-- 底部三栏 SVG 导航 -->
    <nav v-if="showMainHeader" class="mt-bottom-nav" aria-label="MomoTalk 频道导航">
      <button
        type="button"
        class="mt-nav-btn"
        :class="{ active: activeTab === 'invitations' }"
        @click="switchTab('invitations')"
      >
        <span class="mt-nav-ic-wrap">
          <MomoIcon name="invite" :size="18" />
          <em v-if="availableTotalCount > 0" class="mt-nav-badge">{{ availableTotalCount }}</em>
        </span>
        <span>邀约</span>
      </button>

      <button
        type="button"
        class="mt-nav-btn"
        :class="{ active: activeTab === 'messages' }"
        @click="switchTab('messages')"
      >
        <span class="mt-nav-ic-wrap">
          <MomoIcon name="chat" :size="18" />
        </span>
        <span>消息</span>
      </button>

      <button
        type="button"
        class="mt-nav-btn"
        :class="{ active: activeTab === 'contacts' }"
        @click="switchTab('contacts')"
      >
        <span class="mt-nav-ic-wrap">
          <MomoIcon name="contacts" :size="18" />
        </span>
        <span>通讯录</span>
      </button>
    </nav>

    <div v-if="handheld && toolsOpen" class="mt-modal-mask" @click.self="toolsOpen = false">
      <section class="mt-modal-card mt-tools-card" role="dialog" aria-label="管理">
        <div class="mt-modal-head">
          <strong>MomoTalk</strong>
          <button type="button" class="mt-mini-x" aria-label="关闭" @click="toolsOpen = false"><MomoIcon name="close" :size="17" /></button>
        </div>
        <div class="mt-tool-rail">
          <button type="button" @click="newConversation(false)"><MomoIcon name="plus" :size="19" />添加联系人</button>
          <button type="button" @click="newConversation(true)"><MomoIcon name="group" :size="19" />创建群聊</button>
        </div>
        <label>接约后直接发送正文
          <input type="checkbox" :checked="prefs.autoSendInvitation"
            @change="handleUpdatePrefs('autoSendInvitation', $event.target as HTMLInputElement)" />
        </label>
        <label>放宽时段与地点限制
          <input type="checkbox" :checked="prefs.relaxTimeLocation"
            @change="handleUpdatePrefs('relaxTimeLocation', $event.target as HTMLInputElement)" />
        </label>
        <button type="button" class="mt-tools-backup" @click="toolsOpen = false; openBackupModal()">
          <MomoIcon name="transfer" :size="18" />聊天记录备份与恢复
        </button>
      </section>
    </div>
    <!-- 备份与恢复弹窗 -->
    <div v-if="showBackupModal" class="mt-modal-mask" @click="showBackupModal = false">
      <div class="mt-modal-card" @click.stop>
        <div class="mt-modal-head">
          <strong>聊天记录备份与恢复</strong>
          <button type="button" class="mt-mini-x" @click="showBackupModal = false">
            <MomoIcon name="close" :size="14" />
          </button>
        </div>
        <p class="mt-modal-desc">导出与恢复同时包含私聊、群聊及 MomoTalk 连续事件线记录（兼容旧版纯聊天备份）。</p>
        <textarea v-model="backupText" rows="7" class="mt-backup-area" :readonly="importingBackup"></textarea>
        <div v-if="backupStatus" class="mt-backup-status">{{ backupStatus }}</div>
        <div class="mt-modal-foot">
          <button type="button" class="mt-form-no" @click="copyBackup">复制备份</button>
          <button type="button" class="mt-form-ok" :disabled="importingBackup" @click="applyImportBackup">{{ importingBackup ? '导入中' : '导入备份' }}</button>
        </div>
      </div>
    </div>

    <!-- 头像差分选择弹窗 -->
    <div v-if="avatarPickerChar" class="mt-modal-mask" @click="avatarPickerChar = ''">
      <div class="mt-modal-card" @click.stop>
        <div class="mt-modal-head">
          <strong>{{ avatarPickerChar }} · 头像切换</strong>
          <button type="button" class="mt-mini-x" @click="avatarPickerChar = ''">
            <MomoIcon name="close" :size="14" />
          </button>
        </div>
        <div class="mt-avatar-grid">
          <button
            v-for="(slide, idx) in avatarPickerSlides"
            :key="`${slide.kind}-${slide.variationKey || idx}`"
            type="button"
            class="mt-avatar-option"
            :class="{ locked: !slide.unlocked }"
            :disabled="!slide.unlocked"
            @click="selectAvatarSlide(slide)"
          >
            <span v-if="slide.unlocked" class="mt-avatar-thumb">
              <img :src="slide.url" :class="{ 'is-chibi': slide.kind === 'chibi' }" :alt="slide.label" />
            </span>
            <div v-else class="mt-av-locked">
              <MomoIcon name="lock" :size="18" />
            </div>
            <span>{{ slide.label }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useHandset } from '../../components/handset';
import './pocket-momo.scss';
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, useId, watch } from 'vue';
import type { MomoContact, MomoEventReplyOption, MomoInvitationEvent, MomoTalkPreferences } from '../types';
import { getLoadedMomoEventById, loadMomoEventCatalog } from '../data/eventCatalog';
import { MOMOTALK_STORE_UPDATED_EVENT, momoChatStore } from '../store/momoStorage';
import {
  MOMOTALK_INVITATIONS_UPDATED_EVENT,
  importMomoTalkBackup,
  loadMomoTalkPreferences,
  momoInvitationStore,
  saveMomoTalkPreferences,
} from '../store/invitationStore';
import {
  acceptInvitationAndDispatch,
  rejectInvitationAndCloseChain,
  settleActiveInvitationAfterFloorRender,
} from '../services/invitationBridge';
import { backstreetService } from '../../phone/backstreetService';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../../../shared/mvuStore';
import { useMomoAvatars, type MomoAvatarSlide } from '../composables/useMomoAvatars';
import MomoIcon from './MomoIcon.vue';
import LetterCoast from './LetterCoast.vue';
import ContactPrint from './ContactPrint.vue';
import MomoActiveBanner from './MomoActiveBanner.vue';
import MomoInvitationHub from './MomoInvitationHub.vue';
import MomoContactList, { useMomoListWindow } from './MomoContactList.vue';
import MomoChatView from './MomoChatView.vue';

const props = defineProps<{
  characterData: any;
}>();

const emit = defineEmits<{
  (event: 'backHome'): void;
  (event: 'closePhone'): void;
}>();

const hdrGradId = `mt-hdr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const hdrDotId = `mt-dot-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

const activeTab = ref<'invitations' | 'messages' | 'contacts'>('invitations');
const { handheld } = useHandset();
const toolsOpen = ref(false);
const returnToChat = ref(false);
const drafts = new Map<string,string>();
function saveDraft(contact: string, text: string) {
  if (text) drafts.set(contact,text);
  else drafts.delete(contact);
}
const activeContactId = ref('');
const selectedInvitationId = ref('');
const contacts = shallowRef<MomoContact[]>([]);
const catalog = shallowRef<MomoInvitationEvent[]>([]);
const prefs = ref<MomoTalkPreferences>(loadMomoTalkPreferences());
const invitationTick = ref(0);
const threadSearch = ref('');
const threadFilter = ref<'all' | 'private' | 'group'>('all');
const showAddContact = ref(false);
const newContactName = ref('');
const showCreateGroup = ref(false);
const newGroupName = ref('');
const newGroupMembers = ref<string[]>([]);
const showBackupModal = ref(false);
const backupText = ref('');
const backupStatus = ref('');
const importingBackup = ref(false);
const avatarPickerChar = ref('');
const appRootRef = ref<HTMLElement | null>(null);
const isWideSplit = ref(false);
let resizeObserver: ResizeObserver | null = null;

const playerName = computed(
  () => String(props.characterData?.角色基础?._姓名 || props.characterData?.角色基础?.姓名 || '你'),
);

const {
  playerAvatarUrl,
  isPlayerChibiAvatar,
  getAvatarUrl,
  isChibiAvatar,
  markAvatarFailed,
  markPlayerAvatarFailed,
  loadPlayerAvatar,
  refreshVariationsForNames,
  getSlidesForCharacter,
  prepareAvatarPicker,
  applySlideSelection,
} = useMomoAvatars(
  () => props.characterData?.角色基础?.性别,
  () => playerName.value,
);

const privateContacts = computed(() => contacts.value.filter(c => c.type !== 'group'));
const groupContacts = computed(() => contacts.value.filter(c => c.type === 'group'));
const activeContactObj = computed(() => contacts.value.find(c => c.id === activeContactId.value) || null);

const activeSnapshot = computed(() => {
  void invitationTick.value;
  return momoInvitationStore.readActiveSnapshot();
});
const catalogView = computed(() => {
  void invitationTick.value;
  return momoInvitationStore.evaluateCatalogView(catalog.value, props.characterData, prefs.value, activeSnapshot.value);
});
const evaluatedInvitations = shallowRef(catalogView.value);
watch(catalogView, view => { evaluatedInvitations.value = view; });
const invitationHistory = computed(() => activeSnapshot.value.history);
const activeInvitationEvent = computed(() => {
  const id = activeSnapshot.value.active?.eventId;
  return id ? evaluatedInvitations.value.getItem(id)?.event || getLoadedMomoEventById(id) : null;
});
const availableTotalCount = computed(() => evaluatedInvitations.value.actionableCharacters);

const filteredThreads = computed(() => {
  const q = threadSearch.value.trim().toLowerCase();
  const base =
    threadFilter.value === 'private'
      ? privateContacts.value
      : threadFilter.value === 'group'
        ? groupContacts.value
        : contacts.value;
  if (!q) return base;
  return base.filter(c => c.name.toLowerCase().includes(q));
});

const { viewport: threadViewport, rows: threadRows, canvas: threadCanvas, measure: vMeasureThread, rowStyle } =
  useMomoListWindow(filteredThreads, entry => entry.id, 76, 8);

const showMainHeader = computed(() => isWideSplit.value || !activeContactId.value || returnToChat.value);
const showListPane = showMainHeader;
const showChatPane = computed(
  () => activeTab.value !== 'invitations' && (isWideSplit.value || Boolean(activeContactId.value)),
);
const avatarPickerSlides = computed<MomoAvatarSlide[]>(() =>
  avatarPickerChar.value ? getSlidesForCharacter(avatarPickerChar.value) : [],
);

function buildRelationFingerprint(data: any): string {
  const rel = data?.关系系统;
  if (!rel || typeof rel !== 'object') return '';
  const present = Array.isArray(rel.在场人物) ? rel.在场人物 : [];
  const entries = Object.entries(rel)
    .filter(([k, v]) => k !== '在场人物' && v && typeof v === 'object')
    .map(([k, v]: [string, any]) => `${k}:${Number(v.好感度 || 0)}:${String(v.关系类型 || '')}`);
  return `${present.join(',')}::${entries.join('|')}`;
}

watch(() => buildRelationFingerprint(props.characterData), syncContactsFromStore);
watch(() => privateContacts.value.map(c => c.name).join('\0'), () => {
  void refreshVariationsForNames(privateContacts.value.map(c => c.name));
});

watch(
  [() => props.characterData?.角色基础?.性别, playerName],
  () => void loadPlayerAvatar(),
);

function syncContactsFromStore() {
  contacts.value = backstreetService.listContactsSync(props.characterData || {});
}

function onInvitationsUpdated() {
  invitationTick.value += 1;
}

function onInvitationCommit(event: Event) {
  if ((event as CustomEvent).detail?.reason === '偏好变更') prefs.value = loadMomoTalkPreferences();
  onInvitationsUpdated();
}

function onExternalUpdate() {
  syncContactsFromStore();
  invitationTick.value += 1;
}

let stopChatListener: (() => void) | null = null;

onMounted(async () => {
  if (appRootRef.value && typeof ResizeObserver !== 'undefined') {
    const syncWidth = () => {
      isWideSplit.value = (appRootRef.value?.clientWidth || 0) >= (handheld.value ? 655 : 680);
    };
    syncWidth();
    resizeObserver = new ResizeObserver(syncWidth);
    resizeObserver.observe(appRootRef.value);
  }
  window.addEventListener(MOMOTALK_STORE_UPDATED_EVENT, onExternalUpdate);
  window.addEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, onInvitationCommit);
  if (typeof eventOn === 'function' && typeof tavern_events !== 'undefined') {
    const h1 = eventOn(tavern_events.CHAT_CHANGED, () => {
      showBackupModal.value = false;
      backupText.value = '';
      drafts.clear();
      returnToChat.value = false;
      activeContactId.value = '';
      momoChatStore.resetCache();
      void momoChatStore.ensureReady().then(onExternalUpdate);
    });
    const h2 = eventOn(tavern_events.MESSAGE_DELETED, onInvitationsUpdated);
    const h3 = eventOn(tavern_events.MESSAGE_SWIPED, onInvitationsUpdated);
    stopChatListener = () => {
      h1.stop();
      h2.stop();
      h3.stop();
    };
  }

  await momoChatStore.ensureReady();
  onExternalUpdate();
  catalog.value = await loadMomoEventCatalog().catch(() => []);
  settleActiveInvitationAfterFloorRender();
  await nextTick();

  // 若暂无可接邀约且已有历史私聊，默认落在消息页更顺手
  if (availableTotalCount.value === 0 && contacts.value.some(c => Boolean(c.lastMessage))) {
    activeTab.value = 'messages';
  }
});

onUnmounted(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  window.removeEventListener(MOMOTALK_STORE_UPDATED_EVENT, onExternalUpdate);
  window.removeEventListener(MOMOTALK_INVITATIONS_UPDATED_EVENT, onInvitationCommit);
  stopChatListener?.();
});

function switchTab(tab: 'invitations' | 'messages' | 'contacts') {
  if (handheld.value) {
    returnToChat.value = false;
    showAddContact.value = false;
    showCreateGroup.value = false;
  }
  activeTab.value = tab;
  if (!isWideSplit.value || tab === 'invitations') {
    activeContactId.value = '';
  } else if (isWideSplit.value && !activeContactId.value && contacts.value.length > 0) {
    activeContactId.value = contacts.value[0].id;
  }
}

function openThread(id: string) {
  activeContactId.value = id;
}

function openChatByName(name: string) {
  returnToChat.value = false;
  if (!handheld.value || activeTab.value !== 'contacts') activeTab.value = 'messages';
  activeContactId.value = name;
}

function openFromChat(eventId: string) {
  returnToChat.value = handheld.value && !isWideSplit.value;
  openInvitationDetail(eventId);
}

function onInvitationSelection(eventId: string) {
  selectedInvitationId.value = eventId;
  if (!eventId && returnToChat.value) {
    returnToChat.value = false;
    activeTab.value = 'messages';
  }
}

function newConversation(group: boolean) {
  toolsOpen.value = false;
  switchTab('messages');
  if (group) toggleCreateGroupForm();
  else toggleAddContactForm();
}

function openInvitationDetail(eventId: string) {
  selectedInvitationId.value = eventId;
  activeTab.value = 'invitations';
  if (!isWideSplit.value && !returnToChat.value) {
    activeContactId.value = '';
  }
}

function handleAcceptInvitation(
  event: MomoInvitationEvent,
  replyOption?: MomoEventReplyOption,
  options?: { stayOpen?: boolean },
) {
  const { dispatched, autoSent } = acceptInvitationAndDispatch(event, {
    autoSend: prefs.value.autoSendInvitation,
    replyOption,
  });
  if (dispatched && (!options?.stayOpen || autoSent)) {
    emit('closePhone');
  }
}

function handleRejectInvitation(
  event: MomoInvitationEvent,
  replyOption: MomoEventReplyOption,
  downstreamCount: number,
) {
  rejectInvitationAndCloseChain(event, replyOption, downstreamCount);
}

function handleMarkSeen(ids: string[]) {
  momoInvitationStore.markSeen(ids);
}

function handleCancelInvitation() {
  const ev = activeInvitationEvent.value;
  momoInvitationStore.cancelActiveInvitation(
    ev ? { character: ev.character, seq: ev.seq, title: ev.title } : undefined,
  );
}

function handleUpdatePrefs(key: keyof MomoTalkPreferences, value: boolean | HTMLInputElement) {
  const next = { ...prefs.value, [key]: typeof value === 'boolean' ? value : value.checked };
  try {
    saveMomoTalkPreferences(next);
    prefs.value = next;
  } catch (error) {
    if (typeof value !== 'boolean') value.checked = prefs.value[key];
    console.warn('[MomoTalk] 偏好保存失败', error);
    if (typeof toastr !== 'undefined') toastr.error('偏好保存失败，请检查本机存储', 'MomoTalk');
  }
}

function toggleAddContactForm() {
  showCreateGroup.value = false;
  showAddContact.value = !showAddContact.value;
  newContactName.value = '';
}

function toggleCreateGroupForm() {
  showAddContact.value = false;
  showCreateGroup.value = !showCreateGroup.value;
  newGroupName.value = '';
  newGroupMembers.value = [];
}

function toggleNewGroupMember(name: string) {
  if (newGroupMembers.value.includes(name)) {
    newGroupMembers.value = newGroupMembers.value.filter(m => m !== name);
  } else {
    newGroupMembers.value = [...newGroupMembers.value, name];
  }
}

async function submitAddContact() {
  const name = newContactName.value.trim();
  if (!name) return;
  try {
    await runLatestMvuTransaction('MomoTalk添加联系人', async () => {
      const mvu = await getLatestMvuData();
      if (!mvu) return;
      if (!mvu.stat_data) mvu.stat_data = {};
      const stat = mvu.stat_data as Record<string, any>;
      if (!stat.关系系统 || typeof stat.关系系统 !== 'object') stat.关系系统 = { 在场人物: [] };
      if (!stat.关系系统[name]) {
        stat.关系系统[name] = { 好感度: 5, 支配度: 0, 誓约: '无', 关系类型: '相识' };
        await replaceLatestMvuData(mvu, { source: 'momotalk-add-contact', contact: name });
      }
    });
  } catch {
    // 即使在无 MVU 预览环境下也允许直接打开私聊
  }
  showAddContact.value = false;
  newContactName.value = '';
  openChatByName(name);
}

async function submitCreateGroup() {
  if (!newGroupName.value.trim() || newGroupMembers.value.length < 2) return;
  const group = await backstreetService.createGroup(newGroupName.value.trim(), newGroupMembers.value);
  showCreateGroup.value = false;
  activeContactId.value = group.id;
}

function openBackupModal() {
  const payload = {
    format: 'amami-momotalk-backup-v2',
    exportedAt: Date.now(),
    chat: momoChatStore.exportSnapshot(),
    eventsTimeline: momoInvitationStore.exportTimeline(),
  };
  backupText.value = JSON.stringify(payload, null, 2);
  backupStatus.value = '';
  showBackupModal.value = true;
}

async function copyBackup() {
  try {
    await navigator.clipboard.writeText(backupText.value);
    backupStatus.value = '已复制到剪贴板';
  } catch {
    backupStatus.value = '请手动全选复制上方文本';
  }
}

async function applyImportBackup() {
  if (importingBackup.value) return;
  importingBackup.value = true;
  backupStatus.value = '';
  try {
    const { threadCount, messageCount, events } = await importMomoTalkBackup(JSON.parse(backupText.value));
    backupStatus.value = `已导入 ${threadCount} 个会话（${messageCount} 条消息）${events ? '及邀约记录' : ''}`;
  } catch (err) {
    backupStatus.value = err instanceof SyntaxError ? '备份格式无效' : err instanceof Error ? `导入失败：${err.message}` : '导入失败';
  } finally {
    importingBackup.value = false;
  }
}

function openAvatarPicker(name: string) {
  avatarPickerChar.value = name;
  void prepareAvatarPicker(name);
}

async function selectAvatarSlide(slide: MomoAvatarSlide) {
  if (!avatarPickerChar.value || !slide.unlocked) return;
  await applySlideSelection(avatarPickerChar.value, slide);
  avatarPickerChar.value = '';
}
</script>

<style scoped>
.momotalk-app {
  --mt-hdr-a: #c61658;
  --mt-hdr-b: #ff4c83;
  --mt-hdr-c: #e8226e;
  --mt-pink: #f5578e;
  --mt-pink-deep: #cf185b;
  --mt-pink-ink: #a80b48;
  --mt-pink-soft: rgba(251, 120, 158, 0.14);
  --mt-pink-tint: rgba(255, 240, 246, 0.82);
  --mt-pink-line: rgba(242, 125, 164, 0.45);
  --mt-bg: #fff9fb;
  --mt-surface: #ffffff;
  --mt-surface-alt: #fdf3f7;
  --mt-line: rgba(212, 165, 185, 0.35);
  --mt-ink: #272233;
  --mt-muted: #6c6379;
  --mt-bubble-other: #3c4d69;
  --mt-bubble-other-ink: #ffffff;
  --mt-bubble-user: linear-gradient(120deg, #2595ff, #3bc4ff);
  --mt-bubble-user-tail: #3ac1ff;
  --mt-opt-accept-bg: #fff7fa;
  --mt-opt-accept-bg-active: #ffeaf2;
  --mt-opt-accept-stroke: #f06d97;
  --mt-opt-accept-stroke-active: #e63b74;
  --mt-opt-accept-badge-a: #fb749c;
  --mt-opt-accept-badge-b: #e84b7c;
  --mt-opt-accept-badge-ink: #ffffff;
  --mt-opt-accept-ink: #271e30;
  --mt-opt-decline-bg: #f4f6fa;
  --mt-opt-decline-bg-active: #e7ecf4;
  --mt-opt-decline-stroke: #8d9bb0;
  --mt-opt-decline-stroke-active: #5c6d86;
  --mt-opt-decline-badge-a: #64748b;
  --mt-opt-decline-badge-b: #475569;
  --mt-opt-decline-badge-ink: #ffffff;
  --mt-opt-decline-ink: #334155;
  --mt-ok-bg: rgba(34, 160, 114, 0.14);
  --mt-ok-border: rgba(34, 160, 114, 0.38);
  --mt-ok-ink: #19875e;
  --mt-danger-bg: rgba(210, 75, 110, 0.12);
  --mt-danger-border: #d24b6e;
  --mt-danger-ink: #b52d52;

  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--mt-bg);
  color: var(--mt-ink);
  font-family: var(--phone-font-family, 'Noto Sans SC', 'Microsoft YaHei', sans-serif);
}

:global(.theme-midnight .momotalk-app) {
  --mt-hdr-a: #9c0c52;
  --mt-hdr-b: #c52176;
  --mt-hdr-c: #64205f;
  --mt-pink: #f486ab;
  --mt-pink-deep: #c42567;
  --mt-pink-ink: #ffbad2;
  --mt-pink-soft: rgba(244, 134, 171, 0.18);
  --mt-pink-tint: rgba(54, 34, 62, 0.72);
  --mt-pink-line: rgba(244, 134, 171, 0.34);
  --mt-bg: #111c33;
  --mt-surface: #182744;
  --mt-surface-alt: #13213b;
  --mt-line: rgba(124, 166, 224, 0.22);
  --mt-ink: #edf4ff;
  --mt-muted: #9eb3d1;
  --mt-bubble-other: #26395b;
  --mt-bubble-other-ink: #f3f7ff;
  --mt-bubble-user: linear-gradient(120deg, #1a7ce0, #2aa6e8);
  --mt-bubble-user-tail: #29a4e7;
  --mt-opt-accept-bg: #1c2c4d;
  --mt-opt-accept-bg-active: #2c2448;
  --mt-opt-accept-stroke: rgba(248, 126, 168, 0.62);
  --mt-opt-accept-stroke-active: #ff79a8;
  --mt-opt-accept-badge-a: #e85d8c;
  --mt-opt-accept-badge-b: #c93d6d;
  --mt-opt-accept-badge-ink: #f3f7ff;
  --mt-opt-accept-ink: #f4f8ff;
  --mt-opt-decline-bg: #16243e;
  --mt-opt-decline-bg-active: #1f3152;
  --mt-opt-decline-stroke: rgba(148, 173, 209, 0.44);
  --mt-opt-decline-stroke-active: #94b2db;
  --mt-opt-decline-badge-a: #4d617d;
  --mt-opt-decline-badge-b: #384963;
  --mt-opt-decline-badge-ink: #eef5ff;
  --mt-opt-decline-ink: #d6e3f6;
  --mt-ok-bg: rgba(45, 212, 152, 0.16);
  --mt-ok-border: rgba(74, 222, 168, 0.42);
  --mt-ok-ink: #6ee7b7;
  --mt-danger-bg: rgba(244, 114, 146, 0.18);
  --mt-danger-border: #fb7185;
  --mt-danger-ink: #fda4af;
}

.mt-header {
  position: relative;
  flex: none;
  height: 62px;
  overflow: hidden;
  color: #fff;
}
.mt-header-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-header-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 0 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mt-brand {
  display: flex;
  align-items: center;
  gap: 9px;
}
.mt-brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.mt-brand-text strong {
  font: italic 950 clamp(21px,5.6cqi,27px)/1 var(--sk-display);
  color: #fff;
  letter-spacing: -.035em;
  text-shadow: 2px 3px #6b104e;
  transform: rotate(-3deg);
}
@media (prefers-reduced-motion: no-preference) {
  .mt-flight { animation: mt-incoming 4.8s ease-in-out infinite alternate; }
}
@keyframes mt-incoming {
  from { transform: translate(-5px, 4px); }
  to { transform: translate(6px, -1px); }
}
.mt-header-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mt-hdr-btn,
.mt-home-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 28px;
  padding: 0 12px;
  border-radius: 0;
  clip-path: polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%);
  border: 0;
  background: rgba(8, 20, 74, 0.28);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.56);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}
.mt-hdr-btn {
  width: 36px;
  padding: 0;
}
.mt-header-actions button {
  height: 34px;
  font-size: 13px;
}
.mt-home-pill, .mt-hdr-btn:hover { background: #fff; color: #99114d; }
.mt-home-pill:hover { background: #79ffff; color: #281043; }
.mt-stage {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.mt-list-pane,
.mt-chat-pane {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.momotalk-app.is-wide-split .mt-list-pane {
  flex: 0 0 296px;
  border-right: 1px solid var(--mt-line);
}
.momotalk-app.is-wide-split .mt-list-pane.is-full-hub {
  flex: 1 1 auto;
  border-right: 0;
}
.mt-threads-wrap {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.mt-threads-bar {
  flex: none;
  padding: 8px 10px;
  border-bottom: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.mt-search-box {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 12px;
  border-radius: 0;
  clip-path: polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px);
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-muted);
}
.mt-search-box input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--mt-ink);
  font-size: 12px;
}
.mt-filter-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.mt-filter-chip,
.mt-add-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 25px;
  padding: 0 10px;
  border-radius: 0;
  clip-path: polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%);
  border: 0;
  background: var(--mt-surface);
  box-shadow: inset 0 0 0 1px var(--mt-line);
  color: var(--mt-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.mt-filter-chip.active {
  background: var(--mt-pink-deep);
  box-shadow: inset 0 -2px 0 #24e2f8;
  color: #ffffff;
}
.mt-add-btn {
  box-shadow: inset 0 0 0 1px var(--mt-pink-line);
  color: var(--mt-pink-ink);
  background: var(--mt-pink-soft);
}
.mt-inline-form {
  flex: none;
  padding: 8px 10px;
  border-bottom: 1px solid var(--mt-pink-line);
  background: var(--mt-pink-tint);
  display: flex;
  align-items: center;
  gap: 6px;
}
.mt-inline-form.is-group {
  flex-direction: column;
  align-items: stretch;
}
.mt-inline-form input {
  flex: 1;
  height: 30px;
  padding: 0 9px;
  border-radius: 8px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  color: var(--mt-ink);
  font-size: 12px;
}
.mt-group-pick {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  max-height: 92px;
  overflow-y: auto;
}
.mt-pick-chip {
  height: 24px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-ink);
  font-size: 11px;
  cursor: pointer;
}
.mt-pick-chip.selected {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-deep);
  color: #fff;
}
.mt-form-row-end {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-size: 11px;
  color: var(--mt-muted);
}
.mt-form-ok {
  height: 28px;
  padding: 0 11px;
  border: 0;
  border-radius: 8px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}
.mt-form-ok:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.mt-form-no {
  height: 28px;
  padding: 0 10px;
  border: 1px solid var(--mt-line);
  border-radius: 8px;
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 12px;
  cursor: pointer;
}
.mt-thread-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 12px 18px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mt-thread-item {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 13px 11px 15px;
  border-radius: 0;
  clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
  border: 0;
  background: var(--mt-surface);
  box-shadow: inset 4px 0 0 var(--mt-pink-deep), inset 0 0 0 1px var(--mt-line);
  color: var(--mt-ink);
  text-align: left;
  cursor: pointer;
  transition: transform 140ms ease, background 140ms ease;
}
.mt-thread-item:hover,
.mt-thread-item.active {
  background: var(--mt-pink-tint);
  box-shadow: inset 5px 0 0 var(--mt-pink-deep), inset 0 0 0 1px var(--mt-pink-deep);
  transform: translateX(3px);
}
.mt-thread-av {
  position: relative;
  width: 54px;
  height: 54px;
  border-radius: 0;
  clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-weight: 800;
  font-size: 16px;
  border: 1px solid var(--mt-pink-line);
  flex: none;
}
.mt-inv-pip {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ff3e78;
  border: 2px solid var(--mt-surface);
}
.mt-thread-main {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mt-thread-top {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mt-thread-top strong {
  font-size: 14.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-group-tag,
.mt-invite-mini {
  padding: 2px 8px;
  border-radius: 0;
  clip-path: polygon(4px 0, 100% 0, calc(100% - 4px) 100%, 0 100%);
  font-size: 10.5px;
  font-weight: 800;
  flex: none;
}
.mt-group-tag {
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
}
.mt-invite-mini {
  background: var(--mt-pink-deep);
  color: #fff;
}
.mt-thread-top time {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--mt-muted);
  flex: none;
}
.mt-thread-preview {
  font-size: 12.5px;
  color: var(--mt-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-chat-placeholder {
  margin: auto;
  padding: 24px;
  text-align: center;
  color: var(--mt-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.mt-chat-placeholder strong {
  font-size: 13.5px;
  color: var(--mt-ink);
}
.mt-chat-placeholder p {
  margin: 0;
  font-size: 11.5px;
  max-width: 240px;
}
.mt-bottom-nav {
  flex: none;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  padding: 6px 8px;
  gap: 3px;
  border-top: 1px solid var(--mt-line);
  background: var(--mt-surface);
}
.mt-nav-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  height: 50px;
  border: 0;
  border-radius: 0;
  clip-path: polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%);
  background: transparent;
  color: var(--mt-muted);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: color .15s, background-color .15s, transform .18s;
}
.mt-nav-btn:hover { color: var(--mt-pink-ink); background: var(--mt-pink-soft); }
.mt-nav-btn.active {
  background: var(--mt-pink-deep);
  box-shadow: inset 0 -3px 0 #fa84af;
  color: #fff;
}
.mt-nav-ic-wrap {
  position: relative;
  display: inline-flex;
}
.mt-nav-badge {
  position: absolute;
  top: -2px;
  right: -20px;
  min-width: 17px;
  height: 16px;
  padding: 0 5px;
  border-radius: 0;
  clip-path: polygon(3px 0, 100% 0, calc(100% - 3px) 100%, 0 100%);
  background: #ffeb94;
  color: #951354;
  font-style: italic;
  font-size: 10px;
  font-weight: 850;
  line-height: 16px;
  text-align: center;
}
.mt-empty {
  margin: auto;
  padding: 36px 20px;
  text-align: center;
  color: var(--mt-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.mt-empty strong {
  font-size: 13.5px;
  color: var(--mt-ink);
}
.mt-empty p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  max-width: 240px;
}
.mt-modal-mask {
  position: absolute;
  inset: 0;
  z-index: 40;
  background: rgba(14, 18, 32, 0.55);
  display: grid;
  place-items: center;
  padding: 16px;
}
.mt-modal-card {
  width: min(360px, 100%);
  border-radius: 15px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  color: var(--mt-ink);
  padding: 13px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mt-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13.5px;
}
.mt-mini-x {
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 7px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.mt-modal-desc {
  margin: 0;
  font-size: 11.5px;
  color: var(--mt-muted);
}
.mt-backup-area {
  width: 100%;
  box-sizing: border-box;
  border-radius: 9px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-ink);
  padding: 8px;
  font-family: monospace;
  font-size: 11px;
}
.mt-backup-status {
  font-size: 11.5px;
  color: var(--mt-pink-ink);
}
.mt-modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 7px;
}
.mt-avatar-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.mt-avatar-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px;
  border-radius: 10px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-ink);
  font-size: 11px;
  cursor: pointer;
}
.mt-avatar-option:not(:disabled):hover {
  border-color: var(--mt-pink-deep);
}
.mt-avatar-thumb {
  width: 68px;
  height: 68px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--mt-pink-soft);
  display: block;
}
.mt-avatar-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-avatar-thumb img.is-chibi {
  object-fit: cover;
  object-position: 50% 8%;
  transform: scale(1.52);
  transform-origin: 50% 7%;
}
.mt-av-locked {
  width: 68px;
  height: 68px;
  border-radius: 10px;
  background: var(--mt-line);
  display: grid;
  place-items: center;
  color: var(--mt-muted);
}
</style>
