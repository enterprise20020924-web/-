import {
  type Plate,
  at,
  blend,
  ink,
  deep,
  navy,
  dusk,
  steel,
  silver,
  pearl,
  snow,
  white,
  cream,
  cedar,
  gold,
  sun,
  ocean,
  sky,
  ice,
  red,
  rose,
  light,
} from './glasswork';
const R = Math.round;

// Paint H/C/S, glazing ~/:/=, lamps L/R and wheel hubs o.
const coupe = [
  '....#######..',
  '.###HHHHHH##.',
  '#HH~:CCCS:~H#',
  '#CC:=CCCS:=C#',
  'LCS==::=::=SR',
  '#SS##SSSS##S#',
  '..#o#...#o#..',
];
const coupeNorth = [
  '.#####.',
  '#LHHHL#',
  '#HCCCS#',
  '#HCCCS#',
  '#~~:::#',
  '#::===#',
  '#=HHH=#',
  '#HCCCS#',
  '#HCCCS#',
  '#S:::S#',
  '#S===S#',
  '#RSSSR#',
  '.#####.',
];
const shuttle = [
  '.#####################.',
  '#HHHHHHHHHHHHHHHHHHHHS#',
  '#HHCCC====CCCC====CCCS#',
  '#~:=CC::::CCCC::::CCCS#',
  '#::=HHHHHHHHHHHHHHHHHS#',
  '#==AA=~::=~::=~::=~::=#',
  'L==::================SR',
  '#CC##CCCCCCCCCCCCC##CS#',
  '..#o#.............#o#..',
];
const shuttleNorth = [
  '.#######.',
  '#LHHHHHL#',
  '#HCAAACS#',
  '#~~::::=#',
  '#:::====#',
  '#=======#',
  '#=HHHHH=#',
  '#:HCCCS:#',
  '#:H===S:#',
  '#=H:::S=#',
  '#:HCCCS:#',
  '#:HCCCS:#',
  '#:HCCCS:#',
  '#=HCCCS=#',
  '#:H===S:#',
  '#:H:::S:#',
  '#:HCCCS:#',
  '#=HCCCS=#',
  '#:SSSSS:#',
  '#=:::::=#',
  '#=======#',
  '#RSSSSSR#',
  '.#######.',
];
export function car(p: Plate, x: number, y: number, north: boolean, k: number) {
  const c = [snow, 0xff7051, 0x39accc, gold, silver, white][k],
    bus = k === 2;
  const sprite = bus ? (north ? shuttleNorth : shuttle) : north ? coupeNorth : coupe;
  x = R(x);
  y = R(y);
  p.place(y + 1, () => {
    const w = (sprite[0].length - 1) / 2,
      h = (sprite.length - 1) / 2;
    const colors: Record<string, number> = {
      '#': ink,
      H: blend(c, snow, 0.73),
      C: c,
      S: blend(c, 0x373660, 0.53),
      '~': ice,
      ':': 0x4ea0c2,
      '=': deep,
      A: sun,
      L: snow,
      R: red,
      o: steel,
    };
    p.shade(x + 2, y + 2, w + 1, h, 0.47);
    for (let v = 0; v < sprite.length; v++) {
      const row = sprite[v];
      for (let u = 0; u < row.length; u++) {
        const t = row[u];
        if (t !== '.') p.dot(x - w + u, y - h + v, colors[t], t === 'L' ? light : t === 'R' ? rose : 0);
      }
    }
    if (k === 3) p.rect(x - 1, y - 1, 3, 1, cream, light);
  });
}
export function human(p: Plate, x: number, y: number, i: number) {
  const k = i % 6,
    face = i % 2 ? -1 : 1,
    hair = [ink, 0x9c4e33, 0x49457e, 0xad6c2d, deep, 0x4f3637][k],
    jacket = [sky, snow, snow, ocean, pearl, 0xe58968][k];
  p.place(y, () => {
    p.shade(x + 2, y, 4, 1, 0.42);
    p.rect(x - 1, y - 3, 1, k % 3 ? 3 : 2, ink);
    p.rect(x + 1, y - 3, 1, 3, ink);
    p.dot(x + 1 + face, y - 1, deep);
    p.rect(x - 2, y - 5, 5, 3, deep);
    p.rect(x - 2, y - 5, 3, 2, dusk);
    p.rect(x - 2, y - 7, 5, 3, blend(jacket, navy, 0.42));
    p.rect(x - 2, y - 7, 4, 2, jacket);
    p.dot(x - 2, y - 7, cream);
    p.rect(x + face, y - 7, 1, 2, k === 5 ? navy : red);
    const bag = x - 2 * face;
    p.rect(bag - 1, y - 5, 2, 3, k % 3 ? cedar : navy);
    p.rect(bag - 1, y - 5, 2, 1, k % 3 ? 0xd58b4b : sky);
    p.dot(x + 2 * face, y - 5, 0xffc28c);
    p.rect(x - 2, y - 9, 5, 2, 0xe79868);
    p.rect(x - 1, y - 9, 3, 2, 0xffd39c);
    p.dot(x + face, y - 9, ink);
    p.rect(x - 2, y - 11, 5, 2, hair);
    p.rect(x - 1, y - 12, 3, 1, hair);
    p.rect(x - 1, y - 11, 2, 1, blend(hair, cream, 0.42));
    p.dot(x - face, y - 9, hair);
    p.rect(bag, y - 10, 1, k === 1 || k === 2 ? 5 : 3, hair);
    if (k === 4) p.rect(bag, y - 10, 1, 2, ice);
  });
}
export function banner(p: Plate, x: number, y: number, h = 21, color = ocean) {
  const r = R(h * 0.22),
    hem = y - R(h * 0.34),
    fold = blend(color, 0x302650, 0.49);
  p.place(y, () => {
    p.shade(x + 3, y, 5, 1, 0.32);
    p.rect(x - 2, y - 3, 5, 4, navy);
    p.rect(x - 2, y - 4, 4, 3, cream);
    p.rect(x - 1, y - h, 1, h - 2, gold);
    p.rect(x, y - h - 3, 1, h, deep);
    p.rect(x - r - 1, y - h, 2 * r + 3, 2, cedar);
    p.rect(x - r - 1, y - h, 2 * r + 3, 1, gold, light);
    p.rect(x - r, y - h + 2, 2 * r + 1, hem - y + h - 2, fold);
    p.rect(x - r, y - h + 3, 2 * r - 1, hem - y + h - 3, color);
    p.rect(x - r + 1, y - h + 3, 1, hem - y + h - 3, blend(color, snow, 0.35));
    for (let j = 0; j < 2; j++) {
      const b = y - h * 0.47 - j * r * 0.57;
      p.line(x - r, b, x, b - r, white);
      p.line(x, b - r, x + r, b, ice);
    }
    p.rect(x - r, hem, 2 * r + 1, 1, sun);
    p.rect(x + r - 1, hem + 1, 2, 2, fold);
    p.rect(x - r, hem + 1, 2, 2, color);
    p.rect(x - 1, y - h - 3, 3, 2, gold, light);
    p.dot(x - 1, y - h - 3, snow);
  });
}
export function streetLife(p: Plate) {
  for (const [x, y, n] of [
    [-23, -32, 3],
    [-25, 26, 2],
    [24, -26, 3],
    [21, 28, 3],
    [5, -102, 3],
    [-6, -180, 2],
    [-7, 108, 3],
    [-16, -446, 2],
    [11, -440, 2],
    [-263, -51, 2],
    [-273, -99, 3],
    [-230, -127, 2],
    [-446, 199, 3],
    [-470, 174, 2],
    [-424, -22, 2],
    [-461, -63, 2],
    [-200, -357, 3],
    [133, 452, 2],
    [199, 452, 3],
    [402, 452, 2],
    [152, 195, 2],
    [235, 185, 3],
    [394, 41, 3],
    [416, 38, 2],
    [339, -196, 2],
    [477, -179, 3],
    [235, -379, 2],
    [162, -368, 2],
    [469, -431, 2],
    [537, -380, 2],
    [-236, 463, 2],
    [-300, 433, 3],
    [-164, 9, 3],
    [-116, 9, 2],
  ]) {
    const [a, b] = at(x, y);
    for (let j = 0; j < n; j++) human(p, a + j * 6, b + (j % 2) * 2, Math.abs(x + j) % 6);
  }
  for (const [x, y, t] of [
    [0, -626, 2],
    [0, -669, 0],
    [0, -703, 1],
  ])
    car(p, ...at(x + (t === 1 ? 4 : -4), y), true, t);
}
