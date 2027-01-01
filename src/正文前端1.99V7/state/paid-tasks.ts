import type { CompactMoneyPayload, CompactPatchOp } from './compact';
import type { AmamiLedgerStoreV2 } from './ledger-store';

// 一个聊天内的任务键只存一次。普通时间线取前 N 项，分叉或撤销时取若干 [起点, 终点)。
export type PaidSelection = number | number[];
export type PaidList = string[] | PaidSelection;
export type PaidHistory = { keys: string[]; selection?: PaidSelection };

const indexes = new WeakMap<string[], Map<string, number>>();

function indexFor(keys: string[]) {
  let index = indexes.get(keys);
  if (!index) {
    index = new Map();
    indexes.set(keys, index);
  }
  // 不同 iframe 可能已向同一份宿主字典追加了任务。
  for (let i = index.size; i < keys.length; i++) index.set(keys[i], i);
  return index;
}

export function readPaidHistory(list: PaidList, dictionary?: string[]): PaidHistory {
  if (Array.isArray(list) && typeof list[0] !== 'number') return { keys: list as string[] };
  const selection = list as PaidSelection;
  const end = typeof selection === 'number' ? selection : selection.at(-1)!;
  if (!dictionary || end > dictionary.length) throw new Error('账本缺少已领奖任务记录');
  return { keys: dictionary, selection };
}

export function hasPaidTask({ keys, selection }: PaidHistory, key: string): boolean {
  const id = indexFor(keys).get(key);
  if (id === undefined) return false;
  if (selection === undefined) return true;
  if (typeof selection === 'number') return id < selection;
  for (let i = 0; i < selection.length; i += 2) {
    if (id < selection[i]) return false;
    if (id < selection[i + 1]) return true;
  }
  return false;
}

export function forEachPaid({ keys, selection }: PaidHistory, visit: (key: string) => void) {
  if (Array.isArray(selection)) {
    for (let i = 0; i < selection.length; i += 2) {
      for (let j = selection[i]; j < selection[i + 1]; j++) visit(keys[j]);
    }
  } else {
    const end = selection ?? keys.length;
    for (let i = 0; i < end; i++) visit(keys[i]);
  }
}

function selectionOf(ranges: number[]): PaidSelection {
  return ranges.length === 2 && ranges[0] === 0 ? ranges[1] : ranges;
}

/** 追加只处理本次新领的键。备用 swipe 与原分支共用字典，不继承对方的奖励。 */
export function addPaidKeys(dictionary: string[], added: string[], base: PaidSelection = 0): PaidSelection {
  if (!added.length) return base;
  const index = indexFor(dictionary);
  let end = typeof base === 'number' ? base : 0;
  for (const key of added) {
    let id = index.get(key);
    if (id === undefined) {
      id = dictionary.length;
      dictionary.push(key);
      index.set(key, id);
    }
    if (id >= end) end = id + 1;
  }
  // 结算只追加未领键，旧版列表也已去重；连续前缀无需排序或展开。
  if (typeof base === 'number' && end === base + added.length) return end;

  const spans: [number, number][] = [];
  if (typeof base === 'number') {
    if (base) spans.push([0, base]);
  } else {
    for (let i = 0; i < base.length; i += 2) spans.push([base[i], base[i + 1]]);
  }
  for (const key of added) {
    const id = index.get(key)!;
    spans.push([id, id + 1]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const ranges: number[] = [];
  for (const [lo, hi] of spans) {
    const last = ranges.length - 1;
    if (last >= 0 && ranges[last] >= lo) ranges[last] = Math.max(ranges[last], hi);
    else ranges.push(lo, hi);
  }
  return selectionOf(ranges);
}

export function visitPaidLists(store: AmamiLedgerStoreV2, convert: (list: PaidList) => PaidList | void) {
  // 同楼多条回复补根后可能共享 money；同一个容器只能重编号一次。
  const seen = new Set<CompactMoneyPayload>();
  const money = (m?: CompactMoneyPayload) => {
    if (m?.p === undefined || seen.has(m)) return;
    const replacement = convert(m.p);
    if (replacement !== undefined && replacement !== m.p) {
      seen.add(m);
      m.p = replacement;
    }
  };
  for (const checkpoint of Object.values(store.checkpoints)) money(checkpoint.m);
  for (const ops of Object.values(store.entries)) {
    for (const op of ops) {
      if (op.length === 1) continue;
      const [path, value] = op;
      if (!path.length) money((value as { m?: CompactMoneyPayload })?.m);
      else if (path[0] === 'm') {
        if (path.length === 1) money(value as CompactMoneyPayload);
        else if (path[1] === 'p') {
          const replacement = convert(value as PaidList);
          if (replacement !== undefined && replacement !== value) op[1] = replacement;
        }
      }
    }
  }
}

/** 首次实际写入长历史时一次性收拢旧 V2 数组。按长度处理，连续领奖天然形成前缀。 */
export function internPaidTasks(store: AmamiLedgerStoreV2) {
  const lists = new Map<string[], PaidSelection>();
  visitPaidLists(store, list => {
    if (Array.isArray(list) && list.length) lists.set(list as string[], 0);
  });
  if (!lists.size) return;
  const dictionary: string[] = [];
  for (const keys of [...lists.keys()].sort((a, b) => a.length - b.length)) {
    lists.set(keys, addPaidKeys(dictionary, keys));
  }
  store.paid = dictionary;
  visitPaidLists(store, list => lists.get(list as string[]));
}

export function paidInPatch(ops: CompactPatchOp[] | undefined): PaidList | undefined {
  if (!ops) return;
  for (const [path, value] of ops) {
    if (!path.length) return (value as { m?: CompactMoneyPayload })?.m?.p;
    if (path[0] !== 'm') continue;
    if (path.length === 1) return (value as CompactMoneyPayload)?.p;
    if (path[1] === 'p') return value as PaidList;
  }
  return undefined;
}

/** 删除分支时按存活区间重新编号，保留其它 swipe 仍在使用的键。 */
export function prunePaidTasks(store: AmamiLedgerStoreV2) {
  const keys = store.paid;
  if (!keys?.length) return;
  const offsets = new Int32Array(keys.length + 1);
  visitPaidLists(store, list => {
    if (typeof list === 'number') {
      offsets[0]++;
      offsets[list]--;
    } else if (typeof list[0] === 'number') {
      const ranges = list as number[];
      for (let i = 0; i < ranges.length; i += 2) {
        offsets[ranges[i]]++;
        offsets[ranges[i + 1]]--;
      }
    }
  });
  let live = 0, count = 0;
  for (let i = 0; i < keys.length; i++) {
    live += offsets[i];
    offsets[i] = count;
    if (live) count++;
  }
  if (count === keys.length) return;
  offsets[keys.length] = count;
  if (count) store.paid = keys.filter((_, i) => offsets[i + 1] !== offsets[i]);
  else delete store.paid;
  visitPaidLists(store, list => {
    if (typeof list === 'number') return offsets[list];
    if (typeof list[0] !== 'number') return list;
    const ranges: number[] = [];
    for (let i = 0; i < list.length; i += 2) {
      const lo = offsets[list[i] as number], hi = offsets[list[i + 1] as number];
      if (ranges.at(-1) === lo) ranges[ranges.length - 1] = hi;
      else ranges.push(lo, hi);
    }
    return selectionOf(ranges);
  });
}
