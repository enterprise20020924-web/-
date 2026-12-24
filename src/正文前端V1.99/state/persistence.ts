import {
  AMAMI_STATE_KEY,
  LEDGER_BRANCHES,
  getAmamiState,
  hasInMemoryLedgerBranches,
  migrateAmamiState,
  readAmamiState,
  type AmamiState,
  type StateChange,
  type StateDelta,
} from './model';
import {
  commitLedgerStateAt,
  prepareDataForMessageWrite,
  resolveLedgerStateAt,
} from './ledger-store';
import { compactValuesEqual } from './compact';
import { getHostSillyTavernContext, type HostSillyTavernContext } from './host-context';

type Data = Record<string, any>;
type Envelope = Omit<AmamiState, 'delta'>;
const isObject = (value: any) => value !== null && typeof value === 'object' && !Array.isArray(value);

function diff(before: any, after: any, path: string[] = []): StateChange[] {
  if (before === after) return [];
  if (after === undefined) return [{ path, remove: true }];
  if (isObject(before) && isObject(after))
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].flatMap(key =>
      diff(before[key], after[key], [...path, key]),
    );
  // 数组按整体替换，避免旧版数组索引路径在缺少前态时建出普通对象。
  return compactValuesEqual(before, after) ? [] : [{ path, value: structuredClone(after) }];
}

function applyDelta(base: Envelope, delta: StateDelta): Envelope {
  const result: Record<string, any> = structuredClone(base);
  for (const change of delta.changes) {
    if (!Array.isArray(change.path) || change.path.length === 0) continue;
    let target: Record<string, any> = result;
    for (let i = 0; i < change.path.length - 1; i += 1) {
      const key = change.path[i];
      const nextKey = change.path[i + 1];
      if (target[key] === null || typeof target[key] !== 'object') {
        target[key] = /^\d+$/.test(nextKey) ? [] : {};
      }
      target = target[key];
    }
    const key = change.path.at(-1)!;
    if (change.remove) delete target[key];
    else target[key] = structuredClone(change.value);
  }
  return result as Envelope;
}

function readEnvelope(data: Data, previous: Envelope): Envelope {
  const state: AmamiState | undefined = data[AMAMI_STATE_KEY];
  if (!state) return previous;
  const { delta, ...full } = state;
  const result = delta ? { ...applyDelta(previous, delta), ...structuredClone(full) } : structuredClone(full);
  if (result.progressionPruned === 1) {
    if (!state.experience) delete result.experience;
    if (!state.attributeGrowth) delete result.attributeGrowth;
  }
  return result;
}

/** 兼容纯旧楼层数组输入的单次线性恢复（主要用于测试或无 chatMetadata 时的兜底兼容）。 */
export function restoreAmamiStateFromMessages(data: Data, messages: { data: Data; message_id: number }[]): boolean {
  const migrated = migrateAmamiState(data);
  const delta = (data[AMAMI_STATE_KEY] as AmamiState | undefined)?.delta;
  if (!delta) return migrated;
  let envelope: Envelope = { version: 1 };
  for (const message of messages) {
    if (message.message_id >= delta.messageId) break;
    const source = { ...message.data };
    if (source[AMAMI_STATE_KEY]) source[AMAMI_STATE_KEY] = structuredClone(source[AMAMI_STATE_KEY]);
    migrateAmamiState(source);
    envelope = readEnvelope(source, envelope);
  }
  data[AMAMI_STATE_KEY] = readEnvelope(data, envelope);
  return true;
}

/**
 * 为内存中的 MVU 数据对象补齐当前账本视图：
 * - 优先从 chatMetadata.amami_ledger_v2 常数时间解析，不读取或拷贝整条聊天楼层；
 * - 若调用方已在内存中修改账本分支，则保留内存状态不被覆盖；
 * - 若在无宿主 chatMetadata 的隔离测试环境中遇到旧 delta，则回退线性恢复。
 */
export function hydrateAmamiState(
  data: Data | undefined,
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
  owner?: HostSillyTavernContext,
): boolean {
  if (!data) return false;
  const migrated = migrateAmamiState(data);
  const current = data[AMAMI_STATE_KEY] as AmamiState | undefined;
  if (hasInMemoryLedgerBranches(current)) {
    return migrated;
  }

  const ctx = owner ?? getHostSillyTavernContext();
  const resolved = ctx && resolveLedgerStateAt(messageId, swipeId, ctx);
  if (resolved) {
    const merged: AmamiState = current ? { ...current, ...resolved, version: 1 } : resolved;
    delete merged.delta;
    data[AMAMI_STATE_KEY] = merged;
    return true;
  }

  const delta = current?.delta;
  if (delta && typeof getChatMessages === 'function') {
    const end = String(delta.messageId ?? (messageId === 'latest' ? '{{lastMessageId}}' : messageId));
    return restoreAmamiStateFromMessages(data, getChatMessages('0-' + end));
  }
  return migrated;
}

/** MVU 生成新楼或结算时，各模块共用同一继承入口；已有分支不被旧楼覆盖。 */
export function inheritAmamiState(data: Data, previous?: Data): boolean {
  if (!previous) return hydrateAmamiState(data);
  const ctx = getHostSillyTavernContext();
  let changed = hydrateAmamiState(data, 'latest', undefined, ctx);
  hydrateAmamiState(previous, 'latest', undefined, ctx);
  const source = previous[AMAMI_STATE_KEY] as AmamiState | undefined;
  if (!source) return changed;
  const state = getAmamiState(data);
  for (const branch of LEDGER_BRANCHES) {
    if (state.progressionPruned && (branch === 'experience' || branch === 'attributeGrowth')) continue;
    if (state[branch] !== undefined || source[branch] === undefined) continue;
    Object.assign(state, { [branch]: structuredClone(source[branch]) });
    changed = true;
  }
  if (source.progressionPruned && !state.experience && !state.attributeGrowth && !state.progressionPruned) {
    state.progressionPruned = 1;
    changed = true;
  }
  return changed;
}

/** 读取指定楼层时补齐脚本账本。V2 直接走 chatMetadata 时间线，不再对历史楼层做 O(N²) 回溯。 */
export function hydrateMessageAmamiState(
  data: Data | undefined,
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
): boolean {
  if (!data) return false;
  const ctx = getHostSillyTavernContext();
  let changed = hydrateAmamiState(data, messageId, swipeId, ctx);
  const state = data[AMAMI_STATE_KEY] as AmamiState | undefined;
  if (state?.experience && state.attributeGrowth) return changed;

  // 若宿主 V2 存储可用且已完成查询，则无需回退全聊天楼层扫描。
  if (ctx?.chat && ctx.chatMetadata) {
    return changed;
  }

  if (typeof getChatMessages !== 'function') return changed;
  const target = getChatMessages(messageId === 'latest' ? -1 : messageId)[0];
  if (!target || target.message_id === 0) return changed;
  const messages = getChatMessages('0-' + (target.message_id - 1));
  // 单次正向线性重放（O(N)），修复旧版倒序嵌套回放的 O(N²) 退化。
  let envelope: Envelope = { version: 1 };
  for (const message of messages) {
    const source = { ...message.data };
    if (source[AMAMI_STATE_KEY]) source[AMAMI_STATE_KEY] = structuredClone(source[AMAMI_STATE_KEY]);
    migrateAmamiState(source);
    envelope = readEnvelope(source, envelope);
  }
  changed = inheritAmamiState(data, { [AMAMI_STATE_KEY]: envelope }) || changed;
  return changed;
}

/**
 * 把内存中的账本写入 chatMetadata.amami_ledger_v2，并返回剔除了重型账本的浅副本供 Mvu.replaceMvuData 落盘。
 * 调用方原对象上的内存态 `_amamiState` 保持不变，避免影响同次事务中的后续读取。
 */
export function commitAmamiStateForMessage<T extends Data>(
  data: T,
  messageId: number | 'latest' = 'latest',
  swipeId?: number,
): T {
  const ctx = getHostSillyTavernContext();
  commitLedgerStateAt(readAmamiState(data), messageId, swipeId, ctx);
  return prepareDataForMessageWrite(data, messageId, ctx);
}

export type MessageSnapshots = { message_id: number; swipes_data: Data[]; swipe_id?: number };
/** 保留兼容导出，供外部离线校验工具对纯旧格式快照数组计算清理。新运行时不再往旧楼写差量。 */
export function planAmamiStateCleanup(messages: MessageSnapshots[]): MessageSnapshots[] {
  let previous: Envelope = { version: 1 };
  const updates: MessageSnapshots[] = [];
  for (const message of messages) {
    let changed = false;
    const normalized = message.swipes_data.map(data => {
      const result = { ...data };
      if (result[AMAMI_STATE_KEY]) result[AMAMI_STATE_KEY] = structuredClone(result[AMAMI_STATE_KEY]);
      const migrated = migrateAmamiState(result);
      return { data: result, migrated };
    });
    const envelopes = normalized.map(({ data }) => readEnvelope(data, previous));
    const swipes_data = normalized.map(({ data, migrated }, index) => {
      if (
        data[AMAMI_STATE_KEY] &&
        message.message_id !== 0 &&
        data.snapshot !== true &&
        !Object.hasOwn(data, 'stat_data')
      ) {
        data[AMAMI_STATE_KEY] = {
          version: 1,
          delta: { messageId: message.message_id, changes: diff(previous, envelopes[index]) },
        } satisfies AmamiState;
      }
      if (
        !migrated &&
        compactValuesEqual(data[AMAMI_STATE_KEY], message.swipes_data[index]?.[AMAMI_STATE_KEY])
      )
        return message.swipes_data[index];
      changed = true;
      return data;
    });
    previous = envelopes[message.swipe_id ?? 0] ?? previous;
    if (changed) updates.push({ message_id: message.message_id, swipes_data });
  }
  return updates;
}
