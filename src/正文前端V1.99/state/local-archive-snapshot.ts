import { isPlainObject } from './compact';
import { getRuntimeWindows, readScopedVariablesSafe, writeScopedVariableSafe } from './host-context';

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

let testMirrorOverride: ArchiveMirrorBackend | null = null;
let testLocalStorageOverride: Storage | null = null;
let cachedMirrorPromise: Promise<ArchiveMirrorBackend | null> | null = null;

export function setArchiveMirrorBackendForTests(backend: ArchiveMirrorBackend | null): void {
  testMirrorOverride = backend;
  cachedMirrorPromise = null;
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
  const canonical = stableStringify(normalizeArchivePayload(payload));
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
  const payload = normalizeArchivePayload(input);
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
  const legacyCharPresets = normalizePlayerPresets(charVars[PLAYER_PRESET_VARIABLE_KEY]);
  const localPresets = normalizePlayerPresets(rawPresets);
  const mergedPresets: Record<string, ArchivePlayerPresetEntry> = { ...legacyCharPresets, ...localPresets };

  const preferences: ArchivePreferencesPayload = {};
  if (storage) {
    for (const desc of ARCHIVE_PREFERENCE_DESCRIPTORS) {
      const rawValue = storage.getItem(desc.storageKey);
      if (rawValue === null || rawValue === '') continue;
      if (desc.kind === 'string') {
        if (!isLocalMediaReference(rawValue)) {
          (preferences as Record<string, unknown>)[desc.field] = rawValue;
        }
        continue;
      }
      try {
        const parsed = JSON.parse(rawValue);
        if (desc.kind === 'phonePrefs') {
          const cleaned = sanitizePhonePreferences(parsed);
          if (cleaned) preferences.phonePreferences = cleaned;
        } else {
          const cleaned = sanitizeJsonValue(parsed);
          if (cleaned !== undefined) {
            (preferences as Record<string, unknown>)[desc.field] = cleaned;
          }
        }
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

export function buildLocalArchiveSnapshot(
  payload: ArchivePayload,
  options?: { revision?: number; updatedAt?: string; cgClearedAt?: string },
): LocalArchiveSnapshotV1 {
  const normalized = normalizeArchivePayload(payload);
  const snapshot: LocalArchiveSnapshotV1 = {
    schema: ARCHIVE_SNAPSHOT_SCHEMA,
    version: ARCHIVE_SNAPSHOT_VERSION,
    updatedAt: options?.updatedAt ?? new Date().toISOString(),
    revision: Math.max(1, Math.floor(options?.revision ?? 1)),
    checksum: computeArchiveChecksum(normalized),
    meta: normalized.meta,
    preferences: normalized.preferences,
  };
  if (options?.cgClearedAt && Object.keys(normalized.meta.cgUnlocks).length === 0) {
    snapshot.cgClearedAt = options.cgClearedAt;
  }
  return snapshot;
}

export function parseLocalArchiveSnapshotObject(raw: unknown): ArchiveParseResult {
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
  const expectedChecksum = computeArchiveChecksum(normalized);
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

  return {
    ok: true,
    snapshot,
    summary: summarizeArchiveSnapshot(snapshot),
  };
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
  const base = normalizeArchivePayload(baseInput);
  const incoming = normalizeArchivePayload(incomingInput);
  if (mode === 'replace') return incoming;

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
    const incVal = incoming.preferences[desc.field];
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

export function applyArchivePayloadToLive(
  targetInput: ArchivePayload,
  options?: { fillMissingPreferencesOnly?: boolean; preserveLocalUploadedWallpaper?: boolean },
): ArchiveApplyResult {
  const liveBefore = collectLiveArchivePayload();
  const target = normalizeArchivePayload(targetInput);
  const storage = getHostLocalStorage();
  const fillMissingOnly = options?.fillMissingPreferencesOnly === true;
  const preserveLocalWallpaper = options?.preserveLocalUploadedWallpaper !== false;

  let changed = false;
  let cgChanged = false;
  let avatarChanged = false;
  let phonePrefsChanged = false;
  let restoredPreferenceCount = 0;

  if (stableStringify(liveBefore.meta.cgUnlocks) !== stableStringify(target.meta.cgUnlocks)) {
    const wrote = writeScopedVariableSafe('character', CHARACTER_CG_UNLOCKS_VARIABLE_KEY, target.meta.cgUnlocks);
    if (!wrote && storage) {
      try {
        if (Object.keys(target.meta.cgUnlocks).length === 0) {
          storage.removeItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
        } else {
          storage.setItem(CHARACTER_CG_FALLBACK_STORAGE_KEY, JSON.stringify(target.meta.cgUnlocks));
        }
      } catch {
        // Ignore storage quota errors.
      }
    } else if (wrote && storage && Object.keys(target.meta.cgUnlocks).length === 0) {
      try {
        storage.removeItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }
    }
    cgChanged = true;
    changed = true;
  }

  if (stableStringify(liveBefore.meta.avatarVariations) !== stableStringify(target.meta.avatarVariations)) {
    writeScopedVariableSafe('character', CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY, target.meta.avatarVariations);
    avatarChanged = true;
    changed = true;
  }

  if (stableStringify(liveBefore.meta.textAppearance) !== stableStringify(target.meta.textAppearance)) {
    writeScopedVariableSafe('character', TEXT_APPEARANCE_CONFIG_KEY, target.meta.textAppearance);
    changed = true;
  }

  let restoredPresetCount = 0;
  if (stableStringify(liveBefore.meta.playerPresets) !== stableStringify(target.meta.playerPresets)) {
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
    if (!wrotePreset) {
      writeScopedVariableSafe('character', PLAYER_PRESET_VARIABLE_KEY, collection);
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
        try {
          storage.setItem(desc.storageKey, serialized);
          restoredPreferenceCount += 1;
          changed = true;
          if (desc.kind === 'phonePrefs') phonePrefsChanged = true;
        } catch {
          // Ignore storage quota errors.
        }
      }
    }
  }

  if (cgChanged) {
    dispatchSnapshotRuntimeEvent(CG_UNLOCK_RECORDS_UPDATED_EVENT, {
      characters: Object.keys(target.meta.cgUnlocks),
      unlockedCount: countCgDiff(liveBefore.meta.cgUnlocks, target.meta.cgUnlocks),
      restoredFromSnapshot: true,
    });
  }
  if (avatarChanged) {
    dispatchSnapshotRuntimeEvent(AVATAR_VARIATIONS_UPDATED_EVENT, {
      characters: Object.keys(target.meta.avatarVariations),
      unlockedCount: countAvatarDiff(liveBefore.meta.avatarVariations, target.meta.avatarVariations),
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

  return {
    changed,
    restoredCgCount: countCgDiff(liveBefore.meta.cgUnlocks, target.meta.cgUnlocks),
    restoredAvatarCount: countAvatarDiff(liveBefore.meta.avatarVariations, target.meta.avatarVariations),
    restoredPresetCount,
    restoredPreferenceCount,
  };
}

export function readGlobalArchiveSnapshot(): LocalArchiveSnapshotV1 | null {
  const globalVars = readScopedVariablesSafe('global');
  const raw = globalVars[GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY];
  if (!raw) return null;
  const parsed = parseLocalArchiveSnapshotObject(raw);
  return parsed.ok ? (parsed.snapshot ?? null) : null;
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
              try {
                const res = await storeApi.tryGetJson({
                  namespace: MIRROR_NAMESPACE,
                  table: MIRROR_TABLE,
                  key: MIRROR_KEY,
                });
                if (!res?.found) return null;
                const parsed = parseLocalArchiveSnapshotObject(res.value);
                return parsed.ok ? (parsed.snapshot ?? null) : null;
              } catch {
                return null;
              }
            },
            async write(snapshot) {
              try {
                await storeApi.setJson({
                  namespace: MIRROR_NAMESPACE,
                  table: MIRROR_TABLE,
                  key: MIRROR_KEY,
                  value: snapshot,
                });
                return true;
              } catch {
                return false;
              }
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
      async read() {
        try {
          const db = await openDb();
          return await new Promise<LocalArchiveSnapshotV1 | null>(resolve => {
            const tx = db.transaction(MIRROR_TABLE, 'readonly');
            const req = tx.objectStore(MIRROR_TABLE).get(MIRROR_KEY);
            req.onsuccess = () => {
              const parsed = parseLocalArchiveSnapshotObject(req.result?.value);
              resolve(parsed.ok ? (parsed.snapshot ?? null) : null);
            };
            req.onerror = () => resolve(null);
          });
        } catch {
          return null;
        }
      },
      async write(snapshot) {
        try {
          const db = await openDb();
          return await new Promise<boolean>(resolve => {
            const tx = db.transaction(MIRROR_TABLE, 'readwrite');
            tx.objectStore(MIRROR_TABLE).put({ key: MIRROR_KEY, value: snapshot });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => resolve(false);
          });
        } catch {
          return false;
        }
      },
    } satisfies ArchiveMirrorBackend;
  })();
  return cachedMirrorPromise;
}

export async function readBestArchiveSnapshot(): Promise<LocalArchiveSnapshotV1 | null> {
  const globalSnap = readGlobalArchiveSnapshot();
  const backend = await resolveMirrorBackend();
  const mirrorSnap = backend ? await backend.read() : null;
  if (!globalSnap) return mirrorSnap;
  if (!mirrorSnap) return globalSnap;
  if (mirrorSnap.revision > globalSnap.revision) return mirrorSnap;
  if (mirrorSnap.revision === globalSnap.revision && Date.parse(mirrorSnap.updatedAt) > Date.parse(globalSnap.updatedAt)) {
    return mirrorSnap;
  }
  return globalSnap;
}

export function writeArchiveSnapshotToMirrors(snapshot: LocalArchiveSnapshotV1): boolean {
  const wroteGlobal = writeScopedVariableSafe('global', GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY, snapshot);
  void resolveMirrorBackend()
    .then(backend => backend?.write(snapshot))
    .catch(() => {});
  dispatchSnapshotRuntimeEvent(ARCHIVE_SNAPSHOT_UPDATED_EVENT, {
    revision: snapshot.revision,
    updatedAt: snapshot.updatedAt,
    checksum: snapshot.checksum,
  });
  return wroteGlobal;
}

export function syncLocalArchiveSnapshot(options?: {
  forceReplace?: boolean;
  cgCleared?: boolean;
  presetChanged?: boolean;
  reason?: string;
}): LocalArchiveSnapshotV1 {
  const existing = readGlobalArchiveSnapshot();
  const live = collectLiveArchivePayload();
  const forceReplace = options?.forceReplace === true;

  let nextPayload: ArchivePayload;
  if (forceReplace || !existing) {
    nextPayload = live;
  } else {
    const mergedMeta = mergeArchivePayloads(existing, live, 'merge').meta;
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
  }

  const nextChecksum = computeArchiveChecksum(nextPayload);
  if (existing && existing.checksum === nextChecksum && !options?.cgCleared) {
    return existing;
  }

  const nextSnapshot = buildLocalArchiveSnapshot(nextPayload, {
    revision: (existing?.revision ?? 0) + 1,
    cgClearedAt: options?.cgCleared
      ? new Date().toISOString()
      : Object.keys(nextPayload.meta.cgUnlocks).length === 0
        ? existing?.cgClearedAt
        : undefined,
  });
  writeArchiveSnapshotToMirrors(nextSnapshot);
  return nextSnapshot;
}

export async function reconcileLocalArchiveSnapshotOnStartup(): Promise<ArchiveReconcileResult> {
  const live = collectLiveArchivePayload();
  const saved = await readBestArchiveSnapshot();

  if (!saved) {
    if (isArchivePayloadEmpty(live)) {
      return {
        action: 'none',
        changed: false,
        restoredCgCount: 0,
        restoredAvatarCount: 0,
        restoredPresetCount: 0,
        restoredPreferenceCount: 0,
        snapshot: null,
      };
    }
    const seeded = buildLocalArchiveSnapshot(live, { revision: 1 });
    writeArchiveSnapshotToMirrors(seeded);
    return {
      action: 'seeded',
      changed: false,
      restoredCgCount: 0,
      restoredAvatarCount: 0,
      restoredPresetCount: 0,
      restoredPreferenceCount: 0,
      snapshot: seeded,
    };
  }

  const savedPayload = normalizeArchivePayload(saved);
  // 启动对账：多周目档案以并集保护（避免删卡重导清空角色变量），偏好设置仅补空缺不覆盖本机新设置。
  const mergedMetaPayload = mergeArchivePayloads(live, savedPayload, 'merge');
  const restoreTarget: ArchivePayload = {
    meta: mergedMetaPayload.meta,
    preferences: savedPayload.preferences,
  };
  const applied = applyArchivePayloadToLive(restoreTarget, {
    fillMissingPreferencesOnly: true,
    preserveLocalUploadedWallpaper: true,
  });

  const liveAfterRestore = collectLiveArchivePayload();
  const finalPayload: ArchivePayload = {
    meta: mergeArchivePayloads(savedPayload, liveAfterRestore, 'merge').meta,
    preferences: {
      ...savedPayload.preferences,
      ...liveAfterRestore.preferences,
    },
  };
  const finalChecksum = computeArchiveChecksum(finalPayload);
  const globalSnapshot = readGlobalArchiveSnapshot();
  const needsMirrorWrite = !globalSnapshot || globalSnapshot.checksum !== finalChecksum;

  let finalSnapshot = saved;
  if (needsMirrorWrite) {
    finalSnapshot = buildLocalArchiveSnapshot(finalPayload, {
      revision: Math.max(saved.revision, globalSnapshot?.revision ?? 0) + (saved.checksum === finalChecksum ? 0 : 1),
      cgClearedAt: Object.keys(finalPayload.meta.cgUnlocks).length === 0 ? saved.cgClearedAt : undefined,
    });
    writeArchiveSnapshotToMirrors(finalSnapshot);
  }

  const action: ArchiveReconcileResult['action'] = applied.changed
    ? 'restored'
    : needsMirrorWrite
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
    summary: summarizeArchiveSnapshot(snapshot),
  };
}

export function importLocalArchiveSnapshot(rawText: string, mode: 'merge' | 'replace' = 'merge'): ArchiveImportResult {
  const parsed = parseLocalArchiveSnapshotJson(rawText);
  if (!parsed.ok || !parsed.snapshot) {
    return { ok: false, error: parsed.error || '无法解析快照文件。', mode };
  }

  const live = collectLiveArchivePayload();
  const targetPayload = mergeArchivePayloads(live, parsed.snapshot, mode);
  const applied = applyArchivePayloadToLive(targetPayload, {
    fillMissingPreferencesOnly: false,
    preserveLocalUploadedWallpaper: mode === 'merge',
  });

  const existing = readGlobalArchiveSnapshot();
  const savedSnapshot = buildLocalArchiveSnapshot(collectLiveArchivePayload(), {
    revision: Math.max(existing?.revision ?? 0, parsed.snapshot.revision) + 1,
  });
  writeArchiveSnapshotToMirrors(savedSnapshot);

  return {
    ok: true,
    mode,
    applied,
    snapshot: savedSnapshot,
    summary: summarizeArchiveSnapshot(savedSnapshot),
  };
}

export function installLocalArchiveSnapshotRuntime(): () => void {
  const windows = getRuntimeWindows();
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingForceReplace = false;
  let pendingCgCleared = false;
  let pendingPresetChanged = false;
  let stopped = false;

  const flushSync = () => {
    debounceTimer = undefined;
    if (stopped) return;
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
    if (stopped) return;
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
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
      flushSync();
    } else {
      try {
        syncLocalArchiveSnapshot({ forceReplace: false });
      } catch {
        // Best-effort sync on page hide.
      }
    }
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

  void reconcileLocalArchiveSnapshotOnStartup()
    .then(result => {
      if (stopped || result.action !== 'restored') return;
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
    stopped = true;
    if (debounceTimer !== undefined) {
      clearTimeout(debounceTimer);
      debounceTimer = undefined;
    }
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
