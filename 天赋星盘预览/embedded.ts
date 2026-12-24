import { createApp } from 'vue';
import './preview.css';
import './reference.css';
import './embedded.css';

export function mountAstrolabe(
  container: HTMLElement,
  options: {
    identity?: string;
    onClose?: () => void;
    loadVector?: () => Promise<any>;
    vectorGzip?: string;
    pelagic?: boolean;
  },
) {
  const host = globalThis as typeof globalThis & {
    __AMAMI_VECTOR_DATA_PROMISE__?: Promise<any>;
    __AMAMI_VECTOR_DATA_GZIP__?: string;
  };
  if (options.vectorGzip) host.__AMAMI_VECTOR_DATA_GZIP__ = options.vectorGzip;
  if (options.loadVector) host.__AMAMI_VECTOR_DATA_PROMISE__ = options.loadVector();
  // AmamiMark reads the host mask on first evaluation, after the vector bridge is installed.
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- the existing mount API is synchronous
  const App = require('./App.vue').default;
  const app = createApp(App, { embedded: true, identity: options.identity || '', onClose: options.onClose });
  if (options.pelagic) app.provide('amami-pelagic', true);
  app.mount(container);
  const doc = container.ownerDocument;
  function onKeydown(event: KeyboardEvent) {
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      container.querySelector('.preview-settings, #bonus-overview, dialog[open]')
    )
      return;
    event.preventDefault();
    options.onClose?.();
  }
  doc.addEventListener('keydown', onKeydown);
  return {
    unmount() {
      doc.removeEventListener('keydown', onKeydown);
      app.unmount();
    },
  };
}
