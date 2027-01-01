import {
  type Plate,
  at,
  blend,
  ink,
  deep,
  navy,
  dusk,
  slate,
  pearl,
  snow,
  white,
  cream,
  sand,
  cedar,
  copper,
  gold,
  ocean,
  azure,
  sky,
  ice,
  lagoon,
  red,
  light,
} from './glasswork';
import { curtain, stairs, frame } from './quarters';
const R = Math.round;

import { palm } from './gardens';
import { moorings } from './grounds';

function yacht(p: Plate, x: number, y: number, side: number) {
  const bow = (u: number) => x + side * u;
  for (const t of [-1, 1]) {
    p.line(bow(-8), y, bow(-29), y + t * 5, ice, 2);
    p.rect(bow(-36) - 4, y + t * 6, 8, 1, snow);
    p.rect(bow(-43) - 2, y + t * 7, 4, 1, ice);
  }
  p.oval(x, y, 21, 5, ice);
  p.oval(x + 2, y, 18, 4, 0x23749c);
  p.oval(x, y - 2, 18, 5, deep);
  p.oval(x, y - 4, 18, 4, red);
  p.oval(x, y - 6, 18, 4, snow);
  p.oval(x, y - 6, 14, 2, sand);
  for (const dx of [-9, -5, 5, 9]) p.rect(x + dx - 1, y - 4, 2, 2, navy);
  p.rect(x, y - 44, 2, 39, deep);
  p.rect(x, y - 43, 1, 36, gold);
  p.line(bow(-1), y - 42, bow(-18), y - 10, navy);
  p.line(bow(1), y - 38, bow(16), y - 11, navy);
  p.poly(
    [
      [bow(-1), y - 42],
      [bow(-1), y - 9],
      [bow(-12), y - 8],
      [bow(-18), y - 10],
    ],
    side > 0 ? snow : pearl,
  );
  p.poly(
    [
      [bow(-1), y - 39],
      [bow(-4), y - 12],
      [bow(-15), y - 11],
    ],
    white,
  );
  p.line(bow(-13), y - 17, bow(-2), y - 18, azure, 2);
  p.line(bow(-14), y - 14, bow(-2), y - 15, ice);
  p.poly(
    [
      [bow(2), y - 37],
      [bow(16), y - 11],
      [bow(7), y - 10],
      [bow(2), y - 11],
    ],
    side > 0 ? pearl : snow,
  );
  p.poly(
    [
      [bow(2), y - 37],
      [bow(8), y - 26],
      [bow(2), y - 25],
    ],
    sky,
  );
  p.line(bow(2), y - 23, bow(9), y - 24, ocean, 2);
  p.line(bow(3), y - 20, bow(13), y - 12, white, 2);
  p.poly(
    [
      [x, y - 45],
      [bow(-9), y - 43],
      [x, y - 40],
    ],
    red,
  );
  p.rect(x - 1, y - 45, 2, 2, cream, light);
  for (let j = 0; j < 9; j++) p.rect(x - side * (18 + p.rand() * 29), y - 6 + p.rand() * 11, 5, 1, white);
}

function pier(p: Plate, x: number, y: number) {
  const boards = [0xe8ad70, 0xf3c386, 0xdf9965, 0xf3c386, 0xf7cf8d];
  for (let j = 0; j < 196; j++) {
    const u = x + R(j * 0.46) - 10;
    p.rect(u, y + j, 26, 1, cedar);
    p.rect(u + 1, y + j, 22, 1, j % 4 ? boards[Math.floor(j / 4) % 5] : 0x985746);
    p.rect(u + 1, y + j, 2, 1, cream);
    p.rect(u + 20, y + j, 2, 1, copper);
    if (j % 4 === 1) {
      p.rect(u + 4, y + j, 8 + (j % 7), 1, 0xffdf9c);
      p.dot(u + 18, y + j, cedar);
    }
  }
  p.rect(x + 48, y + 193, 95, 12, cedar);
  p.rect(x + 48, y + 192, 95, 10, copper);
  for (let j = 0; j < 19; j++) {
    const u = x + 49 + j * 5;
    p.rect(u, y + 192, 4, 10, boards[j % 5]);
    p.rect(u, y + 192, 4, 1, cream);
    p.dot(u + 1, y + 200, cedar);
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j <= 192; j += 16) {
      const u = x + R(j * 0.46) + side * 9,
        v = y + j;
      if (j < 192) {
        const next = x + R((j + 16) * 0.46) + side * 9;
        p.line(u, v - 6, u + 3, v + 4, cedar);
        p.line(u + 3, v + 4, next, v + 10, cedar);
      }
      p.rect(u - 1, v - 6, 4, 10, cedar);
      p.rect(u - 1, v - 6, 2, 8, 0xc47749);
      p.oval(u, v - 6, 2, 1, cream);
      if (j % 64 === 0) {
        p.rect(u - 1, v - 10, 3, 4, deep);
        p.rect(u - 1, v - 9, 2, 2, gold, light);
        p.rect(u - 2, v - 11, 5, 2, navy);
      }
    }
    const u = x + 95 + side * 40;
    p.rect(u - 3, y + 195, 7, 3, navy);
    p.rect(u - 2, y + 194, 5, 2, pearl);
    p.oval(u + 1, y + 203, 5, 4, deep);
    p.oval(u, y + 202, 5, 4, red);
    p.rect(u - 1, y + 198, 3, 9, snow);
    p.rect(u - 5, y + 201, 11, 2, snow);
    p.oval(u, y + 202, 2, 2, cedar);
  }
}

function parasol(p: Plate, x: number, y: number, c: number) {
  const cool = blend(c, 0x302e61, 0.4);
  p.shade(x + 4, y + 2, 10, 5, 0.28);
  p.rect(x - 7, y + 2, 6, 8, 0xb47255);
  p.rect(x - 8, y + 1, 6, 8, snow);
  p.rect(x - 7, y + 2, 4, 4, c);
  p.rect(x - 7, y + 7, 4, 1, c);
  p.rect(x, y - 9, 2, 11, cedar);
  p.rect(x, y - 9, 1, 10, cream);
  p.oval(x, y - 8, 10, 5, cool);
  p.oval(x, y - 10, 10, 5, c);
  p.oval(x - 3, y - 12, 6, 3, blend(c, snow, 0.36));
  for (const t of [-1, 1]) {
    p.poly(
      [
        [x, y - 14],
        [x + t * 10, y - 10],
        [x + t * 7, y - 6],
      ],
      t < 0 ? snow : pearl,
    );
  }
  p.poly(
    [
      [x, y - 14],
      [x + 3, y - 5],
      [x - 3, y - 5],
    ],
    cream,
  );
  p.rect(x - 3, y - 5, 7, 2, 0xe4b88c);
  p.rect(x - 1, y - 16, 3, 2, gold);
  p.dot(x - 1, y - 16, white);
}

export function waterfront(p: Plate) {
  for (const [a, b, t] of moorings) yacht(p, ...at(a, b), t);
  for (const j of [0, 1, 2]) {
    p.block(
      48,
      491 + 33 * j,
      -359 + 2 * j,
      26,
      14,
      11,
      (s, x, b, w, d) => {
        curtain(s, x, b, w, 10, 1, 'cedar');
        const y = b - 10,
          tile = [azure, gold, lagoon][j],
          seam = [ocean, copper, 0x166075][j];
        s.rect(x - 2, y - d - 4, w + 4, d + 5, navy);
        s.rect(x - 1, y - d - 3, w + 2, d + 3, tile);
        for (let u = x; u < x + w; u += 5) {
          s.rect(u, y - d - 3, 1, d + 2, seam);
          s.rect(u + 1, y - d + 2, 1, d - 5, blend(tile, snow, 0.46));
        }
        s.rect(x - 2, y - d + 1, w + 4, 3, seam);
        s.rect(x - 2, y - d, w + 4, 2, snow);
        s.rect(x - 2, y - 4, w + 4, 2, cream);
        for (let k = 0; k < 11; k++) {
          const u = x + k * 5 - 1;
          s.rect(u, y - 2, 5, 5, k % 2 ? tile : snow);
          s.rect(u, y + 2, 5, 2, k % 2 ? seam : sand);
          if (k % 3 === 0) s.rect(u + 1, y + 4, 2, 1, cream, light);
        }
        stairs(s, x + 6, b, 34, 2);
      },
      -3,
    );
  }
  const [x, y] = at(461, -413, -3);
  frame(p, x - 56, y - 20, 112, 39, 0xf8c177, cream);
  for (const [dx, dy] of [
    [-39, 4],
    [-31, 8],
    [-26, -6],
    [12, 9],
    [20, -8],
    [34, 3],
    [39, -9],
  ]) {
    p.rect(x + dx, y + dy, 4, 1, 0xe4a56c);
    p.rect(x + dx - 1, y + dy - 1, 3, 1, 0xffda93);
    p.dot(x + dx + 6, y + dy - 2, 0xd89962);
  }
  for (const s of [-1, 1]) {
    p.rect(x + 49 * s, y - 16, 2, 31, white);
    p.rect(x - 49, y + s * 15, 100, 2, white);
    p.rect(x + 17 * s, y - 15, 1, 30, white);
    p.oval(x + 3, y + s * 17, 5, 1, sand);
    p.rect(x - 2, y + s * 17 - 16, 5, 17, navy);
    p.rect(x - 2, y + s * 17 - 15, 3, 15, azure);
    p.rect(x - 2, y + s * 17 - 17, 5, 2, gold);
  }
  p.rect(x - 2, y - 30, 6, 31, slate);
  for (let j = 0; j < 11; j++) p.rect(x - 2, y - 30 + j * 3, 6, 1, pearl);
  p.rect(x - 2, y - 31, 2, 32, white);
  p.rect(x + 2, y - 31, 1, 32, white);
  p.oval(x + 29, y + 2, 5, 2, 0xc5835b);
  p.oval(x + 27, y, 4, 3, white);
  p.oval(x + 29, y - 1, 2, 2, azure);
  p.rect(x + 24, y + 1, 4, 2, gold);
  pier(p, ...at(536, -394, -3));
  for (let j = 0; j < 11; j++) {
    palm(p, ...at(358 + j * 7, -518 + j * 12), 35 + (j % 3) * 5, j);
    palm(p, ...at(471 + j * 11, -382), 29 + (j % 3) * 4, j);
    if (j < 6) palm(p, ...at(353 + j * 12, -579), 33 + (j % 2) * 6, j);
    for (const side of [-1, 1]) {
      const [a, b] = at(395 + j * 12, -526 + j * 7 + 10 * side);
      const c = [red, azure, lagoon, 0xe4779b][(j + side + 1) % 4];
      p.place(b, () => parasol(p, a, b, c));
    }
  }
  p.block(
    41,
    -141,
    91,
    18,
    14,
    12,
    (s, l, b, w) => {
      s.rect(l, b - 2, w, 3, cedar);
      s.rect(l, b - 3, w, 2, snow);
      s.rect(l + 6, b - 7, w - 12, 4, cedar);
      s.rect(l + 6, b - 7, w - 12, 1, sand);
      for (const k of [1, 7, 28, 33]) {
        s.rect(l + k, b - 15, 2, 13, cedar);
        s.rect(l + k, b - 11, 1, 8, sand);
      }
      s.poly(
        [
          [l - 5, b - 12],
          [l + 18, b - 31],
          [l + w + 5, b - 12],
        ],
        ink,
      );
      s.poly(
        [
          [l - 3, b - 14],
          [l + 18, b - 30],
          [l + w + 3, b - 14],
        ],
        dusk,
      );
      s.poly(
        [
          [l + 18, b - 30],
          [l - 3, b - 14],
          [l + 12, b - 14],
        ],
        slate,
      );
      s.poly(
        [
          [l + 18, b - 30],
          [l + 24, b - 14],
          [l + w + 3, b - 14],
        ],
        navy,
      );
      s.line(l + 18, b - 30, l + 12, b - 14, pearl);
      s.line(l + 18, b - 30, l + 24, b - 14, gold);
      s.dot(l + 18, b - 31, gold, light);
      s.rect(l - 4, b - 13, w + 8, 2, cream);
    },
    0,
    false,
  );
}
