import {
  getHostChatId,
  getRuntimeWindows,
  readHostChat,
  scheduleHostChatSave,
  type HostChatMessage,
} from '../state/host-context';
import { isPlainObject } from '../state/compact';
import type { DialogueMapEntry, DialogueMapKind, StoredDialogueMap } from '../types/narrative';
import { DIALOGUE_MAP_DATA_KEY, hashDialogueMapSource } from './dialogue-map';

export const DIALOGUE_MAP_EXTRA_KEY = 'bp_dmap_v2';
export const HOT_DIALOGUE_MAP_AI_FLOOR_COUNT = 10;

const ARCHIVE_NAMESPACE = 'amami-dialogue-map';
const ARCHIVE_TABLE = 'maps';
const BROWSER_ARCHIVE_DB = 'amami-dialogue-map-v1';

const KIND_TO_CODE: Record<DialogueMapKind, 0 | 1 | 2 | 3> = {
  speech: 0,
  narration: 1,
  sfx: 2,
  action: 3,
};

const CODE_TO_KIND: Record<number, DialogueMapKind> = {
  0: 'speech',
  1: 'narration',
  2: 'sfx',
  3: 'action',
};

/**
 * 紧凑元组：[p, anchor, speaker, focus?, kindCode?, lineStart?, lineEnd?]
 * - focus 为 0 时表示与 speaker 相同；
 * - kindCode 为 0 时表示 'speech'；
 * - 尾部连续的默认值自动裁剪。
 */
export type CompactDialogueTuple = [
  p: number | null,
  anchor: string,
  speaker: string | null,
  focus?: string | null | 0,
  kindCode?: 0 | 1 | 2 | 3,
  lineStart?: string | null,
  lineEnd?: string | null,
];

export interface CompactStoredDialogueMapV2 {
  v: 2;
  h: string;
  e: CompactDialogueTuple[];
}

export interface DialogueMapArchiveBackend {
  kind: 'tauritavern' | 'indexeddb' | 'memory';
  read(key: string): Promise<CompactStoredDialogueMapV2 | null>;
  write(key: string, value: CompactStoredDialogueMapV2): Promise<boolean>;
}

let cachedArchiveBackendPromise: Promise<DialogueMapArchiveBackend | null> | null = null;
let testArchiveBackendOverride: DialogueMapArchiveBackend | null = null;

export function setDialogueMapArchiveBackendForTests(backend: DialogueMapArchiveBackend | null): void {
  testArchiveBackendOverride = backend;
  cachedArchiveBackendPromise = null;
}

export function packDialogueMap(stored: StoredDialogueMap): CompactStoredDialogueMapV2 {
  const packedEntries: CompactDialogueTuple[] = stored.entries.map(entry => {
    const focusVal: string | null | 0 = entry.focus === entry.speaker ? 0 : entry.focus;
    const kindCode = KIND_TO_CODE[entry.kind] ?? 0;
    const lineStart = entry.line_start && entry.line_start !== entry.anchor ? entry.line_start : null;
    const lineEnd = entry.line_end && entry.line_end !== entry.anchor ? entry.line_end : null;
    const tuple: any[] = [entry.p, entry.anchor, entry.speaker, focusVal, kindCode, lineStart, lineEnd];
    // 裁剪尾部默认值（null 或 0）以最小化体积。
    while (tuple.length > 3) {
      const tail = tuple[tuple.length - 1];
      if (tail === null || tail === undefined || tail === 0) tuple.pop();
      else break;
    }
    return tuple as CompactDialogueTuple;
  });
  return {
    v: 2,
    h: stored.sourceHash,
    e: packedEntries,
  };
}

export function isCompactDialogueMapV2(value: unknown): value is CompactStoredDialogueMapV2 {
  return isPlainObject(value) && value.v === 2 && typeof value.h === 'string' && Array.isArray(value.e);
}

function sameCompactMap(old: unknown, packed: CompactStoredDialogueMapV2) {
  if (old === packed) return true;
  if (!isCompactDialogueMapV2(old) || old.h !== packed.h || old.e.length !== packed.e.length) return false;
  return packed.e.every((tuple, index) => {
    const row = old.e[index];
    return Array.isArray(row) && row.length === tuple.length && tuple.every((value, column) => row[column] === value);
  });
}

export function unpackDialogueMap(value: unknown): StoredDialogueMap | null {
  if (isCompactDialogueMapV2(value)) {
    const entries: DialogueMapEntry[] = [];
    for (let idx = 0; idx < value.e.length; idx += 1) {
      const row = value.e[idx];
      if (!Array.isArray(row) || row.length < 3) continue;
      const p = typeof row[0] === 'number' && Number.isInteger(row[0]) && row[0] >= 1 ? row[0] : null;
      const anchor = typeof row[1] === 'string' ? row[1] : '';
      const speaker = typeof row[2] === 'string' ? row[2] : null;
      const rawFocus = row.length > 3 ? row[3] : 0;
      const focus = rawFocus === 0 || rawFocus === undefined ? speaker : typeof rawFocus === 'string' ? rawFocus : null;
      const kindCode = row.length > 4 && typeof row[4] === 'number' ? row[4] : 0;
      const kind: DialogueMapKind = CODE_TO_KIND[kindCode] ?? 'speech';
      const line_start = row.length > 5 && typeof row[5] === 'string' ? row[5] : anchor || null;
      const line_end = row.length > 6 && typeof row[6] === 'string' ? row[6] : anchor || null;
      entries.push({
        i: idx + 1,
        p,
        line_start,
        line_end,
        anchor,
        speaker,
        focus,
        kind,
      });
    }
    return {
      version: 1,
      sourceHash: value.h,
      entries,
    };
  }
  if (isPlainObject(value) && value.version === 1 && typeof value.sourceHash === 'string' && Array.isArray(value.entries)) {
    return value as unknown as StoredDialogueMap;
  }
  return null;
}

export function readMessageDialogueMapFromExtra(
  message: HostChatMessage | Record<string, any> | undefined,
  swipeId?: number,
): unknown {
  if (!message || typeof message !== 'object') return undefined;
  const activeSwipe = typeof message.swipe_id === 'number' && message.swipe_id >= 0 ? message.swipe_id : 0;
  const sid = swipeId ?? activeSwipe;
  if (Array.isArray(message.swipe_info)) {
    const fromSwipe = message.swipe_info[sid]?.extra?.[DIALOGUE_MAP_EXTRA_KEY];
    if (fromSwipe !== undefined) return fromSwipe;
  }
  if (sid === activeSwipe) {
    const fromExtra = message.extra?.[DIALOGUE_MAP_EXTRA_KEY];
    if (fromExtra !== undefined) return fromExtra;
  }
  return undefined;
}

function getSwipeVariablesSlots(message: HostChatMessage): Record<string, any>[] {
  if (Array.isArray(message.variables)) return message.variables;
  if (isPlainObject(message.variables)) {
    return Object.values(message.variables).filter(isPlainObject);
  }
  return [];
}

/**
 * 把提取好的台词映射以紧凑格式写入 message.extra / swipe_info[swipeId].extra，并可同时清理正文中的行内标签。
 * 全程不触碰 message.variables，彻底消除与 MVU / 账本的覆盖竞态；也绝不写入用户消息。
 */
export function persistDialogueMapToMessageExtra(
  messageId: number,
  stored: StoredDialogueMap | null,
  cleanedMessage?: string,
  swipeId?: number,
): boolean {
  const chat = readHostChat();
  const msg = chat?.[messageId];
  if (!msg) return false;
  let mutated = false;

  const activeSwipe = typeof msg.swipe_id === 'number' && msg.swipe_id >= 0 ? msg.swipe_id : 0;
  const sid = swipeId ?? activeSwipe;

  if (cleanedMessage !== undefined) {
    if (sid === activeSwipe && msg.mes !== cleanedMessage) {
      msg.mes = cleanedMessage;
      mutated = true;
    }
    if (Array.isArray(msg.swipes) && sid < msg.swipes.length && msg.swipes[sid] !== cleanedMessage) {
      msg.swipes[sid] = cleanedMessage;
      mutated = true;
    }
  }

  // 只为非用户消息保存台词映射；用户消息不需要也不应携带台词映射。
  if (stored !== null && msg.is_user !== true) {
    const packed = packDialogueMap(stored);
    const activeExtra = sid === activeSwipe ? (isPlainObject(msg.extra) ? msg.extra : (msg.extra = {})) : null;
    const swipe = Array.isArray(msg.swipe_info) ? msg.swipe_info[sid] : null;
    const swipeExtra = isPlainObject(swipe) ? (isPlainObject(swipe.extra) ? swipe.extra : (swipe.extra = {})) : null;
    const activeMap = activeExtra?.[DIALOGUE_MAP_EXTRA_KEY];
    const swipeMap = swipeExtra?.[DIALOGUE_MAP_EXTRA_KEY];
    const activeMatches = activeExtra !== null && sameCompactMap(activeMap, packed);
    const swipeMatches =
      swipeExtra !== null && (swipeMap === activeMap ? activeMatches : sameCompactMap(swipeMap, packed));
    const shared = activeMatches ? activeMap : swipeMatches ? swipeMap : packed;
    if (activeExtra && !activeMatches) {
      activeExtra[DIALOGUE_MAP_EXTRA_KEY] = shared;
      mutated = true;
    }
    if (swipeExtra && !swipeMatches) {
      swipeExtra[DIALOGUE_MAP_EXTRA_KEY] = shared;
      mutated = true;
    }
  }

  // 顺手清掉当前楼层旧变量槽中的 baipo_dialogue_map_v1，防止继续污染 message.variables。
  const varsSlots = getSwipeVariablesSlots(msg);
  for (const slot of varsSlots) {
    if (isPlainObject(slot) && Object.hasOwn(slot, DIALOGUE_MAP_DATA_KEY)) {
      delete slot[DIALOGUE_MAP_DATA_KEY];
      mutated = true;
    }
  }

  if (mutated) {
    scheduleHostChatSave();
  }
  return mutated;
}

function makeArchiveKey(chatId: string, sourceHash: string): string {
  const scope = hashDialogueMapSource(chatId || 'default').replace(/[^a-zA-Z0-9_-]/g, '');
  const hashPart = sourceHash.replace(/[^a-zA-Z0-9_-]/g, '');
  return `${scope}_${hashPart}`;
}

async function resolveArchiveBackend(): Promise<DialogueMapArchiveBackend | null> {
  if (testArchiveBackendOverride) return testArchiveBackendOverride;
  if (cachedArchiveBackendPromise) return cachedArchiveBackendPromise;
  cachedArchiveBackendPromise = (async () => {
    for (const win of getRuntimeWindows().reverse()) {
      const native = (win as any).__TAURITAVERN__;
      const isTauri = Boolean(
        native ||
          (win as any).__TAURI_RUNNING__ ||
          (win as any).__TAURI__ ||
          win.location?.hostname === 'tauri.localhost',
      );
      if (isTauri) {
        try {
          await (native?.ready ?? (win as any).__TAURITAVERN_MAIN_READY__);
        } catch {
          // Proceed to check store handle.
        }
        const storeApi = (win as any).__TAURITAVERN__?.api?.extension?.store;
        if (typeof storeApi?.tryGetJson === 'function' && typeof storeApi?.setJson === 'function') {
          return {
            kind: 'tauritavern',
            async read(key) {
              try {
                const res = await storeApi.tryGetJson({ namespace: ARCHIVE_NAMESPACE, table: ARCHIVE_TABLE, key });
                return res?.found && isCompactDialogueMapV2(res.value) ? res.value : null;
              } catch {
                return null;
              }
            },
            async write(key, value) {
              try {
                await storeApi.setJson({ namespace: ARCHIVE_NAMESPACE, table: ARCHIVE_TABLE, key, value });
                return true;
              } catch {
                return false;
              }
            },
          } satisfies DialogueMapArchiveBackend;
        }
      }
    }

    // 普通浏览器 / SillyTavern 回退 IndexedDB。
    const hostWin = getRuntimeWindows().at(-1);
    const idbFactory: IDBFactory | undefined = hostWin?.indexedDB ?? (typeof indexedDB !== 'undefined' ? indexedDB : undefined);
    if (!idbFactory) return null;

    let dbPromise: Promise<IDBDatabase> | undefined;
    const openDb = () =>
      (dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
        const req = idbFactory.open(BROWSER_ARCHIVE_DB, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(ARCHIVE_TABLE)) {
            req.result.createObjectStore(ARCHIVE_TABLE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => {
          req.result.onversionchange = () => req.result.close();
          resolve(req.result);
        };
        req.onerror = () => {
          dbPromise = undefined;
          reject(req.error);
        };
      }));

    return {
      kind: 'indexeddb',
      async read(key) {
        try {
          const db = await openDb();
          return await new Promise<CompactStoredDialogueMapV2 | null>(resolve => {
            const tx = db.transaction(ARCHIVE_TABLE, 'readonly');
            const req = tx.objectStore(ARCHIVE_TABLE).get(key);
            req.onsuccess = () => {
              const value = req.result?.value;
              resolve(isCompactDialogueMapV2(value) ? value : null);
            };
            req.onerror = () => resolve(null);
          });
        } catch {
          return null;
        }
      },
      async write(key, value) {
        try {
          const db = await openDb();
          return await new Promise<boolean>(resolve => {
            const tx = db.transaction(ARCHIVE_TABLE, 'readwrite');
            tx.objectStore(ARCHIVE_TABLE).put({ key, value });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
            tx.onabort = () => resolve(false);
          });
        } catch {
          return false;
        }
      },
    } satisfies DialogueMapArchiveBackend;
  })();
  return cachedArchiveBackendPromise;
}

export async function readArchivedDialogueMap(sourceHash: string, chatId = getHostChatId()): Promise<StoredDialogueMap | null> {
  const backend = await resolveArchiveBackend();
  if (!backend) return null;
  const compact = await backend.read(makeArchiveKey(chatId, sourceHash));
  return compact ? unpackDialogueMap(compact) : null;
}

export async function archiveCompactDialogueMap(
  compact: CompactStoredDialogueMapV2,
  chatId = getHostChatId(),
): Promise<boolean> {
  const backend = await resolveArchiveBackend();
  if (!backend) return false;
  return backend.write(makeArchiveKey(chatId, compact.h), compact);
}

/**
 * 一键迁移与分层归档当前聊天的台词映射：
 * 1. 清掉所有用户消息上被旧版继承克隆的垃圾 baipo_dialogue_map_v1；
 * 2. 把 AI 消息旧楼层变量里的 baipo_dialogue_map_v1 迁到紧凑的 message.extra.bp_dmap_v2；
 * 3. 超出最近 HOT_DIALOGUE_MAP_AI_FLOOR_COUNT (10) 楼的旧 AI 台词映射归档到本地 extension.store / IndexedDB，
 *    归档确认成功后再从 message.extra 移除，给聊天 JSONL 体积永久封顶。
 */
export async function migrateAndArchiveChatDialogueMaps(
  hotAiFloorCount = HOT_DIALOGUE_MAP_AI_FLOOR_COUNT,
): Promise<{ migrated: number; removedUserCopies: number; archived: number }> {
  const chat = readHostChat();
  if (!chat || chat.length === 0) return { migrated: 0, removedUserCopies: 0, archived: 0 };

  const aiIndices: number[] = [];
  for (let i = 0; i < chat.length; i += 1) {
    const msg = chat[i];
    if (msg && msg.is_user !== true && msg.is_system !== true) {
      aiIndices.push(i);
    }
  }
  const hotAiSet = new Set(aiIndices.slice(-hotAiFloorCount));
  const chatId = getHostChatId();
  let migrated = 0;
  let removedUserCopies = 0;
  let archived = 0;
  let chatMutated = false;

  for (let i = 0; i < chat.length; i += 1) {
    const msg = chat[i];
    if (!msg) continue;
    const activeSwipe = typeof msg.swipe_id === 'number' && msg.swipe_id >= 0 ? msg.swipe_id : 0;

    // 1. 用户消息：直接清除误克隆的 baipo_dialogue_map_v1 与 bp_dmap_v2。
    if (msg.is_user === true) {
      for (const slot of getSwipeVariablesSlots(msg)) {
        if (Object.hasOwn(slot, DIALOGUE_MAP_DATA_KEY)) {
          delete slot[DIALOGUE_MAP_DATA_KEY];
          removedUserCopies += 1;
          chatMutated = true;
        }
      }
      if (isPlainObject(msg.extra) && Object.hasOwn(msg.extra, DIALOGUE_MAP_EXTRA_KEY)) {
        delete msg.extra[DIALOGUE_MAP_EXTRA_KEY];
        removedUserCopies += 1;
        chatMutated = true;
      }
      continue;
    }

    // 2. AI 消息：先把 message.variables 里的旧 v1 搬到 message.extra / swipe_info。
    const swipeVars = Array.isArray(msg.variables)
      ? msg.variables
      : isPlainObject(msg.variables)
        ? Object.entries(msg.variables).map(([k, v]) => ({ idx: Number(k), slot: v }))
        : [];
    const normalizedSwipeVars: Array<{ idx: number; slot: Record<string, any> }> = Array.isArray(msg.variables)
      ? msg.variables.map((slot, idx) => ({ idx, slot })).filter(item => isPlainObject(item.slot))
      : (swipeVars as Array<{ idx: number; slot: Record<string, any> }>).filter(item => isPlainObject(item.slot));

    const isHot = hotAiSet.has(i);
    for (const { idx: sid, slot } of normalizedSwipeVars) {
      if (!Object.hasOwn(slot, DIALOGUE_MAP_DATA_KEY)) continue;
      const parsed = unpackDialogueMap(slot[DIALOGUE_MAP_DATA_KEY]);
      delete slot[DIALOGUE_MAP_DATA_KEY];
      chatMutated = true;
      if (!parsed || parsed.entries.length === 0) continue;
      const packed = packDialogueMap(parsed);
      if (isHot) {
        if (sid === activeSwipe) {
          if (!isPlainObject(msg.extra)) msg.extra = {};
          msg.extra[DIALOGUE_MAP_EXTRA_KEY] ??= packed;
        }
        if (Array.isArray(msg.swipe_info) && isPlainObject(msg.swipe_info[sid])) {
          if (!isPlainObject(msg.swipe_info[sid]!.extra)) msg.swipe_info[sid]!.extra = {};
          msg.swipe_info[sid]!.extra![DIALOGUE_MAP_EXTRA_KEY] ??= packed;
        }
        migrated += 1;
      } else {
        const ok = await archiveCompactDialogueMap(packed, chatId);
        if (ok) {
          archived += 1;
        } else {
          // 本地归档不可用时仍安全保存在 extra，绝不丢数据。
          if (sid === activeSwipe) {
            if (!isPlainObject(msg.extra)) msg.extra = {};
            msg.extra[DIALOGUE_MAP_EXTRA_KEY] ??= packed;
          }
          migrated += 1;
        }
      }
    }

    // 3. 超出热窗口的旧 AI 消息：把 message.extra / swipe_info 中的 bp_dmap_v2 归档并清理。
    if (!isHot) {
      if (isPlainObject(msg.extra) && isCompactDialogueMapV2(msg.extra[DIALOGUE_MAP_EXTRA_KEY])) {
        const ok = await archiveCompactDialogueMap(msg.extra[DIALOGUE_MAP_EXTRA_KEY], chatId);
        if (ok) {
          delete msg.extra[DIALOGUE_MAP_EXTRA_KEY];
          archived += 1;
          chatMutated = true;
        }
      }
      if (Array.isArray(msg.swipe_info)) {
        for (const info of msg.swipe_info) {
          if (isPlainObject(info?.extra) && isCompactDialogueMapV2(info.extra[DIALOGUE_MAP_EXTRA_KEY])) {
            const ok = await archiveCompactDialogueMap(info.extra[DIALOGUE_MAP_EXTRA_KEY], chatId);
            if (ok) {
              delete info.extra[DIALOGUE_MAP_EXTRA_KEY];
              archived += 1;
              chatMutated = true;
            }
          }
        }
      }
    }
  }

  if (chatMutated) {
    scheduleHostChatSave();
  }
  return { migrated, removedUserCopies, archived };
}
