import survey from '../campus-build-survey.json' with { type: 'json' };
import { moorings, shoreLots } from '../hd2d/grounds';
import { cellAt, east as X, north as Z, pixelToGrid } from '../campus-build-grid';
import { Kit, Surface as S, color as c, randomStream, arc, type Point } from './geometry';

const tau = Math.PI * 2,
  sides = [-1, 1];
type Planar = [x: number, z: number];
const toWorld = ([x, y]: number[]): Planar => {
  const p = pixelToGrid(x, y);
  return [p.col, p.row];
};
const rim = survey.land[0].map(toWorld),
  sand = survey.land[1].map(toWorld),
  lake = survey.lake.map(toWorld);
const pave = 0xcbd4df,
  tile = 0xe1ded3,
  wharf = 0x99b6d1,
  asphalt = 0x495f83;

function plate(g: Kit, path: Planar[], y: number, tint: number, kind: S, base?: number, wall = wharf) {
  // Sweep the surveyed coast in horizontal strips. Concave corners and narrow inlets stay open.
  const levels = [...new Set(path.map(p => p[1]))].sort((a, b) => a - b);
  for (let j = 1; j < levels.length; j++) {
    const z = levels[j - 1],
      q = levels[j],
      mid = (z + q) / 2;
    const cuts: Planar[] = [];
    for (let i = 1; i < path.length; i++) {
      const [x, a] = path[i - 1],
        [u, b] = path[i];
      if (a > mid === b > mid) continue;
      const slope = (u - x) / (b - a);
      cuts.push([x + slope * (z - a), x + slope * (q - a)]);
    }
    cuts.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (let i = 0; i < cuts.length; i += 2) {
      const [l, t] = cuts[i],
        [r, b] = cuts[i + 1];
      g.quad([l, y, z], [r, y, z], [b, y, q], [t, y, q], tint, kind);
    }
  }
  if (base !== undefined)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, q] = path[i];
      g.quad([x, y, z], [u, y, q], [u, base, q], [x, base, z], wall);
    }
}
function border(g: Kit, points: Planar[], y: number, width: number, tint: number) {
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [u, v] = points[i];
    g.beam([x, y, z], [u, y, v], width, tint);
  }
}
const pool = (g: Kit, x: number, z: number, w: number, d: number) => {
  g.flat(x, z, w + 0.25, d + 0.25, 0.04, c.arch);
  g.flat(x, z, w + 0.13, d + 0.13, 0.048, c.white);
  g.flat(x, z, w, d, 0.056, c.pool, S.Pool);
};
function crest(g: Kit, x: number, z: number, r: number) {
  g.round(x, z, r, 0.023, 0.017, c.ivory, S.Path, 48);
  g.ring(x, z, r, r, 0.046, 0.066, c.gold, S.Bronze, 48);
  g.ring(x, z, r * 0.83, r * 0.83, 0.046, 0.076, 0xc4994f, S.Bronze, 48);
  for (let i = 0; i < 8; i++) {
    const t = (i * tau) / 8;
    const point = (a: number, b: number) => arc(x, 0.052, z, a * r, a * r, b);
    const apex = point(i % 2 === 0 ? 0.98 : 0.82, t),
      center = point(0, t);
    g.tri(center, point(0.24, t - 0.56), apex, 0xc99a4b, S.Bronze);
    g.tri(center, point(0.24, t + 0.56), apex, 0x5994aa, S.Stone);
  }
}
function lamp(g: Kit, x: number, z: number, y = 0) {
  g.box(x, z, 0.071, 0.071, y, 0.96, c.ink);
  g.box(x, z, 0.154, 0.154, y + 0.87, 0.19, c.light, S.Lamp);
  g.box(x, z, 0.19, 0.19, y + 1.06, 0.074, c.deep);
}
function avenues(g: Kit) {
  const rng = randomStream(77112);
  const roads = survey.streets.map(([axis, line, from, to, width]) => {
    const horizontal = axis === 'E',
      a = +from,
      b = +to,
      t = +line;
    return {
      horizontal,
      line: horizontal ? Z(t) : X(t),
      start: horizontal ? X(a) : Z(b),
      end: horizontal ? X(b) : Z(a),
      w: +width / 10,
    };
  });
  for (const { horizontal, line, start, end, w } of roads) {
    const rect = (u: number, v: number, long: number, wide: number, y: number, color: number) => {
      if (horizontal) g.flat(u, line + v, long, wide, y, color);
      else g.flat(line + v, u, wide, long, y, color);
    };
    const span = end - start,
      center = (end + start) / 2;
    const nodes = roads.filter(
      r =>
        r.horizontal !== horizontal &&
        r.line >= start - 0.1 &&
        r.line <= end + 0.1 &&
        line >= r.start - 0.1 &&
        line <= r.end + 0.1,
    );
    const junction = (u: number) => nodes.some(p => Math.abs(p.line - u) < p.w * 0.5 + 1.42);
    const offset = horizontal ? 0 : 0.003;
    rect(center, 0, span + 0.96, w + 0.54, 0.029 + offset, c.silver);
    rect(center, 0, span + 0.86, w + 0.18, 0.034 + offset, c.ivory);
    rect(center, 0, span + 0.83, w, 0.04 + offset, asphalt);
    for (const k of sides) rect(center, (w / 2 - 0.074) * k, span, 0.044, 0.046 + offset, 0xd9e1e6);
    for (let t = start + 0.59; t < end; t += 0.882) if (!junction(t)) rect(t, 0, 0.45, 0.041, 0.05, c.light);
    for (const p of nodes) {
      rect(p.line, 0, p.w + 0.07, w + 0.045, 0.053 + offset, asphalt);
      for (const k of sides) {
        const u = p.line + k * (p.w * 0.5 + 0.39);
        if (u < start || u > end) continue;
        for (let j = -3; j <= 3; j++) rect(u, w * j * 0.124, 0.398, w * 0.065, 0.059, c.white);
        rect(u + 0.325 * k, 0, 0.073, w * 0.87, 0.06, c.white);
      }
    }
    for (const k of sides)
      for (let j = 0; j < span / 1.83; j += 3) {
        const u = start + 0.61 + j * 1.83,
          v = line + k * (w * 0.5 + 0.7);
        const x = horizontal ? u : v,
          z = horizontal ? v : u;
        if (junction(u) || Math.abs(x - 64) < 5.26 || cellAt(Math.floor(x), Math.floor(z)).kind === 'building')
          continue;
        lamp(g, x, z);
      }
    for (let u = start + 4.76; u < end - 2; u += 4 + 10 * rng()) {
      if (junction(u) || (Math.abs(u - 64) < 4 && horizontal)) continue;
      const bus = rng() < 0.17,
        body = bus ? 1.029 : 0.62,
        paint = [c.white, c.red, c.ink, c.gold, c.surf, c.silver][Math.floor(rng() * 6)];
      const v = line + (rng() > 0.5 ? 0.25 : -0.25) * w;
      const x = horizontal ? u : v,
        z = horizontal ? v : u;
      g.box(x, z, horizontal ? body : 0.3, horizontal ? 0.3 : body, 0.07, 0.121, paint);
      g.box(x, z, horizontal ? body * 0.68 : 0.278, horizontal ? 0.278 : body * 0.68, 0.19, 0.097, c.deep);
      g.flat(x, z, horizontal ? body * 0.47 : 0.21, horizontal ? 0.21 : body * 0.47, 0.291, paint);
    }
  }
}
function walk(g: Kit, x: number, z: number, w: number, d: number, y = 1.46) {
  g.box(x, z, w, d, y, 0.115, c.silver);
  g.box(x, z, w - 0.021, d - 0.015, y + 0.112, 0.487, 0x409ec2, S.Glass);
  g.box(x, z, w, d, y + 0.597, 0.097, c.white);
  const n = Math.ceil(Math.max(w, d) / 0.64);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    g.box(
      x + (w > d ? t * w : 0),
      z + (d > w ? t * d : 0),
      w > d ? 0.053 : w + 0.02,
      d > w ? 0.053 : d + 0.02,
      y + 0.118,
      0.54,
      c.alabaster,
    );
  }
}
function courtyards(g: Kit) {
  for (const [w, s, e, n] of shoreLots) {
    const x = X((w + e) / 2),
      z = Z((s + n) / 2);
    const length = X(e) - X(w),
      width = Z(s) - Z(n);
    g.flat(x, z, length - 0.2, width, 0.022, c.ivory);
    g.flat(x, z, length - 0.36, width - 0.18, 0.026, s < 0 ? 0xc4d3d1 : tile, S.Path);
    crest(g, x, z, s < 0 ? 3 : 1.1);
    if (s < 0)
      for (const side of sides) {
        crest(g, x + side * 13, z, 1.3);
        g.flat(x + side * 8, z, 0.12, width, 0.031, c.ivory);
      }
  }
  g.flat(64, 89.55, 10.52, 69, 0.022, tile, S.Path);
  g.flat(64, 82.6, 19.98, 16.73, 0.025, 0xe0e5e8, S.Path);
  g.flat(20, 81.4, 22.1, 34.71, 0.022, tile, S.Path);
  g.flat(20.1, 54.7, 21.89, 14.1, 0.023, tile, S.Path);
  g.flat(38, 71.63, 10.25, 54.27, 0.022, 0xe0b381, S.Path);
  g.flat(38, 91.27, 8.55, 11.89, 0.027, 0xffddad, S.Path);
  g.flat(82.18, 58.19, 12.73, 34.29, 0.021, 0xebd9ba, S.Path);
  g.flat(82.13, 95.26, 11.97, 10.37, 0.022, 0xeed6b9, S.Path);
  g.flat(86.2, 113.48, 19.43, 14.35, 0.021, 0xe8d6bc, S.Path);
  g.flat(82.7, 28.52, 13.67, 20.45, 0.021, tile, S.Path);
  g.flat(103.94, 29.36, 21.32, 18.55, 0.021, tile, S.Path);
  g.round(105.3, 65.1, 11.77, 0.026, 0.013, 0x9aaec3, S.Path, 56);
  g.ring(105.3, 65.1, 11.44, 11.44, 0.045, 0.11, c.ivory, S.Path, 56);
  crest(g, 64, 81, 5.97);
  crest(g, 38, 89.43, 1.87);
  crest(g, 80.4, 61.46, 2.65);
  crest(g, 82.7, 35.79, 2.28);
  crest(g, 102.47, 36.3, 1.91);
  crest(g, 20.23, 62.5, 1.13);
  for (const k of sides) {
    for (const v of [63.86, 67.71, 71.59, 90.52, 94.38, 98.26, 105.9, 109.75, 113.59, 117.39]) {
      pool(g, 64 + 2.41 * k, v, 1.01, 2.66);
      g.round(64 + 2.41 * k, v, 0.21, 0.061, 0.18, c.wave, S.Pool, 8, 0.059);
      g.box(64 + 3.54 * k, v, 0.67, 2.38, 0.04, 0.29, 0x63a356, S.Lawn);
      lamp(g, 64 + 1.48 * k, v + 1.29);
    }
    pool(g, 64 + 2.86 * k, 128.11, 2.23, 4.2);
    for (const v of [84.21, 87.78]) {
      pool(g, 20 + k * 3.64, v, 1.2, 2.49);
      g.flat(20, v, 2.47, 2.8, 0.03, 0x81bd43, S.Lawn);
      g.box(20 + k * 2.22, v, 0.41, 2.59, 0.03, 0.24, 0x4a9e61, S.Lawn);
    }
    walk(g, 20 + k * 5.04, 78.9, 2.84, 0.64);
    walk(g, 20 + k * 7.7, 74.3, 0.7, 4.6);
    walk(g, 20 + k * 7.7, 89, 0.71, 3.56);
    walk(g, 20 + k * 3.6, 108.5, 1.98, 0.51, 1.07);
    walk(g, 20.3 + k * 6.48, 54.1, 2.26, 0.81, 1.01);
    walk(g, 82.7, 25.4 + k * 1.86, 2.96, 0.73, 3.29);
    walk(g, 56.4 + (k > 0 ? 15.2 : 0), 103.25, 0.71, 7.81, 1.37);
    walk(g, 105.3 + k * 6.67, 51.64, 0.54, 12.78, 1.12);
  }
  walk(g, 38.11, 111.74, 1.27, 0.57, 0.72);
}
function waterway(g: Kit) {
  plate(g, lake, 0.034, 0x208eb8, S.Canal);
  border(g, lake, 0.064, 0.432, c.ivory);
  border(g, lake, 0.28, 0.12, 0xb9e9d7);
  for (const [x, z, r] of [
    [48.76, 54.85, 1.21],
    [48.71, 67.99, 1.6],
    [47.76, 87.82, 1.22],
  ]) {
    g.round(x, z, r, 0.036, 0.12, c.ivory, S.Path, 20);
    g.round(x, z, r - 0.096, 0.154, 0.21, 0x74b94c, S.Lawn, 20, r - 0.22);
  }
  g.box(48.63, 80, 12.1, 1.36, 0.13, 0.193, 0xca9060);
  for (const k of sides) {
    g.box(48.63, 80 + k * 0.651, 12.1, 0.053, 0.517, 0.069, c.gold);
    for (let j = 0; j < 13; j++) g.box(42.72 + j * 0.986, 80 + k * 0.65, 0.106, 0.096, 0.043, 0.54, c.ink);
  }
  g.box(49.9, 76.17, 0.74, 7.48, 0.06, 0.13, 0xc89562);
  g.round(49.9, 71.9, 1.37, 0.036, 0.137, 0xa77653, S.Path, 8);
  for (let j = 0; j < 11; j++) g.flat(49.9, 72.98 + 0.592 * j, 0.744, 0.066, 0.195, 0xf1cf97);
  g.box(48.5, 44.27, 1.01, 3.97, 0.04, 0.46, c.silver);
  g.flat(48.5, 44.27, 0.77, 3.88, 0.519, c.pool, S.Pool);
}

function hillside(g: Kit) {
  // Retaining walls follow the four levels of the illustrated shrine path.
  const levels = [
    [
      1.35,
      0x719c4c,
      [
        [11, 38],
        [10, 32],
        [13, 27],
        [22, 21],
        [30, 16],
        [43, 18],
        [50, 23],
        [51, 31],
        [47, 38],
      ],
    ],
    [
      3.1,
      0x84ae52,
      [
        [14, 34],
        [15, 28],
        [20, 24],
        [29, 19],
        [41, 20],
        [48.7, 23.7],
        [48.6, 31.3],
        [42, 34.3],
        [31, 34.6],
      ],
    ],
    [
      4.8,
      0x8ab457,
      [
        [25, 31],
        [23.5, 25],
        [29, 19.2],
        [41, 20.5],
        [45.7, 25.8],
        [45.3, 30.8],
        [36, 31.25],
      ],
    ],
    [
      6.5,
      0x95be67,
      [
        [28.2, 27.9],
        [27.4, 24],
        [29, 20],
        [37, 19.91],
        [39.1, 23],
        [38.11, 27.63],
        [35, 28.13],
      ],
    ],
  ] as const;
  let prior = 0;
  for (const [y, tint, outline] of levels) {
    const polygon: Planar[] = [];
    for (let i = 0; i < outline.length; i++) {
      const [x, z] = outline[i],
        [u, v] = outline[(i + 1) % outline.length];
      for (const t of [0.18, 0.82]) polygon.push([x + (u - x) * t, z + (v - z) * t]);
    }
    polygon.push(polygon[0]);
    plate(g, polygon, y, tint, S.Lawn, prior, 0x8a8c66);
    border(g, polygon, y - 0.097, 0.22, 0xa1b473);
    prior = y;
  }
  for (const [x, z, y, r] of [
    [20.44, 31.58, 3.1, 1.68],
    [18.41, 31.38, 3.1, 0.84],
    [22.18, 31.81, 3.1, 0.66],
  ]) {
    g.round(x, z, r + 0.14, y, 0.089, c.zinc, S.Stone, 16);
    g.round(x, z, r, y + 0.078, 0.055, c.pool, S.Pool, 16);
  }
  for (let j = 0; j < 43; j++) {
    const z = 38.97 - j * 0.255,
      top = Math.min(6.52, (j + 1) * 0.166);
    g.box(33.5, z, 2.15, 0.266, 0, top, 0xb59b73);
    g.flat(33.5, z + 0.065, 2.15, 0.097, top + 0.011, c.ivory);
    if (j % 6 === 1) for (const k of sides) lamp(g, 33.5 + 1.21 * k, z, top);
  }
  for (const [z, y] of [
    [37.85, 0.97],
    [30.08, 5.99],
  ]) {
    for (const k of sides) {
      g.box(33.5 + k * 0.939, z, 0.175, 0.175, y, 1.74, 0xc3372e);
      g.box(33.5 + k * 0.939, z, 0.237, 0.23, y, 0.317, c.ink);
    }
    g.box(33.5, z, 2.5, 0.113, y + 1.25, 0.121, 0xda4a30);
    g.box(33.5, z, 3, 0.241, y + 1.68, 0.153, 0xda4a30);
    g.box(33.5, z, 3.12, 0.277, y + 1.84, 0.089, c.deep);
  }
  const brook: Point[] = [
    [45.2, 4.97, 24],
    [45.84, 4.9, 27],
    [46.1, 3.32, 28.6],
    [46.78, 3.28, 30.5],
    [48.48, 1.57, 33.24],
    [48.4, 1.57, 36.22],
    [49.2, 0.22, 38],
    [48.49, 0.132, 39.6],
  ];
  for (let j = 1; j < brook.length; j++) g.beam(brook[j - 1], brook[j], 0.42, c.pool, S.Pool);
}
function balustrade(g: Kit) {
  for (let i = 1; i < rim.length; i++) {
    const [x, z] = rim[i - 1],
      [u, v] = rim[i];
    const length = Math.hypot(u - x, v - z);
    if (!length) continue;
    for (let t = 0; t < length; t += 1.17) {
      const p = x + ((u - x) * t) / length,
        q = z + ((v - z) * t) / length;
      if (Math.abs(p - 64) < 2.21 && q > 136.5) continue;
      g.box(p, q, 0.219, 0.21, 0.037, 0.39, c.white);
      if (i % 11 === 0 && t === 0) g.box(p, q, 0.231, 0.222, 0.423, 0.063, c.light, S.Lamp);
    }
  }
}
function beach(g: Kit) {
  plate(g, sand, -0.297, 0xf1d393, S.Sand, -0.69, 0xc4a767);
  border(g, sand, -0.5, 0.41, 0xffefbe);
  const a = 110.2,
    b = 122.01;
  g.flat(a, b, 5.55, 3.21, -0.279, c.ivory);
  g.flat(a, b, 5.27, 2.97, -0.263, 0xf4bb68);
  g.box(a, b, 0.04, 3.37, -0.26, 0.61, c.white);
  for (const k of sides) g.box(a, b + k * 1.74, 0.096, 0.117, -0.27, 0.97, c.roof);
  for (let i = 0; i < 13; i++) {
    const x = 103.18 + i * 1.08,
      z = 134.6 - i * 0.71 + (i % 2) * 1.2;
    const tint = [c.red, 0x267ac9, c.coral, 0x128a96][i % 4];
    g.box(x, z, 0.055, 0.055, -0.33, 0.86, c.ivory);
    for (let j = 0; j < 8; j++)
      g.tri(
        arc(x, 0.37, z, 0.509, 0.509, (j * tau) / 8),
        arc(x, 0.37, z, 0.509, 0.509, ((j + 1) * tau) / 8),
        [x, 0.685, z],
        j % 2 ? c.ivory : tint,
      );
    g.flat(x + 0.2, z + 0.65, 0.28, 0.62, -0.255, tint);
  }
  for (let j = 0; j < 45; j++) {
    const x = 117.52 + j * 0.126,
      z = 120.81 + j * 0.399;
    g.box(x, z, 1.21, 0.389, -0.27, 0.41, j % 3 ? 0xb47851 : 0xcf8656);
    if (j % 6 === 0) for (const k of sides) g.box(x + k * 0.534, z, 0.091, 0.092, -0.61, 1.05, c.bark);
  }
  g.box(123.15, 138.87, 4.6, 1.29, -0.2, 0.34, 0xb47249);
}
function sailboats(g: Kit) {
  for (const [east, north] of moorings) {
    const x = X(east),
      z = Z(north);
    g.round(x, z, 1.07, -0.65, 0.35, c.red, S.Wall, 8, 0.97, 0.452);
    g.round(x, z, 1, -0.33, 0.16, c.ivory, S.Wall, 8, 0.86, 0.459);
    g.box(x, z, 0.057, 0.059, -0.21, 2.11, c.deep);
    g.tri([x + 0.03, 0.17, z], [x + 0.959, 0.17, z + 0.14], [x + 0.03, 1.82, z], c.ivory);
    g.tri([x - 0.08, 0.05, z], [x - 0.84, 0.05, z + 0.11], [x - 0.08, 1.31, z], c.surf);
  }
}
export function terrain() {
  const g = new Kit();
  beach(g);
  plate(g, rim, 0.016, pave, S.Stone, -0.73, wharf);
  border(g, rim, 0.124, 0.335, c.ivory);
  border(g, rim, -0.315, 0.129, c.arch);
  courtyards(g);
  waterway(g);
  avenues(g);
  hillside(g);
  balustrade(g);
  sailboats(g);
  return g.finish();
}
export function crossing() {
  const g = new Kit();
  g.box(64, 143.79, 4.17, 27.2, -0.4, 0.52, c.silver);
  g.flat(64, 143.79, 3.47, 27.21, 0.142, asphalt);
  g.flat(64, 143.79, 0.064, 27.16, 0.166, c.gold);
  for (const k of sides) {
    g.box(64 + k * 1.96, 143.79, 0.139, 27.19, 0.124, 0.26, c.ivory);
    for (let i = 0; i < 25; i++) g.flat(64 + 0.874 * k, 130.7 + i * 1.086, 0.066, 0.596, 0.163, c.ivory);
    for (let i = 0; i < 8; i++) lamp(g, 64 + k * 1.938, 130.89 + i * 3.38, 0.24);
  }
  return g.finish();
}
