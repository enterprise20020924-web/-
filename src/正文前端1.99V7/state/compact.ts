import type { AllocatableAttribute, AttributeGrowthState, GrowthAttribute } from '../progression/attribute-growth';
import type { BankLoan, BankState } from '../bank/loan';
import type { ExperienceState } from '../progression/experience';
import type { MoneyExpense, MoneyIncome, MoneyState, TaskMoneyRecord } from '../money/ledger';
import type { AmamiState } from './model';
import { addPaidKeys, forEachPaid, hasPaidTask, readPaidHistory, type PaidHistory, type PaidList } from './paid-tasks';
export { hasPaidTask } from './paid-tasks';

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

type LoanTuple = [
  id: string, principal: number, balance: number, terms: number, mode: 0 | 1,
  annualRate: number, periodFloors: number, yearFloors: number, startFloor: number,
  settledFloor: number, interestDue: number, interestPaid: number,
];
type StoredLoan = BankLoan | LoanTuple;

export interface CompactMoneyPayload {
  st: number;
  i?: Partial<Record<MoneyIncome, number>>;
  x?: Partial<Record<MoneyExpense, number>>;
  /** 已领奖键，长历史引用本聊天的 paid 字典。 */
  p?: PaidList;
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
  t?: {
    e?: 1; r?: number; m?: string[]; d?: 1; p?: number; c?: 1; s?: number; q?: number; k?: number;
    v?: NonNullable<AmamiState['trials']>['victories']; w?: number; b?: number;
  };
  g?: CompactGrowthPayload;
  m?: CompactMoneyPayload;
  b?: StoredLoan[];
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

export function packAmamiState(
  state: AmamiState | undefined,
  shareHistory = false,
  previous?: { state: AmamiState; compact: CompactLedgerPayload },
  dictionary?: string[],
): CompactLedgerPayload | undefined {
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

  if (state.trials) {
    const progress = state.trials;
    const t: NonNullable<CompactLedgerPayload['t']> = {};
    if (progress.escaped) t.e = 1;
    if (progress.recoveryTurns) t.r = progress.recoveryTurns;
    if (progress.met?.length) t.m = [...progress.met];
    if (progress.rematch) t.d = 1;
    if (progress.peakWin) t.p = progress.peakWin;
    if (progress.cleanWin) t.c = 1;
    if (progress.skipChain) t.s = progress.skipChain;
    if (progress.quickestWin) t.q = progress.quickestWin;
    if (progress.differentSkills) t.k = progress.differentSkills;
    if (progress.victories?.length) t.v = [...progress.victories];
    if (progress.trainingWins) t.w = progress.trainingWins;
    if (progress.bestOutput) t.b = progress.bestOutput;
    if (Object.keys(t).length) {
      out.t = t;
      hasAny = true;
    }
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

    // 旧版差量按路径复制，未被修改的任务表与上一楼共享同一个引用。
    if (previous?.compact.m && previous.state.money && previous.state.money.tasks === state.money.tasks) {
      if (previous.compact.m.p) m.p = previous.compact.m.p;
      if (previous.compact.m.u) m.u = previous.compact.m.u;
    } else packTasks(state.money, m, shareHistory, dictionary);
    if (typeof state.money.allowanceFloor === 'number' && Number.isFinite(state.money.allowanceFloor)) {
      m.af = Math.max(0, Math.floor(state.money.allowanceFloor));
    }
    out.m = m;
    hasAny = true;
  }

  const history = state.bank && loanHistories.get(state.bank);
  const loans = history ?? state.bank?.loans;
  if (Array.isArray(loans) && loans.length > 0) {
    if (previous?.compact.b && previous.state.bank === state.bank) out.b = previous.compact.b;
    else if (shareHistory) out.b = history ?? state.bank!.loans.map(packLoan);
    else out.b = copyLoans(loans);
    hasAny = true;
  }

  if (state.progressionPruned === 1) {
    out.pr = 1;
    hasAny = true;
  }

  return hasAny ? out : undefined;
}

type TaskTable = Record<string, TaskMoneyRecord>;
type TaskHistory = PaidHistory & { pending: TaskTable };
const taskHistories = new WeakMap<MoneyState, TaskHistory>();
const loanHistories = new WeakMap<BankState, StoredLoan[]>();
const loanViews = new WeakMap<StoredLoan[], BankLoan[]>();

function packTasks(money: MoneyState, m: CompactMoneyPayload, shareHistory: boolean, dictionary?: string[]) {
  const history = getTaskHistory(money);
  const paid: string[] = [];
  let unpaid: CompactMoneyPayload['u'];
  for (const [key, record] of Object.entries(history?.pending ?? money.tasks ?? {})) {
    if (!record) continue;
    if (record.paid) paid.push(key);
    else (unpaid ??= {})[key] = [
      record.name,
      record.kind === 'fixedTasks' ? 1 : 0,
      record.amount == null ? null : round2(Number(record.amount)),
    ];
  }
  if (dictionary && history?.keys === dictionary) {
    m.p = addPaidKeys(dictionary, paid, history.selection);
  } else if (!dictionary && history && history.selection === undefined && !paid.length) {
    m.p = shareHistory ? history.keys : history.keys.slice();
  } else if (history || paid.length) {
    if (history) forEachPaid(history, key => paid.push(key));
    m.p = dictionary ? addPaidKeys(dictionary, paid) : paid.sort();
  }
  // V2 差量按键的插入顺序比较，沿用先 p 后 u 的顺序以识别原样提交。
  if (unpaid) m.u = unpaid;
}

function packLoan(loan: BankLoan): StoredLoan {
  // 缺少签约条款的旧档留给银行补齐，带扩展字段的合同也保留原样。
  if (Object.keys(loan).length !== 12 || loan.annualRate == null || loan.periodFloors == null ||
      loan.yearFloors == null || (loan.mode !== 'maturity' && loan.mode !== 'instalments')) return { ...loan };
  return [loan.id, loan.principal, loan.balance, loan.terms, loan.mode === 'maturity' ? 1 : 0,
    loan.annualRate, loan.periodFloors, loan.yearFloors, loan.startFloor, loan.settledFloor,
    loan.interestDue, loan.interestPaid];
}

function copyLoans(loans: StoredLoan[]): BankLoan[] {
  return loans.map(row => {
    if (!Array.isArray(row)) return { ...row };
    const [id, principal, balance, terms, mode, annualRate, periodFloors, yearFloors,
      startFloor, settledFloor, interestDue, interestPaid] = row;
    return { id, principal, balance, terms, mode: mode ? 'maturity' : 'instalments',
      annualRate, periodFloors, yearFloors, startFloor, settledFloor, interestDue, interestPaid };
  });
}

/** 解包后只查看过合同的旧档不产生格式变更差量。 */
export function reuseLoanRows(next: CompactLedgerPayload, prior?: StoredLoan[]) {
  if (!prior?.length || !next.b || prior === next.b || prior.length !== next.b.length) return;
  if (!Array.isArray(prior[0]) && Array.isArray(next.b[0]) && compactValuesEqual(copyLoans(next.b), prior)) {
    next.b = prior;
  }
}

export function readBankLoans(bank: BankState): readonly Readonly<BankLoan>[] {
  const rows = loanHistories.get(bank);
  if (!rows) return bank.loans;
  let view = loanViews.get(rows);
  if (!view) {
    view = rows.some(Array.isArray) ? copyLoans(rows) : rows as BankLoan[];
    loanViews.set(rows, view);
  }
  return view;
}

export function getTaskHistory(money: MoneyState) {
  return taskHistories.get(money);
}

function paidTask(key: string): TaskMoneyRecord {
  return { name: key.startsWith('name:') ? key.slice(5) : key, kind: 'freeTasks', amount: null, paid: true };
}

// 普通收支只读历史。调用方访问完整列表、直接赋值或克隆时切换到该次事务独立的可写副本。
function deferHistory<T extends object, K extends keyof T, H>(
  owner: T, field: K, histories: WeakMap<T, H>, history: H, expand: (value: H) => T[K],
) {
  histories.set(owner, history);
  Object.defineProperty(owner, field, {
    enumerable: true,
    configurable: true,
    get() {
      return owner[field] = expand(history);
    },
    set(value: T[K]) {
      histories.delete(owner);
      Object.defineProperty(owner, field, { value, writable: true, enumerable: true, configurable: true });
    },
  });
}

function expandTasks(history: TaskHistory) {
  const tasks: TaskTable = {};
  forEachPaid(history, key => { tasks[key] = paidTask(key); });
  return Object.assign(tasks, history.pending);
}

export function unpackAmamiState(
  compact: CompactLedgerPayload | undefined, shareHistory = false, dictionary?: string[],
): AmamiState | undefined {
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

  if (compact.t) {
    const t = compact.t;
    const progress: NonNullable<AmamiState['trials']> = {};
    if (t.e) progress.escaped = true;
    if (t.r) progress.recoveryTurns = t.r;
    if (t.m?.length) progress.met = [...t.m];
    if (t.d) progress.rematch = true;
    if (t.p) progress.peakWin = t.p;
    if (t.c) progress.cleanWin = true;
    if (t.s) progress.skipChain = t.s;
    if (t.q) progress.quickestWin = t.q;
    if (t.k) progress.differentSkills = t.k;
    if (t.v?.length) progress.victories = [...t.v];
    if (t.w) progress.trainingWins = t.w;
    if (t.b) progress.bestOutput = t.b;
    out.trials = progress;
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
    const tasks: TaskTable = {};
    const paid = compact.m.p && readPaidHistory(compact.m.p, dictionary);
    if (paid && !shareHistory) forEachPaid(paid, key => { tasks[key] = paidTask(key); });
    for (const [key, tuple] of Object.entries(compact.m.u ?? {})) {
      // 切上游回复后，后楼旧差量中的待领项可能已经结清。
      if (!Array.isArray(tuple) || (paid && hasPaidTask(paid, key))) continue;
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
    if (shareHistory && paid) {
      deferHistory(out.money, 'tasks', taskHistories, { ...paid, pending: tasks }, expandTasks);
    }
    hasAny = true;
  }

  if (Array.isArray(compact.b) && compact.b.length > 0) {
    out.bank = { version: 1, loans: shareHistory ? [] : copyLoans(compact.b) };
    if (shareHistory) deferHistory(out.bank, 'loans', loanHistories, compact.b, copyLoans);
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
  const ops = diffShared(before, after, path);
  for (const op of ops) if (op.length === 2) op[1] = structuredClone(op[1]);
  return ops;
}

/** 仅用于账本独占的打包结果，未变的历史数组可直接与本楼已存差量比较。 */
export function diffShared(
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
      ops.push([keys, right]);
    }
  }
  visit(before, after, path);
  return ops;
}

/** 同一楼的多条任务变更共用一次写时复制，前楼与差量中的原值保持只读。 */
export function applyShared(
  base: CompactLedgerPayload | undefined,
  ops: readonly CompactPatchOp[],
): CompactLedgerPayload | undefined {
  if (ops.length === 0) return base;
  let result: Record<string, any> = { ...base };
  const edited = ops.length > 1 ? new Set<object>() : undefined;
  for (const op of ops) {
    const [path] = op;
    if (path.length === 0) {
      if (op.length === 1) {
        return undefined;
      }
      result = isPlainObject(op[1]) ? { ...op[1] } : {};
      continue;
    }
    let cursor = result;
    for (let i = 0; i < path.length - 1; i += 1) {
      const segment = path[i];
      const child = cursor[segment];
      if (edited?.has(child)) {
        cursor = child;
      } else {
        cursor = cursor[segment] = isPlainObject(child) ? { ...child } : {};
        edited?.add(cursor);
      }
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
