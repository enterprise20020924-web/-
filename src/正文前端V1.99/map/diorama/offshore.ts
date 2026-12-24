import { Kit, Surface as S, color, type Point } from './geometry';

// Longitudinal stations of the resident white whale: X, cross-section half-width,
// half-height and spine. The caudal peduncle blends directly into the flukes.
const body = [
  [-3.73, 0.18, 0.071, 0.062],
  [-3.35, 0.236, 0.218, 0.037],
  [-2.86, 0.296, 0.296, 0.058],
  [-2.11, 0.414, 0.444, 0.112],
  [-1.47, 0.548, 0.548, 0.147],
  [-0.7, 0.699, 0.632, 0.139],
  [0.14, 0.82, 0.719, 0.091],
  [1, 0.881, 0.771, 0.079],
  [1.62, 0.93, 0.771, 0.089],
  [2.16, 0.942, 0.637, 0.083],
  [2.65, 0.879, 0.51, 0.067],
  [3.07, 0.731, 0.446, 0.044],
  [3.47, 0.514, 0.321, 0.049],
  [3.73, 0.192, 0.161, 0.044],
  [3.79, 0.026, 0.061, 0.041],
];
function whale(g: Kit) {
  const N = 16;
  const at = (i: number, j: number): Point => {
    const [x, width, height, spine] = body[i],
      a = (j * Math.PI * 2) / N;
    return [x, spine + Math.cos(a) * height, Math.sin(a) * width];
  };
  for (let i = 0; i < body.length - 1; i++)
    for (let j = 0; j < N; j++) {
      const depth = Math.min(j, N - 1 - j);
      const paint = depth < 2 ? 0xf8fbff : depth < 4 ? 0xd6f3ff : depth < 5 ? 0x80bddd : 0x528bcd;
      g.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), paint, S.Whale);
    }
  for (const d of [-1, 1]) {
    const tail: Point[] = [
      [-3.2, 0, 0],
      [-3.44, 0.13, 0.92 * d],
      [-3.95, 0.24, 1.62 * d],
      [-4.48, 0.29, 1.95 * d],
      [-4.19, 0.1, 1.18 * d],
      [-4.37, 0.02, 0.42 * d],
      [-4.09, 0.084, 0],
    ];
    const fin: Point[] = [
      [1.43, 0.116, 0.829 * d],
      [0.91, 0.123, 1.253 * d],
      [0.14, 0.121, 1.873 * d],
      [-0.67, 0.167, 2.19 * d],
      [-0.37, 0.104, 1.654 * d],
      [0.06, 0.095, 1 * d],
      [0.38, 0.075, 0.79 * d],
    ];
    const lobe = (rim: Point[], middle: Point) => {
      for (let j = 0; j < rim.length; j++) {
        const a = rim[j],
          b = rim[(j + 1) % rim.length];
        g.tri(a, b, middle, j < 3 ? color.white : 0x89d8fc, S.Whale);
        g.tri(a, b, [middle[0], middle[1] - 0.198, middle[2]], 0x63adf7, S.Whale);
      }
    };
    lobe(tail, [-3.871, 0.253, 0.69 * d]);
    lobe(fin, [0.45, 0.211, 1.42 * d]);
    const p: Point = [2.176, 0.242, 0.913 * d];
    for (let i = 0; i < 9; i++) {
      const rim = (a: number): Point => [
        p[0] + 0.092 * Math.sin(a),
        p[1] + 0.069 * Math.cos(a),
        p[2] - 0.024 * d * Math.cos(a),
      ];
      g.tri(p, rim((i * 2 * Math.PI) / 9), rim(((i + 1) * 2 * Math.PI) / 9), color.deep, S.Whale);
    }
    g.tri([-1.48, 0.594, 0], [-1.07, 1.042, 0], [-0.58, 0.653, 0.099 * d], 0x98dffa, S.Whale);
    g.tri([-1.07, 1.042, 0], [-1.23, 0.666, 0.035 * d], [-1.56, 0.68, 0], 0xacedff, S.Whale);
  }
  g.tri([-1.48, 0.594, 0], [-1.56, 0.68, 0], [-1.07, 1.042, 0], 0xa2cef9, S.Whale);
}
function gull(g: Kit) {
  const head: Point = [0.382, 0.055, 0],
    back: Point = [-0.27, 0.03, 0],
    stern: Point = [-0.271, -0.05, 0];
  for (const s of [-1, 1]) {
    const rib: Point = [0, 0.032, 0.097 * s];
    g.tri(head, back, rib, color.white, S.Gull);
    g.tri([-0.48, 0.06, 0.136 * s], [-0.39, 0.048, 0], rib, color.white, S.Gull);
    g.tri(head, rib, stern, 0xabc8ea, S.Gull);
    g.quad([0.175, 0.04, 0], [0.23, 0.189, 0.5 * s], [0.005, 0.132, 0.611 * s], [-0.234, 0.062, 0], 0xf9ffff, S.Gull);
    g.quad(
      [0.23, 0.189, 0.5 * s],
      [-0.022, 0.089, 0.911 * s],
      [-0.143, 0.085, 0.865 * s],
      [0.005, 0.132, 0.611 * s],
      0xe4f8ff,
      S.Gull,
    );
    g.tri([-0.022, 0.089, 0.911 * s], [-0.365, -0.021, 1.136 * s], [-0.143, 0.085, 0.865 * s], 0x4e70a8, S.Gull);
    g.tri(head, [0.519, 0.011, 0], [0.307, 0.036, 0.045 * s], color.gold, S.Gull);
  }
}
export function offshore() {
  const g = new Kit();
  whale(g);
  for (let i = 0; i < 5; i++) g.part(i + 1, () => gull(g));
  return g.finish();
}
