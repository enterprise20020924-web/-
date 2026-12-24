/**
 * CG配置数据
 * 用于战斗结束后显示对应的CG图片
 */

import { CG_CONFIGS } from './cgEvents';
import { resolveEnemyName } from '../enemyDatabase';
export { CG_CONFIGS };

export interface CGEvent {
  id: string;
  name: string;
  description: string;
  images: string[]; // 图片文件名列表
  probability?: number; // 特殊概率，不填则为普通事件
}

export interface CharacterCGConfig {
  characterName: string; // 角色中文全名
  male: {
    defeat: CGEvent[]; // 男u战败事件
    victory: CGEvent[]; // 男u战胜事件
  };
  female: {
    defeat: CGEvent[]; // 女u战败事件
    victory: CGEvent[]; // 女u战胜事件
  };
}

const configsByName = new Map(CG_CONFIGS.map(config => [config.characterName, config]));

export function getCGConfigByCharacter(characterName: string): CharacterCGConfig | null {
  const name = resolveEnemyName(characterName);
  return configsByName.get(name) ?? configsByName.get(name.replace(/_\d+$/g, '')) ?? null;
}

// 选择CG事件
export function selectCGEvent(
  characterName: string,
  playerGender: '男' | '女',
  isVictory: boolean,
): {
  event: CGEvent;
  imageUrl: string;
  description: string;
  imageIndex: number;
  characterName: string;
  genderKey: 'male' | 'female';
  resultKey: 'defeat' | 'victory';
} | null {
  console.log('[CG选择] ========== 开始选择CG事件 ==========');
  console.log('[CG选择] 参数 - 角色:', characterName, '性别:', playerGender, '胜利:', isVictory);

  const config = getCGConfigByCharacter(characterName);
  if (!config) {
    console.warn('[CG选择] 未找到角色配置，返回null');
    return null;
  }

  // 根据性别和胜负选择事件池
  const genderKey = playerGender === '男' ? 'male' : 'female';
  const resultKey = isVictory ? 'victory' : 'defeat';
  console.log('[CG选择] 选择事件池 - 性别key:', genderKey, '结果key:', resultKey);

  const events = config[genderKey][resultKey];
  console.log('[CG选择] 事件池内容:', events);
  console.log('[CG选择] 事件池数量:', events?.length || 0);

  if (!events || events.length === 0) {
    console.warn('[CG选择] 事件池为空，返回null');
    return null;
  }

  // 分离稀有事件和普通事件
  const rareEvents = events.filter(e => e.probability !== undefined);
  const normalEvents = events.filter(e => e.probability === undefined);
  console.log('[CG选择] 稀有事件数量:', rareEvents.length, '普通事件数量:', normalEvents.length);

  let selectedEvent: CGEvent | null = null;

  // 先尝试稀有事件
  for (const rareEvent of rareEvents) {
    const roll = Math.random();
    console.log(`[CG选择] 稀有事件检查: "${rareEvent.name}" 概率:${rareEvent.probability} 随机值:${roll}`);
    if (roll < rareEvent.probability!) {
      selectedEvent = rareEvent;
      console.log('[CG选择] ✓ 触发稀有事件:', rareEvent.name);
      break;
    }
  }

  // 如果没有触发稀有事件，从普通事件中随机选择
  if (!selectedEvent && normalEvents.length > 0) {
    const randomIndex = Math.floor(Math.random() * normalEvents.length);
    selectedEvent = normalEvents[randomIndex];
    console.log('[CG选择] 选择普通事件 (索引', randomIndex, '):', selectedEvent.name);
  }

  if (!selectedEvent) {
    console.warn('[CG选择] 未选择到任何事件，返回null');
    return null;
  }

  // 从事件的图片列表中随机选择一张
  const randomImageIndex = Math.floor(Math.random() * selectedEvent.images.length);
  const randomImage = selectedEvent.images[randomImageIndex];
  console.log('[CG选择] 图片列表:', selectedEvent.images);
  console.log('[CG选择] 选择图片 (索引', randomImageIndex, '):', randomImage);

  // 构建图片URL
  const genderFolder = playerGender === '男' ? '男u' : '女u';
  const resultFolder = isVictory ? '战胜事件' : '战败事件';
  const imageUrl = `https://img.vinsimage.org/性斗学园/cg/${config.characterName}/${genderFolder}/${resultFolder}/${randomImage}`;

  console.log('[CG选择] 生成的图片URL:', imageUrl);
  console.log('[CG选择] 事件描述:', selectedEvent.description);
  console.log('[CG选择] 选择的图片索引:', randomImageIndex);
  console.log('[CG选择] ========== CG事件选择完成 ==========');

  return {
    event: selectedEvent,
    imageUrl,
    description: selectedEvent.description,
    imageIndex: randomImageIndex,
    characterName: config.characterName,
    genderKey,
    resultKey,
  };
}
