import survey from '../campus-build-survey.json' with { type: 'json' };
import { GRID_COLS as cols, GRID_ROWS as rows, cellAt } from '../campus-build-grid';
import { Kit, Surface as S, color as c, randomStream, type Point } from './geometry';

const at = (x: number, z: number) => survey.terrain[z]?.[x] ?? '.';
const tree = (g: Kit, x: number, z: number, h: number, r: number, autumn = false) => {
  g.round(x, z, r * 0.128, 0.033, h * 0.621, c.bark, S.Wall, 5, r * 0.079);
  const dark = autumn ? 0xed749b : 0x198472,
    light = autumn ? 0xffbacd : 0x87cb63;
  g.round(x, z, r * 0.65, h * 0.33, h * 0.27, dark, S.Wall, 7, r);
  g.round(x, z, r, h * 0.6, h * 0.21, autumn ? c.rose : c.green, S.Wall, 7, r * 0.76);
  g.round(x, z, r * 0.76, h * 0.81, h * 0.19, light, S.Wall, 7, r * 0.31);
};
function fir(g: Kit, x: number, z: number, h: number, start: number, v: number) {
  const a = v > 0.46 ? c.green : 0x149487;
  g.round(x, z, 0.085, start, 0.63, c.bark, S.Wall, 5);
  g.round(x, z, h * 0.29, start + 0.28, h * 0.51, c.pine, S.Wall, 6, 0.03);
  g.round(x, z, h * 0.246, start + h * 0.41, h * 0.5, a, S.Wall, 6, 0.038);
  g.round(x, z, h * 0.185, start + h * 0.61, h * 0.39, v > 0.55 ? 0x88cd69 : 0x50b77d, S.Wall, 6, 0);
}

const paints: Record<string, number> = {
  g: 0x88ce79,
  a: 0xd5dddf,
  b: 0xe0dfdf,
  c: 0x9db9ca,
  h: 0x63aa67,
  p: 0xbe8452,
  r: 0xffebbc,
  s: 0xffdb93,
  w: 0x32d9da,
};
export function terrain() {
  const g = new Kit(),
    random = randomStream(575903);
  for (let z = 0; z < rows; z++)
    for (let x = 0; x < cols; x++) {
      const tile = at(x, z);
      if (tile === '.') continue;
      const X = x + 0.5,
        Z = z + 0.5,
        owned = cellAt(x, z).kind === 'building';
      const land = tile === 'g' && !owned,
        water = tile === 'w';
      const type = water ? S.Canal : land ? S.Lawn : tile === 'r' ? S.Path : tile === 's' ? S.Sand : S.Stone;
      const paint = owned ? 0xd3dee6 : paints[tile];
      g.flat(X, Z, 1, 1, water ? -0.177 : 0.034, paint, type);
      for (let i = 0; i < 4; i++) {
        const dx = [1, 0, -1, 0][i],
          dz = [0, 1, 0, -1][i],
          neighbor = at(x + dx, z + dz);
        if (neighbor !== '.' && neighbor !== 'w') continue;
        if (water) continue;
        const u = X + dx * 0.5,
          v = Z + dz * 0.5,
          a: Point = [u - dz * 0.5, 0.034, v + dx * 0.5],
          b: Point = [u + dz * 0.5, 0.034, v - dx * 0.5];
        if (neighbor === 'w') {
          g.quad(a, b, [b[0], -0.21, b[2]], [a[0], -0.21, a[2]], c.arch, S.Stone);
          if (tile !== 'b') g.box(u, v, dx ? 0.104 : 1.007, dx ? 1.007 : 0.104, 0.04, 0.105, c.ivory);
          continue;
        }
        if (tile === 'p' || tile === 'b') {
          g.quad(a, b, [b[0], -0.136, b[2]], [a[0], -0.136, a[2]], c.bark);
          g.round(u, v, 0.089, -0.98, 1.26, tile === 'p' ? c.bark : c.ink, S.Wall, 6);
          if (tile === 'b' && dx) {
            g.box(u, v, 0.048, 1, 0.232, 0.046, c.silver);
            g.round(u, v, 0.083, 0.29, 0.105, c.light, S.Lamp, 6);
          }
          continue;
        }
        const beach = tile === 's';
        const ap: Point = [a[0] + dx * (beach ? 0.76 : 0.23), -0.62, a[2] + dz * (beach ? 0.76 : 0.23)];
        const bp: Point = [b[0] + dx * (beach ? 0.76 : 0.23), -0.62, b[2] + dz * (beach ? 0.76 : 0.23)];
        g.quad(a, b, bp, ap, beach ? 0xf0b36e : 0x6791bb, S.Stone);
        if (beach) continue;
        g.box(u, v, dx ? 0.158 : 1.013, dx ? 1.013 : 0.158, 0.012, 0.158, c.white);
        if ((x + z) % 3 === 0) {
          g.box(u, v, 0.225, 0.225, -0.61, 0.86, c.silver);
          g.box(u, v, 0.236, 0.236, 0.25, 0.065, c.light, S.Lamp);
        }
      }
      if (owned) continue;
      if (tile === 'p') {
        for (let i = 0; i < 4; i++) g.flat(X, Z - 0.36 + i * 0.244, 0.99, 0.035, 0.048, c.bark);
      } else if (tile === 'c') {
        g.box(X, Z, 0.964, 0.96, 0.034, 0.151, c.silver);
        if (z < 7 || x < 3 || x > 48) {
          const alongX = z < 7 && x > 4 && x < 47;
          g.box(X, Z, alongX ? 1 : 0.27, alongX ? 0.29 : 1, 0.185, 0.435, c.alabaster);
          g.box(X, Z, alongX ? 1 : 0.38, alongX ? 0.38 : 1, 0.62, 0.076, c.arch);
          if ((x + 2 * z) % 5 === 0) {
            g.box(X, Z, 0.56, 0.56, 0.16, 0.813, c.white);
            g.prism(X, Z, 0.705, 0.71, 0.973, 0.25, 0.27, 0.34, c.roof, S.Roof);
            g.box(X, Z, 0.235, 0.236, 1.21, 0.137, c.light, S.Lamp);
          }
        }
      } else if (tile === 'h') {
        const height = 0.22 + Math.max(0, 1 - Math.hypot((x - 11) * 0.109, (z - 4) * 0.18)) * (1.31 + random() * 1.54);
        g.prism(X, Z, 1.2, 1.2, 0.031, height, 0.79, 0.76, random() > 0.6 ? 0x4b9077 : 0x538696, S.Stone);
        if (random() > 0.18) fir(g, X + 0.21 * (random() - 0.5), Z, 1.34 + random() * 1.48, height, random());
      } else if (land) {
        // A few planted borders break up the meadow without concealing the plan grid.
        const edge = at(x - 1, z) !== 'g' || at(x + 1, z) !== 'g' || at(x, z - 1) !== 'g' || at(x, z + 1) !== 'g';
        if ((edge && random() > 0.57) || (!edge && random() > 0.88)) {
          const posX = X + 0.42 * (random() - 0.5),
            posZ = Z + 0.42 * (random() - 0.5),
            s = 0.65 + random() * 0.44;
          const blossom = (x >= 30 && x < 42 && z >= 14 && z < 27) || random() > 0.911;
          g.plant(x, z, () => {
            tree(g, posX, posZ, 1.15 * s, 0.473 * s, blossom);
            if (random() > 0.65) tree(g, posX + 0.33, posZ - 0.27, 0.689 * s, 0.29 * s, blossom);
          });
        }
      } else if (tile === 'b' && z < 35 && at(x, z + 1) === 'w') {
        g.box(X, z + 0.98, 1, 0.076, 0.22, 0.065, c.roof);
        g.box(x + 0.067, z + 0.98, 0.11, 0.11, 0.038, 0.36, c.white);
      } else if (tile === 'r' && (x + z) % 3 === 0) {
        const dx = at(x + 1, z) === 'g' ? 1 : at(x - 1, z) === 'g' ? -1 : 0;
        if (dx !== 0) {
          g.round(X + dx * 0.415, Z, 0.035, 0.04, 0.854, c.ink, S.Wall, 5);
          g.round(X + dx * 0.415, Z, 0.103, 0.895, 0.193, c.light, S.Lamp, 6, 0.118);
          g.round(X + dx * 0.415, Z, 0.145, 1.09, 0.096, c.arch, S.Roof, 6, 0.029);
        }
      }
    }
  return g.finish();
}

function sailboat(g: Kit, x: number, z: number, k: number, angle: number, n: number) {
  const to = (l: number, y: number, w: number): Point => [
    x + k * (l * Math.cos(angle) + w * Math.sin(angle)),
    -0.604 + k * y,
    z + k * (l * Math.sin(angle) - w * Math.cos(angle)),
  ];
  for (const s of [-1, 1]) {
    g.quad(to(-0.68, 0.02, 0), to(0.69, 0.02, 0), to(0.71, 0.25, 0.28 * s), to(-0.8, 0.25, 0.28 * s), c.white);
    g.quad(to(-0.8, 0.25, 0), to(-0.8, 0.25, 0.28 * s), to(0.71, 0.25, 0.28 * s), to(0.71, 0.25, 0), c.ivory);
    g.tri(to(0.71, 0.25, 0.28 * s), to(1.12, 0.16, 0), to(0.71, 0.25, 0), c.white);
    g.tri(to(0.71, 0.25, 0.28 * s), to(1.12, 0.16, 0), to(0.69, 0.018, 0), c.arch);
    g.tri(to(-0.68, 0.031, 0.216 * s), to(-2.56, 0.026, 0.713 * s), to(-1.19, 0.033, 0.452 * s), 0x91eef9);
  }
  g.beam(to(-0.01, 0.18, 0), to(-0.01, 1.95, 0), 0.046 * k, c.ink);
  g.tri(to(-0.079, 1.89, 0), to(-0.08, 0.48, 0), to(-0.929, 0.49, 0.29), c.white);
  g.tri(to(0.063, 1.57, -0.04), to(0.07, 0.36, 0), to(0.76, 0.389, -0.2), n % 2 ? c.orange : c.surf);
  g.tri(to(0.02, 1.93, 0), to(0.01, 1.715, 0), to(-0.45, 1.876, 0), c.red);
}
export function crossing() {
  const g = new Kit();
  for (const [x, z, k, a, i] of [
    [-0.2, 40, 1.5, -0.12, 0],
    [3.5, 43, 1.13, 0.16, 1],
    [48, 44, 0.92, -2.95, 2],
    [50, 41, 1.27, -2.45, 3],
    [26, -2, 0.85, 0.11, 4],
    [57, 25, 1.52, 1.73, 5],
    [-6, 20, 1.25, 0.62, 6],
  ])
    sailboat(g, x, z, k, a, i);
  return g.finish();
}
