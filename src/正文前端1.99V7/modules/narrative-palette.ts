import { computed, onBeforeUnmount, onMounted, provide, ref, type InjectionKey, type Ref } from 'vue';

export const stagePaletteIds = ['original', 'red', 'sky', 'cobalt', 'mint', 'peach'] as const;
export type StagePalette = typeof stagePaletteIds[number];
export const defaultStagePalette: StagePalette = 'sky';
export const palettePreferenceKey = 'amami-narrative-palette:v1';
const changeEvent = 'amami-narrative-palette-change';

export function normalizeStagePalette(value: unknown): StagePalette {
  return typeof value === 'string' && (stagePaletteIds as readonly string[]).includes(value)
    ? value as StagePalette
    : defaultStagePalette;
}

export function lightDialogueSurface(palette: StagePalette, dramatic: boolean) {
  return !dramatic && (palette === 'sky' || palette === 'mint' || palette === 'peach');
}

export const stagePaletteKey: InjectionKey<{
  current: Readonly<Ref<StagePalette>>;
  select: (value: StagePalette) => void;
}> = Symbol('stage-palette');

export function provideStagePalette(view: Window = window) {
  let storage: Storage | undefined;
  const current = ref<StagePalette>(defaultStagePalette);
  try {
    storage = view.localStorage;
    current.value = normalizeStagePalette(storage.getItem(palettePreferenceKey));
  } catch {
    // Sandboxed frames can still share a selection within the current window.
    storage = undefined;
  }

  function select(value: StagePalette) {
    current.value = value;
    try {
      storage?.setItem(palettePreferenceKey, value);
    } catch {
      // A quota or permission failure must not interrupt local colour changes.
      storage = undefined;
    }
    view.dispatchEvent(new CustomEvent(changeEvent, { detail: value }));
  }
  function sync(event: Event) {
    current.value = normalizeStagePalette((event as CustomEvent<unknown>).detail);
  }
  function syncStorage(event: StorageEvent) {
    if (event.storageArea === storage && (event.key === palettePreferenceKey || event.key === null)) {
      current.value = normalizeStagePalette(event.newValue);
    }
  }
  onMounted(() => {
    view.addEventListener(changeEvent, sync);
    view.addEventListener('storage', syncStorage);
  });
  onBeforeUnmount(() => {
    view.removeEventListener(changeEvent, sync);
    view.removeEventListener('storage', syncStorage);
  });
  provide(stagePaletteKey, { current, select });
  // Removing the override restores the original day, midnight and dramatic colours.
  return computed(() => current.value === 'original' ? undefined : current.value);
}
