import { onBeforeUnmount, onMounted, ref } from 'vue';

export const NARRATIVE_FULLSCREEN_KEY = 'amami-narrative-fullscreen:v1';
const FULLSCREEN_CHANGE_EVENT = 'amami-narrative-fullscreen-change';
export const FULLSCREEN_GESTURE_HOOK_KEY = '__bpFullscreenGestureHookV1';

declare global {
  interface Window {
    [FULLSCREEN_GESTURE_HOOK_KEY]?: { requestEnter(): void; requestExit(): void };
  }
}

function resolveSharedHostWindow(sourceWindow: Window = window): Window {
  try {
    if (sourceWindow.parent && sourceWindow.parent !== sourceWindow) {
      void sourceWindow.parent.location.href;
      return sourceWindow.parent;
    }
  } catch {
    // Restricted parent frames keep state on the current window.
  }
  return sourceWindow;
}

export function readNarrativeFullscreenPreference(sourceWindow: Window = window): boolean {
  const hostWindow = resolveSharedHostWindow(sourceWindow);
  try {
    const raw = (hostWindow.localStorage ?? sourceWindow.localStorage)?.getItem(NARRATIVE_FULLSCREEN_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

function publishPreference(enabled: boolean, sourceWindow: Window): void {
  const hostWindow = resolveSharedHostWindow(sourceWindow);
  try {
    (hostWindow.localStorage ?? sourceWindow.localStorage)?.setItem(NARRATIVE_FULLSCREEN_KEY, enabled ? '1' : '0');
  } catch {
    // Runtime event still notifies active listeners when storage is unavailable.
  }
  const detail = Boolean(enabled);
  hostWindow.dispatchEvent(new CustomEvent<boolean>(FULLSCREEN_CHANGE_EVENT, { detail }));
  if (hostWindow !== sourceWindow) {
    sourceWindow.dispatchEvent(new CustomEvent<boolean>(FULLSCREEN_CHANGE_EVENT, { detail }));
  }
}

export function enterFullscreen(sourceWindow: Window = window) {
  resolveSharedHostWindow(sourceWindow)[FULLSCREEN_GESTURE_HOOK_KEY]?.requestEnter();
  publishPreference(true, sourceWindow);
}

export function exitFullscreen(sourceWindow: Window = window) {
  const hook = resolveSharedHostWindow(sourceWindow)[FULLSCREEN_GESTURE_HOOK_KEY];
  publishPreference(false, sourceWindow);
  hook?.requestExit();
}

export function setNarrativeFullscreenPreference(enabled: boolean, sourceWindow: Window = window) {
  if (enabled) enterFullscreen(sourceWindow);
  else exitFullscreen(sourceWindow);
}

export function subscribeNarrativeFullscreenPreference(
  listener: (enabled: boolean) => void,
  sourceWindow: Window = window,
): () => void {
  const hostWindow = resolveSharedHostWindow(sourceWindow);
  const onCustom = (event: Event) => {
    listener(Boolean((event as CustomEvent<boolean>).detail));
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === NARRATIVE_FULLSCREEN_KEY || event.key === null) {
      listener(readNarrativeFullscreenPreference(sourceWindow));
    }
  };
  hostWindow.addEventListener(FULLSCREEN_CHANGE_EVENT, onCustom);
  hostWindow.addEventListener('storage', onStorage);
  return () => {
    hostWindow.removeEventListener(FULLSCREEN_CHANGE_EVENT, onCustom);
    hostWindow.removeEventListener('storage', onStorage);
  };
}

export function useNarrativeFullscreenMode() {
  const isFullscreenMode = ref(readNarrativeFullscreenPreference());
  let stop: (() => void) | null = null;

  onMounted(() => {
    isFullscreenMode.value = readNarrativeFullscreenPreference();
    stop = subscribeNarrativeFullscreenPreference(next => {
      isFullscreenMode.value = next;
    });
  });

  onBeforeUnmount(() => {
    stop?.();
    stop = null;
  });

  return {
    isFullscreenMode,
    enterFullscreen: () => setNarrativeFullscreenPreference(true),
    exitFullscreen: () => setNarrativeFullscreenPreference(false),
    toggleFullscreen: () => setNarrativeFullscreenPreference(!isFullscreenMode.value),
  };
}
