/** The standalone Tavern frontend keeps the normal helper globals; the narrative fork provides this context. */
export interface CombatHeaderState {
  playerName: string;
  enemyName: string;
  turn: number;
  phase: string;
  isBoss: boolean;
  motionReduced: boolean;
}

export type CombatDisplayMode = 'fullscreen' | 'inline' | 'standalone';
export type CombatDesign = 'tide' | 'stellar';

export interface CombatStageEnvironment {
  location?: string;
  time?: string;
  midnight?: boolean;
}

export interface CombatNarrationMeta {
  origin: 'manual' | 'choice_e';
  canonicalEnemyName: string;
  wasPresent?: boolean;
  preBattleLocation?: string;
  preBattleTime?: string;
  presentCharacters?: string[];
  challengeNote?: string;
}

export interface CombatPageApi {
  ready: Promise<void>;
  pause: () => void;
  resume: () => void;
  refreshPlayer: () => Promise<void>;
  subscribeHeader: (listener: (state: CombatHeaderState) => void) => () => void;
  toggleMotion: () => void;
  setUiScale: (scale: 1 | 1.2) => void;
  setDisplayMode?: (mode: 'fullscreen' | 'inline') => void;
  setStageEnvironment?: (env: CombatStageEnvironment) => void;
}

export interface EmbeddedCombatContext {
  bindImageCache?: (target: Window) => () => void;
  peekCachedImage?: (source: string) => string | undefined;
  retainImage?: (source: string) => { peek(): string | undefined; resolve(): Promise<string>; release(): void };
  playEntrance?: boolean;
  phone?: boolean;
  initiallyVisible?: boolean;
  entry?: 'manual' | 'choice_e' | 'dock';
  design?: CombatDesign;
  onDesignChange?: (design: CombatDesign) => void;
  playerName?: string;
  playerIdentity?: string | null;
  enemyName?: string;
  playerPortrait?: string;
  enemyPortrait?: string;
  threeRuntimeUrl?: string;
  presentation?: 'inline';
  displayMode?: 'fullscreen' | 'inline';
  stageLocation?: string;
  stageTime?: string;
  midnightMode?: boolean;
  narrationMeta?: CombatNarrationMeta;
  uiScale?: 1 | 1.2;
  onReturnToStory?: () => void;
  onUiScaleChange?: (scale: 1 | 1.2) => void;
  onStoryCut?: () => void;
  failed?: (error: unknown) => void;
  mounted?: (unmount: () => void, api: CombatPageApi) => void;
  initialize: () => Promise<Record<string, unknown>>;
  ready: (root: HTMLElement, unmount: () => void, api: CombatPageApi) => void;
}

export type CombatFrameElement = HTMLIFrameElement & { __crossDistanceContext?: EmbeddedCombatContext };

export function getEmbeddedCombatContext() {
  return (window.frameElement as CombatFrameElement | null)?.__crossDistanceContext;
}

export function setCombatUiScale(scale: 1 | 1.2) {
  document.documentElement.style.setProperty('--cross-distance-ui-scale', String(scale));
  document.documentElement.dataset.crossDistanceUiScale = String(scale);
}

let releaseImages: (() => void) | undefined;
export function releaseCombatImageCache() {
  releaseImages?.();
  releaseImages = undefined;
}

export async function initializeEmbeddedCombatContext() {
  const context = getEmbeddedCombatContext();
  if (!context) return;
  if (context.presentation) document.documentElement.dataset.crossDistanceLayout = context.presentation;
  if (context.displayMode) document.documentElement.dataset.crossDistanceDisplayMode = context.displayMode;
  setCombatUiScale(context.uiScale ?? 1);
  try {
    Object.assign(globalThis, await context.initialize());
    releaseImages = context.bindImageCache?.(window);
  } catch (error) {
    context.failed?.(error);
    throw error;
  }
  return context;
}
