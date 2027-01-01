import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { NarrativeViewMode } from '../types/narrative';

export const NARRATIVE_VIEW_MODE_STORAGE_KEY = 'bp-narrative-view-mode';

let preparingChat: Promise<unknown> | undefined;

export function prewarmBubbleChat() {
  return preparingChat ??= import(/* webpackChunkName: "bubble-chat" */ './NarrativeBubbleThread.vue').catch(error => {
    preparingChat = undefined;
    console.warn('[正文前端] 气泡聊天预载失败', error);
  });
}

export interface NarrativeModeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export function normalizeNarrativeViewMode(value: unknown): NarrativeViewMode {
  return value === 'chat' ? 'chat' : 'gal';
}

export function readNarrativeViewMode(storage: NarrativeModeStorage | null): NarrativeViewMode {
  if (storage === null) {
    return 'gal';
  }

  try {
    return normalizeNarrativeViewMode(storage.getItem(NARRATIVE_VIEW_MODE_STORAGE_KEY));
  } catch {
    return 'gal';
  }
}

export function writeNarrativeViewMode(storage: NarrativeModeStorage | null, mode: NarrativeViewMode) {
  if (storage === null) {
    return false;
  }

  try {
    storage.setItem(NARRATIVE_VIEW_MODE_STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

export function resolveNarrativeViewModeStorageEvent(
  currentMode: NarrativeViewMode,
  key: string | null,
  newValue: string | null,
) {
  return key === NARRATIVE_VIEW_MODE_STORAGE_KEY ? normalizeNarrativeViewMode(newValue) : currentMode;
}

export function useNarrativeViewMode(targetWindow: Window | null = typeof window === 'undefined' ? null : window) {
  const storage = resolveStorage(targetWindow);
  const narrativeViewMode = ref<NarrativeViewMode>(readNarrativeViewMode(storage));
  let enteringChat = false;

  function setNarrativeViewMode(mode: NarrativeViewMode) {
    enteringChat = false;
    narrativeViewMode.value = mode;
    writeNarrativeViewMode(storage, mode);
  }

  async function toggleNarrativeViewMode() {
    if (narrativeViewMode.value === 'chat') return setNarrativeViewMode('gal');
    // Keep the current passage visible during the first download. A second tap cancels the switch.
    enteringChat = !enteringChat;
    if (!enteringChat) return;
    await prewarmBubbleChat();
    if (enteringChat) setNarrativeViewMode('chat');
  }

  function handleStorage(event: StorageEvent) {
    if (event.key === NARRATIVE_VIEW_MODE_STORAGE_KEY) enteringChat = false;
    narrativeViewMode.value = resolveNarrativeViewModeStorageEvent(narrativeViewMode.value, event.key, event.newValue);
  }

  onMounted(() => targetWindow?.addEventListener('storage', handleStorage));
  onBeforeUnmount(() => {
    enteringChat = false;
    targetWindow?.removeEventListener('storage', handleStorage);
  });

  return {
    narrativeViewMode,
    setNarrativeViewMode,
    toggleNarrativeViewMode,
  };
}

function resolveStorage(targetWindow: Window | null): NarrativeModeStorage | null {
  if (targetWindow === null) {
    return null;
  }

  try {
    return targetWindow.localStorage;
  } catch {
    return null;
  }
}
