export type UserPortraitGender = 'male' | 'female';

type MvuMessageOption = { type: 'message'; message_id: number | 'latest' };

type TavernVariableGlobal = typeof globalThis & {
  Mvu?: {
    getMvuData?: (option: MvuMessageOption) => unknown;
  };
  getVariables?: (option: MvuMessageOption) => unknown;
};

type SnapshotReader = () => unknown;

interface SnapshotBucket {
  readers: SnapshotReader[];
  loaded: unknown[];
  loadedCount: number;
}

const microtaskSnapshotCache = new Map<string, SnapshotBucket>();
const displayVariables = new Map<number | 'latest', { revision: number; data: Record<string, any> }>();
let microtaskCacheScheduled = false;

function scheduleSnapshotCacheClear() {
  if (microtaskCacheScheduled) return;
  microtaskCacheScheduled = true;
  queueMicrotask(() => {
    microtaskSnapshotCache.clear();
    displayVariables.clear();
    microtaskCacheScheduled = false;
  });
}

/** 同一轮渲染的只读视图共享酒馆返回的副本。事务与结算总是独立取值。 */
export function readDisplayVariables(messageId: number | 'latest', revision: number) {
  const cached = displayVariables.get(messageId);
  if (cached?.revision === revision) return cached.data;
  const data = getVariables({ type: 'message', message_id: messageId });
  displayVariables.set(messageId, { revision, data });
  scheduleSnapshotCacheClear();
  return data;
}

function getSnapshotBucket(messageId: number, variableRevision: number): SnapshotBucket {
  const key = `${messageId}:${variableRevision}`;
  let bucket = microtaskSnapshotCache.get(key);
  if (bucket === undefined) {
    bucket = {
      readers: [
        () => readMvuData(messageId),
        () => readVariables(messageId),
        () => readMvuData('latest'),
        () => readVariables('latest'),
        () => readMvuData(0),
        () => readVariables(0),
      ],
      loaded: [],
      loadedCount: 0,
    };
    microtaskSnapshotCache.set(key, bucket);
    scheduleSnapshotCacheClear();
  }
  return bucket;
}

export function iterateVariableSnapshots(messageId: number, variableRevision = 0): Iterable<unknown> {
  const bucket = getSnapshotBucket(messageId, variableRevision);
  return {
    *[Symbol.iterator]() {
      for (let index = 0; index < bucket.readers.length; index += 1) {
        if (index >= bucket.loadedCount) {
          bucket.loaded.push(bucket.readers[index]());
          bucket.loadedCount = bucket.loaded.length;
        }
        yield bucket.loaded[index];
      }
    },
  };
}

export function unwrapMvuValue(value: unknown) {
  return Array.isArray(value) ? value[0] : value;
}

export function readPath(source: unknown, path: string[]) {
  let current = source;

  for (const key of path) {
    const record = asRecord(unwrapMvuValue(current));
    if (record === null || !(key in record)) {
      return undefined;
    }

    current = record[key];
  }

  return unwrapMvuValue(current);
}

export function readVariableSnapshots(messageId: number, variableRevision: number) {
  return Array.from(iterateVariableSnapshots(messageId, variableRevision));
}

export function readFirstPathValue(snapshots: Iterable<unknown>, paths: string[][]) {
  for (const snapshot of snapshots) {
    for (const path of paths) {
      const value = readPath(snapshot, path);
      if (String(unwrapMvuValue(value) ?? '').trim().length > 0) {
        return value;
      }
    }
  }

  return null;
}

export function readUserPortraitGender(messageId: number, variableRevision: number): UserPortraitGender {
  for (const snapshot of iterateVariableSnapshots(messageId, variableRevision)) {
    const gender =
      normalizeUserPortraitGender(readPath(snapshot, ['stat_data', '角色基础', '性别'])) ??
      normalizeUserPortraitGender(readPath(snapshot, ['角色基础', '性别']));
    if (gender !== null) {
      return gender;
    }
  }

  return 'female';
}

const PLACEHOLDER_USER_ROLE_NAMES = new Set([
  '未定义',
  '未设置',
  '未命名',
  '未填写',
  '未知',
  '无',
  'null',
  'undefined',
  '{{user}}',
  '<user>',
]);

function normalizeUserRoleName(value: unknown): string | null {
  const normalizedRoleName = String(unwrapMvuValue(value) ?? '').trim();
  if (normalizedRoleName.length === 0) {
    return null;
  }

  return PLACEHOLDER_USER_ROLE_NAMES.has(normalizedRoleName.toLowerCase()) ? null : normalizedRoleName;
}

function readFirstValidUserRoleName(snapshots: Iterable<unknown>, paths: string[][]) {
  for (const snapshot of snapshots) {
    for (const path of paths) {
      const normalizedRoleName = normalizeUserRoleName(readPath(snapshot, path));
      if (normalizedRoleName !== null) {
        return normalizedRoleName;
      }
    }
  }

  return null;
}

export function readUserRoleName(messageId: number, variableRevision: number) {
  return readFirstValidUserRoleName(iterateVariableSnapshots(messageId, variableRevision), [
    ['stat_data', '角色基础', '_姓名'],
    ['stat_data', '角色基础', '姓名'],
    ['角色基础', '_姓名'],
    ['角色基础', '姓名'],
  ]);
}

export function readCanonicalUserVariableName(messageId: number, variableRevision: number) {
  return readFirstValidUserRoleName(iterateVariableSnapshots(messageId, variableRevision), [
    ['stat_data', '角色基础', '姓名'],
    ['stat_data', '角色基础', '_姓名'],
  ]);
}

function normalizeUserPortraitGender(value: unknown): UserPortraitGender | null {
  const normalizedValue = String(unwrapMvuValue(value) ?? '').trim();
  if (normalizedValue === '男') {
    return 'male';
  }

  if (normalizedValue === '女') {
    return 'female';
  }

  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function readMvuData(messageId: number | 'latest') {
  for (const runtime of getTavernRuntimeCandidates()) {
    try {
      const value = runtime.Mvu?.getMvuData?.({ type: 'message', message_id: messageId });
      if (value !== null && value !== undefined) {
        return value;
      }
    } catch {
      // MVU may only be reachable through another same-origin frame.
    }
  }

  return null;
}

function readVariables(messageId: number | 'latest') {
  for (const runtime of getTavernRuntimeCandidates()) {
    try {
      const value = runtime.getVariables?.({ type: 'message', message_id: messageId });
      if (value !== null && value !== undefined) {
        return value;
      }
    } catch {
      // Tavern Helper may only be reachable through another same-origin frame.
    }
  }

  return null;
}

function getTavernRuntimeCandidates() {
  const candidates: TavernVariableGlobal[] = [globalThis as TavernVariableGlobal];
  try {
    if (typeof window !== 'undefined' && window.parent !== window) {
      candidates.push(window.parent as unknown as TavernVariableGlobal);
    }
  } catch {
    // Cross-origin preview containers cannot expose their parent runtime.
  }

  return candidates.filter((candidate, index) => candidates.indexOf(candidate) === index);
}
