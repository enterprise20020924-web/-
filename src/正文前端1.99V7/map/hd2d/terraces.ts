import { type Plate, at, blend, blush, ellipse, light, lottery, snow, sun, tau, W } from './glasswork';
import { shoreLots } from './grounds';
import { human } from './campus-life';
import { paved } from './promenade';
import { hedge } from './gardens';

function terrace(p: Plate, west: number, south: number, east: number, north: number) {
  const [x, y] = at(west + 3, north - 3),
    [r, b] = at(east - 3, south + 3);
  const rnd = lottery(1 + y * W + x);
  const stone =
    south < 0 ? [0xd7dbcd, 0xcfd7cf, 0xc7d4d1, 0xbeced1, 0xb6c7cf] : [0xeee1c8, 0xe6dcc9, 0xddd7c9, 0xd6d2ca, 0xcccaca];
  const slab = (drop: number, color: number) =>
    p.poly(
      [
        [x + 10, y + drop],
        [r - 10, y + drop],
        [r, y + 5 + drop],
        [r, b - 7 + drop],
        [r - 10, b - 2 + drop],
        [x + 10, b - 2 + drop],
        [x, b - 7 + drop],
        [x, y + 5 + drop],
      ],
      color,
    );
  slab(2, 0x798aa4);
  slab(0, 0xe2d9c4);
  p.rect(x, y + 5, 2, b - y - 12, 0xffefca);
  p.rect(r - 2, y + 5, 3, b - y - 12, 0x98a9b8);

  const depth = b - y - 8,
    rows = Math.round(depth / 7);
  for (let j = 0; j < rows; j++) {
    const top = y + 3 + Math.round((j * depth) / rows),
      end = y + 3 + Math.round(((j + 1) * depth) / rows);
    const coast = south < 0 ? rows - j - 1 : j;
    for (let a = x + 6; a < r - 5; ) {
      let w = 12 + Math.floor(rnd() * 13);
      if (r - 5 - a - w < 6) w = r - 5 - a;
      const tone = Math.round(0.45 * (1 - Math.cos((a - x) * 0.035 + j / rows)) + (1.6 * j) / rows + rnd() * 1.4);
      // The sea-facing courses carry a shallow wave in the colour of the stone.
      const tide = 1.4 + 0.65 * Math.sin(a / 34) + 0.55 * Math.sin(a / 57);
      const face = coast < tide ? blend(stone[tone], 0x82afbc, 0.35) : stone[tone];
      p.rect(a, top, w, end - top, face);
      if (rnd() < 0.36) {
        const seam = blend(face, 0x787c9b, 0.24);
        p.rect(a + w - 1, top, 1, end - top, seam);
        p.rect(a, end - 1, w - 1, 1, seam);
      }
      if (rnd() < 0.25) p.rect(a + 1, top, Math.round(w * 0.46), 1, blend(face, snow, 0.34));
      a += w;
    }
  }

  for (const [v, sy] of [
    [y, 1],
    [b - 3, -1],
  ]) {
    p.rect(x + 10, v, r - x - 20, 1, sy > 0 ? snow : 0xb2adb0);
    for (let a = x + 23; a < r - 21; a += 18 + Math.round(rnd() * 8)) {
      p.rect(a, v + sy - 1, 1, 3, 0xb8ae9e);
      if (rnd() < 0.18) {
        p.rect(a - 5, v + sy - 1, 11, 3, 0x93abaf);
        for (let i = -3; i <= 3; i += 2) p.dot(a + i, v + sy, 0x506681);
      }
    }
    for (const [u, sx] of [
      [x, 1],
      [r, -1],
    ]) {
      p.line(u, v + sy * 5, u + sx * 10, v, 0x617597, 2);
      p.line(u + sx, v + sy * 6, u + sx * 11, v + sy, 0x98b5bf, 2);
      p.line(u + sx * 2, v + sy * 5, u + sx * 10, v + sy, snow);
      p.rect(u + sx * 11 - 1, v + sy, 3, 1, 0xc38953);
    }
  }
}

// Flush stonework can run under a foundation. Raised furniture stays on the promenade.
function windRose(p: Plate, x: number, y: number, radius: number) {
  for (const [k, color] of [
    [1, 0x819fad],
    [0.97, 0xffebc4],
    [0.91, 0xb7a984],
    [0.85, 0xe1ddc9],
    [0.75, 0xbad3d4],
  ])
    p.oval(x, y, radius * k, radius * 0.57 * k, color);
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8,
      dx = Math.cos(a) * radius,
      dy = Math.sin(a) * radius,
      span = j % 2 ? 0.56 : 0.88;
    for (const sign of [-1, 1])
      p.poly(
        [
          [x, y],
          [x + dx * span, y + dy * span * 0.57],
          [x + dx * 0.2 - sign * dy * 0.13, y + (dy * 0.2 + sign * dx * 0.13) * 0.57],
        ],
        sign === 1 ? 0x73a9b7 : 0xfff0c8,
      );
  }
  p.oval(x, y, radius * 0.16, radius * 0.09, 0xbf905d);
  p.oval(x, y, radius * 0.1, radius * 0.057, snow);
}

export function waterfrontCourts(p: Plate) {
  const [[west, south, east, north], ...northBank] = shoreLots;
  const mid = (west + east) / 2,
    axis = (north + south) / 2;
  const [x, y] = at(mid, axis);
  paved(p, -356, -501, 412, 188, 0xb5c1c8, 14);
  paved(p, 310, 697, 418, 84, 0xbccbd1, 14);
  paved(p, 410, 639, 280, 50, 0xc3bfba, 15);
  for (const [e, from, to] of [
    [105, 646, 730],
    [270, 614, 680],
    [514, 614, 715],
  ]) {
    paved(p, e, (from + to) / 2, 15, to - from, 0xe6d6bb, 8);
    const [u, v] = at(e, from + 20);
    for (const k of [-1, 1]) p.lamp(u + 16 * k, v);
  }
  for (const e of [-542, -161]) {
    for (let i = 0; i < 3; i++) {
      const [u, v] = at(e, axis + i * 42 - 42);
      hedge(p, u - 5, v - 13, 11, 26, u + v, i === 1 ? sun : blush);
      p.lamp(u, v + 19);
    }
  }
  hedge(p, ...at(-298, -424), 138, 5, 298, blush);
  for (const e of [126, 218, 296, 414]) hedge(p, ...at(e, 676), 75, 4, e, sun);
  for (const [w, s, e, n] of shoreLots) {
    for (let j = w + 6; j < e; j += 20) {
      const [u, v] = at(j, s - 3);
      p.rect(u, v, 16, 2, 0xdbe7de, 0x51c8e1);
      p.rect(u, at(j, n + 3)[1], 16, 2, 0xffedc8, light);
    }
  }
  terrace(p, west - 2, south - 3, east + 2, north + 3);
  // A pair of inlaid wave courses connects the three courts across the same buildable surface.
  for (const side of [-1, 1]) {
    for (let i = 6; i < east - west - 8; i++) {
      const swell = Math.sin((i - 92) * 0.029);
      const u = x + i * side,
        v = y + side * Math.round(swell * (17 + 8 * Math.sin(i / 49)));
      p.rect(u, v - 6, 1, 13, 0xdfe5d7);
      p.rect(u, v - 4, 1, 9, 0x8ab6be);
      p.rect(u, v - 2, 1, 5, 0xadd5d6);
      if (i % 18 < 3) p.rect(u, v - 4, 1, 9, 0xc6e0da);
      p.dot(u, v + 7, 0xb6a17d);
    }
  }
  const edges = [west, mid - 80, mid + 80, east];
  for (let i = 1; i < edges.length; i++) {
    const l = edges[i - 1],
      r = edges[i];
    const [u] = at((l + r) / 2, axis);
    for (const s of [-1, 1]) {
      const v = y + s * 52;
      p.rect(u - (r - l) + 16, v, (r - l) * 2 - 32, 2, 0x93aeb5);
      p.rect(u - (r - l) + 16, v - 1, (r - l) * 2 - 32, 1, snow);
      for (let j = -1; j < 2; j++) p.oval(u + j * 9, v, j ? 2 : 4, j ? 1 : 2, 0xcf9f61);
    }
    if (i === 2) continue;
    windRose(p, u, y, 30);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const u = x + s * (62 + j * 8),
        v = y - 12 + j * 8;
      p.poly(
        [
          [u, v],
          [x + s * (139 - j * 16), v - 8],
          [u + s * 16, v + 5],
        ],
        j === 1 ? 0xfce9bd : 0x649aaa,
      );
    }
    p.lineStrip(ellipse(x, y, 76, 43, 32, (s * tau) / 4 - 0.81, 1.62), 0x90b3bf, 2);
  }
  windRose(p, x, y, 60);

  for (const [l, b, r, t] of northBank) {
    terrace(p, l - 2, b - 3, r + 2, t + 3);
    const [u, v] = at((l + r) / 2, (t + b) / 2);
    for (const s of [-1, 1]) {
      p.line(u + s * 18, v, u + s * (r - l - 23), v, 0xc1afa0);
      p.line(u + s * 18, v - 1, u + s * (r - l - 23), v - 1, snow);
    }
    windRose(p, u, v, 22);
  }
  for (const e of [-480, -350, -220]) {
    const [u, v] = at(e, -439);
    for (const s of [-1, 1]) {
      const a = u + s * 23;
      p.lamp(a + s * 13, v);
      p.rect(a - 9, v - 3, 19, 6, 0x627891);
      p.rect(a - 9, v - 5, 19, 5, 0xb17659);
      p.rect(a - 9, v - 5, 19, 1, 0xffd294);
      p.rect(a - 9, v - 2, 19, 1, 0xe7af70);
      p.dot(a + 7, v, snow, light);
    }
    human(p, u + 4, v + 1, Math.abs(e) % 6);
    human(p, u - 3, v + 2, 1);
  }
}
