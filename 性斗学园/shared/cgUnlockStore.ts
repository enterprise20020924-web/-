import { CG_CONFIGS, type CharacterCGConfig } from '../战斗界面/data/cgConfig';
import { NAME_ALIASES } from '../战斗界面/enemyDatabase';
import {
  CHARACTER_CG_UNLOCKS_VARIABLE_KEY,
  CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY,
  CG_UNLOCK_RECORDS_UPDATED_EVENT,
  clearAllCGUnlockRecords,
  createCGUnlockStore,
  ensureBossBattleRecords,
  ensureYamadaHanakoBossBattleRecord,
  getBossBattleRecords,
  getCGImageKey,
  getCGSlotKey,
  hasYamadaHanakoBeenChallenged,
  isCGSlotUnlocked,
  markYamadaHanakoDisguiseEscape,
  type BossBattleRecords,
  type CGGenderKey,
  type CGResultKey,
  type CGUnlockMutationResult,
  type SerializableCGUnlockMap,
  type YamadaHanakoBossBattleRecord,
} from './cgUnlockFactory';

export {
  CHARACTER_CG_UNLOCKS_VARIABLE_KEY,
  CHAT_BOSS_BATTLE_RECORDS_VARIABLE_KEY,
  CG_UNLOCK_RECORDS_UPDATED_EVENT,
  clearAllCGUnlockRecords,
  ensureBossBattleRecords,
  ensureYamadaHanakoBossBattleRecord,
  getBossBattleRecords,
  getCGImageKey,
  getCGSlotKey,
  hasYamadaHanakoBeenChallenged,
  isCGSlotUnlocked,
  markYamadaHanakoDisguiseEscape,
};
export type {
  BossBattleRecords,
  CGGenderKey,
  CGResultKey,
  CGUnlockMutationResult,
  SerializableCGUnlockMap,
  YamadaHanakoBossBattleRecord,
};

const defaultStore = createCGUnlockStore<CharacterCGConfig>(CG_CONFIGS, NAME_ALIASES);

export const getCGConfigForCharacter = defaultStore.getCGConfigForCharacter;
export const getCGCharacterName = defaultStore.getCGCharacterName;
export const getAllCGKeysForConfig = defaultStore.getAllCGKeysForConfig;
export const getAllCGKeysForCharacter = defaultStore.getAllCGKeysForCharacter;
export const readMvuCGUnlockMap = defaultStore.readMvuCGUnlockMap;
export const migrateLegacyCGUnlocksToCharacterVariables = defaultStore.migrateLegacyCGUnlocksToCharacterVariables;
export const getAllUnlockedCGKeysByCharacter = defaultStore.getAllUnlockedCGKeysByCharacter;
export const getCharacterUnlockedCGKeys = defaultStore.getCharacterUnlockedCGKeys;
export const unlockCharacterCGKey = defaultStore.unlockCharacterCGKey;
export const unlockAllCGsForCharacter = defaultStore.unlockAllCGsForCharacter;
export const unlockMaxFavorCharacterCGsFromMvuData = defaultStore.unlockMaxFavorCharacterCGsFromMvuData;
