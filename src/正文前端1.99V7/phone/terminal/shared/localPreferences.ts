import {
  dataUrlToBlob,
  deleteIndexedImage,
  getIndexedImageBlob,
  isDataImageUrl,
  isIndexedImageRef,
  makeIndexedImageRef,
  saveIndexedImageBlob,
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

const avatarRequests = new Map<string, Promise<Blob | null>>();

function trackAvatarRequest(primaryKey: string, task: Promise<Blob | null>) {
  const pending = task.finally(() => {
    if (avatarRequests.get(primaryKey) === pending) avatarRequests.delete(primaryKey);
  });
  avatarRequests.set(primaryKey, pending);
  return pending;
}

function dispatchPlayerAvatarUpdated(value: string | null) {
  try {
    window.dispatchEvent(new CustomEvent(PLAYER_AVATAR_UPDATED_EVENT, { detail: { value } }));
  } catch {
    // Cross-context dispatch is best-effort only.
  }
}

function getStoredPlayerAvatarSource(storage: Storage, primaryKey: string): string | null {
  const primaryValue = storage.getItem(primaryKey);
  if (primaryValue?.trim()) return primaryValue;

  for (const legacyKey of LEGACY_PLAYER_AVATAR_KEYS) {
    const legacyValue = storage.getItem(legacyKey);
    if (!legacyValue?.trim()) continue;
    if (!isDataImageUrl(legacyValue) && !isIndexedImageRef(legacyValue)) {
      try {
        storage.setItem(primaryKey, legacyValue);
      } catch (error) {
        console.warn('[性斗学园] 迁移头像链接失败:', error);
      }
    }
    return legacyValue;
  }

  return null;
}

export function getStoredPlayerAvatar(): string | null {
  const storage = getStorage();
  if (!storage) return null;

  return getStoredPlayerAvatarSource(storage, scopedKey(PLAYER_AVATAR_STORAGE_KEY));
}

export function getStoredPlayerAvatarSyncUrl(): string | null {
  const value = getStoredPlayerAvatar();
  if (!value || isIndexedImageRef(value)) return null;
  return value;
}

function writePlayerAvatar(storage: Storage, primaryKey: string, source: Blob | string, migrate = false) {
  const ref = makeIndexedImageRef(primaryKey);
  const prepared = typeof source === 'string' ? dataUrlToBlob(source) : Promise.resolve(source);
  // 清空或重新选图会替换当前写入，旧图片解码结束时不能再覆盖新头像。
  const pending: Promise<Blob | null> = trackAvatarRequest(
    primaryKey,
    prepared.then(async blob => {
      if (avatarRequests.get(primaryKey) !== pending) return null;
      await saveIndexedImageBlob(ref, blob);
      if (avatarRequests.get(primaryKey) !== pending) return null;
      storage.setItem(primaryKey, ref);
      if (migrate) {
        for (const key of LEGACY_PLAYER_AVATAR_KEYS) storage.removeItem(key);
      }
      if (primaryKey === scopedKey(PLAYER_AVATAR_STORAGE_KEY)) dispatchPlayerAvatarUpdated(ref);
      return blob;
    }),
  );
  return pending;
}

export async function resolveStoredPlayerAvatar(): Promise<string | null> {
  const storage = getStorage();
  if (!storage) return null;
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  let pending = avatarRequests.get(primaryKey);
  if (!pending) {
    const value = getStoredPlayerAvatarSource(storage, primaryKey)?.trim();
    if (!value) return null;
    if (isIndexedImageRef(value)) {
      if (value !== makeIndexedImageRef(primaryKey)) return null;
      pending = trackAvatarRequest(primaryKey, getIndexedImageBlob(value));
    } else if (isDataImageUrl(value)) {
      pending = writePlayerAvatar(storage, primaryKey, value, true);
    } else return value;
  }
  const blob = await pending;
  return blob && primaryKey === scopedKey(PLAYER_AVATAR_STORAGE_KEY) ? URL.createObjectURL(blob) : null;
}

export function saveStoredPlayerAvatar(avatarUrl: string): void {
  const storage = getStorage();
  if (!storage) return;
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  storage.setItem(primaryKey, avatarUrl);
  avatarRequests.delete(primaryKey);
  dispatchPlayerAvatarUpdated(avatarUrl);
}

async function savePlayerAvatar(source: Blob | string): Promise<string> {
  const storage = getStorage();
  if (!storage) throw new Error('localStorage is not available');
  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  const blob = await writePlayerAvatar(storage, primaryKey, source);
  if (!blob || primaryKey !== scopedKey(PLAYER_AVATAR_STORAGE_KEY)) throw new Error('头像或聊天已切换');
  return URL.createObjectURL(blob);
}

export function saveStoredPlayerAvatarBlob(blob: Blob): Promise<string> {
  return savePlayerAvatar(blob);
}

export function saveStoredPlayerAvatarDataUrl(dataUrl: string): Promise<string> {
  return savePlayerAvatar(dataUrl);
}

export function clearStoredPlayerAvatar(): void {
  const storage = getStorage();
  if (!storage) return;

  const primaryKey = scopedKey(PLAYER_AVATAR_STORAGE_KEY);
  avatarRequests.delete(primaryKey);
  storage.removeItem(primaryKey);
  for (const legacyKey of LEGACY_PLAYER_AVATAR_KEYS) {
    storage.removeItem(legacyKey);
  }
  void deleteIndexedImage(makeIndexedImageRef(primaryKey)).catch(error => console.warn('[性斗学园] 清理头像失败:', error));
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
