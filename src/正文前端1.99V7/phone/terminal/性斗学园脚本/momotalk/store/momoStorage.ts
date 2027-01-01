import type {
  MomoChatStorageV1,
  MomoContact,
  MomoGroup,
  MomoMessage,
  MomoThreadData,
} from '../types';
import {
  captureHostChatGuard,
  getHostChatId,
  getHostSillyTavernContext,
  readHostChatMetadata,
  writeHostChatMetadataField,
} from '../../../../../state/host-context';
import { clipText, formatTimestampedLines, makeId, normalizeName, safeStorageSegment, safeString, uniqueStrings } from '../../phone/text';
import { parseJsonBlock } from '../../phone/xmlToolCall';
import type { PhoneMemoryHit, PhoneMemoryQuery, WorldbookEntry } from '../../phone/types';

export const MOMOTALK_CHAT_METADATA_KEY = 'amami_momotalk_v1';
const LEGACY_GROUPS_METADATA_KEY = 'fatria_backstreet_groups_v1';
const MAX_HEAD_MESSAGES = 80;
const MAX_ARCHIVE_MESSAGES_PER_CONTACT = 160;
const LEGACY_PHONE_WORLD_PREFIX = '后街-';

export const MOMOTALK_STORE_UPDATED_EVENT = 'amami-momotalk-store-updated';

function createEmptyStorage(): MomoChatStorageV1 {
  return {
    version: 1,
    contacts: {},
    groups: {},
    threads: {},
    archives: {},
  };
}

function normalizeMessage(value: Partial<MomoMessage> | null | undefined): MomoMessage | null {
  if (!value || typeof value !== 'object') return null;
  const text = safeString(value.text);
  const imageRef = safeString(value.imageRef);
  const imagePrompt = safeString(value.imagePrompt);
  const imageError = safeString(value.imageError);
  const kind: MomoMessage['kind'] =
    value.kind === 'image' || imageRef || imagePrompt || imageError ? 'image' : 'text';
  if (!text && kind !== 'image') return null;
  if (kind === 'image' && !text && !imageRef && !imagePrompt && !imageError) return null;
  const sender: MomoMessage['sender'] =
    value.sender === 'contact' || value.sender === 'system' || value.sender === 'user' ? value.sender : 'contact';
  const speaker = safeString(value.speaker);
  const date = safeString(value.date);
  const time = safeString(value.time) || '--:--';
  return {
    id: safeString(value.id) || `${sender}::${speaker}::${date}::${time}::${text}::${imageRef || imagePrompt}`,
    sender,
    kind,
    speaker: speaker || undefined,
    date: date || undefined,
    time,
    text,
    imageRef: imageRef || undefined,
    imagePrompt: imagePrompt || undefined,
    imageNegativePrompt: safeString(value.imageNegativePrompt) || undefined,
    imageSource: value.imageSource === 'novelai' || value.imageSource === 'user' ? value.imageSource : undefined,
    imageHiddenFromPrompt: Boolean(value.imageHiddenFromPrompt) || undefined,
    imageError: imageError || undefined,
    createdAt: Number(value.createdAt || 0),
  };
}

function sameMessage(previous: MomoMessage, next: MomoMessage): boolean {
  return previous === next ||
    (Object.keys(next) as (keyof MomoMessage)[]).every(key => Object.is(previous[key], next[key]));
}

function normalizeStringArray(value: unknown, maxItems = 24): string[] {
  if (!Array.isArray(value)) return [];
  return uniqueStrings(value.map(item => safeString(item)).filter(Boolean)).slice(0, maxItems);
}

function normalizeThread(contact: string, value: Partial<MomoThreadData> | null | undefined): MomoThreadData {
  const kind = value?.kind === 'group' ? 'group' : 'private';
  const members = normalizeStringArray(value?.members, 24);
  const messages = Array.isArray(value?.messages)
    ? value.messages.map(normalizeMessage).filter((m): m is MomoMessage => Boolean(m))
    : [];
  return {
    contact,
    kind,
    groupName: kind === 'group' ? safeString(value?.groupName) : undefined,
    members,
    dissolved: kind === 'group' ? Boolean(value?.dissolved) : undefined,
    dissolvedAt: kind === 'group' ? Number(value?.dissolvedAt || 0) || undefined : undefined,
    updatedAt: Number(value?.updatedAt || Date.now()),
    messages,
  };
}

export function isMomoPromptMessageVisible(message: Partial<MomoMessage>): boolean {
  if (safeString(message.text)) return true;
  if (message.sender === 'user' && message.imageHiddenFromPrompt) return false;
  return message.kind === 'image' || Boolean(message.imageRef || message.imagePrompt || message.imageError);
}

export function isPromptVisibleUserImageMessage(message: Partial<MomoMessage>): boolean {
  return message.sender === 'user' && Boolean(safeString(message.imageRef)) && !message.imageHiddenFromPrompt;
}

function limitUserImages(messages: MomoMessage[], limit?: number): MomoMessage[] {
  if (limit === undefined) return messages;
  let visible = 0;
  let next = messages;
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (!isPromptVisibleUserImageMessage(message) || ++visible <= limit) continue;
    if (next === messages) next = messages.slice();
    next[i] = { ...message, imageHiddenFromPrompt: true };
  }
  return next;
}

function applyGroupMetadata(thread: MomoThreadData, group: MomoGroup): MomoThreadData {
  return {
    ...thread,
    kind: 'group',
    groupName: thread.groupName || group.name,
    members: thread.members?.length ? thread.members : group.members,
    dissolved: Boolean(thread.dissolved || group.dissolved),
  };
}


function getMessageDisplayText(message: Partial<MomoMessage> | undefined): string {
  if (!message) return '';
  const text = safeString(message.text);
  if (message.kind !== 'image' && !message.imageRef && !message.imagePrompt && !message.imageError) return text;
  if (message.imageError) return `【图片生成失败】${text || message.imageError}`;
  if (message.imageSource === 'user') return `【图片】${text || '发送了一张图片'}`;
  return `【图片】${text || '插图'}`;
}

function normalizeStorage(raw: unknown): MomoChatStorageV1 {
  const base = createEmptyStorage();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<MomoChatStorageV1>;
  if (typeof src.migratedLegacyWorldbook === 'string' && src.migratedLegacyWorldbook) {
    base.migratedLegacyWorldbook = src.migratedLegacyWorldbook;
  }
  if (src.contacts && typeof src.contacts === 'object') {
    for (const [id, c] of Object.entries(src.contacts)) {
      const name = safeString(c?.name) || safeString(id);
      if (!name) continue;
      base.contacts[name] = {
        name,
        lastMessage: safeString(c?.lastMessage),
        lastTime: safeString(c?.lastTime),
        updatedAt: Number(c?.updatedAt || 0),
        unreadCount: Number(c?.unreadCount || 0) || undefined,
        pinned: Boolean(c?.pinned) || undefined,
      };
    }
  }
  if (src.groups && typeof src.groups === 'object') {
    for (const [id, g] of Object.entries(src.groups)) {
      const gid = safeString(g?.id) || safeString(id);
      const name = safeString(g?.name);
      const members = normalizeStringArray(g?.members, 24);
      if (!gid || !name || members.length === 0) continue;
      base.groups[gid] = {
        id: gid,
        name,
        members,
        dissolved: Boolean(g?.dissolved),
        dissolvedAt: Number(g?.dissolvedAt || 0) || undefined,
        lastMessage: safeString(g?.lastMessage),
        lastTime: safeString(g?.lastTime),
        updatedAt: Number(g?.updatedAt || 0),
      };
    }
  }
  if (src.threads && typeof src.threads === 'object') {
    for (const [id, thread] of Object.entries(src.threads)) {
      const key = safeString(thread?.contact) || safeString(id);
      if (!key) continue;
      base.threads[key] = normalizeThread(key, thread);
    }
  }
  if (src.archives && typeof src.archives === 'object') {
    for (const [id, list] of Object.entries(src.archives)) {
      if (!Array.isArray(list)) continue;
      const msgs = list.map(normalizeMessage).filter((m): m is MomoMessage => Boolean(m));
      if (msgs.length > 0) base.archives[id] = msgs.slice(-MAX_ARCHIVE_MESSAGES_PER_CONTACT);
    }
  }
  return base;
}

function getHostWindow(): any {
  if (typeof window === 'undefined') return globalThis as any;
  const current = window as any;
  try {
    if (current.parent && current.parent !== current && current.parent.document) return current.parent;
  } catch {
    // ignore cross-frame boundary
  }
  return current;
}

function getLocalKnownWorldbookNames(): string[] {
  const host = getHostWindow();
  const doc = host?.document || (typeof document !== 'undefined' ? document : null);
  const result = new Set<string>();
  const helper = host.getWorldbookNames || (globalThis as any).getWorldbookNames;
  if (typeof helper === 'function') {
    try {
      const names = helper();
      if (Array.isArray(names)) names.forEach(n => result.add(safeString(n)));
    } catch {
      // ignore helper error
    }
  }
  for (const list of [host.world_names, host.worldNames]) {
    if (Array.isArray(list)) list.forEach(n => result.add(safeString(n)));
  }
  const select = doc?.querySelector?.('#world_editor_select') as HTMLSelectElement | null;
  if (select?.options) {
    Array.from(select.options).forEach(opt => {
      if (opt.text) result.add(safeString(opt.text));
    });
  }
  return Array.from(result).filter(Boolean);
}

function parseWrappedJson<T>(content: string, tag: string): T | null {
  const pattern = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = safeString(content).match(pattern);
  return parseJsonBlock<T>(match?.[1] || content);
}

async function readLegacyWorldbookEntriesSilently(worldName: string): Promise<WorldbookEntry[]> {
  // 绝不调用 updateWorldInfoList()，只用酒馆助手 getWorldbook 或单次 /api/worldinfo/get 读取已有世界书。
  const host = getHostWindow();
  const helperGetWorldbook = host.getWorldbook || (globalThis as any).getWorldbook;
  if (typeof helperGetWorldbook === 'function') {
    try {
      const entries = await helperGetWorldbook(worldName);
      if (Array.isArray(entries)) return entries as WorldbookEntry[];
    } catch {
      // fall through
    }
  }
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (typeof host.getRequestHeaders === 'function') {
      Object.assign(headers, host.getRequestHeaders() || {});
    }
    const response = await fetch('/api/worldinfo/get', {
      method: 'POST',
      headers,
      credentials: 'include',
      cache: 'no-store',
      body: JSON.stringify({ name: worldName }),
    });
    if (!response.ok) return [];
    const json = (await response.json().catch(() => null)) as any;
    const rawEntries = json?.entries ?? json?.data?.entries;
    if (Array.isArray(rawEntries)) return rawEntries;
    if (rawEntries && typeof rawEntries === 'object') return Object.values(rawEntries);
  } catch {
    // ignore migration network error
  }
  return [];
}

function stripChatFileExtension(value: string): string {
  return safeString(value).replace(/\.(?:jsonl?|js)$/i, '');
}

export function notifyStoreUpdated(reason: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(MOMOTALK_STORE_UPDATED_EVENT, { detail: { reason, at: Date.now() } }));
  } catch {
    // ignore
  }
}

export class MomoChatStore {
  private lastChatId = '';
  private memoryCache: MomoChatStorageV1 | null = null;
  private source: unknown;
  private migrationPromise: Promise<void> | null = null;
  private attemptedMigrationChats = new Set<string>();
  private headNames = new Set<string>();
  private groupThreads = new Map<string, MomoThreadData>();
  private visibleKinds = new Map<string, 'private' | 'group'>();
  private visibleCounts = { private: 0, group: 0 };
  private archiveSearch = new WeakMap<MomoMessage[], { name: string; text: string; excerpt?: string }>();
  private mergedThreads = new WeakMap<MomoThreadData, { archive: MomoMessage[]; thread: MomoThreadData }>();

  private indexThread(data: MomoChatStorageV1, id: string) {
    const thread = data.threads[id];
    const kind = data.groups[id] || thread?.kind === 'group' ? 'group' : 'private';
    const visible = thread?.messages.some(isMomoPromptMessageVisible) || data.archives[id]?.some(isMomoPromptMessageVisible);
    const old = this.visibleKinds.get(id);
    if (old && (!visible || old !== kind)) {
      this.visibleKinds.delete(id);
      this.visibleCounts[old]--;
    }
    if (visible && old !== kind) {
      this.visibleKinds.set(id, kind);
      this.visibleCounts[kind]++;
    }
  }

  private acceptStorage(data: MomoChatStorageV1) {
    this.headNames = new Set<string>();
    this.groupThreads.clear();
    this.visibleKinds.clear();
    this.visibleCounts = { private: 0, group: 0 };
    for (const id of new Set([...Object.keys(data.threads), ...Object.keys(data.groups)])) {
      const thread = data.threads[id];
      const group = data.groups[id];
      if (group) this.groupThreads.set(id, applyGroupMetadata(thread || normalizeThread(id, null), group));
      if (thread?.messages.length) this.headNames.add(id);
      this.indexThread(data, id);
    }
    this.memoryCache = data;
  }

  getHeadMessageCharacters(): ReadonlySet<string> {
    this.readRaw();
    return this.headNames;
  }

  hasHeadMessages(character: string): boolean {
    return this.getHeadMessageCharacters().has(character);
  }

  getPromptThreadCounts(): Readonly<{ private: number; group: number }> {
    this.readRaw();
    return this.visibleCounts;
  }

  private getCurrentChatKey(): string {
    const id = stripChatFileExtension(getHostChatId());
    if (id !== this.lastChatId) {
      this.lastChatId = id;
      this.memoryCache = null;
      this.migrationPromise = null;
    }
    return id;
  }

  private readRaw(): MomoChatStorageV1 {
    this.getCurrentChatKey();
    const meta = readHostChatMetadata();
    const stored = meta?.[MOMOTALK_CHAT_METADATA_KEY];
    if (this.memoryCache && stored === this.source) return this.memoryCache;
    this.source = stored;
    const normalized = normalizeStorage(stored);

    // 兼容合并旧 chatMetadata.fatria_backstreet_groups_v1
    const legacyGroups = meta?.[LEGACY_GROUPS_METADATA_KEY];
    if (legacyGroups && typeof legacyGroups === 'object') {
      const parsedGroups = normalizeStorage({ groups: legacyGroups }).groups;
      for (const [gid, group] of Object.entries(parsedGroups)) {
        if (!normalized.groups[gid]) normalized.groups[gid] = group;
      }
    }

    this.acceptStorage(normalized);
    return normalized;
  }

  private persist(data: MomoChatStorageV1, reason: string, immediate = false): void {
    this.source = this.memoryCache = data;
    writeHostChatMetadataField(MOMOTALK_CHAT_METADATA_KEY, data, immediate);
    notifyStoreUpdated(reason);
  }

  /**
   * 老存档静默一次性迁移：只检查本地内存世界书名单，绝不调用 /api/settings/get。
   */
  async ensureReady(): Promise<void> {
    const chatKey = this.getCurrentChatKey();
    const data = this.readRaw();
    if (this.migrationPromise) return this.migrationPromise;
    if (!chatKey || data.migratedLegacyWorldbook || this.attemptedMigrationChats.has(chatKey)) return;

    const hasExistingData =
      Object.keys(data.threads).length > 0 || Object.keys(data.contacts).length > 0 || Object.keys(data.groups).length > 0;
    if (hasExistingData) {
      this.attemptedMigrationChats.add(chatKey);
      return;
    }

    const pending = (async () => {
      const safeKey = safeStorageSegment(chatKey);
      if (!safeKey) return;
      const legacyName = `${LEGACY_PHONE_WORLD_PREFIX}${safeKey}`;
      const knownNames = getLocalKnownWorldbookNames();
      if (!knownNames.includes(legacyName)) return;

      const assertCurrentChat = captureHostChatGuard();
      const entries = await readLegacyWorldbookEntriesSilently(legacyName);
      if (!entries.length || this.getCurrentChatKey() !== chatKey || this.readRaw() !== data) return;
      assertCurrentChat();
      const migrated = { ...data, contacts: { ...data.contacts }, groups: { ...data.groups }, threads: { ...data.threads }, archives: { ...data.archives } };

      let importedCount = 0;
      for (const entry of entries) {
        const comment = safeString(entry.comment);
        const content = safeString(entry.content);
        if (comment === '[PHONE_META]') {
          const parsedMeta = parseWrappedJson<{ contacts?: any; groups?: any }>(content, 'phone_meta');
          if (parsedMeta) {
            const normalizedMeta = normalizeStorage({
              contacts: parsedMeta.contacts,
              groups: parsedMeta.groups,
            });
            Object.assign(migrated.contacts, normalizedMeta.contacts);
            Object.assign(migrated.groups, normalizedMeta.groups);
          }
          continue;
        }
        const threadMatch = comment.match(/BACKSTREET_(THREAD|ARCHIVE)::(.+?)::/);
        if (!threadMatch) continue;
        const [, entryKind, contactFromComment] = threadMatch;
        const parsed =
          parseWrappedJson<MomoThreadData>(content, 'backstreet_thread') ||
          parseWrappedJson<MomoThreadData>(content, 'backstreet_archive');
        const contact = safeString(parsed?.contact) || contactFromComment;
        if (!contact || !parsed) continue;
        const normalized = normalizeThread(contact, parsed);
        if (entryKind === 'ARCHIVE') {
          const existingArchive = migrated.archives[contact] ?? [];
          migrated.archives[contact] = [...existingArchive, ...normalized.messages].slice(-MAX_ARCHIVE_MESSAGES_PER_CONTACT);
        } else {
          migrated.threads[contact] = normalized;
          importedCount += normalized.messages.length;
        }
      }

      migrated.migratedLegacyWorldbook = legacyName;
      this.acceptStorage(migrated);
      if (importedCount > 0 || Object.keys(migrated.groups).length > 0 || Object.keys(migrated.archives).length > 0) {
        this.persist(migrated, '迁移旧后街记录');
        console.info(`[MomoTalk] 已无损迁入旧后街世界书「${legacyName}」共 ${importedCount} 条消息。`);
      }
    })();
    this.migrationPromise = pending;
    try {
      await pending;
      if (this.getCurrentChatKey() === chatKey && this.memoryCache === data) this.attemptedMigrationChats.add(chatKey);
    } finally {
      if (this.migrationPromise === pending) this.migrationPromise = null;
    }
  }

  getThreadSync(contact: string): MomoThreadData {
    const data = this.readRaw();
    return this.groupThreads.get(contact) || data.threads[contact] || normalizeThread(contact, null);
  }

  async getThread(contact: string): Promise<MomoThreadData> {
    await this.ensureReady();
    return this.getThreadSync(contact);
  }

  listRawThreadsSync(): MomoThreadData[] {
    const data = this.readRaw();
    const ids = uniqueStrings([...Object.keys(data.threads), ...Object.keys(data.groups)]);
    return ids.map(id => {
      const head = this.groupThreads.get(id) || data.threads[id];
      const archive = data.archives[id];
      if (!archive?.length) return head;
      const cached = this.mergedThreads.get(head);
      if (cached?.archive === archive) return cached.thread;
      const thread = { ...head, messages: [...archive, ...head.messages] };
      this.mergedThreads.set(head, { archive, thread });
      return thread;
    });
  }

  async listRawThreads(): Promise<MomoThreadData[]> {
    await this.ensureReady();
    return this.listRawThreadsSync();
  }

  private syncMetaFromThread(data: MomoChatStorageV1, thread: MomoThreadData): void {
    const last = thread.messages.at(-1);
    if (thread.kind === 'group') {
      const existing = data.groups[thread.contact];
      data.groups[thread.contact] = {
        id: thread.contact,
        name: safeString(thread.groupName) || safeString(existing?.name) || '群聊',
        members: normalizeStringArray(thread.members?.length ? thread.members : existing?.members, 24),
        dissolved: Boolean(thread.dissolved || existing?.dissolved),
        dissolvedAt: Number(thread.dissolvedAt || existing?.dissolvedAt || 0) || undefined,
        lastMessage: getMessageDisplayText(last),
        lastTime: safeString(last?.time),
        updatedAt: thread.updatedAt,
      };
    } else {
      const prev = data.contacts[thread.contact];
      data.contacts[thread.contact] = {
        name: thread.contact,
        lastMessage: getMessageDisplayText(last),
        lastTime: safeString(last?.time),
        updatedAt: thread.updatedAt,
        unreadCount: prev?.unreadCount,
        pinned: prev?.pinned,
      };
    }
  }

  private saveThread(
    thread: MomoThreadData,
    reason: string,
    options: { archive?: MomoMessage[]; dissolve?: boolean } = {},
  ): MomoThreadData {
    const current = this.readRaw();
    const id = thread.contact;
    const data = { ...current, threads: { ...current.threads, [id]: thread } };
    if (options.archive) data.archives = { ...data.archives, [id]: options.archive };
    if (thread.kind === 'group') data.groups = { ...data.groups };
    else data.contacts = { ...data.contacts };
    if (options.dissolve) {
      delete data.groups[id];
      this.groupThreads.delete(id);
    } else {
      this.syncMetaFromThread(data, thread);
      if (thread.kind === 'group') this.groupThreads.set(id, thread);
    }
    if (Boolean(thread.messages.length) !== this.headNames.has(id)) {
      this.headNames = new Set(this.headNames);
      if (thread.messages.length) this.headNames.add(id);
      else this.headNames.delete(id);
    }
    this.indexThread(data, id);
    this.persist(data, reason);
    return thread;
  }

  appendMessagesSync(contact: string, messages: MomoMessage[], imageLimit?: number): MomoThreadData {
    const thread = this.getThreadSync(contact);
    if (thread.kind === 'group' && thread.dissolved && messages.some(m => m.sender !== 'system')) {
      throw new Error('群聊已解散，不能继续发送消息');
    }
    const normalized = messages.map(normalizeMessage).filter((m): m is MomoMessage => Boolean(m));
    const head = normalized.length ? [...thread.messages, ...normalized] : thread.messages;
    let archive: MomoMessage[] | undefined;
    if (normalized.length && head.length > MAX_HEAD_MESSAGES) {
      const overflow = head.splice(0, head.length - MAX_HEAD_MESSAGES);
      archive = [...(this.readRaw().archives[contact] || []), ...overflow].slice(-MAX_ARCHIVE_MESSAGES_PER_CONTACT);
    }
    const next = limitUserImages(head, imageLimit);
    if (next === thread.messages) return thread;
    return this.saveThread({ ...thread, messages: next, updatedAt: Date.now() }, '追加消息', { archive });
  }

  async appendMessages(contact: string, messages: MomoMessage[]): Promise<MomoThreadData> {
    const assertCurrentChat = captureHostChatGuard();
    await this.ensureReady();
    assertCurrentChat();
    return this.appendMessagesSync(contact, messages);
  }

  editMessageText(contact: string, messageId: string, nextText: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    const idx = thread.messages.findIndex(m => m.id === messageId);
    if (idx < 0) return thread;
    const trimmed = safeString(nextText);
    if (trimmed === thread.messages[idx].text || (!trimmed && thread.messages[idx].kind !== 'image')) return thread;
    const messages = thread.messages.slice();
    messages[idx] = { ...messages[idx], text: trimmed };
    return this.saveThread({ ...thread, messages, updatedAt: Date.now() }, '编辑消息');
  }

  replaceMessage(contact: string, messageId: string, nextMessage: MomoMessage, imageLimit?: number): MomoThreadData {
    const thread = this.getThreadSync(contact);
    const idx = thread.messages.findIndex(m => m.id === messageId);
    if (idx < 0) return thread;
    const normalized = normalizeMessage(nextMessage);
    const messages = thread.messages.slice();
    messages[idx] = normalized || nextMessage;
    const next = limitUserImages(messages, imageLimit);
    if (normalized && next.every((message, i) => sameMessage(thread.messages[i], message))) return thread;
    return this.saveThread({ ...thread, messages: next, updatedAt: Date.now() }, '替换消息');
  }

  limitPromptImages(contact: string, limit: number): MomoThreadData {
    const thread = this.getThreadSync(contact);
    const messages = limitUserImages(thread.messages, limit);
    return messages === thread.messages ? thread : this.saveThread({ ...thread, messages, updatedAt: Date.now() }, '替换消息');
  }

  deleteMessage(contact: string, messageId: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    const idx = thread.messages.findIndex(m => m.id === messageId);
    if (idx < 0) return thread;
    return this.saveThread({ ...thread, messages: thread.messages.slice(0, idx), updatedAt: Date.now() }, '删除消息');
  }

  deleteMessagesAfter(contact: string, messageId: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    const idx = thread.messages.findIndex(m => m.id === messageId);
    if (idx < 0 || idx === thread.messages.length - 1) return thread;
    return this.saveThread({ ...thread, messages: thread.messages.slice(0, idx + 1), updatedAt: Date.now() }, '清理后续消息');
  }

  createGroup(name: string, members: string[]): MomoContact {
    const groupName = safeString(name);
    const groupMembers = normalizeStringArray(members, 24);
    if (!groupName) throw new Error('群聊名称不能为空');
    if (groupMembers.length < 2) throw new Error('至少选择 2 名群成员');

    const id = makeId('momo_group');
    const now = Date.now();
    this.saveThread({
      contact: id,
      kind: 'group',
      groupName,
      members: groupMembers,
      dissolved: false,
      updatedAt: now,
      messages: [],
    }, '创建群聊');
    return {
      id,
      name: groupName,
      lastMessage: '',
      lastTime: '',
      type: 'group',
      members: groupMembers,
    };
  }

  addGroupMembers(contact: string, members: string[], date: string, time: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    if (thread.kind !== 'group') throw new Error('只能在群聊中拉入成员');
    if (thread.dissolved) throw new Error('群聊已解散，不能拉入成员');
    const currentMembers = normalizeStringArray(thread.members, 24);
    const nextMembers = uniqueStrings([...currentMembers, ...normalizeStringArray(members, 24)]).slice(0, 24);
    const added = nextMembers.filter(m => !currentMembers.includes(m));
    if (added.length === 0) return thread;
    const notice: MomoMessage = {
      id: makeId('momo_grp_sys'),
      kind: 'text',
      sender: 'system',
      speaker: '群通知',
      date: safeString(date) || undefined,
      time: safeString(time) || '--:--',
      text: `<user>将${added.join('、')}拉入群聊。`,
      createdAt: Date.now(),
    };
    return this.saveThread({ ...thread, members: nextMembers, updatedAt: Date.now(), messages: [...thread.messages, notice] }, '拉入群成员');
  }

  removeGroupMember(contact: string, member: string, date: string, time: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    if (thread.kind !== 'group') throw new Error('只能在群聊中踢出成员');
    if (thread.dissolved) throw new Error('群聊已解散，不能踢出成员');
    const currentMembers = normalizeStringArray(thread.members, 24);
    const target = currentMembers.find(m => normalizeName(m) === normalizeName(member));
    if (!target) return thread;
    if (currentMembers.length <= 1) throw new Error('至少保留 1 名群成员，若不再使用请解散群聊');
    const notice: MomoMessage = {
      id: makeId('momo_grp_sys'),
      kind: 'text',
      sender: 'system',
      speaker: '群通知',
      date: safeString(date) || undefined,
      time: safeString(time) || '--:--',
      text: `<user>将${target}移出群聊。`,
      createdAt: Date.now(),
    };
    return this.saveThread({ ...thread, members: currentMembers.filter(m => m !== target), updatedAt: Date.now(), messages: [...thread.messages, notice] }, '移出群成员');
  }

  dissolveGroup(contact: string, date: string, time: string): MomoThreadData {
    const thread = this.getThreadSync(contact);
    if (thread.kind !== 'group') throw new Error('只能解散群聊');
    if (thread.dissolved) return thread;
    const now = Date.now();
    const notice: MomoMessage = {
      id: makeId('momo_grp_sys'),
      kind: 'text',
      sender: 'system',
      speaker: '群通知',
      date: safeString(date) || undefined,
      time: safeString(time) || '--:--',
      text: '<user>解散了群聊。',
      createdAt: Date.now(),
    };
    return this.saveThread({ ...thread, dissolved: true, dissolvedAt: now, updatedAt: now, messages: [...thread.messages, notice] }, '解散群聊', { dissolve: true });
  }

  listContactsSync(characterData: any): MomoContact[] {
    const data = this.readRaw();
    const relationSystem = characterData?.关系系统 || {};
    const presentNames = Array.isArray(relationSystem?.在场人物) ? relationSystem.在场人物 : [];
    const relationNames = Object.entries(relationSystem)
      .filter(([name, value]) => {
        if (name === '在场人物' || !value || typeof value !== 'object') return false;
        const relation = value as { 好感度?: unknown; 关系类型?: unknown };
        const affection = Number(relation.好感度 || 0);
        const type = safeString(relation.关系类型);
        return affection > 0 || (Boolean(type) && type !== '陌生人');
      })
      .map(([name]) => name);

    const names = uniqueStrings([
      ...Object.values(data.contacts).map(c => c.name),
      ...presentNames.map(safeString).filter(Boolean),
      ...relationNames,
    ]);

    const privateContacts: Array<MomoContact & { _updatedAt: number }> = names.map(name => {
      const meta = data.contacts[name];
      return {
        id: name,
        name,
        lastMessage: safeString(meta?.lastMessage),
        lastTime: safeString(meta?.lastTime),
        type: 'private',
        _updatedAt: Number(meta?.updatedAt || 0),
      };
    });

    privateContacts.sort((a, b) => b._updatedAt - a._updatedAt);

    const groups: MomoContact[] = Object.values(data.groups)
      .filter(g => !g.dissolved)
      .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))
      .map(g => ({
        id: g.id,
        name: g.name,
        lastMessage: safeString(g.lastMessage),
        lastTime: safeString(g.lastTime),
        type: 'group',
        members: normalizeStringArray(g.members, 24),
        dissolved: Boolean(g.dissolved),
      }));

    return [
      ...groups,
      ...privateContacts.map(({ _updatedAt: _, ...contact }) => contact),
    ];
  }

  async listContacts(characterData: any): Promise<MomoContact[]> {
    await this.ensureReady();
    return this.listContactsSync(characterData);
  }

  searchArchiveMemorySync(query: PhoneMemoryQuery): PhoneMemoryHit[] {
    const data = this.readRaw();
    const hits: PhoneMemoryHit[] = [];
    const characters = query.characters.map(normalizeName);
    const keywords = query.keywords.filter(Boolean).map(normalizeName);
    const locations = query.locations.filter(Boolean).map(normalizeName);
    for (const [contact, messages] of Object.entries(data.archives)) {
      if (!messages || messages.length === 0) continue;
      let index = this.archiveSearch.get(messages);
      if (!index) {
        index = { name: normalizeName(contact), text: normalizeName([contact, ...messages.map(m => m.text)].join('\n')) };
        this.archiveSearch.set(messages, index);
      }
      let score = 0;
      for (const ch of characters) {
        if (index.name.includes(ch)) score += 60;
        if (index.text.includes(ch)) score += 20;
      }
      for (const kw of keywords) if (index.text.includes(kw)) score += 10;
      for (const loc of locations) if (index.text.includes(loc)) score += 8;
      if (score <= 0) continue;
      index.excerpt ??= clipText(formatTimestampedLines(
        messages.slice(-12),
        m => uniqueStrings([m.date, m.time || '--:--']).join(' '),
        m => `${m.sender === 'user' ? '<user>' : m.speaker || contact}: ${getMessageDisplayText(m)}`,
      ), 900);
      hits.push({
        title: `历史记录 · ${contact}`,
        contact,
        source: 'MomoTalk 历史归档',
        score,
        content: index.excerpt,
      });
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, query.limit);
  }

  exportSnapshot(): MomoChatStorageV1 {
    return this.readRaw();
  }

  exportSnapshotJson(): string {
    return JSON.stringify(this.exportSnapshot(), null, 2);
  }

  importSnapshotJson(rawJson: string): { threadCount: number; messageCount: number } {
    return this.importSnapshot(JSON.parse(rawJson));
  }

  prepareSnapshotImport(raw: unknown) {
    const source = raw as Partial<MomoChatStorageV1> | null;
    const buckets = ['contacts', 'groups', 'threads', 'archives'] as const;
    if (!source || typeof source !== 'object' || (source.version != null && source.version !== 1) ||
        !buckets.some(key => Object.hasOwn(source, key)) ||
        buckets.some(key => key in source && (!source[key] || typeof source[key] !== 'object' || Array.isArray(source[key])))) {
      throw new Error('聊天备份格式无效');
    }
    const incoming = normalizeStorage(raw);
    for (const [id, thread] of Object.entries(source.threads ?? {})) {
      const name = safeString(thread?.contact) || safeString(id);
      if (!Array.isArray(thread?.messages) || incoming.threads[name]?.messages.length !== thread.messages.length) {
        throw new Error('聊天备份中的消息不完整');
      }
    }
    const current = this.readRaw();
    const data = {
      ...current,
      contacts: { ...current.contacts, ...incoming.contacts },
      groups: { ...current.groups, ...incoming.groups },
      threads: { ...current.threads, ...incoming.threads },
      archives: { ...current.archives, ...incoming.archives },
    };
    const threadCount = Object.keys(incoming.threads).length;
    const messageCount = Object.values(incoming.threads).reduce((sum, t) => sum + t.messages.length, 0);
    return { data, threadCount, messageCount };
  }

  importSnapshot(raw: unknown): { threadCount: number; messageCount: number } {
    const { data, threadCount, messageCount } = this.prepareSnapshotImport(raw);
    this.acceptStorage(data);
    this.persist(data, '导入 MomoTalk 记录', true);
    return { threadCount, messageCount };
  }

  resetCache(): void {
    this.memoryCache = null;
    this.migrationPromise = null;
  }

  hasHostContext(): boolean {
    return Boolean(getHostSillyTavernContext());
  }
}

export const momoChatStore = new MomoChatStore();
