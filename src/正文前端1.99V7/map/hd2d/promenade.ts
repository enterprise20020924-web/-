import {
  type Plate,
  type Pixel,
  at,
  tau,
  lottery,
  blend,
  ink,
  deep,
  navy,
  silver,
  pearl,
  stone,
  snow,
  white,
  cream,
  sand,
  gold,
  pool,
  red,
  rose,
  neon,
} from './glasswork';
const R = Math.round;

import { tree } from './gardens';
import { car, human } from './campus-life';
// A centreline belongs to the entire block. Perpendicular streets meet at the same integer node.
type Street = ['E' | 'N', number, number, number, number];
export const streets: Street[] = [
  ['E', 408, -562, 550, 15],
  ['E', 151, -562, -320, 12],
  ['E', 12, 113, 550, 14],
  ['E', -214, -562, 550, 18],
  ['E', -407, -562, -121, 13],
  ['E', -407, 113, 330, 13],
  ['E', -268, 330, 550, 11],
  ['E', 646, 92, 270, 10],
  ['E', 614, 270, 550, 10],
  ['N', -562, -595, 408, 14],
  ['N', -320, -407, 408, 11],
  ['N', -121, -407, -214, 12],
  ['N', 113, -407, 408, 11],
  ['N', 92, 408, 646, 10],
  ['N', 270, -214, 646, 13],
  ['N', 403, -214, 12, 11],
  ['N', 550, -268, 614, 13],
  ['N', 330, -407, -214, 11],
  ['E', -595, -562, -150, 12],
  ['N', -150, -595, -407, 11],
];
const junctions = streets.flatMap(([dir, y, x1, x2, w]) =>
  dir !== 'E'
    ? []
    : streets.flatMap(([vertical, x, y1, y2, d]) =>
        vertical === 'N' && x >= x1 && x <= x2 && y >= y1 && y <= y2
          ? [{ x, y, w, d, arms: [x > x1, x < x2, y > y1, y < y2] }]
          : [],
      ),
);

const asphalt = 0x505e7b;
function streetBrush(p: Plate, x: number, y: number, vert: boolean) {
  return (u: number, v: number, w: number, h: number, c: number, l = 0) =>
    vert ? p.rect(x + v, y + u, h, w, c, l) : p.rect(x + u, y + v, w, h, c, l);
}

function crossing(p: Plate, x: number, y: number, vert: boolean, radius: number, side: number) {
  const strip = streetBrush(p, x, y, vert);
  strip(-4, -radius, 9, radius * 2 + 1, asphalt);
  for (let i = 1 - radius; i < radius; i += 3) {
    strip(-2, i, 5, 1, snow);
    strip(-2, i + 1, 5, 1, pearl);
  }
  strip(4 * side, side < 0 ? 1 : 1 - radius, 1, radius - 1, cream);
  for (const s of [-1, 1]) {
    const curb = s * (radius + 1);
    strip(-2, curb, 5, 1, cream);
    strip(-2, curb + s, 5, 1, 0xf6bb5b);
    strip(-2, curb + 2 * s, 5, 1, 0xc58d58);
    strip(2 * side, curb, 1, 1, pool, neon);
  }
}

function roads(p: Plate) {
  const rnd = lottery(614287);
  const blocked = (a: number, b: number) =>
    junctions.some(q => Math.abs(a - q.x) < q.d / 2 + 10 && Math.abs(b - q.y) < q.w / 2 + 10);
  for (const [index, [dir, fix, begin, end, wide]] of streets.entries()) {
    const vert = dir === 'N',
      length = end - begin;
    const [x, y] = vert ? at(fix, end) : at(begin, fix);
    const n = vert ? at(0, begin)[1] - y : at(end, 0)[0] - x;
    const radius = vert ? wide : R(wide * 0.57);
    const strip = streetBrush(p, x, y, vert);
    strip(0, -radius, n, radius * 2 + 1, asphalt);
    strip(1, wide >= 15 ? -1 : 0, n - 2, 1, 0xffc562);
    if (wide >= 15) strip(1, 1, n - 2, 1, 0xffd47a);
    for (const s of [-1, 1]) {
      // Across each kerb, positive offsets run from the gutter out to the paving.
      const edge = (u: number, v: number, w: number, h: number, c: number) =>
        strip(u, s * (radius + v) - (s < 0 ? h - 1 : 0), w, h, c);
      edge(0, -1, n, 2, s < 0 ? 0x33405e : 0x404c69);
      edge(0, 1, n, 1, s < 0 ? 0x82788a : cream);
      edge(0, 2, n, 1, s < 0 ? cream : 0xbd9c83);
      edge(0, 3, n, 4, 0xdecab2);
      edge(0, 6, n, 1, s < 0 ? 0xffeac4 : 0xb3a3a0);
      edge(0, 7, n, 1, 0x666680);
      for (let j = 0, slab = index; j + 11 < n; j += 12, slab++) {
        edge(j, 3, 1, 4, 0xab9592);
        if (slab % 3 === 1) edge(j + 1, 3, 11, 3, 0xecd6ba);
        edge(j + 1, 3, 5, 1, 0xffe3ba);
        if ((slab + 2 * s) % 7 === 0) {
          edge(j + 3, -1, 7, 2, deep);
          for (let t = 4; t < 10; t += 2) edge(j + t, -1, 1, 2, 0x76849e);
        }
        if (wide >= 13) strip(j, s * R(radius * 0.51), 6, 1, 0xbecdd6);
      }
    }
    for (let j = 13; j < length - 6; j += 16) {
      const a = vert ? fix : begin + j,
        b = vert ? end - j : fix;
      if (blocked(a, b) || (Math.abs(a) < 44 && fix === -214)) continue;
      const i = R(j / 16);
      for (let k = 0; k < 2; k++) {
        const side = k ? 1 : -1;
        const px = R(vert ? x + side * (radius + 5) : x + j * 2),
          py = R(vert ? y + j * 1.14 : y + side * (radius + 5));
        if ((i + k) % 3 === 1) p.lamp(px, py, 10 + wide * 0.22);
        else {
          p.rect(px - 3, py - 1, 7, 4, 0x786575);
          p.rect(px - 3, py - 1, 6, 3, stone);
          p.rect(px - 2, py, 5, 2, 0x594453);
          p.dot(px - 2, py, 0x84945c);
          p.dot(px + 1, py + 1, 0x456b56);
          tree(p, px, py + 1, 13 + R(rnd() * 4), i % 11 === 2 ? 3 : k);
        }
      }
      if (rnd() < 0.13)
        human(p, vert ? x - radius - 4 : R(x + j * 2) - 6, vert ? R(y + j * 1.14) + 5 : y - radius - 3, i);
      if (rnd() < 0.255)
        car(
          p,
          vert ? x + (i % 2 ? 6 : -6) : x + R(j * 2),
          vert ? y + R(j * 1.14) : y + (i % 2 ? 4 : -4),
          vert,
          (i + index) % 6,
        );
    }
  }
  for (const { x, y, w, d, arms } of junctions) {
    const [a, b] = at(x, y),
      h = R(w * 0.57);
    p.rect(a - d - 2, b - h - 2, 2 * d + 5, 2 * h + 5, 0x343f5d);
    p.rect(a - d, b - h, 2 * d + 1, 2 * h + 1, asphalt);
    for (let j = 0; j < 4; j++) {
      const s = j % 2 ? 1 : -1;
      if (!arms[j]) {
        if (j < 2) p.rect(a + s * d, b - h, 1, 2 * h + 1, stone);
        else p.rect(a - d, b - s * h, d * 2 + 1, 1, stone);
      } else if (j < 2) crossing(p, a + s * (d + 4), b, false, h, s);
      else crossing(p, a, b - s * (h + 4), true, d, -s);
    }
    for (const s of [-1, 1]) {
      const ux = a + s * (d + 3),
        uy = b + s * (h + 3);
      p.place(uy, () => {
        p.shade(ux + 2, uy, 3, 1, 0.4);
        p.rect(ux - 1, uy - 1, 3, 2, deep);
        p.rect(ux - 1, uy - 7, 1, 6, silver);
        p.rect(ux, uy - 7, 1, 8, ink);
        p.rect(ux - 2, uy - 12, 4, 7, ink);
        p.rect(ux - 2, uy - 12, 3, 1, gold);
        p.rect(ux - 1, uy - 11, 2, 2, s < 0 ? red : 0x713644, s < 0 ? rose : 0);
        p.rect(ux - 1, uy - 8, 2, 2, s > 0 ? pool : 0x205362, s > 0 ? neon : 0);
        p.dot(ux - 1, uy - (s < 0 ? 11 : 8), snow, s < 0 ? rose : neon);
      });
    }
  }
  const [x, y] = at(0, -214);
  for (const s of [-1, 1]) {
    p.rect(x + s * 29 - 5, y - 10, 11, 21, asphalt);
    for (let i = 0; i < 7; i++) {
      p.rect(x + s * 29 - 4, y - 10 + i * 3, 8, 1, white);
      p.rect(x + s * 29 - 4, y - 9 + i * 3, 8, 1, pearl);
    }
  }
}
export function paved(p: Plate, e: number, n: number, w: number, d: number, c: number, grid = 13) {
  const [x, y] = at(e - w / 2, n + d / 2),
    [u, v] = at(e + w / 2, n - d / 2);
  p.rect(x, y, u - x, v - y, blend(c, 0x454467, 0.38));
  p.rect(x + 1, y + 1, u - x - 2, v - y - 2, c);
  const step = R(grid * 0.61),
    warmEdge = blend(c, 0xfff4d9, 0.62),
    bevel = blend(c, 0xfff4d9, 0.3),
    pale = blend(c, 0xffedc4, 0.17),
    cool = blend(c, 0x8381a0, 0.09),
    joint = blend(c, 0x60557d, 0.17);
  for (let j = y + 5, row = 0; j < v - 4; j += step, row++) {
    const height = Math.min(step, v - j - 3);
    p.rect(x + 2, j, u - x - 4, 1, joint);
    p.rect(x + 2, j + 1, u - x - 4, 1, bevel);
    for (let i = x + 5 + (row % 2) * R(grid / 2), col = 0; i < u - 5; i += grid, col++) {
      p.rect(i, j, 1, height, joint);
      const tile = (col + row * 3) % 8;
      if (tile === 1 || tile === 4)
        p.rect(i + 1, j + 2, Math.min(grid - 1, u - i - 4), height - 2, tile === 1 ? pale : cool);
    }
  }
  p.rect(x + 2, y + 2, u - x - 4, 1, warmEdge);
  p.rect(x + 2, y + 2, 1, v - y - 4, warmEdge);
  p.rect(x + 2, v - 3, u - x - 4, 1, joint);
  p.rect(u - 3, y + 2, 1, v - y - 4, joint);
}
export function medallion(p: Pixel, x: number, y: number, r: number) {
  for (const [f, k] of [
    [1, 0x675e64],
    [0.98, cream],
    [0.94, sand],
    [0.91, 0xf6e9c9],
    [0.82, 0xd8b776],
    [0.75, 0xfbeecf],
    [0.68, 0xbf9a69],
    [0.64, 0xeee0c2],
  ])
    p.oval(x, y, r * f, r * 0.57 * f, k);
  for (let j = 0; j < 32; j++) {
    const a = (j * tau) / 32,
      u = Math.cos(a) * r,
      v = Math.sin(a) * r * 0.57;
    p.line(x + u * 0.67, y + v * 0.67, x + u * 0.962, y + v * 0.962, j % 4 ? 0xd3b382 : 0x907153);
    if (j % 4) continue;
    p.poly(
      [
        [x, y],
        [x + u * 0.4 - v * 0.22, y + v * 0.4 + u * 0.07],
        [x + u * 0.95, y + v * 0.95],
        [x + u * 0.4 + v * 0.22, y + v * 0.4 - u * 0.07],
      ],
      0xa27742,
    );
    p.poly(
      [
        [x, y],
        [x + u * 0.42 - v * 0.133, y + v * 0.42 + u * 0.044],
        [x + u * 0.87, y + v * 0.87],
        [x + u * 0.43 + v * 0.133, y + v * 0.43 - u * 0.044],
      ],
      0x387d9f,
    );
    const side = v > u * 0.57 ? 1 : -1;
    p.poly(
      [
        [x, y],
        [x + u * 0.42 - side * v * 0.133, y + v * 0.42 + side * u * 0.044],
        [x + u * 0.87, y + v * 0.87],
      ],
      0x7bced1,
    );
  }
  p.oval(x, y, r * 0.125, r * 0.071, 0x916347);
  p.oval(x, y, r * 0.095, r * 0.054, cream);
  p.oval(x, y, r * 0.06, r * 0.034, 0x35789b);
  p.dot(x - R(r * 0.03), y - R(r * 0.02), snow);
}

export function* promenade(p: Plate) {
  for (const [x0, y0, x1, y1, tint] of [
    [-562, -407, -320, -214, 0xb7c4c3],
    [-320, -407, -121, -214, 0xb3c6cf],
    [-562, -214, -320, 151, 0xc7c3c1],
    [-562, 151, -320, 408, 0xcbc8bd],
    [-320, -214, -207, 408, 0xd39e79],
    [-207, -214, -121, -138, 0xcdc7b3],
    [-121, -407, 113, -214, 0xb3c2c5],
    [-121, -214, 113, 408, 0xb7c4cf],
    [113, -407, 330, -214, 0xd8c1a8],
    [330, -268, 550, -214, 0xbbc5ca],
    [113, -214, 270, 12, 0xc9c0b9],
    [270, -214, 403, 12, 0xa4b6c7],
    [403, -214, 550, 12, 0xb1c6d0],
    [113, 12, 270, 408, 0xddd1bf],
    [270, 12, 550, 408, 0x9db2c5],
    [92, 408, 270, 646, 0xbac7c8],
    [270, 408, 550, 614, 0xddccb6],
  ])
    paved(p, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, tint, 17);
  yield;
  roads(p);
}
export function plazas(p: Plate) {
  for (const [x, y, w, d, k] of [
    [0, 0, 136, 144, 0xebdfc4],
    [0, 280, 171, 165, 0xe0ddd0],
    [0, -434, 159, 27, 0xe2dbce],
    [-437, 272, 221, 181, 0xe6dbc8],
    [-440, -20, 211, 293, 0xdcd5c9],
    [-440, -306, 219, 136, 0xd7cec1],
    [-190, -310, 117, 131, 0xe7dfd0],
    [-260, 278, 97, 149, 0xe8d8c3],
    [184, 196, 122, 287, 0xe1cfb1],
    [187, 540, 161, 209, 0xe4d5bf],
    [384, 513, 170, 176, 0xe8d8bc],
    [336, -137, 117, 120, 0xd9d8c8],
    [479, -130, 119, 122, 0xd4d7cf],
    [180, -121, 114, 132, 0xdfd0b1],
    [228, -326, 187, 150, 0xe5d3b4],
  ])
    paved(p, x, y, w, d, k);
  const [x, y] = at(0, 0);
  medallion(p, x, y, 137);
  const [u, v] = at(413, 159);
  for (const [r, k] of [
    [247, navy],
    [245, silver],
    [240, pearl],
    [237, snow],
    [230, 0xb6ad95],
    [228, stone],
    [221, silver],
  ])
    p.oval(u, v, r, 0.57 * r, k);
  for (let j = 0; j < 60; j++) {
    const a = (tau * j) / 60,
      A = R(239 * Math.cos(a)),
      B = R(135 * Math.sin(a));
    p.line(u + A, v + B, u + A * 0.79, v + B * 0.79, j % 2 ? silver : cream, 2);
    if (j % 3 === 0 && Math.abs(A) > 90) tree(p, u + A, v + B, 14, j % 4 === 0 ? 3 : 1);
  }
  for (const [a, b, r] of [
    [187, 462, 43],
    [384, 451, 41],
    [164, 202, 44],
    [-260, 206, 24],
    [-437, 184, 21],
    [0, -361, 29],
  ])
    medallion(p, ...at(a, b), r);
}
