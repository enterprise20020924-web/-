export interface CosmosOptions {
  isPaused?: () => boolean;
}

type CosmosHandle = (() => void) & { setPaused(paused: boolean): void };
type CachedLayers = { blue: HTMLCanvasElement; violet: HTMLCanvasElement; far: HTMLCanvasElement; near: HTMLCanvasElement };
const layersByDocument = new WeakMap<Document, CachedLayers>();

function surface(doc: Document, width: number, height: number) {
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function getLayers(doc: Document): CachedLayers {
  const cached = layersByDocument.get(doc);
  if (cached) return cached;

  let seed = 50327;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const far = surface(doc, 1024, 576);
  const near = surface(doc, 1024, 576);
  const farCtx = far.getContext('2d')!;
  const nearCtx = near.getContext('2d')!;
  const colors = ['#779aff', '#92b9ff', '#526ae6', '#c4d9ff', '#837ae1'];
  for (let i = 0; i < 600; i++) {
    const ctx = i < 400 ? farCtx : nearCtx;
    const x = random() * far.width, y = random() * far.height;
    const r = (i < 400 ? .32 : .55) + random() ** 4 * 1.15;
    ctx.globalAlpha = .28 + random() * .62;
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 1.4) {
      ctx.fillStyle = '#b7d6ff';
      ctx.fillRect(x - r * 2.2, y - .35, r * 4.4, .7);
      ctx.fillRect(x - .35, y - r * 2.2, .7, r * 4.4);
    }
  }

  const noise = surface(doc, 36, 24);
  const noiseCtx = noise.getContext('2d')!;
  const samples = noiseCtx.createImageData(noise.width, noise.height);
  for (let i = 3; i < samples.data.length; i += 4) samples.data[i] = random() * 255;
  noiseCtx.putImageData(samples, 0, 0);
  const mask = surface(doc, 256, 144);
  const maskCtx = mask.getContext('2d')!;
  function cloud(violet: boolean) {
    const layer = surface(doc, 256, 144);
    const ctx = layer.getContext('2d')!;
    function bank(x: number, y: number, rx: number, ry: number) {
      ctx.setTransform(rx, 0, 0, ry, x, y);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      glow.addColorStop(0, violet ? '#642c9c' : '#1450a8');
      glow.addColorStop(.52, violet ? '#4a1f85c8' : '#093078d9');
      glow.addColorStop(1, violet ? '#4a1f8500' : '#09307800');
      ctx.fillStyle = glow;
      ctx.fillRect(-1, -1, 2, 2);
    }
    if (violet) {
      bank(205, 8, 99, 71); bank(85, 139, 100, 55); bank(2, 12, 52, 45);
    } else {
      bank(29, 89, 112, 64); bank(214, 111, 91, 58); bank(93, 6, 70, 45);
    }
    // Three bilinearly interpolated octaves of value noise, weighted 4:2:1.
    maskCtx.clearRect(0, 0, 256, 144);
    maskCtx.globalCompositeOperation = 'lighter';
    for (let octave = 0; octave < 3; octave++) {
      maskCtx.globalAlpha = (4 >> octave) / 7;
      maskCtx.drawImage(noise, violet ? 4 : 0, 2 + octave, 8 << octave, 4 << octave, 0, 0, 256, 144);
    }
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    return layer;
  }
  const layers = { blue: cloud(false), violet: cloud(true), far, near };
  layersByDocument.set(doc, layers);
  return layers;
}

export function drawCosmos(canvas: HTMLCanvasElement, options?: CosmosOptions | boolean): CosmosHandle {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView ?? window;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const layers = getLayers(doc);
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = view.matchMedia('(pointer: coarse)');
  const isPaused = typeof options === 'object' ? options.isPaused : undefined;
  canvas.dataset.backgroundRenderer = 'procedural-canvas-fast';
  let width = 0, height = 0, imageWidth = 0, imageHeight = 0;
  let shade: CanvasGradient;
  let frame = 0, lastPaint = 0, elapsed = 0, interval = 50;
  let paused = false;

  function paint() {
    const x = (width - imageWidth) / 2, y = (height - imageHeight) / 2;
    const drift = Math.sin(elapsed * .000026), rise = Math.cos(elapsed * .000019);
    ctx.fillStyle = '#030b28';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(layers.blue, x + drift * width * .045, y + rise * height * .04, imageWidth, imageHeight);
    ctx.drawImage(layers.violet, x - rise * width * .04, y - drift * height * .035, imageWidth, imageHeight);
    ctx.drawImage(layers.far, x + rise * width * .006, y + drift * height * .006, imageWidth, imageHeight);
    ctx.drawImage(layers.near, x - drift * width * .012, y - rise * height * .012, imageWidth, imageHeight);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }
  function tick(now: number) {
    if (now - lastPaint >= interval) {
      if (!isPaused?.()) {
        elapsed += Math.min(now - lastPaint, interval * 2);
        paint();
      }
      lastPaint = now;
    }
    frame = view.requestAnimationFrame(tick);
  }
  function sync() {
    view.cancelAnimationFrame(frame);
    frame = 0;
    canvas.dataset.motion = paused || doc.hidden ? 'paused' : reduced.matches ? 'still' : 'flowing';
    if (!width || !height || paused) return;
    if (!isPaused?.()) paint();
    if (!doc.hidden && !reduced.matches) {
      lastPaint = view.performance.now();
      frame = view.requestAnimationFrame(tick);
    }
  }
  function resize() {
    if (paused) return false;
    const bounds = canvas.getBoundingClientRect();
    const isMobile = coarse.matches || bounds.width <= 768;
    const density = Math.min(isMobile ? 1 : Math.min(view.devicePixelRatio || 1, 1.25),
      Math.sqrt((isMobile ? 480_000 : 850_000) / (bounds.width * bounds.height)));
    const w = Math.floor(bounds.width * density), h = Math.floor(bounds.height * density);
    interval = 1000 / (isMobile ? 15 : 20);
    if (w === width && h === height) return false;
    width = canvas.width = w;
    height = canvas.height = h;
    if (w && h) {
      imageWidth = Math.max(w, h * 16 / 9) * 1.1;
      imageHeight = imageWidth * 9 / 16;
      shade = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * .55);
      shade.addColorStop(0, '#02092073');
      shade.addColorStop(1, '#02092000');
    }
    sync();
    return true;
  }
  const observer = new view.ResizeObserver(resize);
  observer.observe(canvas);
  coarse.addEventListener('change', resize);
  reduced.addEventListener('change', sync);
  doc.addEventListener('visibilitychange', sync);
  resize();
  const stop = () => {
    view.cancelAnimationFrame(frame);
    observer.disconnect();
    coarse.removeEventListener('change', resize);
    reduced.removeEventListener('change', sync);
    doc.removeEventListener('visibilitychange', sync);
  };
  return Object.assign(stop, { setPaused(next: boolean) {
    if (next === paused) return;
    paused = next;
    if (paused || !resize()) sync();
  } });
}
