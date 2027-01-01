import {
  Pixel,
  bronze,
  gold,
  ice,
  ink,
  light,
  navy,
  ocean,
  pearl,
  sky,
  slate,
  steel,
  white,
  windowLight,
  type Pt,
} from './hd2d/glasswork';
import {
  brass,
  chalk,
  fluted,
  gilt,
  ivory,
  jewel,
  lightwell,
  marble,
  panel,
  pewter,
  rail,
  shadow,
} from './hd2d/facets';
import { curtain, doors, frame, ledge, roof } from './hd2d/quarters';
import { hedge, paintTree } from './hd2d/gardens';
import { rasterScale } from './hd2d/grounds';
import {
  buildingAtImage,
  GRID_COLS,
  gridToPixel,
  pixelToGrid,
  onCampusLand,
  type ForestState,
  type PlannedBuilding,
} from './campus-build-grid';
import type { CampusOverlay } from './hd2d/campus';

export const specs = [
  [0, 0],
  [2, 2],
  [3, 3],
  [4, 3],
  [5, 4],
] as const;
const round = Math.round;
const origin = gridToPixel(0, 0);
const tileWidth = (gridToPixel(1, 0).x - origin.x) * rasterScale;
const tileDepth = (gridToPixel(0, 1).y - origin.y) * rasterScale;

function entrance(s: Pixel, a: number, b: number, w: number, h: number, badge = false) {
  doors(s, a, b, w, h, brass, badge);
  const left = round(a - w / 2);
  for (const u of [left - 3, left + w + 1]) {
    s.rect(u, b - 6, 2, 4, shadow);
    s.rect(u, b - 6, 2, 1, brass);
    s.rect(u, b - 5, 1, 2, gilt, windowLight);
  }
}

// The two glass slopes share a reflection line, cut by the standing seams.
function skylight(s: Pixel, a: number, b: number, r: number, d: number, rise: number, ridge: number) {
  const y = b - d;
  s.rect(a - r, y, 2 * r + 1, d, shadow);
  for (const sign of [-1, 1]) {
    const u = a + sign * ridge,
      v = a + sign * r,
      sunny = sign < 0;
    const strip = (start: number, end: number): Pt[] => [
      [u, y - rise + start],
      [v, y + start],
      [v, y + end],
      [u, y - rise + end],
    ];
    s.poly(strip(0, d), sunny ? 0x68b9e9 : 0x3369ac);
    s.poly(strip(0, round(d * 0.25)), sunny ? 0xd6f6ff : 0x82baf1);
    s.poly(strip(round(d * 0.7), d), sunny ? 0x3c8acc : 0x354883);
    s.line(u, y - rise + 6, v, y + 4, sunny ? white : 0x78c6ef, 2);
    for (let i = 5; i < r - ridge - 2; i += 5) {
      const level = y - rise + round((i * rise) / (r - ridge));
      s.rect(u + sign * i, level, 1, d, sunny ? ivory : 0x91b8e1);
    }
    s.line(u, y - rise, v, y, ivory);
    s.line(u, b - rise, v, b, navy, 3);
    s.line(u, b - rise, v, b, brass);
    s.line(u, b - rise - 1, v, b - 1, sunny ? white : marble);
    s.rect(v, y, 1, d, sunny ? ivory : pewter);
  }
  s.rect(a - ridge, y - rise, ridge * 2 + 1, d, ivory);
  if (ridge > 2) {
    lightwell(s, a - ridge + 1, y - rise + 1, 2 * ridge - 2, d - 3, ice);
  }
  s.rect(a - ridge, b - rise, ridge * 2 + 1, 1, gilt);
}

function pavilion(s: Pixel, x: number, b: number, w: number, d: number) {
  const a = x + w / 2,
    t = b - 16;
  curtain(s, x, b, w, 16, 2, 'glass', brass);
  skylight(s, a, t, w / 2, d, 9, 1);
  ledge(s, x, t, w, brass);
  s.badge(a, t - 4, 4);
  for (const i of [x, x + w - 4]) fluted(s, i, t, 4, 16);
  entrance(s, a, b - 1, 12, 11);
  const y = t - d - 15;
  s.rect(a - 1, y, 2, 15, ink);
  s.rect(a, y, 1, 15, steel);
  s.rect(a - 2, y + 14, 5, 2, brass);
  s.poly(
    [
      [a + 1, y],
      [a + 14, y + 2],
      [a + 10, y + 5],
      [a + 14, y + 9],
      [a + 1, y + 7],
    ],
    0xab2739,
  );
  s.poly(
    [
      [a + 1, y + 1],
      [a + 12, y + 2],
      [a + 8, y + 5],
      [a + 10, y + 7],
      [a + 1, y + 6],
    ],
    0xff6155,
  );
  s.rect(a + 4, y + 2, 1, 4, gilt);
  s.rect(a + 3, y + 3, 3, 1, white);
  s.rect(a - 1, y - 1, 3, 2, gold, light);
}

function rotunda(s: Pixel, x: number, b: number, w: number, d: number) {
  const a = x + w / 2,
    r = w / 2,
    y = b - Math.floor(d / 2);
  const e = Math.max(10, Math.floor(d / 2) - 1);
  for (let k = 0; k <= 15; k++) s.oval(a, y - k, r - 1, e, k < 2 ? slate : k < 4 ? chalk : k === 15 ? pearl : navy);
  for (let j = 0; j < 10; j++) {
    const l = (Math.PI * j) / 10,
      h = (Math.PI * (j + 1)) / 10;
    const u = round(a + Math.cos(h) * (r - 2)),
      v = round(a + Math.cos(l) * (r - 2));
    const bottom = round(y + e * Math.sin((l + h) / 2)) - 3;
    if (v - u >= 3) panel(s, u, bottom - 11, v - u + 1, 11, 1, 1, u < a ? sky : ocean);
    s.rect(u, bottom - 12, 1, 12, u < a ? ivory : marble);
    s.dot(u, bottom - 1, gold, light);
  }
  s.oval(a, y - 15, r, e, navy);
  s.oval(a, y - 16, r, e, gilt, brass);
  s.oval(a, y - 17, r - 1, e, ivory);
  s.oval(a, y - 17, r - 3, e - 2, pearl);
  const mid = y - 18,
    radius = r - 6,
    rise = 23,
    rim = e - 2;
  const colors = [0x302f65, 0x25487f, 0x2c69ad, 0x398dc9, 0x69c8ed, 0xa3edf9, 0xedfdff];
  for (let u = -radius; u <= radius; u++) {
    const ratio = u / radius,
      k = Math.sqrt(1 - ratio * ratio),
      foot = round(rim * k);
    for (let v = -round(rise * k); v <= foot; v++) {
      const streak = u + round(v * 0.6) + 15;
      const shine = Math.abs(streak) < 2 ? 2 : streak === 4 ? 1 : 0;
      const band = round(4.5 - 4.2 * (ratio + 0.38) ** 2 - 3.5 * (v / rise + 0.55) ** 2);
      const lit = v > foot - 4 && (u + radius) % 7 < 2;
      s.dot(a + u, mid + v, colors[Math.max(0, Math.min(6, band + shine))], lit ? windowLight : 0);
    }
  }
  const point = (t: number, v: number): Pt => [
    a + Math.cos(t) * radius * Math.sin(v),
    mid - rise * Math.cos(v) + Math.sin(t) * rim * Math.sin(v),
  ];
  for (let i = 0; i <= 6; i++) {
    s.lineStrip(
      Array.from({ length: 14 }, (_, j) => point((i * Math.PI) / 6, (j * Math.PI) / 26)),
      i < 3 ? 0x8ab6df : ivory,
    );
  }
  for (const j of [1, 2, 3])
    s.lineStrip(
      Array.from({ length: 33 }, (_, i) => point((Math.PI * i) / 32, (Math.PI * j) / 6)),
      j === 3 ? gilt : 0x9bd8ef,
      1,
      j === 3 ? 0x976328 : 0,
    );
  const cap = mid - rise;
  s.oval(a, cap, 6, 3, navy);
  s.oval(a, cap - 1, 6, 3, bronze);
  s.oval(a, cap - 2, 6, 2, gilt);
  s.oval(a, cap - 3, 4, 2, ivory);
  s.oval(a, cap - 3, 3, 1, ocean);
  s.rect(a - 1, cap - 6, 2, 3, ice, ice);
  for (const u of [x + 5, x + w - 12]) hedge(s, u, b - 4, 7, 2, u, gilt);
  entrance(s, a, b - 2, 14, 11);
}

function terrace(s: Pixel, x: number, b: number, w: number, d: number) {
  const t = b - 26,
    a = x + w / 2;
  curtain(s, x, b, w, 26, 3, 'gallery', brass);
  roof(s, x, t, w, d, 'fern', 17);
  s.rect(a - 13, t - 16, 28, 12, shadow);
  panel(s, a - 11, t - 16, 22, 9, 3, 1, sky);
  s.rect(a - 12, t - 7, 24, 1, gilt);
  lightwell(s, a - 14, t - d - 4, 28, d - 11, ice);
  paintTree(s, { x: x + w - 15, y: t - 13, size: 16, kind: 3, variant: 1, elevation: 0 });
  for (const u of [x, x + w - 6]) fluted(s, u, t - 1, 6, 27);
  for (const u of [x + 9, x + w - 22]) rail(s, u, b - 15, 13, 5);
  entrance(s, a, b - 1, 19, 14, true);
}

function hall(s: Pixel, x: number, b: number, w: number, d: number) {
  const a = x + w / 2,
    t = b - 18,
    upper = t - 29;
  curtain(s, x, b, w, 18, 2, 'glass', brass);
  frame(s, x, t - d, w, d, marble, ivory);
  for (const l of [x + 3, x + w - 23]) {
    const y = t - d - 7;
    s.rect(l + 2, t - 12, 21, 9, pewter);
    panel(s, l + 1, t - 15, 18, 9, 3, 1, ocean);
    frame(s, l, y, 20, d - 8, 0x80a660, ivory);
    for (const v of [y + 5, t - 21]) hedge(s, l + 3, v, 14, 3, l + v, 0xff8ab1);
    lightwell(s, l + 3, y + 10, 14, 12, ice);
    rail(s, l, t - 6, 20, 4);
  }
  ledge(s, x, t, w);
  panel(s, a - 22, upper, 44, 23, 5, 3, ocean);
  skylight(s, a, upper, 24, d - 14, 10, 7);
  ledge(s, a - 23, upper, 46, brass);
  panel(s, a - 10, upper + 2, 20, 21, 3, 2, sky);
  for (const sign of [-1, 1]) {
    fluted(s, a + sign * 20 - 3, upper - 5, 6, 28);
    fluted(s, a + sign * 40 - 3, t - 1, 6, 19);
    s.rect(a + sign * 12 - 1, upper + 1, 3, 22, ivory);
    s.rect(a + sign * 12, upper + 4, 1, 17, brass);
    s.line(a + sign * 16, upper + 4, a + sign * 5, upper - 1, ivory, 2);
    s.line(a + sign * 16, upper + 5, a + sign * 5, upper, brass);
  }
  jewel(s, a, upper - 1, 6, 9);
  entrance(s, a, b - 1, 24, 15);
}
const painters = [pavilion, rotunda, terrace, hall];

function sprite(doc: Document, index: number) {
  const [cols, rows] = specs[index],
    width = round(tileWidth * cols),
    depth = round(tileDepth * rows);
  const h = [0, 34, 44, 33, 58][index];
  const w = width - 6,
    height = depth + h;
  const raw = new Pixel(width, height);
  const front = height - 6;
  painters[index - 1](raw, 3, front, w, depth - 8);
  const plate = new Pixel(width, height);
  plate.stamp(raw, 0, 0, ink);
  function raster(color: Uint32Array) {
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d')!,
      buf = c.createImageData(width, height);
    for (let i = 0; i < color.length; i++) {
      const key = color[i];
      if (!key) continue;
      const j = i * 4;
      buf.data[j] = key >> 16;
      buf.data[j + 1] = (key >> 8) & 255;
      buf.data[j + 2] = key & 255;
      buf.data[j + 3] = 255;
    }
    c.putImageData(buf, 0, 0);
    return canvas;
  }
  const base = raster(plate.color);
  return { base, lighting: raster(plate.glow), width, height, depth, mask: plate.color, url: base.toDataURL() };
}

const sheets = new WeakMap<Document, ReturnType<typeof sprite>[]>();
export function blueprintSheets(doc: Document) {
  let prints = sheets.get(doc);
  if (!prints) {
    prints = painters.map((_, i) => sprite(doc, i + 1));
    sheets.set(doc, prints);
  }
  return prints;
}
export function projectBuilding(p: PlannedBuilding, prints: ReturnType<typeof blueprintSheets>) {
  const { base, lighting, width, height, depth, mask, url } = prints[p.cols - 2];
  const { x, y } = gridToPixel(p.col, p.row + p.rows);
  const left = round(x * rasterScale),
    bottom = round(y * rasterScale),
    top = bottom - height;
  const ink: CampusOverlay = { x: left, y: top, base, lighting, depth };
  return {
    ...p,
    ink,
    mask,
    url,
    x: left / rasterScale,
    y: top / rasterScale,
    width: width / rasterScale,
    height: height / rasterScale,
  };
}
type Print = ReturnType<typeof projectBuilding>;
// Trees in front of a new wall still cover it. Use that cutout in both the image and the hit mask.
export function behindTrees(print: Print, forest: ForestState) {
  const { base, lighting, x, y } = print.ink;
  const bottom = y + base.height;
  const cover: number[] = [];
  for (let j = 0; j < base.height; j++)
    for (let i = 0; i < base.width; i++) {
      const pixel = j * base.width + i;
      if (!print.mask[pixel]) continue;
      const tree = forest.index.pick((x + i + 0.5) / rasterScale, (y + j + 0.5) / rasterScale, forest.removed);
      if (tree && tree.y >= bottom) cover.push(pixel);
    }
  if (!cover.length) return print;
  const mask = print.mask.slice();
  for (const k of cover) mask[k] = 0;
  function clip(source: HTMLCanvasElement) {
    const canvas = source.ownerDocument.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const c = canvas.getContext('2d')!;
    c.drawImage(source, 0, 0);
    for (const k of cover) c.clearRect(k % source.width, Math.floor(k / source.width), 1, 1);
    return canvas;
  }
  return { ...print, mask, ink: { ...print.ink, base: clip(base), lighting: clip(lighting) } };
}
export function hitsPrint(p: Print, x: number, y: number) {
  const u = Math.floor((x - p.x) * rasterScale),
    v = Math.floor((y - p.y) * rasterScale);
  const { width, height } = p.ink.base;
  return u >= 0 && v >= 0 && u < width && v < height && !!p.mask[v * width + u];
}

// Both cameras have the same front view. Test the topmost opaque ink before the ground underneath it.
export function pickPrint(x: number, y: number, symbols: readonly Print[]) {
  const pos = pixelToGrid(x, y);
  const col = Math.floor(pos.col),
    row = Math.floor(pos.row);
  for (let i = symbols.length - 1; i >= 0; i--) {
    const q = symbols[i];
    if (hitsPrint(q, x, y)) return { col: q.col, row: q.row, onLand: true };
  }
  const facade = buildingAtImage(x, y);
  if (facade && !facade.cells.includes(row * GRID_COLS + col)) {
    const key = facade.cells[Math.floor(facade.cells.length / 2)];
    return { col: key % GRID_COLS, row: Math.floor(key / GRID_COLS), onLand: true };
  }
  return { col, row, onLand: onCampusLand(x, y) };
}
