import type { PlayerPresetSummary } from '../../shared/playerPresetStore';
import { getAvailableArchetypes, MAGIC_GIRL_ARCHETYPE_ID, MAGIC_GIRL_DEFAULT_NAME } from '../constants';
import { getSelectedIdentity } from '../data/identityDatabase';
import { Gender, INITIAL_CHARACTER_DATA, type CharacterData } from '../types';
import { applyIdentityStartingAttributes } from './identityStartingAttributes';
import { hasInitializedUserProfile } from './userProfile';

export type AdmissionGender = Gender.MALE | Gender.FEMALE;

export type AdmissionCharacterCard =
  | { kind: 'custom'; key: string; position: number }
  | {
      kind: 'identity';
      key: string;
      position: number;
      archetypeId: string;
      name: string;
      characterName?: string;
      preset?: PlayerPresetSummary;
    }
  | { kind: 'empty'; key: string; position: number };

export interface AdmissionIdentityChoice {
  gender: AdmissionGender;
  archetypeId: string;
  presetName?: string;
  characterName?: string;
}

function createIdentitySlots(gender: AdmissionGender) {
  const identities = getAvailableArchetypes({ name: '', gender });
  const display = [...identities];
  if (gender === Gender.FEMALE) {
    const featured = [MAGIC_GIRL_ARCHETYPE_ID, 'f_gyaru', 'f_chuuni', 'f_bimbo', 'f_mesugaki'];
    const rank = new Map(featured.map((id, index) => [id, index]));
    display.sort((a, b) => (rank.get(a.id) ?? rank.size) - (rank.get(b.id) ?? rank.size));
  }
  const positions = new Map(display.map(({ id }, index) => [id, index + 2]));
  // 旧预设依登记册顺序绑定，每张卡写入自己的展示位。
  return identities.map(({ id, name }) => ({
    kind: 'identity' as const,
    key: id,
    archetypeId: id,
    name: id === MAGIC_GIRL_ARCHETYPE_ID ? MAGIC_GIRL_DEFAULT_NAME : name,
    ...(id === MAGIC_GIRL_ARCHETYPE_ID ? { characterName: MAGIC_GIRL_DEFAULT_NAME } : {}),
    position: positions.get(id)!,
  }));
}

const slotsInPresetOrder = {
  [Gender.FEMALE]: createIdentitySlots(Gender.FEMALE),
  [Gender.MALE]: createIdentitySlots(Gender.MALE),
};

function matchesGender(preset: PlayerPresetSummary, gender: AdmissionGender) {
  const presetGender = preset.gender ?? INITIAL_CHARACTER_DATA.gender;
  return presetGender === gender || presetGender === Gender.OTHER;
}

export function createAdmissionCharacterDeck(
  presets: PlayerPresetSummary[],
  gender: AdmissionGender,
): AdmissionCharacterCard[] {
  const byIdentity = new Map<string, PlayerPresetSummary>();
  const legacy: PlayerPresetSummary[] = [];
  for (const preset of presets) {
    if (!matchesGender(preset, gender)) continue;
    const name = preset.characterName || preset.name;
    const id = preset.archetypeId || (name === MAGIC_GIRL_DEFAULT_NAME ? MAGIC_GIRL_ARCHETYPE_ID : null);
    if (!id) legacy.push(preset);
    else if (!byIdentity.has(id)) byIdentity.set(id, preset);
  }
  const cards: AdmissionCharacterCard[] = [{ kind: 'custom', key: 'custom', position: 1 }];
  let nextLegacy = 0;
  for (const slot of slotsInPresetOrder[gender]) {
    const preset = byIdentity.get(slot.key) ?? (slot.key === MAGIC_GIRL_ARCHETYPE_ID ? undefined : legacy[nextLegacy++]);
    cards[slot.position - 1] = { ...slot, preset };
  }
  return cards;
}

export function getAdmissionCharacterPage(cards: AdmissionCharacterCard[], requestedPage: number, pageSize: number) {
  const pageCount = Math.max(1, Math.ceil(cards.length / pageSize));
  const index = Math.max(0, Math.min(requestedPage, pageCount - 1));
  const visibleCards = cards.slice(index * pageSize, (index + 1) * pageSize);
  // Keep the final row complete without adding selectable or persisted records.
  while (visibleCards.length < pageSize) {
    const position = index * pageSize + visibleCards.length + 1;
    visibleCards.push({ kind: 'empty', key: `padding:${position}`, position });
  }
  return { index, pageCount, cards: visibleCards };
}

export function filterAdmissionPresets(presets: PlayerPresetSummary[], gender: AdmissionGender) {
  return presets.filter(preset => matchesGender(preset, gender));
}

export function cloneAdmissionCharacter(data: CharacterData): CharacterData {
  return {
    ...data,
    attributes: {
      ...data.attributes,
      角色基础: { ...data.attributes.角色基础 },
      核心状态: { ...data.attributes.核心状态 },
      基础属性: { ...data.attributes.基础属性 },
    },
    configFeatures: { ...data.configFeatures },
    userProfile: data.userProfile && { ...data.userProfile },
    initialActiveSkills: [...data.initialActiveSkills],
    initialPassiveSkills: [...data.initialPassiveSkills],
  };
}

export function createCustomAdmissionCharacter(gender: AdmissionGender): CharacterData {
  return {
    ...cloneAdmissionCharacter(INITIAL_CHARACTER_DATA),
    gender,
    configFeatures: {
      hasBreasts: gender === Gender.FEMALE,
      hasPenis: gender === Gender.MALE,
    },
  };
}

export function createAdmissionIdentityCharacter(
  choice: AdmissionIdentityChoice,
  source?: CharacterData,
): CharacterData {
  const data = source ? cloneAdmissionCharacter(source) : createCustomAdmissionCharacter(choice.gender);
  const identity = getSelectedIdentity(choice);
  const profile =
    source && hasInitializedUserProfile(source, choice.archetypeId) ? source.userProfile : identity?.userProfile;
  return applyIdentityStartingAttributes(
    {
      ...data,
      userProfile: profile ? { ...profile } : data.userProfile,
      userProfilePresetId: identity?.userProfile ? choice.archetypeId : undefined,
      name: source
        ? data.name
        : choice.archetypeId === MAGIC_GIRL_ARCHETYPE_ID
          ? (choice.characterName ?? MAGIC_GIRL_DEFAULT_NAME)
          : (choice.characterName ?? identity?.defaultName ?? data.name),
      age: source?.age ?? identity?.defaultAge ?? data.age,
      height: source?.height ?? identity?.defaultHeight ?? data.height,
      gender: choice.gender,
      archetypeId: choice.archetypeId,
      configFeatures: {
        hasBreasts: choice.gender === Gender.FEMALE,
        hasPenis: choice.gender === Gender.MALE,
      },
    },
    source,
  );
}
