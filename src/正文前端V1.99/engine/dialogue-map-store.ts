import {
  getHostChatId,
  getHostSillyTavernContext,
  getRuntimeWindows,
  readHostChat,
  scheduleHostChatSave,
  type HostChatMessage,
} from '../state/host-context';
import { isPlainObject } from '../state/compact';
import type { DialogueMapEntry, DialogueMapKind, DialogueMood, StoredDialogueMap } from '../types/narrative';
import { DIALOGUE_MAP_DATA_KEY, createStoredDialogueMap, extractDialogueMapFromMessage, hashDialogueMapSource } from './dialogue-map';
import { moodField } from './dialogue-emotion';
import { getMessageDialogueMapSourceText, removeDialogueMapOutsideCot, stripCotBlocksForStructure } from './content-blocks';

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
 * 紧凑元组：[p, anchor, speaker, focus?, kindCode?, lineStart?, lineEnd?, mood?]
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
  mood?: DialogueMood,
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
  writeBatch?(records: ArchiveRecord[]): Promise<boolean>;
}

type ArchiveRecord = { key: string; value: CompactStoredDialogueMapV2 };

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
    if (entry.mood) tuple.push(entry.mood);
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
        ...moodField(row[7]),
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

/**
 * 把提取好的台词映射以紧凑格式写入 message.extra / swipe_info[swipeId].extra，并可同时清理正文中的行内标签。
 * 仅清理对应分支的旧台词键，保留 MVU 和其余分支。
 */
export function persistDialogueMapToMessageExtra(
  messageId: number,
  stored: StoredDialogueMap | null,
  cleanedMessage?: string,
  swipeId?: number,
): boolean {
  const ctx = getHostSillyTavernContext();
  const msg = ctx?.chat?.[messageId];
  if (!msg || msg.is_user) return false;
  const changed = applyDialogueMap(msg, stored, cleanedMessage, swipeId);
  if (changed) scheduleHostChatSave(ctx);
  return changed;
}

function applyDialogueMap(
  msg: HostChatMessage,
  stored: StoredDialogueMap | null,
  cleanedMessage?: string,
  swipeId?: number,
): boolean {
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

  if (stored !== null) {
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

  const slot = msg.variables?.[sid];
  if (stored && slot && Object.hasOwn(slot, DIALOGUE_MAP_DATA_KEY)) {
    delete slot[DIALOGUE_MAP_DATA_KEY];
    mutated = true;
  }
  return mutated;
}

/** 旧楼只提取并保存行内标记，分帧解析期间不改宿主消息。 */
export function createDialogueMigrationBatch() {
  const ctx = getHostSillyTavernContext();
  const chat = ctx?.chat;
  const chatId = getHostChatId(ctx);
  const edits: Array<{
    id: number; row: HostChatMessage; swipe: number; raw: string; cleaned: string; stored: StoredDialogueMap | null;
  }> = [];
  return {
    prepare(id: number) {
      const row = chat?.[id];
      if (!row?.mes || row.is_user || row.is_system) return;
      const structure = stripCotBlocksForStructure(row.mes);
      if (/<fight\b[^>]*>|<\/fight>/i.test(structure)) return;
      const { found, entries, cleanedMessage } = extractDialogueMapFromMessage(structure);
      if (!found) return;
      const stored = entries.length ? createStoredDialogueMap(entries, getMessageDialogueMapSourceText(cleanedMessage)) : null;
      edits.push({ id, row, swipe: row.swipe_id ?? 0, raw: row.mes, cleaned: removeDialogueMapOutsideCot(row.mes), stored });
    },
    commit() {
      const owner = getHostSillyTavernContext();
      if (!chat || owner?.chat !== chat || getHostChatId(owner) !== chatId) return false;
      let changed = false;
      for (const { id, row, swipe, raw, cleaned, stored } of edits) {
        if (chat[id] !== row || row.mes !== raw || (row.swipe_id ?? 0) !== swipe || row.is_user || row.is_system) continue;
        changed = applyDialogueMap(row, stored, cleaned, swipe) || changed;
      }
      edits.length = 0;
      if (changed) scheduleHostChatSave(owner);
      return changed;
    },
  };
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

    const writeBatch = async (records: ArchiveRecord[]) => {
      try {
        const db = await openDb();
        return await new Promise<boolean>(resolve => {
          const tx = db.transaction(ARCHIVE_TABLE, 'readwrite');
          const table = tx.objectStore(ARCHIVE_TABLE);
          for (const item of records) table.put(item);
          tx.oncomplete = () => resolve(true);
          tx.onabort = () => resolve(false);
        });
      } catch (error) {
        console.warn('[台词归档] 写入失败，保留楼层映射', error);
        return false;
      }
    };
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
      write: (key, value) => writeBatch([{ key, value }]),
      writeBatch,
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

export function migrateMessageDialogueMaps(row: HostChatMessage) {
  let changes = 0;
  for (const id in row.variables) {
    const sid = Number(id);
    const slot = row.variables[sid];
    if (!slot || !Object.hasOwn(slot, DIALOGUE_MAP_DATA_KEY)) continue;
    const map = row.is_user ? null : unpackDialogueMap(slot[DIALOGUE_MAP_DATA_KEY]);
    if (map?.entries.length) {
      const packed = packDialogueMap(map);
      const active = sid === (row.swipe_id ?? 0);
      if (active) (row.extra ??= {})[DIALOGUE_MAP_EXTRA_KEY] ??= packed;
      const swipe = row.swipe_info?.[sid];
      if (swipe) (swipe.extra ??= {})[DIALOGUE_MAP_EXTRA_KEY] ??= packed;
      else if (!active) (row.swipe_info ??= [])[sid] = { extra: { [DIALOGUE_MAP_EXTRA_KEY]: packed } };
    }
    delete slot[DIALOGUE_MAP_DATA_KEY];
    changes++;
  }
  if (row.is_user && row.extra && Object.hasOwn(row.extra, DIALOGUE_MAP_EXTRA_KEY)) {
    delete row.extra[DIALOGUE_MAP_EXTRA_KEY];
    changes++;
  }
  return changes;
}

type ArchiveSlot = { row: HostChatMessage; extra: Record<string, any>; map: CompactStoredDialogueMapV2 };

// 同一条回复在 extra 和 swipe_info 中各有一份。归档按内容键写一次，成功后只清理原值。
export async function archiveColdDialogueRows(
  rows: Iterable<HostChatMessage>, chat: HostChatMessage[], chatId: string, retry: Set<HostChatMessage>,
) {
  const sources = new Map<string, ArchiveSlot[]>();
  function collect(row: HostChatMessage, extra?: Record<string, any>) {
    const map = extra?.[DIALOGUE_MAP_EXTRA_KEY];
    if (!extra || !isCompactDialogueMapV2(map)) return;
    const slots = sources.get(map.h);
    const item = { row, extra, map };
    if (slots) slots.push(item);
    else sources.set(map.h, [item]);
  }
  for (const row of rows) {
    retry.delete(row);
    collect(row, row.extra);
    if (row.swipe_info) for (const info of row.swipe_info) collect(row, info?.extra);
  }
  if (!sources.size) return 0;
  const backend = await resolveArchiveBackend();
  const groups = [...sources.values()].filter(slots => slots.every(slot => sameCompactMap(slot.map, slots[0].map)));
  const size = backend?.writeBatch ? 128 : 4;
  let archived = 0;
  for (let i = 0; i < groups.length; i += size) {
    const batch = groups.slice(i, i + size);
    const items = batch.map(([{ map }]) => ({ key: makeArchiveKey(chatId, map.h), value: map }));
    const written = backend?.writeBatch
      ? await backend.writeBatch(items)
      : await Promise.all(items.map(({ key, value }) => backend?.write(key, value) ?? false));
    const owner = getHostSillyTavernContext();
    if (owner?.chat !== chat || getHostChatId(owner) !== chatId) break;
    batch.forEach((slots, index) => {
      if (!(Array.isArray(written) ? written[index] : written)) {
        for (const { row } of slots) retry.add(row);
        return;
      }
      let removed = false;
      for (const { extra, map } of slots) {
        if (extra[DIALOGUE_MAP_EXTRA_KEY] !== map) continue;
        delete extra[DIALOGUE_MAP_EXTRA_KEY];
        removed = true;
      }
      if (removed) archived++;
    });
  }
  return archived;
}

/** 最近的 AI 楼层保留热映射，旧楼层与新增楼层共用同一套迁移和归档规则。 */
export async function migrateAndArchiveChatDialogueMaps(
  hotAiFloorCount = HOT_DIALOGUE_MAP_AI_FLOOR_COUNT,
  retry = new Set<HostChatMessage>(),
) {
  const chat = readHostChat();
  if (!chat?.length) return { migrated: 0, removedUserCopies: 0, archived: 0 };
  const chatId = getHostChatId();
  const cold: HostChatMessage[] = [];
  let hot = 0, migrated = 0, removedUserCopies = 0, changed = 0;
  for (let i = chat.length - 1; i >= 0; i--) {
    const row = chat[i];
    if (!row) continue;
    const count = migrateMessageDialogueMaps(row);
    changed += count;
    if (row.is_user) removedUserCopies += count;
    else if (!row.is_system && hot++ < hotAiFloorCount) migrated += count;
    else if (row.extra?.[DIALOGUE_MAP_EXTRA_KEY] || row.swipe_info?.some(s => s?.extra?.[DIALOGUE_MAP_EXTRA_KEY])) cold.push(row);
  }
  const archived = await archiveColdDialogueRows(cold, chat, chatId, retry);
  if ((changed || archived) && readHostChat() === chat && getHostChatId() === chatId) scheduleHostChatSave();
  return { migrated, removedUserCopies, archived };
}
