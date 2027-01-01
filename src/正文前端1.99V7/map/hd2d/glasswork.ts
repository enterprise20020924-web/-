import { grounds, rasterScale } from './grounds';
export const lottery = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export type Pt = [number, number];
export type Brush = CanvasRenderingContext2D;
export type Plot = { id: number; footprint: Pt[]; rise: number };
export const tau = Math.PI * 2,
  pi = Math.PI;
const round = Math.round;
export const W = grounds.width * rasterScale,
  H = grounds.height * rasterScale;
export const skyLine = 2326 * rasterScale;
// East and north are grid metres; roofs share the ground projection of their walls.
export const groundScale = 1.14,
  heightScale = 1.64;
export const at = (east: number, north: number, z = 0): Pt => [
  round(W / 2 + east * 2),
  round(skyLine - north * groundScale - z * heightScale),
];
export const ground = (x: number, y: number): Pt => [x / rasterScale, y / rasterScale];
export const ellipse = (x: number, y: number, rx: number, ry: number, n = 40, start = 0, sweep = tau): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (i * sweep) / n;
    return [round(x + rx * Math.cos(a)), round(y + ry * Math.sin(a))];
  });

export const ink = 0x102341,
  deep = 0x182f50,
  navy = 0x28476d,
  dusk = 0x3e618b,
  slate = 0x507da2,
  steel = 0x7599b3,
  silver = 0x9ebcca,
  pearl = 0xc5dbe0,
  stone = 0xf4e0b4,
  snow = 0xfffbe1,
  white = 0xffffff,
  cream = 0xffefc5,
  sand = 0xd0ab78,
  cedar = 0x764138,
  copper = 0xa6532d,
  bronze = 0xd27b35,
  gold = 0xffb636,
  sun = 0xffde6d,
  ocean = 0x1166ae,
  azure = 0x1a91d6,
  sky = 0x53c3ef,
  ice = 0x92eff8,
  lagoon = 0x239baa,
  pool = 0x40d1d1,
  red = 0xe83e39,
  rose = 0xff7872,
  blush = 0xffcac2,
  green = 0x256258,
  lime = 0x89bc42,
  light = 0xffcc62,
  windowLight = 0xffe1a0,
  neon = 0x5be4ff;

export function shade(color: number, k: number) {
  return (
    (Math.min(255, round((color >> 16) * k)) << 16) |
    (Math.min(255, round(((color >> 8) & 255) * k)) << 8) |
    Math.min(255, round((color & 255) * k))
  );
}
export function blend(c: number, b: number, t: number) {
  return (
    (round((c >> 16) * (1 - t) + (b >> 16) * t) << 16) |
    (round(((c >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t) << 8) |
    round((c & 255) * (1 - t) + (b & 255) * t)
  );
}

// An indexed colour is painted at an integer texel. Zero is a hole, including on the lamp plate.
export class Pixel {
  readonly color: Uint32Array;
  readonly glow: Uint32Array;
  // Survey passes record the last opaque non-tree stroke at each pixel.
  cover?: Uint16Array;
  rank = 0;
  constructor(
    public readonly width: number,
    public readonly height: number,
  ) {
    this.color = new Uint32Array(width * height);
    this.glow = new Uint32Array(width * height);
  }
  dot(x: number, y: number, c: number, l = 0) {
    x = round(x);
    y = round(y);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const i = y * this.width + x;
    this.color[i] = c;
    this.glow[i] = l;
    if (this.cover) this.cover[i] = this.rank;
  }
  rect(x: number, y: number, w: number, h: number, c: number, l = 0) {
    const b = Math.min(this.height, round(y + h)),
      r = Math.min(this.width, round(x + w));
    x = Math.max(0, round(x));
    y = Math.max(0, round(y));
    if (x >= r) return;
    for (let v = y; v < b; v++) {
      const j = v * this.width;
      this.color.fill(c, j + x, j + r);
      this.glow.fill(l, j + x, j + r);
      if (this.cover) this.cover.fill(this.rank, j + x, j + r);
    }
  }
  oval(x: number, y: number, rx: number, ry: number, c: number, l = 0) {
    const d = Math.max(1, round(ry));
    for (let i = -d; i <= d; i++) {
      const span = round(rx * Math.sqrt(1 - (i / (d + 0.28)) ** 2));
      this.rect(x - span, y + i, 2 * span + 1, 1, c, l);
    }
  }
  line(x: number, y: number, u: number, v: number, c: number, w = 1, l = 0) {
    x = round(x);
    y = round(y);
    u = round(u);
    v = round(v);
    const dx = Math.abs(u - x),
      dy = -Math.abs(v - y),
      sx = x < u ? 1 : -1,
      sy = y < v ? 1 : -1;
    let err = dx + dy;
    const half = Math.floor(w / 2);
    for (;;) {
      if (w === 1) this.dot(x, y, c, l);
      else this.rect(x - half, y - half, w, w, c, l);
      if (x === u && y === v) break;
      const e = err * 2;
      if (e >= dy) {
        err += dy;
        x += sx;
      }
      if (e <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  lineStrip(pts: Pt[], c: number, w = 1, l = 0) {
    for (let j = 1; j < pts.length; j++) this.line(...pts[j - 1], ...pts[j], c, w, l);
  }
  poly(pts: Pt[], c: number, l = 0) {
    let low = this.height,
      high = 0;
    for (const [, y] of pts) {
      low = Math.min(y, low);
      high = Math.max(y, high);
    }
    const xs: number[] = [];
    for (let y = Math.max(0, Math.ceil(low)); y < Math.min(high, this.height); y++) {
      xs.length = 0;
      let [a, b] = pts[pts.length - 1];
      for (const [x, v] of pts) {
        if (y >= v !== y >= b) xs.push(round(a + ((y - b) * (x - a)) / (v - b)));
        a = x;
        b = v;
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i += 2) this.rect(xs[i], y, xs[i + 1] - xs[i] + 1, 1, c, l);
    }
  }
  // The dark key line is the outer contour of the complete sprite, never an outline around each component.
  stamp(s: Pixel, x: number, y: number, edge = 0) {
    x = round(x);
    y = round(y);
    const w = s.width;
    for (let b = Math.max(-y, 0); b < Math.min(this.height - y, s.height); b++) {
      const row = (b + y) * this.width + x;
      for (let a = Math.max(-x, 0); a < Math.min(this.width - x, w); a++) {
        const i = b * w + a,
          j = row + a,
          c = s.color[i];
        if (c) {
          this.color[j] = c;
          this.glow[j] = s.glow[i];
          if (this.cover) this.cover[j] = this.rank;
        } else if (edge && (s.color[i + 1] || s.color[i - 1] || s.color[i + w] || s.color[i - w])) {
          this.color[j] = edge;
          this.glow[j] = 0;
          if (this.cover) this.cover[j] = this.rank;
        }
      }
    }
  }
  shade(x: number, y: number, rx: number, ry: number, opacity = 0.45) {
    x = round(x);
    y = round(y);
    ry = round(ry);
    for (let v = -ry; v <= ry; v++) {
      if (y + v < 0 || y + v >= this.height) continue;
      const r = round(rx * Math.sqrt(1 - (v / (ry + 0.5)) ** 2));
      for (let u = Math.max(x - r, 0); u <= Math.min(x + r, this.width - 1); u++) {
        const i = (y + v) * this.width + u;
        this.color[i] = blend(this.color[i], 0x122445, opacity);
      }
    }
  }
  badge(x: number, y: number, r: number) {
    for (const [s, c] of [
      [1, navy],
      [0.87, gold],
      [0.66, cream],
      [0.54, ocean],
      [0.31, sky],
      [0.18, white],
    ]) {
      const d = round(s * r);
      this.poly(
        [
          [x - d, y],
          [x, y - d],
          [x + d, y],
          [x, y + d + 1],
        ],
        c,
        c === gold ? light : 0,
      );
    }
  }
}
export type Builder = (s: Pixel, x: number, y: number, w: number, d: number, h: number) => void;
export type Plant = { x: number; y: number; size: number; kind: number; variant: number; elevation: number };
export class Plate extends Pixel {
  readonly plots: Plot[] = [];
  readonly lamps: Pt[] = [];
  readonly rand = lottery(75122);
  private order: { y: number; draw: () => void }[] = [];
  private shadows: (() => void)[] = [];
  constructor() {
    super(W, H);
  }
  place(y: number, draw: () => void) {
    this.order.push({ y, draw });
  }
  plant(tree: Plant, draw: () => void) {
    this.place(tree.y, draw);
  }
  block(
    id: number,
    east: number,
    north: number,
    w: number,
    d: number,
    h: number,
    paint: Builder,
    z = 0,
    shadow = true,
  ) {
    const [x, y] = at(east, north, z);
    const span = round(w * 2),
      depth = round(d * groundScale),
      rise = round(h * heightScale);
    const l = x - Math.floor(span / 2),
      b = y + Math.ceil(depth / 2);
    const base = [ground(l, b - depth), ground(l + span, b - depth), ground(l + span, b), ground(l, b)];
    if (id) this.plots.push({ id, footprint: base, rise: rise / rasterScale });
    if (shadow)
      this.shadows.push(() => {
        const wall = id === 16 && rise > 200 ? 75 : rise;
        const dx = round(wall * 0.44),
          dy = round(wall * 0.23);
        for (let j = b - depth + 3; j <= b + dy; j++) {
          if (j < 0 || j >= H) continue;
          const distance = j - b;
          const start = distance < 0 ? l : l + round((dx * distance) / (dy + 1));
          const end = l + span + round(dx * Math.min(1, (depth + distance) / (dy + 1)));
          for (let i = Math.max(0, start); i < Math.min(end, W); i++) {
            const pos = j * W + i;
            this.color[pos] = blend(this.color[pos], 0x152348, 0.38);
          }
        }
        this.shade(x, b, span * 0.59, 5, 0.3);
      });
    this.place(b, () => {
      const pad = 24;
      const tile = new Pixel(span + 2 * pad, depth + rise + pad * 2);
      paint(tile, pad, pad + rise + depth, span, depth, rise);
      this.stamp(tile, l - pad, b - rise - depth - pad, 0x142947);
    });
  }
  *paint() {
    for (const apply of this.shadows) apply();
    this.order.sort((a, b) => a.y - b.y);
    for (const section of this.order) {
      section.draw();
      yield;
    }
    this.order.length = 0;
    this.shadows.length = 0;
  }
  lamp(x: number, y: number, h = 10) {
    this.place(y, () => {
      this.rect(x - 2, y - 2, 5, 3, navy);
      this.rect(x - 1, y - h, 2, h, deep);
      this.rect(x - 2, y - h - 4, 4, 5, ink);
      this.rect(x - 1, y - h - 3, 2, 3, sun, windowLight);
      this.rect(x - 2, y - h - 5, 4, 1, gold, light);
      this.dot(x, y - h - 6, bronze);
      this.lamps.push(ground(x, y - h - 1));
    });
  }
}
