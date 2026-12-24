import type { CombatLogEntry } from './types';
import {
  MAGIC_GIRL_SLASH_NARRATION_GUIDE,
  MAGIC_GIRL_SLASH_SKILL_NAME,
  MAGIC_GIRL_TRANSFORM_NAME,
  MAGIC_GIRL_TRANSFORM_NARRATION_GUIDE,
  MAGIC_GIRL_ULTIMATE_NAME,
  MAGIC_GIRL_ULTIMATE_NARRATION_GUIDE,
} from './magicGirlUltimate';

export interface CuratedSkillNarrationEntry {
  name: string;
  category: string;
  description: string;
}

export interface PlayerSkillSummary {
  name: string;
  description?: string;
}

const CHARACTER_SKILL_NARRATION_GUIDES: Readonly<Record<string, ReadonlyArray<CuratedSkillNarrationEntry>>> = {
  神崎凛: [
    {
      name: '完美束缚',
      category: '绳艺系',
      description:
        '以肉眼难以捕捉的手法甩出特制麻绳，瞬间将对手反剪双手捆成挺胸塌腰的后手缚或高跪姿；粗糙绳圈勒进关节与丰满软肉里，逼得胸口与下身毫无防备地向前挺出。',
    },
    {
      name: '绳艺悬吊',
      category: '绳艺系',
      description:
        '将五花大绑的对手直接吊离地面悬空晃荡，失去落脚支点的体重全压在勒进大腿根与股间的麻绳上；每一次挣扎晃动都会让粗糙绳结顺着腿间软肉来回深陷磨蹭，吊在半空无处借力。',
    },
    {
      name: '龟甲缚固定',
      category: '绳艺系',
      description:
        '用繁复淫靡的菱形绳结将对手全身勒出深陷的肉感绳痕，股间粗绳故意卡进腿根向两侧拉开，无论硬挺肉棒还是湿润蜜穴都被勒得大张外翻、暴露在空气里任她玩弄。',
    },
    {
      name: '乳首绳缚',
      category: '绳艺系',
      description:
        '用纤细坚韧的红丝线绕住对手两边乳头一圈圈收紧打结，把充血肿胀的乳尖勒成发紫的凸起，再故意拽着丝线末端轻轻扯动弹拨，用尖锐刺痛混着酥麻感反复刺激胸口。',
    },
    {
      name: '丝袜束缚',
      category: '私物束缚',
      description:
        '当面褪下自己刚穿过、还裹着温热腿汗的吊带黑丝，一只直接将对手双手手腕反绑勒紧，另一只团成湿软一团粗暴塞进对手嘴里堵住呻吟，逼对手满嘴都是她浓郁的丝袜汗味。',
    },
    {
      name: '内衣口枷',
      category: '私物束缚',
      description:
        '把自己刚从腿间脱下、裆部还洇着温热湿汗与少许骚水的纯棉内裤直接塞满对手口腔充当口枷；湿黏布料贴着舌苔堵死呼吸与求饶，每一口喘息都只能吸入她私处的闷热体香。',
    },
    {
      name: '气味支配',
      category: '私物束缚',
      description:
        '扣住被绑紧的对手后脑勺，强行把对手整张脸按进自己裹着黑丝的大腿根或刚脱掉鞋袜、泛着微酸潮汗的裸足足底里，试图用密不透风的体温与浓郁汗味闷乱对手的神智。',
    },
    {
      name: '肉棒束缚',
      category: '调教系',
      description:
        '针对男性对手时，用细绳一圈圈勒紧肉棒根部与冠状沟锁死充血，逼得龟头紫胀发烫、先走汁直冒却软不下去；针对女性对手时，则将打满粗大绳结的麻绳勒进湿滑蜜穴口与阴唇缝隙并系紧充血阴蒂，每动一下都被粗糙绳结磨得淫水乱流。',
    },
    {
      name: '射精管理',
      category: '调教系',
      description:
        '专挑对手小腹痉挛、马上要射精或潮吹丢出来的前一秒出手：要么拽紧股间绳圈并按住男性会阴把精液硬憋回去，要么一把掐住女性肿胀阴蒂截断高潮痉挛，企图用反复憋到发痛的寸止折磨瓦解对手的反抗心。',
    },
    {
      name: '感官剥夺',
      category: '调教系',
      description:
        '用自己带着体温与潮湿汗意的丝袜蒙死对手双眼，再拿刚换下的湿润内裤勒紧口鼻，企图让对手在漆黑窒息与满鼻雌性骚香的包裹中失去方位感，放大每一寸皮肤被绳索或手指触碰时的战栗。',
    },
    {
      name: '完全臣服',
      category: '调教系',
      description:
        '试图通过长时间的紧缚勒肉、悬空失重与高潮寸止轮番施压，一点点磨垮对手的体力与心理防线，诱导对手对麻绳勒进皮肉的窒息紧绷感产生顺从与依赖。',
    },
  ],
};

function normalizeLookupKey(name: string): string {
  return String(name || '')
    .replace(/[\s·・•\-_()（）【】[\]「」『』]+/g, '')
    .trim();
}

const USED_SKILL_PATTERN = /使用了\s*([^\s！!，,。.\n]+?)(?:[！!，,。.]|$)/;

function extractUsedSkillNames(logs: CombatLogEntry[], source: 'player' | 'enemy'): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const log of logs) {
    if (log.source !== source) continue;
    const msg = String(log.message || '').trim();
    if (!msg || msg.includes('剩余数量')) continue;
    const match = USED_SKILL_PATTERN.exec(msg);
    const skillName = match?.[1]?.trim();
    if (!skillName) continue;
    const key = normalizeLookupKey(skillName);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(skillName);
  }
  return result;
}

export function getCuratedEnemySkillGuide(canonicalEnemyName: string): ReadonlyArray<CuratedSkillNarrationEntry> | null {
  const targetKey = normalizeLookupKey(canonicalEnemyName);
  if (!targetKey) return null;
  for (const [name, entries] of Object.entries(CHARACTER_SKILL_NARRATION_GUIDES)) {
    if (normalizeLookupKey(name) === targetKey) {
      return entries;
    }
  }
  return null;
}

const CURATED_PLAYER_ULTIMATE_GUIDES: Readonly<Record<string, string>> = {
  [MAGIC_GIRL_TRANSFORM_NAME]: MAGIC_GIRL_TRANSFORM_NARRATION_GUIDE,
  [MAGIC_GIRL_SLASH_SKILL_NAME]: MAGIC_GIRL_SLASH_NARRATION_GUIDE,
  [MAGIC_GIRL_ULTIMATE_NAME]: MAGIC_GIRL_ULTIMATE_NARRATION_GUIDE,
};

export function buildCombatSkillReferenceBlock(params: {
  canonicalEnemyName: string;
  playerName: string;
  logs: CombatLogEntry[];
  playerSkills?: ReadonlyArray<PlayerSkillSummary>;
}): string {
  const curatedGuide = getCuratedEnemySkillGuide(params.canonicalEnemyName);
  const playerUsedNames = extractUsedSkillNames(params.logs, 'player');
  const playerSkillsByKey = new Map<string, PlayerSkillSummary>();
  for (const [name, desc] of Object.entries(CURATED_PLAYER_ULTIMATE_GUIDES)) {
    const key = normalizeLookupKey(name);
    if (key && desc) {
      playerSkillsByKey.set(key, { name, description: desc });
    }
  }
  for (const skill of params.playerSkills ?? []) {
    const key = normalizeLookupKey(skill.name);
    const desc = String(skill.description || '').trim();
    if (key && desc && !playerSkillsByKey.has(key)) {
      playerSkillsByKey.set(key, { name: skill.name, description: desc });
    }
  }

  const matchedPlayerUltimates: PlayerSkillSummary[] = [];
  const matchedPlayerSkills: PlayerSkillSummary[] = [];
  for (const usedName of playerUsedNames) {
    const key = normalizeLookupKey(usedName);
    const matched = playerSkillsByKey.get(key);
    if (!matched) continue;
    matchedPlayerSkills.push(matched);
    if (Object.keys(CURATED_PLAYER_ULTIMATE_GUIDES).some(name => normalizeLookupKey(name) === key)) {
      matchedPlayerUltimates.push(matched);
    }
  }

  if ((!curatedGuide || curatedGuide.length === 0) && matchedPlayerUltimates.length === 0) {
    return '';
  }

  const lines: string[] = ['[招式描写参考]'];
  if (curatedGuide && curatedGuide.length > 0) {
    const enemyUsedNames = extractUsedSkillNames(params.logs, 'enemy');
    const enemyByKey = new Map(curatedGuide.map(entry => [normalizeLookupKey(entry.name), entry] as const));
    const matchedEnemyEntries: CuratedSkillNarrationEntry[] = [];
    for (const usedName of enemyUsedNames) {
      const entry = enemyByKey.get(normalizeLookupKey(usedName));
      if (entry) matchedEnemyEntries.push(entry);
    }

    if (matchedEnemyEntries.length > 0) {
      lines.push(`「${params.canonicalEnemyName}」本场施展招式：`);
      for (const entry of matchedEnemyEntries) {
        lines.push(`- ${entry.name}（${entry.category}）：${entry.description}`);
      }
    } else {
      // 若对手尚未及施展招式即被抢先压制，附 3 招代表性起手体系供描写打断与反制。
      lines.push(`「${params.canonicalEnemyName}」招牌起手体系（本场对手未及施展即受压制，可作起手未遂与反制参考）：`);
      for (const entry of curatedGuide.slice(0, 3)) {
        lines.push(`- ${entry.name}（${entry.category}）：${entry.description}`);
      }
    }
  }

  const playerEntriesToEmit = curatedGuide && curatedGuide.length > 0 ? matchedPlayerSkills : matchedPlayerUltimates;
  if (playerEntriesToEmit.length > 0) {
    lines.push(`「${params.playerName}」本场施展招式：`);
    for (const skill of playerEntriesToEmit) {
      lines.push(`- ${skill.name}：${skill.description}`);
    }
  }

  return lines.join('\n');
}
