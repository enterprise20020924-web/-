import { makeIndexedImageRef } from '../../shared/indexedImageStore';
import { DEFAULT_BACKSTREET_AVATAR_MODE, normalizeBackstreetAvatarMode, type BackstreetAvatarMode } from '../phone/backstreetAvatarSettings';
import type { ShittimGlassPreset } from './ShittimDockedScreen.vue';

export const WALLPAPER_PRESETS = [
  {
    value: 'aqua',
    label: '蓝图',
    background:
      'radial-gradient(ellipse at 100% 0%, #b9deff 0%, transparent 60%), linear-gradient(145deg, #ffffff 0%, #e8f4ff 52%, #d7ebff 100%)',
  },
  {
    value: 'dawn',
    label: '晨光',
    background:
      'radial-gradient(circle at 76% 16%, rgba(255, 251, 214, 0.78), transparent 22%), linear-gradient(145deg, #f5a88d 0%, #f4d77d 50%, #79c8b2 100%)',
  },
  {
    value: 'garden',
    label: '庭院',
    background:
      'radial-gradient(circle at 20% 75%, rgba(255, 255, 255, 0.62), transparent 24%), linear-gradient(145deg, #5fac7a 0%, #89c97f 42%, #d6d98a 100%)',
  },
  {
    value: 'night',
    label: '夜色',
    background:
      'radial-gradient(circle at 70% 20%, rgba(180, 214, 255, 0.62), transparent 20%), linear-gradient(145deg, #17213f 0%, #365a7d 54%, #3f8b91 100%)',
  },
] as const;

export const PHONE_THEME_OPTIONS = [
  { value: 'aqua', label: '湖蓝' },
  { value: 'midnight', label: '午夜' },
] as const;

export const PHONE_FONT_OPTIONS = [
  { value: 'system', label: '系统默认' },
  { value: 'rounded', label: '圆润黑体' },
  { value: 'serif', label: '书籍宋体' },
  { value: 'kaiti', label: '手写楷体' },
  { value: 'mono', label: '等宽字体' },
] as const;

export const APP_ICON_STYLE_OPTIONS = [
  { value: 'glass-tile', label: '晶窗' },
  { value: 'academy-badge', label: '徽章' },
  { value: 'prism-card', label: '棱卡' },
  { value: 'corner-chip', label: '芯片' },
  { value: 'paper-sticker', label: '贴纸' },
] as const;

export const PHONE_VISUAL_MODE_OPTIONS = [
  { value: 'auto', label: '自动（移动端简化）' },
  { value: 'full', label: '完整效果' },
  { value: 'lite', label: '简化效果' },
] as const;

export const GLASS_PRESET_OPTIONS = [
  { value: 'clear', label: '极清透' },
  { value: 'balanced', label: '均衡（默认）' },
  { value: 'readable', label: '高可读' },
] as const;

export type PhoneTheme = (typeof PHONE_THEME_OPTIONS)[number]['value'];
type PhoneFont = (typeof PHONE_FONT_OPTIONS)[number]['value'];
type AppIconStyle = (typeof APP_ICON_STYLE_OPTIONS)[number]['value'];
export type WallpaperPreset = (typeof WALLPAPER_PRESETS)[number]['value'];
export type PhoneVisualMode = (typeof PHONE_VISUAL_MODE_OPTIONS)[number]['value'];

export const PHONE_FONT_FAMILIES: Record<PhoneFont, string> = {
  system: '"MiSans", "HarmonyOS Sans SC", "Microsoft YaHei UI", sans-serif',
  rounded: '"Noto Sans SC", "Microsoft YaHei UI", "Microsoft YaHei", sans-serif',
  serif: '"Noto Serif SC", "Songti SC", "SimSun", serif',
  kaiti: '"Kaiti SC", "KaiTi", "STKaiti", serif',
  mono: '"Cascadia Mono", Consolas, "Microsoft YaHei", monospace',
};

export interface PhonePreferences {
  wallpaperUrl: string;
  wallpaperPreset: WallpaperPreset;
  theme: PhoneTheme;
  fontFamily: PhoneFont;
  appIconStyle: AppIconStyle;
  glassPreset: ShittimGlassPreset;
  wallpaperOpacity: number;
  wallpaperBlur: number;
  tintStrength: number;
  visualMode: PhoneVisualMode;
  backstreetVisibleMessageCount: number;
  backstreetAvatarMode: BackstreetAvatarMode;
  backstreetPresentPrivateMessageCount: number;
  backstreetPresentGroupMessageCount: number;
  backstreetGlobalRecentMessageCount: number;
}

const PHONE_PREFS_STORAGE_KEY = 'fatria-status-phone-preferences-v1';

const PHONE_PREFS_UPDATED_EVENT = 'fatria-status-phone-preferences-updated';
export const PHONE_WALLPAPER_IMAGE_REF = makeIndexedImageRef('phone-wallpaper:global');

export const DEFAULT_PHONE_PREFS: PhonePreferences = {
  wallpaperUrl: '',
  wallpaperPreset: 'aqua',
  theme: 'aqua',
  fontFamily: 'system',
  appIconStyle: 'glass-tile',
  glassPreset: 'balanced',
  wallpaperOpacity: 70,
  wallpaperBlur: 0,
  tintStrength: 15,
  visualMode: 'auto',
  backstreetVisibleMessageCount: 30,
  backstreetAvatarMode: DEFAULT_BACKSTREET_AVATAR_MODE,
  backstreetPresentPrivateMessageCount: 20,
  backstreetPresentGroupMessageCount: 20,
  backstreetGlobalRecentMessageCount: 20,
};

export function clampNumber(value: number, min: number, max: number): number {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return min;
  return Math.min(max, Math.max(min, numericValue));
}

function isPhoneTheme(value: unknown): value is PhoneTheme {
  return PHONE_THEME_OPTIONS.some(option => option.value === value);
}

function isPhoneFont(value: unknown): value is PhoneFont {
  return PHONE_FONT_OPTIONS.some(option => option.value === value);
}

function isAppIconStyle(value: unknown): value is AppIconStyle {
  return APP_ICON_STYLE_OPTIONS.some(option => option.value === value);
}

function isWallpaperPreset(value: unknown): value is WallpaperPreset {
  return WALLPAPER_PRESETS.some(option => option.value === value);
}

function isPhoneVisualMode(value: unknown): value is PhoneVisualMode {
  return PHONE_VISUAL_MODE_OPTIONS.some(option => option.value === value);
}

function isGlassPreset(value: unknown): value is ShittimGlassPreset {
  return GLASS_PRESET_OPTIONS.some(option => option.value === value);
}

export function getWallpaperPresetBackground(preset: WallpaperPreset): string {
  return WALLPAPER_PRESETS.find(option => option.value === preset)?.background ?? WALLPAPER_PRESETS[0].background;
}

export function createPhoneSettingsWrites() {
  const commits: Array<() => void> = [];
  let timer: number | undefined;

  function flush() {
    if (timer === undefined) return;
    window.clearTimeout(timer);
    timer = undefined;
    for (const commit of commits) commit();
  }

  function onInput(event: Event) {
    const { type } = event.target as HTMLInputElement;
    if (type !== 'range' && type !== 'textarea') return flush();
    window.clearTimeout(timer);
    timer = window.setTimeout(flush, 180);
  }

  function bind<T extends object>(draft: T, load: () => T, save: (value: T) => void) {
    let previous = { ...draft };
    let baseline: T | undefined;
    // A page can close before Vue runs the watcher for the final input.
    commits.push(() => {
      let latest: T | undefined;
      let changed = false;
      for (const key in previous) {
        if (draft[key] === previous[key]) continue;
        latest ??= load();
        // Preserve edits another window committed during this gesture.
        if ((baseline && latest[key] !== baseline[key]) || latest[key] === draft[key]) continue;
        latest[key] = draft[key];
        changed = true;
      }
      baseline = undefined;
      if (latest) previous = { ...draft };
      if (changed && latest) save(latest);
    });
    return () => {
      if (timer !== undefined) {
        baseline ??= load();
        return;
      }
      for (const key in previous) {
        if (previous[key] === draft[key]) continue;
        previous = { ...draft };
        save(draft);
        break;
      }
    };
  }

  return { bind, flush, onInput };
}

export function loadPhonePreferences(): PhonePreferences {
  try {
    const raw = window.localStorage?.getItem(PHONE_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PHONE_PREFS };

    const parsed = JSON.parse(raw) as Partial<PhonePreferences>;
    const theme = isPhoneTheme(parsed.theme) ? parsed.theme : DEFAULT_PHONE_PREFS.theme;
    const wallpaperPreset = isWallpaperPreset(parsed.wallpaperPreset)
      ? parsed.wallpaperPreset
      : DEFAULT_PHONE_PREFS.wallpaperPreset;
    const fontFamily = isPhoneFont(parsed.fontFamily) ? parsed.fontFamily : DEFAULT_PHONE_PREFS.fontFamily;
    const appIconStyle = isAppIconStyle(parsed.appIconStyle) ? parsed.appIconStyle : DEFAULT_PHONE_PREFS.appIconStyle;
    const glassPreset = isGlassPreset(parsed.glassPreset) ? parsed.glassPreset : DEFAULT_PHONE_PREFS.glassPreset;
    const visualMode = isPhoneVisualMode(parsed.visualMode) ? parsed.visualMode : DEFAULT_PHONE_PREFS.visualMode;

    return {
      wallpaperUrl: typeof parsed.wallpaperUrl === 'string' ? parsed.wallpaperUrl : DEFAULT_PHONE_PREFS.wallpaperUrl,
      wallpaperPreset,
      theme,
      fontFamily,
      appIconStyle,
      glassPreset,
      wallpaperOpacity: clampNumber(Number(parsed.wallpaperOpacity), 20, 100),
      wallpaperBlur: clampNumber(Number(parsed.wallpaperBlur), 0, 16),
      tintStrength: clampNumber(Number(parsed.tintStrength), 0, 70),
      visualMode,
      backstreetVisibleMessageCount: clampNumber(
        Number(parsed.backstreetVisibleMessageCount ?? DEFAULT_PHONE_PREFS.backstreetVisibleMessageCount),
        5,
        100,
      ),
      backstreetAvatarMode: normalizeBackstreetAvatarMode(
        parsed.backstreetAvatarMode ?? DEFAULT_PHONE_PREFS.backstreetAvatarMode,
      ),
      backstreetPresentPrivateMessageCount: clampNumber(
        Number(parsed.backstreetPresentPrivateMessageCount ?? DEFAULT_PHONE_PREFS.backstreetPresentPrivateMessageCount),
        0,
        30,
      ),
      backstreetPresentGroupMessageCount: clampNumber(
        Number(parsed.backstreetPresentGroupMessageCount ?? DEFAULT_PHONE_PREFS.backstreetPresentGroupMessageCount),
        0,
        30,
      ),
      backstreetGlobalRecentMessageCount: clampNumber(
        Number(parsed.backstreetGlobalRecentMessageCount ?? DEFAULT_PHONE_PREFS.backstreetGlobalRecentMessageCount),
        0,
        50,
      ),
    };
  } catch {
    return { ...DEFAULT_PHONE_PREFS };
  }
}

export function savePhonePreferences(prefs: PhonePreferences) {
  try {
    window.localStorage.setItem(PHONE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch (error) {
    console.warn('[手机设置] 偏好保存失败:', error);
    return;
  }

  window.dispatchEvent(new CustomEvent(PHONE_PREFS_UPDATED_EVENT, { detail: { ...prefs } }));
  const targets: Window[] = [window];
  try {
    if (window.top && window.top !== window) targets.push(window.top);
  } catch {
    // Ignore cross-origin top frame.
  }
  for (const target of targets) {
    try {
      target.dispatchEvent(
        new CustomEvent('amami:archive-snapshot-dirty', { detail: { reason: 'phone-preferences' } }),
      );
    } catch {
      // Best-effort event dispatch.
    }
  }
}
