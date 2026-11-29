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
let metadataSaveTimer: ReturnType<typeof setTimeout> | undefined;
let chatSaveTimer: ReturnType<typeof setTimeout> | undefined;
let pendingMetadataSave = false;
let pendingChatSave = false;

export function setHostContextOverrideForTests(override: HostContextOverride | null): void {
  if (metadataSaveTimer !== undefined) {
    clearTimeout(metadataSaveTimer);
    metadataSaveTimer = undefined;
  }
  if (chatSaveTimer !== undefined) {
    clearTimeout(chatSaveTimer);
    chatSaveTimer = undefined;
  }
  pendingMetadataSave = false;
  pendingChatSave = false;
  testOverride = override;
}

export function getRuntimeWindows(): Array<Window & typeof globalThis & Record<string, any>> {
  if (testOverride) return [];
  const windows: Array<Window & typeof globalThis & Record<string, any>> = [];
  const pushUnique = (candidate: unknown) => {
    if (!candidate || typeof candidate !== 'object') return;
    if (!windows.includes(candidate as any)) windows.push(candidate as any);
  };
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
  } else {
    pushUnique(globalThis);
  }
  return windows;
}

/** 始终优先取宿主窗口的实时 SillyTavern 上下文，确保跨 iframe 读写同一份 chat 与 chatMetadata。 */
export function getHostSillyTavernContext(): HostSillyTavernContext | undefined {
  if (testOverride) return testOverride.context;
  const windows = getRuntimeWindows();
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
  const globalSt = (globalThis as Record<string, any>).SillyTavern;
  if (typeof globalSt?.getContext === 'function') {
    try {
      return globalSt.getContext() as HostSillyTavernContext;
    } catch {
      return undefined;
    }
  }
  if (globalSt && (Array.isArray(globalSt.chat) || globalSt.chatMetadata)) {
    return globalSt as HostSillyTavernContext;
  }
  return undefined;
}

export function readHostChat(): HostChatMessage[] | undefined {
  const chat = getHostSillyTavernContext()?.chat;
  return Array.isArray(chat) ? chat : undefined;
}

export function readHostChatMetadata(): Record<string, any> | undefined {
  const meta = getHostSillyTavernContext()?.chatMetadata;
  return meta && typeof meta === 'object' ? meta : undefined;
}

export function getHostChatId(): string {
  const ctx = getHostSillyTavernContext();
  try {
    const id = ctx?.getCurrentChatId?.();
    if (typeof id === 'string' && id) return id;
  } catch {
    // Fallback below.
  }
  const meta = readHostChatMetadata();
  if (typeof meta?.file_name === 'string' && meta.file_name) return meta.file_name;
  return '';
}

export function getHostCharacterKey(): string | null {
  const ctx = getHostSillyTavernContext();
  if (!ctx || ctx.groupId) return null;
  const idx = Number(ctx.characterId);
  if (!Number.isFinite(idx) || !Array.isArray(ctx.characters)) return null;
  return ctx.characters[idx]?.avatar ?? null;
}

export function writeHostChatMetadataField(key: string, value: unknown, immediate = false): boolean {
  const ctx = getHostSillyTavernContext();
  if (!ctx) return false;
  if (typeof ctx.updateChatMetadata === 'function') {
    ctx.updateChatMetadata({ [key]: value }, false);
  }
  if (ctx.chatMetadata && typeof ctx.chatMetadata === 'object') {
    ctx.chatMetadata[key] = value;
  }
  if (immediate) {
    void flushHostMetadataSave();
  } else {
    scheduleHostMetadataSave();
  }
  return true;
}

export function scheduleHostMetadataSave(): void {
  pendingMetadataSave = true;
  if (testOverride) {
    void flushHostMetadataSave();
    return;
  }
  if (metadataSaveTimer !== undefined) return;
  metadataSaveTimer = setTimeout(() => {
    metadataSaveTimer = undefined;
    void flushHostMetadataSave();
  }, 60);
}

export async function flushHostMetadataSave(): Promise<void> {
  if (metadataSaveTimer !== undefined) {
    clearTimeout(metadataSaveTimer);
    metadataSaveTimer = undefined;
  }
  if (!pendingMetadataSave) return;
  pendingMetadataSave = false;
  const ctx = getHostSillyTavernContext();
  if (typeof ctx?.saveMetadata === 'function') {
    try {
      await ctx.saveMetadata();
    } catch (error) {
      console.warn('[学园状态] 保存 chatMetadata 失败:', error);
    }
  } else if (typeof ctx?.saveChat === 'function') {
    try {
      await ctx.saveChat();
    } catch (error) {
      console.warn('[学园状态] 通过 saveChat 保存元数据失败:', error);
    }
  }
}

export function scheduleHostChatSave(): void {
  pendingChatSave = true;
  if (testOverride) {
    void flushHostChatSave();
    return;
  }
  if (chatSaveTimer !== undefined) return;
  chatSaveTimer = setTimeout(() => {
    chatSaveTimer = undefined;
    void flushHostChatSave();
  }, 60);
}

export async function flushHostChatSave(): Promise<void> {
  if (chatSaveTimer !== undefined) {
    clearTimeout(chatSaveTimer);
    chatSaveTimer = undefined;
  }
  if (!pendingChatSave) return;
  pendingChatSave = false;
  const ctx = getHostSillyTavernContext();
  if (typeof ctx?.saveChat === 'function') {
    try {
      await ctx.saveChat();
    } catch (error) {
      console.warn('[学园状态] 保存聊天消息失败:', error);
    }
  }
}

export function getHostTavernHelper(): Record<string, any> {
  if (testOverride) return testOverride.tavernHelper ?? {};
  for (const win of getRuntimeWindows()) {
    if (win?.TavernHelper && typeof win.TavernHelper === 'object') return win.TavernHelper;
  }
  return (globalThis as Record<string, any>).TavernHelper ?? {};
}

export function readChatVariablesSafe(): Record<string, any> {
  if (testOverride?.getVariables) {
    try {
      return testOverride.getVariables({ type: 'chat' }) || {};
    } catch {
      return {};
    }
  }
  try {
    const fn =
      typeof getVariables === 'function'
        ? getVariables
        : (getHostTavernHelper().getVariables as typeof getVariables | undefined);
    return typeof fn === 'function' ? fn({ type: 'chat' }) || {} : {};
  } catch {
    return {};
  }
}

export function writeChatVariableSafe(key: string, value: unknown): boolean {
  if (testOverride?.insertOrAssignVariables) {
    try {
      testOverride.insertOrAssignVariables({ [key]: value }, { type: 'chat' });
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
      fn({ [key]: value }, { type: 'chat' });
      return true;
    }
  } catch (error) {
    console.warn(`[学园状态] 写入聊天变量 ${key} 失败:`, error);
  }
  return false;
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
