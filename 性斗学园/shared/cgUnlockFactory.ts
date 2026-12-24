import {
  clearAllLocalCGUnlockStorage,
  getCGImageKey,
  getCGSlotKey,
  getUnlockedCGKeys,
  isLegacyCGStorageMigrated,
  markLegacyCGKeysMigratedAndCleanup,
  readFallbackCharacterCGUnlockMap,
  saveFallbackCharacterCGUnlockMap,
  type CGGenderKey,
  type CGResultKey,
} from './localPreferences';

export { getCGImageKey, getCGSlotKey };
export type { CGGenderKey, CGResultKey };

export const CHARACTER_CG_UNLOCKS_VARIABLE_KEY = '性斗学园CG解锁记录';
export const CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY = '性斗学园BOSS战记录';
export const CG_UNLOCK_RECORDS_UPDATED_EVENT = 'cg-unlock-records-updated';

const LEGACY_MVU_CG_UNLOCKS_FIELD = '已解锁CG';
const CHARACTER_VARIABLE_OPTION: VariableOption = { type: 'character' };
const CHAT_VARIABLE_OPTION: VariableOption = { type: 'chat' };
const GENERIC_NON_NAME_ALIASES = new Set(['色欲', '鬼族', '贪婪']);
const SCOPED_CG_KEY_PATTERN = /^(male|female):(defeat|victory):(.+)$/;

export interface CompactCGEventConfig {
  id: string;
  images?: { readonly length: number };
}

export interface CompactCharacterCGConfig {
  characterName: string;
  male: {
    defeat: ReadonlyArray<CompactCGEventConfig>;
    victory: ReadonlyArray<CompactCGEventConfig>;
  };
  female: {
    defeat: ReadonlyArray<CompactCGEventConfig>;
    victory: ReadonlyArray<CompactCGEventConfig>;
  };
}

interface CharacterCGKeyIndex {
  allSlotKeys: Set<string>;
  validFlatKeys: Set<string>;
  uniqueFlatToSlot: Map<string, string>;
  flatToSlots: Map<string, string[]>;
}

export interface CGUnlockMutationResult {
  changed: boolean;
  unlockedCount: number;
  characters: string[];
}

export type SerializableCGUnlockMap = Record<string, string[]>;

export interface YamadaHanakoBossBattleRecord {
  是否已挑战: boolean;
  是否已触发伪装逃跑: boolean;
}

export interface BossBattleRecords {
  山田花子: YamadaHanakoBossBattleRecord;
  [bossName: string]: unknown;
}

function normalizeCharacterName(name: string): string {
  return String(name || '')
    .trim()
    .replace(/[·・‧\s\u3000]/g, '');
}

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))];
}

function emptyMutationResult(): CGUnlockMutationResult {
  return {
    changed: false,
    unlockedCount: 0,
    characters: [],
  };
}

function addChangedCharacter(result: CGUnlockMutationResult, characterName: string) {
  if (!result.characters.includes(characterName)) {
    result.characters.push(characterName);
  }
}

export function isCGSlotUnlocked(
  unlockedKeys: ReadonlySet<string> | undefined,
  genderKey: CGGenderKey,
  resultKey: CGResultKey,
  cgId: string,
  imageIndex: number,
): boolean {
  if (!unlockedKeys || unlockedKeys.size === 0) {
    return false;
  }
  return (
    unlockedKeys.has(getCGSlotKey(genderKey, resultKey, cgId, imageIndex)) ||
    unlockedKeys.has(getCGImageKey(cgId, imageIndex))
  );
}

function canUseCharacterVariables(): boolean {
  try {
    if (typeof window === 'undefined') {
      return false;
    }
    const globalAny = window as any;
    return typeof globalAny.getVariables === 'function' && typeof globalAny.insertOrAssignVariables === 'function';
  } catch {
    return false;
  }
}

function readCharacterVariables(): Record<string, any> {
  try {
    if (typeof window === 'undefined') {
      return {};
    }
    const globalAny = window as any;
    if (typeof globalAny.getVariables === 'function') {
      return globalAny.getVariables(CHARACTER_VARIABLE_OPTION) || {};
    }
  } catch (error) {
    console.warn('[性斗学园] 读取角色变量失败:', error);
  }

  return {};
}

function readChatVariables(): Record<string, any> {
  try {
    if (typeof window === 'undefined') {
      return {};
    }
    const globalAny = window as any;
    if (typeof globalAny.getVariables === 'function') {
      return globalAny.getVariables(CHAT_VARIABLE_OPTION) || {};
    }
  } catch (error) {
    console.warn('[性斗学园] 读取聊天变量失败:', error);
  }

  return {};
}

function notifyArchiveSnapshotDirty(detail: { reason: string; forceReplace?: boolean; cgCleared?: boolean }): void {
  if (typeof window === 'undefined') return;
  const targets = [window];
  try {
    if (window.top && window.top !== window) targets.push(window.top);
  } catch {
    // Ignore cross-origin top frame.
  }
  for (const target of targets) {
    try {
      target.dispatchEvent(new CustomEvent('amami:archive-snapshot-dirty', { detail }));
    } catch {
      // Best-effort event dispatch.
    }
  }
}

function saveCharacterCGUnlockMap(
  unlockMap: SerializableCGUnlockMap,
  syncDetail: { reason: string; forceReplace?: boolean; cgCleared?: boolean } = { reason: 'cg-unlock' },
): boolean {
  try {
    if (typeof window === 'undefined') {
      return false;
    }
    const globalAny = window as any;
    if (typeof globalAny.insertOrAssignVariables === 'function') {
      globalAny.insertOrAssignVariables({ [CHARACTER_CG_UNLOCKS_VARIABLE_KEY]: unlockMap }, CHARACTER_VARIABLE_OPTION);
      notifyArchiveSnapshotDirty(syncDetail);
      return true;
    }
  } catch (error) {
    console.warn('[性斗学园] 写入角色CG解锁变量失败:', error);
  }

  return false;
}

function saveBossBattleRecords(records: BossBattleRecords): boolean {
  try {
    if (typeof window === 'undefined') {
      return false;
    }
    const globalAny = window as any;
    if (typeof globalAny.insertOrAssignVariables === 'function') {
      globalAny.insertOrAssignVariables({ [CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY]: records }, CHAT_VARIABLE_OPTION);
      return true;
    }
  } catch (error) {
    console.warn('[性斗学园] 写入聊天Boss战记录失败:', error);
  }

  return false;
}

function normalizeYamadaHanakoBossBattleRecord(rawValue: unknown): YamadaHanakoBossBattleRecord {
  const rawRecord = rawValue && typeof rawValue === 'object' && !Array.isArray(rawValue) ? rawValue : {};
  return {
    是否已挑战: (rawRecord as Record<string, unknown>).是否已挑战 === true,
    是否已触发伪装逃跑: (rawRecord as Record<string, unknown>).是否已触发伪装逃跑 === true,
  };
}

export function getBossBattleRecords(): BossBattleRecords {
  const rawRecords = readChatVariables()[CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY];
  const recordMap = rawRecords && typeof rawRecords === 'object' && !Array.isArray(rawRecords) ? rawRecords : {};
  return {
    ...(recordMap as Record<string, unknown>),
    山田花子: normalizeYamadaHanakoBossBattleRecord((recordMap as Record<string, unknown>).山田花子),
  };
}

export function hasYamadaHanakoBeenChallenged(): boolean {
  return getBossBattleRecords().山田花子.是否已挑战;
}

function hasCompleteYamadaHanakoBossBattleRecord(rawValue: unknown): boolean {
  if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) {
    return false;
  }

  const record = rawValue as Record<string, unknown>;
  return typeof record.是否已挑战 === 'boolean' && typeof record.是否已触发伪装逃跑 === 'boolean';
}

export function ensureBossBattleRecords(): boolean {
  const chatVariables = readChatVariables();
  const rawRecords = chatVariables[CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY];
  const recordMap = rawRecords && typeof rawRecords === 'object' && !Array.isArray(rawRecords) ? rawRecords : {};
  const rawYamadaRecord = (recordMap as Record<string, unknown>).山田花子;

  if (hasCompleteYamadaHanakoBossBattleRecord(rawYamadaRecord)) {
    return false;
  }

  return saveBossBattleRecords(getBossBattleRecords());
}

export const ensureYamadaHanakoBossBattleRecord = ensureBossBattleRecords;

export function markYamadaHanakoDisguiseEscape(): boolean {
  const records = getBossBattleRecords();
  records.山田花子.是否已挑战 = true;
  records.山田花子.是否已触发伪装逃跑 = true;
  return saveBossBattleRecords(records);
}

export async function clearAllCGUnlockRecords(): Promise<boolean> {
  const clearDetail = { reason: 'cg-clear', forceReplace: true, cgCleared: true };
  const clearedCharacter = canUseCharacterVariables() ? saveCharacterCGUnlockMap({}, clearDetail) : true;
  clearAllLocalCGUnlockStorage();
  if (!canUseCharacterVariables()) {
    notifyArchiveSnapshotDirty(clearDetail);
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent(CG_UNLOCK_RECORDS_UPDATED_EVENT, {
        detail: {
          characters: [],
          unlockedCount: 0,
          cleared: true,
        },
      }),
    );
  }

  return clearedCharacter;
}

export function createCGUnlockStore<TConfig extends CompactCharacterCGConfig>(
  cgConfigs: ReadonlyArray<TConfig>,
  nameAliases: Readonly<Record<string, string>>,
) {
  const configByName = new Map<string, TConfig>();
  const keyIndexByCharacter = new Map<string, CharacterCGKeyIndex>();
  const uniqueLegacyFlatKeyOwner = new Map<string, { characterName: string; slotKey: string | null }>();

  const globalFlatKeyOwners = new Map<string, Set<string>>();
  for (const config of cgConfigs) {
    configByName.set(config.characterName, config);

    const allSlotKeys = new Set<string>();
    const validFlatKeys = new Set<string>();
    const flatToSlots = new Map<string, string[]>();

    const pools: ReadonlyArray<[CGGenderKey, CGResultKey, ReadonlyArray<CompactCGEventConfig>]> = [
      ['male', 'defeat', config.male.defeat],
      ['male', 'victory', config.male.victory],
      ['female', 'defeat', config.female.defeat],
      ['female', 'victory', config.female.victory],
    ];

    for (const [genderKey, resultKey, events] of pools) {
      for (const event of events) {
        const imageCount = event?.images?.length ?? 0;
        for (let imageIndex = 0; imageIndex < imageCount; imageIndex++) {
          const slotKey = getCGSlotKey(genderKey, resultKey, event.id, imageIndex);
          const flatKey = getCGImageKey(event.id, imageIndex);
          allSlotKeys.add(slotKey);
          validFlatKeys.add(flatKey);

          const slots = flatToSlots.get(flatKey);
          if (slots) {
            slots.push(slotKey);
          } else {
            flatToSlots.set(flatKey, [slotKey]);
          }

          let owners = globalFlatKeyOwners.get(flatKey);
          if (!owners) {
            owners = new Set();
            globalFlatKeyOwners.set(flatKey, owners);
          }
          owners.add(config.characterName);
        }
      }
    }

    const uniqueFlatToSlot = new Map<string, string>();
    for (const [flatKey, slots] of flatToSlots.entries()) {
      if (slots.length === 1) {
        uniqueFlatToSlot.set(flatKey, slots[0]);
      }
    }

    keyIndexByCharacter.set(config.characterName, {
      allSlotKeys,
      validFlatKeys,
      uniqueFlatToSlot,
      flatToSlots,
    });
  }

  for (const [flatKey, owners] of globalFlatKeyOwners.entries()) {
    if (owners.size !== 1) {
      continue;
    }
    const [characterName] = owners;
    const index = keyIndexByCharacter.get(characterName);
    uniqueLegacyFlatKeyOwner.set(flatKey, {
      characterName,
      slotKey: index?.uniqueFlatToSlot.get(flatKey) ?? null,
    });
  }

  function getCGConfigForCharacter(characterName: string): TConfig | null {
    const normalizedName = normalizeCharacterName(characterName);
    if (!normalizedName) {
      return null;
    }

    const direct = configByName.get(normalizedName);
    if (direct) {
      return direct;
    }

    const withoutStageSuffix = normalizedName.replace(/_\d+$/g, '');
    if (withoutStageSuffix !== normalizedName) {
      const stageMatched = configByName.get(withoutStageSuffix);
      if (stageMatched) {
        return stageMatched;
      }
    }

    if (GENERIC_NON_NAME_ALIASES.has(normalizedName)) {
      return null;
    }

    const aliasTarget = nameAliases[normalizedName];
    if (!aliasTarget) {
      return null;
    }

    const normalizedAliasTarget = normalizeCharacterName(aliasTarget);
    return (
      configByName.get(normalizedAliasTarget) ??
      configByName.get(normalizedAliasTarget.replace(/_\d+$/g, '')) ??
      null
    );
  }

  function getCGCharacterName(characterName: string): string | null {
    return getCGConfigForCharacter(characterName)?.characterName ?? null;
  }

  function getAllCGKeysForConfig(config: TConfig): Set<string> {
    const indexed = keyIndexByCharacter.get(config.characterName);
    if (indexed) {
      return new Set(indexed.allSlotKeys);
    }

    const keys = new Set<string>();
    const pools: ReadonlyArray<[CGGenderKey, CGResultKey, ReadonlyArray<CompactCGEventConfig>]> = [
      ['male', 'defeat', config.male.defeat],
      ['male', 'victory', config.male.victory],
      ['female', 'defeat', config.female.defeat],
      ['female', 'victory', config.female.victory],
    ];

    for (const [genderKey, resultKey, events] of pools) {
      for (const event of events) {
        const imageCount = event?.images?.length ?? 0;
        for (let imageIndex = 0; imageIndex < imageCount; imageIndex++) {
          keys.add(getCGSlotKey(genderKey, resultKey, event.id, imageIndex));
        }
      }
    }

    return keys;
  }

  function getAllCGKeysForCharacter(characterName: string): Set<string> {
    const config = getCGConfigForCharacter(characterName);
    return config ? getAllCGKeysForConfig(config) : new Set();
  }

  function normalizeCGKeyForCharacter(canonicalName: string, rawKey: string): string | null {
    const trimmed = String(rawKey || '').trim();
    if (!trimmed) {
      return null;
    }
    const index = keyIndexByCharacter.get(canonicalName);
    if (!index) {
      return null;
    }
    if (index.allSlotKeys.has(trimmed)) {
      return trimmed;
    }
    if (index.validFlatKeys.has(trimmed)) {
      return index.uniqueFlatToSlot.get(trimmed) ?? trimmed;
    }
    return null;
  }

  function isKeyAlreadyCovered(existingKeys: ReadonlySet<string>, canonicalName: string, normalizedKey: string): boolean {
    if (existingKeys.has(normalizedKey)) {
      return true;
    }
    const scopedMatch = SCOPED_CG_KEY_PATTERN.exec(normalizedKey);
    if (scopedMatch) {
      const flatKey = scopedMatch[3];
      return existingKeys.has(flatKey);
    }
    const index = keyIndexByCharacter.get(canonicalName);
    const matchingSlots = index?.flatToSlots.get(normalizedKey);
    return Boolean(matchingSlots && matchingSlots.length > 0 && matchingSlots.every(slot => existingKeys.has(slot)));
  }

  function pruneRedundantFlatKeys(canonicalName: string, keySet: Set<string>): void {
    const index = keyIndexByCharacter.get(canonicalName);
    if (!index) {
      return;
    }
    for (const key of [...keySet]) {
      if (SCOPED_CG_KEY_PATTERN.test(key)) {
        continue;
      }
      const matchingSlots = index.flatToSlots.get(key);
      if (matchingSlots && matchingSlots.length > 0 && matchingSlots.every(slot => keySet.has(slot))) {
        keySet.delete(key);
      }
    }
  }

  function normalizeUnlockMap(rawValue: unknown): SerializableCGUnlockMap {
    if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) {
      return {};
    }

    const result: Record<string, Set<string>> = {};
    for (const [characterName, cgKeys] of Object.entries(rawValue as Record<string, unknown>)) {
      const canonicalName = getCGCharacterName(characterName);
      if (!canonicalName) {
        continue;
      }

      const bucket = result[canonicalName] ?? new Set<string>();
      for (const rawKey of uniqueStrings(cgKeys)) {
        const normalizedKey = normalizeCGKeyForCharacter(canonicalName, rawKey);
        if (normalizedKey) {
          bucket.add(normalizedKey);
        }
      }
      pruneRedundantFlatKeys(canonicalName, bucket);
      if (bucket.size > 0) {
        result[canonicalName] = bucket;
      }
    }

    return Object.fromEntries(Object.entries(result).map(([characterName, keys]) => [characterName, [...keys]]));
  }

  function getCharacterCGUnlockMap(): SerializableCGUnlockMap {
    if (canUseCharacterVariables()) {
      return normalizeUnlockMap(readCharacterVariables()[CHARACTER_CG_UNLOCKS_VARIABLE_KEY]);
    }
    return normalizeUnlockMap(readFallbackCharacterCGUnlockMap());
  }

  function addCGKeysToUnlockMap(
    unlockMap: SerializableCGUnlockMap,
    characterName: string,
    cgKeys: Iterable<string>,
  ): number {
    const canonicalName = getCGCharacterName(characterName);
    if (!canonicalName) {
      return 0;
    }

    const unlockedKeys = new Set(uniqueStrings(unlockMap[canonicalName]));
    let addedCount = 0;

    for (const rawKey of cgKeys) {
      const normalizedKey = normalizeCGKeyForCharacter(canonicalName, rawKey);
      if (!normalizedKey || isKeyAlreadyCovered(unlockedKeys, canonicalName, normalizedKey)) {
        continue;
      }

      unlockedKeys.add(normalizedKey);
      addedCount++;
    }

    if (addedCount > 0) {
      pruneRedundantFlatKeys(canonicalName, unlockedKeys);
      unlockMap[canonicalName] = [...unlockedKeys];
    }

    return addedCount;
  }

  function addCGKeysToMutationResult(result: CGUnlockMutationResult, characterName: string, addedCount: number) {
    if (addedCount <= 0) {
      return;
    }

    result.changed = true;
    result.unlockedCount += addedCount;
    addChangedCharacter(result, characterName);
  }

  function getLegacyCGUnlockMap(): SerializableCGUnlockMap {
    const legacyKeys = getUnlockedCGKeys();
    const result: Record<string, string[]> = {};
    if (legacyKeys.size === 0) {
      return result;
    }

    for (const rawKey of legacyKeys) {
      const owner = uniqueLegacyFlatKeyOwner.get(rawKey);
      if (!owner) {
        continue;
      }
      const targetKey = owner.slotKey ?? rawKey;
      const list = result[owner.characterName];
      if (list) {
        list.push(targetKey);
      } else {
        result[owner.characterName] = [targetKey];
      }
    }

    return result;
  }

  function readMvuCGUnlockMap(statData: any): SerializableCGUnlockMap {
    const relationships = statData?.关系系统;
    const result: SerializableCGUnlockMap = {};
    if (!relationships || typeof relationships !== 'object') {
      return result;
    }

    for (const config of cgConfigs) {
      const relationship = relationships[config.characterName];
      const unlockedKeys = uniqueStrings(relationship?.[LEGACY_MVU_CG_UNLOCKS_FIELD]);
      if (unlockedKeys.length > 0) {
        result[config.characterName] = unlockedKeys;
      }
    }

    return result;
  }

  function mergeUnlockMap(
    target: SerializableCGUnlockMap,
    source: SerializableCGUnlockMap,
    result: CGUnlockMutationResult,
  ) {
    for (const [characterName, cgKeys] of Object.entries(source)) {
      const addedCount = addCGKeysToUnlockMap(target, characterName, cgKeys);
      const canonicalName = getCGCharacterName(characterName);
      if (canonicalName) {
        addCGKeysToMutationResult(result, canonicalName, addedCount);
      }
    }
  }

  function persistUnlockMap(unlockMap: SerializableCGUnlockMap): boolean {
    if (canUseCharacterVariables()) {
      return saveCharacterCGUnlockMap(unlockMap);
    }
    saveFallbackCharacterCGUnlockMap(unlockMap);
    return false;
  }

  function getMergedUnlockMap(mvuData?: Mvu.MvuData | null): {
    unlockMap: SerializableCGUnlockMap;
    migration: CGUnlockMutationResult;
    shouldCleanupLegacyStorage: boolean;
  } {
    const unlockMap = getCharacterCGUnlockMap();
    const migration = emptyMutationResult();
    const pendingLegacy = !isLegacyCGStorageMigrated();

    if (pendingLegacy) {
      mergeUnlockMap(unlockMap, getLegacyCGUnlockMap(), migration);
    }
    if (mvuData?.stat_data) {
      mergeUnlockMap(unlockMap, readMvuCGUnlockMap(mvuData.stat_data), migration);
    }

    return {
      unlockMap,
      migration,
      shouldCleanupLegacyStorage: pendingLegacy && canUseCharacterVariables(),
    };
  }

  async function migrateLegacyCGUnlocksToCharacterVariables(
    mvuData?: Mvu.MvuData | null,
  ): Promise<CGUnlockMutationResult> {
    const { unlockMap, migration, shouldCleanupLegacyStorage } = getMergedUnlockMap(mvuData);
    let savedToCharacter = !migration.changed;
    if (migration.changed) {
      savedToCharacter = persistUnlockMap(unlockMap);
    }
    if (shouldCleanupLegacyStorage && savedToCharacter) {
      markLegacyCGKeysMigratedAndCleanup();
    }

    return migration;
  }

  async function getAllUnlockedCGKeysByCharacter(): Promise<SerializableCGUnlockMap> {
    const { unlockMap, migration, shouldCleanupLegacyStorage } = getMergedUnlockMap();
    let savedToCharacter = !migration.changed;
    if (migration.changed) {
      savedToCharacter = persistUnlockMap(unlockMap);
    }
    if (shouldCleanupLegacyStorage && savedToCharacter) {
      markLegacyCGKeysMigratedAndCleanup();
    }

    return unlockMap;
  }

  async function getCharacterUnlockedCGKeys(characterName: string): Promise<Set<string>> {
    const canonicalName = getCGCharacterName(characterName);
    if (!canonicalName) {
      return new Set();
    }

    const unlockMap = await getAllUnlockedCGKeysByCharacter();
    return new Set(uniqueStrings(unlockMap[canonicalName]));
  }

  async function unlockCharacterCGKey(characterName: string, cgKey: string): Promise<boolean> {
    const canonicalName = getCGCharacterName(characterName);
    if (!canonicalName || !cgKey) {
      return false;
    }

    const normalizedKey = normalizeCGKeyForCharacter(canonicalName, cgKey);
    if (!normalizedKey) {
      return false;
    }

    const { unlockMap, migration, shouldCleanupLegacyStorage } = getMergedUnlockMap();
    const existingKeys = new Set(uniqueStrings(unlockMap[canonicalName]));
    const wasUnlocked = isKeyAlreadyCovered(existingKeys, canonicalName, normalizedKey);
    const addedCount = addCGKeysToUnlockMap(unlockMap, canonicalName, [normalizedKey]);

    if (migration.changed || addedCount > 0) {
      const savedToCharacter = persistUnlockMap(unlockMap);
      if (shouldCleanupLegacyStorage && savedToCharacter) {
        markLegacyCGKeysMigratedAndCleanup();
      }
    } else if (shouldCleanupLegacyStorage) {
      markLegacyCGKeysMigratedAndCleanup();
    }

    return !wasUnlocked;
  }

  async function unlockAllCGsForCharacter(characterName: string): Promise<CGUnlockMutationResult> {
    const result = emptyMutationResult();
    const config = getCGConfigForCharacter(characterName);
    if (!config) {
      return result;
    }

    const { unlockMap, migration, shouldCleanupLegacyStorage } = getMergedUnlockMap();
    const addedCount = addCGKeysToUnlockMap(unlockMap, config.characterName, getAllCGKeysForConfig(config));

    if (migration.changed || addedCount > 0) {
      const savedToCharacter = persistUnlockMap(unlockMap);
      if (shouldCleanupLegacyStorage && savedToCharacter) {
        markLegacyCGKeysMigratedAndCleanup();
      }
    } else if (shouldCleanupLegacyStorage) {
      markLegacyCGKeysMigratedAndCleanup();
    }

    addCGKeysToMutationResult(result, config.characterName, addedCount);
    return result;
  }

  async function unlockMaxFavorCharacterCGsFromMvuData(mvuData: Mvu.MvuData): Promise<CGUnlockMutationResult> {
    const result = emptyMutationResult();
    const relationships = mvuData.stat_data?.关系系统;
    if (!relationships || typeof relationships !== 'object') {
      return result;
    }

    const unlockMap = getCharacterCGUnlockMap();

    for (const [characterName, relationship] of Object.entries(relationships)) {
      if (characterName === '在场人物' || !relationship || typeof relationship !== 'object') {
        continue;
      }

      const favor = Number((relationship as Record<string, any>).好感度);
      if (!Number.isFinite(favor) || favor < 100) {
        continue;
      }

      const config = getCGConfigForCharacter(characterName);
      if (!config) {
        continue;
      }

      const addedCount = addCGKeysToUnlockMap(unlockMap, config.characterName, getAllCGKeysForConfig(config));
      addCGKeysToMutationResult(result, config.characterName, addedCount);
    }

    if (result.changed) {
      persistUnlockMap(unlockMap);
    }

    return result;
  }

  return {
    getCGConfigForCharacter,
    getCGCharacterName,
    getAllCGKeysForConfig,
    getAllCGKeysForCharacter,
    readMvuCGUnlockMap,
    migrateLegacyCGUnlocksToCharacterVariables,
    getAllUnlockedCGKeysByCharacter,
    getCharacterUnlockedCGKeys,
    unlockCharacterCGKey,
    unlockAllCGsForCharacter,
    unlockMaxFavorCharacterCGsFromMvuData,
  };
}
