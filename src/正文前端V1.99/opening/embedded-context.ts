import type { ImagePreloadController } from '../assets/image-preload-types';
import type { AmamiVectorData } from '../vector/amami-vector';

export interface EmbeddedOpeningContext {
  bindImageCache?: (target: Window) => () => void;
  loadAmamiVector?: () => Promise<AmamiVectorData>;
  imagePreloader: ImagePreloadController;
  initialize: (target: Window) => Record<string, unknown>;
  ready: (root: HTMLElement, unmount: () => void) => void;
  failed: (error: unknown) => void;
}

export type OpeningFrameElement = HTMLIFrameElement & { __bpOpeningContext?: EmbeddedOpeningContext };
