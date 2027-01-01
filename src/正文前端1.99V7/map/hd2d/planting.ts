import {
  type Plate,
  at,
  lottery,
  navy,
  slate,
  pearl,
  white,
  cream,
  gold,
  sun,
  sky,
  rose,
  blush,
  light,
} from './glasswork';
import { frame } from './quarters';
import { hedge, tree, grove, lineOfTrees } from './gardens';
const R = Math.round;

import { island, along } from './terrain';
import { shoreLots } from './grounds';
import { streets } from './promenade';
import { car } from './campus-life';
export function planting(p: Plate) {
  const rnd = lottery(323747);
  function onStreet(x: number, y: number) {
    return streets.some(([axis, c, a, b, w]) => {
      const u = axis === 'N' ? y : x,
        v = axis === 'N' ? x : y;
      return u >= a - 3 && u <= b + 3 && Math.abs(v - c) < w / 2 + 4.1;
    });
  }
  along(island, 14, (x, y, u, v, j) => {
    const depth = 26 + R(4 * Math.sin(j * 0.43));
    const a = x - v * depth,
      b = y + u * depth;
    if ((b > 1220 && a > 1830) || (b < 420 && a < 1165) || (b > 1428 && Math.abs(a - 1280) < 146)) return;
    const e = (a - 1280) / 2,
      n = (930 - b) / 1.14;
    if (onStreet(e, n) || shoreLots.some(([w, s, r, t]) => e > w - 6 && e < r + 6 && n > s - 5 && n < t + 5)) return;
    tree(p, R(a), R(b), 19 + R(rnd() * 11), j % 19 === 5 ? 3 : j % 3);
  });
  for (const side of [-1, 1]) {
    const bank = side < 0 ? -523 : -508;
    tree(p, ...at(68 * side, bank), 24, 1);
    tree(p, ...at(61 * side, bank + 6), 21, 3);
    tree(p, ...at(56 * side, bank + 16), 17, 0);
  }
  for (const [x, y, rx, ry, n, s] of [
    [-28, 557, 144, 62, 114, 33],
    [25, 478, 102, 48, 72, 33],
    [-90, 485, 81, 48, 66, 28],
    [-143, 478, 71, 43, 72, 28],
    [527, 682, 27, 38, 21, 20],
    [410, 646, 174, 15, 39, 20],
    [-465, -620, 159, 10, 32, 21],
    [-250, -619, 113, 11, 23, 21],
    [-190, -434, 42, 6, 12, 19],
    [234, -496, 107, 28, 57, 29],
    [316, -461, 53, 37, 24, 27],
    [359, 281, 56, 11, 17, 19],
    [482, 271, 87, 16, 17, 22],
    [-460, 366, 74, 16, 18, 22],
    [210, -41, 61, 9, 14, 22],
    [-175, -174, 64, 11, 13, 18],
    [509, -292, 58, 9, 12, 14],
  ]) {
    grove(p, ...at(x, y), rx, ry, n, s);
  }
  for (const [u, v, w, c] of [
    [-440, -170, 196, rose],
    [-441, 169, 214, sun],
    [226, -394, 154, blush],
    [-432, 346, 144, rose],
    [336, -198, 96, sun],
    [493, -191, 161, sky],
    [437, 372, 146, gold],
    [187, 430, 112, rose],
    [191, 354, 144, gold],
    [-285, 354, 77, rose],
    [387, 427, 95, sky],
    [-202, -384, 108, blush],
    [-431, -425, 242, rose],
    [261, -430, 146, sun],
  ]) {
    const [x, y] = at(u, v);
    for (const k of [-1, 1]) {
      const l = x + k * R(w * 0.59) - R(w * 0.45);
      hedge(p, l, y, R(w * 0.91), 6, Math.abs(u) + k, c);
      for (let j = 0; j < w * 0.9; j += 22) tree(p, l + 6 + j, y + 7, 15, k === 1 ? 0 : 1);
    }
  }
  grove(p, ...at(77, 667), 22, 31, 14, 25);
  for (const e of [-542, -161])
    for (let i = -1; i <= 1; i++) {
      const n = -510 + i * 42;
      lineOfTrees(p, at(e, n - 9), at(e, n + 9), 3, 17, i === 0 ? 3 : 1);
    }
  for (const e of [117, 263, 279, 502]) {
    tree(p, ...at(e, 670), 17, 3);
    tree(p, ...at(e, 663), 15, 1);
  }
  for (const [e, n, count] of [
    [-470, -387, 13],
    [-175, -374, 10],
    [-271, -159, 11],
    [-439, 385, 9],
    [176, -177, 9],
    [243, -39, 7],
    [433, -48, 13],
    [336, -51, 11],
    [137, 385, 7],
    [391, 388, 9],
    [211, 43, 7],
  ]) {
    const [x, y] = at(e, n),
      w = 11 * count;
    p.rect(x - R(w / 2) - 2, y - 10, w + 3, 21, pearl);
    p.rect(x - R(w / 2), y - 9, w, 18, slate);
    for (let j = 0; j < count; j++) {
      const a = x - R(w / 2) + j * 11;
      p.rect(a, y - 9, 1, 18, cream);
      if (j % 4 !== 2) car(p, a + 6, y, true, [0, 1, 3, 4, 5, 4, 0][j % 7]);
    }
  }
  for (const [a, b] of [
    [-458, 175],
    [370, -239],
    [421, 46],
    [190, 363],
    [343, 428],
    [-420, -189],
    [-212, -246],
  ]) {
    const [x, y] = at(a, b);
    p.place(y, () => {
      p.shade(x, y, 28, 6, 0.41);
      for (let j = -24; j <= 24; j += 8) p.rect(x + j, y - 10, 1, 10, navy);
      frame(p, x - 26, y - 15, 53, 8, sky);
      p.rect(x - 25, y - 8, 51, 1, cream, light);
      for (let j = -23; j < 24; j += 7) p.rect(x + j, y - 14, 1, 6, white);
    });
  }
}
