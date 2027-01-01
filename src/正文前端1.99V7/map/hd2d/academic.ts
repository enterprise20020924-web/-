import {
  blueGrey,
  brass,
  canopy,
  chalk,
  fluted,
  gilt,
  ivory,
  jewel,
  lightwell,
  marble,
  pewter,
  rail,
  shadow,
} from './facets';
import { grove, hedge, lineOfTrees } from './gardens';
import {
  type Plate,
  type Pt,
  at,
  azure,
  blend,
  cream,
  deep,
  ellipse,
  gold,
  green,
  ice,
  lagoon,
  light,
  lime,
  navy,
  neon,
  ocean,
  pearl,
  pi,
  pool,
  rose,
  silver,
  sky,
  snow,
  steel,
  stone,
  tau,
  white,
  windowLight,
} from './glasswork';
import { medallion, paved } from './promenade';
import { curtain, doors, frame, house, ledge, link, panel, pillar, roof, stairs } from './quarters';
const R = Math.round;

// The central glass hall opens across the long lawn. All four bridges sit below the eaves.
function college(p: Plate) {
  const [cx, y] = at(-440, -16);
  for (let j = 0; j < 2; j++) {
    const a = y + j * 42;
    p.rect(cx - 28, a, 57, 37, steel);
    p.rect(cx - 27, a, 55, 35, cream);
    for (let k = 0; k < 6; k++) p.rect(cx - 24, a + 3 + k * 5, 49, 5, k % 2 ? 0x76af42 : 0x90c34e);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const u = cx + s * 72,
        b = y + 3 + j * 42;
      frame(p, u - 13, b, 26, 34, 0x35b5d0, cream);
      for (let k = 0; k < 20; k++) p.rect(u - 9 + p.rand() * 15, b + 5 + p.rand() * 25, 5, 1, k % 3 ? ice : azure);
      hedge(p, cx + s * 43 - 5, b + 1, 10, 29, 283 + j, j === 0 ? rose : 0x92beff);
    }
    const x = -440 + 77 * s;
    house(p, 1, x, -10, 27, 107, 6, { style: 'gallery', roof: 'terrace', accent: ocean });
    house(p, 4, -440 + s * 73, 104, 63, 28, 6, { style: 'class', roof: 'steps', porch: true });
    house(p, 1, -440 + s * 73, -110, 72, 28, 5, { style: 'class', roof: 'atrium', porch: true });
    link(p, -440 + s * 50.4, 21, 26, 6, 5);
    link(p, x, 67, 7, 43, 5);
    link(p, x, -80, 7, 29, 5);
    lineOfTrees(p, at(-440 + s * 51, -9), at(-440 + s * 51, -79), 7, 17, s === 1 ? 3 : 0);
    for (let k = 0; k < 6; k++) p.lamp(cx + s * 31, y + k * 14, 9);
  }
  house(p, 4, -440, 113, 59, 21, 6, { style: 'gallery', roof: 'slate', accent: gold });
  p.block(1, -440, 34, 74, 32, 33, (s, x, b, w, d, h) => {
    const a = x + R(w / 2);
    const t = b - h + 4;
    frame(s, x, t - d, w, d, marble, ivory);
    lightwell(s, a - 48, t - d + 4, 96, d - 10, ice);
    for (const sign of [-1, 1]) {
      const u = a + sign * 62;
      frame(s, u - 10, t - d + 4, 20, d - 9, shadow);
      for (let k = 0; k < 4; k++) {
        const v = t - d + 7 + 5 * k;
        s.rect(u - 7, v, 15, 4, pewter);
        s.rect(u - 8, v, 15, 3, marble);
        s.rect(u - 8, v, 14, 1, ivory);
      }
      const rib = a + sign * 20;
      s.line(rib, t - d + 7, rib - sign * 3, t - d + 13, ivory, 2);
      s.line(rib - sign * 3, t - d + 13, rib, t - 10, shadow, 3);
      s.line(rib - sign * 3, t - d + 13, rib, t - 10, gilt, 1, 0xb07847);
    }
    // The upper storeys are one uninterrupted sheet of glass behind the entry frame.
    panel(s, x + 2, t + 1, w - 4, h - 6, 16, 3, sky);
    ledge(s, x, t, w);
    ledge(s, x + 6, t + 14, w - 12, blueGrey);
    for (const side of [-1, 1]) {
      const u = a + side * 50;
      fluted(s, u - 7, t - 9, 15, h + 5, true);
      fluted(s, u + side * 10 - 3, t - 7, 7, h + 3);
      // The split tails leave a wedge of sunlit stone between them.
      for (let i = -5; i <= 5; i++) {
        const length = h - 22 + Math.abs(i);
        s.rect(u + i + 1, t + 9, 1, length, shadow);
        s.rect(u + i, t + 7, 1, length, i < -2 ? 0x457dc5 : i < 2 ? 0x235399 : 0x193967);
        s.rect(u + i, t + 5 + length, 1, 2, gilt, 0xbe773d);
      }
      s.rect(u - 6, t + 6, 13, 2, brass, light);
      s.rect(u - 6, t + 6, 12, 1, ivory);
      jewel(s, u, t + 17, 4, 6);
      s.rect(u + side * 6, t + 5, 1, h - 14, gilt, light);
      s.rect(u - 9, t - 10, 19, 3, ivory);
      s.rect(u - 10, t - 11, 19, 2, white);
      fluted(s, a + side * 70 - 3, t - 3, 7, h - 1);
      const wing = side === 1 ? a + 21 : a - 43;
      s.rect(wing, b - 29, 22, 2, deep);
      s.rect(wing + 2, b - 27, 17, 1, 0xb1d6ea, windowLight);
      for (const dx of [3, 12]) {
        s.rect(wing + dx, b - 26, 6, 7, 0x527297, 0xb46b3f);
        s.rect(wing + dx, b - 26, 6, 2, stone, windowLight);
      }
      rail(s, wing, b - 19, 22, 6);
      s.rect(wing, b - 12, 22, 2, shadow);
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const outer = a + side * (36 - 8 * k),
          inner = a + side * 6,
          v = t - 6 + 5 * k;
        s.line(outer, v + 2, inner, v + 6, shadow, 5);
        s.line(outer, v, inner, v + 4, brass, 4);
        s.line(outer, v - 1, inner, v + 3, ivory, 2, k === 0 ? light : 0);
      }
    }
    jewel(s, a, t + 1, 10, 13);
    s.rect(a - 26, b - 35, 53, 17, shadow);
    s.rect(a - 25, b - 35, 51, 16, brass, 0xe3a750);
    s.rect(a - 24, b - 34, 49, 15, ivory);
    panel(s, a - 21, b - 33, 43, 14, 5, 1, azure);
    for (const u of [a - 24, a + 19]) fluted(s, u, b - 31, 6, 31);
    doors(s, a, b - 6, 28, 12, gold);
    canopy(s, a, b - 17, 59, 7);
    s.rect(a - 29, b - 14, 59, 1, brass, light);
    stairs(s, a - 27, b - 4, 54, 6);
  });
  house(p, 1, -440, -144, 62, 21, 3, { style: 'glass', roof: 'copper', porch: true });
  for (let j = 0; j < 3; j++) {
    const x = -512 + j * 72;
    house(p, 4, x, -275, 55, 38, 6, { style: 'gallery', roof: j === 1 ? 'slate' : 'fern', porch: true });
    house(p, 5, x, -349, 50, 29, 4, {
      style: j === 1 ? 'glass' : 'class',
      roof: j === 1 ? 'atrium' : 'sun',
      porch: true,
    });
    if (j < 2) link(p, x + 36, -275, 16.5, 6);
    hedge(p, ...at(x - 27, -316), 106, 6, j);
    lineOfTrees(p, at(x - 23, -322), at(x + 23, -322), 4, 13);
  }
}
function clinic(p: Plate) {
  house(p, 43, -281, -298, 41, 77, 3, { style: 'glass', roof: 'fern', accent: lagoon, porch: true, pitch: 5.13 });
  link(p, -253, -308, 14, 7, 6);
  p.block(43, -191, -309, 109, 63, 56, (s, x, y, w, d, h) => {
    const a = x + R(w / 2),
      b = y - 37,
      t = b - h + 19;
    curtain(s, x, y, w, 19, 2, 'glass', lagoon);
    roof(s, x, y - 19, w, d, 'fern', 5);
    // Pale ceramic bands wrap the ward wings. The lower civic lobby stays open and inset.
    const r = 85;
    frame(s, a - r, t - 36, r * 2, 38, marble, white);
    for (const sign of [-1, 1]) {
      const u = a + sign * 48;
      lightwell(s, u - 30, t - 32, 60, 23, lagoon);
      const outside = a + sign * 84;
      for (let k = 0; k < 5; k++) s.rect(outside - (sign > 0 ? 7 : 0), t - 28 + k * 4, 7, 2, white);
    }
    panel(s, a - r, t + 1, 2 * r, h - 20, 20, 5, lagoon);
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const k = R(i * i * 0.09);
        s.rect(a + sign * (r - i), t - k, 1, h - 19, i < 2 ? pewter : i < 5 ? marble : ivory);
      }
      for (const off of [28, 64]) s.rect(a + sign * off, t, 2, h - 20, ivory);
    }
    for (let j = 0; j <= 5; j++) {
      const v = t + R((j * (b - t)) / 5);
      if (j < 5) {
        s.rect(a - r + 8, v + 1, 2 * r - 16, 2, 0x1a4868);
        for (const side of [-1, 1]) {
          const u = a + side * (j % 3 === 1 ? 42 : 50);
          const lit = (j + side) % 3 !== 0;
          for (const dx of [-7, 1]) {
            s.rect(u + dx, v + 3, 6, 6, lit ? 0x638b9c : 0x318996, lit ? 0xcd7848 : 0x227593);
            s.rect(u + dx, v + 3, 6, 2, lit ? cream : 0x89dbd2, lit ? windowLight : 0x51c2d1);
          }
        }
      }
      s.rect(a - r + 2, v - 4, w - 52, 6, shadow);
      s.rect(a - r - 3, v - 5, r * 2 + 6, 3, blueGrey);
      s.rect(a - r - 1, v - 3, r * 2 + 2, 3, chalk);
      s.rect(a - r - 2, v - 5, r * 2 + 4, 2, white);
      s.rect(a - r + 4, v, r * 2 - 8, 1, 0x5bc5c1, j % 2 === 0 ? 0x309494 : 0);
    }
    for (const sign of [-1, 1]) {
      const u = a + sign * 63;
      fluted(s, u - 3, t - 6, 6, b - t + 7);
      s.rect(u, t - 2, 1, b - t - 2, 0x61acc1, 0x327087);
      const l = a + sign * 51 - 24;
      rail(s, l, b - 8, 48, 5);
      hedge(s, l + 4, b + 2, 40, 4, 17, 0xabdc89);
      panel(s, l - 8, y - 17, 64, 14, 7, 1, lagoon);
    }
    s.rect(a - 17, t - 15, 35, b - t + 19, shadow);
    s.rect(a - 16, t - 15, 33, b - t + 17, white);
    panel(s, a - 12, t - 9, 25, b - t + 8, 3, 4, lagoon);
    s.rect(a - 13, t - 10, 27, 27, shadow);
    s.rect(a - 12, t - 9, 25, 25, 0x14607c, 0x1e5479);
    s.rect(a - 11, t - 8, 22, 22, 0x188e99, 0x1e7393);
    s.poly(
      [
        [a - 11, t - 8],
        [a + 10, t - 8],
        [a - 11, t + 10],
      ],
      0x43b4ac,
      0x247f98,
    );
    s.rect(a - 10, t - 10, 21, 1, gilt);
    s.rect(a - 1, t - 5, 5, 20, 0x205678);
    s.rect(a - 8, t + 3, 19, 5, 0x205678);
    s.rect(a - 2, t - 6, 5, 20, white, windowLight);
    s.rect(a - 9, t + 1, 19, 5, white, windowLight);
    s.rect(a - 14, t + 16, 29, 2, chalk);
    for (const side of [-1, 1]) {
      const u = a + side * 13;
      s.rect(u - 1, t + 19, 3, b - t - 20, marble);
      s.rect(u, t + 19, 1, b - t - 20, 0x6bcec9, 0x469fba);
    }
    canopy(s, a, y - 15, 70, 14, lagoon);
    doors(s, a, y, 37, 13, lagoon);
  });
  for (const t of [-1, 1]) lineOfTrees(p, at(-191 + t * 18, -352), at(-191 + t * 50, -352), 5, 18, 3);
}

function rotunda(p: Plate) {
  const [cx, cy] = at(-437, 269);
  medallion(p, cx, cy, 132);
  p.block(7, -437, 269, 114, 114, 53, (s, x, y, w, d) => {
    const a = x + R(w / 2),
      b = y - R(d / 2),
      r = R(w / 2);
    for (let j = 0; j < 8; j++) s.oval(a, b - j, r, 64, [navy, steel, silver, silver, stone, cream, white, pearl][j]);
    for (let j = 0; j < 44; j++)
      s.oval(a, b - j - 5, r - 7, 59, j % 11 === 0 ? navy : j % 11 === 1 ? sky : j % 11 < 7 ? ocean : deep);
    // Reading lamps follow the colonnade; bays become narrower as the wall turns.
    for (let k = 7; k <= 29; k += 2) {
      const theta = (pi * k) / 36,
        u = R(a + (r - 6) * Math.cos(theta)),
        v = R(b + 59 * Math.sin(theta)),
        half = R(9 * Math.sin(theta)) - 3;
      for (let j = 0; j < 3; j++) {
        const top = v - 39 + j * 11,
          warm = (k + j * 3) % 7 < 3;
        s.rect(u - half, top, half * 2 + 1, 7, warm ? 0x7d6670 : 0x2f629b, warm ? 0xaa5736 : 0x214980);
        s.rect(u - half, top + 1, half * 2 + 1, 3, warm ? 0xe3ae73 : 0x629ed0, warm ? light : 0x4087b8);
        s.rect(u - half + 1, top + 1, half * 2 - 1, 1, warm ? cream : pearl, warm ? windowLight : 0x559ad3);
        s.rect(u - half, top + 6, half * 2 + 1, 1, deep);
      }
    }
    for (let k = 0; k < 37; k++) {
      const t = (pi * k) / 36,
        u = R(a + (r - 6) * Math.cos(t)),
        v = R(b + 59 * Math.sin(t));
      s.rect(u - 1, v - 47, 2, 41, ice, k % 2 ? 0 : light);
      if (k % 2 === 0) {
        pillar(s, u - 3, v - 48, 42, 6);
        s.rect(u - 3, v - 45, 8, 2, gold, light);
      }
    }
    for (const [z, dr, c] of [
      [45, 0, navy],
      [47, 0, gold],
      [49, 0, white],
      [52, 1, silver],
      [54, 1, snow],
      [56, 5, stone],
      [57, 8, silver],
      [57, 15, pearl],
    ]) {
      s.oval(a, b - z, r - dr, R((r - dr) * 0.547), c, c === gold ? 0x80421e : 0);
    }
    for (let k = 0; k < 40; k++) {
      const t = (tau * k) / 40,
        dx = Math.cos(t),
        dy = Math.sin(t) * 0.54;
      const main = k % 5 === 0;
      s.line(
        a + 84 * dx,
        b - 57 + 84 * dy,
        a + 106 * dx,
        b - 56 + 106 * dy,
        main ? brass : white,
        main ? 3 : 2,
        main ? light : 0,
      );
    }
    const base = b - 58;
    // Cobalt glazing over the reading room, with the far side of each meridian hidden.
    const radius = 84;
    const colors = [0x152f60, 0x223f80, 0x285ba7, 0x397ccd, 0x53a2e2, 0x85cff4, 0xb4ebf7, 0xfff9e2];
    for (let u = -radius; u <= radius; u++) {
      const f = Math.sqrt(1 - (u / 85) ** 2);
      const q = R(61 * f),
        r = R(43 * f),
        sector = (Math.acos(u / 85) * 16) / pi,
        pane = Math.floor(sector),
        lamp = sector - pane > 0.19 && sector - pane < 0.82 && (pane + 1) % 5 < 2;
      for (let v = -q; v <= r; v++) {
        const x = u * 0.0119,
          y = v * 0.017;
        const lit = 1.26 - (x + 0.38) ** 2 - (y + 0.43) ** 2 * 0.7;
        const z = u + R(v * 0.75 + (v * v) / 165);
        const shine = z > -69 && z < -52 ? 2 : z > -47 && z < -42 ? 1 : 0;
        const depth = r - v;
        const tone = R(lit * 4) + shine - (depth < 24 ? 1 : 0) + (depth < 6 ? 2 : 0);
        const inside = lamp && depth > 3 && depth < 13;
        const transom = inside && depth >= 10;
        s.dot(
          a + u,
          base + v,
          transom ? 0xd1ad81 : colors[Math.min(7, Math.max(0, tone))],
          transom ? windowLight : inside ? 0xbf713e : 0,
        );
      }
    }
    for (let j = 0; j <= 6; j++) {
      const t = (pi * j) / 12;
      const curve = ellipse(a, base - 61 * Math.cos(t), radius * Math.sin(t), 43 * Math.sin(t), 52, 0, pi);
      if (j === 4 || j === 6) s.lineStrip(curve, shadow, 3);
      s.lineStrip(curve, j === 6 ? ivory : j === 4 ? gilt : 0x87b7da, j === 6 ? 2 : 1, j === 4 ? 0xc8843d : 0);
    }
    for (let i = 0; i <= 16; i++) {
      const t = (pi * i) / 16;
      const curve: Pt[] = Array.from({ length: 25 }, (_, j) => {
        const v = (pi * j) / 48;
        return [a + Math.cos(t) * radius * Math.sin(v), base + Math.sin(t) * 43 * Math.sin(v) - 61 * Math.cos(v)];
      });
      const rib = i % 4 === 0;
      if (rib) s.lineStrip(curve, shadow, 3);
      s.lineStrip(curve, rib ? ivory : i < 8 ? 0x6599c8 : 0xc6ebfa, rib ? 2 : 1, rib ? 0x3982bc : 0);
    }
    for (const [z, c] of [
      [0, pewter],
      [2, brass],
      [4, gilt],
    ])
      s.oval(a, base - 60 - z, 13, 6, c, c === brass ? light : 0);
    s.oval(a, base - 65, 10, 4, ocean);
    s.oval(a - 2, base - 66, 7, 3, ice, neon);
    for (const sign of [-1, 1]) fluted(s, a + sign * 23 - 4, y - 47, 9, 44, true);
    panel(s, a - 17, y - 46, 35, 42, 5, 3, ocean);
    ledge(s, a - 27, y - 34, 54);
    s.rect(a - 17, y - 48, 35, 15, deep);
    for (const side of [-1, 1]) {
      const leaf = (z: number): Pt[] => [
        [a, y - 43 + z],
        [a + side * 6, y - 46 + z],
        [a + side * 14, y - 46 + z],
        [a + side * 14, y - 36 + z],
        [a + side * 6, y - 36 + z],
        [a, y - 33 + z],
      ];
      s.poly(leaf(2), brass, light);
      s.poly(leaf(0), side < 0 ? ivory : stone, 0xb07749);
      for (const v of [y - 43, y - 40]) {
        s.line(a + side * 3, v + 1, a + side * 7, v, pewter);
        s.line(a + side * 7, v, a + side * 12, v, pewter);
      }
    }
    s.rect(a - 1, y - 43, 2, 11, brass, windowLight);
    doors(s, a, y - 5, 31, 21, gold);
    stairs(s, a - 26, y - 3, 52, 5);
    stairs(s, a - 26, y - 3, 52, 5);
  });
  for (const t of [-1, 1]) {
    house(p, 7, -437 + 88 * t, 277, 29, 107, 5, {
      style: 'gallery',
      roof: 'fern',
      accent: gold,
      porch: true,
      pitch: 4.61,
    });
    link(p, -437 + 64 * t, 267, 16.5, 8, 6);
    hedge(p, ...at(-437 + (t < 0 ? -86 : 20), 200), 126, 5, t === 1 ? 46 : 41, 0x9890ff);
  }
  p.block(6, -355, 375, 47, 26, 21, (s, x, y, w, d) => {
    // The growing benches and their cool lamps are visible through the two glass houses.
    const t = y - 18;
    curtain(s, x, y, w, 18, 2, 'glass', lagoon);
    for (const a of [x + 23, x + 70]) {
      frame(s, a - 23, t - d, 46, d, 0x2f798b, ivory);
      for (let i = -2; i <= 2; i++) {
        const u = a + i * 8;
        s.rect(u - 3, t - d + 3, 7, d - 5, 0x64adad, 0x247490);
        for (let j = 0; j < 4; j++) {
          const v = t - 5 - j * 6;
          s.oval(u, v, 3, 2, 0x71bf85, (i + j) % 2 ? 0x228b94 : 0x3ac9b9);
          s.dot(u - 1, v - 1, 0xe6f797);
          if ((i + j) % 3 === 0) s.rect(u, v - 1, 2, 2, ice, neon);
        }
      }
      for (const sign of [-1, 1]) {
        s.line(a, t - d - 9, a + sign * 23, t - d, pewter, 3);
        s.line(a, t - 10, a + sign * 23, t, sky, 3);
        s.line(a, t - 10, a + sign * 23, t, white);
        s.line(a + sign * 22, t - d, a + sign * 22, t, white, 2);
        for (let j = 1; j < 4; j++) {
          const v = t - 2 - j * 7;
          s.line(a, v - 8, a + sign * 22, v, 0xb9eaef, 1, 0x82dffa);
        }
      }
      s.rect(a - 1, t - d - 10, 3, d + 2, white);
      s.rect(a - 20, t, 41, 2, ice, neon);
    }
  });
  grove(p, ...at(-361, 351), 60, 7, 16, 28);
}

export function shoppingCentre(p: Plate) {
  p.block(37, -260, 141, 97, 346, 37, (s, x, y, w, d) => {
    const a = x + R(w / 2),
      top = y - d - 33,
      b = y - 33;
    curtain(s, x, y, w, 36, 3, 'glass', gold);
    frame(s, x, top, w, d, marble, ivory);
    for (const side of [-1, 1]) {
      const left = side < 0 ? x + 2 : x + w - 55;
      const edge = side < 0 ? x - 2 : x + w - 8;
      for (let j = 0; j < 4; j++) {
        const t = top + 9 + j * 110;
        curtain(s, left, t + 51, 53, 12, 1, 'glass', gold);
        frame(s, left, t - 8, 53, 48, marble, white);
        lightwell(s, left + 7, t - 5, 39, 37, j % 2 === 0 ? ice : lagoon);
        s.rect(left, t + 39, 52, 2, gilt, light);
        if (j < 3) {
          frame(s, left, t + 52, 53, 46, 0xd2af7d);
          for (let k = 0; k < 6; k++) s.rect(left + 10, t + 56 + 6 * k, 32, 3, 0xe9c590);
          for (const u of [left + 7, left + 45]) {
            hedge(s, u - 3, t + 59, 6, 30, 24 + j, rose);
            for (let k = 0; k < 3; k++) {
              s.oval(u, t + 61 + k * 11, 4, 4, green);
              s.oval(u - 1, t + 60 + k * 11, 4, 3, lime);
              s.oval(u - 2, t + 58 + k * 11, 2, 2, 0xd6e383);
            }
          }
          rail(s, left + 1, t + 93, 51, 4);
        }
      }
      for (let j = 0; j < 5; j++) {
        const t = top + 2 + j * 86;
        fluted(s, edge, t, 10, 35);
        s.rect(edge + 2, t + 3, 5, 24, 0x267bc1, 0x235db5);
        s.line(edge + 2, t + 20, edge + 4, t + 16, ice);
        s.line(edge + 4, t + 16, edge + 6, t + 20, white);
      }
      for (const u of [a + side * 42, a + side * 91]) fluted(s, u - 4, y - 37, 9, 37, true);
      for (let j = 0; j < 3; j++) {
        const v = y - 11 - j * 10;
        panel(s, left + 7, v, 39, 8, 5, 1, j === 0 ? brass : sky);
        s.rect(left + 5, v + 7, 43, 2, ivory);
        s.rect(left + 5, v + 9, 43, 1, brass, light);
      }
    }

    // Reflected skylight and gold ribs stay continuous from the lake end to the main doors.
    const radius = 39,
      start = top + 1;
    const arch = (u: number) => R(Math.sqrt(1 - (u / radius) ** 2) * 24);
    const colors = [0x234974, 0x4275b6, 0x71b6e7, 0xa2def6, 0x88cff2, 0x61aae1, 0x468bce, 0x3267ac, 0x234788, 0x18365f];
    const reflections = [
      [32, 13],
      [88, 5],
      [151, 18],
      [236, 9],
      [298, 6],
      [358, 12],
    ];
    for (let i = -radius; i <= radius; i++) {
      const rise = arch(i),
        xx = a + i;
      const col = colors[Math.floor((i + radius) / 8)];
      s.rect(xx, start - rise, 1, b - start + 1, col, i % 9 === 0 ? 0x328dce : 0);
      for (const [offset, width] of reflections) {
        const v = start + offset - rise - R(i * 0.48);
        s.rect(xx, v, 1, width, blend(col, ice, 0.32));
        s.rect(xx, v + width + 3, 1, 2, blend(col, ivory, 0.59));
      }
      if (Math.abs(i) >= 27 && Math.abs(i) < 37) {
        for (let j = 0; j < 30; j++) {
          const v = start - rise + R(((b - start) * j) / 30);
          const warm = j % 5 === 1 || j % 5 === 2;
          s.rect(xx, v + 3, 1, 8, warm ? 0x6c7fa2 : 0x265584, warm ? 0xb66438 : 0x25609b);
          s.rect(xx, v + 3, 1, 2, warm ? stone : sky, warm ? windowLight : 0x3792bb);
        }
      }
      if (i % 8 === 0) s.rect(xx, start - rise, 1, b - start + 1, 0xc1e2fa);
    }
    for (let i = 0; i <= 30; i++) {
      const v = start + R(((b - start) * i) / 30);
      const rib = ellipse(a, v, radius, 24, 54, pi, pi);
      if (i % 5 === 0) {
        s.lineStrip(
          rib.map(([u, v]): Pt => [u, v + 2]),
          pewter,
          3,
        );
        s.lineStrip(
          rib.map(([u, v]): Pt => [u, v + 1]),
          gilt,
          2,
          0x925737,
        );
      }
      s.lineStrip(rib, i % 5 ? 0xbcd8ee : white, i % 5 ? 1 : 3, i % 5 ? 0 : i % 10 ? 0xff76c3 : 0x81e2ff);
    }
    for (const side of [-1, 1]) {
      const z = a + side * 39;
      s.rect(z - 2, start, 5, b - start, ivory);
      s.rect(z, start, 1, b - start, brass, side < 0 ? 0xff99b5 : 0x5de5ff);
    }
    s.oval(a, b, 39, 24, shadow);
    s.oval(a, b, 34, 20, 0x24528b);
    for (const side of [-1, 1]) {
      for (let j = 1; j <= 2; j++) {
        const u = a + side * (9 * j + 4);
        const v = b - arch(9 * j + 4) + 6;
        s.rect(u - 2, v, 5, b - v, 0x896976, 0xb96739);
        s.rect(u - 2, v, 5, 5, 0xeaad69, light);
        s.rect(u - 2, v, 5, 2, ivory, windowLight);
      }
    }
    for (let j = -3; j <= 3; j++) {
      const xx = a + 9 * j;
      s.line(xx, b, xx, b - arch(j * 9) + 5, 0x98d0ef);
    }
    for (let j = 0; j < 3; j++) panel(s, a - 34, y - 11 - j * 10, 68, 10, 10, 1, j === 0 ? brass : azure);
    s.lineStrip(ellipse(a, b, 39, 24, 46, pi, pi), ivory, 4);
    s.lineStrip(ellipse(a, b, 35, 20, 46, pi, pi), brass, 2, light);
    for (const side of [-1, 1]) {
      const u = a + 27 * side;
      fluted(s, u - 6, y - 38, 13, 38);
      panel(s, u - 4, y - 36, 9, 34, 2, 1, sky);
      s.rect(u - 4, y - 25 + side * 6, 9, 8, gilt, light);
      s.rect(u - 3, y - 24 + side * 6, 7, 6, azure, 0x3978c1);
      s.line(a + side * 9, y - 5, a + side * 19, y - 22, shadow, 6);
      s.line(a + side * 9, y - 5, a + side * 19, y - 22, brass, 1, light);
    }
    rail(s, a - 20, y - 31, 41, 4);
    rail(s, a - 20, y - 21, 41, 4);
    s.oval(a, y - 4, 8, 3, ivory, light);
    s.oval(a, y - 6, 7, 3, sky, neon);
    s.line(a, y - 6, a, y - 14, white, 2, neon);
    jewel(s, a, y - 43, 8, 10);
    stairs(s, a - 38, y, 76, 5);
  });
  paved(p, -260, -99, 91, 111, 0xe7cb9c, 12);
  const [x, y] = at(-260, -86);
  medallion(p, x, y, 42);
  p.oval(x, y, 21, 12, cream);
  p.oval(x, y - 2, 18, 9, pool, 0x1894c3);
  for (let k = -2; k <= 2; k++) p.line(x + k * 5, y - 2, x + k * 5, y - 15 + 4 * Math.abs(k), white, 2, neon);
  for (const s of [-1, 1]) {
    lineOfTrees(p, at(-260 + s * 39, -56), at(-260 + s * 39, -144), 7, 19, 3);
    for (let j = 0; j < 5; j++) p.lamp(...at(-260 + s * 26, -55 - 19 * j));
  }
}

export function academic(p: Plate) {
  college(p);
  clinic(p);
  rotunda(p);
  shoppingCentre(p);
}
