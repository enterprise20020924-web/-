import { Kit, Surface as S, color as c, arc, type Point } from './geometry';
import { buildings, type CampusFootprint, type PlannedBuilding } from '../campus-build-grid';

const tau = 2 * Math.PI;
const base = 0.065;

function spire(g: Kit, x: number, z: number, y: number, h: number) {
  g.round(x, z, 0.15, y, h * 0.48, c.gold, S.Bronze, 8, 0.075);
  g.round(x, z, 0.083, y + h * 0.48, h * 0.52, c.light, S.Lamp, 6, 0);
}

function flag(g: Kit, x: number, z: number, y: number, h: number, paint: number) {
  g.round(x, z, 0.034, y, h, c.white, S.Wall, 5);
  g.round(x, z, 0.065, y + h, 0.09, c.gold, S.Bronze, 6, 0.02);
  g.quad(
    [x, y + h - 0.08, z],
    [x + 0.82, y + h - 0.2, z + 0.12],
    [x + 0.82, y + h - 0.66, z + 0.12],
    [x, y + h - 0.55, z],
    paint,
    S.Flag,
  );
  g.tri(
    [x + 0.18, y + h - 0.15, z + 0.034],
    [x + 0.65, y + h - 0.44, z + 0.104],
    [x + 0.18, y + h - 0.47, z + 0.034],
    c.white,
    S.Flag,
  );
}

// Strips of inset glazing and pilasters are real recesses, so even a low-angle view has a silhouette.
function wing(
  g: Kit,
  x: number,
  z: number,
  w: number,
  d: number,
  y: number,
  levels: number,
  roof = c.roof,
  body = c.white,
  sloped = true,
) {
  const pitch = 0.62,
    h = levels * pitch;
  g.box(x, z, w + 0.13, d + 0.13, y, 0.15, c.arch);
  g.box(x, z, w, d, y + 0.15, h, body);
  for (let j = 0; j < levels; j++) {
    const off = y + 0.27 + j * pitch;
    g.box(x, z, w + 0.018, d + 0.018, off, 0.34, c.window, S.Glass);
    g.box(x, z, w + 0.092, d + 0.092, off + 0.35, 0.058, j === levels - 1 ? c.gold : c.silver);
  }
  for (const s of [-1, 1]) {
    const nx = Math.max(2, Math.ceil(w / 0.62)),
      nz = Math.max(2, Math.ceil(d / 0.65));
    for (let i = 0; i <= nx; i++)
      g.box(x - w / 2 + (w * i) / nx, z + (s * d) / 2, i % 3 === 0 ? 0.139 : 0.065, 0.092, y + 0.15, h, body);
    for (let i = 1; i < nz; i++) g.box(x + (s * w) / 2, z - d / 2 + (d * i) / nz, 0.078, 0.077, y + 0.15, h, body);
  }
  const top = y + 0.15 + h;
  g.box(x, z, w + 0.21, d + 0.21, top, 0.13, c.ink);
  if (sloped) {
    const ridge = Math.min(w, d) * 0.26;
    g.prism(
      x,
      z,
      w + 0.28,
      d + 0.26,
      top + 0.13,
      ridge,
      Math.max(0.16, w - d * 0.57),
      Math.max(0.12, d - w * 0.53),
      roof,
      S.Roof,
    );
    g.box(x, z, Math.max(0.23, w - d * 0.5), Math.max(0.16, d - w * 0.48), top + ridge + 0.12, 0.075, c.silver);
  } else {
    g.box(x, z, w + 0.14, d + 0.14, top + 0.13, 0.065, c.silver);
    g.flat(x, z, w - 0.23, d - 0.24, top + 0.2, roof, S.Roof);
    g.box(x - w * 0.23, z - d * 0.18, w * 0.23, d * 0.3, top + 0.2, 0.2, c.white);
  }
  return top + (sloped ? 0.16 + Math.min(w, d) * 0.26 : 0.2);
}

function clock(g: Kit, x: number, z: number, y: number, r: number) {
  const center: Point = [x, y, z];
  for (let i = 0; i < 20; i++) {
    const p = (a: number, k: number, f = 0): Point => [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z + f];
    const a = (i * tau) / 20,
      b = ((i + 1) * tau) / 20;
    g.tri(center, p(a, 0.86), p(b, 0.86), c.light, S.Lamp);
    g.quad(p(a, 1), p(a, 0.86), p(b, 0.86), p(b, 1), c.gold, S.Bronze);
    if (i % 5 === 0) g.beam(p(a, 0.8, 0.014), p(a, 0.58, 0.014), r * 0.081, c.deep);
  }
  g.beam([x, y, z + 0.02], [x - r * 0.44, y + r * 0.18, z + 0.02], r * 0.107, c.deep);
  g.beam([x, y, z + 0.02], [x + r * 0.38, y + r * 0.5, z + 0.02], r * 0.075, c.deep);
}

function powerTower(g: Kit) {
  const x = 26,
    z = 22.15;
  g.round(x, z, 2.89, base, 0.35, c.alabaster, S.Stone, 32, 2.67, 0.81);
  for (let i = 0; i < 5; i++) g.box(x, 24.47 - i * 0.17, 2.7 - i * 0.12, 0.32, 0.055, 0.1 + i * 0.098, c.white);
  g.round(x, z, 2.42, 0.41, 0.56, c.deep, S.Glass, 24, 2.37, 0.83);
  g.round(x, z, 2.63, 0.95, 0.16, c.ivory, S.Wall, 24, 2.65, 0.84);
  g.round(x, z, 2.08, 1.11, 4.72, 0x199cd0, S.Glass, 24, 1.75);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    const low = arc(x, 0.48, z, 2.21, 2.05, a),
      high = arc(x, 5.94, z, 1.78, 1.78, a);
    g.beam(low, high, i % 4 ? 0.105 : 0.24, c.white);
    if (i % 4 === 0) {
      const toe = arc(x, 0.55, z, 2.8, 2.26, a);
      g.beam(toe, high, 0.155, c.gold, S.Bronze);
      g.tri(toe, high, low, c.alabaster);
    }
  }
  for (let j = 0; j < 7; j++)
    g.round(x, z, 2.1 - j * 0.047, 1.42 + j * 0.63, 0.075, j === 3 ? c.gold : c.silver, S.Wall, 24);
  g.round(x, z, 2.02, 5.7, 0.28, c.ink, S.Roof, 24, 2.23);
  g.round(x, z, 2.27, 5.98, 0.16, c.white, S.Wall, 24);
  g.round(x, z, 2.22, 6.14, 0.12, c.gold, S.Bronze, 24, 1.89);
  g.round(x, z, 1.7, 6.26, 0.83, c.window, S.Glass, 24, 1.39);
  g.round(x, z, 1.72, 7.07, 0.22, c.ivory, S.Wall, 24, 1.52);
  g.dome(x, z, 1.38, 1.38, 7.29, 1.04, 0x279bd6, S.Roof, 24, 5);
  g.round(x, z, 0.6, 8.14, 0.19, c.gold, S.Bronze, 18, 0.43);
  g.round(x, z, 0.33, 8.33, 0.41, c.white, S.Wall, 12, 0.28);
  g.dome(x, z, 0.36, 0.36, 8.74, 0.38, c.surf, S.Lamp, 12, 3);
  spire(g, x, z, 9.02, 1.96);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    let p = arc(x, 7.27, z, 1.39, 1.39, a);
    for (let j = 1; j <= 4; j++) {
      const t = (j * Math.PI) / 8,
        r = 1.4 * Math.cos(t),
        q = arc(x, 7.27 + 1.091 * Math.sin(t), z, r, r, a);
      g.beam(p, q, 0.043, c.light, S.Bronze);
      p = q;
    }
  }
  g.ring(x, z, 2.63, 2.63, 6.27, 0.083, c.light, S.Lamp, 48);
  for (const dir of [-1, 1]) {
    g.box(x + dir * 1.55, 24.1, 0.26, 0.4, 0.4, 1.63, c.white);
    g.box(x + dir * 1.55, 24.1, 0.34, 0.46, 2, 0.08, c.gold, S.Bronze);
  }
  g.box(x, 24.16, 3.62, 0.5, 1.91, 0.18, c.white);
}

function library(g: Kit) {
  const x = 7.64,
    z = 20.56;
  g.round(x, z, 3.08, 0.08, 0.26, c.alabaster, S.Stone, 24, 3);
  g.round(x, z, 2.79, 0.34, 1.53, c.arch, S.Glass, 24);
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20,
      [X, , Z] = arc(x, 0, z, 2.83, 2.83, a);
    g.round(X, Z, 0.097, 0.35, 1.48, c.ivory, S.Wall, 6);
    g.box(X, Z, 0.25, 0.25, 1.77, 0.12, c.light);
  }
  g.round(x, z, 3.04, 1.9, 0.17, c.ivory, S.Wall, 24);
  g.round(x, z, 2.95, 2.07, 0.15, c.gold, S.Bronze, 24, 2.76);
  g.dome(x, z, 2.64, 2.64, 2.22, 1.86, 0x226fcc, S.Roof, 24, 6);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    for (let j = 0; j < 5; j++) {
      const at = (t: number) => arc(x, 2.225 + 1.9 * Math.sin(t), z, 2.662 * Math.cos(t), 2.662 * Math.cos(t), a);
      g.beam(at((j * Math.PI) / 12), at(((j + 1) * Math.PI) / 12), 0.046, c.gold, S.Bronze);
    }
  }
  g.round(x, z, 0.73, 4, 0.29, c.ivory, S.Wall, 18, 0.52);
  g.dome(x, z, 0.54, 0.54, 4.29, 0.46, c.surf, S.Glass, 16, 3);
  spire(g, x, z, 4.7, 0.61);
  g.box(x, z + 2.9, 2.61, 1.02, 0.06, 0.23, c.white);
  for (let i = -2; i <= 2; i++) g.box(x + i * 0.56, z + 3.13, 0.145, 0.19, 0.29, 1.39, c.white);
  g.prism(x, z + 3.01, 2.95, 1.17, 1.64, 0.58, 0.1, 1.17, c.roof, S.Roof);
}

function school(g: Kit) {
  wing(g, 10, 28.16, 9.15, 1.84, base, 4);
  wing(g, 5.6, 32.06, 2, 7.94, base, 3);
  wing(g, 14.1, 32.14, 1.76, 7.82, base, 3);
  wing(g, 10, 35.64, 9.39, 1.84, base, 3);
  wing(g, 8, 31.65, 2.4, 1.17, base, 1, c.ink);
  wing(g, 12.5, 31.65, 1.9, 1.1, base, 1, c.ink);
  for (let i = 0; i < 5; i++) g.box(10, 37.24 - i * 0.095, 2.2 - i * 0.08, 0.18, 0.04, 0.065 * (i + 1), c.alabaster);
  for (const d of [-1, 1]) {
    const x = 10 + d * 3.9;
    const y = wing(g, x, 35.87, 1.49, 1.68, base, 4, c.roof);
    g.prism(x, 35.87, 1.3, 1.33, y, 1.13, 0.17, 0.17, c.roof, S.Roof);
    spire(g, x, 35.87, y + 1.1, 0.43);
  }
  g.box(10, 35.9, 1.98, 1.82, 0.27, 3.68, c.ivory);
  g.box(10, 36.86, 1.18, 0.15, 0.34, 1.13, c.deep, S.Glass);
  for (const d of [-1, 1]) g.box(10 + d * 0.837, 36.9, 0.16, 0.23, 0.34, 3.56, c.arch);
  g.box(10, 35.9, 2.24, 2, 2.23, 0.13, c.gold);
  clock(g, 10, 36.85, 3.13, 0.63);
  g.box(10, 35.9, 2.26, 2.14, 3.91, 0.15, c.ink);
  g.prism(10, 35.9, 2.26, 2.13, 4.06, 1.32, 0.52, 0.49, c.roof, S.Roof);
  spire(g, 10, 35.9, 5.3, 0.91);
}

function stadium(g: Kit) {
  const x = 44,
    z = 24.2;
  g.round(x, z, 4.8, 0.055, 0.32, c.silver, S.Stone, 48, 4.92, 0.829);
  g.round(x, z, 4.49, 0.38, 0.046, 0xc84f49, S.Track, 48, 4.48, 0.795);
  for (let i = 0; i < 5; i++) g.ring(x, z, 4.36 - i * 0.158, 3.41 - i * 0.158, 0.443, 0.043, c.ivory, S.Wall, 48);
  g.round(x, z, 3.47, 0.446, 0.02, c.green, S.Lawn, 40, 3.47, 0.725);
  g.ring(x, z, 0.88, 0.88, 0.48, 0.048, c.ivory);
  for (const s of [-1, 1]) {
    g.flat(x + s * 2.57, z, 0.05, 2.94, 0.48, c.ivory);
    g.flat(x, z + s * 1.45, 5.21, 0.057, 0.481, c.ivory);
    g.flat(x + s * 2.08, z, 0.05, 1.46, 0.483, c.ivory);
    for (const a of [-1, 1]) {
      g.flat(x + s * 2.33, z + a * 0.73, 0.5, 0.05, 0.485, c.ivory);
      g.box(x + s * 2.6, z + a * 0.56, 0.065, 0.065, 0.45, 0.54, c.white);
    }
    g.box(x + s * 2.6, z, 0.065, 1.17, 0.97, 0.066, c.white);
    const t0 = s > 0 ? 0.53 : Math.PI + 0.29,
      t1 = s > 0 ? Math.PI - 0.53 : Math.PI * 2 - 0.29;
    for (let i = 0; i < 22; i++) {
      const a = t0 + ((t1 - t0) * i) / 22,
        b = a + (t1 - t0) / 22;
      const pt = (t: number, y: number, r: number) => arc(x, y, z, r, r * 0.83, t);
      for (let j = 0; j < 4; j++) {
        const r = 4.26 + j * 0.157,
          y = 0.48 + j * 0.206;
        const color = (i + j * 3) % 7 < 2 ? c.ivory : j < 2 ? c.roof : c.azure;
        g.quad(pt(a, y, r), pt(b, y, r), pt(b, y + 0.2, r + 0.16), pt(a, y + 0.2, r + 0.16), color);
      }
      g.quad(pt(a, 1.31, 4.9), pt(b, 1.31, 4.9), pt(b, 0.13, 4.92), pt(a, 0.13, 4.92), c.alabaster);
      if (s < 0 || i < 4 || i > 17) {
        if (i % 2 === 0) g.beam(pt(a, 0.9, 4.85), pt(a, 2.35, 4.98), 0.095, c.white);
        g.quad(
          pt(a, 2.32, 5),
          pt(b, 2.32, 5),
          pt(b, 2.18, 3.86),
          pt(a, 2.18, 3.86),
          i % 4 === 0 ? c.surf : c.white,
          S.Roof,
        );
        g.quad(pt(a, 2.05, 3.85), pt(b, 2.05, 3.85), pt(b, 2.18, 3.86), pt(a, 2.18, 3.86), c.roof);
      }
      if (i % 3 === 0) g.beam(pt(a, 0.14, 4.93), pt(a, 1.31, 4.93), 0.105, c.arch);
    }
  }
  g.flat(x, z, 0.06, 2.94, 0.484, c.ivory);
  for (const s of [-1, 1]) {
    const X = x + s * 3.47,
      Z = z - 2.68;
    g.box(X, Z, 0.11, 0.11, 0.4, 3.27, c.silver);
    g.box(X, Z, 0.99, 0.19, 3.47, 0.5, c.ink);
    for (let j = 0; j < 5; j++) g.box(X - 0.36 + j * 0.181, Z + 0.1, 0.14, 0.069, 3.53, 0.354, c.light, S.Lamp);
  }
}

function plaza(g: Kit) {
  g.round(26, 30, 2.69, base, 0.095, c.ivory, S.Wall, 40);
  g.ring(26, 30, 2.56, 2.56, 0.164, 0.16, c.roof);
  g.ring(26, 30, 2.31, 2.31, 0.164, 0.043, c.gold);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    g.tri(
      arc(26, 0.168, 30, 1.03, 1.03, a - 0.144),
      arc(26, 0.168, 30, 1.03, 1.03, a + 0.144),
      arc(26, 0.168, 30, i % 4 ? 1.76 : 2.21, i % 4 ? 1.76 : 2.21, a),
      i % 4 ? c.arch : c.gold,
    );
  }
  fountain(g, 26, 30, 0.92, 0.16);
}
function fountain(g: Kit, x: number, z: number, r: number, y: number) {
  g.round(x, z, r, y, 0.14, c.alabaster, S.Wall, 20);
  g.round(x, z, r * 0.88, y + 0.14, 0.036, c.pool, S.Pool, 20);
  g.round(x, z, r * 0.2, y + 0.14, r * 0.92, c.white, S.Stone, 8, r * 0.105);
  g.round(x, z, r * 0.45, y + r * 0.69, r * 0.24, c.ivory, S.Wall, 14, r * 0.62);
  g.round(x, z, r * 0.55, y + r * 0.928, 0.035, c.surf, S.Pool, 14);
  g.round(x, z, r * 0.11, y + r * 0.93, r * 0.55, c.wave, S.Lamp, 8, 0.01);
}
function japaneseRoof(g: Kit, x: number, z: number, w: number, d: number, y: number, h: number, paint = c.deep) {
  g.prism(x, z, w, d, y, h, 0.62 * w, 0.096, paint, S.Roof);
  g.box(x, z, w + 0.036, d + 0.026, y - 0.055, 0.062, c.gold, S.Bronze);
  g.box(x, z, 0.69 * w, 0.13, y + h, 0.097, c.ink);
  for (const k of [-1, 1]) {
    const X = x + k * w * 0.42;
    g.beam([X, y + 0.032, z + d * 0.45], [x + k * w * 0.55, y + 0.186, z + d * 0.55], 0.082, c.gold);
    g.beam([X, y + 0.032, z - d * 0.45], [x + k * w * 0.55, y + 0.186, z - d * 0.55], 0.082, c.gold);
  }
}
function pavilion(g: Kit, x: number, z: number, w: number, d: number, y: number, paint = c.red) {
  g.box(x, z, w, d, y, 0.147, c.bark);
  g.box(x, z, w * 0.8, d * 0.8, y + 0.147, 0.73, c.ivory);
  for (let i = 0; i <= 4; i++) {
    for (const s of [-1, 1]) g.box(x + (i - 2) * w * 0.217, z + s * d * 0.424, 0.084, 0.099, y + 0.14, 0.86, paint);
  }
  g.box(x, z, w + 0.085, d + 0.085, y + 0.85, 0.09, paint);
  japaneseRoof(g, x, z, w * 1.23, d * 1.28, y + 0.972, 0.64);
}
function gate(g: Kit) {
  for (const s of [-1, 1]) {
    const x = 26 + s * 3.25;
    g.box(x, 38.04, 2.17, 1.9, 0.077, 1.41, c.ivory);
    g.box(x, 38.05, 2.3, 2, 1.44, 0.132, c.gold);
    for (let j = -1; j <= 1; j++) g.box(x + 0.5 * j, 39.01, 0.27, 0.05, 0.28, 0.79, c.window, S.Glass);
    g.round(x, 38.05, 0.84, 1.58, 0.55, c.alabaster, S.Wall, 12);
    g.dome(x, 38.05, 0.92, 0.92, 2.13, 0.85, c.roof, S.Roof, 16, 4);
    spire(g, x, 38.05, 2.92, 0.7);
    g.box(26 + s * 1.7, 38, 0.64, 0.82, 0.06, 2.01, c.white);
    g.box(26 + s * 1.69, 38.46, 0.33, 0.106, 0.36, 1.52, c.arch);
    g.box(26 + s * 1.7, 38, 0.8, 0.98, 1.79, 0.12, c.gold);
  }
  g.box(26, 38, 5.1, 0.86, 2, 0.3, c.ink);
  g.box(26, 38, 5.1, 0.97, 2.3, 0.14, c.ivory);
  g.prism(26, 38, 4.53, 1.01, 2.44, 0.53, 1.1, 0.68, c.roof, S.Roof);
  clock(g, 26, 38.54, 2.38, 0.39);
}
function mall(g: Kit) {
  for (let j = 0; j < 3; j++) {
    const z = 20.11 + j * 2.07;
    wing(g, 15.4, z, 4.51, 1.29, base, j === 0 ? 3 : 2, [c.roof, c.red, c.azure][j]);
    for (let i = 0; i < 11; i++) {
      const x = 13.25 + i * 0.43;
      g.quad(
        [x - 0.215, 0.92, z + 0.697],
        [x + 0.22, 0.92, z + 0.697],
        [x + 0.22, 0.682, z + 1],
        [x - 0.215, 0.682, z + 1],
        i % 2 ? c.ivory : [c.red, c.surf, c.orange][j],
      );
    }
  }
}
function gym(g: Kit) {
  wing(g, 42.09, 32.22, 5.74, 3.88, base, 2, c.ink, c.alabaster, false);
  for (let i = 0; i < 12; i++) {
    const pt = (t: number, s: number): Point => [
      42.09 + Math.cos(t) * 2.97,
      1.63 + 1.71 * Math.sin(t),
      32.22 + s * 2.035,
    ];
    const a = (i * Math.PI) / 12,
      b = ((i + 1) * Math.PI) / 12;
    g.quad(pt(a, 1), pt(a, -1), pt(b, -1), pt(b, 1), i === 6 ? c.surf : c.roof, S.Roof);
    for (const side of [-1, 1]) {
      g.tri([42.09, 1.63, 32.22 + side * 2.035], pt(a, side), pt(b, side), c.window, S.Glass);
      g.beam(pt(a, side), pt(b, side), 0.096, c.white);
    }
    if (i % 2 === 0) g.beam(pt(a, 1), pt(a, -1), 0.068, c.silver);
  }
}
function towerLight(g: Kit, x: number, z: number, h: number) {
  g.round(x, z, 0.26, 0.064, 0.23, c.white, S.Wall, 8, 0.18);
  g.round(x, z, 0.09, 0.29, h, c.arch, S.Wall, 6, 0.066);
  g.round(x, z, 0.235, 0.29 + h, 0.1, c.ink, S.Wall, 8);
  g.round(x, z, 0.162, 0.39 + h, 0.38, c.light, S.Lamp, 8);
  g.round(x, z, 0.259, 0.77 + h, 0.33, c.roof, S.Roof, 8, 0);
}
function dorm(g: Kit, x: number, z: number, w: number) {
  const top = wing(g, x, z, w, 3.44, base, 7, c.roof, c.alabaster, false);
  for (const d of [-1, 1]) {
    g.box(x + d * w * 0.4, z, w * 0.09, 3.85, base, top + 0.06, c.white);
    g.box(x + d * w * 0.4, z + 1.926, w * 0.056, 0.062, base, top + 0.06, c.gold, S.Bronze);
  }
  g.box(x, z, w * 0.57, 2.38, top, 0.21, c.roof, S.Roof);
  g.box(x, z, w * 0.63, 2.61, top + 0.22, 0.064, c.white);
}

function fixture(g: Kit, f: CampusFootprint) {
  const x = f.col + f.cols / 2,
    z = f.row + f.rows / 2;
  switch (f.id) {
    case 'power':
      powerTower(g);
      break;
    case 'library':
      library(g);
      break;
    case 'teaching':
      school(g);
      break;
    case 'arena':
      stadium(g);
      break;
    case 'gate':
      gate(g);
      break;
    case 'gym':
      gym(g);
      break;
    case 'plaza':
      plaza(g);
      break;
    case 'shops':
      mall(g);
      break;
    case 'dorm-a':
    case 'dorm-b':
      dorm(g, x, z, f.cols - 0.52);
      break;
    case 'dorm-link':
      g.box(x, z, 2.65, 1.21, 2.18, 0.68, c.window, S.Glass);
      g.box(x, z, 2.7, 1.26, 2.14, 0.096, c.gold);
      g.box(x, z, 2.74, 1.26, 2.86, 0.12, c.white);
      for (let j = 0; j < 5; j++) g.box(x - 1 + j * 0.5, z, 0.069, 1.24, 2.2, 0.66, c.white);
      break;
    case 'clubs':
      wing(g, 38.39, 18.18, 6, 1.95, base, 2, c.red, c.ivory);
      wing(g, 35.28, 22, 2.1, 5.59, base, 2, c.red, c.ivory);
      wing(g, 37.8, 23.6, 2, 2.24, base, 1, c.orange);
      for (let i = 0; i < 3; i++) flag(g, 36.8 + i * 0.63, 20.36, base, 1.65, [c.rose, c.roof, c.orange][i]);
      break;
    case 'exchange':
      wing(g, 43.49, 11.68, 4.75, 2.46, base, 3, c.purple);
      wing(g, 45.61, 15.46, 3.6, 4.29, base, 2, c.purple);
      g.round(42, 14, 1.65, 0.067, 1.68, c.window, S.Glass, 12);
      g.round(42, 14, 1.82, 1.74, 0.145, c.white, S.Wall, 12);
      g.dome(42, 14, 1.53, 1.53, 1.88, 1.26, c.lilac, S.Roof, 12, 4);
      break;
    case 'dining':
      wing(g, 36.55, 37.98, 7.11, 1.75, base, 2, c.red, c.ivory);
      wing(g, 36.5, 38.12, 2.63, 3.36, base, 2, c.orange, c.ivory);
      break;
    case 'hospital':
      wing(g, 35.45, 41.98, 4.56, 1.8, base, 2, c.roof, c.white, false);
      g.box(35.45, 42.93, 1.33, 0.23, 0.08, 1.62, c.white);
      g.box(35.45, 43.056, 0.25, 0.033, 0.61, 0.79, c.green);
      g.box(35.45, 43.056, 0.78, 0.037, 0.88, 0.25, c.green);
      break;
    case 'court-fountain':
      fountain(g, 10.59, 31.28, 0.745, 0.07);
      break;
    case 'teaching-annex':
      wing(g, 16.56, 32.29, 1.77, 1.81, base, 2);
      break;
    case 'services':
      wing(g, x, z, 1.7, 1.7, base, 2, c.azure);
      break;
    case 'pool':
      g.box(46.6, 32.13, 2.68, 3.8, 0.064, 0.19, c.ivory);
      g.flat(46.6, 32.13, 2.4, 3.48, 0.26, c.pool, S.Pool);
      for (let i = -2; i <= 2; i++) g.flat(46.6 + i * 0.45, 32.13, 0.039, 3.31, 0.267, i % 2 ? c.white : c.roof);
      g.box(47.08, 30.65, 0.24, 0.48, 0.26, 0.72, c.white);
      g.box(47.08, 30.96, 0.37, 1, 0.98, 0.065, c.silver);
      break;
    case 'dojo':
      pavilion(g, 34.07, 33, 1.73, 2.41, base, c.bark);
      break;
    case 'shrine':
      g.box(x, z, 4.7, 3.74, base, 0.35, c.zinc);
      pavilion(g, 13.25, 5.54, 3.56, 2.25, 0.4);
      japaneseRoof(g, 13.25, 5.54, 2.83, 2.09, 1.94, 0.75);
      spire(g, 13.25, 5.54, 2.67, 0.77);
      for (const s of [-1, 1]) towerLight(g, 13 + s * 1.38, 7.43, 0.48);
      break;
    case 'torii':
      for (const s of [-1, 1]) g.round(8 + s * 0.72, 11.7, 0.105, 0.079, 2, c.red, S.Wall, 8, 0.093);
      g.box(8, 11.7, 2.35, 0.186, 1.53, 0.123, c.red);
      g.box(8, 11.7, 2.59, 0.23, 1.96, 0.136, c.red);
      g.box(8, 11.7, 2.81, 0.25, 2.09, 0.102, c.ink);
      g.box(8, 11.83, 0.26, 0.07, 1.61, 0.39, c.gold);
      break;
    case 'onsen':
      for (const [X, Z, r] of [
        [9.78, 9.4, 1.57],
        [15.12, 10.09, 1.02],
      ]) {
        g.round(X, Z, r, 0.07, 0.29, c.zinc, S.Stone, 13, r * 0.91, 0.67);
        g.round(X, Z, r * 0.81, 0.36, 0.024, c.surf, S.Pool, 13, r * 0.78, 0.67);
        for (let i = 0; i < 9; i++) {
          const [a, , b] = arc(X, 0.28, Z, r * 0.89, r * 0.586, (i * tau) / 9);
          g.dome(a, b, 0.295, 0.28, 0.24, 0.18 + 0.191 * (i % 2), i % 2 ? c.arch : c.zinc, S.Stone, 6, 2);
        }
      }
      pavilion(g, 10.14, 8.17, 1.78, 1.29, base, c.bark);
      break;
    case 'tea':
      pavilion(g, 17.5, 9.5, 1.91, 1.44, base, c.bark);
      break;
    case 'plaza-flag-w':
    case 'plaza-flag-e':
      flag(g, x, z, 0.07, 2.35, f.id.endsWith('e') ? c.coral : c.roof);
      break;
    case 'field-light':
      towerLight(g, x, z, 2.8);
      break;
    case 'dining-lamp':
    case 'pier-beacon':
      towerLight(g, x, z, 1.1);
      break;
    case 'gate-west':
    case 'gate-east':
      g.round(x, z, 0.63, 0.07, 1.73, c.ivory, S.Wall, 10);
      g.round(x, z, 0.69, 1.8, 0.13, c.gold, S.Bronze, 10);
      g.dome(x, z, 0.62, 0.62, 1.93, 0.57, c.roof, S.Roof, 10, 3);
      spire(g, x, z, 2.47, 0.51);
      break;
    case 'gate-post-w':
    case 'gate-post-e':
      wing(g, x, z, 0.71, 0.79, base, 1);
      break;
    case 'volleyball':
      g.flat(x, z, 2, 1.88, 0.085, 0xffce83, S.Sand);
      for (const s of [-1, 1]) {
        g.box(x + s * 0.87, z, 0.052, 0.052, 0.07, 0.83, c.red);
        g.box(x, z + s * 0.82, 1.72, 0.033, 0.086, 0.017, c.white);
      }
      for (let i = 0; i < 3; i++) g.box(x, z, 1.74, 0.035, 0.54 + i * 0.11, 0.034, c.white);
      for (let i = -5; i <= 5; i++) g.box(x + i * 0.15, z, 0.024, 0.028, 0.54, 0.25, c.white);
      break;
    case 'rental':
      wing(g, x, z, 1.83, 1.16, base, 1, c.red);
      break;
    case 'beach-pavilion':
    case 'beach-shelter':
      g.round(x, z, 0.063, 0.06, 0.86, c.ivory, S.Wall, 7);
      for (let i = 0; i < 10; i++)
        g.tri(
          arc(x, 0.9, z, 0.729, 0.729, (i * tau) / 10),
          arc(x, 0.9, z, 0.729, 0.729, ((i + 1) * tau) / 10),
          [x, 1.33, z],
          i % 2 ? c.white : c.red,
        );
      break;
    case 'underground':
      g.prism(x, z, 1.706, 1.59, 0.075, 0.58, 1.41, 1.31, c.ink);
      g.flat(x, z, 1.29, 1.21, 0.66, c.silver);
      for (let i = 0; i < 4; i++) g.flat(x, z - 0.37 + 0.24 * i, 1.04, 0.11, 0.67, c.ink);
      break;
    default:
      if (!f.id.startsWith('canal-')) throw Error('未识别的校园建筑 ' + f.id);
      g.box(x, z, 0.81, 0.79, 0.07, 0.16, c.arch);
      g.prism(x, z, 0.48, 0.48, 0.23, 1.09, 0.31, 0.31, c.ivory);
      g.box(x, z, 0.53, 0.53, 1.29, 0.099, c.gold);
      g.round(x, z, 0.177, 1.39, 0.45, c.wave, S.Lamp, 6, 0);
  }
}

export function architecture() {
  const g = new Kit();
  buildings.forEach((b, i) => g.part(i + 1, () => fixture(g, b)));
  return g.finish();
}

// The four temporary massing studies use the existing footprints, without defining new destinations.
export function maquettes(plans: readonly PlannedBuilding[], preview = false) {
  const g = new Kit();
  plans.forEach((p, i) =>
    g.part(preview ? 253 : i + 100, () => {
      const w = p.cols,
        d = p.rows,
        x = p.col + w * 0.5,
        z = p.row + d * 0.5;
      g.box(x, z, w - 0.05, d - 0.05, 0.064, 0.145, c.surf, S.Plan);
      g.box(x, z, w - 0.145, d - 0.16, 0.209, 0.107, c.white);
      if (w === 2) {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) g.box(x + a * 0.61, z + b * 0.605, 0.109, 0.106, 0.316, 0.926, c.azure);
        g.prism(x, z, 1.76, 1.76, 1.237, 0.69, 0.19, 0.19, c.surf, S.Plan);
        g.box(x, z, 0.83, 0.34, 0.31, 0.39, c.deep);
        flag(g, x, z, 1.906, 0.856, c.red);
      } else if (w === 3) {
        g.round(x, z, 1.21, 0.316, 1.08, c.surf, S.Glass, 12);
        for (let j = 0; j < 12; j++) {
          const [a, , b] = arc(x, 0, z, 1.24, 1.24, (j * tau) / 12);
          g.box(a, b, 0.076, 0.086, 0.293, 1.163, c.white);
        }
        g.round(x, z, 1.34, 1.42, 0.11, c.white, S.Wall, 12);
        g.dome(x, z, 1.257, 1.257, 1.53, 0.828, c.wave, S.Plan, 12, 4);
        spire(g, x, z, 2.32, 0.787);
      } else if (w === 4) {
        wing(g, x, z, 3.27, 1.87, 0.316, 2, c.azure, c.white, false);
        g.box(x, z, 3.43, 2.08, 1.93, 0.098, c.surf, S.Plan);
        g.prism(x, z, 3.53, 2.35, 2.025, 0.45, 2.1, 0.4, c.roof, S.Roof);
      } else {
        wing(g, x, z, 4.3, 2.78, 0.316, 3, c.azure);
        g.round(x, z, 1.19, 2.44, 0.71, c.window, S.Glass, 16);
        g.round(x, z, 1.22, 3.14, 0.12, c.white, S.Wall, 16);
        g.dome(x, z, 1.18, 1.18, 3.26, 1.01, c.surf, S.Plan);
        spire(g, x, z, 4.2, 1);
        clock(g, x, z + 1.431, 1.534, 0.49);
      }
    }),
  );
  return g.finish();
}
