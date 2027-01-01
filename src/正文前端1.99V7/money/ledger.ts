import { getAmamiState, readAmamiState } from '../state/model';
import { hydrateAmamiState, inheritAmamiState } from '../state/persistence';
import { compactValuesEqual, getTaskHistory, hasPaidTask } from '../state/compact';
import { MONEY_FIELD, LEGACY_MONEY_FIELDS, readMoneySnapshot, syncMoneySnapshot } from './currency';
export { MONEY_FIELD } from './currency';
import {
  collectMoneyTasks,
  completedTaskName,
  completedTaskNames,
  taskNameKey,
  readTaskMoneyReward,
  taskIsComplete,
  type MoneyTaskKind,
} from './tasks';

export const MONEY_STATE_KEY = 'money';
export type MoneyIncome =
  | 'experience'
  | 'redemption'
  | 'sales'
  | 'lottery'
  | 'envelope'
  | 'loans'
  | 'allowance'
  | MoneyTaskKind;
export type MoneyExpense = 'shopping' | 'lottery' | 'skills' | 'battle' | 'bankPrincipal' | 'bankInterest';
export type MoneyData = { stat_data: Record<string, any>; [key: string]: any };
export interface TaskMoneyRecord {
  name: string;
  kind: MoneyTaskKind;
  amount: number | null;
  paid: boolean;
}
export interface MoneyState {
  version: 1;
  starting: number;
  totalIncome: number;
  totalEarned: number;
  totalSpent: number;
  income: Partial<Record<MoneyIncome, number>>;
  expense: Partial<Record<MoneyExpense, number>>;
  tasks: Record<string, TaskMoneyRecord>;
  /** 最近一次已结算天海学生津贴的 AI 正文楼层计数。 */
  allowanceFloor?: number;
}
export const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const amountOf = (value: unknown) => Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
export function readMoneyState(data?: MoneyData): MoneyState | undefined {
  const state = readAmamiState(data)?.money;
  return state?.version === 1 ? state : undefined;
}
export function moneyBalance(state: MoneyState) {
  return roundMoney(
    state.starting +
      Object.values(state.income).reduce((a, b) => a + b, 0) -
      Object.values(state.expense).reduce((a, b) => a + b, 0),
  );
}
function syncBalance(data: MoneyData, state: MoneyState) {
  const income = Object.values(state.income).reduce((a, b) => a + b, 0);
  const expense = Object.values(state.expense).reduce((a, b) => a + b, 0);
  const totals = {
    totalIncome: roundMoney(income),
    totalEarned: roundMoney(roundMoney(income) - (state.income.loans ?? 0)),
    totalSpent: roundMoney(expense),
  };
  let changed = false;
  for (const key of ['totalIncome', 'totalEarned', 'totalSpent'] as const) {
    if (state[key] === totals[key]) continue;
    state[key] = totals[key];
    changed = true;
  }
  const balance = roundMoney(state.starting + income - expense);
  const items = data.stat_data.物品系统;
  const schema = data.schema?.properties?.物品系统?.properties;
  if (items?.[MONEY_FIELD] !== balance || (schema && schema[MONEY_FIELD] == null) ||
      LEGACY_MONEY_FIELDS.some(key => Object.hasOwn(items ?? {}, key) || (schema && Object.hasOwn(schema, key)))) {
    syncMoneySnapshot(data, balance);
    changed = true;
  }
  return changed;
}

function addCompletionKey(keys: Set<string>, name: string) {
  if (!name) return;
  keys.add(name);
  for (let i = 0; i < name.length; i++) {
    if (name[i] === '(' || name[i] === ':') keys.add(name.slice(0, i));
  }
}

// MVU 每次返回新副本。逐项对照原名，追加时只解析新增的记录，改名、回退或换分支时重建。
const lastCompletions = { names: [] as string[], keys: new Set<string>() };
function completionIndex(stat: MoneyData['stat_data']) {
  const records = stat.任务系统?.已完成记录;
  const { names, keys } = lastCompletions;
  const length = Array.isArray(records) ? records.length : 0;
  let i = 0;
  while (i < names.length && i < length && names[i] === completedTaskName(records[i])) i++;
  if (i < names.length) {
    names.length = 0;
    keys.clear();
    i = 0;
  }
  for (; i < length; i++) {
    const raw = completedTaskName(records[i]);
    names.push(raw);
    addCompletionKey(keys, taskNameKey(raw));
  }
  return keys;
}

function createMoneyState(data: MoneyData): MoneyState {
  const items = data.stat_data.物品系统 ?? {};
  const state: MoneyState = {
    version: 1,
    starting: roundMoney(readMoneySnapshot(items)),
    totalIncome: 0,
    totalEarned: 0,
    totalSpent: 0,
    income: {},
    expense: {},
    tasks: {},
  };
  const completed = completedTaskNames(data.stat_data);
  const completedKeys = new Set<string>();
  for (const name of completed) addCompletionKey(completedKeys, name);
  for (const task of collectMoneyTasks(data.stat_data)) {
    state.tasks[task.key] = {
      name: task.name,
      kind: task.kind,
      amount: readTaskMoneyReward(task.value),
      paid: taskIsComplete(task.value) || completedKeys.has(taskNameKey(task.name)),
    };
  }
  for (const name of completed) state.tasks['name:' + name] ??= { name, kind: 'freeTasks', amount: null, paid: true };
  return state;
}
function installMoneyState(data: MoneyData, previous?: MoneyData) {
  const inherited = readMoneyState(previous);
  const state = inherited ? structuredClone(inherited) : createMoneyState(previous?.stat_data ? previous : data);
  getAmamiState(data).money = state;
  return state;
}
export function ensureMoney(data: MoneyData, previous?: MoneyData): MoneyState {
  inheritAmamiState(data, previous);
  const state = readMoneyState(data) ?? installMoneyState(data, previous);
  syncBalance(data, state);
  return state;
}
export function getMoneyBalance(data: MoneyData): number {
  hydrateAmamiState(data);
  const state = readMoneyState(data);
  return state ? moneyBalance(state) : roundMoney(readMoneySnapshot(data.stat_data.物品系统 ?? {}));
}
function addIncome(state: MoneyState, value: number, source: MoneyIncome) {
  const amount = roundMoney(amountOf(value));
  state.income[source] = roundMoney((state.income[source] ?? 0) + amount);
  return amount;
}
export function creditMoney(data: MoneyData, value: number, source: MoneyIncome): number {
  const state = readMoneyState(data) ?? ensureMoney(data);
  const amount = addIncome(state, value, source);
  syncBalance(data, state);
  return amount;
}
/** 扣实际持有额；整笔付款仍沿用调用方原有的余额判断。 */
export function debitMoney(data: MoneyData, value: number, source: MoneyExpense): number {
  const state = readMoneyState(data) ?? ensureMoney(data);
  const amount = roundMoney(Math.min(amountOf(value), Math.max(0, moneyBalance(state))));
  state.expense[source] = roundMoney((state.expense[source] ?? 0) + amount);
  syncBalance(data, state);
  return amount;
}
export function settleMoney(data: MoneyData, previous?: MoneyData): boolean {
  if (!data?.stat_data) return false;
  let changed = inheritAmamiState(data, previous);
  let state = readMoneyState(data);
  if (!state) {
    state = installMoneyState(data, previous);
    changed = true;
  }
  const history = getTaskHistory(state);
  const tasks = history?.pending ?? state.tasks;
  let completedKeys: Set<string> | undefined;
  const isCompleted = (name: string) =>
    (completedKeys ??= completionIndex(data.stat_data)).has(taskNameKey(name));
  for (const task of collectMoneyTasks(data.stat_data)) {
    let record = tasks[task.key];
    if (!record) {
      if (history && hasPaidTask(history, task.key)) continue;
      record = tasks[task.key] = {
        name: task.name, kind: task.kind, amount: readTaskMoneyReward(task.value), paid: false,
      };
      changed = true;
    } else if (record.amount === null && !record.paid) {
      const amount = readTaskMoneyReward(task.value);
      if (amount !== null) {
        record.amount = amount;
        changed = true;
      }
    }
    if (
      !record.paid &&
      record.amount !== null &&
      (taskIsComplete(task.value) || isCompleted(task.name))
    ) {
      addIncome(state, record.amount, record.kind);
      changed = true;
      record.paid = true;
    }
  }
  // 完成时移出任务列表、只追加完成记录的旧输出也能结算。
  for (const record of Object.values(tasks)) {
    if (!record.paid && record.amount !== null && isCompleted(record.name)) {
      addIncome(state, record.amount, record.kind);
      changed = true;
      record.paid = true;
    }
  }
  return syncBalance(data, state) || changed;
}

/** 战斗只提交自身收支差额，保留期间的银行与商店交易。 */
export function mergeMoneyChanges(target: MoneyData, next: MoneyData, previous: MoneyData): boolean {
  const before = readMoneyState(previous);
  const after = readMoneyState(next);
  if (!after || compactValuesEqual(after, before)) return false;
  const current = readMoneyState(target) ?? ensureMoney(target);
  if (compactValuesEqual(current, after)) return false;
  const duplicateTaskIncome: Record<string, number> = {};
  for (const [key, record] of Object.entries(after.tasks)) {
    if (record.paid && !before?.tasks[key]?.paid && current.tasks[key]?.paid && record.amount !== null) {
      duplicateTaskIncome[record.kind] = (duplicateTaskIncome[record.kind] ?? 0) + record.amount;
    }
  }
  let changed = false;
  for (const key of ['income', 'expense'] as const) {
    for (const [source, value] of Object.entries(after[key])) {
      const delta = Math.max(
        0,
        roundMoney(
          value -
            Number((before?.[key] as Record<string, number> | undefined)?.[source] ?? 0) -
            (key === 'income' ? (duplicateTaskIncome[source] ?? 0) : 0),
        ),
      );
      if (!delta) continue;
      const totals = current[key] as Record<string, number>;
      totals[source] = roundMoney((totals[source] ?? 0) + delta);
      changed = true;
    }
  }
  for (const [key, record] of Object.entries(after.tasks)) {
    if (current.tasks[key]?.paid || compactValuesEqual(record, before?.tasks[key]) || compactValuesEqual(record, current.tasks[key])) continue;
    current.tasks[key] = { ...record };
    changed = true;
  }
  if (
    typeof after.allowanceFloor === 'number' &&
    Number.isFinite(after.allowanceFloor) &&
    (current.allowanceFloor === undefined || after.allowanceFloor > current.allowanceFloor)
  ) {
    current.allowanceFloor = Math.max(0, Math.floor(after.allowanceFloor));
    changed = true;
  }
  syncBalance(target, current);
  return changed;
}
