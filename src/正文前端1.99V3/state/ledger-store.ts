import { CHAT_ADMISSION_IDENTITY_VARIABLE_KEY } from '../../性斗学园测试版/shared/admissionIdentity';
import {
  applyCompactOps,
  diffCompact,
  isPlainObject,
  packAmamiState,
  unpackAmamiState,
  type CompactLedgerPayload,
  type CompactPatchOp,
} from './compact';
import {
  getHostChatId,
  getHostWorldbookApi,
  readChatVariablesSafe,
  readHostChat,
  readHostChatMetadata,
  scheduleHostChatSave,
  writeChatVariableSafe,
  writeHostChatMetadataField,
  type HostChatMessage,
} from './host-context';
import { AMAMI_STATE_KEY, LEGACY_ROOT_KEYS, migrateAmamiState, type AmamiState, type StateDelta } from './model';

export const LEDGER_METADATA_KEY = 'amami_ledger_v2';
export const MESSAGE_NODE_ID_EXTRA_KEY = 'amami_nid';
export const SHITTIM_CHAT_VARIABLE_KEY = '什亭之匣';
export const SHITTIM_CHEST_MESSAGE_ID = 2;
const CHECKPOINT_INTERVAL = 20;

export interface AmamiLedgerStoreV2 {
  version: 2;
  /** 按 `${nodeId}:${swipeId}` 存储相对前楼选中分支的稀疏变动；无变动不写条目。 */
  entries: Record<string, CompactPatchOp[]>;
  /** 0 楼或每隔 CHECKPOINT_INTERVAL 步存一份完整紧凑快照，保证任意楼层回放均为常数步数。 */
  checkpoints: Record<string, CompactLedgerPayload>;
  /** 第 2 楼助手回复是否已完成（同时同步到聊天变量 `什亭之匣`）。 */
  shittim?: boolean;
}

let legacyShittimFloorFlagNeeded = true;
let checkedWorldbookCacheKey = '';

export function setLegacyShittimFloorFlagNeededForTests(needed: boolean): void {
  legacyShittimFloorFlagNeeded = needed;
  checkedWorldbookCacheKey = '__test_override__';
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
    const cacheKey = `${getHostChatId()}::${primary}`;
    if (!force && cacheKey === checkedWorldbookCacheKey) {
      return legacyShittimFloorFlagNeeded;
    }
    if (!primary) {
      checkedWorldbookCacheKey = cacheKey;
      legacyShittimFloorFlagNeeded = false;
      return false;
    }
    const entries = await getWorldbook(primary);
    const needed = Array.isArray(entries)
      ? entries.some(entry => entry?.enabled !== false && typeof entry?.content === 'string' && entry.content.includes('_amamiState.什亭之匣'))
      : true;
    checkedWorldbookCacheKey = cacheKey;
    legacyShittimFloorFlagNeeded = needed;
    return needed;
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

function generateUniqueNodeId(chat: readonly HostChatMessage[]): string {
  const used = new Set<string>();
  for (const message of chat) {
    const nid = getMessageNodeId(message);
    if (nid) used.add(nid);
  }
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const candidate = `n${Math.random().toString(36).slice(2, 9)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `n${Date.now().toString(36)}${chat.length.toString(36)}`;
}

/** 仅在消息实际发生账本变动时打上 8 位不可变节点 ID，并镜像到已有 swipe_info，避免切 swipe 后丢失。 */
export function ensureMessageNodeId(message: HostChatMessage, chat: readonly HostChatMessage[]): string {
  let nid = getMessageNodeId(message);
  let mutated = false;
  if (!nid) {
    nid = generateUniqueNodeId(chat);
    mutated = true;
  }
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
  if (mutated) scheduleHostChatSave();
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
  const result: Record<string, any> = structuredClone(base);
  for (const change of delta.changes ?? []) {
    if (!Array.isArray(change.path) || change.path.length === 0) continue;
    let target: Record<string, any> = result;
    for (let i = 0; i < change.path.length - 1; i += 1) {
      const key = change.path[i];
      const nextKey = change.path[i + 1];
      if (target[key] === null || typeof target[key] !== 'object') {
        target[key] = /^\d+$/.test(nextKey) ? [] : {};
      }
      target = target[key];
    }
    const leaf = change.path[change.path.length - 1];
    if (change.remove) delete target[leaf];
    else target[leaf] = structuredClone(change.value);
  }
  return result as Omit<AmamiState, 'delta'>;
}

function readLegacyEnvelope(data: Record<string, any>, previous: Omit<AmamiState, 'delta'>): Omit<AmamiState, 'delta'> {
  const clone: Record<string, any> = { ...data };
  if (clone[AMAMI_STATE_KEY]) clone[AMAMI_STATE_KEY] = structuredClone(clone[AMAMI_STATE_KEY]);
  migrateAmamiState(clone);
  const state: AmamiState | undefined = clone[AMAMI_STATE_KEY];
  if (!state) return structuredClone(previous);
  const { delta, ...full } = state;
  const result = delta ? { ...applyLegacyDeltaSafe(previous, delta), ...structuredClone(full) } : structuredClone(full);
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
): T {
  const chat = readHostChat();
  const chatLength = chat?.length ?? 1;
  const resolvedId =
    messageId === 'latest'
      ? Math.max(0, chatLength - 1)
      : messageId < 0
        ? Math.max(0, chatLength + messageId)
        : messageId;
  const store = readLedgerStoreWithoutMigration();
  const shittimActive = Boolean(store?.shittim || hasFloor2ShittimReply(chat));
  const copy: Record<string, any> = { ...data };
  if (copy[AMAMI_STATE_KEY]) {
    copy[AMAMI_STATE_KEY] = { ...copy[AMAMI_STATE_KEY] };
  }
  stripHeavyAmamiFieldsInPlace(copy, resolvedId, shittimActive, chatLength);
  return copy as T;
}

export function readLedgerStoreWithoutMigration(): AmamiLedgerStoreV2 | undefined {
  const meta = readHostChatMetadata();
  if (!meta) return undefined;
  const raw = meta[LEDGER_METADATA_KEY];
  return isValidLedgerStore(raw) ? raw : undefined;
}

function saveLedgerStore(store: AmamiLedgerStoreV2, immediate = false): void {
  writeHostChatMetadataField(LEDGER_METADATA_KEY, store, immediate);
}

/** 一次性把老存档中分散在各楼层/swipe 变量里的 `_amamiState` 迁入 `chatMetadata.amami_ledger_v2` 并清理楼层冗余。 */
export function migrateLegacyFloorStateToV2(): AmamiLedgerStoreV2 | undefined {
  const meta = readHostChatMetadata();
  const chat = readHostChat();
  if (!meta || !chat) return undefined;

  const existing = readLedgerStoreWithoutMigration();
  if (existing) return existing;

  const store = createEmptyLedgerStore();
  let foundLegacyIdentity: string | undefined;
  let foundLegacyShittim = hasFloor2ShittimReply(chat);
  let migratedAny = false;

  if (hasAnyLegacyFloorLedger(chat)) {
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
        if (envelope.identity?.id && !foundLegacyIdentity) {
          foundLegacyIdentity = envelope.identity.id;
        }
        if (envelope.什亭之匣 === true) {
          foundLegacyShittim = true;
        }
        const compact = packAmamiState(envelope);
        if (compact) {
          const ops = diffCompact(previousCompact, compact);
          if (messageId === 0 || previousCompact === undefined) {
            const nid = ensureMessageNodeId(message, chat);
            store.checkpoints[`${nid}:${swipeId}`] = compact;
            migratedAny = true;
            if (swipeId === activeSwipe) stepsSinceCheckpoint = 0;
          } else if (ops.length > 0) {
            const nid = ensureMessageNodeId(message, chat);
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

    // 迁入 V2 后，清理所有历史楼层变量里的重型账本字段，仅按需在活跃楼层保留 17 字节什亭之匣兼容标记。
    let chatStripped = false;
    for (let messageId = 0; messageId < chat.length; messageId += 1) {
      const swipesVars = getSwipeVariablesArray(chat[messageId]);
      for (const swipeData of swipesVars) {
        if (stripHeavyAmamiFieldsInPlace(swipeData, messageId, foundLegacyShittim, chat.length)) {
          chatStripped = true;
        }
      }
    }
    if (chatStripped) scheduleHostChatSave();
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
    saveLedgerStore(store);
    return store;
  }
  return undefined;
}

export function getOrCreateLedgerStore(): AmamiLedgerStoreV2 | undefined {
  const existing = readLedgerStoreWithoutMigration();
  if (existing) return existing;
  const migrated = migrateLegacyFloorStateToV2();
  if (migrated) return migrated;
  const meta = readHostChatMetadata();
  if (!meta) return undefined;
  const fresh = createEmptyLedgerStore();
  saveLedgerStore(fresh);
  return fresh;
}

export function resolveMessageIndex(messageId: number | 'latest', chat: readonly HostChatMessage[]): number {
  if (chat.length === 0) return -1;
  if (messageId === 'latest') return chat.length - 1;
  if (messageId < 0) return Math.max(0, chat.length + messageId);
  return Math.min(chat.length - 1, Math.max(0, messageId));
}

function resolveCompactAlongPath(
  store: AmamiLedgerStoreV2,
  chat: readonly HostChatMessage[],
  targetIndex: number,
  targetSwipeId?: number,
): { compact: CompactLedgerPayload | undefined; stepsSinceCheckpoint: number } {
  if (targetIndex < 0 || chat.length === 0) {
    return { compact: undefined, stepsSinceCheckpoint: 0 };
  }
  const end = Math.min(targetIndex, chat.length - 1);
  const keys: string[] = [];
  let lastCheckpointIdx = -1;

  for (let i = 0; i <= end; i += 1) {
    const msg = chat[i];
    const nid = getMessageNodeId(msg);
    if (!nid) continue;
    const sid = i === end && targetSwipeId !== undefined ? targetSwipeId : (msg.swipe_id ?? 0);
    const key = `${nid}:${sid}`;
    if (Object.hasOwn(store.checkpoints, key)) {
      lastCheckpointIdx = keys.length;
      keys.push(key);
    } else if (Object.hasOwn(store.entries, key)) {
      keys.push(key);
    }
  }

  let current: CompactLedgerPayload | undefined =
    lastCheckpointIdx >= 0 ? structuredClone(store.checkpoints[keys[lastCheckpointIdx]]) : undefined;
  let steps = 0;
  for (let j = lastCheckpointIdx + 1; j < keys.length; j += 1) {
    const ops = store.entries[keys[j]];
    if (ops) {
      current = applyCompactOps(current, ops);
      steps += 1;
    }
  }
  return { compact: current, stepsSinceCheckpoint: steps };
}

/** 从 chatMetadata.amami_ledger_v2 读取任意 (messageId, swipeId) 的完整运行时账本，常数时间无需深拷贝全聊天。 */
export function resolveLedgerStateAt(
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
): AmamiState | undefined {
  const chat = readHostChat();
  if (!chat || chat.length === 0) return undefined;
  const store = readLedgerStoreWithoutMigration() ?? migrateLegacyFloorStateToV2();
  if (!store) return undefined;
  const index = resolveMessageIndex(messageId, chat);
  if (index < 0) return undefined;
  const { compact } = resolveCompactAlongPath(store, chat, index, swipeId);
  const unpacked = unpackAmamiState(compact);
  if (!unpacked) return undefined;
  if (store.shittim && index >= SHITTIM_CHEST_MESSAGE_ID) {
    unpacked.什亭之匣 = true;
  }
  return unpacked;
}

/** 把内存中的账本提交到 chatMetadata.amami_ledger_v2；未变动时不写任何条目，也不污染楼层变量。 */
export function commitLedgerStateAt(
  state: AmamiState | undefined,
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
): boolean {
  const chat = readHostChat();
  if (!chat || chat.length === 0) return false;
  const store = getOrCreateLedgerStore();
  if (!store) return false;
  const index = resolveMessageIndex(messageId, chat);
  if (index < 0) return false;
  const message = chat[index];
  const resolvedSwipe = swipeId ?? message.swipe_id ?? 0;

  const nextCompact = packAmamiState(state);
  const prevResolved =
    index > 0
      ? resolveCompactAlongPath(store, chat, index - 1)
      : { compact: undefined, stepsSinceCheckpoint: 0 };

  const existingNid = getMessageNodeId(message);
  const existingKey = existingNid ? `${existingNid}:${resolvedSwipe}` : undefined;

  if (!nextCompact) {
    if (existingKey && (Object.hasOwn(store.entries, existingKey) || Object.hasOwn(store.checkpoints, existingKey))) {
      delete store.entries[existingKey];
      delete store.checkpoints[existingKey];
      saveLedgerStore(store);
      return true;
    }
    return false;
  }

  const ops = diffCompact(prevResolved.compact, nextCompact);
  if (index > 0 && prevResolved.compact !== undefined && ops.length === 0) {
    // 当前楼层与前楼选中分支完全一致：无需存储条目，清理可能存在的旧条目。
    if (existingKey && (Object.hasOwn(store.entries, existingKey) || Object.hasOwn(store.checkpoints, existingKey))) {
      delete store.entries[existingKey];
      delete store.checkpoints[existingKey];
      saveLedgerStore(store);
      return true;
    }
    return false;
  }

  const nid = ensureMessageNodeId(message, chat);
  const key = `${nid}:${resolvedSwipe}`;
  const shouldStoreCheckpoint =
    index === 0 ||
    prevResolved.compact === undefined ||
    prevResolved.stepsSinceCheckpoint + 1 >= CHECKPOINT_INTERVAL;

  if (shouldStoreCheckpoint) {
    const unchanged =
      !Object.hasOwn(store.entries, key) &&
      JSON.stringify(store.checkpoints[key]) === JSON.stringify(nextCompact);
    if (unchanged) return false;
    delete store.entries[key];
    store.checkpoints[key] = nextCompact;
  } else {
    const unchanged =
      !Object.hasOwn(store.checkpoints, key) &&
      JSON.stringify(store.entries[key]) === JSON.stringify(ops);
    if (unchanged) return false;
    delete store.checkpoints[key];
    store.entries[key] = ops;
  }

  saveLedgerStore(store);
  return true;
}

/** 删除已被删楼或删 swipe 淘汰的孤儿账本条目，保证 chatMetadata 始终紧凑。 */
export function pruneOrphanLedgerEntries(): number {
  const chat = readHostChat();
  const store = readLedgerStoreWithoutMigration();
  if (!chat || !store) return 0;

  const liveNodes = new Map<string, number>();
  for (const message of chat) {
    const nid = getMessageNodeId(message);
    if (!nid) continue;
    const swipeCount = Math.max(message.swipes?.length ?? 1, (message.swipe_id ?? 0) + 1);
    liveNodes.set(nid, swipeCount);
  }

  let removed = 0;
  for (const bucket of [store.entries, store.checkpoints] as const) {
    for (const key of Object.keys(bucket)) {
      const sep = key.lastIndexOf(':');
      const nid = sep >= 0 ? key.slice(0, sep) : key;
      const sid = sep >= 0 ? Number(key.slice(sep + 1)) : 0;
      const maxSwipes = liveNodes.get(nid);
      if (maxSwipes === undefined || !Number.isInteger(sid) || sid < 0 || sid >= maxSwipes) {
        delete bucket[key];
        removed += 1;
      }
    }
  }

  if (removed > 0) {
    saveLedgerStore(store);
  }
  return removed;
}

function syncShittimChatVariable(granted: boolean): void {
  const current = readChatVariablesSafe()[SHITTIM_CHAT_VARIABLE_KEY];
  if (Boolean(current) !== granted) {
    writeChatVariableSafe(SHITTIM_CHAT_VARIABLE_KEY, granted);
  }
}

/** 统一维护第 2 楼什亭之匣领取状态：写入聊天变量与 chatMetadata，并按需为旧世界书在活跃楼层维护 17 字节兼容键。 */
export function syncShittimChestState(): boolean {
  const chat = readHostChat();
  if (!chat) return false;
  const granted = hasFloor2ShittimReply(chat);
  let changed = false;

  const store = granted ? getOrCreateLedgerStore() : readLedgerStoreWithoutMigration();
  if (store && Boolean(store.shittim) !== granted) {
    if (granted) store.shittim = true;
    else delete store.shittim;
    saveLedgerStore(store);
    changed = true;
  }

  syncShittimChatVariable(granted);

  // 兼容尚未更新为读聊天变量的旧世界书 uid 0（检查 id: -1 / -2 的 _amamiState.什亭之匣）。
  const compatNeeded = needsLegacyShittimFloorFlag();
  let chatMutated = false;
  const targetIndices = new Set<number>();
  if (granted && compatNeeded) {
    if (chat.length > SHITTIM_CHEST_MESSAGE_ID) targetIndices.add(SHITTIM_CHEST_MESSAGE_ID);
    if (chat.length - 1 >= SHITTIM_CHEST_MESSAGE_ID) targetIndices.add(chat.length - 1);
    if (chat.length - 2 >= SHITTIM_CHEST_MESSAGE_ID) targetIndices.add(chat.length - 2);
  }

  for (let i = 0; i < chat.length; i += 1) {
    const msg = chat[i];
    const swipeId = msg.swipe_id ?? 0;
    const wantCompat = targetIndices.has(i);
    if (wantCompat) {
      if (!Array.isArray(msg.variables)) {
        msg.variables = getSwipeVariablesArray(msg);
      }
      while (msg.variables.length <= swipeId) msg.variables.push({});
      if (!isPlainObject(msg.variables[swipeId])) msg.variables[swipeId] = {};
      const slot = msg.variables[swipeId];
      if (!isPlainObject(slot[AMAMI_STATE_KEY]) || slot[AMAMI_STATE_KEY].什亭之匣 !== true || Object.keys(slot[AMAMI_STATE_KEY]).length !== 1) {
        slot[AMAMI_STATE_KEY] = { 什亭之匣: true };
        chatMutated = true;
      }
    } else if (Array.isArray(msg.variables) || isPlainObject(msg.variables)) {
      for (const slot of getSwipeVariablesArray(msg)) {
        if (isPlainObject(slot) && Object.hasOwn(slot, AMAMI_STATE_KEY)) {
          // 仅清理已经完成 V2 迁移后的旧兼容键或不再需要的标记。
          if (readLedgerStoreWithoutMigration()) {
            delete slot[AMAMI_STATE_KEY];
            chatMutated = true;
          }
        }
      }
    }
  }

  if (chatMutated) {
    scheduleHostChatSave();
    changed = true;
  }
  return changed;
}
