<template>
  <section class="mt-chat">
    <!-- 顶部栏 -->
    <header class="mt-chat-head">
      <svg class="mt-chat-head-art" viewBox="0 0 420 52" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient :id="chatHdrGradId" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--mt-hdr-a)" />
            <stop offset="60%" stop-color="var(--mt-hdr-b)" />
            <stop offset="100%" stop-color="var(--mt-hdr-c)" />
          </linearGradient>
          <pattern :id="chatHdrDotId" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.2" fill="#ffffff" fill-opacity="0.18" />
          </pattern>
        </defs>
        <rect width="420" height="52" :fill="`url(#${chatHdrGradId})`" />
        <rect width="420" height="52" :fill="`url(#${chatHdrDotId})`" />
        <path d="M266 0H420V52H188Z" fill="#46134a" opacity=".43"/>
        <path d="M0 48Q177 56 306 0" stroke="white" opacity=".58" fill="none"/>
        <path d="M9 52 281 44 270 52Z" fill="#5cffff"/>
        <path d="M222 16 267 5 244 30Z" fill="#fff" />
        <path d="M236 22 267 5 239 25 233 34Z" fill="#85efff" />
      </svg>

      <div class="mt-chat-head-inner">
        <button v-if="showBack" type="button" class="mt-head-btn" title="返回列表" aria-label="返回列表" @click="emit('back')">
          <MomoIcon name="back" :size="16" />
          <span v-if="handheld">返回</span>
        </button>

        <div class="mt-chat-peer">
          <span class="mt-peer-av">
            <MomoIcon v-if="isGroup" name="group" :size="17" />
            <img
              v-else-if="getAvatarUrl(displayName)"
              :src="getAvatarUrl(displayName)"
              :class="{ 'is-chibi': isChibiAvatar(displayName) }"
              :alt="displayName"
              @error="markAvatarFailed(displayName)"
            />
            <span v-else>{{ contactInitial(displayName) }}</span>
          </span>
          <div class="mt-peer-copy">
            <strong>{{ displayName }}</strong>
            <small :class="{ 'is-dissolved': isDissolved }">
              <i class="mt-online-dot" aria-hidden="true"></i>
              {{ statusText }}
            </small>
          </div>
        </div>

        <div class="mt-head-tools">
          <button v-if="handheld && !isGroup && contactInvitations.length" type="button" class="mt-head-pill"
            :aria-expanded="showInvites" @click="showInvites = !showInvites">邀约 {{ contactInvitations.length }}</button>
          <button
            type="button"
            class="mt-head-pill"
            :class="{ active: burstMode }"
            title="连发模式：连续发送多条消息后再统一请求回复"
            @click="burstMode = !burstMode"
          >
            <MomoIcon name="burst" :size="13" />
            <span>连发</span>
          </button>
          <button
            v-if="isGroup"
            type="button"
            class="mt-head-btn"
            title="群聊成员管理"
            aria-label="群聊成员管理"
            @click="showGroupManager = !showGroupManager"
          >
            <MomoIcon name="settings" :size="15" />
            <span v-if="handheld">成员</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 群管理抽屉 -->
    <div v-if="showGroupManager && isGroup" class="mt-group-drawer">
      <div class="mt-drawer-row">
        <strong>群成员（{{ members.length }}）</strong>
        <button type="button" class="mt-mini-x" @click="showGroupManager = false">
          <MomoIcon name="close" :size="13" />
        </button>
      </div>
      <div class="mt-member-chips">
        <span v-for="m in members" :key="m" class="mt-member-chip">
          {{ m }}
          <button
            v-if="!isDissolved && members.length > 1"
            type="button"
            title="移出群聊"
            @click="handleRemoveMember(m)"
          >
            <MomoIcon name="close" :size="10" />
          </button>
        </span>
      </div>
      <div v-if="!isDissolved && inviteChoices.length > 0" class="mt-invite-row">
        <select v-model="selectedInviteMember">
          <option value="">选择拉入的新成员</option>
          <option v-for="c in inviteChoices" :key="c.id" :value="c.name">{{ c.name }}</option>
        </select>
        <button type="button" class="mt-small-pink" :disabled="!selectedInviteMember" @click="handleInviteMember">
          拉入
        </button>
      </div>
      <div class="mt-drawer-foot">
        <button type="button" class="mt-danger-btn" :disabled="isDissolved" @click="handleDissolveGroup">
          {{ isDissolved ? '群聊已解散' : '解散群聊' }}
        </button>
      </div>
    </div>

    <!-- 角色当前有可接或进行中邀约时，在聊天室顶部展示标志性粉色 MomoTalk 邀约条 -->
    <div v-if="!isGroup && contactInvitations.length > 0 && (!handheld || showInvites)" class="mt-inline-invite-strip">
      <div v-for="inv in contactInvitations" :key="inv.event.id" class="mt-inline-ticket">
        <button
          type="button"
          class="mt-inline-ticket-main"
          title="查看邀约详情与四选一回复"
          @click="emit('openInvitation', inv.event.id)"
        >
          <span class="mt-inline-pill">
            <MomoIcon :name="inv.event.kind === 'rumor' ? 'rumor' : 'heart'" :size="11" filled />
            {{ inv.status === 'active' ? '进行中邀约' : inv.event.kind === 'rumor' ? '风闻线索' : '羁绊邀约' }}
          </span>
          <strong>{{ inv.event.title }}</strong>
        </button>
        <div class="mt-inline-ticket-ops">
          <button type="button" class="mt-inline-view" @click="showInvites = false; emit('openInvitation', inv.event.id)">
            <MomoIcon name="invite" :size="11" />
            <span>查看与回复</span>
          </button>
          <button type="button" class="mt-inline-go" @click="emit('acceptInvitation', inv.event)">
            <span>快速赴约</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 消息流 -->
    <MessageHistory>
      <button v-if="hasOlder" type="button" class="mt-load-older" @click="loadOlder">
        加载更早消息（剩余 {{ messages.length - visibleMessages.length }} 条）
      </button>

      <template v-for="(msg, index) in visibleMessages" :key="msg.id">
        <div v-if="shouldShowTime(index)" class="mt-time-sep">
          <span>{{ msg.time }}</span>
        </div>

        <div class="mt-row" :class="[`is-${msg.sender}`, { 'has-img': isImageMessage(msg) }]">
          <span v-if="msg.sender !== 'user'" class="mt-msg-av">
            <img
              v-if="getAvatarUrl(msgSpeaker(msg))"
              :src="getAvatarUrl(msgSpeaker(msg))"
              :class="{ 'is-chibi': isChibiAvatar(msgSpeaker(msg)) }"
              :alt="msgSpeaker(msg)"
              @error="markAvatarFailed(msgSpeaker(msg))"
            />
            <span v-else>{{ contactInitial(msgSpeaker(msg)) }}</span>
          </span>

          <div
            class="mt-bubble"
            :class="{ 'is-actions-open': activeActionId === msg.id }"
            @click="toggleActionMenu(msg.id)"
          >
            <svg class="mt-tail" viewBox="0 0 10 12" aria-hidden="true">
              <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
            </svg>

            <!-- 气泡浮层操作栏 -->
            <div v-if="!handheld && activeActionId === msg.id && editingMessageId !== msg.id" class="mt-bubble-ops" @click.stop>
              <button type="button" title="编辑文字" @click="startEdit(msg)">
                <MomoIcon name="edit" :size="13" />
              </button>
              <button v-if="msg.sender === 'user'" type="button" title="从此处重 roll 回复" @click="rerollFrom(msg)">
                <MomoIcon name="reroll" :size="13" />
              </button>
              <button v-if="canRerollImage(msg)" type="button" title="重 roll 图片" @click="rerollImage(msg)">
                <MomoIcon name="image" :size="13" />
              </button>
              <button
                v-if="canToggleImagePrompt(msg)"
                type="button"
                :title="msg.imageHiddenFromPrompt ? '恢复发给 AI' : '隐藏图片不发给 AI'"
                @click="toggleImageHidden(msg)"
              >
                <MomoIcon :name="msg.imageHiddenFromPrompt ? 'eye-off' : 'eye'" :size="13" />
              </button>
              <button type="button" class="is-del" title="删除此处及以下" @click="deleteFrom(msg)">
                <MomoIcon name="trash" :size="13" />
              </button>
            </div>

            <div v-if="isGroup && msg.sender === 'contact'" class="mt-speaker">{{ msgSpeaker(msg) }}</div>

            <!-- 图片消息 -->
            <div v-if="isImageMessage(msg)" class="mt-img-wrap">
              <button
                v-if="getImageUrl(msg)"
                type="button"
                class="mt-img-btn"
                @click.stop="openImage(msg)"
              >
                <img :src="getImageUrl(msg)" :alt="msg.text || '图片'" />
              </button>
              <div v-else-if="msg.imageError" class="mt-img-err">{{ msg.imageError }}</div>
              <div v-else class="mt-img-load">图片载入中</div>
              <div v-if="msg.sender === 'user' && msg.imageHiddenFromPrompt" class="mt-img-hint">
                已改为纯文字描述发给 AI
              </div>
            </div>

            <!-- 就地编辑模式 -->
            <div v-if="!handheld && editingMessageId === msg.id" class="mt-inline-editor" @click.stop>
              <textarea v-model="editDraft" rows="2"></textarea>
              <div class="mt-inline-editor-ops">
                <button type="button" @click="cancelEdit">取消</button>
                <button type="button" class="is-save" @click="commitEdit(msg)">保存</button>
              </div>
            </div>
            <div v-else-if="msg.text" class="mt-text">{{ msg.text }}</div>
          </div>

          <span v-if="msg.sender === 'user'" class="mt-msg-av is-user">
            <img
              v-if="playerAvatarUrl"
              :src="playerAvatarUrl"
              :class="{ 'is-chibi': isPlayerChibiAvatar }"
              alt="我"
              @error="markPlayerAvatarFailed?.()"
            />
            <span v-else>我</span>
          </span>
        </div>
      </template>

      <div v-if="messages.length === 0" class="mt-chat-empty">
        <span class="mt-correspondent">
          <MomoIcon v-if="isGroup" name="group" :size="40" />
          <ContactPrint v-else :name="displayName" :src="getAvatarUrl(displayName)"
            :chibi="isChibiAvatar(displayName)" @error="markAvatarFailed" />
        </span>
        <strong>{{ displayName }}</strong>
        <span>发送第一条消息</span>
        <LetterCoast />
      </div>

      <!-- 正在输入 / 逐条弹出指示 -->
      <div v-if="isGenerating || isRevealing" class="mt-row is-contact">
        <span class="mt-msg-av">
          <img
            v-if="getAvatarUrl(displayName)"
            :src="getAvatarUrl(displayName)"
            :class="{ 'is-chibi': isChibiAvatar(displayName) }"
            :alt="displayName"
            @error="markAvatarFailed(displayName)"
          />
          <span v-else>{{ contactInitial(displayName) }}</span>
        </span>
        <div class="mt-bubble is-typing">
          <svg class="mt-tail" viewBox="0 0 10 12" aria-hidden="true">
            <path d="M10 0C6.5 2.4 3.5 3.4 0 3.2c1.4 3.2 4.8 6.4 10 7.8Z" fill="currentColor" />
          </svg>
          <i></i><i></i><i></i>
        </div>
      </div>
    </MessageHistory>

    <div v-if="handheld && actionMessage" class="mt-local-mask" @click.self="dismissActions">
      <div role="dialog" aria-label="消息操作" class="mt-action-dock">
        <header>
          <strong>{{ msgSpeaker(actionMessage) }}</strong>
          <button type="button" aria-label="关闭" @click="dismissActions"><MomoIcon name="close" :size="18" /></button>
        </header>
        <form v-if="editingMessageId" @submit.prevent="commitEdit(actionMessage)">
          <textarea v-model="editDraft" rows="4" aria-label="编辑消息" />
          <div class="mt-action-keys">
            <button type="button" @click="cancelEdit">取消</button>
            <button type="submit" class="is-primary">保存</button>
          </div>
        </form>
        <template v-else>
          <p>{{ actionMessage.text || '图片' }}</p>
          <template v-if="riskyAction">
            <b>{{ riskyAction === 'delete' ? '删除这条及之后的全部消息？' : '清除后续消息并重新生成回复？' }}</b>
            <div class="mt-action-keys">
              <button type="button" @click="riskyAction = ''">取消</button>
              <button v-if="riskyAction === 'delete'" type="button" class="is-danger" @click="deleteFrom(actionMessage)">确认删除</button>
              <button v-else type="button" class="is-primary" @click="rerollFrom(actionMessage)">重新生成</button>
            </div>
          </template>
          <div v-else class="mt-action-keys">
            <button type="button" @click="startEdit(actionMessage)"><MomoIcon name="edit" :size="15" />编辑</button>
            <button v-if="actionMessage.sender === 'user'" :disabled="isGenerating" type="button" @click="riskyAction = 'reroll'">
              <MomoIcon name="reroll" :size="15" />重写回复
            </button>
            <button v-if="canRerollImage(actionMessage)" type="button" @click="rerollImage(actionMessage)">重绘图片</button>
            <button v-if="canToggleImagePrompt(actionMessage)" type="button" @click="toggleImageHidden(actionMessage)">
              {{ actionMessage.imageHiddenFromPrompt ? '恢复发给 AI' : '不发给 AI' }}
            </button>
            <button class="is-danger" type="button" :disabled="isGenerating" @click="riskyAction = 'delete'">
              <MomoIcon name="trash" :size="15" />删除
            </button>
          </div>
        </template>
      </div>
    </div>
    <div v-if="handheld && viewingPhoto" class="mt-local-mask mt-preview-light" @click.self="viewingPhoto = null">
      <div :class="{ 'is-full': fullPhoto }"><img :src="getImageUrl(viewingPhoto)" alt="聊天图片" /></div>
      <footer>
        <button type="button" @click="viewingPhoto = null">返回</button>
        <button type="button" @click="fullPhoto = !fullPhoto">{{ fullPhoto ? '适应' : '放大' }}</button>
        <button type="button" @click="toggleActionMenu(viewingPhoto.id); viewingPhoto = null">操作</button>
      </footer>
    </div>
    <div v-if="errorText" class="mt-error">{{ errorText }}</div>

    <!-- 连发模式等待触发条 -->
    <div v-if="burstMode && pendingBurstCount > 0 && !isGenerating" class="mt-burst-bar">
      <span>已连发 {{ pendingBurstCount }} 条消息，可继续输入或呼叫对方回复</span>
      <button type="button" class="mt-burst-trigger" @click="triggerReplyNow">等待对方回复</button>
    </div>

    <!-- 底部输入区 -->
    <form class="mt-composer" @submit.prevent="handleSend">
      <!-- 表情包面板 -->
      <div v-if="showStickerPanel" class="mt-sticker-pop">
        <div class="mt-sticker-head">
          <label class="mt-sticker-toggle">
            <input v-model="stickerTextOnly" type="checkbox" />
            <span>非多模态模式（发送文字描述）</span>
          </label>
          <button type="button" class="mt-mini-x" @click="showStickerPanel = false">
            <MomoIcon name="close" :size="13" />
          </button>
        </div>
        <div class="mt-sticker-grid">
          <button
            v-for="s in stickers"
            :key="s.id"
            type="button"
            class="mt-sticker-item"
            :title="s.name"
            @click="sendSticker(s)"
          >
            <img :src="s.url" :alt="s.name" loading="lazy" />
          </button>
          <div v-if="isLoadingStickers" class="mt-sticker-empty">加载表情包中…</div>
          <div v-else-if="stickers.length === 0" class="mt-sticker-empty">暂无表情包</div>
        </div>
      </div>

      <!-- 待发图片预览 -->
      <div v-if="pendingFiles.length > 0" class="mt-attach-strip">
        <div v-for="(item, idx) in pendingFiles" :key="item.previewUrl" class="mt-attach-chip">
          <img :src="item.previewUrl" :alt="item.file.name" />
          <button type="button" @click="removePendingFile(idx)">
            <MomoIcon name="close" :size="11" />
          </button>
        </div>
      </div>

      <div class="mt-composer-row">
        <button
          type="button"
          class="mt-tool-btn"
          title="发送图片"
          :disabled="isDissolved || isGenerating"
          @click="fileInputRef?.click()"
        >
          <MomoIcon name="image" :size="17" />
          <span v-if="handheld">图片</span>
        </button>
        <button
          type="button"
          class="mt-tool-btn"
          :class="{ active: showStickerPanel }"
          title="表情包"
          :disabled="isDissolved || isGenerating"
          @click="toggleStickerPanel"
        >
          <MomoIcon name="sticker" :size="17" />
          <span v-if="handheld">表情</span>
        </button>
        <textarea
          ref="inputRef"
          v-model="draft"
          rows="1"
          :disabled="isDissolved || isGenerating"
          :placeholder="isDissolved ? '群聊已解散' : handheld ? (burstMode ? '连续发送…' : '输入消息…') :
            burstMode ? '连发模式：回车直接上屏…' : '输入消息，回车发送…'"
          :enterkeyhint="handheld ? 'enter' : undefined"
          @focus="focusComposer"
          @keydown="onKeydown"
          @paste="onPaste"
        ></textarea>
        <button
          type="submit"
          class="mt-send-btn"
          title="发送"
          :disabled="!canSend"
        >
          <span v-if="handheld">发送</span>
          <MomoIcon v-else name="send" :size="16" />
        </button>
      </div>
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        multiple
        class="mt-hidden-file"
        @change="onFilePicked"
      />
    </form>
  </section>
</template>

<script setup lang="ts">
import { useHandset } from '../../components/handset';
import { computed, h, nextTick, onUnmounted, ref, shallowRef, triggerRef, useId, watch, type FunctionalComponent } from 'vue';
import type { MomoContact, MomoInvitationEvent, MomoMessage } from '../types';
import type { MomoCatalogView } from '../store/invitationStore';
import { captureHostChatGuard } from '../../../../../state/host-context';
import { backstreetService } from '../../phone/backstreetService';
import { makeId } from '../../phone/text';
import { loadMomoTalkPreferences } from '../store/invitationStore';
import {
  deleteIndexedImage,
  getIndexedImageObjectUrl,
  isIndexedImageRef,
  makeIndexedImageRef,
  revokeIndexedImageObjectUrl,
  saveIndexedImageBlob,
} from '../../../shared/indexedImageStore';
import { contactInitial } from '../composables/useMomoAvatars';
import MomoIcon from './MomoIcon.vue';
import ContactPrint from './ContactPrint.vue';
import LetterCoast from './LetterCoast.vue';

const props = withDefaults(
  defineProps<{
    contactId: string;
    initialDraft?: string;
    contact: MomoContact | null;
    allPrivateContacts: MomoContact[];
    characterData: any;
    invitations: MomoCatalogView;
    showBack: boolean;
    playerAvatarUrl: string;
    isPlayerChibiAvatar?: boolean;
    markPlayerAvatarFailed?: () => void;
    getAvatarUrl: (name: string) => string;
    isChibiAvatar: (name: string) => boolean;
    markAvatarFailed: (name: string) => void;
  }>(),
  {
    isPlayerChibiAvatar: true,
  },
);

const emit = defineEmits<{
  (event: 'saveDraft', contact: string, text: string): void;
  (event: 'back'): void;
  (event: 'openInvitation', eventId: string): void;
  (event: 'acceptInvitation', target: MomoInvitationEvent): void;
}>();

interface StickerItem {
  id: string;
  name: string;
  url: string;
  description: string;
}

const STICKER_BASE = 'https://img.vinsimage.org/性斗学园/表情包/';
const STICKER_STORAGE_KEY = 'fatria-backstreet-sticker-hidden-from-prompt-v1';

const chatHdrGradId = `mt-chdr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const chatHdrDotId = `mt-cdot-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

const messages = shallowRef<MomoMessage[]>([]);
const visibleLimit = ref(40);
const { handheld } = useHandset();
const draft = ref(props.initialDraft || '');
const showInvites = ref(false);
const viewingPhoto = shallowRef<MomoMessage | null>(null);
const fullPhoto = ref(false);
const riskyAction = ref<''|'delete'|'reroll'>('');
const isGenerating = ref(false);
const isRevealing = ref(false);
const burstMode = ref(false);
const pendingBurstCount = ref(0);
const errorText = ref('');
const activeActionId = ref('');
const editingMessageId = ref('');
const editDraft = ref('');
const showGroupManager = ref(false);
const selectedInviteMember = ref('');
const showStickerPanel = ref(false);
const stickers = ref<StickerItem[]>([]);
const isLoadingStickers = ref(false);
const stickerTextOnly = ref(window.localStorage?.getItem(STICKER_STORAGE_KEY) === '1');
const pendingFiles = ref<Array<{ file: File; previewUrl: string }>>([]);
const imageUrls = shallowRef(new Map<string, string>());
const visibleImageRefs = new Set<string>();
const pendingImageRefs = new Set<string>();
const listRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLTextAreaElement | null>(null);
// 由消息容器追踪插槽依赖，输入草稿时只更新编辑区。
const MessageHistory: FunctionalComponent = (_, { slots }) =>
  h('div', { ref: listRef, class: 'mt-messages' }, slots.default?.());
const actionMessage = computed(() => activeActionId.value ? messages.value.find(msg => msg.id === activeActionId.value) : null);
const nativeComposerSize = CSS.supports('field-sizing', 'content');
if (handheld.value) {
  watch(draft, value => emit('saveDraft', props.contactId, value), { flush: 'sync' });
  if (!nativeComposerSize) watch(draft, resizeComposer, { flush: 'post' });
}
function resizeComposer() {
  const input = inputRef.value;
  if (!input) return;
  input.style.height = 'auto';
  input.style.height = (input.scrollHeight + 2) + 'px';
}
function focusComposer() {
  if (!handheld.value) return;
  showStickerPanel.value = showGroupManager.value = showInvites.value = false;
  if (!nativeComposerSize) resizeComposer();
}
const fileInputRef = ref<HTMLInputElement | null>(null);
let revealTimer: number | null = null;
let finishReveal: (() => void) | undefined;
let threadRevision = 0;

function captureSendTarget() {
  const contact = props.contactId;
  const revision = threadRevision;
  const assertChat = captureHostChatGuard();
  const active = () => revision === threadRevision && contact === props.contactId;
  return {
    contact,
    active,
    check() {
      if (!active()) throw new Error('已切换联系人');
      assertChat();
    },
  };
}

type SendTarget = ReturnType<typeof captureSendTarget>;

const isGroup = computed(() => props.contact?.type === 'group');
const displayName = computed(() => props.contact?.name || props.contactId);
const members = computed(() => props.contact?.members || []);
const isDissolved = computed(() => Boolean(props.contact?.dissolved));
const statusText = computed(() => {
  if (isDissolved.value) return '已解散';
  if (isGroup.value) return members.value.join('、') || '群聊';
  return '在线';
});
const inviteChoices = computed(() => {
  const set = new Set(members.value);
  return props.allPrivateContacts.filter(c => !set.has(c.name));
});
const contactInvitations = computed(() => props.invitations.byCharacter.get(displayName.value)?.actionable || []);
const visibleMessages = computed(() => messages.value.slice(-visibleLimit.value));
const hasOlder = computed(() => messages.value.length > visibleMessages.value.length);
const canSend = computed(
  () =>
    !isGenerating.value &&
    !isDissolved.value &&
    Boolean(draft.value.trim() || pendingFiles.value.length > 0),
);

watch(stickerTextOnly, val => {
  try {
    window.localStorage?.setItem(STICKER_STORAGE_KEY, val ? '1' : '0');
  } catch {
    // ignore
  }
});

watch(
  () => props.contactId,
  () => {
    threadRevision++;
    isGenerating.value = false;
    clearRevealTimer();
    pendingBurstCount.value = 0;
    errorText.value = '';
    activeActionId.value = '';
    editingMessageId.value = '';
    showGroupManager.value = false;
    showStickerPanel.value = false;
    clearPendingFiles();
    void loadThread();
  },
  { immediate: true },
);

watch([visibleMessages, viewingPhoto], syncImageUrls);

onUnmounted(() => {
  threadRevision++;
  clearRevealTimer();
  clearPendingFiles();
  visibleImageRefs.clear();
  for (const url of imageUrls.value.values()) revokeIndexedImageObjectUrl(url);
  imageUrls.value.clear();
});

function clearRevealTimer() {
  if (revealTimer !== null) {
    window.clearTimeout(revealTimer);
    revealTimer = null;
  }
  isRevealing.value = false;
  finishReveal?.();
  finishReveal = undefined;
}

async function scrollToBottom() {
  await nextTick();
  const el = listRef.value;
  if (el) el.scrollTop = el.scrollHeight;
}

async function loadThread() {
  const contact = props.contactId;
  if (!contact) return;
  try {
    const loaded = await backstreetService.getMessages(contact);
    if (props.contactId !== contact) return;
    messages.value = loaded;
    await scrollToBottom();
  } catch (err) {
    if (props.contactId === contact) errorText.value = err instanceof Error ? err.message : '消息加载失败';
  }
}

function loadOlder() {
  const panel = handheld.value ? listRef.value : null;
  const previous = panel ? panel.scrollHeight - panel.scrollTop : 0;
  visibleLimit.value += 40;
  if (panel) void nextTick(() => { panel.scrollTop = panel.scrollHeight - previous; });
}

function shouldShowTime(index: number): boolean {
  const cur = visibleMessages.value[index];
  const prev = visibleMessages.value[index - 1];
  if (!cur) return false;
  if (!prev) return true;
  return cur.time !== prev.time || Math.abs(cur.createdAt - prev.createdAt) > 300_000;
}

function msgSpeaker(msg: MomoMessage): string {
  if (msg.sender === 'user') return '我';
  if (msg.sender === 'system') return '系统';
  return isGroup.value ? msg.speaker || '群成员' : displayName.value;
}

function isImageMessage(msg: MomoMessage): boolean {
  return msg.kind === 'image' || Boolean(msg.imageRef || msg.imagePrompt || msg.imageError);
}

function canRerollImage(msg: MomoMessage): boolean {
  return isImageMessage(msg) && msg.imageSource === 'novelai' && Boolean(msg.imagePrompt?.trim());
}

function canToggleImagePrompt(msg: MomoMessage): boolean {
  return msg.sender === 'user' && isImageMessage(msg) && Boolean(msg.imageRef?.trim());
}

function getImageUrl(msg: MomoMessage): string {
  const refKey = msg.imageRef?.trim();
  if (!refKey) return '';
  if (/^https?:\/\//i.test(refKey) || /^data:image\//i.test(refKey)) return refKey;
  return imageUrls.value.get(refKey) || '';
}

function openImage(msg: MomoMessage) {
  if (handheld.value) {
    fullPhoto.value = false;
    viewingPhoto.value = msg;
    return;
  }
  const url = getImageUrl(msg);
  if (url) window.open(url, '_blank', 'noopener,noreferrer');
}

async function syncImageUrls() {
  visibleImageRefs.clear();
  for (const message of visibleMessages.value) {
    const key = message.imageRef?.trim();
    if (isIndexedImageRef(key)) visibleImageRefs.add(key);
  }
  const preview = viewingPhoto.value?.imageRef?.trim();
  if (isIndexedImageRef(preview)) visibleImageRefs.add(preview);
  for (const [key, url] of imageUrls.value) {
    if (visibleImageRefs.has(key)) continue;
    revokeIndexedImageObjectUrl(url);
    imageUrls.value.delete(key);
  }

  const missing = [...visibleImageRefs].filter(key => !imageUrls.value.has(key) && !pendingImageRefs.has(key));
  if (!missing.length) return;
  await Promise.all(missing.map(async key => {
    pendingImageRefs.add(key);
    try {
      const url = await getIndexedImageObjectUrl(key);
      if (!url) return;
      if (visibleImageRefs.has(key)) imageUrls.value.set(key, url);
      else revokeIndexedImageObjectUrl(url);
    } catch (err) {
      if (visibleImageRefs.has(key)) errorText.value = err instanceof Error ? err.message : '图片加载失败';
    } finally {
      pendingImageRefs.delete(key);
    }
  }));
  triggerRef(imageUrls);
}

function toggleActionMenu(id: string) {
  if (editingMessageId.value === id) return;
  if (handheld.value) {
    showStickerPanel.value = showGroupManager.value = showInvites.value = false;
    riskyAction.value = '';
  }
  activeActionId.value = activeActionId.value === id ? '' : id;
}

function dismissActions() {
  activeActionId.value = '';
  riskyAction.value = '';
  cancelEdit();
}

function startEdit(msg: MomoMessage) {
  editingMessageId.value = msg.id;
  editDraft.value = msg.text;
}

function cancelEdit() {
  editingMessageId.value = '';
  editDraft.value = '';
}

async function commitEdit(msg: MomoMessage) {
  messages.value = await backstreetService.editMessageText(props.contactId, msg.id, editDraft.value);
  editingMessageId.value = '';
  activeActionId.value = '';
}

async function deleteFrom(msg: MomoMessage) {
  activeActionId.value = '';
  messages.value = await backstreetService.deleteMessage(props.contactId, msg.id);
}

async function rerollFrom(msg: MomoMessage) {
  if (isGenerating.value) return;
  const target = captureSendTarget();
  activeActionId.value = '';
  isGenerating.value = true;
  errorText.value = '';
  try {
    const head = await backstreetService.deleteMessagesAfter(target.contact, msg.id);
    target.check();
    messages.value = head;
    await scrollToBottom();
    await generateAndRevealReplies(target);
  } catch (err) {
    if (target.active()) errorText.value = err instanceof Error ? err.message : '重 roll 失败';
  } finally {
    if (target.active()) isGenerating.value = false;
  }
}

async function rerollImage(msg: MomoMessage) {
  if (isGenerating.value) return;
  const target = captureSendTarget();
  activeActionId.value = '';
  isGenerating.value = true;
  try {
    const next = await backstreetService.rerollImageMessage(target.contact, msg.id);
    target.check();
    messages.value = next;
  } catch (err) {
    if (target.active()) errorText.value = err instanceof Error ? err.message : '图片重 roll 失败';
  } finally {
    if (target.active()) isGenerating.value = false;
  }
}

async function toggleImageHidden(msg: MomoMessage) {
  activeActionId.value = '';
  messages.value = await backstreetService.setUserImagePromptHidden(
    props.contactId,
    msg.id,
    !msg.imageHiddenFromPrompt,
  );
}

function clearPendingFiles() {
  for (const item of pendingFiles.value) URL.revokeObjectURL(item.previewUrl);
  pendingFiles.value = [];
  if (fileInputRef.value) fileInputRef.value.value = '';
}

function removePendingFile(index: number) {
  const item = pendingFiles.value[index];
  if (item) URL.revokeObjectURL(item.previewUrl);
  pendingFiles.value = pendingFiles.value.filter((_, i) => i !== index);
}

function addFiles(files: File[]) {
  const imgs = files.filter(f => f.type.startsWith('image/')).slice(0, 2);
  if (imgs.length === 0) return;
  clearPendingFiles();
  pendingFiles.value = imgs.map(file => ({ file, previewUrl: URL.createObjectURL(file) }));
}

function onFilePicked(e: Event) {
  const input = e.target as HTMLInputElement;
  addFiles(Array.from(input.files || []));
}

function onPaste(e: ClipboardEvent) {
  const items = Array.from(e.clipboardData?.items || []);
  const files = items
    .filter(i => i.kind === 'file' && i.type.startsWith('image/'))
    .map(i => i.getAsFile())
    .filter((f): f is File => Boolean(f));
  if (files.length > 0) {
    e.preventDefault();
    addFiles(files);
  }
}

async function generateAndRevealReplies(target: SendTarget) {
  target.check();
  const beforeLen = messages.value.length;
  const replies = await backstreetService.generateContactReply(target.contact, props.characterData || {});
  target.check();
  const fullMessages = backstreetService.getMessagesSync(target.contact);
  const prefs = loadMomoTalkPreferences();

  if (!prefs.staggerReplyDisplay || replies.length <= 1 || fullMessages.length <= beforeLen + 1) {
    messages.value = fullMessages;
    await scrollToBottom();
    return;
  }

  // 逐条弹出节奏：先显示第 1 条，随后每 360ms 依次浮现后续气泡
  const baseList = fullMessages.slice(0, beforeLen);
  const newOnes = fullMessages.slice(beforeLen);
  let shown = 0;
  isRevealing.value = true;

  await new Promise<void>(resolve => {
    finishReveal = resolve;
    const step = () => {
      shown += 1;
      messages.value = [...baseList, ...newOnes.slice(0, shown)];
      void scrollToBottom();
      if (shown >= newOnes.length) {
        clearRevealTimer();
        return;
      }
      revealTimer = window.setTimeout(step, 360);
    };
    step();
  });
}

async function handleSend() {
  if (!canSend.value) return;
  const text = draft.value.trim();
  draft.value = '';
  await sendContent(text);
}

async function sendSticker(sticker: StickerItem) {
  if (isGenerating.value || isDissolved.value) return;
  await sendContent(stickerTextOnly.value ? `用户发送了一个表情包，表情包描述：${sticker.description}` : '', sticker);
}

async function sendContent(text: string, sticker?: StickerItem) {
  const target = captureSendTarget();
  const imageHiddenFromPrompt = sticker ? stickerTextOnly.value : undefined;
  const imageRefs: string[] = [];
  let appended = false;
  errorText.value = '';
  showStickerPanel.value = false;

  try {
    let files: File[];
    if (sticker) {
      const resp = await fetch(sticker.url, { cache: 'force-cache' });
      if (!resp.ok) throw new Error(`表情包图片读取失败：HTTP ${resp.status}`);
      const blob = await resp.blob();
      files = [new File([blob], `${sticker.id}.png`, { type: blob.type || 'image/png' })];
    } else {
      files = pendingFiles.value.map(item => item.file);
    }
    for (const file of files) {
      target.check();
      const refKey = makeIndexedImageRef(`backstreet-user:${target.contact}:${makeId(sticker ? 'sticker' : 'upload')}:${file.name}`);
      await saveIndexedImageBlob(refKey, file);
      imageRefs.push(refKey);
    }
    target.check();
    if (!sticker) clearPendingFiles();

    await backstreetService.appendUserMessage(target.contact, text, props.characterData || {}, { imageRefs, imageHiddenFromPrompt });
    appended = true;
    target.check();
    messages.value = backstreetService.getMessagesSync(target.contact);
    await scrollToBottom();
    target.check();

    if (burstMode.value) {
      pendingBurstCount.value += 1;
      return;
    }

    isGenerating.value = true;
    await scrollToBottom();
    await generateAndRevealReplies(target);
  } catch (err) {
    if (!appended) await Promise.all(imageRefs.map(refKey => deleteIndexedImage(refKey)));
    if (target.active()) {
      errorText.value = err instanceof Error ? err.message : sticker ? '表情包发送失败' : '发送失败';
      if (!sticker) await loadThread();
    }
  } finally {
    if (target.active()) {
      isGenerating.value = false;
      await scrollToBottom();
    }
  }
}

async function triggerReplyNow() {
  if (isGenerating.value) return;
  const target = captureSendTarget();
  pendingBurstCount.value = 0;
  isGenerating.value = true;
  errorText.value = '';
  await scrollToBottom();
  try {
    await generateAndRevealReplies(target);
  } catch (err) {
    if (target.active()) errorText.value = err instanceof Error ? err.message : '回复生成失败';
  } finally {
    if (target.active()) {
      isGenerating.value = false;
      await scrollToBottom();
    }
  }
}

function onKeydown(e: KeyboardEvent) {
  if (handheld.value) return;
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    void handleSend();
  }
}

async function toggleStickerPanel() {
  showStickerPanel.value = !showStickerPanel.value;
  if (showStickerPanel.value && stickers.value.length === 0 && !isLoadingStickers.value) {
    isLoadingStickers.value = true;
    try {
      const resp = await fetch(`${STICKER_BASE}manifest.json`);
      if (resp.ok) {
        const json = (await resp.json()) as { baseUrl?: string; stickers?: any[] };
        const base = String(json.baseUrl || STICKER_BASE).replace(/\/+$/, '');
        stickers.value = (json.stickers || [])
          .map((item, idx) => {
            const src = String(item.url || item.file || '').trim();
            const url = /^https?:\/\//i.test(src) ? src : `${base}/${encodeURIComponent(src.replace(/^\/+/, ''))}`;
            const name = String(item.name || item.id || `表情${idx + 1}`);
            return src ? { id: String(item.id || idx), name, url, description: String(item.description || name) } : null;
          })
          .filter((x): x is StickerItem => Boolean(x));
      }
    } catch {
      stickers.value = [];
    } finally {
      isLoadingStickers.value = false;
    }
  }
}

async function handleInviteMember() {
  if (!selectedInviteMember.value) return;
  messages.value = await backstreetService.addGroupMembers(
    props.contactId,
    [selectedInviteMember.value],
    props.characterData || {},
  );
  selectedInviteMember.value = '';
  await scrollToBottom();
}

async function handleRemoveMember(member: string) {
  messages.value = await backstreetService.removeGroupMember(props.contactId, member, props.characterData || {});
  await scrollToBottom();
}

async function handleDissolveGroup() {
  if (!window.confirm(`确认解散群聊「${displayName.value}」？`)) return;
  await backstreetService.dissolveGroup(props.contactId, props.characterData || {});
  showGroupManager.value = false;
  emit('back');
}
</script>

<style scoped>
.mt-chat {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--mt-bg);
}
.mt-chat-head {
  position: relative;
  flex: none;
  overflow: hidden;
  background: var(--mt-hdr-b);
  color: #fff;
}
.mt-chat-head-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.mt-chat-head-inner {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
}
.mt-head-btn,
.mt-head-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 30px;
  padding: 0 8px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.mt-head-pill.active {
  background: #fff;
  color: var(--mt-pink-ink);
  border-color: #fff;
}
.mt-chat-peer {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1;
}
.mt-peer-av {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
  font-weight: 800;
  flex: none;
}
.mt-peer-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-peer-av img.is-chibi {
  object-fit: cover;
  object-position: 50% 8%;
  transform: scale(1.52);
  transform-origin: 50% 7%;
}
.mt-peer-copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.mt-peer-copy strong {
  font-size: 13.5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-peer-copy small {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  opacity: 0.92;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-online-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7effbe;
}
.mt-peer-copy small.is-dissolved .mt-online-dot {
  background: #ffd1d9;
}
.mt-head-tools {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: none;
}
.mt-group-drawer {
  flex: none;
  padding: 9px 11px;
  background: var(--mt-surface);
  border-bottom: 1px solid var(--mt-line);
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12px;
}
.mt-drawer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--mt-ink);
}
.mt-member-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.mt-member-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 11px;
  font-weight: 700;
}
.mt-member-chip button {
  border: 0;
  background: transparent;
  color: inherit;
  padding: 0;
  cursor: pointer;
}
.mt-invite-row {
  display: flex;
  gap: 6px;
}
.mt-invite-row select {
  flex: 1;
  height: 28px;
  border-radius: 8px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-ink);
  padding: 0 6px;
  font-size: 12px;
}
.mt-small-pink {
  height: 28px;
  padding: 0 10px;
  border: 0;
  border-radius: 8px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}
.mt-drawer-foot {
  display: flex;
  justify-content: flex-end;
}
.mt-danger-btn {
  height: 26px;
  padding: 0 10px;
  border: 1px solid rgba(220, 62, 92, 0.35);
  border-radius: 7px;
  background: rgba(220, 62, 92, 0.08);
  color: #d63c5e;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.mt-inline-invite-strip {
  flex: none;
  padding: 6px 10px;
  background: var(--mt-pink-tint);
  border-bottom: 1px solid var(--mt-pink-line);
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mt-inline-ticket {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 8px;
}
.mt-inline-ticket-main {
  min-width: 0;
  flex: 1 1 150px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}
.mt-inline-pill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  flex: none;
}
.mt-inline-ticket-main strong {
  font-size: 12px;
  color: var(--mt-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-inline-ticket-ops {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
}
.mt-inline-view {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 25px;
  padding: 0 8px;
  border: 1px solid var(--mt-pink-line);
  border-radius: 999px;
  background: var(--mt-surface);
  color: var(--mt-pink-ink);
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}
.mt-inline-go {
  flex: none;
  height: 25px;
  padding: 0 9px;
  border: 0;
  border-radius: 999px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  cursor: pointer;
}
.mt-messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.mt-load-older {
  align-self: center;
  padding: 4px 12px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 11px;
  cursor: pointer;
}
.mt-time-sep {
  text-align: center;
}
.mt-time-sep span {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  font-size: 10.5px;
}
.mt-row {
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 10px;
}
.mt-row.is-user {
  justify-content: flex-end;
}
.mt-row.is-system {
  justify-content: center;
}
.mt-msg-av {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-size: 15px;
  font-weight: 800;
  flex: none;
  border: 1.5px solid var(--mt-pink-line);
}
.mt-msg-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-msg-av img.is-chibi {
  object-fit: cover;
  object-position: 50% 10%;
  transform: scale(1.44);
  transform-origin: 50% 10%;
}
.mt-bubble {
  position: relative;
  max-width: 78%;
  padding: 10px 14px;
  border-radius: 5px 16px 16px 16px;
  background: var(--mt-bubble-other);
  color: var(--mt-bubble-other-ink);
  font-size: 14px;
  line-height: 1.55;
  word-break: break-word;
  cursor: pointer;
}
.mt-row.is-user .mt-bubble {
  border-radius: 16px 5px 16px 16px;
  background: var(--mt-bubble-user);
  color: #fff;
}
.mt-row.is-system .mt-bubble {
  max-width: 90%;
  border-radius: 999px;
  padding: 4px 12px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  font-size: 11px;
}
.mt-tail {
  position: absolute;
  top: 3px;
  left: -8px;
  width: 9px;
  height: 11px;
  color: var(--mt-bubble-other);
  pointer-events: none;
}
.mt-row.is-user .mt-tail {
  left: auto;
  right: -8px;
  transform: scaleX(-1);
  color: var(--mt-bubble-user-tail);
}
.mt-row.is-system .mt-tail {
  display: none;
}
.mt-speaker {
  font-size: 10.5px;
  font-weight: 700;
  opacity: 0.85;
  margin-bottom: 2px;
}
.mt-text {
  white-space: pre-wrap;
}
.mt-bubble-ops {
  position: absolute;
  top: -30px;
  left: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 3px 5px;
  border-radius: 9px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);
}
.mt-row.is-user .mt-bubble-ops {
  left: auto;
  right: 0;
}
.mt-bubble-ops button {
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--mt-ink);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.mt-bubble-ops button:hover {
  background: var(--mt-surface-alt);
}
.mt-bubble-ops button.is-del {
  color: #df3c62;
}
.mt-inline-editor {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 180px;
}
.mt-inline-editor textarea {
  width: 100%;
  box-sizing: border-box;
  border-radius: 7px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: rgba(0, 0, 0, 0.18);
  color: inherit;
  padding: 5px 7px;
  font: inherit;
  resize: vertical;
}
.mt-inline-editor-ops {
  display: flex;
  justify-content: flex-end;
  gap: 5px;
}
.mt-inline-editor-ops button {
  height: 24px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.22);
  color: inherit;
  font-size: 11px;
  cursor: pointer;
}
.mt-inline-editor-ops button.is-save {
  background: #fff;
  color: var(--mt-pink-ink);
  font-weight: 800;
}
.mt-img-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mt-img-btn {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}
.mt-img-btn img {
  display: block;
  max-width: 180px;
  max-height: 220px;
  border-radius: 9px;
}
.mt-img-hint,
.mt-img-load,
.mt-img-err {
  font-size: 10.5px;
  opacity: 0.82;
}
.mt-bubble.is-typing {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 10px 14px;
}
.mt-bubble.is-typing i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.7;
  animation: mt-dot 1.1s infinite ease-in-out;
}
.mt-bubble.is-typing i:nth-child(3) {
  animation-delay: 0.18s;
}
.mt-bubble.is-typing i:nth-child(4) {
  animation-delay: 0.36s;
}
@keyframes mt-dot {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.45;
  }
  40% {
    transform: translateY(-3px);
    opacity: 1;
  }
}
.mt-chat-empty {
  position: relative;
  isolation: isolate;
  width: 100%;
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  color: var(--mt-muted);
  font-size: 12px;
}
.mt-chat-empty .mt-correspondent {
  position: relative;
  display: grid;
  place-items: center;
  width: 76px;
  height: 78px;
  background: var(--mt-pink-soft);
  border: 2px solid var(--mt-surface);
  border-radius: 6px;
  overflow: hidden;
  transform: rotate(-6deg);
  box-shadow: 0 0 0 2px var(--mt-pink-line), 0 8px var(--mt-pink-soft);
  margin-bottom: 12px;
  color: var(--mt-pink-ink);
  font-size: 22px;
  font-weight: 800;
}
.mt-chat-empty strong { color: var(--mt-ink); font-size: 18px; }
.mt-chat-empty .letter-coast {
  position: static;
  width: min(90%, 320px);
  max-height: 16dvh;
}
.mt-error {
  flex: none;
  padding: 6px 11px;
  background: rgba(220, 56, 90, 0.12);
  color: #d9355c;
  font-size: 11.5px;
}
.mt-burst-bar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  background: var(--mt-pink-tint);
  border-top: 1px solid var(--mt-pink-line);
  font-size: 11.5px;
  color: var(--mt-pink-ink);
}
.mt-burst-trigger {
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}
.mt-composer {
  position: relative;
  flex: none;
  padding: 8px 9px;
  border-top: 1px solid var(--mt-line);
  background: var(--mt-surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mt-composer-row {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}
.mt-tool-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  display: grid;
  place-items: center;
  flex: none;
  cursor: pointer;
}
.mt-tool-btn.active {
  border-color: var(--mt-pink-deep);
  color: var(--mt-pink-ink);
  background: var(--mt-pink-soft);
}
.mt-composer-row textarea {
  flex: 1;
  min-width: 0;
  min-height: 38px;
  max-height: 92px;
  padding: 8px 12px;
  border-radius: 11px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  color: var(--mt-ink);
  font: inherit;
  font-size: 13.5px;
  resize: none;
  outline: none;
}
.mt-composer-row textarea[enterkeyhint="enter"] {
  field-sizing: content;
}
.mt-composer-row textarea:focus {
  border-color: var(--mt-pink-deep);
}
.mt-send-btn {
  width: 36px;
  height: 34px;
  border: 0;
  border-radius: 10px;
  background: var(--mt-pink-deep);
  color: #fff;
  display: grid;
  place-items: center;
  flex: none;
  cursor: pointer;
}
.mt-send-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}
.mt-hidden-file {
  display: none;
}
.mt-attach-strip {
  display: flex;
  gap: 6px;
}
.mt-attach-chip {
  position: relative;
  width: 46px;
  height: 46px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--mt-pink-line);
}
.mt-attach-chip img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.mt-attach-chip button {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 16px;
  height: 16px;
  border: 0;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  display: grid;
  place-items: center;
  padding: 0;
  cursor: pointer;
}
.mt-sticker-pop {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: calc(100% + 6px);
  max-height: 220px;
  border-radius: 12px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-surface);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  z-index: 12;
}
.mt-sticker-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border-bottom: 1px solid var(--mt-line);
  font-size: 11px;
  color: var(--mt-muted);
}
.mt-sticker-toggle {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.mt-mini-x {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  background: var(--mt-surface-alt);
  color: var(--mt-muted);
  display: grid;
  place-items: center;
  cursor: pointer;
}
.mt-sticker-grid {
  padding: 8px;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(54px, 1fr));
  gap: 6px;
}
.mt-sticker-item {
  aspect-ratio: 1;
  padding: 3px;
  border-radius: 8px;
  border: 1px solid transparent;
  background: var(--mt-surface-alt);
  cursor: pointer;
}
.mt-sticker-item:hover {
  border-color: var(--mt-pink-deep);
}
.mt-sticker-item img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.mt-sticker-empty {
  grid-column: 1 / -1;
  padding: 20px;
  text-align: center;
  color: var(--mt-muted);
  font-size: 12px;
}
</style>
