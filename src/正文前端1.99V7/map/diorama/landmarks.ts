import { buildings, GHOST_OWNER, PLAN_BASE, type CampusFootprint, type PlannedBuilding } from '../campus-build-grid';
import { arc, Kit, Surface as S, color as c, type Point } from './geometry';

const tau = 2 * Math.PI,
  sides = [-1, 1];
const glass = 0x2678bf,
  teal = 0x118f9e,
  cobalt = 0x144e9e;
type Plot = readonly number[];

// A glass curtain wall held between light stone piers. The four faces share floor lines.
function facade(g: Kit, plot: Plot, tint = glass, step = 0.57) {
  const [x, z, w, d, h, y] = plot,
    a = x - w / 2,
    b = x + w / 2,
    n = z - d / 2,
    s = z + d / 2;
  const edge = Math.min(0.19, w * 0.08, d * 0.08),
    top = y + h;
  g.box(x, z, w, d, y, 0.16, c.arch);
  g.box(x, z, w - 0.13, d - 0.13, y + 0.15, h - 0.27, tint, S.Glass);
  const floors = Math.max(2, Math.round((h - 0.2) / step));
  for (let i = 1; i < floors; i++) {
    const v = y + 0.12 + (i * (h - 0.24)) / floors;
    g.box(x, z, w - 0.07, d - 0.07, v, 0.067, i % 3 === 0 ? c.white : c.silver);
  }
  for (const k of sides) {
    const plane = z + k * (d / 2 - 0.042),
      q = x + k * (w / 2 - 0.042);
    const cols = Math.max(2, Math.round(w / 0.83)),
      depth = Math.max(2, Math.round(d / 0.92));
    for (let j = 1; j < cols; j++) {
      const u = a + (j * w) / cols;
      if (j % 3 === 0) g.box(u, plane, 0.105, 0.11, y + 0.12, h - 0.2, c.alabaster);
      else
        g.quad(
          [u - 0.021, y + 0.15, plane],
          [u + 0.021, y + 0.15, plane],
          [u + 0.021, top, plane],
          [u - 0.021, top, plane],
          c.silver,
        );
    }
    for (let j = 1; j < depth; j++) {
      const u = n + (j * d) / depth;
      g.quad(
        [q, y + 0.15, u - 0.031],
        [q, y + 0.15, u + 0.031],
        [q, top, u + 0.031],
        [q, top, u - 0.031],
        j % 3 ? c.silver : c.white,
      );
    }
  }
  for (const u of [a + edge / 2, b - edge / 2])
    for (const v of [n + edge / 2, s - edge / 2]) {
      g.box(u, v, edge + 0.025, edge + 0.025, y + 0.13, h - 0.15, c.white);
      if (h > 2) g.box(u, v, edge + 0.045, edge + 0.045, top - 0.42, 0.074, c.gold, S.Bronze);
    }
  g.box(x, z, w + 0.055, d + 0.055, top - 0.18, 0.079, c.arch);
  g.box(x, z, w + 0.125, d + 0.125, top - 0.11, 0.13, c.white);
  g.flat(x, z, w - 0.22, d - 0.22, top + 0.024, 0xb6cede, S.Roof);
}
function skylight(g: Kit, x: number, z: number, w: number, d: number, y: number, tint = glass) {
  g.box(x, z, w, d, y, 0.12, c.silver);
  g.prism(x, z, w - 0.05, d - 0.05, y + 0.12, 0.17, w - 0.24, d - 0.24, tint, S.Glass);
  g.flat(x, z, w - 0.2, 0.055, y + 0.3, c.white);
  const n = Math.max(2, Math.round(w / 0.64));
  for (let i = 0; i <= n; i++) g.flat(x + w * (i / n - 0.5) * 0.86, z, 0.04, d - 0.17, y + 0.305, c.alabaster);
}
function garden(g: Kit, x: number, z: number, w: number, d: number, y: number) {
  g.box(x, z, w, d, y, 0.08, c.ivory);
  g.box(x, z, w - 0.11, d - 0.11, y + 0.08, 0.08, 0x77b653, S.Lawn);
  g.flat(x, z, w * 0.65, d * 0.67, y + 0.167, 0xaccd59, S.Lawn);
}
function badge(g: Kit, x: number, z: number, y: number, size: number) {
  const p: Point[] = [
    [x, y + size, z],
    [x + size * 0.71, y, z],
    [x, y - size, z],
    [x - size * 0.71, y, z],
  ];
  g.quad(p[0], p[1], p[2], p[3], c.roof, S.Glass);
  for (let i = 0; i < 4; i++) g.beam(p[i], p[(i + 1) % 4], 0.068 * size + 0.03, c.gold, S.Bronze);
}
function porch(g: Kit, x: number, z: number, w: number, y = 0, h = 0.82) {
  for (let i = 0; i < 3; i++)
    g.box(
      x,
      z + 0.19 - i * 0.054,
      w + 0.19 - i * 0.077,
      0.54 - i * 0.1,
      y + i * 0.053,
      0.056,
      i === 1 ? c.silver : c.white,
    );
  g.box(x, z, w * 0.78, 0.23, y + 0.15, h - 0.15, c.ink, S.Glass);
  for (const k of [-0.45, -0.13, 0.13, 0.45]) g.box(x + w * k, z + 0.13, 0.085, 0.115, y + 0.13, h - 0.08, c.white);
  g.box(x, z + 0.15, w, 0.59, y + h, 0.1, c.white);
  g.box(x, z + 0.15, w * 0.91, 0.54, y + h + 0.1, 0.054, c.azure, S.Glass);
  g.box(x, z + 0.45, w * 0.89, 0.03, y + h + 0.028, 0.034, c.light, S.Lamp);
}
function roofGarden(g: Kit, plot: Plot) {
  const [x, z, w, d, h, y] = plot;
  const green = d > w || Math.round(x + z) % 2 === 0;
  if (green) {
    for (const k of sides) garden(g, x + 0.342 * w * k, z, w * 0.225, d * 0.76, h + y + 0.03);
    skylight(g, x, z, w * 0.31, d * 0.67, h + y + 0.03, teal);
  } else {
    skylight(g, x - w * 0.088, z, w * 0.56, d * 0.64, h + y + 0.03);
    g.box(x + w * 0.33, z, w * 0.17, d * 0.67, h + y + 0.03, 0.16, c.zinc);
    for (let s = 0; s < 4; s++) g.flat(x + w * (0.27 + 0.042 * s), z, 0.035, d * 0.67, h + y + 0.2, c.white);
  }
}
function academic(g: Kit, b: CampusFootprint, tint = glass) {
  const [x, z, w, d, h, y] = b.plot;
  facade(g, b.plot, tint);
  roofGarden(g, b.plot);
  const a = Math.min(2.7, w * 0.46);
  porch(g, x, z + d / 2, a, y, Math.min(h * 0.65, 0.84));
  if (b.id === 'teaching' || b.id === 'society') {
    for (const k of sides) {
      g.box(x + k * w * 0.32, z + d / 2, 0.36, 0.28, y + 0.12, h - 0.12, c.alabaster);
      g.box(x + k * w * 0.32, z + d / 2 + 0.15, 0.088, 0.024, y + 0.29, h - 0.53, c.gold, S.Bronze);
    }
    badge(g, x, z + d / 2 + 0.15, y + h * 0.62, h * 0.135);
  }
}
function cupola(g: Kit, x: number, z: number, y: number, r: number, h: number, tint = glass) {
  const n = r > 3 ? 32 : 18;
  g.round(x, z, r + 0.12, y, 0.104, c.gold, S.Bronze, n);
  g.dome(x, z, r, r, y + 0.09, h, tint, S.Glass, n, 7);
  const point = (i: number, j: number) =>
    arc(
      x,
      y + 0.1 + h * Math.sin((j * tau) / 28),
      z,
      r * Math.cos((j * tau) / 28),
      r * Math.cos((j * tau) / 28),
      (i * tau) / n,
    );
  for (let i = 0; i < n; i += r > 3 ? 1 : 2)
    for (let j = 0; j < 7; j++) g.beam(point(i, j), point(i, j + 1), 0.05, c.alabaster);
  for (const j of [2, 4, 6]) {
    const q = r * Math.cos((j * tau) / 28);
    g.ring(x, z, q + 0.042, q + 0.042, point(0, j)[1], 0.081, c.silver, S.Wall, n);
  }
  g.round(x, z, r * 0.139, y + h + 0.05, 0.12, c.gold, S.Bronze, 12);
  g.round(x, z, r * 0.085, y + h + 0.17, 0.087, c.surf, S.Lamp, 12);
}
function spire(g: Kit, [x, z, w, d, h]: Plot) {
  facade(g, [x, z, w, d, 2.72, 0], cobalt, 0.74);
  const v = z + d * 0.5;
  for (const k of sides) {
    const u = x + k * 4.62;
    garden(g, x + k * 3.48, v - 0.61, 3.56, 0.78, 2.76);
    facade(g, [u, z - 0.51, 2.25, 4.4, 5.83, 2.74], glass, 0.68);
    skylight(g, u, z - 0.53, 1.76, 2.98, 8.6);
    g.box(u + k * 1.12, z, 0.2, 1.39, 2.8, 5.94, c.white);
    g.box(u + k * 1.12, z + 0.73, 0.08, 0.04, 2.93, 5.08, c.gold, S.Bronze);
    const a = x + k * 1.64;
    facade(g, [a, z - 0.33, 1.88, 4.22, h - 4.72, 2.75], cobalt, 0.94);
    for (const l of sides) {
      g.box(a + k * 0.76, z - 0.33 + l * 2.069, 0.26, 0.56, 2.72, h - 4.39, c.white);
      g.box(a + k * 0.73, z - 0.33 + l * 2.372, 0.045, 0.035, 3.04, h - 5.16, c.gold, S.Bronze);
    }
    g.box(x + k * 2.66, z - 0.33, 0.16, 3.82, 2.74, h - 5.3, c.silver);
  }
  facade(g, [x, z, 1.99, 5.72, h - 2.76, 2.75], 0x1351a3, 0.85);
  for (const k of sides) {
    for (const l of sides) {
      g.box(x + k * 0.86, z + l * 2.84, 0.165, 0.38, 2.75, h - 2.64, c.white);
      g.box(x + k * 0.48, z + l * 2.839, 0.046, 0.04, 3.27, h - 3.92, c.silver);
    }
    badge(g, x, z + k * 3.07, h - 2.47, 1.03);
    for (const l of sides) g.beam([x + l * 0.67, h - 3.09, z + k * 3.07], [x, h - 4.32, z + k * 3.07], 0.045, c.white);
  }
  skylight(g, x, z, 1.68, 3.55, h + 0.05, 0x5ba5de);
  porch(g, x, v, 3.34, 0, 1.45);
  badge(g, x, v + 0.17, 2.55, 0.61);
}
function gate(g: Kit, [x, z, w, d, h]: Plot) {
  for (const k of sides) {
    for (const t of [1.54, w * 0.443]) {
      const a = x + k * t,
        v = t < 2 ? h : h * 0.87;
      g.box(a, z, 1.02, d, 0, v, c.white);
      g.box(a, z, 1.19, d + 0.15, v - 0.28, 0.12, c.arch);
      g.box(a, z, 1.22, d + 0.23, v - 0.16, 0.1, c.gold, S.Bronze);
      g.box(a, z, 1.11, d + 0.18, v - 0.06, 0.14, c.alabaster);
      for (const l of sides) {
        g.box(a, z + l * (d / 2 + 0.02), 0.59, 0.055, 0.14, v - 0.51, cobalt, S.Glass);
        badge(g, a, z + l * (d / 2 + 0.077), v - 0.6, 0.32);
      }
    }
    g.box(x + 3.7 * k, z, 3.51, 0.48, 0.1, 1.51, c.arch, S.Glass);
    g.box(x + 3.7 * k, z, 3.53, 0.64, 1.53, 0.18, c.ivory);
    for (let i = 0; i < 8; i++) g.box(x + k * (2.12 + i * 0.446), z, 0.053, 0.55, 0, 1.65, c.silver);
    g.box(x + k * 2.75, z, 0.42, d - 0.18, 0, h * 0.74, c.white);
  }
  g.box(x, z, 5.35, 1.04, 1.84, 0.46, c.roof, S.Glass);
  g.box(x, z, 5.45, 1.1, 2.3, 0.15, c.white);
  g.box(x, z, 5.2, 1.1, 1.77, 0.078, c.light, S.Lamp);
  for (const k of sides) badge(g, x, z + k * 0.58, 2.29, 0.6);
}
function fountain(g: Kit, [x, z, w, d]: Plot) {
  const r = w / 2;
  for (const [a, y, h, tint] of [
    [1, 0.07, 0.14, c.arch],
    [0.98, 0.21, 0.13, c.gold],
    [0.95, 0.34, 0.11, c.white],
    [0.87, 0.45, 0.08, c.pool],
  ])
    g.round(x, z, r * a, y, h, tint, tint === c.pool ? S.Pool : S.Wall, 40, r * a, d / w);
  for (let i = 0; i < 12; i++) {
    const at = (u: number) =>
      arc(x, 0.52 + Math.sin(u * Math.PI) * 0.82, z, 0.21 + u * 1.52, 0.21 + u * 1.42, (i * tau) / 12);
    for (let j = 0; j < 6; j++) g.beam(at(j / 6), at((j + 1) / 6), 0.068, c.wave, S.Lamp);
  }
  g.round(x, z, 0.62, 0.52, 0.36, c.azure, S.Glass, 16, 0.32);
  g.round(x, z, 0.26, 0.88, 1.28, c.pool, S.Pool, 12, 0.061);
}
function library(g: Kit, [x, z, w]: Plot) {
  const r = w / 2;
  g.round(x, z, r, 0.02, 0.36, c.silver, S.Wall, 44);
  g.round(x, z, r - 0.38, 0.38, 2.03, cobalt, S.Glass, 44);
  for (let i = 0; i < 44; i++) {
    const [a, , b] = arc(x, 0, z, r - 0.27, r - 0.27, (i * tau) / 44);
    g.round(a, b, 0.123, 0.34, 2.15, c.white, S.Wall, 6);
    g.round(a, b, 0.16, 2.24, 0.14, c.gold, S.Bronze, 6);
  }
  g.round(x, z, r - 0.09, 2.41, 0.19, c.white, S.Wall, 48);
  g.ring(x, z, r - 0.16, r - 0.16, 2.615, 0.123, c.gold, S.Bronze, 48);
  for (let i = 0; i < 40; i++)
    g.ring(x, z, r - 0.41, r - 0.41, 2.621, 0.91, 0x9ac8e3, S.Roof, 1, (i * tau) / 40, ((i + 0.91) * tau) / 40);
  cupola(g, x, z, 2.63, r * 0.713, 2.62, cobalt);
  porch(g, x, z + r - 0.18, 2.95, 0, 1.09);
  badge(g, x, z + r - 0.1, 1.97, 0.53);
}
// One continuous vaulted arcade with stepped terraces, glass lifts and a paired entrance.
function gallery(g: Kit, [x, z, w, d, h]: Plot) {
  const a = z - d / 2,
    b = z + d / 2,
    r = 1.97;
  facade(g, [x, z, w, d, 1.98, 0], 0x3c8ec9);
  g.box(x, z, 4.13, d + 0.08, 1.88, 0.39, c.alabaster);
  for (const k of sides) {
    for (let i = 0; i < 7; i++) {
      const u = x + k * 3.47,
        v = a + ((i + 0.5) * d) / 7;
      if (i % 2 === 0) {
        facade(g, [u, v, 2.55, 4.02, 1.31, 2.04], i % 4 ? teal : glass);
        skylight(g, u, v, 1.98, 2.92, 3.38, i % 4 ? teal : glass);
      } else {
        g.flat(u, v, 2.33, 4.39, 2.019, 0xf3c282, S.Path);
        for (const j of sides) garden(g, u + j * 0.91, v, 0.412, 3.76, 2.034);
        for (let j = 0; j < 4; j++) g.flat(u, v - 1.3 + j * 0.89, 1.28, 0.067, 2.032, c.ivory);
      }
    }
    const u = x + 1.88 * k;
    g.box(u, b + 0.03, 0.41, 0.42, 0.07, 2.36, c.white);
    g.box(u, b + 0.27, 0.26, 0.1, 0.2, 2.32, c.roof, S.Glass);
  }
  const p = (i: number, v: number): Point => [
    x + r * Math.cos((i * Math.PI) / 14),
    2.22 + (h - 2.22) * Math.sin((Math.PI * i) / 14),
    v,
  ];
  for (let i = 0; i < 14; i++) {
    g.quad(p(i, a), p(i + 1, a), p(i + 1, b), p(i, b), i % 4 ? 0x65b4e5 : 0x3488c7, S.Glass);
    g.beam(p(i, a), p(i, b), 0.042, c.white);
    for (const q of [a, b]) g.tri(p(i, q), p(i + 1, q), [x, 2.22, q], glass, S.Glass);
    for (let j = 0; j <= 14; j++) {
      const v = a + (d * j) / 14;
      g.beam(p(i, v), p(i + 1, v), j % 2 === 0 ? 0.105 : 0.044, c.white);
    }
  }
  g.box(x, b + 0.022, 3.37, 0.24, 0.04, 2.02, c.deep, S.Glass);
  for (const k of sides) {
    g.beam([x + 0.66 * k, 0.17, b + 0.45], [x + 1.39 * k, 1.94, b + 0.32], 0.35, c.zinc);
    for (const j of sides)
      g.beam(
        [x + 0.66 * k + 0.19 * j, 0.25, b + 0.61],
        [x + 1.39 * k + 0.19 * j, 2.04, b + 0.49],
        0.051,
        c.surf,
        S.Lamp,
      );
  }
  badge(g, x, b + 0.19, 2.33, 0.59);
}

// The aperture is open through the roof. Alternate metal petals and blue glazing.
function arena(g: Kit, [x, z, w]: Plot) {
  const r = w / 2,
    n = 80;
  g.round(x, z, r, 0.058, 0.46, c.arch, S.Wall, n);
  g.round(x, z, r - 0.28, 0.511, 0.35, c.white, S.Wall, n);
  g.round(x, z, r - 0.83, 0.854, 1.52, cobalt, S.Glass, n, r - 0.41);
  for (let i = 0; i < 40; i++) {
    const q = (i * tau) / 40;
    g.beam(arc(x, 0.72, z, r - 0.68, r - 0.68, q), arc(x, 2.45, z, r - 0.21, r - 0.21, q), 0.142, c.white);
    g.ring(x, z, r - 0.03, r - 0.03, 0.526, 0.38, i % 2 ? c.silver : c.white, S.Wall, 2, q, q + tau / 46);
  }
  g.round(x, z, r - 0.19, 2.37, 0.19, c.white, S.Wall, n);
  g.round(x, z, r - 0.37, 2.56, 0.09, c.surf, S.Lamp, n);
  g.round(x, z, r - 0.38, 2.65, 0.13, c.ink, S.Wall, n);
  const tongue = (i: number, j: number): Point => {
    const t = j / 6,
      rad = r - 0.28 - 5.26 * t;
    return arc(x, 2.77 + 2.53 * Math.sin(t * 1.35), z, rad, rad, (tau * i) / n);
  };
  for (let i = 0; i < n; i++) {
    const blue = i % 8 < 3;
    for (let j = 0; j < 6; j++) {
      const tint = blue ? (i % 2 ? 0x2b6ba8 : 0x4793cd) : i % 4 === 0 ? 0xbfcee1 : c.alabaster;
      g.quad(tongue(i, j), tongue(i + 1, j), tongue(i + 1, j + 1), tongue(i, j + 1), tint, blue ? S.Glass : S.Wall);
      g.beam(tongue(i, j), tongue(i, j + 1), i % 4 === 0 ? 0.093 : 0.043, i % 4 === 0 ? c.white : c.arch);
    }
    g.quad(
      tongue(i, 6),
      tongue(i + 1, 6),
      arc(x, 2.74, z, 4.56, 4.56, ((i + 1) * tau) / n),
      arc(x, 2.74, z, 4.56, 4.56, (i * tau) / n),
      c.deep,
    );
  }
  g.round(x, z, 4.2, 2.79, 0.05, 0x1996bf, S.Pool, 64);
  for (const [y, rx, b, tint] of [
    [5.25, 4.65, 0.65, c.white],
    [5.29, 4.55, 0.093, c.gold],
    [5.34, 4.13, 0.4, c.ink],
    [5.4, 4.02, 0.172, c.surf],
    [6.45, 2.84, 0.27, c.wave],
    [6.5, 2.65, 0.1, c.surf],
  ]) {
    g.ring(x, z, rx, rx, y, b, tint, tint === c.surf || tint === c.wave ? S.Lamp : S.Wall, 64);
  }
  for (let i = 0; i < 16; i++) {
    const t = (tau * i) / 16;
    g.beam(arc(x, 5.3, z, 4.03, 4.03, t), arc(x, 6.43, z, 2.78, 2.78, t), i % 2 ? 0.04 : 0.104, c.alabaster);
    g.beam(arc(x, 6.42, z, 2.69, 2.69, t), arc(x, 2.86, z, 2.44, 2.44, t), 0.049, c.wave, S.Lamp);
  }
  porch(g, x, z + r - 0.42, 4.22, 0.41, 0.92);
  g.box(x, z + r - 0.25, 5.06, 0.51, 1.92, 1.13, c.white);
  g.box(x, z + r + 0.03, 4.96, 0.075, 2, 1, 0x091c48);
  for (const k of sides)
    for (let i = 0; i < 6; i++) {
      const a = x + k * (0.86 + i * 0.258);
      g.box(a, z + r + 0.09, 0.112, 0.04, 2.19, 0.27 + i * 0.072, k > 0 ? c.coral : c.surf, S.Lamp);
    }
  for (const k of sides) {
    const X = x + 0.36 * k,
      Z = z + r + 0.09;
    for (const y of [2.17, 2.505, 2.84]) g.box(X, Z, 0.5, 0.045, y, 0.091, c.light, S.Lamp);
    g.box(X + 0.204, Z, 0.088, 0.045, 2.23, 0.64, c.light, S.Lamp);
    if (k > 0) g.box(X - 0.2, Z, 0.088, 0.046, 2.51, 0.32, c.light, S.Lamp);
  }
}
function training(g: Kit, [x, z, w, d, h, y]: Plot, water: boolean) {
  facade(g, [x, z, w, d, h - 0.38, y], water ? teal : cobalt, 0.79);
  porch(g, x, z + d / 2, 3.77, y, 1.24);
  const top = h - 0.29;
  if (water) {
    g.flat(x, z, w - 0.74, d - 0.48, top, c.pool, S.Pool);
    for (let j = 0; j < 9; j++) g.flat(x, z + (j - 4) * 0.78, w - 0.84, 0.09, top + 0.01, c.ink);
    for (let i = 0; i < 8; i++) {
      const a = x + ((i - 3.5) * (w - 0.38)) / 8;
      g.prism(a, z, 1.23, d - 0.31, top + 0.06, 0.47, 1.13, d - 1, i % 2 ? 0x2694db : 0x6fcaf0, S.Glass);
      for (let j = 0; j < 6; j++) g.flat(a, z + (j - 2.5) * 1.17, 1.16, 0.054, top + 0.546, c.silver);
      g.box(a + 0.575, z, 0.097, d - 0.88, top + 0.07, 0.49, c.white);
    }
    return;
  }
  g.flat(x, z, w - 0.36, d - 0.36, top, 0x2d7ac4, S.Track);
  g.ring(x, z, 0.75, 0.75, top + 0.012, 0.051, c.white, S.Wall);
  g.flat(x, z, 0.045, d - 0.72, top + 0.015, c.white);
  for (const k of sides) {
    const v = z + k * (d / 2 - 0.35);
    g.flat(x, v, w - 0.74, 0.079, top + 0.022, c.white);
    for (let i = 0; i < 4; i++)
      g.flat(x, v - k * (0.69 + i * 0.39), w - 0.74, 0.028, top + 0.012, i === 0 ? c.coral : c.alabaster);
    g.flat(x + k * (w / 2 - 0.39), z, 0.064, d - 0.7, top + 0.018, c.white);
    g.box(x, v, w - 0.47, 0.083, top, 0.35, c.arch);
    g.box(x, v, w - 0.44, 0.077, top + 0.35, 0.046, c.white);
    for (let i = 0; i < 7; i++) g.box(x + (i - 3) * 1.51, v, 0.073, 0.1, top, 0.47, c.alabaster);
  }
  badge(g, x, z + d / 2 + 0.19, h - 1, 0.46);
}
function dormitory(g: Kit, [x, z, w, d, h]: Plot, b: boolean) {
  const tint = b ? teal : glass,
    front = z + d / 2 - 1.27;
  const wing = front - 3.48;
  facade(g, [x, front - 2.93, w, 5.88, 1.33, 0], cobalt, 0.54);
  facade(g, [x, z - 5.03, w - 0.62, 3.77, 2.35, 0], tint);
  skylight(g, x, z - 5.03, w - 1.23, 2.6, 2.39, tint);
  facade(g, [x, wing, w - 0.76, 3.4, h - 1.35, 1.35], tint, 0.53);
  for (const k of sides) {
    garden(g, x + w * 0.304 * k, front - 0.44, 1.86, 0.53, 1.38);
    garden(g, x + w * 0.251 * k, wing, 1.46, 2.87, h + 0.035);
    for (let i = 1; i < 14; i++) {
      const y = 1.39 + i * 0.516;
      g.box(x + 1.66 * k, wing + 1.73, 2.14, 0.39, y, 0.083, i % 3 ? c.white : c.alabaster);
      if ((i + (k === 1 ? 1 : 0)) % 3 === 2) g.box(x + 1.66 * k, wing + 1.91, 1.55, 0.068, y + 0.083, 0.093, c.leaf);
    }
  }
  g.box(x, wing + 1.78, 1.29, 0.58, 1.34, h - 1.07, c.white);
  g.box(x, wing + 2.09, 1.055, 0.1, 1.34, h - 0.99, cobalt, S.Glass);
  g.box(x, wing + 2.161, 1.16, 0.077, h - 1.81, 1.72, tint);
  const a = h - 1.5,
    v = wing + 2.237;
  if (b) {
    for (const i of [0, 0.52, 1.04]) g.box(x, v, 0.63, 0.068, a + i, 0.105, c.white, S.Lamp);
    for (const i of sides) g.box(x + 0.28 * i, v, 0.118, 0.068, a, 1.08, c.white, S.Lamp);
  } else {
    for (const i of sides) g.beam([x + 0.36 * i, a, v], [x, a + 1.13, v], 0.131, c.white, S.Lamp);
    g.box(x, v, 0.44, 0.063, a + 0.396, 0.093, c.white, S.Lamp);
  }
  skylight(g, x, wing, 1.42, 2.71, h + 0.04);
  porch(g, x, front, 2.62);
}
function guestHall(g: Kit, [x, z, w, d, h]: Plot, b: boolean) {
  const tint = b ? teal : glass;
  const front = z + d / 2 - 0.78;
  facade(g, [x, z - 3.04, w - 0.7, 5.1, 1.68, 0], tint);
  garden(g, x, z - 3.04, w - 1.5, 3.76, 1.72);
  facade(g, [x, front - 2.87, w, 5.74, 3.91, 0], tint, 0.693);
  cupola(g, x, front - 2.85, 3.93, 1.87, h - 4.1, tint);
  for (const k of sides) {
    skylight(g, x + 2.63 * k, front - 2.85, 0.89, 3.94, 3.94, tint);
    for (const j of [1, 2, 3]) g.box(x + j * k * 0.56, front + 0.04, 0.16, 0.3, 0.2, 3.64, c.white);
    g.beam([x, 4.39, front + 0.125], [x + k * 2.15, 3.71, front + 0.125], 0.164, c.gold, S.Bronze);
  }
  badge(g, x, front + 0.23, 3.99, 0.46);
  porch(g, x, front, 2.62, 0, 1.15);
}
function butterfly(g: Kit, [x, z, w, d, h]: Plot) {
  const v = z + d / 2;
  facade(g, [x, z, w, d, 1.91, 0], cobalt);
  for (const k of sides) {
    const level = (t: number) => h - 0.34 + 1.09 * t;
    const wing = (t: number, edge: number): Point => [x + k * w * 0.5 * t, level(t), z + edge * (d / 2 + 0.13)];
    g.quad(wing(0, 1), wing(1, 1), wing(1, -1), wing(0, -1), 0x57a1de, S.Glass);
    for (const edge of sides) {
      const base = (t: number): Point => [x + k * w * 0.5 * t, 1.93, z + edge * d * 0.47];
      g.quad(base(0), base(1), wing(1, edge), wing(0, edge), 0x75b7e7, S.Glass);
      g.beam(wing(0, edge), wing(1, edge), 0.16, c.white);
      for (let i = 0; i < 6; i++) {
        g.beam(base(i / 6), wing((i + 1) / 6, edge), 0.046, c.alabaster);
        g.beam(base(i / 6), wing(i / 6, edge), 0.095, c.white);
      }
    }
    g.quad([x + k * w * 0.5, 1.91, v], [x + k * w * 0.5, 1.91, z - d * 0.5], wing(1, -1), wing(1, 1), cobalt, S.Glass);
    for (let i = 0; i <= 6; i++) g.beam(wing(i / 6, -1), wing(i / 6, 1), 0.064, c.white);
    g.box(x + 3.65 * k, v, 0.26, 0.16, 0.13, 1.43, c.gold, S.Bronze);
  }
  g.box(x, z, 0.63, d + 0.58, 1.92, 1.18, cobalt, S.Glass);
  porch(g, x, v, 2.35);
  badge(g, x, v + 0.34, 1.7, 0.61);
}
function hospital(g: Kit, [x, z, w, d, h]: Plot) {
  facade(g, [x, z, w, d, 1.41, 0], teal);
  for (const k of sides) {
    const u = x + k * 2.11;
    facade(g, [u, z - 0.4, 3.86, d - 1.45, h - 1.46, 1.46], teal, 0.62);
    skylight(g, u, z - 0.36, 2.87, 3.79, h + 0.041, teal);
    garden(g, x + k * 3.55, z + d * 0.396, 2.92, 0.91, 1.45);
    for (let j = 1; j < 5; j++) g.box(u, z - 0.41, 4.04, d - 1.33, 1.5 + j * 0.78, 0.146, c.white);
  }
  g.box(x, z, 1.71, d - 1, 1.39, h - 1.25, c.white);
  g.box(x, z + d * 0.5 - 0.42, 1.49, 0.27, 1.4, h - 1.17, 0x137786, S.Glass);
  g.box(x, z + d * 0.5 - 0.23, 0.35, 0.075, h - 1.57, 1.17, c.white, S.Lamp);
  g.box(x, z + d * 0.5 - 0.22, 1.16, 0.081, h - 1.145, 0.35, c.white, S.Lamp);
  porch(g, x, z + d / 2, 3.47);
}
function refectory(g: Kit, [x, z, w, d, h]: Plot) {
  facade(g, [x, z, w, d, h, 0], 0xab603a, 1.2);
  for (let i = -2; i <= 2; i++) skylight(g, x + i * 1.38, z, 1.36, d - 0.64, h + 0.04, 0x6ca3d8);
  for (const k of sides)
    for (let j = -1; j <= 1; j++) {
      const u = x + k * 5.3,
        v = z + j * 2.43;
      garden(g, u, v, 2.7, 0.86, h + 0.04);
      for (const a of [-0.74, 0, 0.74]) g.round(u + a, v + 0.72, 0.29, h + 0.04, 0.22, c.silver, S.Wall, 8);
    }
  porch(g, x, z + d / 2, 3.77, 0, 1.34);
}
function traditional(g: Kit, [x, z, w, d, h, y]: Plot) {
  g.box(x, z, w, d, y, 0.19, c.silver);
  g.box(x, z, w * 0.92, d * 0.87, y + 0.19, h * 0.5, c.ivory);
  for (const k of sides) {
    const v = z + k * d * 0.44;
    g.box(x, v, w * 0.31, 0.11, y + 0.19, h * 0.52, c.bark);
    for (let i = -4; i <= 4; i++) g.box(x + i * w * 0.106, v, 0.074, 0.14, y + 0.19, h * 0.5, 0x994936);
  }
  const y1 = y + 0.55 * h;
  g.prism(x, z, w * 1.13, d * 1.21, y1, h * 0.49, w * 0.84, 0.064, c.ink);
  for (const k of sides) {
    g.beam([x - w * 0.57, y1, z + k * d * 0.609], [x + w * 0.57, y1, z + k * d * 0.609], 0.088, c.gold, S.Bronze);
    for (let i = -8; i <= 8; i++)
      g.beam([x + w * i * 0.052, y1 + h * 0.49, z], [x + w * i * 0.071, y1, z + k * 0.61 * d], 0.041, c.arch);
    for (const j of sides)
      g.beam(
        [x + k * w * 0.52, y1, z + j * d * 0.6],
        [x + k * w * 0.582, y1 + 0.1 * h, z + j * d * 0.62],
        0.085,
        c.deep,
      );
  }
  g.box(x, z, w * 0.95, 0.145, y1 + h * 0.49, 0.134, c.arch);
}
function fixture(g: Kit, b: CampusFootprint) {
  const t = b.plot,
    [x, z, w, d, h, y] = t;
  switch (b.id) {
    case 'power':
      return spire(g, t);
    case 'gate':
      return gate(g, t);
    case 'plaza':
      return fountain(g, t);
    case 'library':
      return library(g, t);
    case 'shops':
      return gallery(g, t);
    case 'clubs':
      return butterfly(g, t);
    case 'arena':
      return arena(g, t);
    case 'gym':
    case 'pool':
      return training(g, t, b.id === 'pool');
    case 'dorm-a':
    case 'dorm-b':
      return dormitory(g, t, b.id === 'dorm-b');
    case 'exchange':
    case 'exchange-b':
      return guestHall(g, t, b.id === 'exchange-b');
    case 'hospital':
      return hospital(g, t);
    case 'dining':
      return refectory(g, t);
    case 'shrine':
    case 'onsen':
    case 'tea':
    case 'dojo':
    case 'pavilion':
      return traditional(g, t);
    case 'underground':
      g.box(x, z, w, d, 0, 0.71, c.ink);
      g.box(x, z, w + 0.15, d + 0.15, 0.71, 0.138, c.arch);
      g.box(x, z + d * 0.51, w * 0.81, 0.084, 0.52, 0.074, c.surf, S.Lamp);
      return;
    case 'greenhouse':
      facade(g, [x, z, w, d, h * 0.63, y], teal);
      for (const k of sides)
        g.prism(x + k * w * 0.235, z, w * 0.478, d, h * 0.63, h * 0.38, w * 0.048, d, 0x60cabe, S.Glass);
      return;
  }
  if (b.room === 48) {
    g.box(x, z, w, d, y, 0.86, c.ivory);
    g.box(x, z + d / 2, w * 0.83, 0.05, y + 0.14, 0.48, c.bark);
    g.prism(x, z, w + 0.2, d + 0.16, y + 0.86, 0.38, w - 0.14, 0.08, c.roof);
  } else if (b.room === 36) {
    facade(g, [x, z - 0.7, w, d - 1.4, h, 0]);
    g.round(x, z + d * 0.23, w * 0.47, 0, h - 0.18, glass, S.Glass, 18);
    g.round(x, z + d * 0.23, w * 0.494, h - 0.18, 0.16, c.white, S.Wall, 18);
    badge(g, x, z + d / 2 + 0.05, h - 0.26, 0.35);
  } else academic(g, b, b.id === 'clinic' ? teal : glass);
}

export function architecture() {
  const g = new Kit();
  buildings.forEach((b, i) => g.part(i + 1, () => fixture(g, b)));
  return g.finish();
}

export function maquettes(plans: PlannedBuilding[], preview = false) {
  const g = new Kit();
  plans.forEach(({ col, row, cols: w, rows: d }, i) =>
    g.part(preview ? GHOST_OWNER : i + PLAN_BASE, () => {
      const x = col + w / 2,
        z = row + d / 2;
      g.box(x, z, w - 0.06, d - 0.06, 0.083, 0.155, c.pool, S.Plan);
      g.box(x, z, w - 0.21, d - 0.21, 0.24, 0.13, c.ink);
      if (w === 3) {
        g.round(x, z, 1.15, 0.37, 1.05, teal, S.Glass, 16);
        for (let k = 0; k < 12; k++) {
          const [u, , v] = arc(x, 0, z, 1.145, 1.145, (k * tau) / 12);
          g.box(u, v, 0.088, 0.088, 0.33, 1.11, c.white);
        }
        g.round(x, z, 1.22, 1.42, 0.09, c.ivory, S.Wall, 24);
        g.dome(x, z, 1.07, 1.07, 1.52, 0.96, 0x26bdb9, S.Glass, 20, 5);
        g.ring(x, z, 1.092, 1.092, 1.54, 0.117, c.gold, S.Bronze);
        g.round(x, z, 0.139, 2.48, 0.19, c.gold, S.Bronze, 8, 0.057);
      } else if (w === 2) {
        facade(g, [x, z, 1.39, 1.35, 0.93, 0.38], teal);
        g.box(x, z, 0.067, 0.067, 1.3, 0.96, c.ivory);
        g.quad([x, 2.29, z], [x + 0.64, 2.13, z], [x + 0.64, 1.81, z], [x, 1.91, z], c.orange, S.Flag);
      } else if (w === 4) {
        facade(g, [x, z, 3.56, 2.3, 1.96, 0.37], teal);
        skylight(g, x + 0.42, z, 2.14, 1.71, 2.38);
        garden(g, x - 1.23, z, 0.71, 1.72, 2.39);
      } else {
        facade(g, [x, z, 4.44, 3.47, 1.19, 0.37], teal);
        facade(g, [x, z - 0.18, 2.21, 2.36, 2.28, 1.6], cobalt);
        for (const k of sides) {
          garden(g, x + k * 1.66, z, 0.77, 2.53, 1.61);
          g.box(x + k * 0.88, z + 0.99, 0.17, 0.21, 1.58, 2.55, c.white);
        }
        badge(g, x, z + 1.11, 3.45, 0.495);
        skylight(g, x, z - 0.18, 1.85, 1.79, 3.92);
      }
    }),
  );
  return g.finish();
}
