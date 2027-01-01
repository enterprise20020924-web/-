import {
  type Pixel,
  type Pt,
  azure,
  blend,
  ice,
  lagoon,
  light,
  neon,
  ocean,
  sky,
  white,
  windowLight,
} from './glasswork';

const R = Math.round;
export const ivory = 0xfffaed,
  chalk = 0xeeeef1,
  marble = 0xd4deeb,
  blueGrey = 0x9eafc8,
  pewter = 0x647b9f,
  shadow = 0x253d65;
export const brass = 0xdba65b,
  gilt = 0xffe198,
  honey = 0xa46f3c;

const marine = [0x192f58, 0x244b7c, 0x2d609c, 0x397bc1, 0x5095d7, 0x70b7ef, 0x99d8f6, 0xd2f4fc];
const lapis = [0x132955, 0x1c3b75, 0x205194, 0x2b63ad, 0x387bce, 0x529ce9, 0x7ec7fa, 0xc4f3ff];
const mineral = [0x163b54, 0x1b576e, 0x227c8b, 0x389fa7, 0x62b8c0, 0x8ddbd9, 0xbaf4e5, 0xeafaf4];
const opal = [0x284975, 0x356799, 0x4983b8, 0x659fd8, 0x82bbec, 0xa4daf9, 0xc5eeff, 0xe7fafe];
const wheat = [0x482e39, 0x68434a, 0x91564a, 0xb2734e, 0xd2915a, 0xe9ae65, 0xffd296, 0xfff1c8];

// Reflections run across a bank of panes. Mullions interrupt the reflection, not its direction.
export function panel(s: Pixel, x: number, y: number, w: number, h: number, n = 3, tiers = 2, tint = sky) {
  x = R(x);
  y = R(y);
  w = R(w);
  h = R(h);
  const colors =
    tint === ocean || tint === azure
      ? lapis
      : tint === lagoon
        ? mineral
        : tint === ice
          ? opal
          : tint === brass
            ? wheat
            : marine;
  const awning = tint === ice;
  const bays = Math.max(1, Math.min(n, Math.floor(w / 4)));
  const rows = Math.max(1, Math.min(tiers, Math.floor(h / 5)));
  const period = h > 98 ? 121 : Math.max(29, Math.min(117, R(w * 1.16)));
  const crest = R(period * 0.18);
  const slope = h > 98 ? 0.72 : 1.26;
  const seed = x * 17 + y * 11;
  s.rect(x - 1, y - 1, w + 2, h + 2, shadow);
  for (let i = 0; i < bays; i++) {
    const l = R((i * w) / bays),
      r = R(((i + 1) * w) / bays);
    const value = h > 98 ? 0 : (seed + 47 * i) % 7 === 0 ? -1 : (i + seed) % 5 === 0 ? 1 : 0;
    for (let j = 0; j < rows; j++) {
      const t = R((j * h) / rows),
        b = R(((j + 1) * h) / rows);
      const key = Math.abs((seed + 13 * i + 7 * j + R(i / 2) * j * 17) % 37);
      const glow = awning ? 0 : tint === brass ? light : key < 6 ? windowLight : key < 9 ? 0x4ebcff : 0;
      for (let v = t; v < b; v++) {
        const tintBand = R((1 - v / h) * 2.75) + 1 + value + (awning ? 1 : 0);
        const level = v === t ? Math.max(0, tintBand - 2) : v === b - 1 ? Math.max(1, tintBand - 1) : tintBand;
        const line = R(v * slope + period * 0.82) + (h > 98 ? x : 0);
        for (let u = l; u < r; u++) {
          const streak = (u + line) % period;
          const lightness =
            streak < crest
              ? h > 98
                ? 1
                : 2
              : streak >= crest + 3 && streak < crest + 6
                ? 1
                : streak > period * 0.72
                  ? -1
                  : 0;
          const c = colors[Math.min(7, Math.max(0, level + lightness))];
          s.dot(
            x + u,
            y + v,
            c,
            glow && v > t && v < b - 1 && u > l + 1
              ? v === t + 1
                ? glow
                : glow === windowLight
                  ? 0xe89646
                  : glow === light
                    ? 0xd8874a
                    : 0x337cbc
              : 0,
          );
        }
      }
      if (b - t >= 9) s.rect(x + l + 1, y + t + 1, r - l - 1, 1, colors[2], glow);
      if (r - l >= 7 && b - t >= 8) s.rect(x + l + 1, y + b - 2, r - l - 1, 1, colors[4]);
    }
    s.rect(x + l, y, 1, h, i % 2 === 0 ? 0x99bee0 : 0x679bc8);
    if (r - l >= 8) s.rect(x + l + 1, y, 1, h, colors[1]);
  }
  for (let j = 0; j < rows; j++) {
    const y0 = y + R((j * h) / rows);
    s.rect(x, y0, w, 1, j === 0 ? shadow : colors[2]);
    if (j && h / rows > 8) s.rect(x, y0 + 1, w, 1, 0x8fb9d6);
  }
  s.rect(x + w - 1, y, 1, h, blueGrey);
  s.rect(x, y + h - 1, w, 1, colors[0]);
}

// A pale stone pier has a sunlit arris and a recessed brass reveal.
export function fluted(s: Pixel, x: number, y: number, w: number, h: number, ornament = false) {
  const right = x + w - 1;
  s.rect(x, y, w, h, shadow);
  s.rect(x, y, w - 1, h - 1, blueGrey);
  s.rect(x, y, w - 2, h - 1, marble);
  s.rect(x, y, R(w * 0.55), h - 2, ivory);
  s.rect(x, y, 1, h - 1, white);
  if (w >= 7) {
    s.rect(right - 2, y + 2, 1, h - 4, pewter);
    s.rect(x + 1, y + 2, 1, h - 4, gilt);
    for (let j = 15; j < h - 5; j += 20) s.rect(x + 1, y + j, w - 4, 1, marble);
  }
  s.rect(x - 1, y - 2, w + 2, 4, pewter);
  s.rect(x - 1, y - 2, w + 1, 2, white);
  s.rect(x - 1, y, w + 1, 1, brass, 0x986020);
  s.rect(x - 1, y + h - 4, w + 2, 4, shadow);
  s.rect(x - 1, y + h - 4, w + 1, 1, gilt);
  s.rect(x - 1, y + h - 3, w + 1, 2, chalk);
  if (ornament && w >= 9) {
    const cx = x + R(w / 2) - 1;
    s.rect(x, y + 2, w - 2, w - 2, ivory);
    s.rect(x + 1, y + 3, w - 4, w - 4, brass);
    s.rect(x + 2, y + 4, w - 6, w - 6, ivory);
    s.line(cx - 2, y + R(w / 2), cx, y + R(w / 2) - 2, brass, 1, light);
    s.line(cx + 2, y + R(w / 2), cx, y + R(w / 2) - 2, brass, 1, light);
  }
}

// The long rhombus at the gate is repeated in the tower crown.
export function jewel(s: Pixel, cx: number, y: number, r: number, h: number) {
  const points = (a: number, b: number): Pt[] => [
    [cx - a, y],
    [cx, y - b],
    [cx + a, y],
    [cx, y + b],
  ];
  s.poly(points(r + 1, h + 1), shadow);
  s.poly(points(r, h), brass, light);
  s.poly(points(r - 2, h - 2), ivory);
  s.poly(points(r - 3, h - 3), ocean, 0x347dc9);
  s.poly(
    [
      [cx - r + 3, y],
      [cx, y - h + 3],
      [cx, y + h - 3],
    ],
    sky,
    0x4bc9f2,
  );
  s.line(cx - r + 2, y, cx, y - h + 2, white);
  s.line(cx, y - h + 3, cx, y + h - 3, h > 9 ? gilt : white, 1, neon);
  s.dot(cx, y, white, white);
}

export function rail(s: Pixel, x: number, y: number, w: number, h = 5) {
  s.rect(x, y, w, h, pewter);
  s.rect(x + 1, y + 1, w - 2, h - 2, 0x6ba6cb);
  s.rect(x + 1, y + 1, w - 2, 1, 0xc4ecff);
  const n = Math.max(1, R(w / 9));
  for (let i = 0; i <= n; i++) s.rect(x + R((i * (w - 1)) / n), y, 1, h, chalk);
  s.rect(x, y - 1, w, 1, gilt, 0xc18543);
  s.rect(x, y + h, w, 1, ivory);
}

export function canopy(s: Pixel, cx: number, b: number, w: number, depth: number, accent = brass) {
  const l = cx - R(w / 2),
    r = l + w - 1;
  const cut = Math.min(6, R(depth * 0.5));
  const edge = (y: number): Pt[] => [
    [l + cut, y - depth],
    [r - cut, y - depth],
    [r, y - 2],
    [r - 2, y],
    [l + 2, y],
    [l, y - 2],
  ];
  s.poly(edge(b + 4), shadow);
  s.poly(edge(b + 2), marble);
  s.poly(edge(b), white);
  const glass: Pt[] = [
    [l + cut + 2, b - depth + 1],
    [r - cut - 2, b - depth + 1],
    [r - 3, b - 2],
    [l + 3, b - 2],
  ];
  s.poly(glass, 0x4285b0, 0x297898);
  for (let i = 0; i < w - 2 * cut - 6; i += 8) {
    const u = l + cut + 4 + i;
    s.line(u, b - depth + 2, u + R((u - cx) * 0.13), b - 3, 0xb3e7ec, 2);
  }
  s.rect(l + 1, b, w - 2, 1, accent, light);
  s.rect(l + 2, b + 1, w - 4, 1, ivory);
}

export function lightwell(s: Pixel, x: number, y: number, w: number, d: number, tint = sky) {
  const bevel = Math.max(2, Math.min(7, R(w * 0.1), R(d * 0.2)));
  const roof = (inset: number, z: number): Pt[] => {
    const l = x + inset,
      r = x + w - inset,
      t = y + inset - z,
      b = y + d - inset - z,
      k = Math.max(1, bevel - R(inset * 0.5));
    return [
      [l + k, t],
      [r - k, t],
      [r, t + k],
      [r, b - k],
      [r - k, b],
      [l + k, b],
      [l, b - k],
      [l, t + k],
    ];
  };
  s.poly(roof(0, -2), shadow);
  s.poly(roof(0, 0), blueGrey);
  s.poly(roof(1, 1), ivory);
  s.poly(roof(2, 1), tint === lagoon ? 0x397f97 : 0x336494, 0x143969);
  s.poly(roof(3, 2), tint === lagoon ? 0x75bebf : 0x5ba8dc);
  const cx = x + R(w / 2);
  const ridge = y + R(d * 0.42) - 2;
  const bars = Math.max(2, R(w / 13));
  for (let j = 0; j < bars; j++) {
    const l = x + 3 + R(((w - 6) * j) / bars),
      r = x + 3 + R(((w - 6) * (j + 1)) / bars);
    const c = tint === lagoon ? 0x7fd4ce : tint === ice ? 0x87bce2 : 0x488dcd;
    const start = l + R((cx - l) * 0.12),
      end = r + R((cx - r) * 0.12);
    s.poly(
      [
        [l, y + 4],
        [r - 1, y + 4],
        [end - 1, ridge],
        [start, ridge],
      ],
      blend(c, white, j % 4 === 1 ? 0.54 : 0.26),
    );
    s.poly(
      [
        [start, ridge],
        [end - 1, ridge],
        [r - 1, y + d - 6],
        [l, y + d - 6],
      ],
      blend(c, shadow, j % 4 === 2 ? 0.24 : 0.46),
      j % 4 === 1 ? 0x2463a6 : 0,
    );
    s.line(l, y + 3, start, ridge, chalk);
    s.line(start, ridge, l, y + d - 5, marble);
    if (j === 1 || j === bars - 2) s.line(start + 3, ridge + 2, l + 2, y + d - 7, 0x7cdced);
  }
  s.rect(x + 3, ridge, w - 6, 1, ivory);
  s.rect(x + bevel, y + d - 3, w - 2 * bevel, 1, brass, 0x996c33);
}
