import {
  type Plate,
  type Plant,
  Pixel,
  type Pt,
  tau,
  pi,
  lottery,
  blend,
  navy,
  silver,
  cream,
  sand,
  cedar,
  copper,
  rose,
} from './glasswork';
const R = Math.round;

const leaves = [
  [0x132e43, 0x17505a, 0x207760, 0x409b58, 0x7dc64e, 0xbbe55f, 0xe8f89a],
  [0x19334a, 0x24515a, 0x347851, 0x60a24c, 0x9ac843, 0xd8e85b, 0xffefa2],
  [0x102a47, 0x174657, 0x206766, 0x2a8a68, 0x56ac60, 0x96d867, 0xd1f486],
  [0x513253, 0x8a416c, 0xc25680, 0xef7c9c, 0xffaeb4, 0xffd7c7, 0xfffae4],
  [0x492d47, 0x8d4142, 0xcf633c, 0xef9140, 0xffbf47, 0xffe678, 0xfff6bc],
];
const crown = [
  '    44     ',
  '   44433   ',
  ' 44443333  ',
  ' 443333323 ',
  '3333433322 ',
  '33332333222',
  ' 3322223222',
  ' 233222212 ',
  ' 22213211  ',
  '  21 221   ',
  '     11    ',
];
const blossom = [
  '   44  3   ',
  '  4444333  ',
  ' 444433333 ',
  '44334443332',
  '43333333222',
  '33333223322',
  ' 333222222 ',
  ' 233221122 ',
  ' 221221 11 ',
  '  1 211    ',
  '     1     ',
];

function bough(p: Pixel, x: number, y: number, r: number, kind: number, light: number, rnd: () => number) {
  const c = leaves[kind],
    flower = kind === 3,
    mask = flower ? blossom : crown,
    h = flower ? R(r * 0.88) : r;
  for (let v = -h; v <= h; v++) {
    const row = mask[R(5 + (5 * v) / h)];
    for (let u = -r; u <= r; u++) {
      const tone = Number(row[R(5 + (5 * u) / r)]);
      if (tone) p.dot(x + u, y + v, c[Math.max(1, tone + light)]);
    }
  }

  // Each tuft catches one connected glint near its upper-left shoulder.
  let best = 0,
    a = x,
    b = y,
    bend = 0,
    span = 1;
  for (let k = 0; k < r * 2.4; k++) {
    const u = rnd() * 2 - 1,
      v = rnd() * 2 - 1;
    if (u * u + v * v > 1.12) continue;
    const curl = rnd(),
      reach = rnd(),
      score = rnd() - (u + 0.35) ** 2 - (v + 0.42) ** 2;
    if (score <= best) continue;
    best = score;
    a = x + R(u * r * 0.72);
    b = y + R(v * h * 0.82);
    bend = curl < 0.5 ? -1 : 0;
    span = 1 + R(reach * r * 0.27);
  }
  if (!best) return;
  p.rect(a - 1, b, span + 1, 1, c[4 + light]);
  p.rect(a + bend, b - 1, span, 1, c[5 + light]);
  if (flower && r > 3) p.dot(a, b + 1, c[5 + light]);
}
const cache = new Map<number, Pixel>();
function canopy(kind: number, size: number, variant: number) {
  const key = kind * 4096 + size * 4 + variant;
  const cached = cache.get(key);
  if (cached) return cached;
  const m = new Pixel(size + 6, size + 8),
    rnd = lottery(key * 633 + 4511),
    c = leaves[kind];
  const x = R(m.width / 2),
    y = m.height - 2;
  m.rect(x - 1, y - size * 0.64, 3, size * 0.64, 0x493344);
  m.rect(x - 1, y - size * 0.61, 2, size * 0.61, cedar);
  m.rect(x - 1, y - size * 0.18, 1, size * 0.14, sand);
  if (kind === 2) {
    for (let j = 0; j < 5; j++) {
      const w = R((0.33 - 0.048 * j) * size),
        h = Math.floor(w * 1.4),
        v = y - R(size * (0.16 + 0.14 * j));
      for (let i = 0; i <= h; i++) {
        const flare = rnd(),
          ray = rnd() > 0.22 ? rnd() : 0,
          n = j === 4 && i === h ? 0 : R(w - i * 0.69 + flare * (i % 3 === 0 ? 1.4 : 0.45));
        for (let u = -n; u <= n; u++) {
          const gap = (Math.abs(u + variant) + j) % 4 === 1 && w > 3 ? 1 : 0;
          if (i < gap) continue;
          const rise = j === 4 ? 0 : Math.min(h - i, R((w - Math.abs(u)) * 0.36)),
            ridge = (i + R(Math.abs(u) * 0.29)) % 4;
          let tone = u < -n * 0.22 ? 4 : u < n * 0.46 ? 3 : 2;
          if (i === gap && w > 2) tone = u < 0 ? 2 : 1;
          else if (ridge === 0) tone--;
          else if (u <= -n + R(ray * n * 0.54)) tone++;
          m.dot(x + u, v - i - rise, c[n === 0 ? 5 : tone]);
        }
      }
    }
  } else {
    const fork = R(size * 0.21);
    m.line(x, y - R(size * 0.11), x - fork, y - R(size * 0.36), cedar, size >= 26 ? 2 : 1);
    m.line(x, y - R(size * 0.16), x + fork, y - R(size * 0.32), 0x583644, size >= 26 ? 2 : 1);
    m.oval(x, y - size * 0.56, size * 0.37, size * 0.31, c[1]);
    const rad = size * 0.183;
    for (let j = 0; j < 14; j++) {
      const t = (tau * (j % 7)) / 7 + j * 0.052,
        s = j < 7 ? 0.27 : 0.17;
      const a = R(x + Math.cos(t) * size * s),
        b = R(y - size * (j < 7 ? 0.56 : 0.67) + Math.sin(t) * size * s * 0.85),
        r = R(rad * (0.77 + 0.41 * rnd())),
        exposure = (y - b + (x - a) * 0.72) / size;
      bough(m, a, b, r, kind, exposure > 0.75 ? 1 : exposure < 0.37 ? -1 : 0, rnd);
    }
  }
  cache.set(key, m);
  return m;
}
export function shadeTree(p: Pick<Pixel, 'shade'>, tree: Plant, x = tree.x, y = tree.y) {
  const { size, kind } = tree;
  if (kind === 5) return p.shade(x + 6, y, 13, 4, 0.27);
  p.shade(x + size * 0.28, y + 1, size * 0.52, size * 0.16, 0.47);
  p.shade(x, y, size * 0.26, size * 0.09, 0.46);
}
export function paintTree(p: Pixel, tree: Plant, x = tree.x, y = tree.y, shadow = true) {
  if (shadow) shadeTree(p, tree, x, y);
  const { size, kind, variant } = tree;
  if (kind === 5) return paintPalm(p, x, y, size, variant);
  const m = canopy(kind, Math.max(12, R(size / 2) * 2), variant);
  p.stamp(m, x - R(m.width / 2), y - m.height + 1, leaves[kind][0]);
}
export function tree(p: Plate, x: number, y: number, size = 21, kind = 0, elevation = 0) {
  const t = { x, y, size, kind, variant: Math.floor(p.rand() * 4), elevation };
  p.plant(t, () => paintTree(p, t));
}
export function lineOfTrees(p: Plate, a: Pt, b: Pt, n: number, h = 22, k = 0) {
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    tree(p, R(a[0] + (b[0] - a[0]) * t), R(a[1] + (b[1] - a[1]) * t), h + p.rand() * 4, k);
  }
}
export function grove(
  p: Plate,
  x: number,
  y: number,
  rx: number,
  ry: number,
  n: number,
  size: number,
  k = -1,
  elevation = 0,
) {
  for (let j = 0; j < n; j++) {
    const a = p.rand() * tau,
      r = Math.sqrt(p.rand());
    tree(
      p,
      R(x + r * rx * Math.cos(a)),
      R(y + r * ry * Math.sin(a)),
      size * (0.71 + 0.51 * p.rand()),
      k < 0 ? Math.floor(p.rand() * 3) : k,
      elevation,
    );
  }
}
export function hedge(p: Pixel, x: number, y: number, w: number, d: number, seed: number, col = rose) {
  const rnd = lottery(49443 + Math.abs(seed) * 875),
    c = leaves[0],
    petal = blend(col, cream, 0.65),
    bud = blend(col, navy, 0.36);
  p.rect(x - 2, y - 1, w + 5, d + 6, navy);
  p.rect(x - 1, y - 2, w + 3, d + 5, silver);
  p.rect(x - 2, y - 3, w + 4, d + 5, cream);
  p.rect(x - 1, y - 2, w + 2, d + 3, c[0]);
  p.rect(x, y - 2, w, d + 2, c[1]);
  p.rect(x, y - 2, w, d, c[3]);
  p.rect(x, y - 2, w, 1, c[5]);
  for (let u = 8; u < w - 3; u += 16) p.rect(x + u, y + d + 1, 1, 2, navy);
  const cols = Math.max(1, R(w / 6)),
    rows = Math.max(1, R(d / 3)),
    count = Math.ceil((w * d) / 3),
    foliage = count - cols * rows;
  for (let j = 0; j < count; j++) {
    const dx = rnd(),
      dy = rnd(),
      tilt = rnd() < 0.5 ? 0 : 1;
    if (j < foliage) {
      const u = R(x + dx * (w - 3)),
        v = R(y + dy * (d - 1) - 2);
      p.rect(u, v + 1, 3, 1, c[2]);
      p.rect(u + tilt, v, 2, 1, c[4]);
    } else {
      const k = j - foliage,
        u = R(x + (((k % cols) + 0.28 + dx * 0.44) * w) / cols),
        v = R(y - 2 + ((Math.floor(k / cols) + dy * 0.5) * d) / rows);
      p.rect(u - 1, v + 1, 3, 1, bud);
      p.rect(u - tilt, v, 2, 1, col);
      p.dot(u, v + 1, col);
      p.dot(u - 1, v, petal);
    }
  }
}
export function palm(p: Plate, x: number, y: number, h: number, i: number) {
  const t = { x, y, size: h, kind: 5, variant: i % 2, elevation: 0 };
  p.plant(t, () => paintTree(p, t));
}
function paintPalm(p: Pixel, x: number, y: number, h: number, i: number) {
  const dir = i % 2 === 0 ? -1 : 1,
    u = x + h * 0.14 * dir,
    c = leaves[0];
  p.line(x, y, u, y - h, cedar, 4);
  p.line(x - 1, y, u - 1, y - h, sand, 2);
  for (let k = 4; k < h; k += 5) {
    const a = R(x + k * 0.14 * dir);
    p.rect(a - 2, y - k, 2, 1, copper);
    p.dot(a, y - k - 1, sand);
  }
  for (const j of [5, 7, 6, 4, 0, 3, 1, 2]) {
    const a = (tau * j) / 8,
      m = h * Math.cos(a) * 0.52,
      n = h * Math.sin(a) * 0.42,
      tilt = j % 4 === 2 ? dir * 4 : 0,
      top = j >= 4 ? 4 : 3;
    let px = u,
      py = y - h;
    for (let k = 1; k <= 13; k++) {
      const t = k / 13,
        arc = Math.sin(t * pi),
        qx = u + m * t + tilt * arc,
        qy = y - h + n * t - 9 * arc,
        drop = R((k % 3 === 0 ? 2 : 4) * arc),
        width = k > 11 ? 1 : 2;
      p.line(px, py, qx, qy, c[1], width);
      if (drop) p.line(qx, qy, qx + (tilt ? drop : Math.sign(m)), qy + drop, c[2], width);
      p.line(px, py - 1, qx, qy - 1, c[top], width);
      if (k < 10) p.line(px, py - 2, qx, qy - 2, c[top + 1]);
      px = qx;
      py = qy;
    }
  }
  p.oval(u, y - h + 2, 2, 2, 0x583644);
  p.rect(u - 2, y - h + 1, 2, 2, copper);
  p.dot(u - 2, y - h + 1, sand);
  p.rect(u + 1, y - h + 2, 2, 2, copper);
}
