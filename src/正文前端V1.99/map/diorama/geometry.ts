// World units are survey cells. Y is height above the road, Z increases toward the main gate.
export type Point = [x: number, y: number, z: number];
export type Paint = number;
export const enum Surface {
  Wall,
  Glass,
  Lamp,
  Lawn,
  Roof,
  Canal,
  Sea,
  Path,
  Stone,
  Pool,
  Plan,
  Flag,
  Sand,
  Track,
  Bronze,
  Whale,
  Gull,
}
export const color = {
  ivory: 0xfff4d9,
  white: 0xf8fcff,
  alabaster: 0xe2edfa,
  silver: 0x9fbfdb,
  zinc: 0x748bb2,
  arch: 0x4d78ae,
  deep: 0x152962,
  ink: 0x173972,
  roof: 0x2364ba,
  azure: 0x317abc,
  surf: 0x55d9ef,
  window: 0x2f85bc,
  pool: 0x48e0ed,
  wave: 0xa5fbf6,
  gold: 0xffb84f,
  light: 0xffe99e,
  orange: 0xff803b,
  red: 0xec493e,
  coral: 0xff6371,
  rose: 0xffa7ba,
  bark: 0x743e3e,
  pine: 0x127278,
  green: 0x24b27b,
  leaf: 0x8bd566,
  lime: 0xc0ed72,
  lilac: 0xb8a8fb,
  purple: 0x7651aa,
};
const TAU = Math.PI * 2;
export const arc = (x: number, y: number, z: number, rx: number, rz: number, t: number): Point => [
  x + Math.cos(t) * rx,
  y,
  z + Math.sin(t) * rz,
];
export function mix(a: Point, b: Point, t: number): Point {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
export function randomStream(seed: number) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export type MeshPart = { positions: Float32Array; paints: Uint8Array; indices: Uint32Array; bounds: Bounds[] };
type Bounds = {
  owner: number;
  first: number;
  last: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
};
export class Kit {
  private points: number[] = [];
  private paints: number[] = [];
  private triangles: number[] = [];
  private bounds: Bounds[] = [];
  private owner = 0;
  private treeColumn = -1;
  plant(col: number, row: number, draw: () => void) {
    this.treeColumn = col;
    this.owner = row;
    draw();
    this.treeColumn = -1;
    this.owner = 0;
  }
  part(owner: number, draw: () => void) {
    this.owner = owner;
    const first = this.triangles.length,
      start = this.points.length;
    draw();
    this.owner = 0;
    if (this.triangles.length === first) return;
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity,
      top = 0;
    for (let i = start; i < this.points.length; i += 3) {
      minX = Math.min(minX, this.points[i]);
      maxX = Math.max(maxX, this.points[i]);
      minZ = Math.min(minZ, this.points[i + 2]);
      maxZ = Math.max(maxZ, this.points[i + 2]);
      top = Math.max(top, this.points[i + 1]);
    }
    this.bounds.push({ owner, first, last: this.triangles.length, minX, maxX, minZ, maxZ, top });
  }
  finish(): MeshPart {
    return {
      positions: Float32Array.from(this.points),
      paints: Uint8Array.from(this.paints),
      indices: Uint32Array.from(this.triangles),
      bounds: this.bounds,
    };
  }
  private vertex(p: Point, c: Paint, k: Surface) {
    this.points.push(p[0], p[1], p[2]);
    // Tree vertices share their planting square, including leaves that cross its edge.
    this.paints.push(c >> 16, (c >> 8) & 255, c & 255, this.treeColumn < 0 ? k : 32 + this.treeColumn, this.owner);
  }
  tri(a: Point, b: Point, c: Point, paint: Paint, kind = Surface.Wall) {
    const i = this.points.length / 3;
    this.vertex(a, paint, kind);
    this.vertex(b, paint, kind);
    this.vertex(c, paint, kind);
    this.triangles.push(i, i + 1, i + 2);
  }
  quad(a: Point, b: Point, c: Point, d: Point, paint: Paint, kind = Surface.Wall) {
    const i = this.points.length / 3;
    this.vertex(a, paint, kind);
    this.vertex(b, paint, kind);
    this.vertex(c, paint, kind);
    this.vertex(d, paint, kind);
    this.triangles.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  flat(x: number, z: number, w: number, d: number, y: number, paint: Paint, kind = Surface.Wall) {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - d / 2,
      e = z + d / 2;
    this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e], paint, kind);
  }
  box(x: number, z: number, w: number, d: number, y: number, h: number, paint: Paint, kind = Surface.Wall) {
    this.prism(x, z, w, d, y, h, w, d, paint, kind);
  }
  prism(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    h: number,
    tw: number,
    td: number,
    paint: Paint,
    kind = Surface.Wall,
  ) {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - d / 2,
      e = z + d / 2;
    const A = x - tw / 2,
      B = x + tw / 2,
      C = z - td / 2,
      E = z + td / 2,
      Y = y + h;
    if (tw && td) this.flat(x, z, tw, td, Y, paint, kind);
    this.quad([a, y, e], [b, y, e], [B, Y, E], [A, Y, E], paint, kind);
    this.quad([b, y, c], [a, y, c], [A, Y, C], [B, Y, C], paint, kind);
    this.quad([a, y, c], [a, y, e], [A, Y, E], [A, Y, C], paint, kind);
    this.quad([b, y, e], [b, y, c], [B, Y, C], [B, Y, E], paint, kind);
  }
  round(
    x: number,
    z: number,
    r: number,
    y: number,
    h: number,
    paint: Paint,
    kind = Surface.Wall,
    n = 12,
    top = r,
    aspect = 1,
    angle = 0,
  ) {
    for (let i = 0; i < n; i++) {
      const t = angle + (TAU * i) / n,
        s = angle + (TAU * (i + 1)) / n;
      const a = arc(x, y, z, r, r * aspect, t),
        b = arc(x, y, z, r, r * aspect, s);
      const c = arc(x, y + h, z, top, top * aspect, s),
        d = arc(x, y + h, z, top, top * aspect, t);
      if (h > 0) {
        if (!top) this.tri(a, b, c, paint, kind);
        else this.quad(a, b, c, d, paint, kind);
      }
      if (top) this.tri(d, c, [x, y + h, z], paint, kind);
    }
  }
  ring(
    x: number,
    z: number,
    rx: number,
    rz: number,
    y: number,
    width: number,
    paint: Paint,
    kind = Surface.Wall,
    n = 32,
    t0 = 0,
    t1 = TAU,
  ) {
    for (let i = 0; i < n; i++) {
      const a = t0 + ((t1 - t0) * i) / n,
        b = t0 + ((t1 - t0) * (i + 1)) / n;
      this.quad(
        arc(x, y, z, rx, rz, a),
        arc(x, y, z, rx, rz, b),
        arc(x, y, z, rx - width, rz - width, b),
        arc(x, y, z, rx - width, rz - width, a),
        paint,
        kind,
      );
    }
  }
  dome(
    x: number,
    z: number,
    rx: number,
    rz: number,
    y: number,
    h: number,
    paint: Paint,
    kind = Surface.Wall,
    n = 16,
    levels = 5,
  ) {
    for (let j = 0; j < levels; j++) {
      const a = (j * Math.PI * 0.5) / levels,
        b = ((j + 1) * Math.PI * 0.5) / levels;
      for (let i = 0; i < n; i++) {
        const t = (i * TAU) / n,
          u = ((i + 1) * TAU) / n;
        const at = (e: number, s: number) => arc(x, y + Math.sin(e) * h, z, rx * Math.cos(e), rz * Math.cos(e), s);
        if (j === levels - 1) this.tri(at(a, t), at(a, u), [x, y + h, z], paint, kind);
        else this.quad(at(a, t), at(a, u), at(b, u), at(b, t), paint, kind);
      }
    }
  }
  // A square-section beam between arbitrary points, used for rafters, trusses and railings.
  beam(a: Point, b: Point, width: number, paint: Paint, kind = Surface.Wall) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      L = Math.hypot(dx, dy, dz),
      xz = Math.hypot(dx, dz);
    if (L < 0.00001) return;
    const ux = xz ? -dz / xz : 1,
      uz = xz ? dx / xz : 0,
      vx = (dy * uz) / L,
      vy = (dz * ux - dx * uz) / L,
      vz = (-dy * ux) / L;
    const corner = (p: Point, i: number): Point => {
      const w = width * 0.5,
        k = i % 4 === 0 || i % 4 === 3 ? w : -w,
        j = i % 4 < 2 ? w : -w;
      return [p[0] + ux * k + vx * j, p[1] + vy * j, p[2] + uz * k + vz * j];
    };
    for (let i = 0; i < 4; i++) this.quad(corner(a, i), corner(a, i + 1), corner(b, i + 1), corner(b, i), paint, kind);
  }
}

// Orthographic rays project each facade into the ground plane. The topmost
// covered triangle owns the tap, even if the tower hides another footprint.
export function hitModel(data: MeshPart, x: number, z: number, dx: number, dz: number, above = 0) {
  const p = data.positions,
    index = data.indices;
  let height = above,
    owner = 0;
  for (const box of data.bounds) {
    if (
      box.top < height ||
      x < box.minX - Math.max(0, dx * box.top) ||
      x > box.maxX - Math.min(0, dx * box.top) ||
      z < box.minZ - Math.max(0, dz * box.top) ||
      z > box.maxZ - Math.min(0, dz * box.top)
    )
      continue;
    for (let i = box.first; i < box.last; i += 3) {
      const a = index[i] * 3,
        b = index[i + 1] * 3,
        c = index[i + 2] * 3;
      const ya = p[a + 1],
        yb = p[b + 1],
        yc = p[c + 1];
      if (ya < height && yb < height && yc < height) continue;
      const ax = p[a] - dx * ya,
        az = p[a + 2] - dz * ya;
      const bx = p[b] - dx * yb - ax,
        bz = p[b + 2] - dz * yb - az,
        cx = p[c] - dx * yc - ax,
        cz = p[c + 2] - dz * yc - az;
      const det = bx * cz - cx * bz;
      if (Math.abs(det) < 0.0000001) continue;
      const u = ((x - ax) * cz - (z - az) * cx) / det;
      if (u < 0 || u > 1) continue;
      const v = (bx * (z - az) - bz * (x - ax)) / det;
      if (v < 0 || u + v > 1) continue;
      const y = ya + (yb - ya) * u + (yc - ya) * v;
      if (y > height) {
        height = y;
        owner = box.owner;
      }
    }
  }
  return { owner, height };
}
