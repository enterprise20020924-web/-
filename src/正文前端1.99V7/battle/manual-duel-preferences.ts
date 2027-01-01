import { getRuntimeWindows } from '../state/host-context';

export const MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY = 'amami-manual-duel-note-disabled:v1';
export const MANUAL_DUEL_NOTE_PROMPT_UPDATED_EVENT = 'amami:manual-duel-note-prompt-updated';
const ARCHIVE_SNAPSHOT_DIRTY_EVENT = 'amami:archive-snapshot-dirty';

function getTargetWindows(): Array<Window & typeof globalThis> {
  const list = [...getRuntimeWindows()] as Array<Window & typeof globalThis>;
  if (typeof window !== 'undefined' && !list.includes(window as any)) {
    list.push(window as any);
  }
  return list;
}

function resolvePreferredStorage(): Storage | null {
  const windows = getTargetWindows();
  for (let i = windows.length - 1; i >= 0; i -= 1) {
    try {
      const storage = windows[i]?.localStorage;
      if (storage) return storage;
    } catch {
      // Cross-origin frame boundary.
    }
  }
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function getAllAccessibleStorages(): Storage[] {
  const result: Storage[] = [];
  const seen = new Set<Storage>();
  for (const win of getTargetWindows()) {
    try {
      const storage = win?.localStorage;
      if (storage && !seen.has(storage)) {
        seen.add(storage);
        result.push(storage);
      }
    } catch {
      // Cross-origin frame boundary.
    }
  }
  const fallback = resolvePreferredStorage();
  if (fallback && !seen.has(fallback)) result.push(fallback);
  return result;
}

export function isManualDuelNotePromptEnabled(): boolean {
  const storage = resolvePreferredStorage();
  if (!storage) return true;
  try {
    const raw = String(storage.getItem(MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY) || '').trim().toLowerCase();
    return raw !== '1' && raw !== 'true';
  } catch {
    return true;
  }
}

export function setManualDuelNotePromptEnabled(enabled: boolean): boolean {
  const storages = getAllAccessibleStorages();
  if (storages.length === 0) return false;
  let wrote = false;
  for (const storage of storages) {
    try {
      if (enabled) {
        storage.removeItem(MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY);
      } else {
        storage.setItem(MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY, '1');
      }
      wrote = true;
    } catch {
      // Ignore storage quota or frame access restrictions.
    }
  }
  if (!wrote) return false;

  for (const win of getTargetWindows()) {
    try {
      win.dispatchEvent(new CustomEvent(MANUAL_DUEL_NOTE_PROMPT_UPDATED_EVENT, { detail: { enabled } }));
      win.dispatchEvent(new CustomEvent(ARCHIVE_SNAPSHOT_DIRTY_EVENT, { detail: { reason: 'manual-duel-note-pref' } }));
    } catch {
      // Cross-frame event dispatch is best-effort.
    }
  }
  return true;
}

export function subscribeManualDuelNotePromptSetting(listener: (enabled: boolean) => void): () => void {
  const onCustom = () => listener(isManualDuelNotePromptEnabled());
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY) {
      listener(isManualDuelNotePromptEnabled());
    }
  };
  const targets = getTargetWindows();
  for (const win of targets) {
    try {
      win.addEventListener(MANUAL_DUEL_NOTE_PROMPT_UPDATED_EVENT, onCustom);
      win.addEventListener('storage', onStorage);
    } catch {
      // Cross-origin frame boundary.
    }
  }
  return () => {
    for (const win of targets) {
      try {
        win.removeEventListener(MANUAL_DUEL_NOTE_PROMPT_UPDATED_EVENT, onCustom);
        win.removeEventListener('storage', onStorage);
      } catch {
        // Cross-origin frame boundary.
      }
    }
  };
}
