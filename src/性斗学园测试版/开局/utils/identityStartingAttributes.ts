import { getSelectedIdentity } from '../data/identityDatabase';
import { getIdentityStartingRelationships } from '../../../正文前端V1.99/progression/initial-affection';
import {
  DEFAULT_STARTING_RANK,
  INITIAL_ATTRIBUTES,
  type CharacterAttributes,
  type CharacterData,
  type FixedIdentityStart,
} from '../types';

type IdentitySelection = Pick<CharacterData, 'name' | 'gender' | 'archetypeId'>;

export function getIdentityFixedStart(data: IdentitySelection) {
  return getSelectedIdentity(data)?.fixedStart;
}

export function getIdentityStartingRank(data: IdentitySelection): string {
  const identity = getSelectedIdentity(data);
  return identity?.fixedStart?.rank ?? identity?.startingRank ?? DEFAULT_STARTING_RANK;
}

function withFixedStart(attributes: CharacterAttributes, start: FixedIdentityStart): CharacterAttributes {
  return {
    ...attributes,
    角色基础: { ...attributes.角色基础, _等级: start.level, _段位: start.rank },
    核心状态: { ...attributes.核心状态, _潜力: start.potential },
  };
}

/** 只用于开局表单，不限制游戏开始后的升级与成长。 */
export function applyIdentityStartingAttributes(data: CharacterData, previous?: CharacterData): CharacterData {
  const identity = getSelectedIdentity(data);
  const start = identity?.fixedStart;
  if (start) {
    const { 角色基础, 核心状态 } = data.attributes;
    if (角色基础._等级 === start.level && 角色基础._段位 === start.rank && 核心状态._潜力 === start.potential) return data;
    return { ...data, attributes: withFixedStart(data.attributes, start) };
  }
  const startingRank = identity?.startingRank ?? DEFAULT_STARTING_RANK;
  if (previous && previous !== data && getIdentityFixedStart(previous)) {
    // 切换身份时撤回原身份赠送的三项固定数值，其余已分配属性照常保留。
    return {
      ...data,
      attributes: withFixedStart(data.attributes, {
        level: INITIAL_ATTRIBUTES.角色基础._等级,
        rank: startingRank,
        potential: INITIAL_ATTRIBUTES.核心状态._潜力,
      }),
    };
  }
  if (data.attributes.角色基础._段位 === startingRank) return data;
  return {
    ...data,
    attributes: {
      ...data.attributes,
      角色基础: { ...data.attributes.角色基础, _段位: startingRank },
    },
  };
}

export function getIdentityInitialAttributes(data: IdentitySelection): CharacterAttributes {
  const identity = getSelectedIdentity(data);
  const start = identity?.fixedStart;
  return {
    角色基础: {
      ...INITIAL_ATTRIBUTES.角色基础,
      _等级: start?.level ?? INITIAL_ATTRIBUTES.角色基础._等级,
      _段位: start?.rank ?? identity?.startingRank ?? DEFAULT_STARTING_RANK,
    },
    核心状态: { ...INITIAL_ATTRIBUTES.核心状态, _潜力: start?.potential ?? INITIAL_ATTRIBUTES.核心状态._潜力 },
    基础属性: { ...INITIAL_ATTRIBUTES.基础属性 },
  };
}

export function isIdentityAttributeLocked(data: IdentitySelection, path: string) {
  return Boolean(getIdentityFixedStart(data)) && ['角色基础._等级', '核心状态._潜力'].includes(path);
}

/** 提交身份开局条件与道具；潜力先于成长计算生效，段位独立保存。 */
export function getIdentityStartingUpdates(data: IdentitySelection): Record<string, unknown> {
  const identity = getSelectedIdentity(data);
  const start = identity?.fixedStart;
  const startingRank = getIdentityStartingRank(data);
  const updates: Record<string, unknown> = {
    '角色基础.身份': identity?.name ?? '泛泛之辈',
    '角色基础._段位': startingRank,
    ...(start
      ? { '角色基础._等级': start.level, '角色基础._段位': start.rank, '核心状态._潜力': start.potential }
      : {}),
  };
  for (const [name, item] of Object.entries(identity?.startingItems ?? {})) {
    updates[`物品系统.背包.${name}`] = { ...item };
  }
  const startingRelationships = getIdentityStartingRelationships({
    gender: data.gender,
    archetypeId: data.archetypeId,
    identityName: identity?.name,
  });
  for (const [contactName, relation] of Object.entries(startingRelationships)) {
    updates[`关系系统.${contactName}`] = { ...relation };
  }
  return updates;
}
