import {
  deleteIndexedImage,
  getIndexedImageObjectUrl,
  isDataImageUrl,
  isIndexedImageRef,
  makeIndexedImageRef,
  saveIndexedImageBlob,
  saveIndexedImageDataUrl,
} from './indexedImageStore';

export const PLAYER_AVATAR_STORAGE_KEY = 'xuedou_player_avatar_url';
export const ACTIVATED_CHEAT_CODES_STORAGE_KEY = 'xuedou_activated_cheat_codes';
export const UNLOCKED_CG_STORAGE_KEY = 'xuedou_unlocked_cgs';
export const LEGACY_CG_MIGRATED_STORAGE_KEY = 'xuedou_cg_legacy_migrated_v2';
export const CHARACTER_CG_FALLBACK_STORAGE_KEY = 'xuedou_character_cg_unlocks_fallback_v1';
export const SPECIAL_BATTLE_UNLOCK_STORAGE_KEY = 'xuedou_shop_special_battle_unlocked';
export const PLAYER_AVATAR_UPDATED_EVENT = 'fatria-player-avatar-updated';

const LEGACY_PLAYER_AVATAR_KEYS = ['xuedou_profile_avatar_url', 'combat_player_custom_avatar'];
const LEGACY_UNLOCKED_CG_KEYS = ['unlocked_cgs'];
const LEGACY_SPECIAL_BATTLE_UNLOCK_KEYS = ['shop_unlock_special_battle'];

export type CGGenderKey = 'male' | 'female';
export type CGResultKey = 'defeat' | 'victory';

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch (error) {
    console.warn('[性斗学园] localStorage 不可用:', error);
    return null;
  }
}

export function getResolvedChatScope(): string | null {
  try {
    if (typeof window === 'undefined') {
      return null;
    }
    const globalAny = window as any;
    const chatId = globalAny.SillyTavern?.getCurrentChatId?.();
    const normalized = typeof chatId === 'string' || typeof chatId === 'number' ? String(chatId).trim() : '';
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

export function getCurrentChatScope(): string {
  return getResolvedChatScope() || 'global';
}

function scopedKey(baseKey: string): string {
  return `${baseKey}:${getCurrentChatScope()}`;
}

function getPlayerAvatarImageRef(): string {
  return makeIndexedImageRef(`${PLAYER_AVATAR_STORAGE_KEY}:${getCurrentChatScope()}`);
}

function dispatchPlayerAvatarUpdated(value: string | null) {
  try {
    window.dispatchEvent(new CustomEvent(PLAYER_AVATAR_UPDATED_EVENT, { detail: { value } }));
  } catch {
    // Cross-context dispatch is best-effort only.
  }
}

function getStoredPlayerAvatarSource(storage: Storage): { value: string; primaryKey: string } | null {
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  const primaryValue = storage.getItem(primaryKey);
  if (primaryValue?.trim()) {
    return { value: primaryValue, primaryKey };
  }

  for (const legacyKey of LEGACY_PLAYER_AVATAR_KEYS) {
    const legacyValue = storage.getItem(legacyKey);
    if (legacyValue?.trim()) {
      try {
        storage.setItem(primaryKey, legacyValue);
      } catch {
        // The async resolver will migrate large legacy data URLs without duplicating them.
      }
      return { value: legacyValue, primaryKey };
    }
  }

  return null;
}

export function getStoredPlayerAvatar(): string | null {
  const storage = getStorage();
  if (!storage) return null;

  return getStoredPlayerAvatarSource(storage)?.value ?? null;
}

export function getStoredPlayerAvatarSyncUrl(): string | null {
  const value = getStoredPlayerAvatar();
  if (!value || isIndexedImageRef(value)) return null;
  return value;
}

export async function resolveStoredPlayerAvatar(): Promise<string | null> {
  const storage = getStorage();
  if (!storage) return null;

  const source = getStoredPlayerAvatarSource(storage);
  const value = source?.value.trim();
  if (!source || !value) return null;

  if (isDataImageUrl(value)) {
    const ref = getPlayerAvatarImageRef();
    await saveIndexedImageDataUrl(ref, value);
    storage.removeItem(source.primaryKey);
    storage.setItem(source.primaryKey, ref);
    for (const legacyKey of LEGACY_PLAYER_AVATAR_KEYS) {
      storage.removeItem(legacyKey);
    }
    dispatchPlayerAvatarUpdated(ref);
    return getIndexedImageObjectUrl(ref);
  }

  if (isIndexedImageRef(value)) {
    return getIndexedImageObjectUrl(value);
  }

  return value;
}

export function saveStoredPlayerAvatar(avatarUrl: string): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(scopedKey(PLAYER_AVATAR_STORAGE_KEY), avatarUrl);
  dispatchPlayerAvatarUpdated(avatarUrl);
}

export async function saveStoredPlayerAvatarBlob(blob: Blob): Promise<string> {
  const storage = getStorage();
  if (!storage) {
    throw new Error('localStorage is not available');
  }

  const ref = getPlayerAvatarImageRef();
  await saveIndexedImageBlob(ref, blob);
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  storage.removeItem(primaryKey);
  storage.setItem(primaryKey, ref);
  dispatchPlayerAvatarUpdated(ref);

  const objectUrl = await getIndexedImageObjectUrl(ref);
  if (!objectUrl) {
    throw new Error('Saved avatar could not be loaded');
  }
  return objectUrl;
}

export async function saveStoredPlayerAvatarDataUrl(dataUrl: string): Promise<string> {
  const storage = getStorage();
  if (!storage) {
    throw new Error('localStorage is not available');
  }

  const ref = getPlayerAvatarImageRef();
  await saveIndexedImageDataUrl(ref, dataUrl);
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  storage.removeItem(primaryKey);
  storage.setItem(primaryKey, ref);
  dispatchPlayerAvatarUpdated(ref);

  const objectUrl = await getIndexedImageObjectUrl(ref);
  if (!objectUrl) {
    throw new Error('Saved avatar could not be loaded');
  }
  return objectUrl;
}

export function clearStoredPlayerAvatar(): void {
  const storage = getStorage();
  if (!storage) return;

  const storedValue = getStoredPlayerAvatarSource(storage)?.value;
  storage.removeItem(scopedKey(PLAYER_AVATAR_STORAGE_KEY));
  for (const legacyKey of LEGACY_PLAYER_AVATAR_KEYS) {
    storage.removeItem(legacyKey);
  }
  if (storedValue && isIndexedImageRef(storedValue)) {
    void deleteIndexedImage(storedValue);
  }
  void deleteIndexedImage(getPlayerAvatarImageRef());
  dispatchPlayerAvatarUpdated(null);
}

export function getActivatedCheatCodes(): Set<string> {
  const storage = getStorage();
  if (!storage) return new Set();

  const rawValue = storage.getItem(scopedKey(ACTIVATED_CHEAT_CODES_STORAGE_KEY));
  if (!rawValue) return new Set();

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((code): code is string => typeof code === 'string'));
  } catch (error) {
    console.warn('[性斗学园] 作弊码记录解析失败，将重置本地记录:', error);
    return new Set();
  }
}

export function saveActivatedCheatCodes(codes: Iterable<string>): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(scopedKey(ACTIVATED_CHEAT_CODES_STORAGE_KEY), JSON.stringify([...codes]));
}

function parseStoredStringSet(rawValue: string | null, label: string): Set<string> {
  if (!rawValue) return new Set();

  try {
    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((value): value is string => typeof value === 'string'));
  } catch (error) {
    console.warn(`[性斗学园] ${label}解析失败，将忽略本地记录:`, error);
    return new Set();
  }
}

function listScopedUnlockedCGStorageKeys(storage: Storage): string[] {
  const prefix = `${UNLOCKED_CG_STORAGE_KEY}:`;
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && key.startsWith(prefix)) {
      keys.push(key);
    }
  }
  return keys;
}

export function isLegacyCGStorageMigrated(): boolean {
  const storage = getStorage();
  if (!storage) return true;
  return storage.getItem(LEGACY_CG_MIGRATED_STORAGE_KEY) === '1';
}

export function getUnlockedCGKeys(): Set<string> {
  const storage = getStorage();
  if (!storage || storage.getItem(LEGACY_CG_MIGRATED_STORAGE_KEY) === '1') {
    return new Set();
  }

  const unlockedKeys = new Set<string>();
  const resolvedScope = getResolvedChatScope();
  if (resolvedScope) {
    const primaryKey = `${UNLOCKED_CG_STORAGE_KEY}:${resolvedScope}`;
    for (const key of parseStoredStringSet(storage.getItem(primaryKey), 'CG解锁记录')) {
      unlockedKeys.add(key);
    }
  }

  for (const legacyKey of LEGACY_UNLOCKED_CG_KEYS) {
    for (const key of parseStoredStringSet(storage.getItem(legacyKey), '旧CG解锁记录')) {
      unlockedKeys.add(key);
    }
  }

  return unlockedKeys;
}

export function markLegacyCGKeysMigratedAndCleanup(): void {
  const storage = getStorage();
  if (!storage) return;

  for (const legacyKey of LEGACY_UNLOCKED_CG_KEYS) {
    storage.removeItem(legacyKey);
  }
  for (const scoped of listScopedUnlockedCGStorageKeys(storage)) {
    storage.removeItem(scoped);
  }
  storage.setItem(LEGACY_CG_MIGRATED_STORAGE_KEY, '1');
}

export function clearAllLocalCGUnlockStorage(): void {
  const storage = getStorage();
  if (!storage) return;

  for (const legacyKey of LEGACY_UNLOCKED_CG_KEYS) {
    storage.removeItem(legacyKey);
  }
  for (const scoped of listScopedUnlockedCGStorageKeys(storage)) {
    storage.removeItem(scoped);
  }
  storage.removeItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
  storage.setItem(LEGACY_CG_MIGRATED_STORAGE_KEY, '1');
}

export function readFallbackCharacterCGUnlockMap(): Record<string, string[]> {
  const storage = getStorage();
  if (!storage) return {};

  const rawValue = storage.getItem(CHARACTER_CG_FALLBACK_STORAGE_KEY);
  if (!rawValue) return {};

  try {
    const parsed = JSON.parse(rawValue);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, string[]>;
  } catch (error) {
    console.warn('[性斗学园] 本地角色CG缓存解析失败，将忽略:', error);
    return {};
  }
}

export function saveFallbackCharacterCGUnlockMap(unlockMap: Record<string, string[]>): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(CHARACTER_CG_FALLBACK_STORAGE_KEY, JSON.stringify(unlockMap));
}

export function saveUnlockedCGKeys(keys: Iterable<string>): void {
  const storage = getStorage();
  const resolvedScope = getResolvedChatScope();
  if (!storage || !resolvedScope) return;
  storage.setItem(`${UNLOCKED_CG_STORAGE_KEY}:${resolvedScope}`, JSON.stringify([...keys]));
}

export function unlockCGKey(cgKey: string): boolean {
  const resolvedScope = getResolvedChatScope();
  if (!resolvedScope) {
    return false;
  }
  const unlockedKeys = getUnlockedCGKeys();
  if (unlockedKeys.has(cgKey)) {
    return false;
  }

  unlockedKeys.add(cgKey);
  saveUnlockedCGKeys(unlockedKeys);
  return true;
}

export function getCGImageKey(cgId: string, imageIndex: number): string {
  return `${cgId}-${imageIndex}`;
}

export function getCGSlotKey(
  genderKey: CGGenderKey,
  resultKey: CGResultKey,
  cgId: string,
  imageIndex: number,
): string {
  return `${genderKey}:${resultKey}:${cgId}-${imageIndex}`;
}

export function isSpecialBattleUnlocked(): boolean {
  const storage = getStorage();
  if (!storage) return false;

  const primaryValue = storage.getItem(scopedKey(SPECIAL_BATTLE_UNLOCK_STORAGE_KEY));
  if (primaryValue === '1') {
    return true;
  }

  for (const legacyKey of LEGACY_SPECIAL_BATTLE_UNLOCK_KEYS) {
    if (storage.getItem(legacyKey) === '1') {
      storage.setItem(scopedKey(SPECIAL_BATTLE_UNLOCK_STORAGE_KEY), '1');
      return true;
    }
  }

  return false;
}

export function saveSpecialBattleUnlocked(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(scopedKey(SPECIAL_BATTLE_UNLOCK_STORAGE_KEY), '1');
}
