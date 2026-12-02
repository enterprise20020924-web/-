import { JIKIMAO_POPUPS as BASE_POPUPS, JIKIMAO_BARKS as BASE_BARKS } from './data/jikimao-popups.js';
import { JIKIMAO_LINES_COMBAT } from './data/jikimao-lines-combat.js';
import { JIKIMAO_LINES_STATE } from './data/jikimao-lines-state.js';
import { JIKIMAO_POPUPS_EXTRA, JIKIMAO_BARKS_EXTRA, JIKIMAO_LINES_EXTRA } from './data/jikimao-lines-extra.js';

export type ArenaTheme = 'daylight' | 'dusk' | 'night';
export type BroadcastSceneKey = 'arena_day' | 'arena_dusk' | 'arena_night';
export type AnnouncerGender = 'female' | 'male';

interface LayeredGroup {
  all?: string[];
  byMalePlayer?: string[];
  byScene?: Record<string, string[]>;
  byMaleScene?: Record<string, string[]>;
}

const CDN_JSDELIVR_MAIN = 'https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/';
const CDN_TESTINGCF_MAIN = 'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/';
const CDN_RAW_MAIN = 'https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/';

const JIKIMAO_FULL_PATH = `${encodeURIComponent('全身立绘')}/${encodeURIComponent('极其猫4K.png')}`;
const JIKIMAO_CHIBI_PATH = `${encodeURIComponent('全身立绘')}/${encodeURIComponent('极其猫Q版.png')}`;

export const JIKIMAO_PORTRAIT_URLS = [
  `${CDN_JSDELIVR_MAIN}${JIKIMAO_FULL_PATH}`,
  `${CDN_RAW_MAIN}${JIKIMAO_FULL_PATH}`,
] as const;

export const JIKIMAO_CHIBI_URLS = [
  `${CDN_TESTINGCF_MAIN}${JIKIMAO_CHIBI_PATH}`,
  `${CDN_JSDELIVR_MAIN}${JIKIMAO_CHIBI_PATH}`,
  `${CDN_RAW_MAIN}${JIKIMAO_CHIBI_PATH}`,
] as const;

export const JIKIMAO_SCENES: Record<BroadcastSceneKey, string> = {
  arena_day: '39号综合竞技场 · 日间公开赛',
  arena_dusk: '39号综合竞技场 · 黄昏升段赛',
  arena_night: '39号综合竞技场 · 夜场冠军赛',
};

function mergeSceneMap(a: Record<string, string[]> = {}, b: Record<string, string[]> = {}) {
  const out: Record<string, string[]> = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    out[k] = [...(a[k] || []), ...(b[k] || [])];
  }
  return out;
}

function mergeGroupMap(
  baseMap: Record<string, LayeredGroup>,
  extraMap: Record<string, LayeredGroup> = {},
): Record<string, Required<LayeredGroup>> {
  const result: Record<string, Required<LayeredGroup>> = {};
  const keys = new Set([...Object.keys(baseMap), ...Object.keys(extraMap)]);
  for (const k of keys) {
    const b = baseMap[k] || {};
    const e = extraMap[k] || {};
    result[k] = {
      all: [...(b.all || []), ...(e.all || [])],
      byMalePlayer: [...(b.byMalePlayer || []), ...(e.byMalePlayer || [])],
      byScene: mergeSceneMap(b.byScene, e.byScene),
      byMaleScene: mergeSceneMap(b.byMaleScene, e.byMaleScene),
    };
  }
  return result;
}

export const JIKIMAO_POPUPS = mergeGroupMap(BASE_POPUPS as Record<string, LayeredGroup>, JIKIMAO_POPUPS_EXTRA as Record<string, LayeredGroup>);
export const JIKIMAO_LINES = mergeGroupMap(
  { ...(JIKIMAO_LINES_COMBAT as Record<string, LayeredGroup>), ...(JIKIMAO_LINES_STATE as Record<string, LayeredGroup>) },
  JIKIMAO_LINES_EXTRA as Record<string, LayeredGroup>,
);
export const JIKIMAO_BARKS = mergeGroupMap(BASE_BARKS as Record<string, LayeredGroup>, JIKIMAO_BARKS_EXTRA as Record<string, LayeredGroup>);

const recentHistory = new Map<string, number[]>();

const FEMALE_PLAYER_BODY_KEYS = new Set([
  'player_climax',
  'enemy_crit',
  'enemy_hit',
  'bound',
  'bound_locked',
  'escape_success',
  'escape_fail',
  'standby',
  'shame_branch',
  'surrender_tap_guard',
  'surrender_confirm',
  'special_self',
  'special_tempted',
  'special_tribute',
  'pleasure_danger',
  'defeat',
  'battle_start',
  'intent_preview',
]);

export interface AnnouncerOptions {
  scene?: BroadcastSceneKey;
  playerGender?: AnnouncerGender;
  sceneWeight?: number;
  prefixTurn?: boolean;
}

function formatTemplate(tpl: string, vars: Record<string, string | number | undefined> = {}) {
  return tpl.replace(/\{(\w+)\}/g, (_, k: string) =>
    vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : '',
  );
}

function drawFromLayeredGroup(
  namespace: string,
  eventKey: string,
  group: Required<LayeredGroup> | undefined,
  vars: Record<string, string | number | undefined> = {},
  opts: AnnouncerOptions = {},
): string {
  if (!group) return '';
  const scene = opts.scene || 'arena_day';
  const playerGender = opts.playerGender || 'female';
  const sceneWeight = opts.sceneWeight ?? 0.34;

  let scenePool: string[] = [];
  let basePool: string[] = [];

  if (playerGender === 'male') {
    const maleScene = group.byMaleScene[scene] || [];
    const sharedScene = !FEMALE_PLAYER_BODY_KEYS.has(eventKey) ? group.byScene[scene] || [] : [];
    scenePool = maleScene.length > 0 ? maleScene : sharedScene;

    if (group.byMalePlayer.length > 0) {
      basePool = FEMALE_PLAYER_BODY_KEYS.has(eventKey) ? group.byMalePlayer : [...group.byMalePlayer, ...group.all];
    } else {
      basePool = group.all;
    }
  } else {
    scenePool = group.byScene[scene] || [];
    basePool = group.all;
  }

  const useScene = scenePool.length > 0 && Math.random() < sceneWeight;
  const pool = useScene ? scenePool : basePool;
  if (!pool.length) return '';

  const historyKey = `${namespace}:${eventKey}:${playerGender}:${useScene ? scene : 'base'}`;
  const prev = recentHistory.get(historyKey) || [];
  const maxRemember = Math.min(4, Math.max(0, pool.length - 1));
  const candidates: number[] = [];
  for (let i = 0; i < pool.length; i++) {
    if (!prev.includes(i)) candidates.push(i);
  }
  const chosenIdx = candidates.length
    ? candidates[Math.floor(Math.random() * candidates.length)]
    : Math.floor(Math.random() * pool.length);

  if (maxRemember > 0) {
    recentHistory.set(historyKey, [...prev, chosenIdx].slice(-maxRemember));
  }
  return formatTemplate(pool[chosenIdx], vars);
}

export function pickJikimaoLine(
  eventKey: string,
  vars: Record<string, string | number | undefined> = {},
  opts: AnnouncerOptions = {},
): string {
  const body = drawFromLayeredGroup('line', eventKey, JIKIMAO_LINES[eventKey], vars, opts);
  if (!body) return '';
  if (opts.prefixTurn && vars.turn !== undefined) {
    const t = String(vars.turn).padStart(2, '0');
    return `[第 ${t} 回合] ${body}`;
  }
  return body;
}

export function pickJikimaoPopup(
  popupKey: string,
  vars: Record<string, string | number | undefined> = {},
  opts: AnnouncerOptions = {},
): string {
  return drawFromLayeredGroup('popup', popupKey, JIKIMAO_POPUPS[popupKey], vars, opts);
}

export function pickJikimaoBark(barkKey: string, opts: AnnouncerOptions = {}): string {
  const alias: Record<string, string> = {
    climax: 'player_climax',
    player_dodge: 'dodge',
    enemy_dodge: 'dodge',
    shame_branch: 'shame',
  };
  const key = alias[barkKey] || barkKey;
  return drawFromLayeredGroup('bark', key, JIKIMAO_BARKS[key], {}, opts);
}

export function inferThemeFromTime(timeLabel?: string, midnightMode?: boolean): ArenaTheme {
  if (midnightMode) return 'night';
  const text = (timeLabel || '').trim();
  if (!text) return 'daylight';
  if (/深夜|午夜|夜晚|夜|凌晨|晚间|2[0-3]:|0[0-4]:/.test(text)) return 'night';
  if (/黄昏|傍晚|夕阳|日落|放学|1[6-9]:/.test(text)) return 'dusk';
  return 'daylight';
}

export function resolveBroadcastSceneKey(theme: ArenaTheme): BroadcastSceneKey {
  return theme === 'night' ? 'arena_night' : theme === 'dusk' ? 'arena_dusk' : 'arena_day';
}
