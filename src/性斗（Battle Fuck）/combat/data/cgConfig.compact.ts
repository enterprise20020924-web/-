import { CG_CONFIG_PAYLOAD } from '../generated/cgPayload';
import { decodeGzipJson } from '../compressedJson';
import { resolveEnemyName } from '../enemyDatabase';

export interface CGEvent {
  id: string;
  name: string;
  description: string;
  images: string[];
  probability?: number;
}

export interface CharacterCGConfig {
  characterName: string;
  male: { defeat: CGEvent[]; victory: CGEvent[] };
  female: { defeat: CGEvent[]; victory: CGEvent[] };
}

interface CGConfigPayload {
  configs: CharacterCGConfig[];
}

const payload = await decodeGzipJson<CGConfigPayload>(CG_CONFIG_PAYLOAD);

export const CG_CONFIGS = payload.configs;

export function getCGConfigByCharacter(characterName: string): CharacterCGConfig | null {
  const resolvedName = resolveEnemyName(characterName);
  const exact = CG_CONFIGS.find(config => config.characterName === resolvedName) || null;
  if (exact) return exact;

  const withoutStageSuffix = resolvedName.replace(/_\d+$/g, '');
  if (withoutStageSuffix !== resolvedName) {
    return CG_CONFIGS.find(config => config.characterName === withoutStageSuffix) || null;
  }
  return null;
}

export function selectCGEvent(
  characterName: string,
  playerGender: '男' | '女',
  isVictory: boolean,
): { event: CGEvent; imageUrl: string; description: string; imageIndex: number } | null {
  const config = getCGConfigByCharacter(characterName);
  if (!config) return null;

  const genderKey = playerGender === '男' ? 'male' : 'female';
  const resultKey = isVictory ? 'victory' : 'defeat';
  const events = config[genderKey][resultKey];
  if (!events?.length) return null;

  const rareEvents = events.filter(event => event.probability !== undefined);
  const normalEvents = events.filter(event => event.probability === undefined);
  let selectedEvent = rareEvents.find(event => Math.random() < event.probability!);
  if (!selectedEvent && normalEvents.length > 0) {
    selectedEvent = normalEvents[Math.floor(Math.random() * normalEvents.length)];
  }
  if (!selectedEvent) return null;

  const imageIndex = Math.floor(Math.random() * selectedEvent.images.length);
  const image = selectedEvent.images[imageIndex];
  const genderFolder = playerGender === '男' ? '男u' : '女u';
  const resultFolder = isVictory ? '战胜事件' : '战败事件';

  return {
    event: selectedEvent,
    imageUrl: `https://img.vinsimage.org/性斗学园/cg/${config.characterName}/${genderFolder}/${resultFolder}/${image}`,
    description: selectedEvent.description,
    imageIndex,
  };
}
