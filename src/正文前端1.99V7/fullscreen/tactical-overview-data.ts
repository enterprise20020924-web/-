import { ALL_SKILLS } from '../../性斗学园测试版/开局/data/skills';
import { getAllSkillPools } from '../phone/terminal/性斗学园脚本/data/skillGachaPool';
import { readIdentityMechanismMeters } from '../identity/mechanisms';
import { readPlayerIdentityId } from '../identity/selection';
import { readDisplayVariables } from '../engine/tavern-variable-runtime';
import { getIdentityNameEntryById } from '../identity/identity-names';
import { getExperienceProgress } from '../progression/experience';
import { getTalentById } from '../phone/terminal/性斗学园脚本/data/talentDatabase';
import { getPlayerDerivedStats } from '../phone/terminal/shared/statSelectors';

const skillCatalog = [...ALL_SKILLS, ...Object.values(getAllSkillPools()).flat()];
const skillsById = new Map(skillCatalog.map(skill => [skill.id, skill] as const));
const rarityCodes: Record<string, string> = { common: 'C', rare: 'B', epic: 'A', legendary: 'S', mythic: 'SS' };
const glyphTypes: Record<string, string> = {
  physical: '攻击',
  mental: '精神',
  charm: '精神',
  support: '辅助',
  control: '控制',
};

type Stats = Record<string, any>;
function unwrapVal(input: unknown): unknown {
  if (
    Array.isArray(input) &&
    input.length === 2 &&
    (typeof input[0] === 'string' || typeof input[0] === 'number' || typeof input[0] === 'boolean') &&
    typeof input[1] === 'string'
  ) {
    return input[0];
  }
  return input;
}

function numOf(input: unknown, fallback = 0): number {
  const unwrapped = unwrapVal(input);
  if (unwrapped === undefined || unwrapped === null || unwrapped === '') return fallback;
  const n = Number(unwrapped);
  return Number.isFinite(n) ? n : fallback;
}

function strOf(input: unknown, fallback = ''): string {
  const v = unwrapVal(input);
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : fallback;
}

function readSnapshot(messageId: number, revision: number): Stats {
  try {
    const byMsg = readDisplayVariables(messageId, revision);
    if (byMsg?.stat_data && typeof byMsg.stat_data === 'object') return { ...byMsg.stat_data };
    const latest = readDisplayVariables('latest', revision);
    if (latest?.stat_data && typeof latest.stat_data === 'object') return { ...latest.stat_data };
  } catch {
    // Fallback to empty record when variables are not initialized yet.
  }
  return {};
}

const integerFormat = new Intl.NumberFormat('zh-CN');
export const formatInteger = (value: number) => integerFormat.format(Math.round(value));

function readHero(s: Stats, identityId: string, userAlias: string) {
  const base = s.角色基础 ?? {};
  const core = s.核心状态 ?? {};
  const combat = s.性斗系统 ?? {};
  const items = s.物品系统 ?? {};
  const name = strOf(base._姓名 ?? base.姓名, userAlias || '学园生');
  const level = Math.round(numOf(base._等级 ?? base.等级, 1));
  const rank = strOf(base._段位 ?? base.段位, '无段位');
  const identityLabel = getIdentityNameEntryById(identityId)?.name ?? strOf(base.身份 ?? base._身份, '普通学生');
  const credits = Math.round(numOf(items._天海信用点 ?? items.天海信用点, 0));
  const stamina = numOf(core.$耐力 ?? core._耐力 ?? core.耐力 ?? combat.耐力, 100);
  const maxStamina = Math.max(1, numOf(core.$最大耐力 ?? core._最大耐力 ?? core.最大耐力 ?? combat.最大耐力, 100));
  const pleasure = numOf(core.$快感 ?? core._快感 ?? core.快感 ?? combat.快感, 0);
  const maxPleasure = Math.max(1, numOf(core.$最大快感 ?? core._最大快感 ?? core.最大快感 ?? combat.最大快感, 100));
  const attrPts = numOf(core.$属性点 ?? base._自由属性点 ?? base.自由属性点, 0);
  const skillPts = numOf(core.$技能点 ?? base._技能点 ?? base.技能点, 0);
  const unspentPoints = Math.round(attrPts + skillPts);
  return {
    name,
    level,
    rank,
    identityLabel,
    credits,
    stamina,
    maxStamina,
    pleasure,
    maxPleasure,
    unspentPoints,
    corruption: numOf(core.堕落度 ?? core.$堕落度 ?? core._堕落度),
  };
}

interface GaugeRow {
  kind: string;
  name: string;
  value: number;
  max: number;
  tone: 'gold' | 'pink' | 'electric';
  primaryText: string;
  secondaryText: string;
}

function makeGauge(
  kind: string,
  name: string,
  value: number,
  max: number,
  tone: 'gold' | 'pink' | 'electric',
): GaugeRow {
  return {
    kind,
    name,
    value,
    max,
    tone,
    primaryText: formatInteger(value),
    secondaryText: formatInteger(max),
  };
}

function readGauges(s: Stats, identityId: string, hero: ReturnType<typeof readHero>): GaugeRow[] {
  const rows: GaugeRow[] = [
    makeGauge('stamina', '耐力', hero.stamina, hero.maxStamina, 'gold'),
    makeGauge('pleasure', '快感', hero.pleasure, hero.maxPleasure, 'pink'),
  ];
  const [meter] = readIdentityMechanismMeters({ stat_data: s }, identityId);
  if (meter) return [...rows, makeGauge('mechanism', meter.name, meter.value, meter.max, 'electric')];
  const base = s.角色基础 ?? {};
  const exp = getExperienceProgress(numOf(base.经验值 ?? base.累计经验, 0));
  return [
    ...rows,
    exp.isMaxLevel
      ? {
          kind: 'experience',
          name: '经验',
          value: 100,
          max: 100,
          tone: 'electric',
          primaryText: 'Lv.100',
          secondaryText: '',
        }
      : makeGauge('experience', '经验', exp.current, exp.required, 'electric'),
  ];
}

function readSixParams(s: Stats) {
  const derived = getPlayerDerivedStats(s);
  return [
    { label: '性斗力', value: derived.sexPower, max: 1000, display: formatInteger(derived.sexPower) },
    { label: '忍耐力', value: derived.endurance, max: 1000, display: formatInteger(derived.endurance) },
    { label: '魅力', value: derived.charm, max: 1000, display: formatInteger(derived.charm) },
    { label: '幸运', value: derived.luck, max: 1000, display: formatInteger(derived.luck) },
    { label: '闪避率', value: derived.evasion, max: 70, display: `${formatInteger(derived.evasion)}%` },
    { label: '暴击率', value: derived.crit, max: 100, display: `${formatInteger(derived.crit)}%` },
  ];
}

function rarityOf(input: unknown) {
  const text = strOf(input);
  return /^(SS|EX|SIN|[CBAS])$/i.test(text) ? text.toUpperCase() : (rarityCodes[text.toLowerCase()] ?? 'C');
}

function chineseName(...candidates: unknown[]) {
  return candidates.map(value => strOf(value)).find(name => /\p{Script=Han}/u.test(name)) ?? '';
}

function readTalents(s: Stats) {
  const entries = s.技能系统?.$天赋 ?? {};
  return Object.entries(entries as Record<string, any>).flatMap(([id, val]) => {
    if (/^[$_]/.test(id)) return [];
    const dbTalent = getTalentById(id);
    const name = chineseName(val?.天赋名称, val?.名称, val?.name, dbTalent?.name, id);
    return name
      ? [
          {
            id,
            name,
            rarity: rarityOf(val?.稀有度 ?? dbTalent?.rarity),
            description: strOf(val?.天赋描述 ?? val?.描述, dbTalent?.description),
          },
        ]
      : [];
  });
}

function readSkills(s: Stats) {
  const system = s.技能系统 ?? {};
  const entries = system.主动技能 ?? system.已装备技能 ?? system._已装备技能 ?? {};
  return Object.entries(entries as Record<string, any>)
    .flatMap(([key, val]) => {
      if (/^[$_]/.test(key)) return [];
      const basic = val?.基本信息;
      const savedName = strOf(basic?.技能名称 ?? val?.名称 ?? val?.name);
      const indexed = skillsById.get(key) ?? skillsById.get(strOf(val?.id ?? val)) ?? skillsById.get(savedName);
      const name = chineseName(savedName, indexed?.name, val, key);
      if (!name) return [];
      const cost = numOf(val?.冷却与消耗?.耐力消耗 ?? val?.耐力消耗 ?? indexed?.staminaCost, NaN);
      const prefix = strOf(basic?.技能描述).match(/^【([^】]+)】/)?.[1];
      return [
        {
          key,
          name,
          rarity: rarityOf(basic?.稀有度 ?? val?.稀有度 ?? indexed?.rarity),
          level: Math.max(1, Math.round(numOf(basic?.技能等级 ?? val?.等级, 1))),
          cost: Number.isFinite(cost) ? Math.round(cost) : null,
          glyphType: prefix ?? glyphTypes[indexed?.type ?? ''] ?? '',
          description: strOf(basic?.技能描述 ?? val?.描述, indexed?.effectDescription || indexed?.description),
        },
      ];
    })
    .slice(0, 8);
}

function readStatuses(s: Stats) {
  const permanent = Object.keys(s.永久状态?.状态列表 ?? {})
    .filter(name => !/^[$_]/.test(name))
    .map(name => ({ key: 'p-' + name, name, turns: null as number | null }));
  const timed = Object.entries((s.临时状态?.状态列表 ?? {}) as Record<string, any>)
    .filter(([name]) => !/^[$_]/.test(name))
    .flatMap(([name, val]) => {
      const rawTurns = val && typeof val === 'object' ? val.剩余回合 : val;
      const parsedTurns = numOf(rawTurns, NaN);
      const turns = Number.isFinite(parsedTurns) ? Math.round(parsedTurns) : null;
      if (turns !== null && turns <= 0) return [];
      return [{ key: 't-' + name, name, turns }];
    });
  return [...permanent, ...timed];
}

function bagQuantity(val: any) {
  return Math.round(typeof val === 'number' ? val : numOf(val?.数量 ?? val?.count, 1));
}

function countBag(s: Stats) {
  let count = 0;
  for (const [key, entry] of Object.entries(s.物品系统?.背包 ?? {})) {
    if (!/^[$_]/.test(key) && bagQuantity(unwrapVal(entry)) > 0) count++;
  }
  return count;
}

function readBag(s: Stats) {
  const bag = s.物品系统?.背包;
  if (!bag || typeof bag !== 'object') return [];
  return Object.entries(bag as Record<string, any>)
    .filter(([key]) => !/^[$_]/.test(key))
    .map(([key, entry]) => {
      const val = unwrapVal(entry) as Record<string, any> | number | undefined;
      const count = bagQuantity(val);
      const name = typeof val === 'object' && val !== null ? strOf(val.名称 ?? key, key) : key;
      const desc = typeof val === 'object' && val !== null ? strOf(val.效果 ?? val.描述 ?? val.说明) : '';
      const rarity = typeof val === 'object' && val?.等级 ? rarityOf(val.等级) : undefined;
      return { key, name, count, desc, rarity };
    })
    .filter(item => item.count > 0);
}

export function readTacticalOverview(messageId: number, revision: number, userAlias: string) {
  const s = readSnapshot(messageId, revision);
  const identityId = readPlayerIdentityId(messageId, revision) ?? '';
  const heroStats = readHero(s, identityId, userAlias);
  let bag: ReturnType<typeof readBag> | undefined;
  let bagCount: number | undefined;
  let params: ReturnType<typeof readSixParams> | undefined;
  let talents: ReturnType<typeof readTalents> | undefined;
  let skills: ReturnType<typeof readSkills> | undefined;
  let statuses: ReturnType<typeof readStatuses> | undefined;
  return {
    heroStats,
    gauges: readGauges(s, identityId, heroStats),
    get sixParams() { return params ??= readSixParams(s); },
    get talents() { return talents ??= readTalents(s); },
    get equippedSkills() { return skills ??= readSkills(s); },
    get activeStatuses() { return statuses ??= readStatuses(s); },
    get bagCount() { return bag?.length ?? (bagCount ??= countBag(s)); },
    get bagItems() { return bag ??= readBag(s); },
  };
}
export type TacticalOverview = Omit<ReturnType<typeof readTacticalOverview>, 'bagCount'> & { readonly bagCount?: number };
