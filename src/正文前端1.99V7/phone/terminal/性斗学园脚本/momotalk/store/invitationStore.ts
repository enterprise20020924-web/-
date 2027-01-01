import { computed, isReactive, type ComputedRef } from 'vue';
import type {
  MomoActiveInvitationRecord,
  MomoEventLogEntry,
  MomoInvitationEvent,
  MomoInvitationProgressSnapshot,
  MomoInvitationRuntimeItem,
  MomoInvitationTimelineStore,
  MomoSelectedReply,
  MomoTalkPreferences,
} from '../types';
import {
  batchHostSaves,
  commitHostMetadataImport,
  getHostChatId,
  getHostSillyTavernContext,
  getRuntimeWindows,
  readHostChat,
  readHostChatMetadata,
  scheduleHostChatSave,
  writeHostChatMetadataField,
  type HostChatMessage,
} from '../../../../../state/host-context';
import {
  compactInvitationTables,
  createInvitationTimeline,
  invitationFloorKey,
  packInvitationRow,
  unpackInvitationRow,
  updateInvitationRow,
  type InvitationRow,
  type InvitationTimeline,
} from '../../../../../state/invitation-timeline';
import { getMessageNodeId, latestFloorAnchor } from '../../../../../state/ledger-store';
import { MOMOTALK_CHAT_METADATA_KEY, momoChatStore, notifyStoreUpdated } from './momoStorage';
import { normalizeName, safeString } from '../../phone/text';

export const MOMOTALK_EVENTS_METADATA_KEY = 'amami_momotalk_events_v1';
export const MOMOTALK_PREFS_STORAGE_KEY = 'amami-momotalk-prefs-v1';
export const MOMOTALK_INVITATIONS_UPDATED_EVENT = 'amami-momotalk-invitations-updated';
export const MOMOTALK_EVENT_DONE_MARKER = '<!--MOMOTALK_EVENT_DONE-->';
const DONE_MARKER_BRANCH_RE = /<!--\s*MOMOTALK_EVENT_DONE(?::([A-Z0-9_-]+))?\s*-->/i;

const RANK_ORDER: Record<string, number> = {
  无段位: 0,
  D: 1,
  C: 2,
  B: 3,
  A: 4,
  S: 5,
  SS: 6,
  SSS: 7,
};

const DEFAULT_PREFS: MomoTalkPreferences = {
  autoSendInvitation: false,
  relaxTimeLocation: false,
  staggerReplyDisplay: true,
};

function createEmptySnapshot(): MomoInvitationProgressSnapshot {
  return {
    active: null,
    completed: {},
    rejected: {},
    history: [],
    dismissedIds: [],
    seenIds: [],
  };
}

function normalizeSelectedReply(raw: unknown): MomoSelectedReply | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const src = raw as Partial<MomoSelectedReply>;
  const tag = safeString(src.tag);
  const text = safeString(src.text);
  if (!tag || !text) return undefined;
  const toneNote = safeString(src.toneNote);
  const npcReaction = safeString(src.npcReaction);
  return {
    tag,
    text,
    ...(toneNote ? { toneNote } : {}),
    ...(npcReaction ? { npcReaction } : {}),
  };
}

const idSets = new WeakMap<string[], Set<string>>();
function idSet(ids: string[]): Set<string> {
  let set = idSets.get(ids);
  if (!set) {
    set = new Set(ids);
    idSets.set(ids, set);
  }
  return set;
}

function addId(ids: string[], id: string): string[] {
  return idSet(ids).has(id) ? ids : [...ids, id];
}

function removeId(ids: string[], id: string): string[] {
  return idSet(ids).has(id) ? ids.filter(value => value !== id) : ids;
}

function normalizeSnapshot(raw: unknown): MomoInvitationProgressSnapshot {
  const base = createEmptySnapshot();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<MomoInvitationProgressSnapshot>;
  if (src.active && typeof src.active === 'object' && safeString(src.active.eventId)) {
    const selectedReply = normalizeSelectedReply(src.active.selectedReply);
    const activeCharacter = safeString(src.active.character);
    const activeSeq = Number(src.active.seq || 0);
    const activeTitle = safeString(src.active.title);
    base.active = {
      eventId: safeString(src.active.eventId),
      startedAt: Number(src.active.startedAt || 0),
      ...(activeCharacter ? { character: activeCharacter } : {}),
      ...(activeSeq > 0 ? { seq: activeSeq } : {}),
      ...(activeTitle ? { title: activeTitle } : {}),
      anchorFloorKey: safeString(src.active.anchorFloorKey) || undefined,
      ...(selectedReply ? { selectedReply } : {}),
    };
  }
  if (src.completed && typeof src.completed === 'object') {
    for (const [id, rec] of Object.entries(src.completed)) {
      const eventId = safeString(rec?.eventId) || safeString(id);
      if (!eventId) continue;
      const selectedReply = normalizeSelectedReply(rec?.selectedReply);
      base.completed[eventId] = {
        eventId,
        branch: safeString(rec?.branch) || undefined,
        completedAt: Number(rec?.completedAt || 0),
        ...(selectedReply ? { selectedReply } : {}),
      };
    }
  }
  if (src.rejected && typeof src.rejected === 'object') {
    for (const [id, rec] of Object.entries(src.rejected)) {
      const eventId = safeString(rec?.eventId) || safeString(id);
      if (!eventId) continue;
      const selectedReply = normalizeSelectedReply(rec?.selectedReply);
      base.rejected[eventId] = {
        eventId,
        character: safeString(rec?.character) || eventId.split('::')[0] || '',
        seq: Number(rec?.seq || 0),
        title: safeString(rec?.title) || eventId,
        rejectedAt: Number(rec?.rejectedAt || 0),
        closesChain: rec?.closesChain !== false,
        ...(selectedReply ? { selectedReply } : {}),
      };
    }
  }
  if (Array.isArray(src.history)) {
    for (const item of src.history) {
      if (!item || typeof item !== 'object') continue;
      const eventId = safeString(item.eventId);
      const action = item.action;
      if (!eventId || !['accepted', 'completed', 'rejected', 'cancelled'].includes(String(action))) continue;
      base.history.push({
        id: safeString(item.id) || `log_${eventId}_${Number(item.timestamp || 0)}`,
        eventId,
        character: safeString(item.character) || eventId.split('::')[0] || '',
        seq: Number(item.seq || 0),
        title: safeString(item.title) || eventId,
        action: action as MomoEventLogEntry['action'],
        timestamp: Number(item.timestamp || 0),
        ...(safeString(item.branch) ? { branch: safeString(item.branch) } : {}),
        ...(safeString(item.replyTag) ? { replyTag: safeString(item.replyTag) } : {}),
        ...(safeString(item.replyText) ? { replyText: safeString(item.replyText) } : {}),
        ...(typeof item.closedCount === 'number' ? { closedCount: item.closedCount } : {}),
      });
    }
  }
  if (Array.isArray(src.dismissedIds)) {
    base.dismissedIds = Array.from(new Set(src.dismissedIds.map(safeString).filter(Boolean)));
  }
  if (Array.isArray(src.seenIds)) {
    base.seenIds = Array.from(new Set(src.seenIds.map(safeString).filter(Boolean)));
  }
  return base;
}

type Timeline = MomoInvitationTimelineStore | InvitationTimeline;

function readTimelineStore(raw: unknown): Timeline {
  if (!raw || typeof raw !== 'object') return createInvitationTimeline();
  const source = raw as Timeline;
  if (source.version === 2) return source;
  return { version: 1, base: source.base ?? createEmptySnapshot(), byFloor: source.byFloor ?? {} };
}

function migrateTimeline(old: MomoInvitationTimelineStore): InvitationTimeline {
  const store = createInvitationTimeline();
  // 旧档各楼的同一记录经 JSON 重读后不再共享引用，只在迁入时按内容归并。
  const records = new Map<string, object>();
  const pack = (raw: unknown) => packInvitationRow(store, normalizeSnapshot(raw), records);
  store.base = pack(old.base);
  for (const [key, row] of Object.entries(old.byFloor)) {
    if (key) store.byFloor[key] = pack(row);
  }
  return store;
}

function getMessageText(msg: any): string {
  if (!msg) return '';
  const swipeId = Number.isInteger(msg.swipe_id) ? Number(msg.swipe_id) : 0;
  return Array.isArray(msg.swipes) && typeof msg.swipes[swipeId] === 'string'
    ? msg.swipes[swipeId]
    : safeString(msg.mes);
}

function isInvalidAssistantReply(msg: any, text: string): boolean {
  const trimmed = safeString(text);
  if (!trimmed || trimmed.length < 6) return true;
  if (msg?.extra?.error || msg?.extra?.api_error) return true;
  if (/^\[(?:API\s*错误|Error|请求失败|生成失败|网络错误)\]/i.test(trimmed)) return true;
  if (/Custom OpenAI endpoint failed|upstream error|status\s*(?:429|500|502|503|504)/i.test(trimmed) && trimmed.length < 240) {
    return true;
  }
  return false;
}

function findLatestAssistantFloor() {
  const chat = readHostChat();
  if (!chat || chat.length === 0) return null;
  for (let i = chat.length - 1; i >= 0; i -= 1) {
    const msg = chat[i];
    if (!msg || msg.is_user || msg.is_system) continue;
    return { index: i, text: getMessageText(msg), msg };
  }
  return null;
}

function findFloorIndexByKey(floorKey?: string): number {
  if (!floorKey) return -1;
  const chat = readHostChat();
  if (!chat || chat.length === 0) return -1;
  const targetNid = floorKey.split(':')[0];
  if (!targetNid) return -1;
  for (let i = chat.length - 1; i >= 0; i -= 1) {
    if (getMessageNodeId(chat[i]) === targetNid) return i;
  }
  return -1;
}

function resolveActive(store: Timeline, messageId?: number) {
  const chat = readHostChat();
  const key = chat && latestFloorAnchor(chat, store, store.byFloor, messageId);
  return key ? store.byFloor[key] : store.base;
}

function pruneMissingFloors(store: Timeline): Timeline {
  const chat = readHostChat();
  if (!chat) return store;
  const live = new Map<string, number>();
  for (const message of chat) {
    const nid = getMessageNodeId(message);
    if (nid) live.set(nid, Math.max(message.swipes?.length ?? 1, (message.swipe_id ?? 0) + 1));
  }
  const removed = Object.keys(store.byFloor).filter(key => {
    const sep = key.lastIndexOf(':');
    const sid = Number(key.slice(sep + 1));
    return !Number.isInteger(sid) || sid < 0 || sid >= (live.get(key.slice(0, sep)) ?? 0);
  });
  if (!removed.length) return store;
  const next = { ...store, byFloor: { ...store.byFloor } } as Timeline;
  for (const key of removed) delete next.byFloor[key];
  return next;
}

function compactTimeline(store: Timeline): InvitationTimeline {
  return store.version === 1 ? migrateTimeline(store) : compactInvitationTables(store);
}

function readTimelineImport(raw: unknown): Timeline {
  const source = raw as Timeline;
  const record = (v: unknown) => v && typeof v === 'object' && !Array.isArray(v);
  if (!record(source) || (source.version !== 1 && source.version !== 2) ||
      !record(source.byFloor) || !record(source.base)) throw new Error('邀约备份格式无效');
  if (source.version === 2) {
    for (const pool of [source.completed, source.rejected, source.history]) {
      if (!Array.isArray(pool) || pool.some(item => !safeString(item?.eventId))) throw new Error('邀约记录不完整');
    }
    if (!Array.isArray(source.ids) || source.ids.some(id => typeof id !== 'string')) throw new Error('邀约编号无效');
    for (const row of [source.base, ...Object.values(source.byFloor)]) {
      if (!row || (row.active != null && !safeString(row.active.eventId)) ||
          [row.c, row.r, row.h, row.d, row.s].some(refs => !Array.isArray(refs) || refs.length % 2)) {
        throw new Error('邀约楼层记录无效');
      }
    }
  }
  const kept = pruneMissingFloors(source);
  if (kept !== source && !Object.keys(kept.byFloor).length) throw new Error('邀约楼层与当前聊天不匹配');
  return kept.version === 1 ? kept : structuredClone(kept);
}

/** 先核对两部分，再一起替换。旧版只含聊天的备份保留本局邀约。 */
export async function importMomoTalkBackup(raw: unknown) {
  const packet = raw as { format?: string; chat?: unknown; eventsTimeline?: unknown } | null;
  const combined = packet?.format === 'amami-momotalk-backup-v2';
  const chat = combined ? packet.chat : raw;
  const events = combined ? packet.eventsTimeline : undefined;
  if (chat === undefined && events === undefined) throw new Error('备份中没有聊天或邀约记录');
  const threads = chat === undefined ? undefined : momoChatStore.prepareSnapshotImport(chat);
  const timeline = events === undefined ? undefined : compactTimeline(readTimelineImport(events));
  await commitHostMetadataImport({
    ...(threads && { [MOMOTALK_CHAT_METADATA_KEY]: threads.data }),
    ...(timeline && { [MOMOTALK_EVENTS_METADATA_KEY]: timeline }),
  });
  if (threads) notifyStoreUpdated('导入 MomoTalk 记录');
  if (timeline) notifyInvitationsUpdated('导入事件线备份');
  return { threadCount: threads?.threadCount ?? 0, messageCount: threads?.messageCount ?? 0, events: Boolean(timeline) };
}

const updateSource = {};
let updateVersion = 0;

function notifyInvitationsUpdated(reason: string): void {
  const detail = { reason, version: ++updateVersion, source: updateSource, at: Date.now() };
  const targets = getRuntimeWindows();
  if (targets.length === 0 && typeof window !== 'undefined') {
    targets.push(window as any);
  }
  for (const target of targets) {
    try {
      const EventCtor = target?.CustomEvent || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
      if (EventCtor && typeof target?.dispatchEvent === 'function') {
        target.dispatchEvent(new EventCtor(MOMOTALK_INVITATIONS_UPDATED_EVENT, { detail }));
      }
    } catch {
      // ignore cross-frame dispatch errors
    }
  }
}

export function loadMomoTalkPreferences(): MomoTalkPreferences {
  try {
    const raw = window.localStorage?.getItem(MOMOTALK_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<MomoTalkPreferences>;
    return {
      autoSendInvitation: Boolean(parsed.autoSendInvitation),
      relaxTimeLocation: Boolean(parsed.relaxTimeLocation),
      staggerReplyDisplay: parsed.staggerReplyDisplay !== false,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveMomoTalkPreferences(prefs: MomoTalkPreferences): void {
  const saved = JSON.stringify(prefs);
  if (window.localStorage.getItem(MOMOTALK_PREFS_STORAGE_KEY) === saved) return;
  window.localStorage.setItem(MOMOTALK_PREFS_STORAGE_KEY, saved);
  notifyInvitationsUpdated('偏好变更');
}

function normalizeGender(raw: unknown): 'male' | 'female' | 'other' {
  const value = safeString(raw).toLowerCase();
  if (value === '男' || value === 'male') return 'male';
  if (value === '非二元' || value === 'other') return 'other';
  return 'female';
}

function parseGameDayNumber(dateText: unknown): number {
  const raw = safeString(dateText);
  const match = raw.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  if (!match) return 1;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const current = Date.UTC(year, month - 1, day);
  const start = Date.UTC(2025, 2, 17); // 2025-03-17 开学日 = Day 1
  if (!Number.isFinite(current)) return 1;
  return Math.max(1, Math.floor((current - start) / 86_400_000) + 1);
}

function parseHour(timeText: unknown): number | null {
  const raw = safeString(timeText);
  const match = raw.match(/(\d{1,2})\s*[:：]\s*(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  return Number.isFinite(hour) ? hour : null;
}

function isWeekend(statData: any): boolean {
  const wd = statData?.时间系统?.星期;
  if (wd === 6 || wd === 7 || wd === '6' || wd === '7') return true;
  const str = safeString(wd);
  return /六|日|天|末/.test(str);
}

function matchesTimeKeywords(keywords: string[], { hour, weekend, rawTime }: InvitationFacts): boolean {

  return keywords.some(kw => {
    if (kw.includes('周末')) {
      if (!weekend) return false;
      if (kw.includes('晚上') && hour !== null) return hour >= 18 || hour < 5;
      if (kw.includes('下午') && hour !== null) return hour >= 12 && hour < 18;
      return true;
    }
    if (kw === '深夜') return hour === null || hour >= 22 || hour < 5;
    if (kw === '夜晚' || kw === '晚上') return hour === null || hour >= 18 || hour < 5;
    if (kw === '傍晚') return hour === null || (hour >= 16 && hour <= 20);
    if (kw === '放学后' || kw === '放学') return hour === null || (hour >= 15 && hour <= 20);
    if (kw === '午休' || kw === '中午') return hour === null || (hour >= 11 && hour <= 14);
    if (kw === '早餐' || kw === '早晨' || kw === '清晨') return hour === null || (hour >= 6 && hour <= 9);
    if (kw === '上午') return hour === null || (hour >= 7 && hour < 12);
    if (kw === '下午') return hour === null || (hour >= 12 && hour < 18);
    return rawTime.includes(kw);
  });
}

function matchesLocationKeywords(keywords: string[], { location, place }: InvitationFacts): boolean {
  return !location.trim() || keywords.some(kw => location.includes(kw) || kw.includes(place));
}

function projectFacts(stat: any, characters: string[], foldedNames: string[]) {
  const relations = stat?.关系系统 || {};
  let folded: Map<string, number> | undefined;
  const affection = characters.map((name, index) => {
    const exact = relations[name];
    if (exact && typeof exact === 'object') return Number(exact.好感度 ?? 0);
    if (!folded) {
      folded = new Map<string, number>();
      for (const [alias, rel] of Object.entries(relations)) {
        if (alias === '在场人物' || !rel || typeof rel !== 'object') continue;
        const key = normalizeName(alias);
        if (!folded.has(key)) folded.set(key, Number((rel as { 好感度?: unknown }).好感度 ?? 0));
      }
    }
    return folded.get(foldedNames[index]);
  });
  const present = new Set<string>(Array.isArray(relations?.在场人物) ? relations.在场人物.map(normalizeName) : []);
  const date = safeString(stat?.时间系统?.日期);
  const time = safeString(stat?.时间系统?.时间);
  const place = safeString(stat?.位置系统?.地点名称);
  return {
    affection, present,
    rank: RANK_ORDER[safeString(stat?.角色基础?._段位 || '无段位')] ?? 0,
    day: parseGameDayNumber(date), hour: parseHour(time), weekend: isWeekend(stat), rawTime: `${date} ${time}`,
    place, location: `${place} ${safeString(stat?.位置系统?.坐标)}`,
  };
}

type InvitationFacts = ReturnType<typeof projectFacts>;
function readFacts(stat: any, plan: CatalogPlan) {
  if (!isReactive(stat)) return projectFacts(stat, plan.characters, plan.foldedNames);
  let facts = plan.reactiveFacts.get(stat);
  if (!facts) {
    facts = computed(() => projectFacts(stat, plan.characters, plan.foldedNames));
    plan.reactiveFacts.set(stat, facts);
  }
  return facts.value;
}

type PlayerGender = ReturnType<typeof normalizeGender>;
function compilePlan(catalog: MomoInvitationEvent[], gender: PlayerGender) {
  const events = catalog.filter(event => !event.disabled && (!event.conditions.gender || gender === 'other' || event.conditions.gender === gender));
  const byId = new Map(events.map(event => [event.id, event]));
  const positions = new Map(events.map((event, index) => [event.id, index]));
  const chains = new Map<string, MomoInvitationEvent[]>();
  const previous = new Map<string, MomoInvitationEvent>();
  const dependents = new Map<string, MomoInvitationEvent[]>();
  const searchFields = new Map<string, string[]>();
  for (const event of events) {
    let chain = chains.get(event.character);
    if (!chain) chains.set(event.character, chain = []);
    chain.push(event);
  }
  for (const [name, chain] of chains) {
    chain.sort((a, b) => a.seq - b.seq);
    searchFields.set(name, [name.toLowerCase(), ...chain.map(e => e.title.toLowerCase())]);
    chain.forEach((event, index) => {
      const prev = chain[index - 1];
      if (prev) previous.set(event.id, prev);
      for (const id of new Set([prev?.id, event.conditions.prereq?.id])) {
        if (!id) continue;
        let children = dependents.get(id);
        if (!children) dependents.set(id, children = []);
        children.push(event);
      }
    });
  }
  const characters = Array.from(chains.keys());
  const foldedNames = characters.map(normalizeName);
  const characterIndex = new Map(characters.map((name, index) => [name, index]));
  const reactiveFacts = new WeakMap<object, ComputedRef<InvitationFacts>>();
  return { events, byId, positions, chains, previous, dependents, characters, foldedNames, characterIndex, searchFields, reactiveFacts };
}

type CatalogPlan = ReturnType<typeof compilePlan>;
const plans = new WeakMap<MomoInvitationEvent[], Record<PlayerGender, CatalogPlan>>();

function getPlan(catalog: MomoInvitationEvent[], gender: PlayerGender) {
  let views = plans.get(catalog);
  if (!views) {
    views = { male: compilePlan(catalog, 'male'), female: compilePlan(catalog, 'female'), other: compilePlan(catalog, 'other') };
    plans.set(catalog, views);
  }
  return views[gender];
}

function affectedCharacters(plan: CatalogPlan, ids: string[]) {
  const names = new Set<string>();
  const visited = new Set(ids);
  for (const id of visited) {
    const target = plan.byId.get(id);
    if (target) names.add(target.character);
    for (const next of plan.dependents.get(id) || []) visited.add(next.id);
  }
  return names;
}

type Blocker = NonNullable<MomoInvitationRuntimeItem['closedBy']>;

function collectBlockers(plan: CatalogPlan, rejected: MomoInvitationProgressSnapshot['rejected']) {
  const closed = new Map<string, Blocker>();
  if (!Object.keys(rejected).length) return closed;
  for (const chain of plan.chains.values()) {
    let blocker: Blocker | undefined;
    for (const event of chain) {
      const record = rejected[event.id];
      if (record) {
        if (!blocker && record.closesChain !== false) blocker = { eventId: event.id, seq: event.seq, title: event.title };
      } else if (blocker) closed.set(event.id, blocker);
    }
  }
  for (const event of plan.events) {
    if (rejected[event.id] || closed.has(event.id)) continue;
    const visited = new Set<string>();
    let id = event.conditions.prereq?.id;
    while (id && !visited.has(id)) {
      visited.add(id);
      const record = rejected[id];
      const target = plan.byId.get(id);
      const blocker = record && record.closesChain !== false
        ? { eventId: id, seq: target?.seq ?? record.seq, title: target?.title ?? record.title }
        : closed.get(id);
      if (blocker) { closed.set(event.id, blocker); break; }
      id = target?.conditions.prereq?.id;
    }
  }
  return closed;
}

function collectSkipped(plan: CatalogPlan, completed: MomoInvitationProgressSnapshot['completed']) {
  const skipped = new Set<string>();
  if (!Object.keys(completed).length) return skipped;
  for (const event of plan.events) {
    let prereq = event.conditions.prereq;
    const visited = new Set<string>();
    while (prereq && !visited.has(prereq.id)) {
      visited.add(prereq.id);
      const branch = completed[prereq.id]?.branch;
      if (prereq.branch && branch && branch !== prereq.branch) { skipped.add(event.id); break; }
      prereq = plan.byId.get(prereq.id)?.conditions.prereq;
    }
  }
  return skipped;
}

function evaluateEvent(
  event: MomoInvitationEvent, plan: CatalogPlan, facts: InvitationFacts, snap: MomoInvitationProgressSnapshot,
  blockers: Map<string, Blocker>, skipped: Set<string>, known: boolean, affection: number, relax: boolean,
): MomoInvitationRuntimeItem {
  const cond = event.conditions;
  const rejectedRecord = snap.rejected[event.id];
  if (rejectedRecord) return {
    event, status: 'rejected', rejectedRecord,
    ...(rejectedRecord.selectedReply ? { selectedReply: rejectedRecord.selectedReply } : {}),
    unmetReasons: [], isUnread: false,
  };
  const closedBy = blockers.get(event.id);
  if (closedBy) return {
    event, status: 'closed', closedBy,
    unmetReasons: [`已回绝前置 EP.${closedBy.seq}「${closedBy.title}」，该角色后续事件线已关闭`], isUnread: false,
  };
  if (snap.active?.eventId === event.id) return {
    event, status: 'active', ...(snap.active.selectedReply ? { selectedReply: snap.active.selectedReply } : {}),
    unmetReasons: [], isUnread: false,
  };
  const completedRecord = snap.completed[event.id];
  if (completedRecord) return {
    event, status: 'completed', completedRecord,
    ...(completedRecord.selectedReply ? { selectedReply: completedRecord.selectedReply } : {}),
    unmetReasons: [], isUnread: false,
  };

  const unmetReasons: string[] = [];
  let prevEvent = plan.previous.get(event.id);
  while (prevEvent && skipped.has(prevEvent.id) && cond.prereq?.id !== prevEvent.id) {
    prevEvent = plan.previous.get(prevEvent.id);
  }
  if (prevEvent && !snap.completed[prevEvent.id]) {
    unmetReasons.push(`需先完成上一事件 EP.${prevEvent.seq}「${prevEvent.title}」`);
  }

  // 除非事件只靠段位主动传唤（如艾琳海德 A 段传唤），否则需先结识角色
  const rankOnlySummon = Boolean(cond.minRank && cond.minAffection === undefined && !cond.prereq && !prevEvent);
  if (!known && !rankOnlySummon) {
    unmetReasons.push(`尚未结识${event.character}`);
  }

  if (cond.minAffection !== undefined && affection < cond.minAffection) {
    unmetReasons.push(`好感度 ${affection}/${cond.minAffection}`);
  }
  if (cond.maxAffection !== undefined && affection > cond.maxAffection) {
    unmetReasons.push(`好感度需不高于 ${cond.maxAffection}`);
  }
  if (cond.minDay !== undefined && facts.day < cond.minDay) {
    unmetReasons.push(`第 ${cond.minDay} 天起解锁（当前第 ${facts.day} 天）`);
  }
  if (cond.minRank) {
    const requiredRank = RANK_ORDER[cond.minRank] ?? 0;
    if (facts.rank < requiredRank) {
      unmetReasons.push(`需达到 ${cond.minRank} 段`);
    }
  }
  if (cond.prereq) {
    const pre = snap.completed[cond.prereq.id];
    if (!pre) {
      if (!prevEvent || prevEvent.id !== cond.prereq.id) {
        unmetReasons.push('需先完成前置事件');
      }
    } else if (cond.prereq.branch && pre.branch && pre.branch !== cond.prereq.branch) {
      unmetReasons.push(`需前置选择分支 ${cond.prereq.branch}`);
    }
  }
  if (!relax) {
    if (cond.timeKeywords?.length && !matchesTimeKeywords(cond.timeKeywords, facts)) {
      unmetReasons.push(`时段：${cond.timeKeywords.join(' / ')}`);
    }
    if (cond.locationKeywords?.length && event.kind === 'rumor' && !matchesLocationKeywords(cond.locationKeywords, facts)) {
      unmetReasons.push(`地点：${cond.locationKeywords[0]}`);
    }
  }
  const status = unmetReasons.length ? 'locked' : 'available';
  const isUnread = status === 'available' && !idSet(snap.seenIds).has(event.id) && !idSet(snap.dismissedIds).has(event.id);
  return { event, status, unmetReasons, isUnread };
}

function groupEpisodes(character: string, episodes: MomoInvitationRuntimeItem[], searchFields: string[]) {
  const actionable: MomoInvitationRuntimeItem[] = [];
  const streamEpisodes: MomoInvitationRuntimeItem[] = [];
  const closedEpisodes: MomoInvitationRuntimeItem[] = [];
  let frontier: MomoInvitationRuntimeItem | null = null;
  let rejectedAt: MomoInvitationRuntimeItem | null = null;
  let nextLocked: MomoInvitationRuntimeItem | null = null;
  let lastCompleted: MomoInvitationRuntimeItem | undefined;
  let completedCount = 0, rejectedCount = 0, lastRecordAt = 0;
  let hasUnread = false, isKnown = false;
  for (const item of episodes) {
    if (item.status === 'closed') closedEpisodes.push(item);
    else if (item.status === 'locked') nextLocked ??= item;
    else {
      streamEpisodes.push(item);
      if (item.status === 'completed') {
        lastCompleted = item;
        completedCount++;
        lastRecordAt = Math.max(lastRecordAt, item.completedRecord!.completedAt);
      } else if (item.status === 'rejected') {
        rejectedAt ??= item;
        rejectedCount++;
      } else {
        actionable.push(item);
        if (!frontier || item.status === 'active') frontier = item;
      }
    }
    hasUnread ||= item.isUnread;
    isKnown ||= !item.unmetReasons.some(reason => reason.startsWith('尚未结识'));
  }
  if (rejectedAt) {
    nextLocked = null;
    lastRecordAt = Math.max(lastRecordAt, rejectedAt.rejectedRecord!.rejectedAt);
  }
  return {
    character, episodes, frontier, actionable, rejectedAt, nextLocked, closedEpisodes, lastRecordAt, searchFields,
    completedCount, closedCount: closedEpisodes.length, totalCount: episodes.length, rejectedCount,
    lastCompletedId: lastCompleted?.event.id, hasUnread, isKnown, streamEpisodes,
    headlineItem: frontier || rejectedAt || lastCompleted || nextLocked || episodes[0],
  };
}

export type MomoCharacterThread = ReturnType<typeof groupEpisodes>;
export interface MomoCatalogView {
  items: MomoInvitationRuntimeItem[];
  byCharacter: Map<string, MomoCharacterThread>;
  getItem: (id: string) => MomoInvitationRuntimeItem | undefined;
  actionableCharacters: number;
  actionableCount: number;
  completedCount: number;
  rejectedCount: number;
  closedCount: number;
}

interface CatalogEvaluation {
  view: MomoCatalogView;
  plan: CatalogPlan;
  facts: InvitationFacts;
  heads: ReadonlySet<string>;
  snap: MomoInvitationProgressSnapshot;
  relax: boolean;
  blockers: Map<string, Blocker>;
  skipped: Set<string>;
}

const headersByCatalog = new WeakMap<MomoInvitationEvent[], Map<string, MomoInvitationEvent[]>>();

function characterHeaders(catalog: MomoInvitationEvent[], character: string): MomoInvitationEvent[] {
  let byName = headersByCatalog.get(catalog);
  if (!byName) {
    byName = new Map();
    for (const event of catalog) {
      const key = normalizeName(event.character);
      let rows = byName.get(key);
      if (!rows) byName.set(key, rows = []);
      rows.push(event);
    }
    for (const rows of byName.values()) rows.sort((a, b) => a.seq - b.seq);
    headersByCatalog.set(catalog, byName);
  }
  return byName.get(normalizeName(character)) || [];
}

export class MomoInvitationStore {
  private lastChatId = '';
  private timelineSource: unknown;
  private timeline?: Timeline;
  private hasFloors = false;
  private selection?: { row: InvitationRow | MomoInvitationProgressSnapshot; snap: MomoInvitationProgressSnapshot };
  private latestAssistantHasDoneMarker = false;
  private lastCommit?: { previous: MomoInvitationProgressSnapshot; next: MomoInvitationProgressSnapshot; ids: string[] };
  private evaluation?: CatalogEvaluation;

  private readTimeline(): Timeline {
    const id = getHostChatId();
    const raw = readHostChatMetadata()?.[MOMOTALK_EVENTS_METADATA_KEY];
    if (!this.timeline || this.lastChatId !== id || this.timelineSource !== raw) {
      if (this.lastChatId !== id) this.latestAssistantHasDoneMarker = false;
      this.lastChatId = id;
      this.timelineSource = raw;
      this.timeline = readTimelineStore(raw);
      this.hasFloors = Object.keys(this.timeline.byFloor).length > 0;
      this.selection = undefined;
      this.lastCommit = undefined;
    }
    return this.timeline;
  }

  private writeTimeline(store: InvitationTimeline, reason: string, ctx = getHostSillyTavernContext()): void {
    this.lastChatId = getHostChatId(ctx);
    this.timelineSource = this.timeline = store;
    this.hasFloors = Boolean(this.selection && this.selection.row !== store.base) || Object.keys(store.byFloor).length > 0;
    writeHostChatMetadataField(MOMOTALK_EVENTS_METADATA_KEY, store, false, ctx);
    notifyInvitationsUpdated(reason);
  }

  readActiveSnapshot(messageId?: number): MomoInvitationProgressSnapshot {
    const store = this.readTimeline();
    const row = this.hasFloors ? resolveActive(store, messageId) : store.base;
    if (this.selection?.row === row) return this.selection.snap;
    const snap = store.version === 2 ? unpackInvitationRow(store, row as InvitationRow) : normalizeSnapshot(row);
    this.selection = { row, snap };
    return snap;
  }

  private commitSnapshot(
    mutator: (next: MomoInvitationProgressSnapshot) => void | false,
    reason: string,
    ids: string[],
    target?: string | HostChatMessage,
  ): MomoInvitationProgressSnapshot {
    const previous = this.readActiveSnapshot();
    const store = this.timeline!;
    let next = { ...previous };
    if (mutator(next) === false) return previous;
    if (previous.active && previous.active !== next.active) ids.push(previous.active.eventId);
    const ctx = getHostSillyTavernContext();
    const write = () => {
      const key = typeof target === 'string'
        ? target : invitationFloorKey(target ?? ctx?.chat?.at(-1), () => scheduleHostChatSave(ctx));
      if (next.active && next.active !== previous.active) next.active.anchorFloorKey = key || undefined;
      let packed: InvitationTimeline;
      let row: InvitationRow;
      if (store.version === 1) {
        packed = migrateTimeline(key
          ? { ...store, byFloor: { ...store.byFloor, [key]: next } }
          : { ...store, base: next });
        row = key ? packed.byFloor[key] : packed.base;
        next = unpackInvitationRow(packed, row);
      } else {
        packed = { ...store };
        const overwritten = key ? packed.byFloor[key] : packed.base;
        row = updateInvitationRow(packed, this.selection!.row as InvitationRow, previous, next, ids[0]);
        if (key) packed.byFloor[key] = row;
        else packed.base = row;
        if (overwritten && (
          (previous.history !== next.history && previous.history.at(-1)?.id === next.history.at(-1)?.id) ||
          (previous.completed !== next.completed && previous.completed[ids[0]]) ||
          (previous.rejected !== next.rejected && previous.rejected[ids[0]])
        )) {
          packed = compactInvitationTables(packed);
          row = key ? packed.byFloor[key] : packed.base;
        }
      }
      this.selection = { row, snap: next };
      this.lastCommit = { previous, next, ids };
      this.writeTimeline(packed, reason, ctx);
    };
    if (ctx) batchHostSaves(ctx, write);
    else write();
    return next;
  }

  private replaceTimeline(store: Timeline, reason: string): void {
    this.selection = undefined;
    this.lastCommit = undefined;
    this.evaluation = undefined;
    this.writeTimeline(compactTimeline(store), reason);
  }

  pruneDeletedFloors(): void {
    const store = this.readTimeline();
    const next = pruneMissingFloors(store);
    if (next !== store) this.replaceTimeline(next, '清理已删楼层');
  }

  removeSwipe(messageId: number, swipeId: number): void {
    const message = readHostChat()?.[messageId];
    const nid = getMessageNodeId(message);
    if (!nid) return;
    const source = this.readTimeline();
    const prefix = nid + ':';
    const sid = (key: string) => key.startsWith(prefix) ? Number(key.slice(prefix.length)) : -1;
    if (!Object.keys(source.byFloor).some(key => sid(key) >= swipeId)) return;
    const store = source.version === 1 ? migrateTimeline(source) : source;
    const shift = (key: string) => sid(key) > swipeId ? prefix + (sid(key) - 1) : key;
    const byFloor: InvitationTimeline['byFloor'] = {};
    for (const [key, row] of Object.entries(store.byFloor)) {
      if (sid(key) === swipeId) continue;
      const anchor = row.active?.anchorFloorKey;
      byFloor[shift(key)] = anchor && shift(anchor) !== anchor
        ? { ...row, active: { ...row.active!, anchorFloorKey: shift(anchor) } }
        : row;
    }
    this.replaceTimeline({ ...store, byFloor }, '清理已删楼层');
  }

  exportTimeline(): InvitationTimeline {
    const store = this.readTimeline();
    return store.version === 1 ? migrateTimeline(store) : structuredClone(store);
  }

  importTimeline(raw: unknown): void {
    this.replaceTimeline(readTimelineImport(raw), '导入事件线备份');
  }

  private appendHistory(
    snap: MomoInvitationProgressSnapshot,
    entry: Omit<MomoEventLogEntry, 'id' | 'timestamp'>,
    timestamp = Date.now(),
  ): void {
    const last = snap.history[snap.history.length - 1];
    // 同楼重选沿用最近一次接受记录的 ID。
    if (entry.action === 'accepted' && last && last.action === 'accepted' && last.eventId === entry.eventId) {
      snap.history = snap.history.slice();
      snap.history[snap.history.length - 1] = { ...last, ...entry, timestamp };
      return;
    }
    snap.history = snap.history.slice(-239);
    snap.history.push({
      id: `log_${timestamp.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      ...entry,
    });
  }

  getActiveInvitation(): MomoActiveInvitationRecord | null {
    return this.readActiveSnapshot().active;
  }

  getEventHistory(): MomoEventLogEntry[] {
    return this.readActiveSnapshot().history;
  }

  startInvitation(
    eventId: string,
    selectedReply?: MomoSelectedReply,
    meta?: { character?: string; seq?: number; title?: string },
  ): MomoInvitationProgressSnapshot {
    this.latestAssistantHasDoneMarker = false;
    const normalizedReply = normalizeSelectedReply(selectedReply);
    const now = Date.now();
    return this.commitSnapshot(snap => {
      const activeCharacter = safeString(meta?.character) || eventId.split('::')[0] || '';
      const activeSeq = Number(meta?.seq || 0);
      const activeTitle = safeString(meta?.title) || '';
      snap.active = {
        eventId,
        startedAt: now,
        ...(activeCharacter ? { character: activeCharacter } : {}),
        ...(activeSeq > 0 ? { seq: activeSeq } : {}),
        ...(activeTitle ? { title: activeTitle } : {}),
        ...(normalizedReply ? { selectedReply: normalizedReply } : {}),
      };
      snap.seenIds = addId(snap.seenIds, eventId);
      snap.dismissedIds = removeId(snap.dismissedIds, eventId);
      this.appendHistory(
        snap,
        {
          eventId,
          character: activeCharacter,
          seq: activeSeq,
          title: activeTitle || eventId,
          action: 'accepted',
          ...(normalizedReply ? { replyTag: normalizedReply.tag, replyText: normalizedReply.text } : {}),
        },
        now,
      );
    }, '接受邀约', [eventId]);
  }

  completeInvitation(
    eventId: string,
    branch?: string,
    meta?: { character?: string; seq?: number; title?: string; selectedReply?: MomoSelectedReply },
    targetFloorKey?: string | HostChatMessage,
    reason = '完结邀约',
  ): MomoInvitationProgressSnapshot {
    this.latestAssistantHasDoneMarker = false;
    const now = Date.now();
    return this.commitSnapshot(snap => {
      const carriedReply =
        normalizeSelectedReply(meta?.selectedReply) ||
        (snap.active?.eventId === eventId ? snap.active.selectedReply : undefined) ||
        snap.completed[eventId]?.selectedReply;
      if (snap.active?.eventId === eventId) snap.active = null;
      const cleanBranch = safeString(branch) || undefined;
      snap.completed = { ...snap.completed, [eventId]: {
        eventId,
        branch: cleanBranch,
        completedAt: now,
        ...(carriedReply ? { selectedReply: carriedReply } : {}),
      } };
      if (snap.rejected[eventId]) {
        snap.rejected = { ...snap.rejected };
        delete snap.rejected[eventId];
      }
      snap.seenIds = addId(snap.seenIds, eventId);
      this.appendHistory(
        snap,
        {
          eventId,
          character: safeString(meta?.character) || eventId.split('::')[0] || '',
          seq: Number(meta?.seq || 0),
          title: safeString(meta?.title) || eventId,
          action: 'completed',
          ...(cleanBranch ? { branch: cleanBranch } : {}),
          ...(carriedReply ? { replyTag: carriedReply.tag, replyText: carriedReply.text } : {}),
        },
        now,
      );
    }, reason, [eventId], targetFloorKey);
  }

  cancelActiveInvitation(meta?: { character?: string; seq?: number; title?: string }): MomoInvitationProgressSnapshot {
    this.latestAssistantHasDoneMarker = false;
    const now = Date.now();
    return this.commitSnapshot(snap => {
      const prev = snap.active;
      if (!prev) return false;
      snap.active = null;
      if (prev.eventId) {
        this.appendHistory(
          snap,
          {
            eventId: prev.eventId,
            character: safeString(meta?.character) || safeString(prev.character) || prev.eventId.split('::')[0] || '',
            seq: Number(meta?.seq || prev.seq || 0),
            title: safeString(meta?.title) || safeString(prev.title) || prev.eventId,
            action: 'cancelled',
          },
          now,
        );
      }
      return;
    }, '取消进行中邀约', []);
  }

  /**
   * 直接回绝某条前置/当前事件：写入专门的回绝档案，并关闭该角色后续整条事件线。
   */
  rejectInvitation(
    event: Pick<MomoInvitationEvent, 'id' | 'character' | 'seq' | 'title'>,
    selectedReply?: MomoSelectedReply,
    closedCount = 0,
  ): MomoInvitationProgressSnapshot {
    this.latestAssistantHasDoneMarker = false;
    const normalizedReply = normalizeSelectedReply(selectedReply);
    const now = Date.now();
    return this.commitSnapshot(snap => {
      if (snap.active?.eventId === event.id) snap.active = null;
      snap.rejected = { ...snap.rejected, [event.id]: {
        eventId: event.id,
        character: event.character,
        seq: event.seq,
        title: event.title,
        rejectedAt: now,
        closesChain: true,
        ...(normalizedReply ? { selectedReply: normalizedReply } : {}),
      } };
      snap.seenIds = addId(snap.seenIds, event.id);
      snap.dismissedIds = removeId(snap.dismissedIds, event.id);
      this.appendHistory(
        snap,
        {
          eventId: event.id,
          character: event.character,
          seq: event.seq,
          title: event.title,
          action: 'rejected',
          ...(normalizedReply ? { replyTag: normalizedReply.tag, replyText: normalizedReply.text } : {}),
          closedCount: Math.max(0, Number(closedCount || 0)),
        },
        now,
      );
    }, '直接回绝邀约并关闭后续事件线', [event.id]);
  }

  dismissInvitation(eventId: string): MomoInvitationProgressSnapshot {
    return this.commitSnapshot(snap => {
      if (snap.active?.eventId !== eventId && idSet(snap.dismissedIds).has(eventId) && idSet(snap.seenIds).has(eventId)) return false;
      if (snap.active?.eventId === eventId) snap.active = null;
      snap.dismissedIds = addId(snap.dismissedIds, eventId);
      snap.seenIds = addId(snap.seenIds, eventId);
      return;
    }, '暂缓邀约', [eventId]);
  }

  markSeen(eventIds: string[]): void {
    if (!eventIds.length) return;
    const additions: string[] = [];
    this.commitSnapshot(next => {
      const seen = idSet(next.seenIds);
      for (const id of new Set(eventIds)) if (!seen.has(id)) additions.push(id);
      if (!additions.length) return false;
      next.seenIds = [...next.seenIds, ...additions];
      return;
    }, '标记邀约已读', additions);
  }

  /**
   * 单楼自动完结：一旦邀约在上一楼挂载、并在最新一楼的 AI 回复中完成了提示词注入，
   * 无论玩家后续是否继续展开该场景，本事件即刻自动归档完结并撤出后台注入。
   * 若玩家对该楼删楼或切 swipe 重 roll，则按楼层快照自动回退到挂载楼层并继续为新 swipe 注入。
   */
  completeActiveInvitationOnFloorAdvance(
    resolveMeta?: (eventId: string) => { character?: string; seq?: number; title?: string } | null | undefined,
  ): { completed: boolean; eventId?: string; branch?: string } {
    const snap = this.readActiveSnapshot();
    const active = snap.active;
    if (!active?.eventId) return { completed: false };

    const latestAssistant = findLatestAssistantFloor();
    if (!latestAssistant) return { completed: false };

    const anchorIndex = findFloorIndexByKey(active.anchorFloorKey);
    // 只有比挂载楼层更晚生成的新 AI 回复楼层，才触发自动完结；留在原楼层未发消息前保持待发态
    if (anchorIndex >= 0 && latestAssistant.index <= anchorIndex) {
      return { completed: false };
    }
    // 429 / 超时 / API 报错或空回复绝不误判为已完成，保留待发态供玩家重试
    if (isInvalidAssistantReply(latestAssistant.msg, latestAssistant.text)) {
      return { completed: false };
    }

    const markerMatch = latestAssistant.text.match(DONE_MARKER_BRANCH_RE);
    const parsedBranch = markerMatch?.[1]?.trim().toUpperCase() || undefined;
    const meta = resolveMeta?.(active.eventId) || undefined;
    const eventId = active.eventId;
    this.completeInvitation(eventId, parsedBranch, {
      character: safeString(meta?.character) || active.character,
      seq: Number(meta?.seq || active.seq || 0),
      title: safeString(meta?.title) || active.title,
    }, latestAssistant.msg, '单楼生成完成自动完结邀约');

    return { completed: true, eventId, branch: parsedBranch };
  }

  scanLatestAssistantMessageForDoneMarker(): boolean {
    const latest = findLatestAssistantFloor();
    if (!latest) {
      this.latestAssistantHasDoneMarker = false;
      return false;
    }
    const found = DONE_MARKER_BRANCH_RE.test(latest.text);
    if (found !== this.latestAssistantHasDoneMarker) {
      this.latestAssistantHasDoneMarker = found;
      notifyInvitationsUpdated('检测结案标记');
    }
    return found;
  }

  isDoneMarkerDetected(): boolean {
    return this.latestAssistantHasDoneMarker;
  }

  evaluateCatalog(
    catalog: MomoInvitationEvent[], stat: any, prefs: MomoTalkPreferences = loadMomoTalkPreferences(),
  ): MomoInvitationRuntimeItem[] {
    return this.evaluateCatalogView(catalog, stat, prefs).items;
  }

  evaluateCatalogView(
    catalog: MomoInvitationEvent[], stat: any, prefs: MomoTalkPreferences = loadMomoTalkPreferences(),
    snap = this.readActiveSnapshot(),
  ): MomoCatalogView {
    const plan = getPlan(catalog, normalizeGender(stat?.角色基础?.性别));
    const facts = readFacts(stat, plan);
    const heads = momoChatStore.getHeadMessageCharacters();
    const relax = prefs.relaxTimeLocation;
    const prev = this.evaluation;
    if (prev && prev.plan === plan && prev.snap === snap && prev.heads === heads && prev.facts === facts && prev.relax === relax) return prev.view;

    const commit = this.lastCommit;
    const comparable = prev?.plan === plan &&
      (prev.snap === snap || (commit?.previous === prev.snap && commit.next === snap));
    const all = !comparable || prev.relax !== relax || prev.facts.rank !== facts.rank ||
      prev.facts.day !== facts.day || (!relax && (prev.facts.rawTime !== facts.rawTime || prev.facts.weekend !== facts.weekend ||
        prev.facts.place !== facts.place || prev.facts.location !== facts.location));
    const dirty = all ? new Set(plan.chains.keys()) : prev.snap !== snap ? affectedCharacters(plan, commit!.ids) : new Set<string>();
    if (!all && (prev.facts !== facts || prev.heads !== heads)) {
      for (let i = 0; i < plan.characters.length; i++) {
        const name = plan.characters[i];
        const key = plan.foldedNames[i];
        const before = prev.facts.affection[i];
        const after = facts.affection[i];
        if (!Object.is(before, after) || (after === undefined &&
          (prev.heads.has(name) || prev.facts.present.has(key)) !== (heads.has(name) || facts.present.has(key)))) dirty.add(name);
      }
    }
    const blockers = prev?.plan === plan && prev.snap.rejected === snap.rejected ? prev.blockers : collectBlockers(plan, snap.rejected);
    const skipped = prev?.plan === plan && prev.snap.completed === snap.completed ? prev.skipped : collectSkipped(plan, snap.completed);
    if (!all && !dirty.size) {
      this.evaluation = { ...prev, facts, snap, heads, blockers, skipped };
      return prev.view;
    }
    const items = all ? new Array<MomoInvitationRuntimeItem>(plan.events.length) : prev.view.items.slice();
    const byCharacter = all ? new Map<string, MomoCharacterThread>() : new Map(prev.view.byCharacter);
    const view: MomoCatalogView = {
      items, byCharacter, getItem: id => items[plan.positions.get(id)!],
      actionableCharacters: all ? 0 : prev.view.actionableCharacters,
      actionableCount: all ? 0 : prev.view.actionableCount,
      completedCount: all ? 0 : prev.view.completedCount,
      rejectedCount: all ? 0 : prev.view.rejectedCount,
      closedCount: all ? 0 : prev.view.closedCount,
    };
    for (const name of dirty) {
      const index = plan.characterIndex.get(name)!;
      const affection = facts.affection[index];
      const known = affection !== undefined || heads.has(name) || facts.present.has(plan.foldedNames[index]);
      const episodes = plan.chains.get(name)!.map(event => {
        const item = evaluateEvent(event, plan, facts, snap, blockers, skipped, known, affection ?? 0, relax);
        items[plan.positions.get(event.id)!] = item;
        return item;
      });
      const old = byCharacter.get(name);
      const group = groupEpisodes(name, episodes, plan.searchFields.get(name)!);
      byCharacter.set(name, group);
      view.actionableCharacters += Number(!!group.frontier) - Number(!!old?.frontier);
      view.actionableCount += group.actionable.length - (old?.actionable.length || 0);
      view.completedCount += group.completedCount - (old?.completedCount || 0);
      view.rejectedCount += group.rejectedCount - (old?.rejectedCount || 0);
      view.closedCount += group.closedCount - (old?.closedCount || 0);
    }
    this.evaluation = { view, plan, facts, heads, snap, relax, blockers, skipped };
    return view;
  }
  /**
   * 为正文邀约或日常私聊生成该角色的极简事件线记忆摘要（已完成阶段与直接回绝关线记录）。
   */
  buildCharacterEventMemoryLines(
    character: string,
    catalog: MomoInvitationEvent[],
    options: { excludeSeqFrom?: number } = {},
    snap = this.readActiveSnapshot(),
  ): string[] {
    const lines: string[] = [];
    const charEvents = characterHeaders(catalog, character);

    for (const ev of charEvents) {
      if (options.excludeSeqFrom !== undefined && ev.seq >= options.excludeSeqFrom) continue;
      const done = snap.completed[ev.id];
      if (done) {
        const branchPart = done.branch ? `（分支 ${done.branch}）` : '';
        const replyPart = done.selectedReply?.tag ? `，玩家当时态度：[${done.selectedReply.tag}]` : '';
        lines.push(`- EP.${ev.seq}「${ev.title}」已完成${branchPart}${replyPart}`);
        continue;
      }
      const rej = snap.rejected[ev.id];
      if (rej) {
        const replyPart = rej.selectedReply?.tag
          ? `（态度 [${rej.selectedReply.tag}]：“${rej.selectedReply.text}”）`
          : '';
        lines.push(`- EP.${ev.seq}「${ev.title}」已被玩家直接回绝${replyPart}，该角色后续专属邀约线已关闭`);
      }
    }
    return lines;
  }
}

export const momoInvitationStore = new MomoInvitationStore();
