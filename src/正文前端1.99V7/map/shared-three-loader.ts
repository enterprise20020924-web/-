export { THREE_INTRO_RUNTIME_URLS } from './three-runtime-url';

export interface Intro3DRuntime {
  AdditiveBlending: any;
  BufferAttribute: any;
  BufferGeometry: any;
  CanvasTexture: any;
  Color: any;
  DataTexture: any;
  DoubleSide: any;
  Float32BufferAttribute: any;
  Group: any;
  InstancedMesh: any;
  InterleavedBuffer: any;
  InterleavedBufferAttribute: any;
  LineBasicMaterial: any;
  LineSegments: any;
  MathUtils: {
    degToRad(deg: number): number;
    lerp(a: number, b: number, t: number): number;
    clamp(v: number, min: number, max: number): number;
  };
  Mesh: any;
  MeshBasicMaterial: any;
  NearestFilter: number;
  NormalBlending: any;
  Object3D: any;
  OrthographicCamera: any;
  PerspectiveCamera: any;
  PlaneGeometry: any;
  Points: any;
  RingGeometry: any;
  SRGBColorSpace: any;
  Scene: any;
  ShaderMaterial: any;
  Texture: any;
  Vector2: any;
  Vector3: any;
  Vector4: any;
  WebGLRenderer: any;
  WebGLRenderTarget: any;
  EffectComposer: any;
  RenderPass: any;
  UnrealBloomPass: any;
  ShaderPass: any;
  OutputPass: any;
  gsap: {
    timeline(vars?: Record<string, unknown>): any;
  };
}

export async function loadThreeIntroRuntime(signal?: AbortSignal): Promise<Intro3DRuntime> {
  signal?.throwIfAborted();
  return import(/* webpackChunkName: "three-intro-runtime" */ './three-intro-runtime.mjs');
}

let battleWarmup: Promise<unknown> | undefined;

export function prewarmBattleEntrance() {
  battleWarmup ??= Promise.all([
    loadThreeIntroRuntime(),
    import('../battle/battle-document').then(module => module.getBattleDocument()),
    import(/* webpackChunkName: "inline-battle" */ '../battle/InlineBattleView.vue'),
  ]).catch(error => {
    battleWarmup = undefined;
    console.warn('[战斗入口] 预载失败', error);
  });
}

export function loadIntroImage(doc: Document, url: string | Promise<string>, timeout: number, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<HTMLImageElement | null>(resolve => {
    const view = doc.defaultView!;
    const image = doc.createElement('img');
    const finish = (value: HTMLImageElement | null) => {
      view.clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      image.onload = image.onerror = null;
      if (!value) image.removeAttribute('src');
      resolve(value);
    };
    const cancel = () => finish(null);
    const timer = view.setTimeout(cancel, timeout);
    signal.addEventListener('abort', cancel, { once: true });
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => finish(image.naturalWidth && image.naturalHeight ? image : null);
    image.onerror = cancel;
    if (typeof url === 'string') {
      image.src = url;
    } else {
      void url.then(source => {
        if (image.onload) image.src = source;
      }, cancel);
    }
  });
}

export async function loadIntroImageCandidates(doc: Document, urls: readonly string[], timeout: number, signal: AbortSignal) {
  for (const url of new Set(urls.map(url => url.trim()).filter(Boolean))) {
    if (signal.aborted) break;
    const image = await loadIntroImage(doc, url, timeout, signal);
    if (image) return { image, url };
  }
  return null;
}

export function waitForIntroFonts(doc: Document, timeout: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    const view = doc.defaultView!;
    const done = () => {
      view.clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = view.setTimeout(done, timeout);
    signal.addEventListener('abort', done, { once: true });
    void doc.fonts.ready.then(done, done);
  });
}

type Disposable = { dispose(): void; isTexture?: boolean };

export class IntroResources {
  private readonly controller = new AbortController();
  readonly signal = this.controller.signal;
  private readonly objects: Disposable[] = [];
  private compiling = false;
  renderer: any;
  composer: any;

  keep = <T extends Disposable>(item: T): T => {
    this.objects.push(item);
    return item;
  };

  async warm(scenes: ReadonlyArray<readonly [any, any]>) {
    for (const object of this.objects) {
      if (object.isTexture) this.renderer.initTexture(object);
    }
    this.compiling = true;
    try {
      await Promise.all(scenes.map(([scene, camera]) => this.renderer.compileAsync(scene, camera)));
    } finally {
      // r170 polls each material's program until compilation completes.
      this.compiling = false;
      if (this.signal.aborted) this.releaseGpu();
    }
    this.signal.throwIfAborted();
    this.composer.renderToScreen = false;
    this.composer.render(0);
    this.composer.renderToScreen = true;
  }

  destroy = () => {
    if (this.signal.aborted) return;
    this.controller.abort();
    this.renderer?.domElement.remove();
    if (!this.compiling) this.releaseGpu();
  };

  private releaseGpu() {
    for (const pass of this.composer?.passes ?? []) pass.dispose();
    for (const object of this.objects) object.dispose();
    this.objects.length = 0;
    this.composer?.dispose();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.composer = this.renderer = undefined;
  }
}

export function prepareThreeIntro<T>(initialize: (resources: IntroResources) => Promise<T>) {
  const resources = new IntroResources();
  const ready = initialize(resources).catch(error => {
    resources.destroy();
    throw error;
  });
  return { ready, destroy: resources.destroy };
}

export function createIntroClock(
  doc: Document, signal: AbortSignal, isPlaying: () => boolean, draw: (dt: number) => void,
) {
  const view = doc.defaultView!;
  let frame = 0;
  let previous = 0;
  function request() {
    if (!frame && !doc.hidden && !signal.aborted) frame = view.requestAnimationFrame(render);
  }
  function render(now: number) {
    frame = 0;
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
    previous = now;
    draw(dt);
    if (isPlaying()) request();
    else previous = 0;
  }
  function stop() {
    view.cancelAnimationFrame(frame);
    frame = previous = 0;
  }
  function visibilityChanged() {
    stop();
    if (!doc.hidden) request();
  }
  doc.addEventListener('visibilitychange', visibilityChanged);
  signal.addEventListener('abort', () => {
    stop();
    doc.removeEventListener('visibilitychange', visibilityChanged);
  }, { once: true });
  return request;
}
