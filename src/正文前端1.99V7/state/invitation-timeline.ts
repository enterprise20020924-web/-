import type {
  MomoCompletedEventRecord,
  MomoEventLogEntry,
  MomoInvitationProgressSnapshot,
  MomoRejectedEventRecord,
} from '../phone/terminal/性斗学园脚本/momotalk/types';
import type { HostChatMessage } from './host-context';
import { getMessageNodeId } from './ledger-store';

/** 按原顺序存 [start, end) 区间。切分支或替换一条记录时可有多个区间。 */
export interface InvitationRow {
  active: MomoInvitationProgressSnapshot['active'];
  c: number[];
  r: number[];
  h: number[];
  d: number[];
  s: number[];
}

export interface InvitationTimeline {
  version: 2;
  base: InvitationRow;
  byFloor: Record<string, InvitationRow>;
  completed: MomoCompletedEventRecord[];
  rejected: MomoRejectedEventRecord[];
  history: MomoEventLogEntry[];
  ids: string[];
}

export function createInvitationTimeline(): InvitationTimeline {
  return {
    version: 2,
    base: { active: null, c: [], r: [], h: [], d: [], s: [] },
    byFloor: {},
    completed: [], rejected: [], history: [], ids: [],
  };
}

export function invitationFloorKey(message?: HostChatMessage, save?: () => void): string | null {
  if (!message) return null;
  let nid = getMessageNodeId(message);
  if (save) {
    nid ||= `mt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    let changed = false;
    for (const row of [message, ...(message.swipe_info ?? [])]) {
      if (!row || row.extra?.amami_nid === nid) continue;
      (row.extra ??= {}).amami_nid = nid;
      changed = true;
    }
    if (changed) save();
  }
  return nid ? `${nid}:${Number.isInteger(message.swipe_id) ? message.swipe_id : 0}` : null;
}

function checkInterval(start: number, end: number, length: number) {
  if (start < 0 || end > length || end <= start || !Number.isInteger(end) || !Number.isInteger(start)) {
    throw new Error('邀约记录引用无效');
  }
}

export function invitationValues<T>(pool: T[], refs: number[]): T[] {
  const values: T[] = [];
  for (let k = 0; k < refs.length; k += 2) {
    const end = refs[k + 1];
    checkInterval(refs[k], end, pool.length);
    for (let i = refs[k]; i < end; i++) values.push(pool[i]);
  }
  return values;
}

function pushRef(refs: number[], index: number): void {
  if (refs.at(-1) === index) refs[refs.length - 1]++;
  else refs.push(index, index + 1);
}

/** 正文撤回时只截取当前楼的日志窗口，不加载手机侧索引。 */
export function appendInvitationLog(refs: number[], index: number): number[] {
  const next: number[] = [];
  let remaining = 239;
  for (let i = refs.length - 2; i >= 0 && remaining > 0; i -= 2) {
    const end = refs[i + 1];
    const start = Math.max(refs[i], end - remaining);
    next.push(end, start);
    remaining -= end - start;
  }
  next.reverse();
  pushRef(next, index);
  return next;
}

const indexes = new WeakMap<object, Map<unknown, number>>();

function references<T extends string | object>(pool: T[], values: T[], legacy?: Map<string, object>, refs: number[] = []): number[] {
  let index = indexes.get(pool);
  if (!index) indexes.set(pool, index = new Map());
  // 正文端可能独立追加了撤回记录。
  for (let i = index.size; i < pool.length; i++) index.set(pool[i], i);
  for (let value of values) {
    if (legacy && typeof value === 'object') {
      const key = JSON.stringify(value);
      const shared = legacy.get(key);
      if (shared) value = shared as T;
      else legacy.set(key, value);
    }
    let offset = index.get(value);
    if (offset === undefined) {
      index.set(value, offset = pool.length);
      pool.push(value);
    }
    pushRef(refs, offset);
  }
  return refs;
}

export function packInvitationRow(store: InvitationTimeline, snap: MomoInvitationProgressSnapshot, legacy: Map<string, object>): InvitationRow {
  return {
    active: snap.active,
    c: references(store.completed, Object.values(snap.completed), legacy),
    r: references(store.rejected, Object.values(snap.rejected), legacy),
    h: references(store.history, snap.history, legacy),
    d: references(store.ids, snap.dismissedIds),
    s: references(store.ids, snap.seenIds),
  };
}

/** 正常推进只追加新事件、日志和已读 ID。重选或回绝改结案时才重排对应的引用。 */
export function updateInvitationRow(
  store: InvitationTimeline, row: InvitationRow,
  previous: MomoInvitationProgressSnapshot, next: MomoInvitationProgressSnapshot, eventId: string,
): InvitationRow {
  const out = { ...row, active: next.active };
  if (next.completed !== previous.completed) {
    out.c = previous.completed[eventId]
      ? references(store.completed, Object.values(next.completed))
      : references(store.completed, [next.completed[eventId]], undefined, row.c.slice());
  }
  if (next.rejected !== previous.rejected) out.r = references(store.rejected, Object.values(next.rejected));
  if (next.seenIds !== previous.seenIds) {
    out.s = references(store.ids, next.seenIds.slice(previous.seenIds.length), undefined, row.s.slice());
  }
  if (next.dismissedIds !== previous.dismissedIds) out.d = references(store.ids, next.dismissedIds);
  if (next.history !== previous.history) {
    const last = next.history.at(-1)!;
    const prior = previous.history.at(-1);
    if (prior?.action === 'accepted' && last.action === 'accepted' && prior.eventId === last.eventId) {
      out.h = references(store.history, next.history);
    } else {
      out.h = appendInvitationLog(row.h, store.history.length);
      store.history.push(last);
    }
  }
  return out;
}

export function unpackInvitationRow(store: InvitationTimeline, row: InvitationRow): MomoInvitationProgressSnapshot {
  return {
    active: row.active,
    completed: Object.fromEntries(invitationValues(store.completed, row.c).map(record => [record.eventId, record])),
    rejected: Object.fromEntries(invitationValues(store.rejected, row.r).map(record => [record.eventId, record])),
    history: invitationValues(store.history, row.h),
    dismissedIds: invitationValues(store.ids, row.d),
    seenIds: invitationValues(store.ids, row.s),
  };
}

/** 删楼后按区间端点重排公共表，无需把每楼的完成列表和 240 条日志全部展开。 */
export function compactInvitationTables(store: InvitationTimeline): InvitationTimeline {
  const base = { ...store.base };
  const byFloor = Object.fromEntries(Object.entries(store.byFloor).map(([key, row]) => [key, { ...row }]));
  const rows = [base, ...Object.values(byFloor)];
  function retain<T>(pool: T[], ...fields: Exclude<keyof InvitationRow, 'active'>[]): T[] {
    const offsets = new Int32Array(pool.length + 1);
    for (const row of rows) {
      for (const field of fields) {
        const refs = row[field];
        for (let k = 0; k < refs.length; k += 2) {
          checkInterval(refs[k], refs[k + 1], pool.length);
          offsets[refs[k]]++;
          offsets[refs[k + 1]]--;
        }
      }
    }
    const live: T[] = [];
    let uses = 0;
    for (let i = 0; i < pool.length; i++) {
      uses += offsets[i];
      offsets[i] = live.length;
      if (uses > 0) live.push(pool[i]);
    }
    if (live.length === pool.length) return live;
    offsets[pool.length] = live.length;
    for (const row of rows) {
      for (const field of fields) row[field] = row[field].map(index => offsets[index]);
    }
    return live;
  }
  return {
    version: 2, base, byFloor,
    completed: retain(store.completed, 'c'), rejected: retain(store.rejected, 'r'),
    history: retain(store.history, 'h'), ids: retain(store.ids, 'd', 's'),
  };
}
