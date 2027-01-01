import {
  type Plate,
  type Brush,
  type Pt,
  at,
  lottery,
  W,
  H,
  blend,
  deep,
  navy,
  dusk,
  slate,
  steel,
  silver,
  pearl,
  stone,
  snow,
  white,
  cream,
  sand,
  cedar,
  copper,
  gold,
  sky,
  ice,
  blush,
  light,
} from './glasswork';
const R = Math.round;

import { grove, tree } from './gardens';
const rim: Pt[] = [
  [-613, -153],
  [-601, 8],
  [-599, 235],
  [-602, 424],
  [-531, 536],
  [-447, 608],
  [-277, 693],
  [-157, 675],
  [-69, 633],
  [24, 685],
  [70, 714],
  [103, 772],
  [190, 772],
  [284, 762],
  [401, 774],
  [507, 766],
  [542, 744],
  [562, 666],
  [577, 577],
  [584, 397],
  [600, 290],
  [609, 159],
  [596, 31],
  [610, -94],
  [591, -212],
  [600, -268],
  [551, -306],
  [471, -321],
  [414, -352],
  [371, -436],
  [331, -524],
  [261, -568],
  [178, -557],
  [129, -538],
  [93, -525],
  [60, -539],
  [39, -582],
  [22, -594],
  [-21, -594],
  [-49, -574],
  [-70, -548],
  [-86, -544],
  [-109, -558],
  [-135, -613],
  [-158, -635],
  [-244, -648],
  [-370, -631],
  [-477, -650],
  [-573, -634],
  [-597, -586],
  [-598, -470],
  [-614, -351],
];
const beach: Pt[] = [
  [283, -532],
  [342, -428],
  [409, -337],
  [522, -298],
  [607, -306],
  [618, -365],
  [589, -465],
  [551, -514],
  [510, -555],
  [431, -626],
  [354, -649],
  [306, -592],
];
const lake: Pt[] = [
  [-187, -134],
  [-150, -143],
  [-113, -93],
  [-132, -9],
  [-110, 68],
  [-113, 131],
  [-121, 190],
  [-105, 245],
  [-135, 295],
  [-129, 357],
  [-159, 383],
  [-184, 341],
  [-170, 303],
  [-200, 255],
  [-197, 198],
  [-184, 142],
  [-205, 91],
  [-198, 46],
  [-211, 9],
];

export function smooth(pts: Pt[], n = 3) {
  let current = pts;
  for (let j = 0; j < n; j++) {
    const next: Pt[] = [];
    for (let i = 0; i < current.length; i++) {
      const [x, y] = current[i],
        [u, v] = current[(i + 1) % current.length];
      next.push([x * 0.77 + u * 0.23, y * 0.77 + v * 0.23], [x * 0.23 + u * 0.77, y * 0.23 + v * 0.77]);
    }
    current = next;
  }
  return [...current, current[0]];
}
export const island = smooth(rim).map(q => at(...q));
export const sands = smooth(beach).map(([x, y]) => at(x, y, -3));
export const lakeshore = smooth(lake).map(q => at(...q));

export function along(
  pts: Pt[],
  step: number,
  paint: (x: number, y: number, ux: number, uy: number, i: number) => void,
) {
  let residual = 0,
    i = 0;
  for (let j = 1; j < pts.length; j++) {
    const [x, y] = pts[j - 1],
      [u, v] = pts[j];
    const d = Math.hypot(x - u, y - v);
    if (d < 0.1) continue;
    const a = (u - x) / d,
      b = (v - y) / d;
    for (; residual < d; residual += step) paint(R(x + a * residual), R(y + b * residual), a, b, i++);
    residual -= d;
  }
}
function* oceanFloor(p: Plate) {
  // Two half-grid passes keep the surf continuous around coves, even at a concave shore.
  const nx = W >> 1,
    ny = H >> 1;
  const dist = new Uint8Array(nx * ny);
  dist.fill(218);
  for (const pts of [island, sands])
    along(pts, 1.8, (x, y) => {
      if (x > 0 && x < W && y > 0 && y < H) dist[(y >> 1) * nx + (x >> 1)] = 0;
    });
  for (let y = 1; y < ny; y++) {
    for (let x = 1; x < nx - 1; x++) {
      const i = y * nx + x;
      dist[i] = Math.min(dist[i], dist[i - 1] + 2, dist[i - nx] + 2, dist[i - nx - 1] + 3, dist[i - nx + 1] + 3);
    }
    if (y % 140 === 0) yield;
  }
  for (let y = ny - 2; y >= 0; y--) {
    for (let x = nx - 2; x > 0; x--) {
      const i = y * nx + x;
      dist[i] = Math.min(dist[i], dist[i + 1] + 2, dist[i + nx] + 2, dist[i + nx + 1] + 3, dist[i + nx - 1] + 3);
    }
    if (y % 140 === 0) yield;
  }
  const sea = [
    0xf6ffef, 0xabffe9, 0x7ff2db, 0x54dbce, 0x2dc9c9, 0x0caec5, 0x129fc3, 0x0b8cc0, 0x1378b9, 0x1865b1, 0x19539f,
    0x19468e, 0x1a3a77,
  ];
  const rnd = lottery(7362462);
  for (let y = 0; y < H; y++) {
    let wobble = 0;
    for (let x = 0; x < W; x++) {
      if (y > 530 && y < 1160 && x > 180 && x < 2320) continue;
      if (x % 11 === 0) wobble = R(rnd() * 6 + 4 * Math.sin(x * 0.032 + y * 0.044));
      const u = Math.max(0, dist[(y >> 1) * nx + (x >> 1)] + wobble);
      p.color[y * W + x] = sea[Math.min(12, Math.floor(1.01 * Math.sqrt(u * 0.855)))];
    }
    if (y % 121 === 0) yield;
  }
  // Broken bands of shallow water follow the actual banks, including the new coves.
  for (let y = 0; y < ny; y++) {
    const drift = 4 * Math.cos(y * 0.23);
    for (let x = 0; x < nx; x++) {
      const d = dist[y * nx + x];
      if (d < 19 || d > 92) continue;
      const band = d + drift + 5 * Math.sin(x * 0.083 + y * 0.17) + 2 * Math.cos(x * 0.2 - y * 0.26);
      if (Math.abs(band - 28) > 1.6 && Math.abs(band - 45) > 2.4 && Math.abs(band - 81) > 1.4) continue;
      const u = x * 2,
        v = y * 2;
      const c = p.color[v * W + u];
      p.rect(u, v, 5, 2, blend(c, band < 35 ? 0xe1ffed : 0x65eadc, band < 35 ? 0.4 : 0.2));
    }
    if (y % 200 === 0) yield;
  }
  for (let j = 0; j < 23001; j++) {
    const x = R(rnd() * W),
      y = R(rnd() * H);
    if (y > 480 && y < 1180 && x > 225 && x < 2270) continue;
    const c = p.color[y * W + x],
      w = 2 + R(rnd() ** 2 * 23);
    p.rect(x, y, w, 1, blend(c, j % 4 ? 0x7ae7fa : deep, j % 10 === 3 ? 0.71 : 0.23));
    if (j % 22 === 0) {
      p.rect(x - 3, y + 1, 13, 2, blend(c, deep, 0.28));
      p.rect(x, y, 8, 1, ice);
      p.rect(x + 6, y - 1, 6, 1, sky);
      p.rect(x + 11, y + 2, 4, 1, sky);
      p.rect(x + 17, y + 1, 2, 1, snow);
    }
    if (j % 197 === 3) {
      p.rect(x - 1, y - 5, 2, 11, ice);
      p.rect(x - 6, y, 13, 1, white);
      p.rect(x - 2, y - 1, 5, 3, white);
    }
  }
  yield;
}
function shore(p: Plate) {
  const rnd = lottery(493726);
  p.poly(sands, 0xffde9d);
  for (const [w, c] of [
    [54, 0xffcd7e],
    [27, 0xffe4ad],
    [11, 0xfff4c6],
  ])
    p.lineStrip(sands, c, w);
  for (let j = 0; j < 1607; j++) {
    const x = R(1810 + rnd() * 678),
      y = R(1238 + rnd() * 447);
    if (p.color[y * W + x] === 0xffde9d) p.rect(x, y, R(3 + rnd() * 9), 1, j % 3 ? 0xfff4c6 : 0xefb56c);
  }
  for (let z = 14; z > 0; z--) {
    p.poly(
      island.map(([x, y]) => [x, y + z]),
      z >= 13 ? 0x174a68 : z >= 9 ? 0x366784 : z >= 6 ? slate : z === 4 ? cream : steel,
    );
  }
  p.poly(island, 0x9faec0);
  for (const [w, c] of [
    [33, deep],
    [29, steel],
    [24, sand],
    [21, cream],
    [12, slate],
    [9, pearl],
    [4, snow],
  ])
    p.lineStrip(island, c, w);
  along(island, 23, (x, y, ux, _uy, i) => {
    if (y > 1441 && Math.abs(x - W * 0.5) < 140) return;
    if (ux < 0.19) {
      p.rect(x - 3, y, 7, 15, navy);
      p.rect(x - 2, y, 4, 13, silver);
      p.rect(x + 2, y, 2, 15, slate);
      p.rect(x - 2, y + 14, 6, 1, ice, 0x3b9bc1);
    }
    p.rect(x - 3, y - 5, 7, 8, slate);
    p.rect(x - 3, y - 6, 6, 6, stone);
    p.rect(x - 3, y - 6, 6, 2, snow);
    if (i % 2 === 1) {
      p.rect(x - 1, y - 8, 3, 3, gold, light);
      if (ux < -0.6 && x < 1830) {
        for (let k = 0; k < 6; k++) {
          const u = x + R(4 * Math.sin(i + k * 2.2)),
            v = y + 21 + k * 3;
          if (v < H) p.rect(u - 4, v, 9 - k, 1, p.color[v * W + u], blend(0xffbe67, 0x2163ab, k / 5));
        }
      }
    }
  });
  for (const pts of [island, sands]) {
    along(pts, 4, (x, y, ux, uy, j) => {
      const t = (pts === island ? 17 : 9) + 4 * Math.sin(j * 0.17);
      const a = R(x + t * uy),
        b = R(y - t * ux);
      const c = p.color[b * W + a];
      if ((c & 255) < c >> 16) return;
      if (j % 7 !== 0) p.rect(a, b, 3 + R(6 * rnd()), 1 + (j % 2), 0xdaffec);
      for (let k = 0; k < 3; k++) {
        const f = rnd() * 17;
        p.rect(a + uy * f, b - ux * f, 2 + R(4 * rnd()), 1, j % 2 ? ice : 0x8cf4da);
      }
    });
  }
}

function lakeSurface(p: Plate) {
  const pts = lakeshore;
  p.poly(pts, 0x237eb2);
  for (const [w, col] of [
    [37, 0x61844f],
    [31, 0xfdf0c4],
    [23, 0xc09d6c],
    [19, 0xe9d7a9],
    [13, 0x3e7179],
    [10, 0x83f4dc],
    [6, 0x29bfc6],
  ])
    p.lineStrip(pts, col, w);
  p.oval(...at(-155, 329), 25, 42, 0x237eb2);
  const sunward = [0x227fae, 0x228cb5, 0x1c99ba, 0x25a9bb, 0x34b8c0];
  for (let y = 492; y < 1091; y++) {
    const wave = 11 * Math.cos(y * 0.055) + 9 * Math.cos(y * 0.22);
    for (let x = 845; x < 1080; x++) {
      const i = y * W + x;
      if (p.color[i] !== 0x237eb2) continue;
      const bank = Math.abs(x - 963 + wave) / 32;
      p.color[i] = sunward[Math.min(4, Math.floor(bank + 0.7 * (1 + Math.cos(y * 0.024))))];
    }
  }
  const rand = lottery(4239);
  for (let j = 0; j < 5020; j++) {
    const x = R(839 + rand() * 239),
      y = R(490 + rand() * 595);
    if (!sunward.includes(p.color[y * W + x])) continue;
    const reflection = x < 930 ? 0xe76da3 : x > 987 ? 0x44cdf3 : 0x287ec6;
    p.rect(
      x,
      y,
      R(3 + rand() * 15),
      1,
      [0x379ece, 0x239cca, 0x146db1, 0x6bd4e0, 0x119bc9, 0x47afcc][j % 6],
      j % 9 === 3 ? reflection : 0,
    );
    if (j % 71 === 0) p.rect(x, y - 1, 6, 2, 0xd5ffff);
  }
  for (const [east, north, r] of [
    [-154, 124, 32],
    [-163, -75, 21],
    [-153, 253, 24],
  ]) {
    const [x, y] = at(east, north);
    for (const [diff, c] of [
      [11, 0x2ab9cc],
      [8, 0x8fefde],
      [5, 0xd8f8cd],
      [3, navy],
      [0, stone],
      [-2, 0x6eab47],
    ])
      p.oval(x, y, r + diff, (r + diff) * 0.65, c);
    grove(p, x, y - 5, r * 0.81, r * 0.27, 11, 23);
    tree(p, x + 3, y + 2, 31, 3);
  }
  along(pts, 21, (x, y, ux, uy, i) => {
    if (i % 6 === 4 || Math.abs(y - 920) < 19 || x < 882 || x > 1051 || y < 530) return;
    tree(p, x + uy * 21, y - ux * 21, 16 + R(rand() * 6), i % 4 === 2 ? 3 : 1);
  });
  for (let i = 0; i < 33; i++) {
    const x = R(954 + 34 * Math.cos(i)),
      y = R(1015 + 34 * Math.sin(i * 3.2));
    p.oval(x, y, 4, 2, 0x84c05b);
    if (i % 5 === 0) p.rect(x - 1, y - 2, 3, 2, blush);
  }
  // The water, pedestrians' deck and railing read at different depths.
  const [a, b] = at(-215, 9);
  for (let j = 0; j < 13; j++) {
    const u = a + 8 + j * 21;
    p.oval(u, b + 18, 10, 3, ice);
    p.oval(u, b + 17, 7, 2, navy);
    p.rect(u - 3, b + 4, 7, 13, slate);
    p.rect(u - 3, b + 4, 3, 12, pearl);
  }
  p.rect(a, b - 7, 298, 18, deep);
  p.rect(a, b - 8, 298, 16, silver);
  p.rect(a, b - 7, 298, 12, stone);
  for (let j = 0; j < 70; j++) p.rect(a + 4 * j, b - 7, 1, 12, sand);
  for (const s of [-1, 1]) {
    const h = b + s * 6 - 5;
    p.rect(a, h, 284, 2, copper);
    for (let i = 0; i < 15; i++) {
      p.rect(a + 19 * i, h - 3, 4, 7, dusk);
      p.rect(a + 19 * i, h - 3, 3, 6, cream);
      p.rect(a + 19 * i, h - 4, 4, 2, gold, light);
      if (s > 0 && i % 3 === 0) p.lamp(a + 19 * i, h + 4, 9);
    }
  }
  const [x, y] = at(-142, 91);
  p.rect(x - 6, y, 13, b - y, cedar);
  for (let j = y; j < b; j += 4) p.rect(x - 5, j, 11, 3, sand);
  for (const s of [-1, 1]) for (let j = y; j < b; j += 13) p.rect(x + s * 6 - 1, j, 3, 4, cream);
}

export function* terrain(p: Plate) {
  yield* oceanFloor(p);
  shore(p);
  yield;
}
export function lakeAndCliffs(p: Plate) {
  lakeSurface(p);
}
export function feather(c: Brush) {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (const horizontal of [true, false]) {
    const len = horizontal ? W : H,
      k = 39 / len;
    const grad = c.createLinearGradient(0, 0, horizontal ? W : 0, horizontal ? 0 : H);
    for (const [t, a] of [
      [0, 1],
      [0.37, 0.54],
      [0.7, 0.15],
      [1, 0],
    ]) {
      const color = 'rgba(0,0,0,' + a + ')';
      grad.addColorStop(k * t, color);
      grad.addColorStop(1 - k * t, color);
    }
    c.fillStyle = grad;
    if (horizontal) c.fillRect(0, 0, W, H);
    else {
      c.fillRect(0, 0, W, H - 40);
      c.fillRect(0, H - 40, W / 2 - 51, 40);
      c.fillRect(W / 2 + 51, H - 40, W / 2 - 51, 40);
    }
  }
  c.restore();
}
