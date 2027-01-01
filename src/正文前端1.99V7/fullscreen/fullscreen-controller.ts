import { computed, inject, type FunctionDirective, type InjectionKey } from 'vue';
import type { ContentRendererContext } from '../types/content-renderer';

export interface FullscreenFloorEntry {
  messageId: number;
  floorNumber: number;
  isLatest: boolean;
  swipeIndex: number;
  swipeCount: number;
}

export type FullscreenOrientationMode = 'native' | 'virtual-cw' | 'virtual-ccw';

export interface FullscreenWorkspaceController {
  floors: FullscreenFloorEntry[];
  activeMessageId: number;
  isGenerating: boolean;
  composerDraft: string;
  rawMessageText: string;
  isCompactLandscape: boolean;
  orientationMode: FullscreenOrientationMode;
  isNativeFullscreen: boolean;
  isKeyboardOpen: boolean;
  isPhoneOverlayOpen: boolean;
  openMobilePhoneOverlay: () => void;
  closeMobilePhoneOverlay: () => void;
  selectFloor: (messageId: number) => void;
  switchSwipe: (delta: -1 | 1) => void;
  setComposerDraft: (text: string, mode?: 'replace' | 'append') => void;
  sendComposer: () => void;
  triggerContinue: () => void;
  triggerRegenerate: () => void;
  stopGeneration: () => void;
  exitFullscreen: () => void;
  flipVirtualLandscape: () => void;
}

export const FULLSCREEN_WORKSPACE_KEY: InjectionKey<FullscreenWorkspaceController> = Symbol(
  'fullscreen_workspace_controller',
);

export function useWorkspaceArtwork(inlineUrl: string, fullscreenUrl: string): string {
  return inject(FULLSCREEN_WORKSPACE_KEY, undefined) ? fullscreenUrl : inlineUrl;
}

export function usePhonePresentation() {
  const context = inject<ContentRendererContext | null>('content_renderer_context', null);
  const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);
  return computed(() => context?.layout_mode === 'phone' || Boolean(workspace?.isCompactLandscape));
}

export const vPhoneMarkName: FunctionDirective<SVGSVGElement, boolean> = (svg, { value, oldValue }) => {
  if (value === oldValue || (!value && oldValue == null)) return;
  const name = value ? '天海学园' : 'AMAMI';
  svg.setAttribute('aria-label', name);
  const title = svg.querySelector('title');
  if (title) title.textContent = name;
};
