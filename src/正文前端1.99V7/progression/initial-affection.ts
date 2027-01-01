export interface InitialRelationshipEntry {
  好感度: number;
  支配度: number;
  誓约: '无' | '支配型' | '平等型' | '被支配型';
  关系类型: string;
}

export const FIRST_MEET_AFFECTION_CAP = 10;
export const WARM_PRINCE_FIRST_MEET_CAP = 15;
export const HIGH_CHARM_EXEMPT_THRESHOLD = 200;

function normalizeGenderKey(rawGender: unknown): 'male' | 'female' | 'other' {
  const value = String(rawGender ?? '').trim().toLowerCase();
  if (value === 'male' || value === '男') return 'male';
  if (value === 'other' || value === '非二元') return 'other';
  return 'female';
}

function normalizeIdentityKey(rawIdentity: unknown): string {
  return String(rawIdentity ?? '').trim();
}

function isMagicGirlIdentity(identityKey: string): boolean {
  return identityKey === 'f_magic_girl' || identityKey === '魔装影姬';
}

function isGyaruIdentity(identityKey: string): boolean {
  return identityKey === 'f_gyaru' || identityKey === '黑皮辣妹';
}

function isChuuniIdentity(identityKey: string): boolean {
  return identityKey === 'f_chuuni' || identityKey === '中二侦探';
}

function isMesugakiIdentity(identityKey: string): boolean {
  return identityKey === 'f_mesugaki' || identityKey === '雌小鬼';
}

function isBimboIdentity(identityKey: string): boolean {
  return identityKey === 'f_bimbo' || identityKey === '笨蛋大小姐';
}

/**
 * 依据玩家性别与校园身份返回开局即已建立联系的角色初始关系。
 * 其余校园角色开局不预置，在正文首次登场时受初见上限 10 约束。
 */
export function getIdentityStartingRelationships(selection: {
  gender?: unknown;
  archetypeId?: string | null;
  identityName?: string | null;
}): Record<string, InitialRelationshipEntry> {
  const gender = normalizeGenderKey(selection.gender);
  const identityKey = normalizeIdentityKey(selection.archetypeId || selection.identityName);

  if (gender === 'male') {
    return {
      白川千夏: {
        好感度: 70,
        支配度: -25,
        誓约: '无',
        关系类型: '妹妹',
      },
      上杉亚衣: {
        好感度: 15,
        支配度: -5,
        誓约: '无',
        关系类型: '关系疏远的未婚妻',
      },
    };
  }

  if (gender === 'other') {
    return {
      白川千夏: {
        好感度: 70,
        支配度: 0,
        誓约: '无',
        关系类型: '妹妹',
      },
      上杉亚衣: {
        好感度: 65,
        支配度: 0,
        誓约: '无',
        关系类型: '未婚妻',
      },
    };
  }

  // 女性开局：妹妹与未婚妻上杉亚衣初始好感高；魔装影姬额外带有推荐人响木天音（20）。
  if (isMagicGirlIdentity(identityKey)) {
    return {
      白川千夏: {
        好感度: 75,
        支配度: 0,
        誓约: '无',
        关系类型: '义妹',
      },
      上杉亚衣: {
        好感度: 65,
        支配度: 0,
        誓约: '无',
        关系类型: '念旧的未婚妻',
      },
      响木天音: {
        好感度: 20,
        支配度: 0,
        誓约: '无',
        关系类型: '推荐入学的副会长',
      },
    };
  }

  if (isGyaruIdentity(identityKey)) {
    return {
      白川千夏: {
        好感度: 75,
        支配度: 10,
        誓约: '无',
        关系类型: '妹妹',
      },
      上杉亚衣: {
        好感度: 70,
        支配度: 5,
        誓约: '无',
        关系类型: '青梅竹马·未婚妻',
      },
    };
  }

  if (isChuuniIdentity(identityKey)) {
    return {
      白川千夏: {
        好感度: 75,
        支配度: 10,
        誓约: '无',
        关系类型: '义妹',
      },
      上杉亚衣: {
        好感度: 70,
        支配度: 5,
        誓约: '无',
        关系类型: '青梅竹马·未婚妻',
      },
    };
  }

  if (isMesugakiIdentity(identityKey)) {
    return {
      白川千夏: {
        好感度: 70,
        支配度: -10,
        誓约: '无',
        关系类型: '妹妹',
      },
      上杉亚衣: {
        好感度: 65,
        支配度: 0,
        誓约: '无',
        关系类型: '久别重逢的未婚妻',
      },
    };
  }

  if (isBimboIdentity(identityKey)) {
    return {
      白川千夏: {
        好感度: 70,
        支配度: 0,
        誓约: '无',
        关系类型: '义妹',
      },
      上杉亚衣: {
        好感度: 65,
        支配度: 5,
        誓约: '无',
        关系类型: '未婚妻',
      },
    };
  }

  return {
    白川千夏: {
      好感度: 70,
      支配度: -5,
      誓约: '无',
      关系类型: '妹妹',
    },
    上杉亚衣: {
      好感度: 70,
      支配度: 0,
      誓约: '无',
      关系类型: '青梅竹马·未婚妻',
    },
  };
}

function hasWarmPrinceAura(statData: Record<string, any>): boolean {
  const identityName = String(statData?.角色基础?.身份 ?? '').trim();
  if (identityName === '温柔王子') return true;
  const permanent = statData?.永久状态?.状态列表;
  if (!permanent || typeof permanent !== 'object') return false;
  return Boolean(permanent.暖男光环 || permanent.温柔光环);
}

/**
 * 限制新登场 NPC 首次写入关系系统时的好感度，防止模型直接给陌生初见赋值 50。
 * 已有角色后续按正常增减演进，不受此首次入表上限影响。
 */
export function capFirstEntryRelationshipAffection(
  statData: Record<string, any> | undefined | null,
  previousStatData: Record<string, any> | undefined | null,
  resolveCanonicalName: (name: string) => string = name => name.trim(),
): { changed: boolean; logs: string[] } {
  if (!statData || typeof statData !== 'object') return { changed: false, logs: [] };
  const relationships = statData.关系系统;
  if (!relationships || typeof relationships !== 'object') return { changed: false, logs: [] };

  const charmValue = Number(statData?.基础属性?._魅力 ?? 0);
  if (Number.isFinite(charmValue) && charmValue >= HIGH_CHARM_EXEMPT_THRESHOLD) {
    return { changed: false, logs: [] };
  }

  const prevRelationships = previousStatData?.关系系统;
  const previousKeys = new Set<string>();
  if (prevRelationships && typeof prevRelationships === 'object') {
    for (const key of Object.keys(prevRelationships)) {
      if (key === '在场人物') continue;
      previousKeys.add(key);
      const canonical = resolveCanonicalName(key);
      if (canonical) previousKeys.add(canonical);
    }
  }

  const baseCap = hasWarmPrinceAura(statData) ? WARM_PRINCE_FIRST_MEET_CAP : FIRST_MEET_AFFECTION_CAP;
  const startingWhitelist = getIdentityStartingRelationships({
    gender: statData?.角色基础?.性别,
    identityName: statData?.角色基础?.身份,
  });

  let changed = false;
  const logs: string[] = [];

  for (const [key, rawEntry] of Object.entries(relationships)) {
    if (key === '在场人物' || !rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) continue;
    const canonical = resolveCanonicalName(key) || key;
    if (previousKeys.has(key) || previousKeys.has(canonical)) continue;

    const entry = rawEntry as Record<string, any>;
    const currentAffection = Number(entry.好感度);
    if (!Number.isFinite(currentAffection)) continue;

    const whitelistEntry = startingWhitelist[canonical] || startingWhitelist[key];
    const allowedCap = whitelistEntry ? Math.max(baseCap, whitelistEntry.好感度) : baseCap;
    if (currentAffection > allowedCap) {
      entry.好感度 = allowedCap;
      changed = true;
      logs.push(`${canonical} 初见好感度 ${currentAffection} -> ${allowedCap}`);
    }
  }

  return { changed, logs };
}
