import { hedge, lineOfTrees, tree } from './gardens';
import {
  type Pixel,
  type Plate,
  type Pt,
  at,
  azure,
  cream,
  deep,
  ellipse,
  gold,
  ice,
  lagoon,
  light,
  navy,
  neon,
  ocean,
  pearl,
  pool,
  rose,
  sky,
  slate,
  snow,
  stone,
  tau,
  white,
  windowLight,
} from './glasswork';
import { paved } from './promenade';
import { curtain, doors, frame, house, ledge, link, panel, roof, stairs } from './quarters';
import { banner } from './campus-life';
import {
  blueGrey,
  brass,
  canopy,
  chalk,
  fluted,
  gilt,
  honey,
  ivory,
  jewel,
  lightwell,
  marble,
  pewter,
  rail,
  shadow,
} from './facets';

const R = Math.round;
const indigo = 0x343962,
  periwinkle = 0x777fad,
  spruce = 0x206064,
  fern = 0x4b9b68,
  citron = 0xb8d86b;

function windowBox(s: Pixel, x: number, y: number, w: number, flower: number) {
  s.rect(x + 1, y, w + 1, 4, indigo);
  s.rect(x, y, w, 3, blueGrey);
  s.rect(x, y, w - 2, 2, ivory);
  s.rect(x, y - 2, w, 2, spruce);
  for (let i = 1; i < w - 2; i += 4) {
    const u = x + i,
      v = y - 2 - ((u * 7 + y) % 3);
    s.rect(u, v, 3, y - v, fern);
    s.rect(u - 1, v, 2, 1, citron);
    s.dot(u + 1, v - 1, flower);
    if ((u + y) % 3 === 1) s.rect(u + 2, y - 1, 1, 3, spruce);
  }
}

function skyGarden(s: Pixel, x: number, y: number, east: boolean) {
  s.rect(x, y, 20, 17, indigo);
  s.rect(x + 2, y + 2, 16, 9, east ? 0x385387 : 0x507baa);
  for (const u of [x + 4, x + 12]) {
    s.rect(u, y + 3, 4, 6, east ? 0x8298c6 : 0x8fcae5);
    s.rect(u, y + 3, 4, 1, cream, windowLight);
  }
  s.rect(x - 1, y - 1, 22, 1, east ? marble : white);
  s.rect(x, y, 20, 1, brass);
  rail(s, x, y + 10, 20, 4);
  windowBox(s, x + (east ? 7 : 1), y + 11, 12, east ? gilt : rose);
  s.rect(x - 1, y + 14, 22, 1, ivory);
  s.rect(x, y + 15, 21, 1, periwinkle);
}

function tower(p: Plate) {
  const [u, v] = at(0, 294);
  // The two flanking blocks and the central shaft are setbacks inside the same podium.
  p.block(16, 0, 294, 117, 79, 193, (s, x, b, w, d, h) => {
    const a = x + R(w / 2),
      y = b - 39,
      foot = y - 17;
    // A single plinth carries two low flank halls and three successively taller glass bays.
    curtain(s, x, b, w, 39, 3, 'gallery', gold);
    roof(s, x, y, w, d, 'terrace');
    for (const side of [-1, 1]) {
      const u = a + side * 87,
        t = y - 88;
      curtain(s, u - 23, y - 10, 46, 78, 8, 'gallery');
      frame(s, u - 23, t - 52, 46, 52, marble, ivory);
      lightwell(s, u - 17, t - 49, 34, 32);
      panel(s, u - 13, t + 1, 27, 73, 3, 7, azure);
      for (const v of [u - 22, u + 14]) {
        fluted(s, v, t - 5, 9, 83, true);
        s.rect(v + 1, t - 9, 7, 4, marble);
        s.rect(v + 1, t - 10, 6, 2, white);
      }
      ledge(s, u - 14, t, 28);
      for (const z of [22, 49]) {
        s.rect(u - 14, t + z, 28, 4, indigo);
        s.rect(u - 14, t + z, 27, 1, side < 0 ? white : marble);
        s.rect(u - 14, t + z + 1, 27, 1, brass);
        windowBox(s, u + (z === 22 ? -12 : 1), t + z, 11, z === 22 ? rose : gilt);
      }
      rail(s, u - 13, y - 20, 26, 4);
      hedge(s, u - 19, y - 8, 38, 4, 59);
    }

    const top = b - h - R(d * 0.56);
    // Recess the outer wings so the stepped silhouette reads even on the 320px locator.
    for (const sign of [-1, 1]) {
      const outside = a + sign * 52;
      const l = sign < 0 ? outside : a + 15;
      const start = top + 27;
      s.rect(l, top + 10, 38, foot - top - 10, shadow);
      frame(s, l + 1, top + 8, 36, 23, marble, ivory);
      lightwell(s, l + 6, top + 12, 25, 12, ice);
      s.rect(l + 6, start - 2, 25, 1, gilt);
      panel(s, l + 2, start, 33, foot - start, 4, 42, sky);
      const main = a + sign * 42;
      fluted(s, main - 4, start - 10, 9, foot - start + 12);
      fluted(s, outside - 3, start + 1, 7, foot - start);
      s.rect(outside - 2, start - 4, 4, 7, white);
      s.rect(main - 1, start + 2, 2, foot - start - 4, blueGrey);
      s.rect(main, start + 2, 1, foot - start - 4, ivory);
      s.rect(main - 2, start - 14, 5, 8, chalk);
      s.rect(main - 2, start - 14, 4, 1, white);
      const bay = a + sign * 30 - 10;
      panel(s, bay, top + 12, 20, foot - top - 12, 2, 42, azure);
      ledge(s, bay - 1, top + 11, 21);
      for (const offset of [0, 19]) s.rect(bay + offset, top + 14, 1, foot - top - 14, marble);
      for (const z of [92, 187, 282]) {
        skyGarden(s, bay, top + z, sign > 0);
        const sill = outside + (sign < 0 ? 3 : -6);
        s.rect(sill, top + z + 14, 5, 3, indigo);
        s.rect(sill, top + z + 14, 5, 1, ivory);
      }
      s.rect(bay + 1, top + 15, 2, foot - top - 24, sign < 0 ? 0x91dfed : 0x4973a5);
      s.rect(bay + 18, top + 15, 1, foot - top - 24, indigo);
      const fin = a + sign * 18;
      fluted(s, fin - 3, top - 6, 7, foot - top + 9);
      s.rect(fin, top, 1, foot - top, brass, 0xc68d42);
      s.rect(main - 2, start + 1, 1, foot - start - 2, ivory, 0x4daae0);
      s.rect(fin - 1, top - 10, 3, 8, white);
      s.rect(fin - 2, top - 11, 5, 1, gilt, light);
      s.rect(bay, foot - 6, 20, 6, pewter);
      rail(s, bay, foot - 8, 20, 4);
    }
    const head = top - 1;
    frame(s, a - 15, head - 21, 31, 25, blueGrey, white);
    lightwell(s, a - 12, head - 18, 24, 13, ice);
    s.rect(a - 16, head - 3, 33, foot - head + 10, ivory);
    panel(s, a - 13, head, 27, foot - head + 5, 3, 42, ocean);
    s.rect(a - 15, head - 3, 31, 2, white);
    s.rect(a - 14, head - 1, 29, 1, gilt, light);
    for (const side of [-1, 1]) {
      const u = a + side * 13;
      s.rect(u, head + 1, 1, foot - head + 3, brass, 0xa66926);
      s.rect(a + side * 5, head + 3, 1, foot - head, marble);
      s.line(a + side * 13, head + 44, a, head + 59, shadow, 3);
      s.line(a + side * 13, head + 44, a, head + 59, gilt, 1, light);
      s.line(a + side * 13, head + 65, a, head + 81, gilt, 1, light);
      s.line(a + side * 5, head + 8, a, head + 21, brass, 1, light);
      const shaft = a + side * 9;
      s.rect(shaft - 3, head + 83, 1, foot - head - 85, side < 0 ? 0x9ee7f4 : 0x527db5);
      s.rect(shaft + 3, head + 83, 1, foot - head - 85, indigo);
      const lift = head + (side < 0 ? 145 : 230);
      s.rect(shaft - 3, lift, 7, 18, indigo);
      s.rect(shaft - 3, lift, 6, 16, ivory);
      s.rect(shaft - 2, lift + 2, 5, 11, ocean);
      s.rect(shaft - 2, lift + 2, 4, 5, ice);
      s.rect(shaft - 2, lift + 8, 4, 4, 0xeba267, 0xca753a);
      s.rect(shaft - 2, lift + 8, 4, 1, cream, windowLight);
      s.rect(shaft - 3, lift + 14, 6, 1, brass);
    }
    s.rect(a, head + 2, 1, 79, gilt, light);
    jewel(s, a, head + 35, 13, 17);
    s.rect(a - 20, foot - 2, 41, 8, marble);
    ledge(s, a - 22, foot - 3, 44);
    for (const u of [a - 32, a + 21]) {
      fluted(s, u, foot, 11, b - foot, true);
      s.rect(u + 2, foot + 14, 6, b - foot - 19, blueGrey);
      s.rect(u + 3, foot + 14, 3, b - foot - 20, ivory);
    }
    for (const u of [a - 107, a + 42]) {
      panel(s, u, b - 35, 65, 31, 6, 2, ocean);
      for (let j = 0; j < 3; j++) {
        const l = u + 4 + j * 21;
        s.rect(l, b - 16, 14, 11, indigo);
        s.rect(l + 1, b - 15, 12, 8, 0xba7361, 0x984834);
        s.rect(l + 1, b - 15, 12, 4, 0xffd490, 0xd88545);
        s.rect(l + 1, b - 15, 12, 1, cream, windowLight);
        s.rect(l + 6, b - 15, 1, 10, navy);
        s.rect(l + 2 + ((u + j) % 4), b - 10, 4, 3, 0x68465c);
        s.rect(l, b - 18, 14, 1, gilt);
      }
      for (let j = 0; j <= 3; j++) fluted(s, u - 2 + j * 21, b - 35, 5, 34);
      rail(s, u - 3, b - 44, 71, 5);
      windowBox(s, u + 4, b - 42, 19, rose);
      windowBox(s, u + 35, b - 42, 23, gilt);
    }
    panel(s, a - 20, foot + 4, 41, b - foot - 9, 5, 4, sky);
    ledge(s, a - 25, foot + 15, 50);
    jewel(s, a, foot + 10, 8, 10);
    doors(s, a, b - 6, 34, 24, gold);
    canopy(s, a, b - 27, 57, 8);
    stairs(s, a - 33, b - 5, 66, 8);
  });
  for (const t of [-1, 1]) {
    frame(p, u + (t < 0 ? -107 : 61), v + 60, 46, 17, sky);
    for (let j = 0; j < 4; j++) p.lamp(u + t * (39 + 22 * j), v + 85, 15);
    lineOfTrees(p, [u + t * 143, v - 49], [u + t * 143, v + 82], 7, 25);
    banner(p, u + t * 53, v + 64, 19);
  }
}

function cascade(s: Pixel, a: number, b: number, i: number) {
  const angle = (tau * (i + 0.5)) / 12,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  const flow: Pt[] = [];
  for (let j = 0; j <= 16; j++) {
    const k = j / 16;
    flow.push([a + dx * (12 + 23 * k), b - 19 + dy * (5 + 12 * k) + 11 * k - (38 - 15 * dy) * k * (1 - k)]);
  }
  const [u, v] = flow[16];
  s.oval(u, v + 1, 5, 2, 0x1c83bf);
  s.oval(u, v, 4, 2, ice);
  s.oval(u, v, 2, 1, white, 0x469cbc);
  s.lineStrip(flow, 0x428ac7, 3);
  s.lineStrip(flow, ice, 2);
  s.lineStrip(flow.slice(1, 11), white, 1, 0x4db6e4);
  for (const j of [12, 14, 16]) s.dot(...flow[j], white);
  s.dot(u + 4 * dx, v - 3, white);
  s.dot(u + 5 * dx, v - 1, ice);
}

export function fountain(p: Plate) {
  p.block(
    36,
    0,
    0,
    46,
    42,
    23,
    (s, x, y, w, d, h) => {
      const a = x + R(w / 2),
        b = y - R(d / 2),
        r = w / 2;
      for (const [z, k, c] of [
        [0, 1, indigo],
        [2, 1, periwinkle],
        [4, 1, brass],
        [5, 1, marble],
        [7, 1, ivory],
        [7, 0.93, gilt],
        [7, 0.9, navy],
        [6, 0.88, 0x1975aa],
        [5, 0.85, lagoon],
        [5, 0.76, pool],
        [5, 0.56, 0x64e4db],
      ])
        s.oval(a, b - z, r * k, r * 0.53 * k, c);
      s.lineStrip(ellipse(a, b - 7, r - 1, 23, 28, tau * 0.4, tau * 0.4), white, 2);
      s.lineStrip(ellipse(a, b - 6, r, 24, 12, 0, tau * 0.18), blueGrey, 2);
      for (let j = 0; j < 18; j++) {
        const t = (tau * j) / 18,
          u = a + 44 * Math.cos(t),
          v = b - 7 + 23 * Math.sin(t);
        s.rect(u - 1, v, 3, 2, honey);
        s.rect(u - 1, v, 2, 1, gilt, light);
      }
      for (let j = 0; j < 4; j++) {
        s.lineStrip(ellipse(a, b - 6, 22 + j * 5, 10 + 3 * j, 15, 2.6, 1.6), ice);
        s.lineStrip(ellipse(a, b - 6, 20 + j * 6, 10 + 3 * j, 14, 0.4, 1.45), j % 2 ? ice : 0x338fc4);
      }
      for (let i = 6; i < 12; i++) cascade(s, a, b, i);
      s.oval(a + 2, b - 6, 19, 9, 0x167ab0);
      s.oval(a, b - 8, 17, 8, ivory);
      s.oval(a, b - 9, 15, 7, azure);
      for (let j = -8; j <= 8; j++) {
        const y = b - 9 + R(4 * Math.sqrt(1 - (j * j) / 64));
        s.rect(a + j, b - 19, 1, y - b + 19, j < -2 ? ivory : j < 4 ? marble : periwinkle);
        if (j % 4 === 0) s.rect(a + j, b - 17, 1, y - b + 15, brass);
      }
      for (const [z, radius, c] of [
        [14, 13, indigo],
        [16, 14, brass],
        [17, 15, ivory],
        [19, 15, white],
        [19, 13, ocean],
        [18, 12, pool],
      ])
        s.oval(a, b - z, radius, radius * 0.45, c);
      for (let j = -3; j <= 3; j++) {
        const k = Math.abs(j),
          peak = b - h - 5 + k * 5,
          u = a + j * 3;
        s.line(a + j, b - 20, u, peak, azure, 3);
        s.line(a + j, b - 20, u, peak, ice, 2, 0x469cbc);
        s.line(a + j, b - 23, u, peak, white);
        s.rect(u, peak - 4, 1, 2, white, neon);
        s.dot(u + j + 1, peak + 1, white);
      }
      s.oval(a, b - 19, 8, 2, ice);
      s.rect(a - 6, b - 20, 8, 1, white);
      for (let i = 0; i < 6; i++) cascade(s, a, b, i);
    },
    0,
    false,
  );
}

function bubbler(s: Pixel, x: number, y: number, r: number) {
  s.oval(x + 1, y + 1, r, r * 0.5, 0x1c7ab8);
  s.oval(x, y, r, r * 0.5, ice);
  s.oval(x, y, r - 2, r * 0.4, pool);
  s.rect(x - 3, y, 5, 1, white);
  s.line(x, y, x - 2, y - 5, ice, 2);
  s.line(x + 1, y, x + 2, y - 4, sky);
  s.rect(x, y - 7, 1, 7, white, neon);
  s.dot(x, y - 9, white);
}

function forecourt(p: Plate) {
  for (const [low, high] of [
    [76, 193],
    [-200, -76],
    [-420, -228],
  ]) {
    paved(p, 0, (high + low) / 2, 95, high - low, 0xddd7c6, 13);
    for (const side of [-1, 1]) {
      const [x, top] = at(side * 29, high - 4),
        bottom = at(0, low + 4)[1];
      p.rect(x, top, 2, bottom - top, 0xa7916e);
      p.rect(x + 1, top, 1, bottom - top, snow);
      const dy = (bottom - top) / Math.floor((high - low) / 34);
      for (let v = top; v < bottom - 13; v += dy) {
        const a = x - 13 * side;
        frame(p, a - 10, v, 21, dy - 7, 0x35bdd2, snow);
        p.rect(a - 7, v + 4, 15, dy - 14, 0x298bb2);
        p.rect(a - 7, v + 6, 14, dy - 16, pool);
        for (let i = 0; i < 19; i++)
          p.rect(a - 6 + p.rand() * 10, v + 5 + p.rand() * (dy - 16), (i % 4) + 1, 1, i % 3 ? ice : lagoon);
        bubbler(p, a, v + dy / 2, 5);
        hedge(p, x + side * 12 - 4, v + 3, 8, dy - 13, R(v), rose);
        p.lamp(x - 27 * side, v + 3, 13);
        tree(p, x + side * 26, v + dy * 0.62, 22, v % 3 < 1 ? 3 : 0);
        if (R(v) % 2 === 0) banner(p, x + side * 4, v + 17, 15);
      }
    }
  }
}

function pennant(s: Pixel, cx: number, y: number) {
  const fold = [0, 0, 1, 1, 1, 0, 0, -1, -1, -1, 0, 0, 0];
  s.rect(cx - 8, y, 17, 32, indigo);
  for (let i = 0; i < fold.length; i++) {
    const x = cx + i - 6,
      v = y + fold[i],
      h = 27 + R(Math.abs(i - 6) * 0.6);
    const c = i < 3 ? 0x65bff0 : i < 6 ? 0x398cda : i < 9 ? 0x2854a4 : i < 12 ? 0x367dc6 : 0x29457f;
    s.rect(x, v, 1, h, c);
    s.dot(x, v + 1, gilt);
    s.dot(x, v + h - 1, brass);
    for (const z of [17, 22]) s.rect(x, v + z + R(Math.abs(i - 6) * 0.7), 1, 2, z === 17 ? ice : ivory);
  }
  jewel(s, cx, y + 9, 4, 6);
  for (const x of [cx - 5, cx + 4]) s.rect(x, y - 3, 2, 4, gilt);
}

function gate(p: Plate) {
  const [cx, cy] = at(0, -429);
  paved(p, 0, -459, 30, 56, 0xead9b9, 10);
  for (const t of [-1, 1]) {
    p.rect(cx + 23 * t, cy + 17, 2, 53, gold);
    p.rect(cx + 14 * t, cy + 17, 1, 53, snow);
    for (let y = cy + 20; y < cy + 67; y += 9) {
      p.rect(cx + 17 * t - 1, y, 4, 5, 0xbb9367);
      p.rect(cx + 17 * t - 1, y, 3, 4, ivory);
    }
  }
  p.block(38, 0, -429, 135, 16, 28, (s, x, b, w) => {
    const a = x + R(w / 2);
    stairs(s, a - 48, b, 96, 4);
    for (const t of [-1, 1]) {
      const outer = a + t * 123;
      const start = t < 0 ? x : a + 20;
      // Open galleries: the path continues to be visible between the columns.
      for (const k of [33, 72, 96, 122]) {
        const v = a + t * k;
        s.rect(v - 5, b - 24, 8, 23, pewter);
        fluted(s, v - 4, b - 23, 8, 23);
        s.rect(v - 4, b - 22, 7, 4, periwinkle);
        s.rect(v - 4, b - 19, 6, 1, gilt);
        s.rect(v - 2, b - 16, 2, 5, cream, windowLight);
      }
      s.rect(start, b - 30, 115, 9, shadow);
      s.rect(start, b - 27, 115, 3, ivory);
      panel(s, start + 2, b - 33, 111, 6, 12, 1, azure);
      frame(s, start, b - 42, 115, 10, marble, white);
      s.rect(start, b - 26, 115, 1, brass, light);
      const walk = t < 0 ? a - 116 : a + 66;
      panel(s, walk, b - 41, 51, 10, 6, 1, ice);
      s.rect(walk, b - 31, 51, 2, ivory);
      s.rect(walk, b - 29, 51, 1, gilt, light);
      for (const dx of [1, 30]) windowBox(s, walk + dx, b - 32, 18, dx === 1 ? rose : gilt);

      const u = a + t * 53;
      s.rect(u - 14, b - 48, 29, 48, pewter);
      fluted(s, u - 14, b - 44, 8, 44);
      fluted(s, u + 7, b - 44, 8, 44);
      panel(s, u - 7, b - 41, 14, 39, 3, 1, ocean);
      s.rect(u - 7, b - 41, 1, 39, brass, light);
      s.rect(u + 6, b - 41, 1, 39, gilt, light);
      frame(s, u - 13, b - 58, 26, 17, marble, ivory);
      lightwell(s, u - 9, b - 55, 18, 11, ice);
      ledge(s, u - 15, b - 43, 30);
      ledge(s, u - 14, b - 56, 28);
      for (const v of [u - 11, u + 6]) {
        s.rect(v, b - 61, 5, 6, blueGrey);
        s.rect(v, b - 61, 4, 4, white);
      }
      s.rect(u - 15, b - 4, 31, 4, marble);
      s.rect(u - 15, b - 4, 31, 1, ivory);
      for (const side of [-1, 1]) {
        const l = u + side * 6;
        s.line(l, b - 36, u, b - 27, indigo, 3);
        s.line(l, b - 36, u, b - 27, side < 0 ? gilt : brass, 1, 0xa56f44);
        s.line(l, b - 22, u, b - 13, ice);
      }

      // Blue academic pennants rise clear of the white gallery, like the gate illustration.
      fluted(s, outer - 7, b - 33, 15, 33);
      jewel(s, outer, b - 24, 6, 8);
      s.rect(outer, b - 72, 2, 39, honey, light);
      s.rect(outer - 9, b - 67, 19, 1, gilt);
      pennant(s, outer, b - 65);
      s.dot(outer, b - 73, gilt, light);
    }

    // The gate has a square, unobstructed sightline right through the central axis.
    for (const t of [-1, 1]) {
      const u = a + t * 17;
      fluted(s, u - 5, b - 39, 11, 39);
      s.rect(u - 1, b - 33, 2, 29, ivory);
      s.rect(u + 3 * t, b - 31, 1, 27, honey, light);
      s.rect(a + t * 11, b - 28, 1, 26, blueGrey);
      s.line(a + t * 11, b - 28, a + t * 9, b - 22, brass);
    }
    s.rect(a - 22, b - 48, 45, 18, shadow);
    s.rect(a - 20, b - 47, 41, 15, ivory);
    frame(s, a - 18, b - 59, 37, 22, chalk, white);
    s.rect(a - 14, b - 55, 29, 16, ivory);
    for (const side of [-1, 1]) {
      for (const z of [53, 49, 45]) {
        s.line(a + side * 15, b - z, a + side * 5, b - z + 5, side < 0 ? blueGrey : periwinkle, 3);
        s.line(a + side * 15, b - z, a + side * 5, b - z + 5, gilt);
      }
    }
    ledge(s, a - 21, b - 56, 42);
    ledge(s, a - 24, b - 37, 48);
    s.rect(a - 13, b - 30, 27, 6, shadow);
    panel(s, a - 11, b - 29, 23, 5, 4, 1, sky);
    s.rect(a - 12, b - 31, 25, 1, gilt, light);
    s.rect(a, b - 68, 1, 14, brass, light);
    jewel(s, a, b - 46, 8, 9);
    jewel(s, a, b - 33, 5, 6);
  });
  for (const t of [-1, 1]) {
    const l = cx + (t < 0 ? -81 : 30);
    frame(p, l, cy + 28, 51, 48, 0x2277b1, cream);
    p.rect(l + 4, cy + 33, 44, 40, lagoon);
    p.rect(l + 6, cy + 35, 40, 36, pool);
    for (let j = 0; j < 3; j++) {
      const u = cx + t * 56,
        v = cy + 38 + 14 * j;
      p.rect(l + 7 + j * 2, v + 1, 8 - j, 1, ice);
      p.rect(l + 33, v + 4, 9 - j, 1, lagoon);
      bubbler(p, u, v, 8);
      p.lamp(cx + t * 32, v, 7);
    }
    banner(p, cx + 82 * t, cy + 20, 36);
    lineOfTrees(p, [cx + 91 * t, cy + 36], [cx + 91 * t, cy + 117], 6, 20);
    for (let j = 0; j < 3; j++) hedge(p, cx + t * (11 + j * 17) - 5, cy + 12, 13, 4, 364 + j);
  }
}

export function viaduct(p: Plate) {
  const [a, v] = at(0, -487),
    end = p.height;
  p.rect(a - 44, v, 89, end - v, navy);
  for (const [r, c] of [
    [42, pearl],
    [37, stone],
    [32, cream],
    [28, slate],
    [26, 0x455878],
  ])
    p.rect(a - r, v, r * 2 + 1, end - v, c);
  p.rect(a - 1, v, 3, end - v, gold);
  p.rect(a, v, 1, end - v, indigo);
  for (const sign of [-1, 1]) {
    const railX = a + sign * 40;
    p.rect(a + sign * 22 - 3, v, 7, end - v, 0x404e72);
    p.rect(a + sign * 29, v, 1, end - v, periwinkle);
    p.rect(railX, v, 1, end - v, ocean);
    for (let y = v + 4; y < end; y += 19) {
      p.rect(a + sign * 14, y, 1, 11, cream);
      p.rect(a + sign * 34 - 3, y + 2, 7, 1, blueGrey);
      p.rect(a + sign * 34 - 3, y + 3, 7, 1, ivory);
      p.rect(railX - 1, y, 3, 4, navy);
      p.rect(railX - 1, y, 2, 3, brass);
      p.rect(railX - 1, y, 2, 1, snow, windowLight);
      p.lamp(a + sign * 37, y, 13);
    }
    p.rect(a + sign * 28, v, 2, end - v, white);
    p.rect(a + sign * 41, v, 2, end - v, white);
    const [x, b] = at(23 * sign, -675);
    p.place(b, () => {
      p.oval(x, b, 14, 8, navy);
      p.oval(x, b - 2, 14, 8, periwinkle);
      p.oval(x, b - 3, 14, 7, cream);
      p.oval(x, b - 4, 11, 6, brass);
      p.oval(x, b - 5, 10, 6, marble);
      const k = x + sign * 7;
      for (let j = 0; j < 6; j++)
        for (const dir of [-1, 1]) {
          const y = b + dir * (14 + j * 18),
            top = b - 76 - j * 5,
            u = k - sign * Math.max(0, j - 2) * 2,
            anchor = a + sign * 32;
          p.line(u + 1, top, anchor + 1, y, periwinkle);
          p.line(u, top, anchor, y, j % 2 ? pearl : snow);
          p.rect(anchor - 1, y, 4, 3, indigo);
          p.rect(anchor - 1, y, 3, 2, brass);
          p.dot(anchor, y, ivory, light);
        }
      p.line(x, b, k, b - 85, navy, 12);
      p.line(k, b - 85, x - sign * 7, b - 122, navy, 10);
      p.line(x + 1, b, k + 1, b - 85, blueGrey, 9);
      p.line(x - 1, b - 2, k - 1, b - 85, ivory, 7);
      p.line(k - 1, b - 85, x - sign * 7 - 1, b - 122, snow, 7);
      p.line(x, b - 5, k, b - 85, ocean, 4);
      p.line(x - 1, b - 5, k - 1, b - 85, ice, 1, 0x3285bc);
      p.line(k, b - 85, x - sign * 7, b - 122, gold, 2, light);
      jewel(p, k, b - 85, 5, 7);
      p.rect(x - sign * 7 - 2, b - 126, 5, 3, indigo);
      p.rect(x - sign * 7 - 1, b - 127, 3, 2, rose, 0xff6443);
    });
  }
}

function pavilion(p: Plate, t: number) {
  p.block(36, t * 82, -49, 28, 54, 21.4, (s, x, y, w, d, h) => {
    const cx = x + w / 2,
      b = y - 16,
      top = b - h;
    s.rect(x, top - d + 16, w, d - 6, pewter);
    s.rect(x + 1, top - d + 17, w - 2, d - 6, marble);
    s.oval(cx, b, w / 2, 16, shadow);
    s.oval(cx, b - 2, w / 2, 16, ivory);
    for (let k = 3; k < h - 4; k++) {
      s.oval(
        cx,
        b - k,
        w / 2 - 4,
        13,
        k % 12 === 1 ? ivory : k % 12 === 2 ? blueGrey : k % 12 < 6 ? shadow : 0x427bbb,
        k % 12 === 1 ? light : 0,
      );
    }
    for (const offset of [-15, -5, 5, 15]) {
      const u = cx + offset - 3,
        v = b + (Math.abs(offset) === 5 ? 8 : 5);
      s.rect(u, v - 8, 7, 9, indigo);
      s.rect(u + 1, v - 7, 5, 6, 0xe99668, 0xba5e3a);
      s.rect(u + 1, v - 7, 5, 3, cream, windowLight);
      s.rect(u + 3, v - 7, 1, 6, slate);
      if (offset * t > 0) windowBox(s, u, v, 7, rose);
    }
    for (let j = 0; j <= 7; j++) {
      const u = R(cx + 26 * Math.cos((Math.PI * j) / 7)),
        v = R(b + 14 * Math.sin((Math.PI * j) / 7));
      fluted(s, u - 2, v - h + 4, 5, h - 4);
    }
    for (const [z, c] of [
      [-5, shadow],
      [-3, brass],
      [-2, ivory],
      [0, blueGrey],
      [2, white],
      [3, marble],
    ])
      s.oval(cx, top - z, 28, 15, c, c === brass ? light : 0);
    s.rect(x + 1, top - d + 17, w - 2, d - 21, marble);
    s.oval(cx, top - 5, 21, 11, pewter);
    const panes = [0x3769aa, 0x4a86cb, 0x7bc4e4, 0x529ed5, 0x99d9ed, 0xb6e7ea, 0x6ebae2, 0x457db8];
    const rim = ellipse(cx, top - 6, 20, 10, panes.length);
    const apex: Pt = [cx, top - 11];
    for (let i = 0; i < 8; i++) {
      s.poly([apex, rim[i], rim[i + 1]], panes[i]);
      s.line(...rim[i], ...rim[i + 1], brass);
    }
    for (let i = 0; i < 8; i++) s.line(...apex, ...rim[i], i > 2 && i < 7 ? white : marble);
    s.oval(...apex, 4, 2, honey);
    s.oval(cx, top - 12, 4, 2, gilt);
    s.rect(cx - 2, top - 13, 3, 1, white);
    lightwell(s, cx - 13, top - d + 19, 26, d - 37, ice);
    for (const side of [-1, 1]) {
      fluted(s, cx + side * 20 - 3, top - d + 14, 7, 29);
      s.rect(cx + side * 20 - 1, top - d + 17, 2, 22, 0x417aaa);
    }
    jewel(s, cx, top + 6, 6, 7);
  });
}

function plazaStall(p: Plate, u: number, b: number, side: number, j: number) {
  const west = side < 0,
    cloth = west ? 0x47b8d7 : 0xffbc73,
    hem = west ? 0x285ea2 : 0xac5353;
  p.oval(u + 1, b, 8, 2, 0x977a77);
  p.rect(u - 7, b - 8, 15, 8, deep);
  p.rect(u - 6, b - 7, 12, 5, 0x8c5960);
  p.rect(u - 6, b - 2, 13, 2, honey);
  p.rect(u - 6, b - 2, 12, 1, gilt);
  for (const x of [u - 7, u + 6]) p.rect(x, b - 8, 1, 9, ivory);
  p.poly(
    [
      [u - 9, b - 7],
      [u - 3, b - 13],
      [u + 3, b - 13],
      [u + 9, b - 7],
    ],
    cloth,
  );
  p.line(u - 3, b - 13, u - 9, b - 7, ivory);
  p.line(u + 3, b - 13, u + 9, b - 7, hem, 2);
  for (const dx of [-1, 1]) p.line(u + dx, b - 12, u + dx * 4, b - 7, cream, 2);
  p.rect(u - 9, b - 7, 19, 1, ivory);
  for (let i = 0; i < 6; i++) p.rect(u - 9 + 3 * i, b - 6, 3, 2, i % 2 ? ivory : hem);
  if (j % 2 === 0) {
    windowBox(p, u - 4, b - 1, 9, j === 2 ? rose : gilt);
  } else {
    for (let i = 0; i < 4; i++) p.rect(u - 5 + i * 2, b - 4, 2, 2, [rose, gilt, citron, ice][i]);
    p.rect(u + 4, b - 5, 1, 2, cream, windowLight);
  }
}

export function mall(p: Plate) {
  forecourt(p);
  gate(p);
  tower(p);
  fountain(p);
  for (const t of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      house(p, 38, t * 76, [-360, -276, -162][i], 51, 39 + i * 4, [5, 8, 6][i], {
        roof: i === 0 ? 'terrace' : i === 1 ? 'steps' : 'sun',
        style: i === 0 ? 'gallery' : 'glass',
        porch: true,
      });
      if (i < 2) link(p, t * 76, i === 0 ? -319 : -221, 7, i === 0 ? 43 : 69, 8);
      house(p, 16, t * 82, 46 + i * 68, 31, 26, 6 + i, {
        style: 'gallery',
        roof: i === 0 ? 'fern' : i === 1 ? 'copper' : 'steps',
        pitch: 3.91,
        porch: true,
      });
      if (i < 2) link(p, t * 82, 80 + i * 68, 6, 42, 9);
    }
    pavilion(p, t);
    const [u, v] = at(49 * t, 0);
    for (let j = 0; j < 5; j++) {
      const b = v - 30 + j * 15;
      p.place(b, () => plazaStall(p, u, b, t, j));
    }
    lineOfTrees(p, at(61 * t, 66), at(61 * t, -65), 11, 19);
  }
}
