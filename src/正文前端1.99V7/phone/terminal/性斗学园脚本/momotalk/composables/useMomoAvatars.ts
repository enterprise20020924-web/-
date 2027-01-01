import { computed, onMounted, onUnmounted, ref, shallowRef, type ComputedRef } from 'vue';
import {
  BACKSTREET_CONTACT_AVATAR_STORAGE_KEY,
  DEFAULT_BACKSTREET_AVATAR_MODE,
  getChibiAvatarName,
  getChibiAvatarUrl,
  getChibiAvatarUrls,
  getDefaultPlayerAvatarUrls,
  getNormalAvatarUrl,
  isChibiAvatarUrl,
  loadContactAvatarModes,
  normalizeBackstreetAvatarMode,
  saveContactAvatarModes,
  type BackstreetAvatarMode,
} from '../../phone/backstreetAvatarSettings';
import { readPlayerIdentityId } from '../../../../../identity/selection';
import { ENEMY_DATABASE, NAME_ALIASES } from '../../../战斗界面/enemyDatabase';
import { revokeIndexedImageObjectUrl } from '../../../shared/indexedImageStore';
import { PLAYER_AVATAR_UPDATED_EVENT, resolveStoredPlayerAvatar } from '../../../shared/localPreferences';
import {
  AVATAR_VARIATIONS_UPDATED_EVENT,
  filterAvailableAvatarVariationOptions,
  getAllAvatarVariationOptions,
  getAllAvatarVariationRecordsByCharacter,
  getAvatarVariationConfigForCharacter,
  getAvatarVariationUrl,
  selectAvatarVariation,
  type AvatarVariationKey,
  type AvatarVariationOption,
  type SerializableAvatarVariationMap,
} from '../../../shared/avatarVariationStore';

const PHONE_PREFS_STORAGE_KEY = 'fatria-status-phone-preferences-v1';
const PHONE_PREFS_UPDATED_EVENT = 'fatria-status-phone-preferences-updated';

export interface MomoAvatarSlide {
  kind: 'normal' | 'chibi' | 'variation';
  variationKey: AvatarVariationKey | null;
  label: string;
  url: string;
  unlocked: boolean;
}

function readDefaultAvatarMode(): BackstreetAvatarMode {
  try {
    const raw = window.localStorage?.getItem(PHONE_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_BACKSTREET_AVATAR_MODE;
    const parsed = JSON.parse(raw) as { backstreetAvatarMode?: unknown };
    return normalizeBackstreetAvatarMode(parsed.backstreetAvatarMode);
  } catch {
    return DEFAULT_BACKSTREET_AVATAR_MODE;
  }
}

export function resolveCanonicalAvatarName(rawName: string): string {
  const name = String(rawName || '').trim();
  if (!name) return name;
  if (name in ENEMY_DATABASE) return name;
  for (const [alias, fullName] of Object.entries(NAME_ALIASES)) {
    if (name.includes(alias)) return fullName;
  }
  return name;
}

export function contactInitial(name: string): string {
  return String(name || '').trim().slice(0, 1) || '?';
}

export function useMomoAvatars(
  getPlayerGender: () => unknown,
  getPlayerName?: () => unknown,
) {
  const failedAvatars = ref(new Set<string>());
  const contactAvatarModes = ref<Record<string, BackstreetAvatarMode>>(loadContactAvatarModes());
  const defaultAvatarMode = ref<BackstreetAvatarMode>(readDefaultAvatarMode());
  const records = shallowRef<SerializableAvatarVariationMap>({});
  const availableOptions = ref<Record<string, AvatarVariationOption[]>>({});
  const playerAvatarCandidates = ref<string[]>([]);
  let playerAvatarRequest = 0;
  let customPlayerAvatar = '';
  const failedPlayerUrls = ref(new Set<string>());
  let refreshToken = 0;

  const playerAvatarUrl = computed(() => {
    const active = playerAvatarCandidates.value.find(url => !failedPlayerUrls.value.has(url));
    return active || '';
  });

  const isPlayerChibiAvatar = computed(() => isChibiAvatarUrl(playerAvatarUrl.value));

  function getRecordKey(name: string): string {
    const fullName = resolveCanonicalAvatarName(name);
    return getAvatarVariationConfigForCharacter(fullName)?.characterName || fullName;
  }

  function getFailureKey(mode: BackstreetAvatarMode | 'variation', avatarName: string, url?: string): string {
    return url ? `${mode}:${avatarName}:${url}` : `${mode}:${avatarName}`;
  }

  function resolveDisplay(
    name: string,
  ): { mode: BackstreetAvatarMode | 'variation'; avatarName: string; url: string } | null {
    const fullName = resolveCanonicalAvatarName(name);
    if (!fullName) return null;
    const config = getAvatarVariationConfigForCharacter(fullName);
    const recordKey = config?.characterName || fullName;
    const selectedKey = records.value[recordKey]?.selected;
    const selectedUrl = config && selectedKey ? getAvatarVariationUrl(config, selectedKey) : '';
    if (
      selectedUrl &&
      selectedKey &&
      !failedAvatars.value.has(getFailureKey('variation', `${recordKey}:${selectedKey}`, selectedUrl))
    ) {
      return { mode: 'variation', avatarName: `${recordKey}:${selectedKey}`, url: selectedUrl };
    }

    const mode = contactAvatarModes.value[recordKey] || defaultAvatarMode.value;
    if (mode === 'chibi') {
      const chibiName = getChibiAvatarName(fullName);
      if (chibiName) {
        for (const candidateUrl of getChibiAvatarUrls(chibiName)) {
          if (!failedAvatars.value.has(getFailureKey('chibi', chibiName, candidateUrl))) {
            return { mode: 'chibi', avatarName: chibiName, url: candidateUrl };
          }
        }
      }
    }

    const normalUrl = getNormalAvatarUrl(fullName);
    if (failedAvatars.value.has(getFailureKey('normal', fullName, normalUrl))) return null;
    return { mode: 'normal', avatarName: fullName, url: normalUrl };
  }

  const displays = new Map<string, ComputedRef<ReturnType<typeof resolveDisplay>>>();

  function displayFor(name: string) {
    let display = displays.get(name);
    if (!display) {
      display = computed(() => resolveDisplay(name));
      displays.set(name, display);
    }
    return display.value;
  }

  function getAvatarUrl(name: string): string {
    return displayFor(name)?.url || '';
  }

  function isChibiAvatar(name: string): boolean {
    return displayFor(name)?.mode === 'chibi';
  }

  function markAvatarFailed(name: string): void {
    const resolved = displayFor(name);
    if (resolved) failedAvatars.value.add(getFailureKey(resolved.mode, resolved.avatarName, resolved.url));
  }

  function markPlayerAvatarFailed(): void {
    const current = playerAvatarUrl.value;
    if (!current) return;
    failedPlayerUrls.value.add(current);
  }

  async function loadPlayerAvatar(): Promise<void> {
    const request = ++playerAvatarRequest;
    const identityId = readPlayerIdentityId('latest') ?? '';
    const defaults = getDefaultPlayerAvatarUrls(getPlayerGender(), getPlayerName?.(), identityId);
    let stored = '';
    try {
      stored = (await resolveStoredPlayerAvatar())?.trim() || '';
    } catch (error) {
      console.warn('[MomoTalk] 读取头像失败:', error);
    }
    if (request !== playerAvatarRequest) return revokeIndexedImageObjectUrl(stored);
    revokeIndexedImageObjectUrl(customPlayerAvatar);
    customPlayerAvatar = stored;
    playerAvatarCandidates.value = stored ? [stored, ...defaults.filter(u => u !== stored)] : defaults;
    failedPlayerUrls.value = new Set();
  }

  async function refreshVariations(): Promise<void> {
    const token = ++refreshToken;
    const next = await getAllAvatarVariationRecordsByCharacter();
    if (token === refreshToken) records.value = next;
  }

  function refreshVariationsForNames(names: string[]): Promise<void> {
    return names.length ? refreshVariations() : Promise.resolve();
  }

  async function prepareAvatarPicker(name: string): Promise<void> {
    const key = getRecordKey(name);
    const options = getAllAvatarVariationOptions(key);
    const [, available] = await Promise.all([
      refreshVariations(),
      filterAvailableAvatarVariationOptions(options).catch(() => options),
    ]);
    availableOptions.value[key] = available;
  }

  function getSlidesForCharacter(name: string): MomoAvatarSlide[] {
    const fullName = resolveCanonicalAvatarName(name);
    const recordKey = getRecordKey(fullName);
    const chibiName = getChibiAvatarName(fullName);
    const slides: MomoAvatarSlide[] = [];
    if (chibiName) {
      slides.push({
        kind: 'chibi',
        variationKey: null,
        label: 'Q版头像',
        url: getChibiAvatarUrl(chibiName),
        unlocked: true,
      });
    }
    slides.push({
      kind: 'normal',
      variationKey: null,
      label: '标准头像',
      url: getNormalAvatarUrl(fullName),
      unlocked: true,
    });

    const config = getAvatarVariationConfigForCharacter(recordKey);
    if (config) {
      const unlockedKeys = records.value[config.characterName]?.unlocked || [];
      for (const option of availableOptions.value[config.characterName] || getAllAvatarVariationOptions(config.characterName)) {
        slides.push({
          kind: 'variation',
          variationKey: option.key,
          label: option.label,
          url: option.url,
          unlocked: unlockedKeys.includes(option.key),
        });
      }
    }
    return slides;
  }

  async function applySlideSelection(name: string, slide: MomoAvatarSlide): Promise<void> {
    if (!slide.unlocked) return;
    const fullName = resolveCanonicalAvatarName(name);
    const recordKey = getRecordKey(fullName);
    if (slide.kind === 'variation' && slide.variationKey) {
      await selectAvatarVariation(recordKey, slide.variationKey);
      return;
    }
    await selectAvatarVariation(recordKey, null);
    const nextModes = {
      ...contactAvatarModes.value,
      [recordKey]: (slide.kind === 'chibi' ? 'chibi' : 'normal') as BackstreetAvatarMode,
    };
    contactAvatarModes.value = nextModes;
    saveContactAvatarModes(nextModes);
  }

  const onPrefsUpdated = () => {
    defaultAvatarMode.value = readDefaultAvatarMode();
    contactAvatarModes.value = loadContactAvatarModes();
  };
  const onVariationsUpdated = () => {
    onPrefsUpdated();
    void refreshVariations();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key && e.key !== PHONE_PREFS_STORAGE_KEY && e.key !== BACKSTREET_CONTACT_AVATAR_STORAGE_KEY) return;
    onPrefsUpdated();
  };
  const onPlayerAvatar = () => void loadPlayerAvatar();

  onMounted(() => {
    void loadPlayerAvatar();
    window.addEventListener(PLAYER_AVATAR_UPDATED_EVENT, onPlayerAvatar);
    window.addEventListener(PHONE_PREFS_UPDATED_EVENT, onPrefsUpdated);
    window.addEventListener(AVATAR_VARIATIONS_UPDATED_EVENT, onVariationsUpdated);
    window.addEventListener('storage', onStorage);
  });

  onUnmounted(() => {
    playerAvatarRequest++;
    revokeIndexedImageObjectUrl(customPlayerAvatar);
    window.removeEventListener(PLAYER_AVATAR_UPDATED_EVENT, onPlayerAvatar);
    window.removeEventListener(PHONE_PREFS_UPDATED_EVENT, onPrefsUpdated);
    window.removeEventListener(AVATAR_VARIATIONS_UPDATED_EVENT, onVariationsUpdated);
    window.removeEventListener('storage', onStorage);
  });

  return {
    playerAvatarUrl,
    isPlayerChibiAvatar,
    getAvatarUrl,
    isChibiAvatar,
    markAvatarFailed,
    markPlayerAvatarFailed,
    loadPlayerAvatar,
    refreshVariationsForNames,
    prepareAvatarPicker,
    getSlidesForCharacter,
    applySlideSelection,
  };
}
