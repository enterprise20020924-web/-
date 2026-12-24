import { NAME_ALIASES } from '../战斗界面/enemyDatabase';
import {
  AVATAR_VARIATIONS_UPDATED_EVENT,
  AVATAR_VARIATION_CONFIGS,
  AVATAR_VARIATION_KEYS,
  CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY,
  createAvatarVariationStore,
  filterAvailableAvatarVariationOptions,
  getAvatarVariationUrl,
  isAvatarUrlAvailable,
  type AvatarVariationConfig,
  type AvatarVariationKey,
  type AvatarVariationMutationResult,
  type AvatarVariationOption,
  type AvatarVariationRecord,
  type SerializableAvatarVariationMap,
} from './avatarVariationCore';

export {
  AVATAR_VARIATIONS_UPDATED_EVENT,
  AVATAR_VARIATION_CONFIGS,
  AVATAR_VARIATION_KEYS,
  CHARACTER_AVATAR_VARIATIONS_VARIABLE_KEY,
  filterAvailableAvatarVariationOptions,
  getAvatarVariationUrl,
  isAvatarUrlAvailable,
};
export type {
  AvatarVariationConfig,
  AvatarVariationKey,
  AvatarVariationMutationResult,
  AvatarVariationOption,
  AvatarVariationRecord,
  SerializableAvatarVariationMap,
};

const defaultStore = createAvatarVariationStore(NAME_ALIASES);

export const getAvatarVariationConfigForCharacter = defaultStore.getAvatarVariationConfigForCharacter;
export const getAvatarVariationCharacterName = defaultStore.getAvatarVariationCharacterName;
export const unlockAvatarVariationsFromMvuData = defaultStore.unlockAvatarVariationsFromMvuData;
export const getAllAvatarVariationRecordsByCharacter = defaultStore.getAllAvatarVariationRecordsByCharacter;
export const getUnlockedAvatarVariationOptions = defaultStore.getUnlockedAvatarVariationOptions;
export const getAllAvatarVariationOptions = defaultStore.getAllAvatarVariationOptions;
export const getSelectedAvatarVariationKey = defaultStore.getSelectedAvatarVariationKey;
export const getSelectedAvatarVariationUrl = defaultStore.getSelectedAvatarVariationUrl;
export const selectAvatarVariation = defaultStore.selectAvatarVariation;
