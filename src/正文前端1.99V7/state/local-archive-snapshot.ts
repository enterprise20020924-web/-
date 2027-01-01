import { compactValuesEqual, isPlainObject } from './compact';
import {
  getHostCharacterKey, getHostSillyTavernContext, getRuntimeWindows, readScopedVariablesSafe, writeScopedVariableSafe,
} from './host-context';

export const ARCHIVE_SNAPSHOT_SCHEMA = 'amami-local-archive-snapshot' as const;
export const ARCHIVE_SNAPSHOT_VERSION = 1 as const;
export const GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY = 'amami_local_archive_snapshot_v1';
export const ARCHIVE_SNAPSHOT_DIRTY_EVENT = 'amami:archive-snapshot-dirty';
export const ARCHIVE_SNAPSHOT_UPDATED_EVENT = 'amami:archive-snapshot-updated';

const CHARACTER_CG_UNLOCKS_VARIABLE_KEY = '性斗学园CG解锁记录';
const CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY = '性斗学园头像差分记录';
const TEXT_APPEARANCE_CONFIG_KEY = '正文美化配置';
const PLAYER_PRESET_VARIABLE_KEY = '性斗学园玩家预设';
const PLAYER_PRESET_STORAGE_KEY = 'xuedou_player_presets';
const CHARACTER_CG_FALLBACK_STORAGE_KEY = 'xuedou_character_cg_unlocks_fallback_v1';
const PHONE_PREFS_STORAGE_KEY = 'fatria-status-phone-preferences-v1';

const CG_UNLOCK_RECORDS_UPDATED_EVENT = 'cg-unlock-records-updated';
const AVATAR_VARIATIONS_UPDATED_EVENT = 'fatria-avatar-variations-updated';
const PHONE_PREFS_UPDATED_EVENT = 'fatria-status-phone-preferences-updated';

const MIRROR_NAMESPACE = 'amami-archive-snapshot';
const MIRROR_TABLE = 'snapshots';
const MIRROR_KEY = 'latest';
const BROWSER_MIRROR_DB = 'amami-archive-snapshot-v1';

const ALLOWED_AVATAR_KEYS = new Set(['低好感', '中好感', '高好感', '服从', '平等', '支配']);
const MAX_SAFE_STRING_LENGTH = 8_192;

interface PreferenceDescriptor {
  field: keyof ArchivePreferencesPayload;
  storageKey: string;
  kind: 'string' | 'json' | 'phonePrefs';
}

export interface ArchiveAvatarVariationRecord {
  unlocked: string[];
  selected?: string | null;
}

export interface ArchivePlayerPresetEntry {
  savedAt: string;
  data: Record<string, unknown>;
}

export interface ArchiveMetaPayload {
  cgUnlocks: Record<string, string[]>;
  avatarVariations: Record<string, ArchiveAvatarVariationRecord>;
  playerPresets: Record<string, ArchivePlayerPresetEntry>;
  textAppearance: Record<string, unknown>;
}

export interface ArchivePreferencesPayload {
  phonePreferences?: Record<string, unknown>;
  narrativeChatTheme?: string;
  narrativeViewMode?: string;
  narrativeTextSize?: string;
  narrativePortraitSize?: string;
  narrativePortraitFraming?: string;
  narrativeChatAvatarStyle?: string;
  narrativeFullscreen?: string;
  deviceMode?: string;
  battleUiScale?: string;
  skylinkMotion?: string;
  shittimAutoStandby?: string;
  momoTalkPrefs?: Record<string, unknown>;
  backstreetStickerHidden?: string;
  backstreetContactAvatarModes?: Record<string, unknown>;
  campusFollowedPeople?: unknown[];
  campusQuickPlaces?: unknown[];
  manualDuelNoteDisabled?: string;
}

export interface ArchivePayload {
  meta: ArchiveMetaPayload;
  preferences: ArchivePreferencesPayload;
}

export interface LocalArchiveSnapshotV1 {
  schema: typeof ARCHIVE_SNAPSHOT_SCHEMA;
  version: typeof ARCHIVE_SNAPSHOT_VERSION;
  updatedAt: string;
  revision: number;
  checksum: string;
  cgClearedAt?: string;
  meta: ArchiveMetaPayload;
  preferences: ArchivePreferencesPayload;
}

export interface ArchiveSnapshotSummary {
  cgCharacterCount: number;
  cgCount: number;
  avatarCharacterCount: number;
  avatarUnlockCount: number;
  presetCount: number;
  hasTextAppearance: boolean;
  preferenceCount: number;
  byteLength: number;
}

export interface ArchiveApplyResult {
  changed: boolean;
  restoredCgCount: number;
  restoredAvatarCount: number;
  restoredPresetCount: number;
  restoredPreferenceCount: number;
}

export interface ArchiveReconcileResult extends ArchiveApplyResult {
  action: 'none' | 'seeded' | 'restored' | 'synced';
  snapshot: LocalArchiveSnapshotV1 | null;
}

export interface ArchiveImportResult {
  ok: boolean;
  error?: string;
  mode: 'merge' | 'replace';
  applied?: ArchiveApplyResult;
  snapshot?: LocalArchiveSnapshotV1;
  summary?: ArchiveSnapshotSummary;
}

export interface ArchiveParseResult {
  ok: boolean;
  error?: string;
  snapshot?: LocalArchiveSnapshotV1;
  summary?: ArchiveSnapshotSummary;
}

export interface ArchiveMirrorBackend {
  kind: 'tauritavern' | 'indexeddb' | 'memory';
  read(): Promise<LocalArchiveSnapshotV1 | null>;
  write(snapshot: LocalArchiveSnapshotV1): Promise<boolean>;
}

export interface ArchiveDirtyEventDetail {
  reason?: string;
  forceReplace?: boolean;
  cgCleared?: boolean;
  presetChanged?: boolean;
}

export const ARCHIVE_PREFERENCE_DESCRIPTORS: ReadonlyArray<PreferenceDescriptor> = [
  { field: 'phonePreferences', storageKey: PHONE_PREFS_STORAGE_KEY, kind: 'phonePrefs' },
  { field: 'narrativeChatTheme', storageKey: 'bp-narrative-chat-theme', kind: 'string' },
  { field: 'narrativeViewMode', storageKey: 'bp-narrative-view-mode', kind: 'string' },
  { field: 'narrativeTextSize', storageKey: 'amami-narrative-text-size:v1', kind: 'string' },
  { field: 'narrativePortraitSize', storageKey: 'amami-narrative-portrait-size:v1', kind: 'string' },
  { field: 'narrativePortraitFraming', storageKey: 'amami-narrative-portrait-size:v2', kind: 'string' },
  { field: 'narrativeChatAvatarStyle', storageKey: 'amami-chat-avatar-style:v1', kind: 'string' },
  { field: 'narrativeFullscreen', storageKey: 'amami-narrative-fullscreen:v1', kind: 'string' },
  { field: 'deviceMode', storageKey: 'bp-device-mode', kind: 'string' },
  { field: 'battleUiScale', storageKey: 'cross-distance-ui-scale:v1', kind: 'string' },
  { field: 'skylinkMotion', storageKey: 'academy-skylink-motion-v1', kind: 'string' },
  { field: 'shittimAutoStandby', storageKey: 'fatria-shittim-auto-standby-v1', kind: 'string' },
  { field: 'momoTalkPrefs', storageKey: 'amami-momotalk-prefs-v1', kind: 'json' },
  { field: 'backstreetStickerHidden', storageKey: 'fatria-backstreet-sticker-hidden-from-prompt-v1', kind: 'string' },
  { field: 'backstreetContactAvatarModes', storageKey: 'fatria-backstreet-contact-avatar-modes-v1', kind: 'json' },
  { field: 'campusFollowedPeople', storageKey: 'amami-campus-map:followed-people:v1', kind: 'json' },
  { field: 'campusQuickPlaces', storageKey: 'amami-campus-map:quick-places:v1', kind: 'json' },
  { field: 'manualDuelNoteDisabled', storageKey: 'amami-manual-duel-note-disabled:v1', kind: 'string' },
];

const ARCHIVE_WATCHED_STORAGE_KEYS = new Set<string>([
  PLAYER_PRESET_STORAGE_KEY,
  ...ARCHIVE_PREFERENCE_DESCRIPTORS.map(item => item.storageKey),
]);

const ALLOWED_PHONE_PREF_KEYS = new Set([
  'wallpaperUrl',
  'wallpaperPreset',
  'theme',
  'fontFamily',
  'appIconStyle',
  'glassPreset',
  'wallpaperOpacity',
  'wallpaperBlur',
  'tintStrength',
  'visualMode',
  'backstreetVisibleMessageCount',
  'backstreetAvatarMode',
  'backstreetPresentPrivateMessageCount',
  'backstreetPresentGroupMessageCount',
  'backstreetGlobalRecentMessageCount',
]);

type StartupEdits = { cgCleared?: boolean; presetChanged?: boolean; missingGlobal?: boolean };
type MirrorQueue = { tail: Promise<void> };
let testMirrorOverride: ArchiveMirrorBackend | null = null;
let testLocalStorageOverride: Storage | null = null;
let cachedMirrorPromise: Promise<ArchiveMirrorBackend | null> | null = null;
let isolatedQueue: MirrorQueue = { tail: Promise.resolve() };
let startupEdits: StartupEdits | undefined;
let coldReady = false;
const GLOBAL_WRITE_ERROR = '无法保存全局档案快照。';
const STARTUP_PENDING = '正在读取本地档案，请稍后重试。';

export function setArchiveMirrorBackendForTests(backend: ArchiveMirrorBackend | null): void {
  testMirrorOverride = backend;
  cachedMirrorPromise = null;
  isolatedQueue = { tail: Promise.resolve() };
  startupEdits = undefined;
  coldReady = false;
}

export function setArchiveLocalStorageOverrideForTests(storage: Storage | null): void {
  testLocalStorageOverride = storage;
}

function getHostLocalStorage(): Storage | null {
  if (testLocalStorageOverride) return testLocalStorageOverride;
  const windows = getRuntimeWindows();
  for (let i = windows.length - 1; i >= 0; i -= 1) {
    try {
      const storage = windows[i]?.localStorage;
      if (storage) return storage;
    } catch {
      // Cross-origin frame boundary.
    }
  }
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function isLocalMediaReference(value: string): boolean {
  const lower = value.trim().toLowerCase();
  return lower.startsWith('indexeddb:') || lower.startsWith('data:') || lower.startsWith('blob:');
}

function sanitizeJsonValue(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === undefined || typeof value === 'function' || typeof value === 'symbol') {
    return undefined;
  }
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string') {
    if (isLocalMediaReference(value)) return undefined;
    return value.length <= MAX_SAFE_STRING_LENGTH ? value : value.slice(0, MAX_SAFE_STRING_LENGTH);
  }
  if (Array.isArray(value)) {
    const out: unknown[] = [];
    for (const item of value) {
      const sanitized = sanitizeJsonValue(item, depth + 1);
      if (sanitized !== undefined) out.push(sanitized);
    }
    return out;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      const sanitized = sanitizeJsonValue(value[key], depth + 1);
      if (sanitized !== undefined) out[key] = sanitized;
    }
    return out;
  }
  return undefined;
}

function sanitizePhonePreferences(raw: unknown): Record<string, unknown> | undefined {
  if (!isPlainObject(raw)) return undefined;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(raw).sort()) {
    if (!ALLOWED_PHONE_PREF_KEYS.has(key)) continue;
    const value = raw[key];
    if (key === 'wallpaperUrl') {
      if (typeof value === 'string') {
        const trimmed = value.trim();
        out.wallpaperUrl = trimmed && !isLocalMediaReference(trimmed) ? trimmed : '';
      }
      continue;
    }
    const sanitized = sanitizeJsonValue(value);
    if (sanitized !== undefined) out[key] = sanitized;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function normalizeCgUnlocks(raw: unknown): Record<string, string[]> {
  if (!isPlainObject(raw)) return {};
  const result: Record<string, string[]> = {};
  for (const characterName of Object.keys(raw).sort()) {
    const list = raw[characterName];
    if (!Array.isArray(list)) continue;
    const deduped = [
      ...new Set(
        list
          .filter((item): item is string => typeof item === 'string')
          .map(item => item.trim())
          .filter(Boolean),
      ),
    ].sort();
    if (deduped.length > 0) result[characterName] = deduped;
  }
  return result;
}

function normalizeAvatarVariations(raw: unknown): Record<string, ArchiveAvatarVariationRecord> {
  if (!isPlainObject(raw)) return {};
  const result: Record<string, ArchiveAvatarVariationRecord> = {};
  for (const characterName of Object.keys(raw).sort()) {
    const entry = raw[characterName];
    if (!isPlainObject(entry)) continue;
    const unlocked = Array.isArray(entry.unlocked)
      ? [
          ...new Set(
            entry.unlocked.filter((key): key is string => typeof key === 'string' && ALLOWED_AVATAR_KEYS.has(key)),
          ),
        ].sort()
      : [];
    if (unlocked.length === 0) continue;
    const selected =
      typeof entry.selected === 'string' && unlocked.includes(entry.selected) ? entry.selected : undefined;
    result[characterName] = selected ? { unlocked, selected } : { unlocked };
  }
  return result;
}

function normalizePlayerPresets(raw: unknown): Record<string, ArchivePlayerPresetEntry> {
  if (!isPlainObject(raw)) return {};
  const container = raw.version === 2 && isPlainObject(raw.presets) ? raw.presets : raw;
  const result: Record<string, ArchivePlayerPresetEntry> = {};
  for (const presetName of Object.keys(container).sort()) {
    const trimmedName = presetName.trim();
    if (!trimmedName) continue;
    const entry = container[presetName];
    if (!isPlainObject(entry) || !isPlainObject(entry.data)) continue;
    const sanitizedData = sanitizeJsonValue(entry.data);
    if (!isPlainObject(sanitizedData)) continue;
    result[trimmedName] = {
      savedAt: typeof entry.savedAt === 'string' ? entry.savedAt : '',
      data: sanitizedData,
    };
  }
  return result;
}

function normalizeTextAppearance(raw: unknown): Record<string, unknown> {
  if (!isPlainObject(raw)) return {};
  const sanitized = sanitizeJsonValue(raw);
  return isPlainObject(sanitized) ? sanitized : {};
}

function normalizePreferences(raw: unknown): ArchivePreferencesPayload {
  if (!isPlainObject(raw)) return {};
  const result: ArchivePreferencesPayload = {};
  for (const desc of ARCHIVE_PREFERENCE_DESCRIPTORS) {
    const value = raw[desc.field];
    if (value === undefined || value === null) continue;
    if (desc.kind === 'phonePrefs') {
      const cleaned = sanitizePhonePreferences(value);
      if (cleaned) result.phonePreferences = cleaned;
    } else if (desc.kind === 'string') {
      if (typeof value === 'string' && value.length > 0 && value.length <= 256 && !isLocalMediaReference(value)) {
        (result as Record<string, unknown>)[desc.field] = value;
      }
    } else {
      const cleaned = sanitizeJsonValue(value);
      if (cleaned !== undefined) {
        (result as Record<string, unknown>)[desc.field] = cleaned;
      }
    }
  }
  return result;
}

export function normalizeArchivePayload(raw: unknown): ArchivePayload {
  const source = isPlainObject(raw) ? raw : {};
  const rawMeta = isPlainObject(source.meta) ? source.meta : {};
  return {
    meta: {
      cgUnlocks: normalizeCgUnlocks(rawMeta.cgUnlocks),
      avatarVariations: normalizeAvatarVariations(rawMeta.avatarVariations),
      playerPresets: normalizePlayerPresets(rawMeta.playerPresets),
      textAppearance: normalizeTextAppearance(rawMeta.textAppearance),
    },
    preferences: normalizePreferences(source.preferences),
  };
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(item => stableStringify(item)).join(',') + ']';
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter(key => obj[key] !== undefined)
    .sort();
  return '{' + keys.map(key => JSON.stringify(key) + ':' + stableStringify(obj[key])).join(',') + '}';
}

export function computeArchiveChecksum(payload: ArchivePayload): string {
  return checksumNormalizedPayload(normalizeArchivePayload(payload));
}

function checksumNormalizedPayload(payload: ArchivePayload): string {
  const canonical = stableStringify(payload);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < canonical.length; i += 1) {
    const code = canonical.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code + ((i & 0xff) << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const hex1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const hex2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `fnv1a-${hex1}${hex2}`;
}

export function isArchivePayloadEmpty(payload: ArchivePayload): boolean {
  const { meta, preferences } = payload;
  return (
    Object.keys(meta.cgUnlocks).length === 0 &&
    Object.keys(meta.avatarVariations).length === 0 &&
    Object.keys(meta.playerPresets).length === 0 &&
    Object.keys(meta.textAppearance).length === 0 &&
    Object.keys(preferences).length === 0
  );
}

export function summarizeArchiveSnapshot(input: LocalArchiveSnapshotV1 | ArchivePayload): ArchiveSnapshotSummary {
  return summarizeNormalizedArchive(normalizeArchivePayload(input), input);
}

function summarizeNormalizedArchive(payload: ArchivePayload, input = payload): ArchiveSnapshotSummary {
  const cgCharacters = Object.keys(payload.meta.cgUnlocks);
  let cgCount = 0;
  for (const name of cgCharacters) {
    cgCount += payload.meta.cgUnlocks[name]?.length ?? 0;
  }
  const avatarCharacters = Object.keys(payload.meta.avatarVariations);
  let avatarUnlockCount = 0;
  for (const name of avatarCharacters) {
    avatarUnlockCount += payload.meta.avatarVariations[name]?.unlocked.length ?? 0;
  }
  const serialized = JSON.stringify(input);
  return {
    cgCharacterCount: cgCharacters.length,
    cgCount,
    avatarCharacterCount: avatarCharacters.length,
    avatarUnlockCount,
    presetCount: Object.keys(payload.meta.playerPresets).length,
    hasTextAppearance: Object.keys(payload.meta.textAppearance).length > 0,
    preferenceCount: Object.keys(payload.preferences).length,
    byteLength: new TextEncoder().encode(serialized).byteLength,
  };
}

export function collectLiveArchivePayload(): ArchivePayload {
  const charVars = readScopedVariablesSafe('character');
  const storage = getHostLocalStorage();

  let rawCgUnlocks: unknown = charVars[CHARACTER_CG_UNLOCKS_VARIABLE_KEY];
  if ((!isPlainObject(rawCgUnlocks) || Object.keys(rawCgUnlocks).length === 0) && storage) {
    try {
      const fallbackRaw = storage.getItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
      if (fallbackRaw) rawCgUnlocks = JSON.parse(fallbackRaw);
    } catch {
      // Ignore invalid local fallback.
    }
  }

  let rawPresets: unknown = null;
  if (storage) {
    try {
      const presetText = storage.getItem(PLAYER_PRESET_STORAGE_KEY);
      if (presetText) rawPresets = JSON.parse(presetText);
    } catch {
      // Ignore invalid local presets.
    }
  }
  const legacyPresets = charVars[PLAYER_PRESET_VARIABLE_KEY];
  const mergedPresets = isPlainObject(legacyPresets) && isPlainObject(rawPresets)
    ? { ...normalizePlayerPresets(legacyPresets), ...normalizePlayerPresets(rawPresets) }
    : isPlainObject(rawPresets) ? rawPresets : legacyPresets;

  const preferences: Record<string, unknown> = {};
  if (storage) {
    for (const desc of ARCHIVE_PREFERENCE_DESCRIPTORS) {
      const rawValue = storage.getItem(desc.storageKey);
      if (rawValue === null || rawValue === '') continue;
      if (desc.kind === 'string') {
        preferences[desc.field] = rawValue;
        continue;
      }
      try {
        preferences[desc.field] = JSON.parse(rawValue);
      } catch {
        // Skip malformed preference entries.
      }
    }
  }

  return normalizeArchivePayload({
    meta: {
      cgUnlocks: rawCgUnlocks,
      avatarVariations: charVars[CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY],
      playerPresets: mergedPresets,
      textAppearance: charVars[TEXT_APPEARANCE_CONFIG_KEY],
    },
    preferences,
  });
}

type SnapshotOptions = { revision?: number; updatedAt?: string; cgClearedAt?: string };

export function buildLocalArchiveSnapshot(payload: ArchivePayload, options?: SnapshotOptions): LocalArchiveSnapshotV1 {
  return snapshotFromPayload(normalizeArchivePayload(payload), options);
}

function snapshotFromPayload(normalized: ArchivePayload, options?: SnapshotOptions): LocalArchiveSnapshotV1 {
  const snapshot: LocalArchiveSnapshotV1 = {
    schema: ARCHIVE_SNAPSHOT_SCHEMA,
    version: ARCHIVE_SNAPSHOT_VERSION,
    updatedAt: options?.updatedAt ?? new Date().toISOString(),
    revision: Math.max(1, Math.floor(options?.revision ?? 1)),
    checksum: checksumNormalizedPayload(normalized),
    meta: normalized.meta,
    preferences: normalized.preferences,
  };
  if (options?.cgClearedAt && Object.keys(normalized.meta.cgUnlocks).length === 0) {
    snapshot.cgClearedAt = options.cgClearedAt;
  }
  return snapshot;
}

export function parseLocalArchiveSnapshotObject(raw: unknown): ArchiveParseResult {
  const result = decodeArchiveSnapshot(raw);
  if (result.snapshot) result.summary = summarizeNormalizedArchive(result.snapshot);
  return result;
}

function decodeArchiveSnapshot(raw: unknown): ArchiveParseResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: '快照文件内容不是有效的 JSON 对象。' };
  }
  if (raw.schema !== ARCHIVE_SNAPSHOT_SCHEMA) {
    return { ok: false, error: '文件格式不匹配，请选择由天海学园导出的本地档案快照文件。' };
  }
  if (raw.version !== ARCHIVE_SNAPSHOT_VERSION) {
    return { ok: false, error: `不支持的快照版本：v${String(raw.version ?? '未知')}。` };
  }
  if (!isPlainObject(raw.meta) || !isPlainObject(raw.preferences)) {
    return { ok: false, error: '快照缺少必要的档案或偏好字段。' };
  }

  const normalized = normalizeArchivePayload(raw);
  const expectedChecksum = checksumNormalizedPayload(normalized);
  if (typeof raw.checksum === 'string' && raw.checksum.trim().length > 0 && raw.checksum.trim() !== expectedChecksum) {
    return { ok: false, error: '快照校验码不匹配，文件可能已损坏或被手动改乱。' };
  }

  const revision = Number(raw.revision);
  const snapshot: LocalArchiveSnapshotV1 = {
    schema: ARCHIVE_SNAPSHOT_SCHEMA,
    version: ARCHIVE_SNAPSHOT_VERSION,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt.trim() ? raw.updatedAt : new Date().toISOString(),
    revision: Number.isFinite(revision) && revision >= 1 ? Math.floor(revision) : 1,
    checksum: expectedChecksum,
    meta: normalized.meta,
    preferences: normalized.preferences,
  };
  if (typeof raw.cgClearedAt === 'string' && raw.cgClearedAt.trim() && Object.keys(normalized.meta.cgUnlocks).length === 0) {
    snapshot.cgClearedAt = raw.cgClearedAt;
  }

  return { ok: true, snapshot };
}

export function parseLocalArchiveSnapshotJson(rawText: string): ArchiveParseResult {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) {
    return { ok: false, error: '快照文件内容为空。' };
  }
  try {
    return parseLocalArchiveSnapshotObject(JSON.parse(trimmed));
  } catch {
    return { ok: false, error: 'JSON 解析失败，请确认导入的是完整的快照文件。' };
  }
}

export function mergeArchivePayloads(
  baseInput: ArchivePayload,
  incomingInput: ArchivePayload,
  mode: 'merge' | 'replace',
): ArchivePayload {
  const incoming = normalizeArchivePayload(incomingInput);
  return mode === 'replace' ? incoming : mergeNormalizedPayloads(normalizeArchivePayload(baseInput), incoming);
}

function mergeUnlocks(base: ArchivePayload, incoming: ArchivePayload) {
  const cgUnlocks: Record<string, string[]> = {};
  for (const name of new Set([...Object.keys(base.meta.cgUnlocks), ...Object.keys(incoming.meta.cgUnlocks)])) {
    const keys = new Set<string>([
      ...(base.meta.cgUnlocks[name] ?? []),
      ...(incoming.meta.cgUnlocks[name] ?? []),
    ]);
    if (keys.size > 0) cgUnlocks[name] = [...keys].sort();
  }

  const avatarVariations: Record<string, ArchiveAvatarVariationRecord> = {};
  for (const name of new Set([
    ...Object.keys(base.meta.avatarVariations),
    ...Object.keys(incoming.meta.avatarVariations),
  ])) {
    const baseRec = base.meta.avatarVariations[name];
    const incRec = incoming.meta.avatarVariations[name];
    const unlocked = [...new Set([...(baseRec?.unlocked ?? []), ...(incRec?.unlocked ?? [])])].sort();
    if (unlocked.length === 0) continue;
    const preferredSelected =
      (baseRec?.selected && unlocked.includes(baseRec.selected) ? baseRec.selected : undefined) ??
      (incRec?.selected && unlocked.includes(incRec.selected) ? incRec.selected : undefined);
    avatarVariations[name] = preferredSelected ? { unlocked, selected: preferredSelected } : { unlocked };
  }

  return { cgUnlocks, avatarVariations };
}

function mergeNormalizedPayloads(base: ArchivePayload, incoming: ArchivePayload): ArchivePayload {
  const { cgUnlocks, avatarVariations } = mergeUnlocks(base, incoming);
  const playerPresets: Record<string, ArchivePlayerPresetEntry> = { ...base.meta.playerPresets };
  for (const [name, incEntry] of Object.entries(incoming.meta.playerPresets)) {
    const existing = playerPresets[name];
    if (!existing) {
      playerPresets[name] = incEntry;
      continue;
    }
    const existingTime = Date.parse(existing.savedAt || '');
    const incomingTime = Date.parse(incEntry.savedAt || '');
    if (Number.isFinite(incomingTime) && (!Number.isFinite(existingTime) || incomingTime >= existingTime)) {
      playerPresets[name] = incEntry;
    }
  }

  const textAppearance: Record<string, unknown> = {
    ...base.meta.textAppearance,
    ...incoming.meta.textAppearance,
  };

  const preferences: ArchivePreferencesPayload = { ...base.preferences };
  for (const desc of ARCHIVE_PREFERENCE_DESCRIPTORS) {
    const incVal: unknown = incoming.preferences[desc.field];
    if (incVal === undefined) continue;
    if (desc.kind === 'phonePrefs' && isPlainObject(incVal)) {
      const mergedPhone: Record<string, unknown> = {
        ...(isPlainObject(base.preferences.phonePreferences) ? base.preferences.phonePreferences : {}),
        ...incVal,
      };
      if (
        !incVal.wallpaperUrl &&
        typeof base.preferences.phonePreferences?.wallpaperUrl === 'string' &&
        base.preferences.phonePreferences.wallpaperUrl
      ) {
        mergedPhone.wallpaperUrl = base.preferences.phonePreferences.wallpaperUrl;
      }
      preferences.phonePreferences = mergedPhone;
    } else {
      (preferences as Record<string, unknown>)[desc.field] = incVal;
    }
  }

  return normalizeArchivePayload({
    meta: { cgUnlocks, avatarVariations, playerPresets, textAppearance },
    preferences,
  });
}

function dispatchSnapshotRuntimeEvent(name: string, detail?: Record<string, unknown>): void {
  const seen = new Set<unknown>();
  for (const win of getRuntimeWindows()) {
    if (!win || seen.has(win) || typeof win.dispatchEvent !== 'function') continue;
    seen.add(win);
    try {
      win.dispatchEvent(new CustomEvent(name, { detail }));
    } catch {
      // Best-effort cross-window event dispatch.
    }
  }
}

export function notifyArchiveSnapshotDirty(detail?: ArchiveDirtyEventDetail): void {
  dispatchSnapshotRuntimeEvent(ARCHIVE_SNAPSHOT_DIRTY_EVENT, detail as Record<string, unknown> | undefined);
}

function countCgDiff(before: Record<string, string[]>, after: Record<string, string[]>): number {
  let added = 0;
  for (const [name, keys] of Object.entries(after)) {
    const prev = new Set(before[name] ?? []);
    for (const key of keys) {
      if (!prev.has(key)) added += 1;
    }
  }
  return added;
}

function countAvatarDiff(
  before: Record<string, ArchiveAvatarVariationRecord>,
  after: Record<string, ArchiveAvatarVariationRecord>,
): number {
  let added = 0;
  for (const [name, rec] of Object.entries(after)) {
    const prev = new Set(before[name]?.unlocked ?? []);
    for (const key of rec.unlocked) {
      if (!prev.has(key)) added += 1;
    }
  }
  return added;
}

type ApplyOptions = { fillMissingPreferencesOnly?: boolean; preserveLocalUploadedWallpaper?: boolean };

export function applyArchivePayloadToLive(targetInput: ArchivePayload, options?: ApplyOptions): ArchiveApplyResult {
  return applyNormalizedPayload(collectLiveArchivePayload(), normalizeArchivePayload(targetInput), options).applied;
}

function applyNormalizedPayload(
  liveBefore: ArchivePayload,
  target: ArchivePayload,
  options?: ApplyOptions,
): { applied: ArchiveApplyResult; after: ArchivePayload } {
  const storage = getHostLocalStorage();
  const fillMissingOnly = options?.fillMissingPreferencesOnly === true;
  const preserveLocalWallpaper = options?.preserveLocalUploadedWallpaper !== false;

  let changed = false;
  let cgChanged = false;
  let avatarChanged = false;
  let phonePrefsChanged = false;
  let restoredPreferenceCount = 0;

  if (!compactValuesEqual(liveBefore.meta.cgUnlocks, target.meta.cgUnlocks)) {
    const wrote = writeScopedVariableSafe('character', CHARACTER_CG_UNLOCKS_VARIABLE_KEY, target.meta.cgUnlocks);
    if (!wrote && !storage) throw new Error('无法保存 CG 解锁记录。');
    if (Object.keys(target.meta.cgUnlocks).length === 0) {
      storage?.removeItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
    } else if (!wrote && storage) {
      storage.setItem(CHARACTER_CG_FALLBACK_STORAGE_KEY, JSON.stringify(target.meta.cgUnlocks));
    }
    cgChanged = true;
    changed = true;
  }

  if (!compactValuesEqual(liveBefore.meta.avatarVariations, target.meta.avatarVariations)) {
    if (!writeScopedVariableSafe('character', CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY, target.meta.avatarVariations)) {
      throw new Error('无法保存头像差分记录。');
    }
    avatarChanged = true;
    changed = true;
  }

  if (!compactValuesEqual(liveBefore.meta.textAppearance, target.meta.textAppearance)) {
    if (!writeScopedVariableSafe('character', TEXT_APPEARANCE_CONFIG_KEY, target.meta.textAppearance)) {
      throw new Error('无法保存正文美化配置。');
    }
    changed = true;
  }

  let restoredPresetCount = 0;
  if (!compactValuesEqual(liveBefore.meta.playerPresets, target.meta.playerPresets)) {
    for (const name of Object.keys(target.meta.playerPresets)) {
      if (!liveBefore.meta.playerPresets[name]) restoredPresetCount += 1;
    }
    const collection = { version: 2 as const, presets: target.meta.playerPresets };
    let wrotePreset = false;
    if (storage) {
      try {
        storage.setItem(PLAYER_PRESET_STORAGE_KEY, JSON.stringify(collection));
        wrotePreset = true;
      } catch {
        // Fall through to character variable fallback.
      }
    }
    if (!wrotePreset && !writeScopedVariableSafe('character', PLAYER_PRESET_VARIABLE_KEY, collection)) {
      throw new Error('无法保存开局预设。');
    }
    changed = true;
  }

  if (storage) {
    for (const desc of ARCHIVE_PREFERENCE_DESCRIPTORS) {
      const nextValue = target.preferences[desc.field];
      const existingRaw = storage.getItem(desc.storageKey);

      if (nextValue === undefined) {
        if (!fillMissingOnly && existingRaw !== null) {
          storage.removeItem(desc.storageKey);
          restoredPreferenceCount += 1;
          changed = true;
          if (desc.kind === 'phonePrefs') phonePrefsChanged = true;
        }
        continue;
      }

      if (fillMissingOnly && existingRaw !== null && existingRaw !== '') {
        continue;
      }

      let serialized = '';
      if (desc.kind === 'string') {
        serialized = String(nextValue);
      } else if (desc.kind === 'phonePrefs' && isPlainObject(nextValue)) {
        const finalPhone: Record<string, unknown> = { ...nextValue };
        if (preserveLocalWallpaper && existingRaw) {
          try {
            const parsedExisting = JSON.parse(existingRaw);
            if (
              isPlainObject(parsedExisting) &&
              typeof parsedExisting.wallpaperUrl === 'string' &&
              isLocalMediaReference(parsedExisting.wallpaperUrl) &&
              !finalPhone.wallpaperUrl
            ) {
              finalPhone.wallpaperUrl = parsedExisting.wallpaperUrl;
            }
          } catch {
            // Ignore malformed existing phone prefs.
          }
        }
        serialized = JSON.stringify(finalPhone);
      } else {
        serialized = JSON.stringify(nextValue);
      }

      if (existingRaw !== serialized) {
        storage.setItem(desc.storageKey, serialized);
        restoredPreferenceCount += 1;
        changed = true;
        if (desc.kind === 'phonePrefs') phonePrefsChanged = true;
      }
    }
  } else if (Object.keys(target.preferences).length) {
    throw new Error('无法保存本机偏好。');
  }

  const after = changed ? collectLiveArchivePayload() : liveBefore;
  const expectedPreferences = fillMissingOnly ? { ...target.preferences, ...liveBefore.preferences } : target.preferences;
  if (!samePayload(after, { meta: target.meta, preferences: expectedPreferences })) {
    throw new Error('档案写入未完成，已保留原快照。');
  }
  const restoredCgCount = cgChanged ? countCgDiff(liveBefore.meta.cgUnlocks, target.meta.cgUnlocks) : 0;
  const restoredAvatarCount = avatarChanged
    ? countAvatarDiff(liveBefore.meta.avatarVariations, target.meta.avatarVariations)
    : 0;
  if (cgChanged) {
    dispatchSnapshotRuntimeEvent(CG_UNLOCK_RECORDS_UPDATED_EVENT, {
      characters: Object.keys(target.meta.cgUnlocks),
      unlockedCount: restoredCgCount,
      restoredFromSnapshot: true,
    });
  }
  if (avatarChanged) {
    dispatchSnapshotRuntimeEvent(AVATAR_VARIATIONS_UPDATED_EVENT, {
      characters: Object.keys(target.meta.avatarVariations),
      unlockedCount: restoredAvatarCount,
      restoredFromSnapshot: true,
    });
  }
  if (phonePrefsChanged && storage) {
    try {
      const updatedPhoneRaw = storage.getItem(PHONE_PREFS_STORAGE_KEY);
      if (updatedPhoneRaw) {
        dispatchSnapshotRuntimeEvent(PHONE_PREFS_UPDATED_EVENT, JSON.parse(updatedPhoneRaw));
      }
    } catch {
      // Ignore malformed JSON.
    }
  }

  const applied = { changed, restoredCgCount, restoredAvatarCount, restoredPresetCount, restoredPreferenceCount };
  return { after, applied };
}

export function readGlobalArchiveSnapshot(): LocalArchiveSnapshotV1 | null {
  const globalVars = readScopedVariablesSafe('global');
  const raw = globalVars[GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY];
  if (!raw) return null;
  return decodeArchiveSnapshot(raw).snapshot ?? null;
}

async function resolveMirrorBackend(): Promise<ArchiveMirrorBackend | null> {
  if (testMirrorOverride) return testMirrorOverride;
  if (cachedMirrorPromise) return cachedMirrorPromise;
  cachedMirrorPromise = (async () => {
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
          // Continue probing store handle.
        }
        const storeApi = (win as any).__TAURITAVERN__?.api?.extension?.store;
        if (typeof storeApi?.tryGetJson === 'function' && typeof storeApi?.setJson === 'function') {
          return {
            kind: 'tauritavern',
            async read() {
              const res = await storeApi.tryGetJson({ namespace: MIRROR_NAMESPACE, table: MIRROR_TABLE, key: MIRROR_KEY });
              if (res?.found === false) return null;
              if (!res?.found) throw new Error('冷镜像读取失败。');
              return res.value;
            },
            async write(snapshot) {
              await storeApi.setJson({ namespace: MIRROR_NAMESPACE, table: MIRROR_TABLE, key: MIRROR_KEY, value: snapshot });
              return true;
            },
          } satisfies ArchiveMirrorBackend;
        }
      }
    }

    const hostWin = getRuntimeWindows().at(-1);
    const idbFactory: IDBFactory | undefined =
      hostWin?.indexedDB ?? (typeof indexedDB !== 'undefined' ? indexedDB : undefined);
    if (!idbFactory) return null;

    let dbPromise: Promise<IDBDatabase> | undefined;
    const openDb = () =>
      (dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
        const req = idbFactory.open(BROWSER_MIRROR_DB, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(MIRROR_TABLE)) {
            req.result.createObjectStore(MIRROR_TABLE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => {
          req.result.onversionchange = () => {
            dbPromise = undefined;
            req.result.close();
          };
          resolve(req.result);
        };
        req.onerror = () => {
          dbPromise = undefined;
          reject(req.error);
        };
      }));

    return {
      kind: 'indexeddb',
      async read() {
        const db = await openDb();
        return new Promise<LocalArchiveSnapshotV1 | null>((resolve, reject) => {
          const tx = db.transaction(MIRROR_TABLE, 'readonly');
          const req = tx.objectStore(MIRROR_TABLE).get(MIRROR_KEY);
          tx.oncomplete = () => resolve(req.result?.value ?? null);
          tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('冷镜像读取已中止。'));
        });
      },
      async write(snapshot) {
        const db = await openDb();
        return new Promise<boolean>((resolve, reject) => {
          const tx = db.transaction(MIRROR_TABLE, 'readwrite');
          tx.objectStore(MIRROR_TABLE).put({ key: MIRROR_KEY, value: snapshot });
          tx.oncomplete = () => resolve(true);
          tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('冷镜像写入已中止。'));
        });
      },
    } satisfies ArchiveMirrorBackend;
  })();
  return cachedMirrorPromise;
}

function samePayload(left: ArchivePayload, right: ArchivePayload): boolean {
  return compactValuesEqual(left.preferences, right.preferences) && compactValuesEqual(left.meta, right.meta);
}

function sameRevision(left: LocalArchiveSnapshotV1 | null, right: LocalArchiveSnapshotV1): boolean {
  return left?.revision === right.revision && left.checksum === right.checksum && left.cgClearedAt === right.cgClearedAt;
}

function latestSnapshot(
  globalSnap: LocalArchiveSnapshotV1 | null,
  mirrorSnap: LocalArchiveSnapshotV1 | null | undefined,
): LocalArchiveSnapshotV1 | null {
  if (!globalSnap) return mirrorSnap ?? null;
  if (!mirrorSnap) return globalSnap;
  if (mirrorSnap.revision > globalSnap.revision) return mirrorSnap;
  if (mirrorSnap.revision === globalSnap.revision && Date.parse(mirrorSnap.updatedAt) > Date.parse(globalSnap.updatedAt)) {
    return mirrorSnap;
  }
  return globalSnap;
}

function mirrorQueue(): MirrorQueue {
  const host = getRuntimeWindows().at(-1);
  return host ? (host.__amamiArchiveMirrorWrites ??= { tail: Promise.resolve() }) : isolatedQueue;
}

async function readColdSnapshot(): Promise<LocalArchiveSnapshotV1 | null | undefined> {
  const backend = await resolveMirrorBackend();
  if (!backend) return undefined;
  const queue = mirrorQueue();
  let pending: Promise<void>;
  let raw: LocalArchiveSnapshotV1 | null;
  do {
    pending = queue.tail;
    await pending;
    raw = await backend.read();
  } while (pending !== queue.tail);
  return raw ? decodeArchiveSnapshot(raw).snapshot ?? null : null;
}

export async function readBestArchiveSnapshot(): Promise<LocalArchiveSnapshotV1 | null> {
  const mirror = await readColdSnapshot();
  return latestSnapshot(readGlobalArchiveSnapshot(), mirror);
}

function queueColdWrite(snapshot: LocalArchiveSnapshotV1, checkCurrent = !coldReady): Promise<void> {
  // 同一宿主的全部 iframe 共用一个 latest 槽。
  const queue = mirrorQueue();
  const write = Promise.all([queue.tail, resolveMirrorBackend()]).then(async ([, backend]) => {
    if (!backend) return;
    if (checkCurrent) {
      const current = decodeArchiveSnapshot(await backend.read()).snapshot ?? null;
      if (sameRevision(current, snapshot) || latestSnapshot(snapshot, current) !== snapshot) return;
    }
    if (!(await backend.write(snapshot))) throw new Error('冷镜像写入失败。');
  });
  queue.tail = write.catch(error => console.warn('[天海档案快照] 冷镜像同步失败:', error));
  return write;
}

function commitSnapshot(snapshot: LocalArchiveSnapshotV1, writeGlobal: boolean, writeCold: boolean): Promise<void> | null {
  if (writeGlobal) {
    if (!writeScopedVariableSafe('global', GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY, snapshot)) return null;
    if (!sameRevision(readScopedVariablesSafe('global')[GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY], snapshot)) return null;
  }
  const pending = writeCold ? queueColdWrite(snapshot) : Promise.resolve();
  if (writeGlobal) {
    dispatchSnapshotRuntimeEvent(ARCHIVE_SNAPSHOT_UPDATED_EVENT, {
      revision: snapshot.revision,
      updatedAt: snapshot.updatedAt,
      checksum: snapshot.checksum,
    });
  }
  return pending;
}

export function writeArchiveSnapshotToMirrors(snapshot: LocalArchiveSnapshotV1): boolean {
  // 全局副本丢失时，等启动对账合入冷存中的收藏，再覆盖唯一的备份。
  return commitSnapshot(snapshot, true, !startupEdits?.missingGlobal) !== null;
}

function rememberStartupEdits(detail?: ArchiveDirtyEventDetail) {
  if (!startupEdits) return;
  if (detail?.cgCleared) startupEdits.cgCleared = true;
  if (detail?.presetChanged) startupEdits.presetChanged = true;
}

export function syncLocalArchiveSnapshot(options?: ArchiveDirtyEventDetail): LocalArchiveSnapshotV1 {
  if (startupEdits && (options?.reason === 'manual-sync' || options?.reason === 'manual-export')) {
    throw new Error(STARTUP_PENDING);
  }
  const existing = readGlobalArchiveSnapshot();
  if (startupEdits && !existing) startupEdits.missingGlobal = true;
  rememberStartupEdits(options);
  const live = collectLiveArchivePayload();
  const forceReplace = options?.forceReplace === true;
  if (existing && (!options?.cgCleared || existing.cgClearedAt) && samePayload(existing, live)) {
    if (options?.reason === 'manual-sync') queueColdWrite(existing, true);
    return existing;
  }

  let nextPayload: ArchivePayload;
  if (forceReplace || !existing) {
    nextPayload = live;
  } else {
    const mergedMeta = mergeUnlocks(existing, live);
    // 头像差分保留并集解锁项，但当前选用项始终以工作层实时选择为准。
    const syncedAvatars: Record<string, ArchiveAvatarVariationRecord> = {};
    for (const [name, mergedRec] of Object.entries(mergedMeta.avatarVariations)) {
      const liveRec = live.meta.avatarVariations[name];
      const selected =
        liveRec !== undefined
          ? liveRec.selected && mergedRec.unlocked.includes(liveRec.selected)
            ? liveRec.selected
            : undefined
          : mergedRec.selected;
      syncedAvatars[name] = selected ? { unlocked: mergedRec.unlocked, selected } : { unlocked: mergedRec.unlocked };
    }
    const useLivePresets = options?.presetChanged === true || Object.keys(live.meta.playerPresets).length > 0;
    nextPayload = normalizeArchivePayload({
      meta: {
        cgUnlocks: options?.cgCleared ? {} : mergedMeta.cgUnlocks,
        avatarVariations: syncedAvatars,
        playerPresets: useLivePresets ? live.meta.playerPresets : existing.meta.playerPresets,
        textAppearance:
          Object.keys(live.meta.textAppearance).length > 0 ? live.meta.textAppearance : existing.meta.textAppearance,
      },
      preferences: Object.keys(live.preferences).length > 0 ? live.preferences : existing.preferences,
    });
    if (!options?.cgCleared && samePayload(existing, nextPayload)) return existing;
  }

  const nextSnapshot = snapshotFromPayload(nextPayload, {
    revision: (existing?.revision ?? 0) + 1,
    cgClearedAt: options?.cgCleared
      ? new Date().toISOString()
      : Object.keys(nextPayload.meta.cgUnlocks).length === 0
        ? existing?.cgClearedAt
        : undefined,
  });
  if (!writeArchiveSnapshotToMirrors(nextSnapshot)) throw new Error(GLOBAL_WRITE_ERROR);
  return nextSnapshot;
}

function captureArchiveOwner() {
  const { characterId, groupId } = getHostSillyTavernContext() ?? {};
  const key = getHostCharacterKey();
  return () => {
    const ctx = getHostSillyTavernContext();
    return ctx?.characterId === characterId && ctx?.groupId === groupId && getHostCharacterKey() === key;
  };
}

export async function reconcileLocalArchiveSnapshotOnStartup(
  isCurrent = captureArchiveOwner(),
): Promise<ArchiveReconcileResult> {
  let applied: ArchiveApplyResult = {
    changed: false,
    restoredCgCount: 0,
    restoredAvatarCount: 0,
    restoredPresetCount: 0,
    restoredPreferenceCount: 0,
  };
  const edits: StartupEdits = {};
  startupEdits = edits;
  coldReady = false;
  let mirror: LocalArchiveSnapshotV1 | null | undefined;
  try {
    mirror = await readColdSnapshot();
    if (startupEdits !== edits || !isCurrent()) return { action: 'none', ...applied, snapshot: null };
    coldReady = true;
  } finally {
    if (startupEdits === edits) startupEdits = undefined;
  }

  const globalSnapshot = readGlobalArchiveSnapshot();
  const saved = edits.missingGlobal && mirror ? mirror : latestSnapshot(globalSnapshot, mirror);
  const live = collectLiveArchivePayload();

  if (!saved) {
    if (isArchivePayloadEmpty(live)) {
      return { action: 'none', ...applied, snapshot: null };
    }
    const seeded = snapshotFromPayload(live);
    const pending = commitSnapshot(seeded, true, mirror !== undefined);
    if (!pending) throw new Error(GLOBAL_WRITE_ERROR);
    await pending;
    return { action: 'seeded', ...applied, snapshot: seeded };
  }

  let finalSnapshot = saved;
  if (!samePayload(saved, live)) {
    const meta = mergeNormalizedPayloads(live, saved).meta;
    // 防抖尚未写盘时，清空图鉴和删预设也已生效。
    if (edits.cgCleared) meta.cgUnlocks = live.meta.cgUnlocks;
    if (edits.presetChanged) meta.playerPresets = live.meta.playerPresets;
    const result = applyNormalizedPayload(live, { meta, preferences: saved.preferences }, {
      fillMissingPreferencesOnly: true,
      preserveLocalUploadedWallpaper: true,
    });
    applied = result.applied;
    const finalPayload = result.after;
    if (!samePayload(saved, finalPayload)) {
      finalSnapshot = snapshotFromPayload(finalPayload, {
        revision: Math.max(saved.revision, globalSnapshot?.revision ?? 0) + 1,
        cgClearedAt: edits.cgCleared ? new Date().toISOString() : saved.cgClearedAt,
      });
    }
  }

  const writeCold = mirror !== undefined && !sameRevision(mirror, finalSnapshot);
  const writeGlobal = !sameRevision(globalSnapshot, finalSnapshot);
  const pending = commitSnapshot(finalSnapshot, writeGlobal, writeCold);
  if (!pending) throw new Error(GLOBAL_WRITE_ERROR);
  await pending;

  const action: ArchiveReconcileResult['action'] = applied.changed
    ? 'restored'
    : writeGlobal || writeCold
      ? 'synced'
      : 'none';

  return {
    action,
    ...applied,
    snapshot: finalSnapshot,
  };
}

export function formatArchiveSnapshotFilename(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `天海学园-本地档案快照-${stamp}.json`;
}

export function exportLocalArchiveSnapshotJson(): {
  filename: string;
  json: string;
  snapshot: LocalArchiveSnapshotV1;
  summary: ArchiveSnapshotSummary;
} {
  const snapshot = syncLocalArchiveSnapshot({ forceReplace: true, reason: 'manual-export' });
  const json = JSON.stringify(snapshot, null, 2);
  return {
    filename: formatArchiveSnapshotFilename(),
    json,
    snapshot,
    summary: summarizeNormalizedArchive(snapshot),
  };
}

export function importLocalArchiveSnapshot(rawText: string, mode: 'merge' | 'replace' = 'merge'): ArchiveImportResult {
  if (startupEdits) return { ok: false, mode, error: STARTUP_PENDING };
  const parsed = parseLocalArchiveSnapshotJson(rawText);
  if (!parsed.ok || !parsed.snapshot) {
    return { ok: false, error: parsed.error || '无法解析快照文件。', mode };
  }

  try {
    const live = collectLiveArchivePayload();
    const target = mode === 'replace' ? parsed.snapshot : mergeNormalizedPayloads(live, parsed.snapshot);
    const { after, applied } = applyNormalizedPayload(live, target, { preserveLocalUploadedWallpaper: mode === 'merge' });

    const existing = readGlobalArchiveSnapshot();
    const snapshot = snapshotFromPayload(after, {
      revision: Math.max(existing?.revision ?? 0, parsed.snapshot.revision) + 1,
    });
    if (!writeArchiveSnapshotToMirrors(snapshot)) return { ok: false, mode, error: GLOBAL_WRITE_ERROR };

    return { ok: true, mode, applied, snapshot, summary: summarizeNormalizedArchive(snapshot) };
  } catch (error) {
    return { ok: false, mode, error: error instanceof Error ? error.message : '无法写入本机档案。' };
  }
}

export function installLocalArchiveSnapshotRuntime(): () => void {
  const windows = getRuntimeWindows();
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingForceReplace = false;
  let pendingCgCleared = false;
  let pendingPresetChanged = false;
  let stopped = false;
  const ownsCard = captureArchiveOwner();
  const isCurrent = () => !stopped && ownsCard();

  const flushSync = () => {
    debounceTimer = undefined;
    if (!isCurrent()) return;
    const forceReplace = pendingForceReplace;
    const cgCleared = pendingCgCleared;
    const presetChanged = pendingPresetChanged;
    pendingForceReplace = false;
    pendingCgCleared = false;
    pendingPresetChanged = false;
    try {
      syncLocalArchiveSnapshot({ forceReplace, cgCleared, presetChanged });
    } catch (error) {
      console.warn('[天海档案快照] 后台同步失败:', error);
    }
  };

  const scheduleSync = (detail?: ArchiveDirtyEventDetail) => {
    if (!isCurrent()) return;
    rememberStartupEdits(detail);
    if (detail?.forceReplace) pendingForceReplace = true;
    if (detail?.cgCleared) pendingCgCleared = true;
    if (detail?.presetChanged) pendingPresetChanged = true;
    if (debounceTimer !== undefined) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(flushSync, 250);
  };

  const onDirtyEvent = (event: Event) => {
    scheduleSync((event as CustomEvent<ArchiveDirtyEventDetail>).detail);
  };

  const onStorageEvent = (event: StorageEvent) => {
    if (event.key && !ARCHIVE_WATCHED_STORAGE_KEYS.has(event.key)) return;
    scheduleSync({ reason: `storage:${event.key ?? 'all'}`, presetChanged: event.key === PLAYER_PRESET_STORAGE_KEY });
  };

  const onVisibilityOrHide = () => {
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'hidden') return;
    if (debounceTimer !== undefined) clearTimeout(debounceTimer);
    flushSync();
  };

  const boundWindows: Array<Window & typeof globalThis> = [];
  for (const win of windows) {
    if (!win || boundWindows.includes(win) || typeof win.addEventListener !== 'function') continue;
    boundWindows.push(win);
    try {
      win.addEventListener(ARCHIVE_SNAPSHOT_DIRTY_EVENT, onDirtyEvent);
      win.addEventListener('storage', onStorageEvent);
      win.addEventListener('pagehide', onVisibilityOrHide);
    } catch {
      // Ignore cross-origin window listener errors.
    }
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', onVisibilityOrHide);
  }

  void reconcileLocalArchiveSnapshotOnStartup(isCurrent)
    .then(result => {
      if (!isCurrent() || result.action !== 'restored') return;
      const parts: string[] = [];
      if (result.restoredCgCount > 0) parts.push(`${result.restoredCgCount} 项 CG`);
      if (result.restoredAvatarCount > 0) parts.push(`${result.restoredAvatarCount} 项头像差分`);
      if (result.restoredPresetCount > 0) parts.push(`${result.restoredPresetCount} 份开局预设`);
      if (parts.length > 0 && typeof toastr !== 'undefined') {
        toastr.info(`已从本地档案快照自动恢复 ${parts.join('、')}`, '天海档案快照');
      }
    })
    .catch(error => {
      console.warn('[天海档案快照] 启动自动对账失败:', error);
    });

  return () => {
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
      flushSync();
    }
    stopped = true;
    for (const win of boundWindows) {
      try {
        win.removeEventListener(ARCHIVE_SNAPSHOT_DIRTY_EVENT, onDirtyEvent);
        win.removeEventListener('storage', onStorageEvent);
        win.removeEventListener('pagehide', onVisibilityOrHide);
      } catch {
        // Ignore detached frame errors.
      }
    }
    if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
      document.removeEventListener('visibilitychange', onVisibilityOrHide);
    }
  };
}
