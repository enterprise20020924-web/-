import {
  type Pixel,
  type Plate,
  type Pt,
  at,
  tau,
  lottery,
  ink,
  deep,
  navy,
  dusk,
  slate,
  steel,
  stone,
  white,
  cream,
  sand,
  cedar,
  copper,
  bronze,
  gold,
  sun,
  ice,
  lagoon,
  pool,
  red,
  rose,
  light,
} from './glasswork';
import { curtain, stairs } from './quarters';
import { tree, grove } from './gardens';
import { smooth, along } from './terrain';

const R = Math.round;
const vermilion = 0xc83c30,
  lacquer = 0x752c38,
  persimmon = 0xff7850;

function shimenawa(s: Pixel, x: number, y: number, r: number) {
  for (let k = -r; k <= r; k++) {
    const v = y + R(3 * (1 - (k / r) ** 2));
    s.rect(x + k, v, 1, 2, cedar);
    s.dot(x + k, v, k % 3 ? sand : sun);
  }
  for (const k of [-0.7, -0.25, 0.25, 0.7]) {
    const u = x + R(r * k),
      v = y + (Math.abs(k) > 0.5 ? 3 : 4);
    s.rect(u, v, 2, 2, white);
    s.rect(u - 1, v + 2, 2, 2, cream);
    s.dot(u, v + 4, white);
  }
}

function tiledRoof(s: Pixel, id: number, cx: number, deck: number, w: number, d: number, h: number) {
  const shrine = id === 50,
    r = R(w * 0.58),
    cap = R(w * 0.42),
    ridge = deck - d - R(h * 0.29);
  const [dark, tile, sheen, rim] =
    id === 49
      ? [0x204852, 0x327166, 0x56977a, 0xb8ce86]
      : id === 13
        ? [0x343555, 0x4a5373, 0x717f96, 0xb8c3c2]
        : [0x233755, 0x305673, 0x48829a, 0x91c2bf];
  for (let j = -r; j <= r; j++) {
    const u = cx + j,
      t = Math.abs(j) / r,
      top = ridge - R(3 * t ** 4),
      hem = deck - R(h * 0.26 * t ** 6),
      hip = Math.max(0, (Math.abs(j) - cap) / (r - cap)),
      seam = top + R((hem - top) * (0.22 + 0.78 * hip));
    s.rect(u, top, 1, hem + 3 - top, ink);
    s.rect(u, top, 1, seam - top, j < 0 ? tile : dark);
    s.rect(u, seam, 1, hem - seam, j < -r * 0.27 ? sheen : j < r * 0.62 ? tile : dark);
    for (let line = hem - 6; line > seam; line -= 5) {
      s.dot(u, line, j < 0 ? tile : dark);
      if ((j + r) % 6 === 1) s.dot(u, line + 1, j < 0 ? rim : sheen);
    }
    if (j % 6 === 0) s.rect(u, seam, 1, hem - seam, dark);
    if ((j + r) % 6 === 2) s.rect(u, seam, 1, hem - seam, j < -r * 0.27 ? rim : sheen);
    s.dot(u, seam, j < 0 ? rim : sheen);
    s.dot(u, hem - 1, j % 3 ? rim : dark);
    s.dot(u, hem + 1, shrine ? vermilion : cedar);
    if (j % 5 === 0) s.dot(u, hem + 2, shrine ? gold : sand);
  }
  s.rect(cx - cap, ridge - 2, 2 * cap + 1, 5, deep);
  s.rect(cx - cap, ridge - 1, 2 * cap + 1, 2, sheen);
  s.rect(cx - cap, ridge - 2, 2 * cap, 1, shrine ? sun : rim);
  for (const sign of [-1, 1]) {
    const end = cx + sign * cap;
    s.rect(end - 2, ridge - 4, 5, 6, deep);
    s.rect(end - 2, ridge - 4, 4, 2, shrine ? gold : rim);
    s.dot(end - 2, ridge - 4, cream);
    if (!shrine) continue;
    s.line(end - 6, ridge + 2, end + 4, ridge - 9, lacquer, 3);
    s.line(end + 6, ridge + 2, end - 4, ridge - 9, vermilion, 3);
    for (const k of [-1, 1]) s.rect(end + 4 * k - 1, ridge - 10, 3, 3, sun);
  }
  if (!shrine) return;
  for (let i = -2; i <= 2; i++) {
    const u = cx + i * 10;
    s.rect(u - 2, ridge - 5, 5, 8, lacquer);
    s.rect(u - 2, ridge - 5, 3, 6, persimmon);
    s.rect(u - 2, ridge, 5, 2, gold);
  }
  const wing = R(w * 0.32);
  s.poly(
    [
      [cx - wing, deck + 1],
      [cx, deck - 18],
      [cx + wing, deck + 1],
    ],
    lacquer,
  );
  for (const sign of [-1, 1]) {
    const e = cx + sign * wing;
    s.line(cx, deck - 13, e - sign * 5, deck, vermilion, 3);
    s.line(cx, deck - 18, e, deck, ink, 5);
    s.line(cx, deck - 18, e, deck, cream, 2);
    s.rect(cx + sign * 11 - 1, deck - 6, 3, 7, persimmon);
    const u = cx + sign * R(w * 0.25);
    s.rect(u - 2, deck + 1, 5, 13, ink);
    s.oval(u, deck + 7, 3, 5, red, 0xf44730);
    s.rect(u - 2, deck + 4, 2, 6, persimmon, light);
    s.rect(u - 3, deck + 6, 7, 2, sun, light);
    s.dot(u, deck + 14, gold);
  }
  s.rect(cx - wing, deck - 2, 2 * wing, 3, vermilion);
  s.rect(cx - wing, deck - 2, 2 * wing, 1, gold);
  s.badge(cx, deck - 7, 6);
  shimenawa(s, cx, deck + 1, 14);
}

export function hall(p: Plate, id: number, a: number, b: number, w: number, d: number, h: number, z = 0) {
  p.block(
    id,
    a,
    b,
    w,
    d,
    h,
    (s, x, y, W, D, H) => {
      const cx = x + R(W / 2),
        rise = R(H * 0.52),
        deck = y - rise,
        shrine = id === 50,
        door = R(W * 0.12);
      curtain(s, x + 4, y - 3, W - 8, rise - 1, 1, 'cedar', gold);
      s.rect(x + 4, deck + R(rise * 0.48), W - 8, 1, cedar);
      s.rect(x - 2, y - 3, W + 4, 5, navy);
      s.rect(x - 2, y - 3, W + 4, 2, cream);
      for (let u = x + 3; u < x + W; u += R(W / 8)) {
        s.rect(u, deck - 2, 4, rise - 2, shrine ? lacquer : 0x462c3f);
        s.rect(u, deck, 3, rise - 3, shrine ? vermilion : cedar);
        s.rect(u, deck, 1, rise - 3, shrine ? persimmon : bronze);
        s.rect(u - 1, y - 6, 5, 2, stone);
      }
      s.rect(cx - door, deck, 2 * door + 1, rise - 2, deep);
      for (const k of [-1, 1]) {
        const u = cx + (k < 0 ? -door : 1);
        s.rect(u, deck + 2, door, rise - 5, shrine ? lacquer : cedar);
        s.rect(u + 1, deck + 3, door - 2, rise - 7, shrine ? vermilion : copper);
        s.dot(cx + k * 2, y - 6, gold, light);
      }
      if (id === 13 || id === 49) {
        for (let j = -1; j <= 1; j++) {
          const u = cx + R((j * 2 * door) / 3);
          s.rect(u - 2, deck + 1, 5, rise - 4, id === 13 ? navy : 0x32605c);
          s.rect(u - 2, deck + 1, 1, rise - 4, id === 13 ? slate : 0x689758);
          s.rect(u, deck + 5, 2, 2, cream);
        }
      }
      tiledRoof(s, id, cx, deck, W, D, H);
      stairs(s, cx - W * 0.18, y, W * 0.36);
      if (shrine) {
        s.rect(cx - 7, y - 5, 15, 6, cedar);
        s.rect(cx - 8, y - 6, 16, 2, sand);
        for (let i = -5; i < 7; i += 3) s.rect(cx + i, y - 4, 1, 4, bronze);
        s.rect(cx - 1, y - 3, 3, 2, gold);
      } else if (id === 49) {
        s.rect(x + 2, y, 14, 3, lacquer);
        s.rect(x + 1, y - 1, 15, 2, red);
        s.rect(x + 4, y - 3, 3, 2, cream);
        s.oval(x + 11, y - 3, 2, 1, 0x457464);
        s.dot(x + 11, y - 5, bronze);
      }
    },
    z,
  );
}
function torii(p: Plate, x: number, y: number, w: number) {
  const post = R(w * 0.31),
    edge = R(w / 2);
  p.place(y, () => {
    for (const side of [-1, 1]) {
      const u = x + side * post;
      p.rect(u - 4, y - 37, 7, 37, ink);
      p.rect(u - 3, y - 37, 5, 34, lacquer);
      p.rect(u - 3, y - 37, 4, 34, vermilion);
      p.rect(u - 3, y - 37, 1, 34, persimmon);
      p.rect(u - 4, y - 25, 7, 2, lacquer);
      p.rect(u - 5, y - 3, 10, 4, deep);
      p.rect(u - 5, y - 3, 9, 2, steel);
      p.rect(u - 4, y - 7, 8, 5, ink);
      p.rect(u - 3, y - 7, 2, 4, dusk);
      p.rect(u - 4, y - 8, 8, 1, gold);
      p.rect(u - 5, y - 35, 10, 3, lacquer);
      p.rect(u - 4, y - 34, 8, 1, gold);
    }
    shimenawa(p, x, y - 23, post - 1);
    p.rect(x - w * 0.41, y - 28, w * 0.82, 4, lacquer);
    p.rect(x - w * 0.41, y - 29, w * 0.82, 4, red);
    p.rect(x - w * 0.41, y - 29, w * 0.82, 1, persimmon);
    for (let i = -edge; i <= edge; i++) {
      const v = y - 40 - R(4 * (i / edge) ** 4);
      p.rect(x + i, v, 1, 7, ink);
      p.dot(x + i, v, i < 0 ? steel : dusk);
      p.rect(x + i, v + 4, 1, 2, red);
      p.dot(x + i, v + 4, persimmon);
      if (Math.abs(i) >= edge - 1) p.rect(x + i, v + 1, 1, 3, gold);
    }
    p.rect(x - 3, y - 35, 7, 11, gold);
    p.rect(x - 2, y - 34, 4, 8, ink);
    p.rect(x, y - 32, 1, 5, sun, light);
  });
}

function outcrop(p: Plate, rim: Pt[], h: number) {
  const rnd = lottery(6091 + h);
  // Stagger each bed's joints so the exposed rock reads horizontally.
  for (const [spacing, drop, face, shade, lip] of [
    [27, 25, 0x525a73, 0x3e495e, 0x757c87],
    [18, 14, 0x80736f, 0x575a70, 0xb0967c],
    [24, 3, 0xa28b6d, 0x6b6670, 0xd4b881],
  ]) {
    along(rim, spacing, (x, y, dx, dy) => {
      if (dx < 0.35) return;
      const span = R(dx * spacing * 0.53),
        tilt = R(dy * spacing * 0.53),
        left = x - span,
        right = x + span,
        top = y + drop + R(3 * rnd()),
        base = top + 9 + R(2 * rnd()),
        cut = 2 + R(rnd() * 3),
        sunny = dy + rnd() > 0.35;
      p.poly(
        [
          [left, top - tilt],
          [right, top + tilt],
          [right - 2, base + tilt],
          [left + 3, base - tilt],
          [left, base - tilt - cut],
        ],
        shade,
      );
      p.poly(
        [
          [left, top - tilt],
          [right - cut, top + tilt],
          [right - 2 * cut, base + tilt - 2],
          [left + 2, base - tilt - 3],
        ],
        sunny ? face : shade,
      );
      p.line(left + 1, top - tilt, x + 1, top, sunny ? lip : face, 2);
      if (span > 6 && rnd() < 0.45) {
        p.rect(left + 3, top - tilt + 4, cut + 1, 1, shade);
        p.rect(left + 2, top - tilt + 5, 3, 1, sunny ? lip : face);
      }
      if (drop > 3 && rnd() < 0.28) {
        p.oval(x, top, cut + 2, 2, 0x39524a);
        p.oval(x - 2, top - 1, cut, 1, 0x789545);
        p.rect(x, top + 1, 2, cut, 0x4c7045);
      }
    });
  }
}

function turf(p: Plate, rim: Pt[], h: number) {
  const rnd = lottery(381 + h);
  p.lineStrip(rim, 0x345d4a, 6);
  p.lineStrip(rim, 0x679a48, 4);
  along(rim, 8, (x, y, dx, dy) => {
    const r = 3 + R(rnd() * 4),
      length = 2 + R(rnd() * 5);
    if (dx > 0 && rnd() < 0.32) {
      p.rect(x, y, 4, length + 2, 0x375f46);
      p.rect(x, y, 2, length, 0x71a745);
      p.rect(x - 2, y + 2, 2, 3, 0x588743);
    }
    if (rnd() < 0.4) return;
    p.oval(x, y, r, 2, 0x75a744);
    p.rect(x - r + 1, y - 1, r, 1, 0xbad559);
    const u = x + R(7 * dy),
      v = y - R(7 * dx);
    p.oval(u + 1, v, 5, 2, 0x528044);
    p.line(u - 3, v - 3, u, v, 0x98be4b, 2);
    p.rect(u, v - 4, 2, 4, 0xa5cb4d);
    p.line(u + 2, v, u + 4, v - 2, 0x739e3d);
    if (rnd() < 0.28) {
      p.rect(u - 3, v - 4, 2, 2, cream);
      p.rect(u + 1, v - 5, 2, 2, rnd() < 0.5 ? rose : sun);
    }
  });
}

function approach(p: Plate, x: number, y: number) {
  for (let j = 0; j < 47; j++) {
    const v = y - j * 4,
      joint = x + ((j * 17) % 29) - 14;
    p.rect(x - 22, v, 45, 4, 0x56556a);
    p.rect(x - 21, v, 42, 3, j % 7 === 2 ? 0xd8c7a4 : 0xb19d89);
    p.rect(x - 21, v, 34 + (j % 6), 1, 0xe8d4af);
    p.rect(joint, v, 1, 3, 0x877e7d);
    p.rect(x + 15, v + 1, 7, 2, 0x85797b);
    if (j % 7 === 5) {
      p.rect(x - 18, v, 3, 2, 0x909745);
      p.dot(x - 13, v + 2, rose);
      p.rect(x + 11, v - 1, 2, 1, stone);
    }
    for (const side of [-1, 1]) {
      const u = x + side * 22;
      p.rect(u - 2, v, 5, 4, 0x444f64);
      p.rect(u - 2, v, 4, 3, 0x898782);
      p.rect(u - 2, v, 1, 4, 0xd7bd97);
      if (j % 7 !== 2) continue;
      const post = u + side * 3;
      p.lamp(post, v, 12);
      p.place(v, () => {
        p.rect(post - 4, v - 2, 9, 3, navy);
        p.rect(post - 3, v - 3, 7, 2, 0xb6ad92);
        p.rect(post - 2, v - 11, 4, 8, 0x737480);
        p.rect(post - 2, v - 11, 1, 8, stone);
        p.rect(post - 3, v - 12, 7, 2, dusk);
        p.rect(post - 5, v - 17, 10, 2, deep);
        p.rect(post - 3, v - 18, 7, 2, 0x85847f);
        p.rect(post - 3, v - 18, 4, 1, stone);
        p.rect(post - 1, v - 20, 2, 2, gold);
      });
    }
  }
}

function riverStone(p: Plate, u: number, v: number, r: number, moss: boolean) {
  p.oval(u + 1, v + 1, r, r * 0.7, 0x384761);
  p.oval(u, v, r, r * 0.6, moss ? 0x4b7155 : 0x757782);
  p.oval(u - 1, v - 1, r - 1, r * 0.4, moss ? 0x84a550 : 0xb0a48e);
  p.rect(u - r + 1, v - 2, r, 1, moss ? 0xb4ce63 : stone);
}

function springs(p: Plate, rnd: () => number) {
  for (const [a, b, r] of [
    [-435, 493, 36],
    [-411, 486, 16],
    [-458, 496, 22],
  ]) {
    const [u, v] = at(a, b, 31),
      count = R(r * 0.7);
    p.oval(u, v, r + 4, r * 0.53 + 3, 0x355148);
    p.oval(u, v, r, r * 0.53, 0x22677c);
    p.oval(u, v + 1, r - 3, r * 0.53 - 3, 0x38a7a3);
    p.oval(u - 1, v + 2, r - 6, r * 0.53 - 5, 0x6ad5bd);
    for (let j = 0; j < count; j++) {
      const t = (tau * j) / count;
      riverStone(p, u + r * Math.cos(t), v + r * 0.55 * Math.sin(t), 4 + ((j * 5) % 3), j % 4 === 0);
    }
    for (let j = 0; j < 9; j++) {
      const f = u + (rnd() - 0.5) * r * 1.33,
        g = v + (rnd() - 0.5) * r * 0.51;
      p.rect(f - 2, g, 2 + (j % 5), 1, j % 3 ? ice : 0x3fb9ab);
    }
    for (const dx of [-3, 4]) {
      const f = u + dx,
        g = v + (dx < 0 ? 2 : 5);
      p.lineStrip(
        [
          [f, g],
          [f - 2, g - 3],
          [f + 1, g - 6],
          [f + 1, g - 8],
        ],
        0xa1e6d3,
        2,
      );
      p.line(f - 1, g - 4, f + 1, g - 6, 0xd7f6d9);
    }
  }
  const [x, y] = at(-458, 496, 31);
  p.rect(x - 22, y - 10, 4, 13, 0x537044);
  p.rect(x - 22, y - 10, 1, 13, 0xa9b855);
  p.rect(x - 24, y - 10, 13, 4, 0x85702f);
  p.rect(x - 24, y - 10, 13, 2, 0xdabc62);
  p.rect(x - 19, y - 10, 1, 4, cedar);
  p.rect(x - 11, y - 7, 2, 8, ice);
  p.rect(x - 13, y + 1, 6, 1, white);
  p.rect(x - 15, y + 3, 8, 1, ice);
  const [u, v] = at(-435, 493, 31);
  p.oval(u + 9, v + 18, 6, 3, copper);
  p.rect(u + 4, v + 13, 11, 5, bronze);
  p.oval(u + 9, v + 13, 5, 2, sand);
  p.oval(u + 9, v + 13, 3, 1, cedar);
  p.rect(u + 12, v + 11, 6, 5, 0xb6cfd2);
  p.rect(u + 12, v + 11, 7, 3, white);
  p.rect(u + 14, v + 11, 1, 5, rose);
}

export function highlands(p: Plate) {
  const rnd = lottery(251790);
  const [x, y] = at(-305, 445);
  const layer = (pts: Pt[], h: number, c: number) => {
    const q = smooth(pts, 2).map(([x, y]) => at(x, y, h));
    for (const [z, color] of [
      [38, 0x303e56],
      [25, 0x4e5063],
      [12, 0x645d5c],
    ])
      p.poly(
        q.map(([u, v]) => [u, v + z]),
        color,
      );
    outcrop(p, q, h);
    along(q, 9, (u, v, dx, _dy, i) => {
      if (dx < 0 || (u > x - 33 && u < x + 35)) return;
      const t = R(21 + rnd() * 19);
      if (i % 3 === 0) tree(p, u, v + 36, 19 + R(13 * rnd()), i % 4 === 0 ? 0 : 2, Math.max(0, h - 22));
      else if (t > 30) {
        p.oval(u, v + t - 2, 4, 2, 0x344458);
        p.oval(u - 1, v + t - 3, 3, 2, 0x777479);
        p.rect(u - 3, v + t - 5, 3, 1, 0xaba394);
      }
    });
    p.poly(q, c);
    turf(p, q, h);
  };
  layer(
    [
      [-551, 447],
      [-420, 449],
      [-307, 449],
      [-178, 449],
      [-91, 466],
      [-69, 517],
      [-180, 625],
      [-321, 668],
      [-492, 557],
    ],
    14,
    0x53844d,
  );
  layer(
    [
      [-518, 484],
      [-421, 471],
      [-307, 480],
      [-222, 472],
      [-129, 476],
      [-104, 531],
      [-206, 622],
      [-384, 645],
      [-500, 551],
    ],
    31,
    0x6b9d4a,
  );
  layer(
    [
      [-402, 514],
      [-307, 491],
      [-179, 494],
      [-171, 559],
      [-300, 640],
      [-420, 588],
    ],
    48,
    0x71a54b,
  );
  layer(
    [
      [-385, 528],
      [-310, 516],
      [-244, 523],
      [-236, 569],
      [-324, 611],
      [-390, 568],
    ],
    65,
    0x91b24f,
  );
  for (const [a, b, z, rx, ry, n] of [
    [-459, 562, 39, 93, 28, 87],
    [-370, 597, 67, 106, 49, 96],
    [-248, 606, 61, 118, 55, 117],
    [-168, 562, 52, 73, 47, 64],
    [-116, 492, 29, 54, 37, 47],
    [-492, 504, 28, 37, 41, 19],
    [-360, 512, 49, 24, 61, 31],
    [-283, 482, 28, 19, 59, 33],
  ]) {
    grove(p, ...at(a, b, z), rx, ry, n, 43, -1, z);
  }
  for (const [u, v, z, r] of [
    [-475, 471, 13, 63],
    [-408, 463, 12, 71],
    [-357, 471, 13, 43],
    [-235, 453, 8, 63],
    [-205, 483, 29, 54],
    [-308, 599, 61, 114],
  ]) {
    grove(p, ...at(u, v, z), r, 16, 21, 28, -1, z);
  }
  approach(p, x, y);
  hall(p, 50, -305, 549, 41, 23, 21, 65);
  hall(p, 49, -231, 531, 28, 14, 13, 48);
  hall(p, 13, -435, 525, 39, 18, 14, 31);
  for (const [a, b, z] of [
    [-337, 537, 65],
    [-279, 524, 65],
    [-324, 475, 32],
    [-286, 502, 46],
    [-395, 491, 31],
    [-201, 518, 48],
  ]) {
    grove(p, ...at(a, b, z), 17, 9, 5, 32, 3, z);
  }
  torii(p, x, y - 13, 49);
  torii(p, x, y - 145, 45);
  const stream = [
    at(-184, 576, 54),
    at(-181, 545, 50),
    at(-172, 532, 47),
    at(-171, 502, 36),
    at(-152, 486, 31),
    at(-150, 463, 16),
    at(-139, 444, 12),
    at(-149, 430),
  ];
  for (const [r, c] of [
    [19, 0x396047],
    [16, 0x767458],
    [13, 0x1b536c],
    [10, lagoon],
    [6, 0x47c7c8],
  ])
    p.lineStrip(stream, c, r);
  along(stream, 7, (u, v, dx, dy, i) => {
    const bank = i % 5 < 2 ? 1 : -1;
    if (i % 4) riverStone(p, u + bank * 8 * dy, v - bank * 8 * dx, 3 + (i % 3), i % 3 === 1);
    p.line(u - 2 * bank, v, u + 5 * dx - 2 * bank, v + 5 * dy, ice, i % 3 ? 1 : 2);
    if (i % 3 === 0) p.rect(u + bank, v, 3, 1, white);
  });
  for (const i of [3, 5, 7]) {
    const [u, v] = stream[i],
      [a, b] = stream[i - 1];
    p.oval(u, v, 7, 3, pool);
    for (const d of [-3, 0, 3]) {
      p.line(u + d + R((a - u) / 3), v + R((b - v) / 3), u + d, v, d ? ice : white, 2);
    }
    p.rect(u - 5, v, 9, 2, white);
    p.rect(u - 2, v + 3, 7, 1, ice);
  }
  // The brook passes under the north avenue before it reaches the lake.
  const [mouth, road] = at(-155, 408);
  const outlet: Pt[] = [[mouth, road + 25], at(-155, 370), at(-153, 360)];
  for (const [w, color] of [
    [18, slate],
    [15, stone],
    [11, lagoon],
    [8, pool],
    [3, ice],
  ]) {
    p.lineStrip(outlet, color, w);
  }
  p.rect(mouth - 16, road + 16, 33, 11, slate);
  p.rect(mouth - 14, road + 17, 29, 8, stone);
  p.oval(mouth, road + 26, 10, 7, steel);
  p.oval(mouth, road + 26, 8, 6, deep);
  p.rect(mouth - 6, road + 25, 13, 9, lagoon);
  p.rect(mouth - 4, road + 27, 8, 9, pool);
  for (const dx of [-4, 0, 3]) p.rect(mouth + dx, road + 27, 2, dx ? 11 : 16, ice);
  p.oval(mouth + 4, road + 55, 8, 2, ice);
  p.rect(mouth - 19, road + 14, 39, 3, cream);
  p.rect(mouth - 19, road + 17, 39, 1, gold);
  springs(p, rnd);
}
