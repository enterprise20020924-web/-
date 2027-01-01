import { captureHostChatGuard, getHostSillyTavernContext } from './host-context';
import type { InvitationRow, InvitationTimeline } from './invitation-timeline';
import type { AmamiLedgerStoreV2 } from './ledger-store';
import { visitPaidLists } from './paid-tasks';

const encoder = new TextEncoder();
function bytes(value: unknown): number {
  const json = JSON.stringify(value);
  return json === undefined ? 0 : encoder.encode(json).length;
}

export function formatStorageSize(size: number) {
  if (size < 1024) return size + ' B';
  if (size < 1024 ** 2) return (size / 1024).toFixed(1) + ' KiB';
  if (size < 1024 ** 3) return (size / 1024 ** 2).toFixed(2) + ' MiB';
  return (size / 1024 ** 3).toFixed(2) + ' GiB';
}

// 只计算展开后的字节数，避免为统计重新生成每楼的完整领奖表和邀约记录。
function collectionSize<T>(items: T[], objectKey?: (item: T) => string) {
  const prefix = [0];
  for (const item of items) {
    const key = objectKey ? bytes(objectKey(item)) + 1 : 0;
    prefix.push(prefix.at(-1)! + key + bytes(item) + 1);
  }
  return (ranges: number | number[]) => {
    let n = 0;
    if (typeof ranges === 'number') n = prefix[ranges];
    else for (let i = 0; i < ranges.length; i += 2) n += prefix[ranges[i + 1]] - prefix[ranges[i]];
    return n ? n + 1 : 2;
  };
}

function ledgerSavings(store?: AmamiLedgerStoreV2) {
  if (!store?.paid?.length) return 0;
  const size = collectionSize(store.paid);
  let saved = 1 - bytes({ paid: store.paid });
  visitPaidLists(store, list => {
    if (typeof list === 'number' || typeof list[0] === 'number') {
      saved += size(list as number | number[]) - bytes(list);
    }
  });
  return saved;
}

function invitationSavings(store?: InvitationTimeline) {
  if (store?.version !== 2) return 0;
  const { completed, rejected, history, ids } = store;
  const done = collectionSize(completed, record => record.eventId);
  const refused = collectionSize(rejected, record => record.eventId);
  const log = collectionSize(history);
  const events = collectionSize(ids);
  // active 在两版完全相同；扣掉空对象及空数组的 5 对括号，再计入各个区间。
  const skeleton = bytes({ active: null, completed: {}, rejected: {}, history: [], dismissedIds: [], seenIds: [] }) - 10;
  function diff(row: InvitationRow) {
    return skeleton + done(row.c) + refused(row.r) + log(row.h) + events(row.d) + events(row.s)
      - bytes({ ...row, active: null });
  }
  let saved = diff(store.base) + 1 - bytes({ completed, rejected, history, ids });
  for (const key in store.byFloor) saved += diff(store.byFloor[key]);
  return saved;
}

const groups = ['楼层变量', '正文与候选', '邀约记录', '手机聊天', '成长账本', '楼层附加', '其他'] as const;
type Group = typeof groups[number];
const messageFields: Record<string, Group> = {
  variables: '楼层变量', mes: '正文与候选', swipes: '正文与候选', extra: '楼层附加', swipe_info: '楼层附加',
};
const metadataFields: Record<string, Group> = {
  amami_ledger_v2: '成长账本', amami_momotalk_v1: '手机聊天', amami_momotalk_events_v1: '邀约记录',
};

export interface ChatUsage {
  messages: number;
  bytes: number;
  saved: number;
  parts: { label: Group; bytes: number }[];
}

/** 按 UTF-8 JSON 统计消息和聊天元数据；旧档的大型 byFloor 表也按行让出主线程。 */
export async function measureChatUsage(signal: AbortSignal): Promise<ChatUsage> {
  const ctx = getHostSillyTavernContext();
  if (!ctx?.chat?.length) throw new Error('请先打开一段聊天');
  const chat = ctx.chat;
  const meta = ctx.chatMetadata ?? {};
  const messages = chat.length, last = chat.at(-1);
  const checkChat = captureHostChatGuard(ctx);
  const totals = new Map<Group, number>(groups.map(label => [label, 0]));
  function add(group: Group, n: number) {
    totals.set(group, totals.get(group)! + n);
  }
  function* account(record: object, scope: Record<string, Group> | Group, depth: number): Generator<void> {
    let comma = 0;
    for (const [key, value] of Object.entries(record)) {
      const group = typeof scope === 'string' ? scope : Object.hasOwn(scope, key) ? scope[key] : '其他';
      if (depth && value && typeof value === 'object' && !Array.isArray(value)) {
        yield* account(value, group, depth - 1);
      } else {
        const size = bytes(value);
        if (!size) continue;
        add(group, size);
      }
      add(group, bytes(key) + 1 + comma);
      comma = 1;
      if (typeof scope === 'string') yield;
    }
    add(typeof scope === 'string' ? scope : '其他', 2);
  }
  function* collect() {
    yield* account(meta, metadataFields, 2);
    for (let i = 0; i < messages; i++) {
      yield* account(chat[i], messageFields, 0);
      yield;
    }
  }
  signal.throwIfAborted();
  let until = performance.now() + 5;
  for (const _ of collect()) {
    if (performance.now() < until) continue;
    await new Promise<number>(resolve => requestAnimationFrame(resolve));
    signal.throwIfAborted();
    checkChat();
    if (chat.length !== messages || chat.at(-1) !== last) throw new Error('聊天已更新，请重新统计');
    until = performance.now() + 5;
  }
  const parts = Array.from(totals, ([label, bytes]) => ({ label, bytes }))
    .filter(part => part.bytes > 0).sort((a, b) => b.bytes - a.bytes);
  const saved = ledgerSavings(meta.amami_ledger_v2) + invitationSavings(meta.amami_momotalk_events_v1);
  return { messages, bytes: parts.reduce((sum, part) => sum + part.bytes, 0), saved, parts };
}
