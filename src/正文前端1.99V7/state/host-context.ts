export interface HostSwipeInfo {
  extra?: Record<string, any>;
  [key: string]: any;
}

export interface HostChatMessage {
  name?: string;
  is_user?: boolean;
  is_system?: boolean;
  mes?: string;
  swipes?: string[];
  swipe_id?: number;
  swipe_info?: Array<HostSwipeInfo | undefined>;
  extra?: Record<string, any>;
  variables?: Record<string, any>[] | Record<number, Record<string, any>>;
}

export interface HostSillyTavernContext {
  chat?: HostChatMessage[];
  chatMetadata?: Record<string, any>;
  characters?: Array<{ avatar?: string }>;
  characterId?: string | number;
  groupId?: string | null;
  getCurrentChatId?: () => string;
  updateChatMetadata?: (values: Record<string, any>, reset?: boolean) => void;
  saveMetadata?: () => Promise<void> | void;
  saveChat?: () => Promise<void> | void;
}

export interface HostContextOverride {
  context: HostSillyTavernContext;
  tavernHelper?: Record<string, any>;
  getVariables?: (option: VariableOption) => Record<string, any>;
  insertOrAssignVariables?: (variables: Record<string, any>, option: VariableOption) => Record<string, any>;
  getCharWorldbookNames?: (name: 'current') => { primary: string | null; additional: string[] };
  getWorldbook?: (name: string) => Promise<Array<{ content?: string; enabled?: boolean }>>;
}

let testOverride: HostContextOverride | null = null;
type RuntimeWindow = Window & typeof globalThis & Record<string, any>;
let runtimeWindows: RuntimeWindow[] | undefined;
interface SaveBatch {
  owner: HostSillyTavernContext;
  matches: ReturnType<typeof captureChatMatch>;
  metadata: boolean;
  chat: boolean;
}
let batch: SaveBatch | undefined;
type SaveKind = 'chat' | 'metadata';
interface SaveWave {
  matches: SaveBatch['matches'];
  next: number;
  completed: number;
  running: number;
  repair: boolean;
}

interface HostSaveQueue {
  chat: Set<Promise<void>>;
  metadata: Set<Promise<void>>;
  waves: WeakMap<object, SaveWave>;
}

function saveQueue(): HostSaveQueue {
  const host = locateRuntimeWindows().at(-1) ?? globalThis;
  return (host as RuntimeWindow).__amamiHostSaveQueueV1 ??= {
    chat: new Set(), metadata: new Set(), waves: new WeakMap(),
  };
}

export function setHostContextOverrideForTests(override: HostContextOverride | null): void {
  runtimeWindows = undefined;
  testOverride = override;
}

function locateRuntimeWindows(): RuntimeWindow[] {
  if (testOverride) return [];
  if (runtimeWindows) return runtimeWindows;
  const windows: RuntimeWindow[] = [];
  const pushUnique = (candidate: unknown) => {
    if (!candidate || typeof candidate !== 'object') return;
    const win = candidate as RuntimeWindow;
    if (windows.includes(win)) return;
    // 跨域时能取得 parent/top 引用，但不能读取其宿主接口。
    void win.document;
    windows.push(win);
  };
  pushUnique(globalThis);
  if (typeof window !== 'undefined') {
    pushUnique(window);
    try {
      if (window.parent && window.parent !== window) pushUnique(window.parent);
    } catch {
      // Cross-origin frame boundary.
    }
    try {
      if (window.top && window.top !== window) pushUnique(window.top);
    } catch {
      // Cross-origin frame boundary.
    }
  }
  runtimeWindows = windows;
  return windows;
}

export function getRuntimeWindows(): RuntimeWindow[] {
  return locateRuntimeWindows().slice();
}

/** 始终优先取宿主窗口的实时 SillyTavern 上下文，确保跨 iframe 读写同一份 chat 与 chatMetadata。 */
export function getHostSillyTavernContext(): HostSillyTavernContext | undefined {
  if (testOverride) return testOverride.context;
  const windows = locateRuntimeWindows();
  // Prefer outer host window's getContext() so all iframes share the canonical mutable objects.
  for (let i = windows.length - 1; i >= 0; i -= 1) {
    const st = windows[i]?.SillyTavern;
    if (typeof st?.getContext === 'function') {
      try {
        const ctx = st.getContext();
        if (ctx && typeof ctx === 'object') return ctx as HostSillyTavernContext;
      } catch {
        // Ignore unavailable context in detached frame.
      }
    }
  }
  for (const win of windows) {
    const st = win?.SillyTavern;
    if (st && (Array.isArray(st.chat) || st.chatMetadata)) {
      return st as HostSillyTavernContext;
    }
  }
  return undefined;
}

export function readHostChat(ctx = getHostSillyTavernContext()): HostChatMessage[] | undefined {
  const chat = ctx?.chat;
  return Array.isArray(chat) ? chat : undefined;
}

export function readHostChatMetadata(ctx = getHostSillyTavernContext()): Record<string, any> | undefined {
  const meta = ctx?.chatMetadata;
  return meta && typeof meta === 'object' ? meta : undefined;
}

export function getHostChatId(ctx = getHostSillyTavernContext()): string {
  try {
    const id = ctx?.getCurrentChatId?.();
    if (typeof id === 'string' && id) return id;
  } catch {
    // Fallback below.
  }
  const meta = ctx?.chatMetadata;
  if (typeof meta?.file_name === 'string' && meta.file_name) return meta.file_name;
  return '';
}

function hostChatKey(ctx: HostSillyTavernContext | undefined) {
  return ctx && (getHostChatId(ctx) || ctx.chatMetadata);
}

// getContext() 和 updateChatMetadata() 都可能换包装，聊天标识要在入队时读取。
export function captureChatMatch(ctx: HostSillyTavernContext | undefined) {
  const { chat, characterId, groupId } = ctx ?? {};
  const key = hostChatKey(ctx);
  return (current: HostSillyTavernContext | undefined) =>
    current?.chat === chat &&
    current?.characterId === characterId &&
    current?.groupId === groupId &&
    hostChatKey(current) === key;
}

export function captureHostChatGuard(ctx = getHostSillyTavernContext()): () => void {
  const matches = captureChatMatch(ctx);
  return () => {
    if (!matches(getHostSillyTavernContext())) throw new Error('聊天已切换，本次更新已取消');
  };
}

export function getHostCharacterKey(): string | null {
  const ctx = getHostSillyTavernContext();
  if (!ctx || ctx.groupId) return null;
  const idx = Number(ctx.characterId);
  if (!Number.isFinite(idx) || !Array.isArray(ctx.characters)) return null;
  return ctx.characters[idx]?.avatar ?? null;
}

function assignMetadata(ctx: HostSillyTavernContext, fields: Record<string, unknown>): boolean {
  if (typeof ctx.updateChatMetadata === 'function') {
    ctx.updateChatMetadata(fields, false);
  } else {
    const metadata = ctx.chatMetadata;
    if (!metadata) return false;
    Object.assign(metadata, fields);
  }
  return true;
}

export function writeHostChatMetadataField(key: string, value: unknown, immediate = false, ctx = getHostSillyTavernContext()): boolean {
  if (!ctx || !assignMetadata(ctx, { [key]: value })) return false;
  scheduleHostMetadataSave(ctx, immediate);
  return true;
}

/** 合并导入只交一次宿主保存；失败时只撤销未被别的操作接手的字段。 */
export async function commitHostMetadataImport(fields: Record<string, unknown>): Promise<void> {
  const ctx = getHostSillyTavernContext();
  const meta = ctx?.chatMetadata;
  if (!ctx || !meta || !(ctx.saveMetadata || ctx.saveChat)) throw new Error('当前聊天无法保存');
  const matches = captureChatMatch(ctx);
  const keys = Object.keys(fields);
  const previous = new Map(keys.filter(key => Object.hasOwn(meta, key)).map(key => [key, meta[key]]));
  try {
    assignMetadata(ctx, fields);
    await submitHostSave(ctx, 'metadata');
  } catch (error) {
    const owner = getHostSillyTavernContext();
    const current = owner?.chatMetadata;
    if (!current || !matches(owner)) throw error;
    for (const key of keys) {
      if (current[key] !== fields[key]) continue;
      if (previous.has(key)) current[key] = previous.get(key);
      else delete current[key];
    }
    throw error;
  }
  if (!matches(getHostSillyTavernContext())) throw new Error('聊天已切换');
}

function matchingBatch(ctx: HostSillyTavernContext) {
  if (batch && (batch.owner === ctx || (ctx.chat && batch.matches(ctx)))) return batch;
  return undefined;
}

// 宿主保存接口只接受当前聊天。批量修改在同一同步调用内合并，交还宿主前提交。
export function batchHostSaves<T>(owner: HostSillyTavernContext, edit: () => T): T {
  if (matchingBatch(owner)) return edit();
  const parent = batch;
  const writes = { owner, matches: captureChatMatch(owner), metadata: false, chat: false };
  batch = writes;
  try {
    return edit();
  } finally {
    batch = parent;
    if (writes.chat && owner.saveChat) submitHostSave(owner, 'chat');
    else if (writes.metadata) submitHostSave(owner, 'metadata');
  }
}

function submitHostSave(owner: HostSillyTavernContext, kind: SaveKind): Promise<void> | undefined {
  const save = kind === 'metadata' ? owner.saveMetadata ?? owner.saveChat : owner.saveChat;
  if (!save) return undefined;
  const queue = saveQueue();
  const key = owner.chat ?? owner.chatMetadata ?? owner;
  let wave = queue.waves.get(key);
  if (!wave?.matches(owner)) {
    wave = { matches: captureChatMatch(owner), next: 0, completed: 0, running: 0, repair: false };
    queue.waves.set(key, wave);
  }
  const group = wave;
  const id = ++group.next;
  group.running++;
  const task = (async () => {
    try {
      await save.call(owner);
      if (id < group.completed) group.repair = true;
      else {
        group.completed = id;
        if (kind === 'chat') group.repair = false;
      }
    } finally {
      group.running--;
      if (!group.running && queue.waves.get(key) === group) {
        queue.waves.delete(key);
        // 宿主只接受当前聊天，不能推迟首次保存。旧写晚到时才补交当前版本。
        if (group.repair) {
          const current = getHostSillyTavernContext();
          if (current && group.matches(current)) await submitHostSave(current, current.saveChat ? 'chat' : 'metadata');
        }
      }
    }
  })();
  const pending = queue[kind];
  pending.add(task);
  void task.then(() => pending.delete(task), error => {
    pending.delete(task);
    console.warn('[学园状态] 保存失败:', kind, error);
    if (id > group.completed && group.matches(getHostSillyTavernContext()) && typeof toastr !== 'undefined') {
      toastr.error('本局保存失败，请稍后重试。', '学园存档');
    }
  });
  return task;
}

export function scheduleHostMetadataSave(ctx = getHostSillyTavernContext(), immediate = false): void {
  if (!ctx) return;
  const writes = matchingBatch(ctx);
  if (writes) {
    writes.metadata = !immediate;
    if (!immediate) return;
  }
  submitHostSave(ctx, 'metadata');
}

export async function flushHostMetadataSave(): Promise<void> {
  if (batch?.metadata) {
    batch.metadata = false;
    submitHostSave(batch.owner, 'metadata');
  }
  const pending = saveQueue();
  await Promise.all([...pending.metadata, ...pending.chat]);
}

export function scheduleHostChatSave(ctx = getHostSillyTavernContext()): void {
  if (!ctx) return;
  const writes = matchingBatch(ctx);
  if (writes) writes.chat = true;
  else submitHostSave(ctx, 'chat');
}

export async function flushHostChatSave(): Promise<void> {
  if (batch?.chat) {
    batch.chat = false;
    submitHostSave(batch.owner, 'chat');
  }
  await Promise.all(saveQueue().chat);
}

export function getHostTavernHelper(): Record<string, any> {
  if (testOverride) return testOverride.tavernHelper ?? {};
  for (const win of locateRuntimeWindows()) {
    if (win?.TavernHelper && typeof win.TavernHelper === 'object') return win.TavernHelper;
  }
  return (globalThis as Record<string, any>).TavernHelper ?? {};
}

export function readScopedVariablesSafe(type: 'chat' | 'character' | 'global'): Record<string, any> {
  const option: VariableOption = { type };
  if (testOverride?.getVariables) {
    try {
      return testOverride.getVariables(option) || {};
    } catch {
      return {};
    }
  }
  try {
    const fn =
      typeof getVariables === 'function'
        ? getVariables
        : (getHostTavernHelper().getVariables as typeof getVariables | undefined);
    return typeof fn === 'function' ? fn(option) || {} : {};
  } catch {
    return {};
  }
}

export function writeScopedVariableSafe(type: 'chat' | 'character' | 'global', key: string, value: unknown): boolean {
  const option: VariableOption = { type };
  if (testOverride?.insertOrAssignVariables) {
    try {
      testOverride.insertOrAssignVariables({ [key]: value }, option);
      return true;
    } catch {
      return false;
    }
  }
  try {
    const fn =
      typeof insertOrAssignVariables === 'function'
        ? insertOrAssignVariables
        : (getHostTavernHelper().insertOrAssignVariables as typeof insertOrAssignVariables | undefined);
    if (typeof fn === 'function') {
      fn({ [key]: value }, option);
      return true;
    }
  } catch (error) {
    console.warn(`[学园状态] 写入 ${type} 变量 ${key} 失败:`, error);
  }
  return false;
}

export function readChatVariablesSafe(): Record<string, any> {
  return readScopedVariablesSafe('chat');
}

export function writeChatVariableSafe(key: string, value: unknown): boolean {
  return writeScopedVariableSafe('chat', key, value);
}

export function getHostWorldbookApi(): {
  getCharWorldbookNames?: (name: 'current') => { primary: string | null; additional: string[] };
  getWorldbook?: (name: string) => Promise<Array<{ content?: string; enabled?: boolean }>>;
} {
  if (testOverride) {
    return {
      getCharWorldbookNames: testOverride.getCharWorldbookNames,
      getWorldbook: testOverride.getWorldbook,
    };
  }
  const helper = getHostTavernHelper();
  return {
    getCharWorldbookNames:
      typeof getCharWorldbookNames === 'function' ? getCharWorldbookNames : helper.getCharWorldbookNames,
    getWorldbook: typeof getWorldbook === 'function' ? getWorldbook : helper.getWorldbook,
  };
}
