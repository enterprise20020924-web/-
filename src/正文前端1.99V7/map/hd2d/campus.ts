import { Plate, W, H, type Pt, type Brush, type Plot } from './glasswork';
import { terrain, feather, lakeAndCliffs } from './terrain';
import { waterfrontCourts } from './terraces';
import { promenade, plazas } from './promenade';
import { academic } from './academic';
import { highlands } from './highlands';
import { mall, viaduct } from './mall';
import { dome } from './dome';
import { eastern } from './eastern';
import { waterfront } from './waterfront';
import { planting } from './planting';
import { streetLife } from './campus-life';
import { grounds } from './grounds';
import type { CampusSchedulePeriod } from '../campus-character-schedule';

const { width, height } = grounds;
export interface CampusScene {
  base: HTMLCanvasElement;
  lighting: HTMLCanvasElement;
  locator: string;
  lamps: Pt[];
  plots: Plot[];
}
export interface CampusOverlay {
  x: number;
  y: number;
  base: HTMLCanvasElement;
  lighting: HTMLCanvasElement;
  depth: number;
}

const landscapes = new WeakMap<Document, WeakRef<CampusScene>>();
export async function createCampusScene(doc: Document, closed: () => boolean) {
  const cached = landscapes.get(doc)?.deref();
  if (cached) return cached;
  const scene = await renderInSlices(doc, closed, paintCampus(doc));
  if (scene) landscapes.set(doc, new WeakRef(scene));
  return scene;
}
export async function renderInSlices<T>(doc: Document, closed: () => boolean, painting: Generator<void, T>) {
  const { scheduler } = globalThis as { scheduler?: { yield?(): Promise<void> } };
  while (!closed()) {
    if (doc.hidden) await new Promise(resolve => doc.defaultView!.requestAnimationFrame(resolve));
    else await (scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0)));
    if (closed()) return;
    const deadline = performance.now() + 6;
    do {
      const step = painting.next();
      if (step.done) return step.value;
    } while (performance.now() < deadline);
  }
  return undefined;
}

// The intro's relief atlas and the live canvas use the same sprite order and projection.
export function* drawCampus(p: Plate) {
  yield* terrain(p);
  waterfrontCourts(p);
  yield;
  yield* promenade(p);
  lakeAndCliffs(p);
  plazas(p);
  yield;
  viaduct(p);
  mall(p);
  yield;
  academic(p);
  yield;
  highlands(p);
  yield;
  dome(p);
  eastern(p);
  yield;
  waterfront(p);
  yield;
  planting(p);
  yield;
  streetLife(p);
  yield;
  yield* p.paint();
}

function* paintCampus(doc: Document): Generator<void, CampusScene> {
  const p = new Plate();
  yield* drawCampus(p);
  const base = yield* raster(doc, p.color);
  const lighting = yield* raster(doc, p.glow);
  const c = base.getContext('2d')!;
  feather(c);

  const thumb = doc.createElement('canvas');
  thumb.width = base.width / 4;
  thumb.height = base.height / 4;
  const b = thumb.getContext('2d')!;
  b.imageSmoothingQuality = 'high';
  b.drawImage(base, 0, 0, thumb.width, thumb.height);
  const locator = doc.createElement('canvas');
  locator.width = 320;
  locator.height = 220;
  const mini = locator.getContext('2d')!;
  mini.filter = 'grayscale(1) contrast(120%)';
  mini.drawImage(thumb, 0, 0, 320, 220);
  mini.filter = 'none';
  mini.globalCompositeOperation = 'multiply';
  mini.fillStyle = '#6dcfff';
  mini.fillRect(0, 0, 320, 220);
  yield;
  return { base, lighting, locator: locator.toDataURL('image/png'), plots: p.plots, lamps: p.lamps };
}

function* raster(doc: Document, src: Uint32Array) {
  const canvas = doc.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!,
    buf = c.createImageData(W, H),
    data = buf.data;
  for (let i = 0; i < src.length; i++) {
    const col = src[i],
      j = i * 4;
    if (col) {
      data[j] = col >> 16;
      data[j + 1] = (col >> 8) & 255;
      data[j + 2] = col & 255;
      data[j + 3] = 255;
    }
    if (i % 262144 === 0) yield;
  }
  c.putImageData(buf, 0, 0);
  return canvas;
}

function bloom(c: Brush, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 1, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function daylight(c: Brush, dusk: boolean) {
  c.globalCompositeOperation = 'source-atop';
  const sky = c.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, dusk ? '#ffdb928a' : '#abceff49');
  sky.addColorStop(0.21, dusk ? '#ffbd7449' : '#fff5ce10');
  sky.addColorStop(0.63, '#fff3ae00');
  sky.addColorStop(1, dusk ? '#45116365' : '#09489529');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, height);
  const rays = c.createLinearGradient(0, 3160, width, 0);
  const tint = dusk ? '#ffc460' : '#fffdd8';
  for (const [pos, alpha] of [
    [0, '00'],
    [0.09, '00'],
    [0.17, '23'],
    [0.178, '08'],
    [0.204, '1a'],
    [0.214, '00'],
    [0.32, '00'],
    [0.369, '29'],
    [0.375, '06'],
    [0.412, '19'],
    [0.42, '00'],
    [0.589, '00'],
    [0.618, '21'],
    [0.622, '04'],
    [0.66, '17'],
    [0.69, '00'],
    [0.81, '0d'],
    [0.826, '20'],
    [0.84, '00'],
  ] as const)
    rays.addColorStop(pos, tint + alpha);
  c.fillStyle = rays;
  c.fillRect(0, 0, width, height);
  bloom(c, 2132, 210, 1771, dusk ? '#ffae4572' : '#ffffda37');
  bloom(c, 3200, 2089, 902, '#fffbc423');
  for (const [x, y] of [
    [3198, 710],
    [1020, 1292],
    [5265, 1532],
    [4256, 1839],
    [1878, 1798],
    [5522, 2534],
    [4954, 638],
    [2208, 3034],
  ])
    bloom(c, x, y, 99, '#fbffff57');
}
function night(c: Brush, evening: boolean, scene: CampusScene, overlays: readonly CampusOverlay[]) {
  function lights() {
    c.drawImage(scene.lighting, 0, 0, width, height);
    if (!overlays.length) return;
    c.save();
    c.scale(width / W, height / H);
    for (const item of overlays) c.drawImage(item.lighting, item.x, item.y);
    c.restore();
  }
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = evening ? '#a538531f' : '#131848a0';
  c.fillRect(0, 0, width, height);
  c.globalCompositeOperation = 'screen';
  if (!evening) {
    // Cool dormitories, pink arcade light across the canal and a violet sports district.
    bloom(c, 4135, 583, 562, '#178de63a');
    bloom(c, 1840, 2110, 549, '#ed358b45');
    bloom(c, 2590, 2320, 340, '#19cdd935');
    bloom(c, 5330, 1705, 641, '#8934dc48');
    bloom(c, 4330, 3170, 384, '#ff734526');
  }
  c.globalAlpha = evening ? 0.52 : 0.91;
  c.filter = evening ? 'blur(5px)' : 'blur(4px) brightness(165%)';
  lights();
  c.filter = 'none';
  for (const [x, y] of scene.lamps) bloom(c, x, y, 41, '#ffa12ac7');
  for (const [x, y] of [
    [3200, 716],
    [3200, 1460],
    [3200, 2296],
    [1015, 1362],
    [2474, 2297],
    [1900, 1632],
    [1900, 2274],
    [5265, 1605],
    [4914, 2695],
    [4116, 1712],
    [4335, 3142],
    [5590, 2583],
    [2245, 3046],
    [3200, 3484],
  ])
    bloom(c, x, y, 258, '#30cfff6d');
  for (const [x, y] of [
    [2995, 3494],
    [3405, 3494],
    [1675, 489],
    [1025, 706],
    [2045, 614],
    [1900, 2400],
    [5265, 2092],
    [5836, 3370],
    [4135, 998],
    [5125, 1040],
  ])
    bloom(c, x, y, 134, '#ffb34cbb');
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = evening ? 0.49 : 0.91;
  lights();
}
export function exposeCampus(
  canvas: HTMLCanvasElement,
  scene: CampusScene,
  phase: CampusSchedulePeriod,
  overlays: readonly CampusOverlay[] = [],
) {
  const c = canvas.getContext('2d')!;
  const scale = canvas.width / width;
  c.save();
  c.imageSmoothingEnabled = canvas.width < W;
  c.imageSmoothingQuality = 'medium';
  c.globalCompositeOperation = 'copy';
  c.filter =
    phase === 'home'
      ? 'brightness(97%) saturate(146%) hue-rotate(9deg)'
      : phase === 'afterSchool'
        ? 'sepia(29%) saturate(135%)'
        : 'saturate(109%) contrast(113%)';
  c.drawImage(scene.base, 0, 0, canvas.width, canvas.height);
  // Placed sprites and their window lights enter the same colour and exposure passes as the campus.
  if (overlays.length) {
    c.save();
    c.globalCompositeOperation = 'source-over';
    c.scale(canvas.width / W, canvas.height / H);
    const tone = c.filter;
    for (const item of overlays) if (!item.depth) c.drawImage(item.base, item.x, item.y);
    c.filter = 'none';
    c.fillStyle = '#1224455c';
    for (const { base, x, y, depth } of overlays) {
      if (!depth) continue;
      const u = x + base.width - 3,
        v = y + base.height - 3;
      const dx = Math.round((base.height - depth) * 0.26);
      c.beginPath();
      c.moveTo(x + 4, v);
      c.lineTo(x + 6, v + 3);
      c.lineTo(u + dx, v + 3);
      c.lineTo(u + dx, v - depth + 7);
      c.lineTo(u, v - depth + 2);
      c.lineTo(x + 4, v - depth + 2);
      c.fill();
    }
    c.filter = tone;
    for (const item of overlays) if (item.depth) c.drawImage(item.base, item.x, item.y);
    c.restore();
  }
  c.filter = 'none';
  c.scale(scale, scale);
  if (phase !== 'home') daylight(c, phase === 'afterSchool');
  if (phase !== 'daytime') night(c, phase === 'afterSchool', scene, overlays);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 1;
  const falloff = c.createRadialGradient(
    width * 0.49,
    height * 0.48,
    height * 0.24,
    width * 0.49,
    height * 0.48,
    width * 0.59,
  );
  falloff.addColorStop(0, '#06184700');
  falloff.addColorStop(0.68, '#06184711');
  falloff.addColorStop(1, '#06184782');
  c.fillStyle = falloff;
  c.fillRect(0, 0, width, height);
  c.restore();
}
