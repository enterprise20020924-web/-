import { lineOfTrees } from './gardens';
import {
  type Pixel,
  type Plate,
  type Pt,
  at,
  azure,
  blend,
  cream,
  deep,
  ellipse,
  gold,
  ice,
  ink,
  light,
  navy,
  neon,
  ocean,
  pearl,
  pi,
  red,
  rose,
  sky,
  slate,
  snow,
  sun,
  tau,
  white,
  windowLight,
} from './glasswork';
import { doors, house, link, stairs } from './quarters';
const R = Math.round;

import { banner } from './campus-life';
import { blueGrey, brass, ivory, shadow } from './facets';

function roof(s: Pixel, x: number, y: number) {
  // The twelve overlapping leaves share their vertices with the glazed slots.
  const spoke = (k: number) =>
    Array.from({ length: 10 }, (_, j): Pt => {
      const r = 0.36 + (j * 0.64) / 9,
        t = (k * tau) / 96 + 0.29 * (1 - r);
      return [R(x + 202 * r * Math.cos(t)), R(y - 63 * (1 - r * r) + 128 * r * Math.sin(t))];
    });
  const ribs = Array.from({ length: 97 }, (_, k) => spoke(k));
  const shell = [snow, ivory, 0xeff7f6, 0xdbeaf2, 0xc1d5e9, 0x9eb6d9, 0x7d96c2, 0x6076a6];
  const glass = [0xbdf5f5, ice, sky, 0x319ada, 0x2376bd, 0x2159a0, 0x204381, 0x22396d];
  s.oval(x, y, 202, 128, slate);
  for (let k = 0; k < 96; k++) {
    const face = k % 8,
      tone = R(2.5 * (1 + Math.cos((k * tau) / 96 - 0.64))),
      left = ribs[k],
      right = ribs[k + 1];
    for (let j = 0; j < 9; j++) {
      const pane = face < 2 || j === 7,
        edge = j === 8 || j === 0,
        level = tone + Number(edge || j === 7) + Number(face === 7 || face === 0);
      const A = left[j],
        B = right[j],
        C = right[j + 1],
        D = left[j + 1];
      s.poly([A, B, C, D], (pane ? glass : shell)[level]);
      if (pane) {
        s.line(...A, ...D, glass[tone + 2]);
        s.line(...A, ...B, glass[tone]);
        if (j === 7 && face >= 3 && face <= 5) s.line(...D, ...C, ice, 1, 0x56ebff);
      } else {
        if (face === 5) s.line(...A, ...D, shell[tone + 1]);
        if (j === 3 || j === 6) s.line(...A, ...B, shell[tone + 1]);
      }
    }
  }
  for (let k = 0; k < 96; k += 8) {
    const lit = k >= 32 && k < 84;
    for (const i of [k, k + 2]) {
      const rib = ribs[i];
      s.lineStrip(rib, shadow, i === k ? 3 : 5);
      s.lineStrip(
        rib.map(([u, v]): Pt => [u - 1, v - 1]),
        lit ? white : 0xd4e4f7,
        i === k ? 2 : 3,
        i === k ? 0x4884d0 : k % 24 ? 0x3eabd7 : 0xb580ff,
      );
      if (i !== k) s.lineStrip(rib.slice(5, 9), lit ? gold : brass, 1);
    }
    const [u, v] = ribs[k + 2][7];
    s.rect(u - 3, v - 2, 6, 4, navy);
    s.rect(u - 3, v - 3, 5, 3, brass);
    s.rect(u - 3, v - 3, 4, 1, cream, light);
    s.lineStrip(ribs[k + 1].slice(3, 7), lit ? white : ice, 1);
  }
  s.lineStrip(ellipse(x, y, 202, 128, 144), deep, 6);
  s.lineStrip(ellipse(x, y - 2, 202, 128, 144), 0xb0c7df, 3);
  s.lineStrip(ellipse(x, y - 2, 202, 128, 72, pi * 0.65, pi), ivory, 3);
  s.lineStrip(ellipse(x, y - 4, 201, 128, 144), gold, 1, 0x61f1ff);
}

function oculus(s: Pixel, x: number, y: number) {
  for (const [z, r, c] of [
    [0, 101, shadow],
    [2, 100, white],
    [4, 97, blueGrey],
    [6, 91, ivory],
    [7, 87, brass],
    [8, 84, 0x172f5d],
    [6, 78, 0x20568d],
    [4, 72, 0x3288bc],
    [3, 66, navy],
  ])
    s.oval(x, y - z, r, r * 0.54, c);
  for (let k = 0; k < 12; k++) {
    const t = (k * tau) / 12,
      u = Math.cos(t),
      v = Math.sin(t);
    s.lineStrip(ellipse(x, y - 4, 96, 51, 10, t + 0.045, 0.41), ocean, 3);
    s.lineStrip(ellipse(x, y - 5, 96, 51, 10, t + 0.045, 0.32), ice, 1, 0x308bc2);
    s.line(x + u * 63, y - 6 + v * 33, x + u * 91, y - 7 + v * 49, shadow, 5);
    s.line(x + u * 62, y - 8 + v * 33, x + u * 91, y - 9 + v * 49, ivory, 2);
  }
  // Seen through the skylight: the painted keys, centre court and suspended ribbon display.
  s.oval(x, y - 4, 62, 32, 0x185781);
  s.rect(x - 49, y - 25, 99, 43, deep);
  s.rect(x - 47, y - 24, 95, 41, snow);
  s.rect(x - 46, y - 23, 93, 39, 0x3eb3bb);
  for (const side of [-1, 1]) {
    const key = x + side * 29;
    s.lineStrip(ellipse(x + side * 44, y - 4, 26, 16, 28, (side * pi) / 2, pi), snow);
    s.rect(side < 0 ? x - 46 : key, y - 11, 18, 15, snow);
    s.rect(side < 0 ? x - 46 : key + 1, y - 10, 17, 13, side < 0 ? azure : rose);
    s.lineStrip(ellipse(key, y - 4, 7, 7, 16), ivory);
    s.rect(x + side * 43, y - 8, 2, 9, deep);
    s.rect(x + side * 43, y - 9, 2, 8, ivory);
    s.oval(x + side * 40, y - 5, 2, 1, gold);
  }
  s.rect(x, y - 23, 1, 39, snow);
  s.oval(x, y - 4, 10, 8, ocean);
  s.lineStrip(ellipse(x, y - 4, 10, 8, 26), snow);
  s.badge(x, y - 4, 6);
  s.lineStrip(ellipse(x, y - 6, 64, 33, 96), deep, 6);
  s.lineStrip(ellipse(x, y - 9, 64, 33, 96), ivory, 2);
  for (let k = 0; k < 24; k++) {
    const t = (k * tau) / 24;
    s.lineStrip(ellipse(x, y - 6, 64, 33, 6, t + 0.03, 0.18), k % 6 ? sky : sun, 2, k % 6 ? neon : light);
  }
  // Reflections are clipped to the glazing, leaving the score ribbon visible underneath.
  for (let j = -42; j <= 42; j++) {
    const span = R(81 * Math.sqrt(1 - (j / 42) ** 2));
    for (const [start, width] of [
      [-58, 10],
      [-44, 3],
      [26, 5],
      [56, 2],
    ]) {
      const u = start - R(j / 2);
      for (let i = Math.max(-span, u); i < Math.min(span, u + width); i++) {
        const index = (y - 8 + j) * s.width + x + i;
        s.color[index] = blend(s.color[index], 0xd4faff, 0.38);
      }
    }
  }
  s.lineStrip(ellipse(x, y - 8, 84, 45, 60, pi, pi * 0.62), white, 2);
}

export function dome(p: Plate) {
  for (const side of [-1, 1]) {
    house(p, 39, 413 + side * 67, 368, 92, 22, 4, { style: 'glass', roof: 'slate', porch: true });
    link(p, 413 + 67 * side, 312, 7, 88, 6);
    lineOfTrees(p, at(367 + side * 67, 390), at(458 + side * 67, 390), 9, 16);
  }
  p.block(39, 413, 159, 202, 202, 66, (s, x, b, w, d, h) => {
    const a = x + R(w / 2),
      y = b - R(d / 2);
    const rim = (r: number, z: number) => ellipse(a, y - z, r, r * 0.565, 112, 0, pi);
    for (let j = 0; j <= 44; j++) {
      const c = j < 3 ? navy : j < 7 ? pearl : j < 10 ? white : j % 9 < 3 ? 0x152f69 : j % 9 === 4 ? sky : azure;
      s.oval(a, y - j, 195, 110, c);
    }
    for (let i = 0; i <= 80; i++) {
      const t = (pi * i) / 80,
        u = a + R(195 * Math.cos(t)),
        v = y + R(110 * Math.sin(t));
      s.rect(u, v - 35, 1, 26, ice, i % 3 === 0 ? light : 0);
      if (i % 2 === 0) {
        s.line(u, v - 6, u + 3, v - 44, ink, 6);
        s.line(u - 1, v - 6, u + 2, v - 44, u < a ? cream : blueGrey, 4);
        s.line(u - 2, v - 7, u + 1, v - 44, white);
      }
    }
    for (const z of [10, 21, 34, 41]) {
      s.lineStrip(rim(196, z), navy, 5);
      s.lineStrip(rim(196, z + 2), white, 3, z === 34 ? neon : 0);
    }
    roof(s, a, y - 41);
    oculus(s, a, y - h + 5);
    const door = y + 109;
    doors(s, a, door, 72, 24, gold);
    s.rect(a - 52, door - 39, 105, 18, white);
    s.rect(a - 49, door - 38, 99, 15, deep);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 7; k++)
        s.rect(
          a + side * (18 + k * 4),
          door - 35 + (k % 3),
          3,
          9 - (k % 3),
          side === -1 ? azure : rose,
          side === -1 ? neon : rose,
        );
    }
    for (const offset of [-9, 1]) {
      for (const dz of [0, 5, 10]) s.rect(a + offset, door - 36 + dz, 8, 2, sun, windowLight);
      s.rect(a + offset + 6, door - 36, 2, 12, sun, windowLight);
    }
    s.rect(a + 1, door - 36, 2, 6, sun, windowLight);
    stairs(s, a - 42, door, 84, 4);
  });
  for (const t of [-1, 1])
    for (let j = 0; j < 5; j++) banner(p, ...at(413 + t * (29 + 9 * j), 49 + 5.4 * j), 20, j % 2 === 1 ? red : ocean);
}
