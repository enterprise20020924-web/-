import {
  blueGrey,
  brass,
  canopy,
  chalk,
  fluted,
  gilt,
  ivory,
  lightwell,
  marble,
  panel,
  pewter,
  rail,
  shadow,
} from './facets';
import { hedge } from './gardens';
import {
  type Pixel,
  type Plate,
  at,
  cedar,
  copper,
  cream,
  deep,
  gold,
  green,
  ice,
  lagoon,
  light,
  lime,
  navy,
  ocean,
  pearl,
  rose,
  silver,
  sky,
  slate,
  snow,
  steel,
  stone,
  sun,
  white,
  windowLight,
} from './glasswork';
export { panel } from './facets';
const R = Math.round;

export type Style = 'class' | 'gallery' | 'glass' | 'balcony' | 'cedar';
type Roof = 'sun' | 'fern' | 'slate' | 'atrium' | 'copper' | 'terrace' | 'steps';
interface House {
  style?: Style;
  roof?: Roof;
  accent?: number;
  porch?: boolean;
  pitch?: number;
}

export function stairs(s: Pixel, x: number, y: number, w: number, n = 4) {
  for (let i = 0; i < n; i++) {
    s.rect(x - i, y + 2 * i, w + 2 * i, 2, steel);
    s.rect(x - i, y + 2 * i, w + 2 * i - 1, 1, i % 3 ? chalk : white);
    if (w > 23) for (const a of [0.19, 0.81]) s.dot(x + w * a, y + 2 * i, brass);
  }
}
export function frame(s: Pixel, x: number, y: number, w: number, d: number, fill: number, lip = pearl) {
  s.rect(x, y, w, d, deep);
  s.rect(x + 1, y, w - 2, d - 1, lip);
  s.rect(x + 1, y + 1, w - 3, 1, white);
  s.rect(x + 2, y + 2, w - 4, d - 4, fill);
  s.rect(x + 2, y + 2, w - 5, 1, slate);
  s.rect(x + 2, y + 2, 1, d - 4, steel);
}
export function ledge(s: Pixel, x: number, y: number, w: number, accent = brass) {
  s.rect(x - 1, y - 2, w + 3, 6, shadow);
  s.rect(x - 1, y - 2, w + 2, 2, white);
  s.rect(x - 1, y, w + 1, 2, marble);
  s.rect(x, y + 2, w, 1, accent === gold ? brass : accent, accent === gold || accent === brass ? 0x976328 : 0);
}
export function pillar(s: Pixel, x: number, y: number, h: number, w = 5) {
  fluted(s, x, y, w, h);
}
export function doors(s: Pixel, cx: number, b: number, width: number, height: number, accent = gold, badge = false) {
  const w = R(width),
    h = R(height),
    x = R(cx - w / 2),
    y = b - h;
  s.rect(x - 3, y - 3, w + 7, h + 4, shadow);
  s.rect(x - 3, y - 1, w + 6, h + 1, chalk);
  panel(s, x, y, w, h, Math.max(3, R(w / 7)), h > 15 ? 2 : 1, ocean);
  const gate = R(w * 0.23);
  s.rect(cx - gate, b - 8, gate * 2, 8, deep);
  s.rect(cx - gate + 1, b - 7, gate * 2 - 2, 6, 0x528bbc, 0x9c6842);
  s.rect(cx, b - 7, 1, 7, ivory);
  for (const l of [x - 4, x + w]) fluted(s, l, y, 4, h);
  canopy(s, cx, y + 2, w + 13, Math.min(7, R(h / 3)), accent === gold ? brass : accent);
  if (badge) s.badge(cx, y - 3, 4);
  stairs(s, x - 2, b, w + 4, 3);
}

export function curtain(
  s: Pixel,
  x: number,
  b: number,
  w: number,
  h: number,
  floors: number,
  style: Style = 'class',
  accent = gold,
) {
  const y = b - h;
  if (style === 'cedar') {
    const n = Math.max(3, R(w / 7));
    s.rect(x, y, w, h - 1, 0x793b2e);
    for (let i = 0; i < n; i++) {
      const a = x + R((i * w) / n),
        r = x + R(((i + 1) * w) / n) - a;
      s.rect(a + 1, y + 1, r - 2, h - 2, stone, windowLight);
      s.rect(a + 2, y + 2, r - 4, h - 4, cream, light);
      s.rect(a + R(r / 2), y + 1, 1, h - 1, cedar);
      s.rect(a + r - 1, y + 1, 1, h - 1, cream);
    }
    s.rect(x, b - 1, w, 1, copper);
    s.rect(x, y, w, 2, accent);
    return;
  }
  const gallery = style === 'gallery',
    glass = style === 'glass',
    porch = style === 'balcony';
  const bays = Math.max(1, R(w / (porch ? 13 : glass ? 10 : 12)));
  const trim = accent === gold ? brass : accent;
  const hue = accent === lagoon ? lagoon : gallery ? ocean : sky;
  s.rect(x, y, w, h, marble);
  panel(s, x + 2, y + 1, w - 4, h - 2, bays, floors, hue);
  if (porch) {
    for (let j = 0; j < floors; j++) {
      const row = y + R((h * (j + 1)) / floors);
      s.rect(x, row - 3, w, 3, shadow);
      s.rect(x, row - 3, w - 1, 1, blueGrey);
      s.rect(x, row - 2, w - 1, 1, chalk);
      for (let k = 0; k < bays; k++) {
        const a = x + R((k * w) / bays);
        if ((k * 7 + 3 * j) % 11 === 1) {
          s.rect(a + 2, row - 4, 7, 2, green);
          s.rect(a + 2, row - 5, 5, 2, lime);
          s.dot(a + 3, row - 6, rose);
        }
      }
    }
  } else if (h >= 21 && !glass) {
    const start = gallery ? 2 : Math.max(2, R(floors / 2));
    for (let j = start; j < floors; j += start) {
      const t = y + R((j * h) / floors);
      s.rect(x, t - 2, w, 4, shadow);
      s.rect(x, t - 2, w - 1, 2, ivory);
      s.rect(x, t, w - 1, 1, blueGrey);
    }
  }
  if (h >= 17) {
    const k = Math.max(1, R(w / (glass ? 45 : gallery ? 21 : 34)));
    const width = glass ? 3 : gallery ? 6 : 5;
    for (let j = 0; j <= k; j++) {
      const u = x + R((j * (w - width)) / k);
      fluted(s, u, y + 2, width, h - 2);
    }
  }
  s.rect(x, y, w, 2, trim);
  s.rect(x, b - 1, w, 1, deep);
}

function pergola(s: Pixel, x: number, y: number, w: number, d: number) {
  s.rect(x + 3, y + 4, w + 2, d, pewter);
  s.rect(x, y, w, d, blueGrey);
  s.rect(x + 1, y + 1, w - 2, d - 2, 0x547792);
  for (let i = 0; i < w; i += 5) s.rect(x + i, y, 2, d, ivory);
  s.rect(x, y + d - 2, w, 1, white);
  s.rect(x, y + d - 1, w, 1, brass);
}
function lattice(s: Pixel, x: number, y: number, w: number, d: number) {
  s.rect(x + 2, y + 3, w, d, pewter);
  s.rect(x, y, w, d, shadow);
  const n = Math.max(1, R(w / 13));
  for (let j = 0; j < n; j++) {
    const l = x + R((j * w) / n),
      r = x + R(((j + 1) * w) / n) - 1;
    s.rect(l, y, r - l, d - 1, j % 3 === 0 ? 0x285885 : 0x356c9c);
    s.rect(l, y, r - l, 1, 0x9bd6ed);
    s.rect(l, y + 1, 1, d - 2, 0x6ca2d4);
    for (let i = 5; i < d; i += 5) s.rect(l, y + i, r - l, 1, 0x21466f);
  }
}
export function roof(s: Pixel, x: number, b: number, w: number, d: number, kind: Roof = 'slate', salt = 0) {
  if (d < 7) return;
  const y = b - d;
  const terrace = kind === 'fern' || kind === 'terrace';
  frame(s, x - 1, y, w + 2, d + 1, terrace ? 0xd6c0a3 : marble, chalk);
  for (let j = 9; j < d - 4; j += 11) s.rect(x + 2, y + j, w - 4, 1, terrace ? 0xbea887 : 0xb8c9d9);
  for (let i = 10; i < w - 4; i += 13) s.rect(x + i, y + 3, 1, d - 5, terrace ? 0xe6cfaa : 0xc6d1de);
  if (d > 17 && w > 22) {
    if (kind === 'steps') {
      const l = x + R(w * 0.14),
        span = w - 2 * (l - x);
      const mid = x + R(w * 0.5);
      s.rect(l + 2, y + 3, span, d - 7, pewter);
      frame(s, l, y + 2, span, d - 10, blueGrey, ivory);
      s.rect(l, y + d - 12, span, 6, shadow);
      panel(s, l + 3, y + d - 12, span - 6, 5, R(span / 11), 1, ocean);
      frame(s, mid - R(span * 0.34), y - 2, R(span * 0.68), d - 13, ivory);
      s.rect(mid - R(span * 0.34) + 2, y + 1, R(span * 0.68) - 4, d - 18, 0x598db5);
      for (let i = 0; i < 5; i++) s.rect(mid - R(span * 0.27) + R(i * span * 0.13), y + 1, 2, d - 18, chalk);
      for (const u of [l + 1, l + span - 6]) {
        s.rect(u, y - 1, 5, d - 6, ivory);
        s.rect(u + 2, y + 4, 1, d - 13, brass, 0x875b39);
      }
    } else if (terrace) {
      const long = d > w;
      const u = x + R(w * 0.5);
      if (long) {
        const strip = R(w * 0.24);
        for (const l of [x + 4, x + w - strip - 4]) {
          s.rect(l, y + 4, strip, d - 8, 0x668974);
          s.rect(l + 1, y + 5, strip - 2, d - 12, 0x95b77b);
          const m = Math.max(2, R(d / 30));
          for (let j = 0; j < m; j++)
            hedge(
              s,
              l + 2,
              y + 9 + R((j * (d - 16)) / m),
              strip - 4,
              Math.min(12, R(d / m) - 14),
              j + salt,
              j % 2 ? rose : sun,
            );
        }
        if (kind === 'fern') {
          const offset = R(d * 0.5);
          s.rect(u - 3, y + 3, 6, d - 7, ivory);
          s.rect(u - 1, y + 4, 2, d - 8, brass);
          for (let j = 0; j < 3; j++) {
            const v = y + offset + (j - 1) * R(d * 0.33);
            s.oval(u, v, 11, 8, shadow);
            s.oval(u, v - 2, 11, 8, white);
            s.oval(u, v - 3, 9, 6, brass);
            s.oval(u, v - 4, 8, 6, 0x4994c2, 0x235580);
            s.oval(u - 2, v - 6, 5, 2, ice);
          }
        } else {
          pergola(s, u - 10, y + 5, 20, d - 13);
          for (let j = 0; j < 3; j++) rail(s, u - 11, b - 9 - R(((j + 1) * (d - 11)) / 4), 23, 4);
        }
      } else {
        const bw = R(w * 0.33);
        if (kind === 'fern') {
          for (const l of [x + 4, x + w - bw - 4]) {
            s.rect(l, y + 4, bw, d - 9, 0x7a9f67);
            s.rect(l + 1, y + 6, bw - 3, d - 14, 0x98bf79);
          }
        }
        for (const l of [x + 5, x + w - bw - 5]) hedge(s, l, b - 9, bw, 3, salt + l, kind === 'fern' ? rose : sun);
        if (w >= 48 && d >= 24) {
          lightwell(s, u - R(w * 0.16), y + 3, R(w * 0.32), Math.min(d - 8, 27), ice);
          const bw2 = R(w * 0.22);
          pergola(s, salt % 2 ? x + 7 : x + w - bw2 - 7, y + 4, bw2, Math.min(13, d - 13));
        }
      }
    } else if (kind === 'copper') {
      const mid = x + R(w * 0.5),
        r = R(w * 0.36);
      s.rect(mid - r, y + 2, 2 * r, d - 5, pewter);
      for (let j = 0; j < 3; j++) {
        const t = y + 3 + j * R((d - 6) / 3);
        const rh = R((d - 6) / 3);
        s.rect(mid - r + 2, t, 2 * r - 4, rh - 1, j === 0 ? 0x5c9fa5 : j === 1 ? 0x357e8a : 0x246175);
        s.rect(mid - r + 2, t, 2 * r - 4, 1, gilt);
        for (let k = 0; k < 4; k++) s.rect(mid - r + 3 + R(k * r * 0.48), t + 1, 1, rh - 1, ivory);
      }
    } else if (kind === 'atrium') {
      const twin = d > 45;
      if (twin) {
        for (const factor of [0.05, 0.52]) lightwell(s, x + R(w * factor), y + 4, R(w * 0.43), d - 8, ice);
      } else {
        lightwell(s, x + R(w * 0.105), y + 4, R(w * 0.79), d - 8, ice);
        if (w > 80) for (const l of [x + 4, x + w - 8]) s.rect(l, y + 6, 4, d - 13, pewter);
      }
    } else {
      const inlay = kind === 'sun';
      const wt = R(w * (inlay ? 0.56 : 0.46)),
        east = salt % 2 !== 0;
      const u = east ? x + w - wt - 5 : x + 5;
      const r = east ? x + 5 : u + wt + 5;
      const rest = w - wt - 15;
      if (inlay) lattice(s, u, y + R(d * 0.2), wt, R(d * 0.54));
      else lightwell(s, u, y + 4, wt, d - 9);
      if (rest > 10) {
        frame(s, r, y + 3, rest, d - 8, blueGrey);
        if (inlay && rest > 16 && d > 21) {
          lightwell(s, r + 1, y + 4, rest - 2, d - 10, ice);
        } else {
          const a = R((d - 11) * 0.46);
          pergola(s, r + 1, y + 4, rest - 2, a);
          s.rect(r + 3, y + a + 5, rest - 6, 2, ivory);
        }
      }
    }
  }
  ledge(s, x, b - 1, w, kind === 'copper' ? brass : blueGrey);
}

export function house(p: Plate, id: number, a: number, b: number, w: number, d: number, n: number, opt: House = {}) {
  const salt = Math.abs(R(a * 13 + b * 33)),
    h = n * (opt.pitch ?? 4.28);
  p.block(id, a, b, w, d, h, (s, x, y, width, depth, rise) => {
    const { style = 'class', accent = gold } = opt;
    curtain(s, x, y, width, rise, n, style, accent);
    const t = y - rise;
    roof(s, x, t, width, depth, opt.roof, salt);
    const span = R(width * 0.5);
    if (style === 'gallery' || style === 'class') {
      const k = width > 100 ? 10 : 7;
      for (const u of [x, x + width - k]) {
        fluted(s, u, t - 3, k, rise + 3, true);
        if (depth >= 27 && width > 60) {
          s.rect(u, t - 10, k, 6, blueGrey);
          s.rect(u, t - 11, k - 1, 6, white);
          s.rect(u + 1, t - 8, k - 3, 2, gilt, light);
        }
      }
    }
    if (rise >= 30 && width > 56 && style !== 'balcony') {
      const dx = R(width * 0.32);
      for (const dir of [-1, 1]) {
        const l = x + span + dir * dx - 3;
        s.rect(l, t - 5, 6, rise + 4, blueGrey);
        s.rect(l, t - 5, 4, rise + 3, ivory);
        s.rect(l + 1, t + 3, 1, rise - 7, brass, 0x895725);
        s.rect(l - 1, t - 5, 7, 2, white);
      }
    }
    if (opt.porch) doors(s, x + span, y, Math.min(width * 0.32, 26), Math.min(15, rise - 5), accent, rise >= 30);
  });
}
export function link(p: Plate, x: number, y: number, w: number, d: number, h = 8) {
  const [a, b] = at(x - w / 2, y - d / 2),
    [u, v] = at(x + w / 2, y + d / 2);
  const z = R(h * 1.64);
  p.place(b - 1, () => {
    p.shade(R((a + u) / 2) + 3, b + 3, (u - a) / 2 + 2, 3, 0.37);
    p.rect(a, v - z - 7, u - a, b - v + 10, navy);
    panel(p, a + 1, b - z - 7, u - a - 2, 7, Math.max(2, R((u - a) / 7)), 1, sky);
    p.rect(a, b - z, u - a, 2, silver);
    p.rect(a, b - z, u - a, 1, cream);
    frame(p, a, v - z - 7, u - a, b - v + 1, 0x69c6e0);
    for (let j = a + 3; j < u; j += 6) p.rect(j, v - z - 7, 1, b - v, snow);
  });
}
