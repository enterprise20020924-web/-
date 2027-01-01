import { hedge, lineOfTrees, tree } from './gardens';
import {
  type Pixel,
  type Plate,
  at,
  azure,
  copper,
  cream,
  deep,
  ellipse,
  gold,
  ice,
  ink,
  lagoon,
  light,
  navy,
  neon,
  ocean,
  pearl,
  pool,
  rose,
  silver,
  sky,
  slate,
  snow,
  steel,
  sun,
  tau,
  white,
  windowLight,
} from './glasswork';
import { curtain, doors, frame, house, ledge, link, panel, roof, stairs } from './quarters';
const R = Math.round;

import { banner } from './campus-life';
import { brass, canopy, chalk, fluted, gilt, ivory, jewel, lightwell, marble, rail, shadow } from './facets';
import { hall } from './highlands';

function parasol(s: Pixel, x: number, y: number, c: number, shade: number) {
  s.oval(x + 3, y, 8, 3, 0x686181);
  s.oval(x, y - 1, 5, 2, ivory);
  s.rect(x, y - 8, 1, 8, copper);
  s.oval(x, y - 6, 8, 4, shade);
  s.oval(x, y - 8, 8, 4, c);
  s.poly(
    [
      [x - 8, y - 8],
      [x, y - 12],
      [x - 3, y - 6],
    ],
    cream,
  );
  s.poly(
    [
      [x + 5, y - 5],
      [x, y - 12],
      [x + 1, y - 4],
    ],
    marble,
  );
  s.line(x - 6, y - 10, x, y - 12, ivory);
  s.rect(x - 1, y - 13, 2, 2, gilt, light);
}

function loggia(s: Pixel, l: number, top: number, h: number, side: number, tint: number) {
  const west = tint === ocean;
  const flower = west ? 0xff8d80 : 0xd1b5fe;
  const dark = west ? 0x313f74 : 0x264963;
  const edge = l - (side < 0 ? 3 : 1);
  panel(s, l, top + 1, 38, h - 3, 4, 17, west ? sky : lagoon);
  s.rect(l + 18, top + 2, 2, h - 5, marble);
  // Each bank has its own pattern of open curtains, recesses and planted landings.
  const rooms = [0, 2, -1, 1, 1, 3, -1, 0, 3, 2, 1, -1, 3, 0, 0, 2, -1];
  for (let j = 1; j <= rooms.length; j++) {
    const row = top + R((h * j) / rooms.length);
    const bay = rooms[(j + (west ? 0 : 5) + (side > 0 ? 8 : 0)) % rooms.length];
    if (bay >= 0) {
      const u = l + 2 + R(9.5 * bay);
      s.rect(u, row - 6, 6, 5, dark);
      s.rect(u + 1, row - 5, 5, 4, j % 3 ? 0xdfa477 : 0x99c8e0, j % 3 ? light : 0x375996);
      s.rect(u + 1, row - 5, 2, 3, j % 3 ? cream : ivory, j % 3 ? windowLight : 0);
      s.rect(u + 5, row - 5, 1, 4, j % 2 ? flower : 0x6382ab);
    }
    const landing = j === 4 || j === 9 || j === 13 || j === 17;
    s.rect(edge + 1, row, 41, landing ? 3 : 1, dark);
    s.rect(edge, row - 1, 42, 1, j % 2 ? 0xa3c5df : marble);
    s.rect(edge, row - 1, side < 0 ? 17 : 8, 1, ivory);
    if (landing) {
      s.rect(edge - 1, row - 2, 44, 3, marble);
      s.rect(edge, row - 2, 42, 1, ivory);
      s.rect(edge, row, 42, 1, tint);
      const u = edge + (j % 2 === 0 ? 4 : 21);
      s.rect(u, row - 4, 16, 3, 0x205062);
      s.rect(u + 1, row - 5, 13, 2, 0x4b9663);
      for (const k of [1, 6, 10]) {
        s.rect(u + k, row - 6, 4, 2, 0x9ec66b);
        s.rect(u + k, row - 5, 2, 2, flower);
      }
      s.rect(u + 13, row - 4, 2, j === 9 ? 7 : 4, 0x37775d);
      s.rect(u + 13, row - 3, 1, 3, 0x86b761);
      s.rect(edge + (j % 2 === 0 ? 24 : 5), row - 2, 12, 1, gilt, light);
    } else if (j === 2 || j === 7 || j === 15) {
      const u = edge + (bay > 1 ? 6 : 24);
      s.rect(u, row - 5, 11, 1, dark);
      s.rect(u + 1, row - 5, 4, 5, ivory);
      s.rect(u + 6, row - 5, 3, 4, flower);
    }
  }
}

function residences(p: Plate) {
  for (const t of [-1, 1]) {
    const a = 187 + t * 43,
      room = t === 1 ? 33 : 32;
    const c = t === 1 ? lagoon : ocean;
    // The roof setbacks are part of each residence, not a third building in the gap.
    p.block(room, a, 552, 64, 146, 91, (s, x, b, w, _d, h) => {
      const cx = x + R(w / 2);
      curtain(s, x + 6, b - 120, w - 12, 39, 8, 'balcony', c);
      roof(s, x + 6, b - 159, w - 12, 42, 'sun', t);
      curtain(s, x, b - 18, w, 22, 3, 'glass', c);
      roof(s, x, b - 40, w, 67, 'fern');
      const y = b - 55,
        H = h - 26,
        top = y - H;
      // Recessed twin loggias with planted breaks, punctuated by a tall A/B core.
      frame(s, cx - 52, top - 38, 105, 39, marble, ivory);
      for (const side of [-1, 1]) {
        const l = cx + side * 32 - 19;
        frame(s, l, top - 34, 38, 30, t < 0 ? 0xe3bc91 : 0x7da37a);
        hedge(s, l + 3, top - 29, 31, 6, 41, t < 0 ? rose : 0xb7bcff);
        if (t < 0) {
          for (let i = 0; i < 3; i++) s.rect(l + 4, top - 20 + i * 5, 30, 1, 0xc39072);
          parasol(s, l + 19, top - 11, side < 0 ? rose : gold, copper);
        } else {
          s.rect(l + 6, top - 20, 28, 12, 0x406663);
          lightwell(s, l + 4, top - 23, 27, 13, lagoon);
        }
        rail(s, l - 2, top - 6, 42, 5);
        loggia(s, l, top, H, side, c);
        const u = cx + side * 52;
        fluted(s, u - 4, top - 5, 8, H + 6);
        s.rect(u, top - 2, 2, H, c, 0x215790);
        s.rect(u + side * 3, top - 1, 1, H, ivory);
      }
      frame(s, cx - 15, top - 44, 30, 42, chalk, white);
      lightwell(s, cx - 11, top - 40, 22, 19, t < 0 ? ice : lagoon);
      s.rect(cx - 14, top - 16, 29, H + 16, shadow);
      for (const l of [cx - 14, cx + 10]) fluted(s, l, top - 14, 5, H + 16);
      panel(s, cx - 9, top + 13, 19, H - 13, 2, 12, azure);
      for (const floor of [4, 9, 13]) {
        const row = top + R((H * floor) / 17);
        s.rect(cx - 10, row - 1, 21, 3, shadow);
        s.rect(cx - 10, row - 1, 21, 1, gilt, light);
      }
      s.rect(cx - 10, top - 11, 21, 29, c, t === 1 ? 0x125965 : 0x173c6a);
      s.rect(cx - 9, top - 10, 19, 1, white);
      s.rect(cx - 10, top + 17, 21, 1, gilt, light);
      const v = top - 5;
      if (t < 0) {
        s.line(cx - 5, v + 14, cx, v, white, 3, windowLight);
        s.line(cx, v, cx + 5, v + 14, white, 3, windowLight);
        s.rect(cx - 3, v + 9, 8, 2, gilt, light);
      } else {
        for (let j = 0; j < 2; j++) {
          s.rect(cx - 5, v + j * 7, 8, 3, white, windowLight);
          s.rect(cx + 3, v + j * 7 + 2, 3, 5, white, windowLight);
        }
        s.rect(cx - 5, v, 3, 16, white, windowLight);
        s.rect(cx - 5, v + 14, 9, 2, white, windowLight);
      }
      canopy(s, cx, b - 36, 58, 10, c);
      doors(s, cx, b - 18, 29, 16, c);
      for (const u of [x + 12, x + w - 45]) hedge(s, u, b - 7, 32, 5, 8, rose);
    });
    lineOfTrees(p, at(a + 23 * t, 441), at(a + 23 * t, 490), 6, 21, 3);
    for (let k = 0; k < 4; k++) hedge(p, ...at(a - 11, 443 + k * 12), 42, 4, k);
    const x = 385 + t * 42;
    p.block(t === -1 ? 30 : 31, x, 542, 69, 121, 58, (s, l, y, w, _d, h) => {
      const a = l + R(w / 2),
        b = y - 10,
        top = b - h + 25;
      curtain(s, l + 7, y - 90, w - 14, 28, 4, 'gallery', sky);
      roof(s, l + 7, y - 118, w - 14, 38, 'terrace', 4);
      curtain(s, l, b, w, h - 25, 6, 'gallery', gold);
      frame(s, l, top - 62, w, 62, 0xd6cfbf, white);
      for (const sign of [-1, 1]) {
        const u = a + 52 * sign;
        panel(s, u - 13, top - 3, 26, 71, 3, 6, t < 0 ? azure : sky);
        frame(s, u - 14, top - 51, 28, 46, marble, ivory);
        lightwell(s, u - 11, top - 49, 22, 31, t < 0 ? ice : lagoon);
        fluted(s, u - 17, top - 7, 7, b - top + 7, true);
        fluted(s, u + 10, top - 7, 7, b - top + 7, true);
        ledge(s, u - 17, top - 7, 34, gold);
        for (let j = 0; j < 3; j++) {
          const v = b - 12 - j * 20;
          rail(s, u - 12, v, 24, 4);
          s.rect(u - 14, v + 5, 29, 2, marble);
        }
      }
      // The two reception halls share a gilt drum, with a dome and a folded lantern.
      const v = top - 33;
      s.oval(a + 3, v + 5, 38, 23, 0x777595);
      s.oval(a, v, 38, 23, brass, light);
      s.oval(a, v - 3, 38, 23, ivory);
      s.oval(a, v - 4, 34, 21, shadow);
      if (t < 0) {
        s.oval(a, v - 6, 33, 18, 0x343d77);
        s.oval(a - 2, v - 10, 31, 18, 0x3763a6);
        s.oval(a - 5, v - 14, 27, 16, 0x5195d1);
        s.oval(a - 9, v - 18, 21, 12, 0x91cbef);
        s.oval(a - 16, v - 21, 10, 4, 0xdaf5fa);
        for (let i = 0; i < 12; i++) {
          const dx = Math.cos((i * tau) / 12),
            dy = Math.sin((i * tau) / 12) * 0.55;
          s.line(a + dx * 33, v - 6 + dy * 33, a + dx * 25, v - 17 + dy * 25, dx > 0 ? marble : ivory);
          s.line(a + dx * 25, v - 17 + dy * 25, a + dx * 9, v - 23 + dy * 9, gilt, 1, i % 3 === 0 ? light : 0);
        }
      } else {
        const facets = [0x2d6182, 0x398997, 0x64b7bd, 0x9ddbd3, 0xace9df, 0x69b6bd, 0x438ea5, 0x335881];
        const ring = ellipse(a, v - 6, 33, 18, 8);
        for (let i = 0; i < 8; i++) {
          s.poly([ring[i], ring[i + 1], [a, v - 28]], facets[i]);
          s.line(...ring[i], a, v - 28, i < 4 ? gilt : ivory, 2);
          s.line(...ring[i], ...ring[i + 1], ivory);
        }
        s.lineStrip(ellipse(a, v - 16, 18, 10, 8), gilt, 1, light);
      }
      s.oval(a, v - 23, 12, 6, brass, light);
      s.oval(a, v - 25, 9, 5, 0x346692);
      s.rect(a - 1, v - 33, 3, 10, gilt, light);
      s.dot(a, v - 34, white, light);
      panel(s, a - 31, top + 8, 62, h - 36, 7, 4, ocean);
      for (let j = 0; j < 6; j++) fluted(s, a - 35 + 13 * j, top + 12, 6, b - top - 12);
      s.poly(
        [
          [a - 43, top + 9],
          [a, top - 11],
          [a + 43, top + 9],
        ],
        shadow,
      );
      s.poly(
        [
          [a - 39, top + 6],
          [a, top - 10],
          [a + 39, top + 6],
        ],
        ivory,
      );
      s.poly(
        [
          [a - 29, top + 4],
          [a, top - 6],
          [a + 29, top + 4],
        ],
        0x2e5987,
      );
      ledge(s, a - 41, top + 8, 82);
      jewel(s, a, top + 1, 7, 9);
      rail(s, a - 32, b - 31, 64, 5);
      doors(s, a, b, 25, 19, gold);
      stairs(s, a - 25, b + 1, 50, 5);
      for (const side of [-1, 1]) {
        const u = a + side * 44;
        hedge(s, u - 11, b + 2, 22, 4, 38 + side, t < 0 ? rose : 0xc5adfa);
        s.rect(u - 1, b - 10, 2, 9, navy);
        s.rect(u - 3, b - 13, 6, 5, copper);
        s.rect(u - 2, b - 13, 4, 4, cream, windowLight);
        s.rect(u - 3, b - 14, 6, 1, brass);
      }
    });
    lineOfTrees(p, at(x + t * 24, 434), at(x + t * 24, 476), 6, 21);
    frame(p, ...at(x - 11, 454), 40, 14, pool);
  }
  link(p, 187, 529, 21, 7, 12);
  link(p, 187, 553, 21, 7, 19);
  for (let i = 0; i < 3; i++)
    house(p, 34, 496, 448 + 56 * i, 38, 22, 6 - (i % 2), {
      style: 'balcony',
      pitch: 3.73,
      roof: i === 1 ? 'sun' : 'fern',
      accent: i === 1 ? lagoon : brass,
      porch: true,
    });
}
function clubs(p: Plate) {
  p.block(24, 184, 313, 104, 51, 34, (s, x, y, w, d) => {
    const a = x + w / 2,
      b = y - 42;
    curtain(s, x, y, w, 42, 3, 'glass', gold);
    // Paired north lights fold like the wings of the art club's emblem.
    frame(s, x, b - d, w, d, marble);
    for (const sign of [-1, 1]) {
      const left = sign < 0 ? x + 3 : a + 9;
      panel(s, left, b + 1, 92, 39, 8, 2, sky);
      for (let i = 0; i < 5; i++) {
        const u = left + i * 20;
        fluted(s, u, b + 3, 5, 38);
        const shade = [0x489bda, 0xf2c16a, 0x64bdc7, 0xd8899e, 0x6888bb][sign < 0 ? i : 4 - i];
        const hem = b + (i % 2 ? 32 : 27);
        s.rect(u + 6, b + 6, 8, hem - b - 3, shadow);
        s.rect(u + 4, b + 5, 8, hem - b - 5, shade);
        s.rect(u + 4, b + 5, 1, hem - b - 5, cream);
        s.line(u + 4, hem, u + 11, hem - 5, white, 2);
        s.line(u + 4, hem - 5, u + 11, hem - 10, gilt);
        s.rect(u + 3, b + 4, 10, 1, brass, light);
      }
      const tip = a + sign * 102;
      const base = a + sign * 8;
      const peak = b - 19;
      s.poly(
        [
          [base, b - d],
          [tip, b - d - 15],
          [tip, b + 1],
          [base, b + 1],
        ],
        shadow,
      );
      s.poly(
        [
          [base, b - 2],
          [tip, peak],
          [tip, b - 2],
        ],
        0x204978,
      );
      const facets =
        sign < 0
          ? [0x3969a0, 0x4f89be, 0x78b1dc, 0x94c7ea, 0xaedff1, 0x83c3e3, 0x699fce]
          : [0x314477, 0x33558e, 0x406ba7, 0x4481bd, 0x5799cc, 0x67accf, 0x5488bb];
      for (let i = 0; i < 7; i++) {
        const u = base + R((sign * 94 * i) / 7),
          v = base + R((sign * 94 * (i + 1)) / 7);
        const z = b - 3 - R((16 * i) / 7),
          k = b - 3 - R((16 * (i + 1)) / 7);
        s.poly(
          [
            [u, z],
            [v, k],
            [v, k - d + 2],
            [u, z - d + 2],
          ],
          facets[i],
        );
        // Each diagonal gleam crosses several panes without restarting at the ribs.
        const stripe = sign < 0 ? i - 2 : i - 1;
        if (stripe >= 0 && stripe < 4) {
          const j = z - 6 - 8 * (sign < 0 ? stripe : 4 - stripe);
          const h = k + j - z + 8 * sign;
          s.poly(
            [
              [u, j],
              [v, h],
              [v, h - 12],
              [u, j - 12],
            ],
            sign < 0 ? 0xd9f5fa : 0x85c3db,
          );
          s.line(u, j - 15, v, h - 15, sign < 0 ? white : 0xb3e4ea, 2);
        }
        s.line(u, z - 22, v, k - 22, sign < 0 ? 0x75add1 : 0x36679e);
        s.rect(v, b - 2 - R((16 * (i + 1)) / 7), 1, 1 + R((16 * (i + 1)) / 7), ivory);
        s.line(u + 2, z - d, u + 2, z, sign < 0 ? 0x5c91b9 : 0x334f86, 2);
        s.line(u, z - d, u, z, sign < 0 ? white : marble, 2, i === 4 ? 0x77c8e2 : 0);
      }
      s.line(tip, peak - d, tip, peak, ivory, 3);
      s.line(base, b - 3, tip, peak, ivory, 4);
      s.line(base, b, tip, peak + 3, gilt, 1, light);
      s.line(base, b - d - 2, tip, peak - d, white, 2);
      s.line(tip, peak + 4, tip - 20 * sign, b, marble, 4);
      s.line(base, b - d + 12, tip, peak - d + 12, gilt, 2, 0x945935);
      s.line(base, b - d + 9, tip, peak - d + 9, white, 2);
    }
    panel(s, a - 9, b - d - 1, 19, d + 28, 2, 7, azure);
    s.rect(a - 1, b - d, 3, d, gilt, light);
    ledge(s, x, b, w);
    doors(s, a, y, 31, 19, gold);
    jewel(s, a, b + 6, 9, 11);
    stairs(s, a - 23, y, 46, 5);
  });
  house(p, 24, 147, 247, 37, 28, 4, { style: 'class', roof: 'fern', porch: true });
  house(p, 26, 145, 124, 42, 57, 5, { style: 'gallery', roof: 'terrace', accent: rose, porch: true });
  house(p, 27, 216, 127, 58, 62, 7, { style: 'gallery', roof: 'atrium', accent: gold, porch: true });
  house(p, 45, 221, 238, 31, 47, 4, { style: 'class', roof: 'sun', porch: true });
  const [cx, cy] = at(164, 202);
  for (let j = 0; j < 20; j++) {
    const t = (tau * j) / 20;
    if (Math.abs(Math.cos(t)) < 0.23) continue;
    tree(p, cx + R(62 * Math.cos(t)), cy + R(34 * Math.sin(t)), 25, j % 3 === 2 ? 0 : 3);
  }
  p.place(cy, () => {
    p.oval(cx, cy, 14, 7, navy);
    p.oval(cx, cy - 3, 14, 7, snow);
    for (const side of [-1, 1]) {
      const c = side === 1 ? gold : azure;
      p.line(cx, cy - 4, cx + side * 12, cy - 21, c, 5);
      p.line(cx + side * 12, cy - 21, cx + side * 5, cy - 35, c, 4);
      p.line(cx - 1, cy - 5, cx + side * 10, cy - 21, white, 1, light);
    }
    for (let i = 0; i < 5; i++) {
      const angle = (i * tau) / 5;
      const x = cx + R(5 * Math.sin(angle)),
        y = cy - 23 - R(5 * Math.cos(angle));
      p.oval(x, y, 3, 3, 0xd87f94);
      p.oval(x - 1, y - 1, 2, 2, 0xffd4cc, 0xa15679);
    }
    p.oval(cx, cy - 23, 2, 2, gilt, light);
  });
  link(p, 110, 115, 24, 6, 9);
}

function gym(p: Plate) {
  p.block(8, 336, -132, 109, 84, 33, (s, x, b, w, d) => {
    const a = x + w / 2,
      y = b - 43;
    curtain(s, x, b, w, 43, 3, 'glass', sky);
    const mid = y - R(d / 2);
    frame(s, x, y - d, w, d, 0x313e76, ivory);
    frame(s, x + 5, y - d + 4, w - 10, d - 9, 0x245788, silver);
    s.rect(a - 89, mid - 33, 179, 67, 0x459acb);
    s.poly(
      [
        [a - 55, mid + 33],
        [a - 9, mid - 33],
        [a + 89, mid - 33],
        [a + 89, mid + 33],
      ],
      0x397eb8,
    );
    s.poly(
      [
        [a + 16, mid + 33],
        [a + 62, mid - 33],
        [a + 89, mid - 33],
        [a + 89, mid + 33],
      ],
      0x3468a1,
    );
    for (const sign of [-1, 1]) {
      const end = a + sign * 89;
      const key = end - sign * 33;
      s.rect(a - 89, mid + sign * 33, 179, 1, ivory);
      s.rect(end, mid - 33, 1, 67, ivory);
      s.lineStrip(ellipse(end, mid, 45, 28, 28, (sign * tau) / 4, tau / 2), ivory);
      s.rect(Math.min(end, key), mid - 11, 34, 23, ivory);
      s.rect(Math.min(end, key) + 1, mid - 10, 32, 21, sign < 0 ? 0xe98e55 : 0x2799a5);
      s.lineStrip(ellipse(key, mid, 12, 7, 24), ivory);
      s.rect(end - 2, mid, 5, 3, shadow);
      s.rect(end - 1, mid - 10, 3, 11, steel);
      s.rect(end - 1, mid - 10, 1, 10, white);
      s.rect(end - 2, mid - 14, 5, 10, navy);
      s.rect(end - 2, mid - 14, 4, 9, ivory);
      s.lineStrip(ellipse(end - sign * 5, mid - 7, 4, 2, 16), 0xff773e, 2);
      s.lineStrip(ellipse(end - sign * 5, mid - 7, 3, 1, 12), cream);
      const u = a + sign * 101,
        v = y - d + 6;
      s.rect(u, v - 17, 2, 19, ink);
      s.rect(u - 6, v - 21, 15, 6, navy);
      for (let k = 0; k < 3; k++) s.rect(u - 5 + k * 5, v - 20, 4, 4, ivory, windowLight);
      s.rect(u - 6, v - 22, 14, 1, gilt);
    }
    s.rect(a, mid - 33, 1, 67, cream);
    s.oval(a, mid, 16, 10, 0x2a508e);
    s.lineStrip(ellipse(a, mid, 16, 10), white);
    jewel(s, a, mid, 7, 8);
    panel(s, a - 45, y + 2, 90, 39, 8, 2, ocean);
    for (const sign of [-1, 1]) {
      const u = a + sign * 66;
      s.rect(u - 25, y, 51, 42, marble);
      panel(s, u - 19, b - 14, 38, 13, 5, 1, sky);
      fluted(s, u - 25, y + 1, 7, 41);
      fluted(s, u + 19, y + 1, 7, 41);
      s.rect(u - 19, y + 2, 39, 26, white);
      s.rect(u - 17, y + 4, 35, 22, shadow);
      s.rect(u - 16, y + 5, 33, 20, 0x142f5e, 0x12326d);
      for (let j = 0; j < 4; j++) {
        const z = u - 15 + j * 7;
        s.line(z, y + 23, z + 12, y + 6, 0x284373, 2, 0x143f79);
      }
      for (const i of [-1, 0, 1]) {
        const r = u + i * 8;
        const col = i === 0 ? ivory : sign < 0 ? 0xffb46b : ice;
        const glow = i === 0 ? neon : sign < 0 ? 0xc36746 : 0x3672af;
        s.line(r - 3, y + 20, r + 3, y + 15, col, 2, glow);
        s.line(r + 3, y + 15, r - 3, y + 10, col, 2, glow);
      }
      s.rect(u - 16, y + 24, 33, 1, sign < 0 ? gilt : ice, sign < 0 ? light : neon);
    }
    s.rect(a - 95, y - 5, 190, 7, navy);
    for (let j = 0; j < 23; j++) {
      const t = a - 92 + j * 8;
      s.line(t, y - 4, t + 4, y + 1, marble);
      s.line(t + 4, y + 1, t + 8, y - 4, white);
    }
    ledge(s, a - 97, y - 6, 194);
    for (const sign of [-1, 1]) {
      const v = a + sign * 32;
      fluted(s, v - 4, y + 5, 9, 37);
      s.rect(v - 4, y + 6, 8, 25, azure, 0x17518e);
      s.line(v - 4, y + 26, v, y + 20, white);
      s.line(v, y + 20, v + 4, y + 26, white);
    }
    jewel(s, a, y + 3, 7, 8);
    doors(s, a, b - 9, 33, 14, azure);
    canopy(s, a, b - 22, 58, 7);
    stairs(s, a - 37, b - 8, 74, 9);
  });
  for (const t of [-1, 1]) banner(p, ...at(336 + t * 28, -194), 23);
  p.block(9, 478, -126, 103, 82, 23, (s, x, b, w, d, h) => {
    curtain(s, x, b, w, h, 2, 'glass', lagoon);
    const y = b - h - d;
    frame(s, x - 1, y, w + 2, d, pearl);
    frame(s, x + 8, y + 7, w - 16, d - 13, 0x236596);
    for (let j = 0; j < 6; j++) {
      const v = y + 13 + j * 11;
      s.rect(x + 16, v, w - 32, 11, j < 3 ? 0x38b9ca : 0x349abc);
      s.rect(x + 16, v + 1, w - 32, 3, j < 3 ? 0x6ddedc : 0x53c0d5);
      s.rect(x + 23, v + 6, w - 46, 1, 0x236da8);
      s.rect(x + 16, v, w - 32, 1, ivory, j === 3 ? 0x2e859f : 0);
      for (const sign of [-1, 1]) {
        const end = x + w / 2 + sign * (w / 2 - 16);
        s.rect(end - (sign > 0 ? 16 : 0), v, 16, 2, j % 2 ? gilt : 0xff8e72);
        s.rect(end - 8 * sign, v + 4, 2, 5, 0x245789);
        s.rect(end - 3, v + 4, 6, 5, shadow);
        s.rect(end - 3, v + 3, 5, 4, ivory);
      }
      for (let k = 0; k < 4; k++) {
        const u = x + 29 + k * 39 + ((j * 13 + k * 5) % 21);
        s.rect(u, v + 4, 6, 1, 0xa1f2e8);
        s.rect(u + 6, v + 3, 4, 1, 0xebfff2);
        s.rect(u + 10, v + 4, 3, 1, 0x91e3e6);
      }
    }
    // The water remains visible below the uninterrupted glazed roof.
    for (const u of [x + 55, x + 89, x + 177]) {
      s.line(u, y + 13, u - 30, y + d - 15, 0x9ce5ea, 4);
      s.line(u + 5, y + 13, u - 25, y + d - 15, 0xdaf7f6);
    }
    for (let j = 0; j < 9; j++) {
      const a = x + 11 + j * 23;
      s.rect(a + 2, y + 7, 2, d - 12, 0x477fa6);
      s.rect(a, y + 4, 2, d - 12, j < 5 ? ivory : marble);
      s.rect(a - 2, y + 3, 6, 6, ivory);
      s.rect(a - 2, y + d - 12, 6, 8, marble);
      if (j % 2 === 0) s.rect(a + 2, y + 5, 1, d - 15, 0xa1ecfd, 0x279bac);
    }
    for (let j = 0; j < 5; j++) s.rect(x + 10, y + 6 + j * 19, w - 20, 1, 0xd7f7fd);
    ledge(s, x, b - h, w, lagoon);
    for (let j = 0; j < 5; j++) {
      const u = x + 11 + 46 * j;
      fluted(s, u - 4, b - h + 2, 8, h - 3);
    }
    doors(s, x + w / 2, b, 40, 18, lagoon);
  });
  hall(p, 12, 181, -120, 76, 48, 26);
}
export function eastern(p: Plate) {
  residences(p);
  clubs(p);
  gym(p);
  for (const t of [-1, 1]) house(p, 35, 227 + t * 45, -243, 61, 20, 2, { style: 'glass', roof: 'fern', accent: gold });
  p.block(35, 227, -328, 145, 79, 23, (s, x, b, w, d, h) => {
    const a = x + w / 2,
      t = b - h;
    curtain(s, x, b, w, h, 3, 'glass', gold);
    frame(s, x, t - d, w, d, 0xddd0bb, ivory);
    for (const side of [-1, 1]) {
      const l = side < 0 ? x + 3 : x + w - 72;
      frame(s, l, t - d + 4, 69, d - 12, 0xc79573, ivory);
      for (let k = 0; k < 8; k++) s.rect(l + 4, t - d + 10 + k * 9, 61, 1, 0xe3b882);
      for (const y of [t - d + 10, t - 31]) {
        hedge(s, l + 6, y, 55, 4, 34, rose);
        for (let k = 0; k < 3; k++) {
          const u = l + 14 + k * 20;
          const warm = (k === 1) === side > 0;
          parasol(s, u, y + 15, warm ? 0xf88e6c : 0x57bfc2, warm ? 0xb45143 : 0x32638b);
        }
      }
      frame(s, l + 5, t - d + 33, 59, 17, 0x79a568, ivory);
      for (let k = 0; k < 3; k++) hedge(s, l + 10 + k * 17, t - d + 39, 12, 4, 64 + k, 0xffe097);
      rail(s, l, t - 10, 69, 5);
    }
    const z = t - d + 6;
    frame(s, a - 73, z, 146, d - 11, marble, white);
    lightwell(s, a - 68, z + 5, 136, d - 21, ice);
    for (let j = -2; j <= 2; j++) {
      const u = a + j * 26;
      s.rect(u + 2, z + 8, 3, d - 20, 0x507097);
      s.rect(u - 1, z + 4, 4, d - 22, ivory);
      s.rect(u, z + 5, 1, d - 24, brass);
      s.rect(u - 2, z + d - 20, 6, 2, gilt, light);
    }
    ledge(s, x, t, w, brass);
    for (const side of [-1, 1]) {
      const l = side < 0 ? x + 4 : a + 25;
      panel(s, l, t + 5, 116, h - 7, 11, 2, brass);
      for (let j = 0; j < 4; j++) {
        const u = l + 28 * j;
        s.rect(u + 1, b - 17, 27, 7, 0x543451);
        s.rect(u + 3, b - 7, 23, 3, 0x814543);
        s.rect(u + 3, b - 8, 23, 1, gilt, 0xd88549);
        for (let k = 0; k < 5; k++) {
          const stripe = u + 2 + k * 5;
          const c = k % 2 ? cream : side < 0 ? 0xe87b56 : 0x319ba0;
          s.rect(stripe, b - 21, 5, 7, c);
          s.rect(stripe, b - 21, 5, 1, k % 2 ? ivory : gilt);
          s.rect(stripe, b - 14, 5, 2, k % 2 ? 0xe7c98c : side < 0 ? 0xb04c46 : 0x275a75);
          s.rect(stripe + 1, b - 12, 3, 1, c);
        }
      }
      for (let k = 0; k <= 4; k++) fluted(s, l - 2 + 28 * k, t + 3, 5, h - 3);
    }
    doors(s, a, b, 33, 19, gold);
    canopy(s, a, b - 17, 60, 10, brass);
    // Enamel coffee sign set into the lintel, below the glazed dining room.
    frame(s, a - 16, t - 8, 33, 20, 0x583645, gilt);
    s.rect(a - 7, t + 1, 12, 4, ivory, windowLight);
    s.rect(a - 6, t + 5, 10, 2, cream, light);
    s.rect(a + 5, t + 1, 4, 4, ivory, light);
    s.rect(a + 5, t + 2, 2, 2, 0x583645);
    s.rect(a - 9, t + 8, 17, 1, gilt, light);
    for (const u of [a - 4, a]) {
      s.line(u, t - 1, u + 1, t - 3, cream, 1, light);
      s.dot(u, t - 4, ivory, light);
    }
  });
  for (const t of [-1, 1])
    for (let j = 0; j < 6; j++) {
      const [a, b] = at(227 + t * (21 + 9 * j), -384);
      p.place(b, () => {
        parasol(p, a, b, j % 2 ? rose : azure, j % 2 ? 0xb45257 : 0x2b619b);
      });
    }
  p.block(19, 464, -300, 26, 14, 6, (s, x, b, w, d, h) => {
    s.rect(x, b - h, w, h, slate);
    s.rect(x + 6, b - h + 1, w - 12, h, deep);
    frame(s, x - 1, b - h - d + 2, w + 2, d, steel);
    s.rect(x + 9, b - h + 2, w - 18, 1, sun, light);
    for (const t of [x + 4, x + w - 7]) s.rect(t, b - 6, 3, 6, gold);
  });
}
