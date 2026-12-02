import type { AllocatableAttribute, AttributeGrowthState, GrowthAttribute } from '../progression/attribute-growth';
import type { BankLoan, BankState } from '../bank/loan';
import type { ExperienceState } from '../progression/experience';
import type { MoneyExpense, MoneyIncome, MoneyState, TaskMoneyRecord } from '../money/ledger';
import type { AmamiState } from './model';

const EXPERIENCE_VERSION = 'staged-50-70-90-v1';
const ATTRIBUTE_GROWTH_VERSION = 'potential-12-3-v1';

export type ShortAttrKey = 'sta' | 'lus' | 'cha' | 'luk' | 'eva' | 'crt';
export type ShortGrowthKey = 'sta' | 'lus' | 'cha' | 'luk';

const ATTR_TO_SHORT: Record<AllocatableAttribute, ShortAttrKey> = {
  '核心状态.$最大耐力': 'sta',
  '核心状态.$最大快感': 'lus',
  '基础属性._魅力': 'cha',
  '基础属性._幸运': 'luk',
  '基础属性._闪避率': 'eva',
  '基础属性._暴击率': 'crt',
};

const SHORT_TO_ATTR: Record<ShortAttrKey, AllocatableAttribute> = {
  sta: '核心状态.$最大耐力',
  lus: '核心状态.$最大快感',
  cha: '基础属性._魅力',
  luk: '基础属性._幸运',
  eva: '基础属性._闪避率',
  crt: '基础属性._暴击率',
};

const GROWTH_SHORT_KEYS: readonly ShortGrowthKey[] = ['sta', 'lus', 'cha', 'luk'];
const ALL_SHORT_ATTR_KEYS: readonly ShortAttrKey[] = ['sta', 'lus', 'cha', 'luk', 'eva', 'crt'];

const ORIGIN_TO_CODE: Record<AttributeGrowthState['origin'], 0 | 1 | 2> = {
  'new-character': 0,
  'legacy-baseline': 1,
  'restored-snapshot': 2,
};

const CODE_TO_ORIGIN: Record<0 | 1 | 2, AttributeGrowthState['origin']> = {
  0: 'new-character',
  1: 'legacy-baseline',
  2: 'restored-snapshot',
};

export interface CompactGrowthPayload {
  o: 0 | 1 | 2;
  /** 手动投入属性点（仅存非 0 项） */
  s?: Partial<Record<ShortAttrKey, number>>;
  /** 已计入固定成长（仅存非 0 项） */
  a?: Partial<Record<ShortGrowthKey, number>>;
  /** 已发放升级自由点（非 0 才存） */
  w?: number;
}

export type CompactUnpaidTaskTuple = [name: string, kind: 0 | 1, amount: number | null];

export interface CompactMoneyPayload {
  st: number;
  i?: Partial<Record<MoneyIncome, number>>;
  x?: Partial<Record<MoneyExpense, number>>;
  /** 已发奖任务 key 列表，不再为历史已领任务保留完整对象 */
  p?: string[];
  /** 未发奖进行中任务，领完后自动移入 p */
  u?: Record<string, CompactUnpaidTaskTuple>;
  /** 已结算天海学生津贴的 AI 正文楼层计数 */
  af?: number;
}

/** 落盘到 chatMetadata.amami_ledger_v2 的瘦身账本。去掉了未消费的 baseline、派生汇总、identity 和什亭之匣。 */
export interface CompactLedgerPayload {
  /** [settledExperience, rewardedLevel] */
  e?: [number, number];
  /** 本分支已首胜的校内对手规范名列表（去重排序，空时省略） */
  fw?: string[];
  g?: CompactGrowthPayload;
  m?: CompactMoneyPayload;
  b?: BankLoan[];
  pr?: 1;
}

/** 1 元组表示删除该路径，2 元组表示设值；数组整体替换，避免旧版索引建对象的风险。 */
export type CompactPatchOp = [path: string[]] | [path: string[], value: unknown];

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function pickNonZeroRecord<K extends string>(
  source: Partial<Record<K, number>> | undefined,
): Partial<Record<K, number>> | undefined {
  if (!source) return undefined;
  const result: Partial<Record<K, number>> = {};
  let count = 0;
  for (const [key, raw] of Object.entries(source)) {
    const num = Number(raw);
    if (!Number.isFinite(num) || num === 0) continue;
    result[key as K] = round2(num);
    count += 1;
  }
  return count > 0 ? result : undefined;
}

export function packAmamiState(state: AmamiState | undefined): CompactLedgerPayload | undefined {
  if (!state) return undefined;
  const out: CompactLedgerPayload = {};
  let hasAny = false;

  if (state.experience && state.experience.version === EXPERIENCE_VERSION) {
    out.e = [round2(Number(state.experience.settledExperience) || 0), Math.max(1, Math.floor(Number(state.experience.rewardedLevel) || 1))];
    if (Array.isArray(state.experience.firstWinOpponents) && state.experience.firstWinOpponents.length > 0) {
      const cleaned = [...new Set(state.experience.firstWinOpponents.map(name => String(name ?? '').trim()).filter(Boolean))].sort();
      if (cleaned.length > 0) out.fw = cleaned;
    }
    hasAny = true;
  }

  if (state.attributeGrowth && state.attributeGrowth.version === ATTRIBUTE_GROWTH_VERSION) {
    const g: CompactGrowthPayload = {
      o: ORIGIN_TO_CODE[state.attributeGrowth.origin] ?? 1,
    };
    const spent: Partial<Record<ShortAttrKey, number>> = {};
    let hasSpent = false;
    for (const [attr, shortKey] of Object.entries(ATTR_TO_SHORT) as Array<[AllocatableAttribute, ShortAttrKey]>) {
      const value = Number(state.attributeGrowth.spentPoints?.[attr] ?? 0);
      if (Number.isFinite(value) && value !== 0) {
        spent[shortKey] = round2(value);
        hasSpent = true;
      }
    }
    if (hasSpent) g.s = spent;

    const applied: Partial<Record<ShortGrowthKey, number>> = {};
    let hasApplied = false;
    for (const shortKey of GROWTH_SHORT_KEYS) {
      const attr = SHORT_TO_ATTR[shortKey] as GrowthAttribute;
      const value = Number(state.attributeGrowth.appliedGrowth?.[attr] ?? 0);
      if (Number.isFinite(value) && value !== 0) {
        applied[shortKey] = round2(value);
        hasApplied = true;
      }
    }
    if (hasApplied) g.a = applied;

    const awarded = Number(state.attributeGrowth.awardedLevelPoints ?? 0);
    if (Number.isFinite(awarded) && awarded !== 0) {
      g.w = round2(awarded);
    }
    out.g = g;
    hasAny = true;
  }

  if (state.money && state.money.version === 1) {
    const m: CompactMoneyPayload = {
      st: round2(Number(state.money.starting) || 0),
    };
    const income = pickNonZeroRecord(state.money.income);
    if (income) m.i = income;
    const expense = pickNonZeroRecord(state.money.expense);
    if (expense) m.x = expense;

    const paid: string[] = [];
    const unpaid: Record<string, CompactUnpaidTaskTuple> = {};
    let hasUnpaid = false;
    for (const [taskKey, record] of Object.entries(state.money.tasks ?? {})) {
      if (!record) continue;
      if (record.paid) {
        paid.push(taskKey);
      } else {
        unpaid[taskKey] = [
          record.name,
          record.kind === 'fixedTasks' ? 1 : 0,
          record.amount === null || record.amount === undefined ? null : round2(Number(record.amount)),
        ];
        hasUnpaid = true;
      }
    }
    if (paid.length > 0) {
      paid.sort();
      m.p = paid;
    }
    if (hasUnpaid) m.u = unpaid;
    if (typeof state.money.allowanceFloor === 'number' && Number.isFinite(state.money.allowanceFloor)) {
      m.af = Math.max(0, Math.floor(state.money.allowanceFloor));
    }
    out.m = m;
    hasAny = true;
  }

  if (state.bank && Array.isArray(state.bank.loans) && state.bank.loans.length > 0) {
    out.b = structuredClone(state.bank.loans);
    hasAny = true;
  }

  if (state.progressionPruned === 1) {
    out.pr = 1;
    hasAny = true;
  }

  return hasAny ? out : undefined;
}

type TaskTable = Record<string, TaskMoneyRecord>;
export type PaidTaskTemplates = WeakMap<string[], TaskTable>;

function paidTask(key: string): TaskMoneyRecord {
  return { name: key.startsWith('name:') ? key.slice(5) : key, kind: 'freeTasks', amount: null, paid: true };
}

function unpackPaidTasks(keys?: string[], templates?: PaidTaskTemplates): TaskTable {
  if (!keys?.length) return {};
  if (!templates) {
    const tasks: TaskTable = {};
    for (const key of keys) tasks[key] = paidTask(key);
    return tasks;
  }
  let template = templates.get(keys);
  if (!template) {
    template = Object.fromEntries(keys.map(key => [key, paidTask(key)]));
    templates.set(keys, template);
  }
  const tasks = { ...template };
  for (const key of keys) tasks[key] = { ...template[key] };
  return tasks;
}

export function unpackAmamiState(compact: CompactLedgerPayload | undefined, templates?: PaidTaskTemplates): AmamiState | undefined {
  if (!compact) return undefined;
  const out: AmamiState = { version: 1 };
  let hasAny = false;

  if (Array.isArray(compact.e) && compact.e.length >= 2) {
    const firstWinOpponents =
      Array.isArray(compact.fw) && compact.fw.length > 0
        ? [...new Set(compact.fw.map(name => String(name ?? '').trim()).filter(Boolean))].sort()
        : undefined;
    out.experience = {
      version: EXPERIENCE_VERSION,
      settledExperience: round2(Number(compact.e[0]) || 0),
      rewardedLevel: Math.max(1, Math.floor(Number(compact.e[1]) || 1)),
      ...(firstWinOpponents && firstWinOpponents.length > 0 ? { firstWinOpponents } : {}),
    } satisfies ExperienceState;
    hasAny = true;
  }

  if (compact.g) {
    const baseline = Object.fromEntries(
      ALL_SHORT_ATTR_KEYS.map(shortKey => [SHORT_TO_ATTR[shortKey], 0]),
    ) as Record<AllocatableAttribute, number>;
    const spentPoints = Object.fromEntries(
      ALL_SHORT_ATTR_KEYS.map(shortKey => [SHORT_TO_ATTR[shortKey], Number(compact.g!.s?.[shortKey] ?? 0)]),
    ) as Record<AllocatableAttribute, number>;
    const appliedGrowth = Object.fromEntries(
      GROWTH_SHORT_KEYS.map(shortKey => [SHORT_TO_ATTR[shortKey], Number(compact.g!.a?.[shortKey] ?? 0)]),
    ) as Record<GrowthAttribute, number>;
    out.attributeGrowth = {
      version: ATTRIBUTE_GROWTH_VERSION,
      origin: CODE_TO_ORIGIN[compact.g.o] ?? 'legacy-baseline',
      baseline,
      spentPoints,
      appliedGrowth,
      awardedLevelPoints: round2(Number(compact.g.w ?? 0)),
    } satisfies AttributeGrowthState;
    hasAny = true;
  }

  if (compact.m) {
    const income: Partial<Record<MoneyIncome, number>> = compact.m.i ? { ...compact.m.i } : {};
    const expense: Partial<Record<MoneyExpense, number>> = compact.m.x ? { ...compact.m.x } : {};
    const totalIncome = round2(Object.values(income).reduce((sum, v) => sum + (Number(v) || 0), 0));
    const totalEarned = round2(totalIncome - (Number(income.loans) || 0));
    const totalSpent = round2(Object.values(expense).reduce((sum, v) => sum + (Number(v) || 0), 0));
    const tasks = unpackPaidTasks(compact.m.p, templates);
    for (const [key, tuple] of Object.entries(compact.m.u ?? {})) {
      if (!Array.isArray(tuple)) continue;
      tasks[key] = {
        name: String(tuple[0] ?? ''),
        kind: tuple[1] === 1 ? 'fixedTasks' : 'freeTasks',
        amount: tuple[2] === null || tuple[2] === undefined ? null : Number(tuple[2]),
        paid: false,
      };
    }
    out.money = {
      version: 1,
      starting: round2(Number(compact.m.st) || 0),
      totalIncome,
      totalEarned,
      totalSpent,
      income,
      expense,
      tasks,
      ...(typeof compact.m.af === 'number' && Number.isFinite(compact.m.af)
        ? { allowanceFloor: Math.max(0, Math.floor(compact.m.af)) }
        : {}),
    } satisfies MoneyState;
    hasAny = true;
  }

  if (Array.isArray(compact.b) && compact.b.length > 0) {
    out.bank = {
      version: 1,
      loans: structuredClone(compact.b),
    } satisfies BankState;
    hasAny = true;
  }

  if (compact.pr === 1) {
    out.progressionPruned = 1;
    hasAny = true;
  }

  return hasAny ? out : undefined;
}

export function compactValuesEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (Array.isArray(left)) {
    return Array.isArray(right) && left.length === right.length && left.every((v, i) => compactValuesEqual(v, right[i]));
  }
  if (!isPlainObject(left) || !isPlainObject(right)) return false;
  const keys = Object.keys(left);
  return keys.length === Object.keys(right).length &&
    keys.every(key => Object.hasOwn(right, key) && compactValuesEqual(left[key], right[key]));
}

export function diffCompact(
  before: CompactLedgerPayload | undefined,
  after: CompactLedgerPayload | undefined,
  path: string[] = [],
): CompactPatchOp[] {
  const ops: CompactPatchOp[] = [];
  function visit(left: unknown, right: unknown, keys: string[]) {
    if (left === right) return;
    if (right === undefined) {
      if (keys.length) ops.push([keys]);
    } else if (isPlainObject(left) && isPlainObject(right)) {
      for (const key of Object.keys(left)) {
        if (left[key] !== right[key]) visit(left[key], right[key], [...keys, key]);
      }
      for (const key of Object.keys(right)) {
        if (!Object.hasOwn(left, key)) visit(undefined, right[key], [...keys, key]);
      }
    } else if (!compactValuesEqual(left, right)) {
      // 数组按整体替换，保持旧存档的差量格式。
      ops.push([keys, structuredClone(right)]);
    }
  }
  visit(before, after, path);
  return ops;
}

/** 回放账本拥有的快照与差量，只复制每条变更路径上的对象。 */
export function applyShared(
  base: CompactLedgerPayload | undefined,
  ops: readonly CompactPatchOp[],
): CompactLedgerPayload | undefined {
  if (ops.length === 0) return base;
  let result: Record<string, any> = base ?? {};
  for (const op of ops) {
    const [path] = op;
    if (path.length === 0) {
      if (op.length === 1) {
        return undefined;
      }
      result = isPlainObject(op[1]) ? op[1] : {};
      continue;
    }
    let cursor = result = { ...result };
    for (let i = 0; i < path.length - 1; i += 1) {
      const segment = path[i];
      cursor = cursor[segment] = isPlainObject(cursor[segment]) ? { ...cursor[segment] } : {};
    }
    const leaf = path[path.length - 1];
    if (op.length === 1) {
      delete cursor[leaf];
    } else {
      cursor[leaf] = op[1];
    }
  }
  return Object.keys(result).length > 0 ? (result as CompactLedgerPayload) : undefined;
}

/** 公开编解码接口返回调用方可自由修改的副本。 */
export function applyCompactOps(
  base: CompactLedgerPayload | undefined,
  ops: readonly CompactPatchOp[],
): CompactLedgerPayload | undefined {
  const result = applyShared(base, ops);
  return result && structuredClone(result);
}
