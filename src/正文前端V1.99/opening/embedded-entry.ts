import type { OpeningFrameElement } from './embedded-context';

// Install the Tavern APIs before evaluating the original opening's modules.
const context = (window.frameElement as OpeningFrameElement).__bpOpeningContext!;
try {
  Object.assign(window, context.initialize(window));
  if (typeof context.loadAmamiVector === 'function') {
    (globalThis as typeof globalThis & { __AMAMI_VECTOR_DATA_PROMISE__?: Promise<unknown> }).__AMAMI_VECTOR_DATA_PROMISE__ =
      context.loadAmamiVector();
  }
  const stopImages = context.bindImageCache?.(window);
  const { mountOpeningPage } = await import('./opening-page');
  const { root, unmount } = mountOpeningPage(context.imagePreloader);
  context.ready(root, () => {
    unmount();
    stopImages?.();
  });
} catch (error) {
  context.failed(error);
  throw error;
}
