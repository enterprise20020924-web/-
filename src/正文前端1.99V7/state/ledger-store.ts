import { CHAT_ADMISSION_IDENTITY_VARIABLE_KEY } from '../../性斗学园测试版/shared/admissionIdentity';
import {
  applyShared,
  compactValuesEqual,
  diffShared,
  isPlainObject,
  packAmamiState,
  reuseLoanRows,
  unpackAmamiState,
  type CompactLedgerPayload,
  type CompactPatchOp,
} from './compact';
import {
  batchHostSaves,
  getHostChatId,
  getHostSillyTavernContext,
  getHostWorldbookApi,
  getRuntimeWindows,
  readChatVariablesSafe,
  scheduleHostChatSave,
  writeChatVariableSafe,
  writeHostChatMetadataField,
  type HostChatMessage,
  type HostSillyTavernContext,
} from './host-context';
import { AMAMI_STATE_KEY, LEGACY_ROOT_KEYS, migrateAmamiState, type AmamiState, type StateDelta } from './model';
import { hasPaidTask, internPaidTasks, paidInPatch, prunePaidTasks, readPaidHistory } from './paid-tasks';

export const LEDGER_METADATA_KEY = 'amami_ledger_v2';
export const MESSAGE_NODE_ID_EXTRA_KEY = 'amami_nid';
export const SHITTIM_CHAT_VARIABLE_KEY = '什亭之匣';
export const SHITTIM_CHEST_MESSAGE_ID = 2;
const CHECKPOINT_INTERVAL = 20;
const PAID_DICTIONARY_THRESHOLD = 8;

export interface AmamiLedgerStoreV2 {
  version: 2;
  /** 按 `${nodeId}:${swipeId}` 存储相对前楼选中分支的稀疏变动；无变动不写条目。 */
  entries: Record<string, CompactPatchOp[]>;
  /** 0 楼或每隔 CHECKPOINT_INTERVAL 步存一份完整紧凑快照，保证任意楼层回放均为常数步数。 */
  checkpoints: Record<string, CompactLedgerPayload>;
  /** 本聊天所有分支共用的已领奖任务键。 */
  paid?: string[];
  /** 第 2 楼助手回复是否已完成（同时同步到聊天变量 `什亭之匣`）。 */
  shittim?: boolean;
}

let legacyShittimFloorFlagNeeded = true;
let checkedWorldbookCacheKey = '';
let pendingWorldbook: { key: string; result: Promise<boolean> } | undefined;

export function setLegacyShittimFloorFlagNeededForTests(needed: boolean): void {
  legacyShittimFloorFlagNeeded = needed;
  checkedWorldbookCacheKey = '__test_override__';
  pendingWorldbook = undefined;
}

export function needsLegacyShittimFloorFlag(): boolean {
  return legacyShittimFloorFlagNeeded;
}

/** 检测主世界书是否仍有条目硬编码读取 `_amamiState.什亭之匣`。默认安全返回 true，未引用时可彻底零写入。 */
export async function refreshLegacyShittimWorldbookNeed(force = false): Promise<boolean> {
  if (checkedWorldbookCacheKey === '__test_override__' && !force) {
    return legacyShittimFloorFlagNeeded;
  }
  const { getCharWorldbookNames, getWorldbook } = getHostWorldbookApi();
  if (typeof getCharWorldbookNames !== 'function' || typeof getWorldbook !== 'function') {
    return legacyShittimFloorFlagNeeded;
  }
  try {
    const bound = getCharWorldbookNames('current');
    const primary = bound?.primary ?? '';
    const cacheKey = primary || '__no_primary_worldbook__';
    if (pendingWorldbook?.key === cacheKey) return await pendingWorldbook.result;
    pendingWorldbook = undefined;
    if (!force && cacheKey === checkedWorldbookCacheKey) {
      return legacyShittimFloorFlagNeeded;
    }
    if (!primary) {
      checkedWorldbookCacheKey = cacheKey;
      legacyShittimFloorFlagNeeded = false;
      return false;
    }
    const result = getWorldbook(primary).then(entries => Array.isArray(entries)
      ? entries.some(entry => entry?.enabled !== false && typeof entry?.content === 'string' && entry.content.includes('_amamiState.什亭之匣'))
      : true);
    const request = { key: cacheKey, result };
    pendingWorldbook = request;
    try {
      const needed = await result;
      if (pendingWorldbook === request) {
        checkedWorldbookCacheKey = cacheKey;
        legacyShittimFloorFlagNeeded = needed;
      }
      return needed;
    } finally {
      if (pendingWorldbook === request) pendingWorldbook = undefined;
    }
  } catch {
    return legacyShittimFloorFlagNeeded;
  }
}

export function createEmptyLedgerStore(): AmamiLedgerStoreV2 {
  return {
    version: 2,
    entries: {},
    checkpoints: {},
  };
}

function isValidLedgerStore(value: unknown): value is AmamiLedgerStoreV2 {
  return (
    isPlainObject(value) &&
    value.version === 2 &&
    isPlainObject(value.entries) &&
    isPlainObject(value.checkpoints)
  );
}

export function getMessageNodeId(message: HostChatMessage | undefined): string | undefined {
  if (!message) return undefined;
  const direct = message.extra?.[MESSAGE_NODE_ID_EXTRA_KEY];
  if (typeof direct === 'string' && direct.length > 0) return direct;
  if (Array.isArray(message.swipe_info)) {
    for (const info of message.swipe_info) {
      const fromSwipe = info?.extra?.[MESSAGE_NODE_ID_EXTRA_KEY];
      if (typeof fromSwipe === 'string' && fromSwipe.length > 0) return fromSwipe;
    }
  }
  return undefined;
}

function collectUsedNids(chat: readonly HostChatMessage[]): Set<string> {
  const usedNids = new Set<string>();
  for (const message of chat) {
    const nid = getMessageNodeId(message);
    if (!nid) continue;
    usedNids.add(nid);
  }
  return usedNids;
}

interface Prefix {
  compact?: CompactLedgerPayload;
  stepsSinceCheckpoint: number;
}
const emptyPrefix: Prefix = { stepsSinceCheckpoint: 0 };
interface TrackedChat {
  chat: HostChatMessage[];
  chatId: string;
  order: HostChatMessage[];
  usedNids: Set<string>;
  store?: AmamiLedgerStoreV2;
  prunedStore?: AmamiLedgerStoreV2;
  rows: Array<Prefix | undefined>;
  latestAnchor?: { timeline: object; index: number; key?: string; through: number; last?: HostChatMessage };
  checkedLegacy: boolean;
}
// 手机、战斗与正文分开打包，写入任一入口都要让同一份聊天前缀失效。
const host = (getRuntimeWindows().at(-1) ?? globalThis) as {
  __amamiLedgerIndexesV2?: WeakMap<HostChatMessage[], TrackedChat>;
};
const trackedChats = host.__amamiLedgerIndexesV2 ??= new WeakMap<HostChatMessage[], TrackedChat>();
let subscription: TrackedChat | undefined;
let nextCollisionId = 0;
let compatFloors: { chat: HostChatMessage[]; store?: AmamiLedgerStoreV2; targets: Set<HostChatMessage> } | undefined;

function createChatIndex(chat: HostChatMessage[], ctx: HostSillyTavernContext): TrackedChat {
  return {
    chat, chatId: getHostChatId(ctx), order: chat.slice(), usedNids: collectUsedNids(chat),
    rows: [], checkedLegacy: false, store: undefined, prunedStore: undefined,
  };
}

/** 只有安装了宿主变更监听的聊天才跨调用保留活动前缀。 */
export function trackLedgerChat(ctx: HostSillyTavernContext | undefined): void {
  if (subscription && trackedChats.get(subscription.chat) === subscription) trackedChats.delete(subscription.chat);
  subscription = ctx?.chat && createChatIndex(ctx.chat, ctx);
  if (subscription) trackedChats.set(subscription.chat, subscription);
  compatFloors = undefined;
}

export function invalidateLedgerFrom(index = 0, chat = subscription?.chat): void {
  if (!chat) return;
  const tracked = trackedChats.get(chat);
  if (!tracked) return;
  tracked.rows.length = Math.min(tracked.rows.length, Math.max(0, index), chat.length);
  const cursor = tracked.latestAnchor;
  if (cursor && index <= cursor.index) tracked.latestAnchor = undefined;
  else if (cursor && index <= cursor.through) {
    cursor.through = index - 1;
    cursor.last = chat[cursor.through];
  }
  // 删楼事件到达时宿主已原地 splice，旧顺序留到清理时再换。
  const { order } = tracked;
  if (chat[index] && chat.length >= order.length && order[0] === chat[0]) {
    if (chat.length === order.length || (index === order.length && chat.length === index + 1)) order[index] = chat[index];
    else tracked.order = chat.slice();
  }
  const nid = getMessageNodeId(chat[index]);
  if (nid) tracked.usedNids.add(nid);
}

/** 稀疏事件线只检查上次命中之后的新楼。未订阅楼层事件的裸数组仍按现场回查。 */
export function latestFloorAnchor(
  chat: HostChatMessage[], timeline: object, byFloor: Record<string, unknown>,
  messageId = chat.length - 1,
): string | undefined {
  const through = Math.min(chat.length - 1, messageId);
  const tracked = trackedChats.get(chat);
  let cursor = tracked?.latestAnchor;
  if (cursor && (cursor.timeline !== timeline || cursor.through > through ||
      chat[cursor.through] !== cursor.last || tracked?.order[0] !== chat[0])) cursor = undefined;
  if (cursor?.through === through) return cursor.key;
  let key = cursor?.key;
  let index = cursor?.index ?? -1;
  const start = cursor?.through ?? -1;
  for (let i = through; i > start; i--) {
    const nid = getMessageNodeId(chat[i]);
    if (!nid) continue;
    const id = `${nid}:${chat[i].swipe_id ?? 0}`;
    if (byFloor[id]) {
      key = id;
      index = i;
      break;
    }
  }
  if (tracked && through === chat.length - 1) tracked.latestAnchor = { timeline, key, index, through, last: chat[through] };
  return key;
}

/** 仅在消息实际发生账本变动时打上 8 位不可变节点 ID，并镜像到已有 swipe_info，避免切 swipe 后丢失。 */
export function ensureMessageNodeId(
  message: HostChatMessage,
  chat: readonly HostChatMessage[],
  usedNids?: Set<string>,
  ctx = getHostSillyTavernContext(),
): string {
  let nid = getMessageNodeId(message);
  let mutated = false;
  if (!nid) {
    usedNids ??= collectUsedNids(chat);
    nid = `n${Math.floor(Math.random() * 36 ** 7).toString(36).padStart(7, '0')}`;
    while (usedNids.has(nid)) nid = `n${(nextCollisionId++).toString(36).padStart(7, '0')}`;
    mutated = true;
  }
  usedNids?.add(nid);
  if (!isPlainObject(message.extra)) {
    message.extra = {};
    mutated = true;
  }
  if (message.extra[MESSAGE_NODE_ID_EXTRA_KEY] !== nid) {
    message.extra[MESSAGE_NODE_ID_EXTRA_KEY] = nid;
    mutated = true;
  }
  if (Array.isArray(message.swipe_info)) {
    for (const info of message.swipe_info) {
      if (!isPlainObject(info)) continue;
      if (!isPlainObject(info.extra)) {
        info.extra = {};
      }
      if (info.extra[MESSAGE_NODE_ID_EXTRA_KEY] !== nid) {
        info.extra[MESSAGE_NODE_ID_EXTRA_KEY] = nid;
        mutated = true;
      }
    }
  }
  if (mutated && ctx?.chat === chat) scheduleHostChatSave(ctx);
  return nid;
}

function getSwipeVariablesArray(message: HostChatMessage): Record<string, any>[] {
  if (Array.isArray(message.variables)) return message.variables;
  if (isPlainObject(message.variables)) {
    const count = Math.max(message.swipes?.length ?? 1, (message.swipe_id ?? 0) + 1);
    const arr: Record<string, any>[] = [];
    for (let i = 0; i < count; i += 1) {
      arr.push(isPlainObject(message.variables[i]) ? message.variables[i] : {});
    }
    return arr;
  }
  return [];
}

function getActiveSwipeText(message: HostChatMessage | undefined): string {
  if (!message) return '';
  const swipeId = message.swipe_id ?? 0;
  if (Array.isArray(message.swipes) && typeof message.swipes[swipeId] === 'string') {
    return message.swipes[swipeId];
  }
  return typeof message.mes === 'string' ? message.mes : '';
}

export function hasFloor2ShittimReply(chat: readonly HostChatMessage[] | undefined): boolean {
  if (!chat || chat.length <= SHITTIM_CHEST_MESSAGE_ID) return false;
  const msg = chat[SHITTIM_CHEST_MESSAGE_ID];
  if (!msg || msg.is_user === true || msg.is_system === true) return false;
  return getActiveSwipeText(msg).trim().length > 0;
}

function hasAnyLegacyFloorLedger(chat: readonly HostChatMessage[]): boolean {
  for (const message of chat) {
    for (const data of getSwipeVariablesArray(message)) {
      if (!isPlainObject(data)) continue;
      for (const oldKey of LEGACY_ROOT_KEYS) {
        if (Object.hasOwn(data, oldKey)) return true;
      }
      const state = data[AMAMI_STATE_KEY];
      if (!isPlainObject(state)) continue;
      if (
        state.experience !== undefined ||
        state.attributeGrowth !== undefined ||
        state.money !== undefined ||
        state.bank !== undefined ||
        state.trials !== undefined ||
        state.identity !== undefined ||
        state.delta !== undefined ||
        state.progressionPruned !== undefined
      ) {
        return true;
      }
    }
  }
  return false;
}

/** 兼容解析旧版楼层变量中的差量（含数组安全修正），只用于老存档一次性迁入 V2。 */
function applyLegacyDeltaSafe(base: Omit<AmamiState, 'delta'>, delta: StateDelta): Omit<AmamiState, 'delta'> {
  const result: Record<string, any> = { ...base };
  const edited = new Set<object>();
  for (const change of delta.changes ?? []) {
    if (!Array.isArray(change.path) || change.path.length === 0) continue;
    let target: Record<string, any> = result;
    for (let i = 0; i < change.path.length - 1; i += 1) {
      const key = change.path[i];
      const nextKey = change.path[i + 1];
      const child = target[key];
      if (edited.has(child)) {
        target = child;
        continue;
      }
      target = target[key] = Array.isArray(child) ? child.slice()
        : isPlainObject(child) ? { ...child } : /^\d+$/.test(nextKey) ? [] : {};
      edited.add(target);
    }
    const leaf = change.path[change.path.length - 1];
    if (change.remove) delete target[leaf];
    else target[leaf] = change.value;
  }
  return result as Omit<AmamiState, 'delta'>;
}

function readLegacyEnvelope(data: Record<string, any>, previous: Omit<AmamiState, 'delta'>): Omit<AmamiState, 'delta'> {
  let state: AmamiState | undefined = data[AMAMI_STATE_KEY];
  if (LEGACY_ROOT_KEYS.some(key => Object.hasOwn(data, key))) {
    const copy = { ...data };
    if (state) {
      copy[AMAMI_STATE_KEY] = { ...state };
      if (state.identity) copy[AMAMI_STATE_KEY].identity = structuredClone(state.identity);
    }
    migrateAmamiState(copy);
    state = copy[AMAMI_STATE_KEY];
  }
  if (!state) return previous;
  const { delta, ...full } = state;
  const result = delta ? { ...applyLegacyDeltaSafe(previous, delta), ...full } : full;
  if (result.progressionPruned === 1) {
    if (!state.experience) delete result.experience;
    if (!state.attributeGrowth) delete result.attributeGrowth;
  }
  return result;
}

export function isCompatShittimFloor(messageId: number, chatLength: number): boolean {
  if (messageId < SHITTIM_CHEST_MESSAGE_ID) return false;
  if (messageId === SHITTIM_CHEST_MESSAGE_ID) return true;
  return messageId >= chatLength - 2;
}

export function stripHeavyAmamiFieldsInPlace(
  data: Record<string, any> | undefined,
  messageId: number,
  shittimActive: boolean,
  chatLength = messageId + 1,
): boolean {
  if (!isPlainObject(data)) return false;
  let changed = false;
  for (const oldKey of LEGACY_ROOT_KEYS) {
    if (Object.hasOwn(data, oldKey)) {
      delete data[oldKey];
      changed = true;
    }
  }
  const keepCompatShittim =
    shittimActive && needsLegacyShittimFloorFlag() && isCompatShittimFloor(messageId, chatLength);
  const existing = data[AMAMI_STATE_KEY];
  if (keepCompatShittim) {
    if (
      !isPlainObject(existing) ||
      existing.什亭之匣 !== true ||
      Object.keys(existing).length !== 1
    ) {
      data[AMAMI_STATE_KEY] = { 什亭之匣: true };
      changed = true;
    }
  } else if (Object.hasOwn(data, AMAMI_STATE_KEY)) {
    delete data[AMAMI_STATE_KEY];
    changed = true;
  }
  return changed;
}

/** 构造可安全交给 Mvu.replaceMvuData 的浅副本，绝不把重型账本写进楼层变量，也不破坏调用方内存对象。 */
export function prepareDataForMessageWrite<T extends Record<string, any>>(
  data: T,
  messageId: number | 'latest' = 'latest',
  ctx = getHostSillyTavernContext(),
): T {
  const chat = ctx?.chat;
  const chatLength = chat?.length ?? 1;
  const resolvedId =
    messageId === 'latest'
      ? Math.max(0, chatLength - 1)
      : messageId < 0
        ? Math.max(0, chatLength + messageId)
        : messageId;
  const store = readLedgerStoreWithoutMigration(ctx);
  const shittimActive = Boolean(store?.shittim || hasFloor2ShittimReply(chat));
  const copy: Record<string, any> = { ...data };
  stripHeavyAmamiFieldsInPlace(copy, resolvedId, shittimActive, chatLength);
  return copy as T;
}

export function readLedgerStoreWithoutMigration(ctx = getHostSillyTavernContext()): AmamiLedgerStoreV2 | undefined {
  // 酒馆加载另一个文件时可能就地替换 chat 的内容，楼层事件会早于 CHAT_CHANGED。
  if (ctx?.chat) {
    const tracked = trackedChats.get(ctx.chat);
    if (tracked && (tracked.order[0] !== ctx.chat[0] || tracked.chatId !== getHostChatId(ctx))) {
      Object.assign(tracked, createChatIndex(ctx.chat, ctx));
      tracked.latestAnchor = undefined;
      compatFloors = undefined;
    }
  }
  const meta = ctx?.chatMetadata;
  if (!meta) return undefined;
  const raw = meta[LEDGER_METADATA_KEY];
  return isValidLedgerStore(raw) ? raw : undefined;
}

function saveLedgerStore(store: AmamiLedgerStoreV2, ctx: HostSillyTavernContext): void {
  writeHostChatMetadataField(LEDGER_METADATA_KEY, store, false, ctx);
}

/** 一次性把老存档中分散在各楼层/swipe 变量里的 `_amamiState` 迁入 `chatMetadata.amami_ledger_v2` 并清理楼层冗余。 */
export function migrateLegacyFloorStateToV2(ctx = getHostSillyTavernContext(), trustEvents = true): AmamiLedgerStoreV2 | undefined {
  const chat = ctx?.chat;
  if (!ctx?.chatMetadata || !chat) return undefined;
  const existing = readLedgerStoreWithoutMigration(ctx);
  if (existing) return existing;
  const tracked = trackedChats.get(chat);
  if (trustEvents && tracked?.checkedLegacy) return undefined;
  const store = batchHostSaves(ctx, () => migrateLegacyFloors(chat, ctx));
  if (tracked) tracked.checkedLegacy = true;
  return store;
}

function migrateLegacyFloors(chat: HostChatMessage[], ctx: HostSillyTavernContext): AmamiLedgerStoreV2 | undefined {
  const store = createEmptyLedgerStore();
  let foundLegacyIdentity: string | undefined;
  let foundLegacyShittim = hasFloor2ShittimReply(chat);
  let migratedAny = false;

  if (hasAnyLegacyFloorLedger(chat)) {
    const usedNids = trackedChats.get(chat)?.usedNids ?? collectUsedNids(chat);
    let previousEnvelope: Omit<AmamiState, 'delta'> = { version: 1 };
    let previousCompact: CompactLedgerPayload | undefined;
    let stepsSinceCheckpoint = 0;

    for (let messageId = 0; messageId < chat.length; messageId += 1) {
      const message = chat[messageId];
      const swipesVars = getSwipeVariablesArray(message);
      const activeSwipe = message.swipe_id ?? 0;
      let nextActiveEnvelope = previousEnvelope;
      let nextActiveCompact = previousCompact;

      for (let swipeId = 0; swipeId < swipesVars.length; swipeId += 1) {
        const swipeData = swipesVars[swipeId];
        if (!isPlainObject(swipeData)) continue;
        const envelope = readLegacyEnvelope(swipeData, previousEnvelope);
        if (envelope === previousEnvelope) continue;
        if (envelope.identity?.id && !foundLegacyIdentity) {
          foundLegacyIdentity = envelope.identity.id;
        }
        if (envelope.什亭之匣 === true) {
          foundLegacyShittim = true;
        }
        const compact = packAmamiState(envelope, true, previousCompact
          ? { state: previousEnvelope, compact: previousCompact } : undefined);
        if (compact) {
          const ops = diffShared(previousCompact, compact);
          if (messageId === 0 || previousCompact === undefined) {
            const nid = ensureMessageNodeId(message, chat, usedNids, ctx);
            store.checkpoints[`${nid}:${swipeId}`] = compact;
            migratedAny = true;
            if (swipeId === activeSwipe) stepsSinceCheckpoint = 0;
          } else if (ops.length > 0) {
            const nid = ensureMessageNodeId(message, chat, usedNids, ctx);
            const key = `${nid}:${swipeId}`;
            if (stepsSinceCheckpoint + 1 >= CHECKPOINT_INTERVAL) {
              store.checkpoints[key] = compact;
              if (swipeId === activeSwipe) stepsSinceCheckpoint = 0;
            } else {
              store.entries[key] = ops;
              if (swipeId === activeSwipe) stepsSinceCheckpoint += 1;
            }
            migratedAny = true;
          }
        }
        if (swipeId === activeSwipe) {
          nextActiveEnvelope = envelope;
          nextActiveCompact = compact ?? previousCompact;
        }
      }

      previousEnvelope = nextActiveEnvelope;
      previousCompact = nextActiveCompact;
    }

    // 迁入 V2 后，仅按需在活跃楼层保留什亭之匣兼容标记。
    let chatStripped = false;
    for (let messageId = 0; messageId < chat.length; messageId += 1) {
      const swipesVars = getSwipeVariablesArray(chat[messageId]);
      for (const swipeData of swipesVars) {
        if (stripHeavyAmamiFieldsInPlace(swipeData, messageId, foundLegacyShittim, chat.length)) {
          chatStripped = true;
        }
      }
    }
    if (chatStripped) scheduleHostChatSave(ctx);
  }

  if (foundLegacyIdentity) {
    const chatVars = readChatVariablesSafe();
    if (!Object.hasOwn(chatVars, CHAT_ADMISSION_IDENTITY_VARIABLE_KEY)) {
      writeChatVariableSafe(CHAT_ADMISSION_IDENTITY_VARIABLE_KEY, foundLegacyIdentity);
    }
  }

  if (foundLegacyShittim) {
    store.shittim = true;
    syncShittimChatVariable(true);
  }

  if (migratedAny || foundLegacyShittim) {
    if (migratedAny) internPaidTasks(store);
    saveLedgerStore(store, ctx);
    return store;
  }
  return undefined;
}

export function getOrCreateLedgerStore(ctx = getHostSillyTavernContext(), trustEvents = true): AmamiLedgerStoreV2 | undefined {
  if (!ctx?.chatMetadata) return undefined;
  const migrated = migrateLegacyFloorStateToV2(ctx, trustEvents);
  if (migrated) return migrated;
  const fresh = createEmptyLedgerStore();
  saveLedgerStore(fresh, ctx);
  return fresh;
}

export function resolveMessageIndex(messageId: number | 'latest', chat: readonly HostChatMessage[]): number {
  if (chat.length === 0) return -1;
  if (messageId === 'latest') return chat.length - 1;
  if (messageId < 0) return Math.max(0, chat.length + messageId);
  return Math.min(chat.length - 1, Math.max(0, messageId));
}

function stepPrefix(previous: Prefix, store: AmamiLedgerStoreV2, message: HostChatMessage, swipeId: number): Prefix {
  const nid = getMessageNodeId(message);
  if (!nid) return previous;
  const key = `${nid}:${swipeId}`;
  const checkpoint = store.checkpoints[key];
  if (checkpoint) return { compact: checkpoint, stepsSinceCheckpoint: 0 };
  const ops = store.entries[key];
  return ops
    ? { compact: applyShared(previous.compact, ops), stepsSinceCheckpoint: previous.stepsSinceCheckpoint + 1 }
    : previous;
}

function resolveCompactAlongPath(
  store: AmamiLedgerStoreV2, chat: HostChatMessage[], index: number, swipeId?: number, active?: TrackedChat,
): Prefix {
  if (index < 0) return emptyPrefix;
  if (active) {
    const { rows } = active;
    if (active.store !== store) {
      rows.length = 0;
      active.store = store;
    }
    const activeSwipe = chat[index].swipe_id ?? 0;
    const alternate = swipeId !== undefined && swipeId !== activeSwipe;
    const end = alternate ? index - 1 : index;
    if (end >= 0 && !rows[end]) {
      // 首次打开长档或删楼后只回放目标附近的差量。更早的区段等真正查看时再算。
      let first = end;
      while (first > 0 && !rows[first - 1]) {
        const row = chat[first];
        const nid = getMessageNodeId(row);
        if (nid && store.checkpoints[`${nid}:${row.swipe_id ?? 0}`]) break;
        first--;
      }
      for (let i = first; i <= end; i++) {
        rows[i] = stepPrefix(rows[i - 1] ?? emptyPrefix, store, chat[i], chat[i].swipe_id ?? 0);
      }
    }
    const prefix = rows[end] ?? emptyPrefix;
    return alternate ? stepPrefix(prefix, store, chat[index], swipeId) : prefix;
  }

  // 裸数组允许直接 splice 或改任意上游 swipe，每次从当前分支最近的检查点回放。
  const deltas: CompactPatchOp[][] = [];
  let compact: CompactLedgerPayload | undefined;
  for (let i = index; i >= 0; i--) {
    const nid = getMessageNodeId(chat[i]);
    if (!nid) continue;
    const sid = (i === index ? swipeId : undefined) ?? chat[i].swipe_id ?? 0;
    const key = `${nid}:${sid}`;
    compact = store.checkpoints[key];
    if (compact) break;
    const ops = store.entries[key];
    if (ops) deltas.push(ops);
  }
  for (let i = deltas.length - 1; i >= 0; i--) compact = applyShared(compact, deltas[i]);
  return { compact, stepsSinceCheckpoint: deltas.length };
}

/** 两参调用读取裸数组的当前值，宿主事务传入上下文后可使用已订阅的活动前缀。 */
export function resolveLedgerStateAt(
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
  owner?: HostSillyTavernContext,
): AmamiState | undefined {
  const ctx = owner ?? getHostSillyTavernContext();
  const chat = ctx?.chat;
  if (!chat?.length) return undefined;
  const store = migrateLegacyFloorStateToV2(ctx, owner !== undefined);
  if (!store) return undefined;
  const index = resolveMessageIndex(messageId, chat);
  const active = owner && trackedChats.get(chat);
  const { compact } = resolveCompactAlongPath(store, chat, index, swipeId, active);
  const unpacked = unpackAmamiState(compact, owner !== undefined, store.paid);
  if (unpacked && store.shittim && index >= SHITTIM_CHEST_MESSAGE_ID) unpacked.什亭之匣 = true;
  return unpacked;
}

// 上游改选已领奖的回复时，保留下游原有的待领差量，切回原回复仍能正常结算。
function preserveMaskedTasks(
  previous: CompactLedgerPayload | undefined, next: CompactLedgerPayload | undefined,
  existing: CompactPatchOp[] | undefined, dictionary?: string[],
) {
  if (!next?.m?.p || !previous?.m?.p || !existing?.some(([path, value]) =>
    path[0] === 'm' && path[1] === 'u' && value !== undefined)) return;
  const current = applyShared(previous, existing)?.m;
  if (!current?.p || !current.u) return;
  const before = readPaidHistory(current.p, dictionary);
  const after = readPaidHistory(next.m.p, dictionary);
  for (const [key, pending] of Object.entries(current.u)) {
    if (hasPaidTask(before, key) && hasPaidTask(after, key)) (next.m.u ??= {})[key] = pending;
  }
}

/** 提交本楼相对活动前楼的完整差量，纯继承楼不需要节点 ID。 */
export function commitLedgerStateAt(
  state: AmamiState | undefined,
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
  owner?: HostSillyTavernContext,
): boolean {
  const ctx = owner ?? getHostSillyTavernContext();
  const chat = ctx?.chat;
  if (!ctx?.chatMetadata || !chat?.length) return false;
  return batchHostSaves(ctx, () => {
    const store = migrateLegacyFloorStateToV2(ctx, owner !== undefined) ?? createEmptyLedgerStore();
    const index = resolveMessageIndex(messageId, chat);
    const message = chat[index];
    const sid = swipeId ?? message.swipe_id ?? 0;
    const active = owner && trackedChats.get(chat);
    const prev = resolveCompactAlongPath(store, chat, index - 1, undefined, active);
    const next = packAmamiState(state, true, undefined, store.paid);
    const oldNid = getMessageNodeId(message);
    const oldKey = oldNid ? `${oldNid}:${sid}` : undefined;
    const priorOps = oldKey ? store.entries[oldKey] : undefined;
    if (priorOps) preserveMaskedTasks(prev.compact, next, priorOps, store.paid);
    if (next?.b) {
      const previousLoans = oldKey && store.checkpoints[oldKey]
        ? store.checkpoints[oldKey].b
        : (priorOps?.find(([path]) => path[0] === 'b')?.[1] as CompactLedgerPayload['b']) ?? prev.compact?.b;
      reuseLoanRows(next, previousLoans);
    }
    const needsExperienceAnchor = Boolean(next?.e && !prev.compact?.e);
    const checkpoint = !prev.compact || needsExperienceAnchor || prev.stepsSinceCheckpoint + 1 >= CHECKPOINT_INTERVAL;
    const ops = !checkpoint && next ? diffShared(prev.compact, next) : [];
    const empty = !next || (checkpoint ? compactValuesEqual(prev.compact, next) : !ops.length);
    const nid = empty ? oldNid : ensureMessageNodeId(message, chat, active?.usedNids, ctx);
    const key = `${nid}:${sid}`;
    const oldPaid = store.paid && (store.checkpoints[key]?.m?.p ?? paidInPatch(store.entries[key]));
    if (empty) {
      if (!nid || (!Object.hasOwn(store.entries, key) && !Object.hasOwn(store.checkpoints, key))) return false;
      delete store.entries[key];
      delete store.checkpoints[key];
    } else if (checkpoint) {
      if (!store.entries[key] && compactValuesEqual(store.checkpoints[key], next)) return false;
      delete store.entries[key];
      store.checkpoints[key] = next;
    } else {
      if (!store.checkpoints[key] && compactValuesEqual(store.entries[key], ops)) return false;
      delete store.checkpoints[key];
      store.entries[key] = ops;
    }
    const previousDictionary = store.paid;
    if (!store.paid && Array.isArray(next?.m?.p) && next.m.p.length >= PAID_DICTIONARY_THRESHOLD) {
      internPaidTasks(store);
    } else if (oldPaid !== undefined && next?.m?.p !== store.paid?.length && !compactValuesEqual(oldPaid, next?.m?.p)) {
      prunePaidTasks(store);
    }
    invalidateLedgerFrom(previousDictionary === store.paid ? index : 0, chat);
    saveLedgerStore(store, ctx);
    return true;
  });
}

/** 宿主已移除 swipe，后续分支沿用原条目类型与值，只前移键。 */
export function removeLedgerSwipe(messageId: number, swipeId: number, ctx = getHostSillyTavernContext()): void {
  const chat = ctx?.chat;
  const message = chat?.[messageId];
  if (!ctx || !chat || !message) return;
  invalidateLedgerFrom(messageId, chat);
  const store = readLedgerStoreWithoutMigration(ctx);
  const nid = getMessageNodeId(message);
  if (!store || !nid) return;
  let changed = false;
  const remaining = message.swipes?.length ?? 1;
  for (const bucket of [store.entries, store.checkpoints]) {
    for (let sid = swipeId; sid <= remaining; sid++) {
      const key = `${nid}:${sid}`;
      if (!Object.hasOwn(bucket, key)) continue;
      if (sid > swipeId) bucket[`${nid}:${sid - 1}`] = bucket[key];
      delete bucket[key];
      changed = true;
    }
  }
  if (changed) {
    const previousDictionary = store.paid;
    prunePaidTasks(store);
    if (previousDictionary !== store.paid) invalidateLedgerFrom(0, chat);
    saveLedgerStore(store, ctx);
  }
}

/** 删除已被删楼或删 swipe 淘汰的孤儿账本条目，保证 chatMetadata 始终紧凑。 */
export function pruneOrphanLedgerEntries(
  ctx = getHostSillyTavernContext(),
  structureChanged = false,
  store?: AmamiLedgerStoreV2,
): number {
  const chat = ctx?.chat;
  if (!ctx || !chat) return 0;
  const tracked = trackedChats.get(chat);
  const before = tracked?.order;
  const cut = before && chat.length && before.length > chat.length && before[0] !== chat[0] &&
      tracked.chatId === getHostChatId(ctx) ? before.indexOf(chat[0]) : 0;
  store ??= readLedgerStoreWithoutMigration(ctx);
  if (tracked) {
    if (store && !structureChanged && tracked.prunedStore === store) return 0;
    if (before === tracked.order && (structureChanged || before.length !== chat.length)) tracked.order = chat.slice();
    tracked.prunedStore = store;
  }
  if (!store) return 0;

  // 整段裁头时，第一条保留消息继承的是裁掉的最后一楼，不能跳过检查点后的奖励和还款。
  if (cut > 0 && before) {
    const base = resolveCompactAlongPath(store, before, cut - 1).compact;
    if (base) {
      const first = chat[0];
      const nid = ensureMessageNodeId(first, chat, tracked?.usedNids, ctx);
      const count = Math.max(first.swipes?.length ?? 1, (first.swipe_id ?? 0) + 1);
      for (let sid = 0; sid < count; sid++) {
        const key = `${nid}:${sid}`;
        if (store.checkpoints[key]) continue;
        const ops = store.entries[key];
        const root = ops ? applyShared(base, ops) : base;
        if (root) store.checkpoints[key] = root;
        delete store.entries[key];
      }
    }
  }

  const liveNodes = new Map<string, number>();
  for (const message of chat) {
    const nid = getMessageNodeId(message);
    if (!nid) continue;
    const swipeCount = Math.max(message.swipes?.length ?? 1, (message.swipe_id ?? 0) + 1);
    liveNodes.set(nid, swipeCount);
  }

  const isOrphanKey = (key: string): boolean => {
    const sep = key.lastIndexOf(':');
    const nid = sep >= 0 ? key.slice(0, sep) : key;
    const sid = sep >= 0 ? Number(key.slice(sep + 1)) : 0;
    const maxSwipes = liveNodes.get(nid);
    return maxSwipes === undefined || !Number.isInteger(sid) || sid < 0 || sid >= maxSwipes;
  };

  // 旧档只剩无根差量时，尽量用尚未清除的检查点补根。
  const orphanCheckpoints: CompactLedgerPayload[] = [];
  if (cut <= 0 && !(before && before.length > chat.length && before[0] === chat[0])) {
    for (const [key, checkpoint] of Object.entries(store.checkpoints)) {
      if (isOrphanKey(key)) orphanCheckpoints.push(checkpoint);
    }
  }

  if (orphanCheckpoints.length > 0) {
    const anchorBase = orphanCheckpoints.findLast(cp => Boolean(cp.e)) ?? orphanCheckpoints.at(-1);
    for (const message of chat) {
      const nid = getMessageNodeId(message);
      if (!nid) continue;
      // 同楼各候选都从前楼出发，不能只给当前显示的候选补根。
      for (let sid = 0; sid < liveNodes.get(nid)!; sid++) {
        const key = `${nid}:${sid}`;
        if (!store.entries[key] || store.checkpoints[key]) continue;
        const sunk = applyShared(anchorBase, store.entries[key]);
        if (sunk) {
          store.checkpoints[key] = sunk;
          delete store.entries[key];
        }
      }
      if (store.checkpoints[`${nid}:${message.swipe_id ?? 0}`]) break;
    }
  }

  let removed = 0;
  for (const bucket of [store.entries, store.checkpoints] as const) {
    for (const key of Object.keys(bucket)) {
      if (isOrphanKey(key)) {
        delete bucket[key];
        removed += 1;
      }
    }
  }

  if (removed > 0) {
    prunePaidTasks(store);
    invalidateLedgerFrom(0, chat);
    saveLedgerStore(store, ctx);
  }
  return removed;
}

function syncShittimChatVariable(granted: boolean): void {
  const current = readChatVariablesSafe()[SHITTIM_CHAT_VARIABLE_KEY];
  if (Boolean(current) !== granted) {
    writeChatVariableSafe(SHITTIM_CHAT_VARIABLE_KEY, granted);
  }
}

/** 统一维护第 2 楼什亭之匣领取状态，按需为旧世界书在活跃楼层维护兼容键。 */
export function syncShittimChestState(ctx = getHostSillyTavernContext(), migratedStore?: AmamiLedgerStoreV2): boolean {
  const chat = ctx?.chat;
  if (!ctx || !chat) return false;
  return batchHostSaves(ctx, () => syncShittimFloors(ctx, chat, migratedStore));
}

function syncShittimFloors(ctx: HostSillyTavernContext, chat: HostChatMessage[], migratedStore?: AmamiLedgerStoreV2): boolean {
  const granted = hasFloor2ShittimReply(chat);
  let changed = false;

  const store = migratedStore ?? (granted ? getOrCreateLedgerStore(ctx) : readLedgerStoreWithoutMigration(ctx));
  if (store && Boolean(store.shittim) !== granted) {
    if (granted) store.shittim = true;
    else delete store.shittim;
    saveLedgerStore(store, ctx);
    changed = true;
  }

  syncShittimChatVariable(granted);

  // 兼容尚未更新为读聊天变量的旧世界书 uid 0（检查 id: -1 / -2 的 _amamiState.什亭之匣）。
  const compatNeeded = needsLegacyShittimFloorFlag();
  let chatMutated = false;
  const targets = new Set<HostChatMessage>();
  if (granted && compatNeeded) {
    targets.add(chat[SHITTIM_CHEST_MESSAGE_ID]);
    targets.add(chat[chat.length - 1]);
    if (chat.length - 2 >= SHITTIM_CHEST_MESSAGE_ID) targets.add(chat[chat.length - 2]);
  }
  const visit = compatFloors?.chat === chat && compatFloors.store === store
    ? new Set([...compatFloors.targets, ...targets])
    : store ? chat : targets;
  compatFloors = { chat, store, targets };
  for (const msg of visit) {
    const swipeId = msg.swipe_id ?? 0;
    if (targets.has(msg)) {
      const slots = Array.isArray(msg.variables) ? msg.variables : (msg.variables = getSwipeVariablesArray(msg));
      while (slots.length <= swipeId) slots.push({});
      if (!isPlainObject(slots[swipeId])) slots[swipeId] = {};
      const slot = slots[swipeId];
      if (!isPlainObject(slot[AMAMI_STATE_KEY]) || slot[AMAMI_STATE_KEY].什亭之匣 !== true || Object.keys(slot[AMAMI_STATE_KEY]).length !== 1) {
        slot[AMAMI_STATE_KEY] = { 什亭之匣: true };
        chatMutated = true;
      }
    } else if (store && msg.variables) {
      for (const slot of getSwipeVariablesArray(msg)) {
        if (isPlainObject(slot) && Object.hasOwn(slot, AMAMI_STATE_KEY)) {
          // 仅清理已经完成 V2 迁移后的旧兼容键或不再需要的标记。
          delete slot[AMAMI_STATE_KEY];
          chatMutated = true;
        }
      }
    }
  }

  if (chatMutated) {
    scheduleHostChatSave(ctx);
    changed = true;
  }
  return changed;
}
