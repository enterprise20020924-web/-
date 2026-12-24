import type { Intro3DRuntime } from '../map/shared-three-loader';
import type { TrainingEmblem } from './catalog';

const tau = Math.PI * 2;
export function celestialSphere(rt: Intro3DRuntime, segments: number, bands: number) {
  const g = new rt.PlaneGeometry(1, 1, segments, bands);
  const { position, uv } = g.attributes;
  const point = new rt.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.setFromSphericalCoords(1, (1 - uv.getY(i)) * Math.PI, uv.getX(i) * tau);
    position.setXYZ(i, point.x, point.y, point.z);
  }
  g.setAttribute('normal', position);
  // The visible cap of an opaque sphere fits entirely in its eye-facing hemisphere.
  g.setDrawRange(0, segments * bands * 3);
  return g;
}

export function celestialInstrument(rt: Intro3DRuntime, kind: TrainingEmblem) {
  const positions: number[] = [],
    parts: number[] = [],
    bevels: number[] = [],
    indices: number[] = [];
  function point(x: number, y: number, z: number, part: number, bevel: number) {
    positions.push(x, y, z);
    parts.push(part);
    bevels.push(bevel);
  }
  // A raised centre rib catches light independently of the two bevels on either side.
  function band(
    part: number,
    radius: number,
    halfWidth: number,
    tilt: number,
    roll: number,
    sweep = tau,
    phase = 0,
    cx = 0,
    cy = 0,
    taper = false,
  ) {
    const start = parts.length,
      steps = Math.ceil((48 * sweep) / tau);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        a = phase + t * sweep;
      const w = halfWidth * (taper ? 0.035 + 0.965 * Math.sin(Math.PI * t) ** 0.8 : 1);
      for (const side of [-1, 0, 1]) {
        const r = radius + side * w,
          lift = side === 0 ? w * 0.64 : 0;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a) * Math.cos(tilt) - lift * Math.sin(tilt);
        point(
          x * Math.cos(roll) - y * Math.sin(roll),
          x * Math.sin(roll) + y * Math.cos(roll),
          r * Math.sin(a) * Math.sin(tilt) + lift * Math.cos(tilt),
          part,
          side,
        );
      }
      if (i < steps) {
        const k = start + i * 3;
        indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5);
      }
    }
  }
  if (kind === 'luna') {
    band(0, 0.8, 0.01, 0.83, -0.42);
    band(1, 0.83, 0.079, 0.42, -0.64, Math.PI * 1.4, Math.PI * 0.42, 0, 0, true);
    band(2, 0.93, 0.012, 1.08, 0.47);
    band(2, 0.88, 0.01, -0.98, -0.67);
    for (let i = 0; i < 4; i++) {
      const k = parts.length,
        a = (i * tau) / 4;
      point(0.72, 0.48, 0.22, 2, 0);
      point(0.72 + 0.082 * Math.cos(a), 0.48 + 0.082 * Math.sin(a), 0.19, 2, 1);
      point(0.72 + 0.03 * Math.cos(a + 0.78), 0.48 + 0.03 * Math.sin(a + 0.78), 0.19, 2, -1);
      point(0.72 + 0.082 * Math.cos(a + Math.PI / 2), 0.48 + 0.082 * Math.sin(a + Math.PI / 2), 0.19, 2, 1);
      indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  } else if (kind === 'terra') {
    band(1, 0.83, 0.032, 0.69, 1.17);
    band(2, 0.91, 0.018, 1.08, -0.44);
    // The satellite rides the same inclined ellipse as the ecliptic band.
    const base = parts.length;
    for (let j = 0; j <= 6; j++) {
      const lat = (Math.PI * j) / 6;
      for (let i = 0; i <= 12; i++) {
        const lon = (tau * i) / 12;
        point(
          0.094 * Math.sin(lat) * Math.cos(lon),
          0.094 * Math.cos(lat),
          0.094 * Math.sin(lat) * Math.sin(lon),
          3,
          0,
        );
        if (j < 6 && i < 12) {
          const k = base + j * 13 + i;
          indices.push(k, k + 1, k + 13, k + 1, k + 14, k + 13);
        }
      }
    }
  } else {
    band(1, 0.81, 0.01, 0.24, 0.12);
    for (let i = 0; i < 12; i++) {
      const k = parts.length,
        a = (tau * i) / 12;
      const tip = i % 3 === 0 ? 1.0 : i % 2 === 0 ? 0.92 : 0.87;
      point(0.74 * Math.cos(a - 0.058), 0.74 * Math.sin(a - 0.058), 0, 1, -1);
      point(tip * Math.cos(a), tip * Math.sin(a), -0.038, 1, 1);
      point(0.74 * Math.cos(a + 0.058), 0.74 * Math.sin(a + 0.058), 0, 1, -1);
      point(0.78 * Math.cos(a), 0.78 * Math.sin(a), 0.078, 1, 0);
      indices.push(k, k + 1, k + 3, k + 3, k + 1, k + 2);
    }
    band(2, 0.29, 0.028, 0.87, -0.77, Math.PI * 1.7, -0.83, 0, 0.63, true);
    band(2, 0.27, 0.019, -0.94, 2.06, Math.PI * 1.65, -0.73, 0, 0.67, true);
    band(2, 0.19, 0.01, 0.69, 2.24, Math.PI * 1.56, -0.4, 0, 0.65, true);
  }
  const geometry = new rt.BufferGeometry();
  geometry.setAttribute('position', new rt.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aPart', new rt.Float32BufferAttribute(parts, 1));
  geometry.setAttribute('aBevel', new rt.Float32BufferAttribute(bevels, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function engravedWheels(rt: Intro3DRuntime, radii: readonly number[], metal: boolean) {
  const pos: number[] = [],
    wheel: number[] = [],
    detail: number[] = [];
  radii.forEach((radius, index) => {
    function vertex(a: number, r: number, depth: number, light: number) {
      pos.push(Math.cos(a) * r, Math.sin(a) * r, depth);
      wheel.push(index);
      detail.push(light);
    }
    function line(a: number, r: number, b: number, s: number, light: number) {
      vertex(a, r, 0, light);
      vertex(b, s, 0, light);
    }
    const width = radius * [0.097, 0.066, 0.082, 0.036][index];
    const count = metal ? 112 : 192;
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        b = (tau * (i + 1)) / count;
      if (metal) {
        // Two sloping shoulders, an inlaid face and a return lip give the edge-on rings thickness.
        const profile = wheelProfile;
        for (let j = 1; j < profile.length; j++) {
          const [left, front] = profile[j - 1],
            [right, back] = profile[j];
          const r0 = radius - (1 - left) * width,
            r1 = radius - (1 - right) * width;
          vertex(a, r0, front * width, left);
          vertex(a, r1, back * width, right);
          vertex(b, r1, back * width, right);
          vertex(a, r0, front * width, left);
          vertex(b, r1, back * width, right);
          vertex(b, r0, front * width, left);
        }
      } else {
        line(a, radius + width * 0.09, b, radius + width * 0.09, 0.98);
        line(a, radius - width * 1.1, b, radius - width * 1.1, 0.72);
        if (i % 8 < 6) line(a, radius + width * 0.24, b, radius + width * 0.24, 0.58);
        const tick = i % 8 === 0;
        line(a, radius - width * 1.13, a, radius - width * (tick ? 1.85 : 1.34), tick ? 0.98 : 0.5);
        if (tick) {
          line(a - 0.025, radius - width * 1.2, a, radius - width * 1.97, -0.9);
          line(a, radius - width * 1.97, a + 0.025, radius - width * 1.2, -0.9);
        }
      }
    }
  });
  const g = new rt.BufferGeometry();
  g.setAttribute('position', new rt.Float32BufferAttribute(pos, 3));
  g.setAttribute('aWheel', new rt.Float32BufferAttribute(wheel, 1));
  g.setAttribute('aDetail', new rt.Float32BufferAttribute(detail, 1));
  if (metal) g.computeVertexNormals();
  return g;
}

const wheelProfile: readonly (readonly [number, number])[] = [
  [0, -0.15],
  [0.018, 0.09],
  [0.12, 0.19],
  [0.21, 0.1],
  [0.81, 0.1],
  [0.91, 0.22],
  [0.988, 0.12],
  [1, -0.16],
];

// A periodic RGB noise tile supplies independent six-octave fields for surface relief and gas flow.
// Keeping the octaves in the tile bounds the pixel cost of the three successive domain warps.
export function weatherTexture(rt: Intro3DRuntime, doc: Document) {
  const canvas = doc.createElement('canvas');
  const size = 256,
    stride = size + 2;
  canvas.width = canvas.height = stride;
  const ctx = canvas.getContext('2d')!;
  const pixels = ctx.createImageData(stride, stride),
    sum = new Float32Array(size * size * 3);
  const noise = new Uint8Array(128 * 128 * 3);
  let seed = 0x95f6ad;
  for (let i = 0; i < noise.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    noise[i] = seed & 255;
  }
  let gain = 0.51;
  for (let freq = 4; freq <= 128; freq *= 2) {
    const mask = freq - 1;
    for (let y = 0; y < size; y++) {
      const fy = (y * freq) / size,
        iy = Math.floor(fy),
        dy = fy - iy,
        wy = dy * dy * (3 - 2 * dy);
      const row = (iy & mask) * freq,
        row2 = ((iy + 1) & mask) * freq;
      for (let x = 0; x < size; x++) {
        const fx = (x * freq) / size,
          ix = Math.floor(fx),
          dx = fx - ix,
          wx = dx * dx * (3 - 2 * dx);
        const left = ix & mask,
          right = (ix + 1) & mask,
          dst = (y * size + x) * 3;
        for (let c = 0; c < 3; c++) {
          const a = noise[(row + left) * 3 + c],
            b = noise[(row2 + left) * 3 + c];
          const top = a + (noise[(row + right) * 3 + c] - a) * wx,
            bottom = b + (noise[(row2 + right) * 3 + c] - b) * wx;
          sum[dst + c] += gain * (top + (bottom - top) * wy);
        }
      }
    }
    gain *= 0.5;
  }
  // The one-pixel gutter repeats each side of the noise tile for bilinear filtering.
  for (let y = 0; y < stride; y++)
    for (let x = 0; x < stride; x++) {
      const src = (((y - 1 + size) % size) * size + ((x - 1 + size) % size)) * 3,
        dst = (y * stride + x) * 4;
      for (let c = 0; c < 3; c++) pixels.data[dst + c] = (sum[src + c] - 128) * 1.55 + 128;
      pixels.data[dst + 3] = 255;
    }
  ctx.putImageData(pixels, 0, 0);
  return new rt.CanvasTexture(canvas);
}

// Coordinates run east from Greenwich and north from the equator.
const continents = [
  'M-17 15 -16 22 -12 27 -10 30 -9 33 -5 36 1 36 9 37 12 33 19 30 23 32 30 31 33 28 35 22 38 18 42 12 51 12 49 6 43 -2 40 -5 40 -11 37 -17 35 -20 35 -25 31 -30 27 -34 20 -35 17 -30 14 -22 12 -17 13 -12 9 -5 9 2 5 5 1 5 -4 4 -8 5 -13 8Z',
  'M-10 36 -9 43 -2 44 -5 48 1 49 4 52 9 54 9 58 13 55 16 54 22 56 24 60 20 64 17 69 12 61 7 58 5 61 8 64 14 68 19 71 29 71 40 67 45 69 54 68 63 70 69 73 75 73 80 75 91 77 104 77 112 74 125 73 131 71 142 73 151 71 161 69 172 70 182 66 190 65 181 62 171 60 164 57 159 50 156 51 157 57 149 60 143 59 139 54 140 48 135 44 131 43 129 40 130 36 127 34 125 38 124 40 121 38 122 36 119 35 122 31 120 27 117 24 111 21 109 18 106 20 109 14 106 9 103 10 101 14 100 13 101 7 104 2 103 1 99 7 98 16 95 16 92 21 88 22 85 20 82 17 80 13 78 8 75 12 72 20 69 23 66 25 61 25 57 27 52 27 48 30 50 26 56 25 59 22 57 18 50 15 44 12 42 16 39 20 35 28 34 32 36 36 33 36 29 37 27 37 26 40 24 40 24 37 22 37 20 40 18 42 15 45 13 45 16 42 18 40 16 38 13 42 10 44 7 44 4 43 3 41 0 39 -2 37Z',
  'M-168 66 -157 71 -146 70 -137 69 -128 70 -120 69 -113 68 -108 68 -101 69 -96 66 -91 69 -83 68 -82 64 -90 62 -94 58 -88 56 -81 55 -79 51 -77 56 -78 61 -72 63 -64 60 -60 55 -56 52 -61 50 -67 49 -64 46 -60 47 -65 44 -70 44 -72 41 -76 38 -76 35 -81 31 -80 25 -83 27 -84 30 -88 30 -90 29 -94 29 -97 26 -97 21 -94 18 -91 19 -90 21 -87 21 -88 17 -84 16 -83 11 -79 9 -77 8 -80 7 -85 10 -89 14 -93 16 -98 16 -105 20 -106 24 -110 27 -114 31 -110 24 -112 24 -117 32 -121 35 -124 41 -124 47 -128 51 -132 55 -137 58 -144 60 -151 60 -163 55 -160 59 -166 60 -162 64Z',
  'M-81 5 -78 9 -74 11 -71 12 -70 11 -64 11 -61 10 -57 6 -51 4 -50 0 -45 -2 -40 -3 -35 -6 -36 -11 -39 -16 -40 -20 -44 -23 -48 -25 -49 -29 -53 -33 -57 -36 -57 -39 -63 -42 -65 -48 -68 -52 -66 -55 -71 -54 -75 -50 -74 -44 -73 -38 -71 -32 -70 -24 -72 -18 -76 -14 -78 -8 -81 -5 -80 -2Z',
  'M113 -22 115 -20 121 -18 123 -16 126 -14 129 -15 131 -12 136 -12 137 -16 141 -17 143 -11 145 -15 146 -19 151 -23 153 -28 151 -34 147 -38 143 -38 140 -36 136 -35 133 -32 129 -32 125 -33 121 -34 116 -35 114 -32Z',
  'M-74 78 -63 81 -45 83 -27 82 -16 80 -19 76 -22 71 -27 68 -34 66 -42 61 -46 60 -50 65 -54 69 -52 71 -57 74 -64 76Z',
  'M-180 -80 -150 -76 -125 -74 -103 -75 -79 -73 -66 -64 -62 -65 -61 -72 -50 -77 -37 -78 -17 -73 0 -70 17 -70 36 -69 54 -66 72 -69 90 -66 112 -65 136 -67 154 -69 169 -71 180 -80 180 -90 -180 -90Z',
  'M-9 51 -6 55 -6 58 -3 59 0 57 -2 54 1 52 0 51ZM-11 52 -10 55 -7 55 -6 53ZM43 -25 44 -19 49 -12 50 -16 47 -24Z',
  'M130 31 132 33 135 34 139 37 141 41 142 40 141 36 137 34 134 33ZM140 42 142 46 146 44 144 42ZM95 6 100 2 106 -6 103 -5 98 0ZM105 -6 112 -7 115 -9 108 -8ZM109 2 114 5 118 7 119 1 116 -4 111 -3ZM131 -1 138 -2 145 -5 151 -10 145 -9 140 -8 135 -4ZM166 -46 170 -42 174 -40 173 -43 168 -47Z',
];

export function celestialAtlas(rt: Intro3DRuntime, doc: Document) {
  const canvas = doc.createElement('canvas');
  const width = 1024,
    height = width / 2;
  canvas.width = canvas.height = width;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const scale = width / 360;
  let seed = 724861;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function spot(x: number, y: number, rx: number, ry: number, gradient: CanvasGradient) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // Albedo and crater elevation occupy separate channels during the survey bake.
  ctx.fillStyle = 'rgb(201,128,0)';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, -scale);
  const basin = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  basin.addColorStop(0, 'rgba(53,103,0,.98)');
  basin.addColorStop(0.74, 'rgba(63,108,0,.95)');
  basin.addColorStop(0.91, 'rgba(84,121,0,.81)');
  basin.addColorStop(1, 'rgba(120,128,0,0)');
  const basins = [
    [-43, 13, 22, 27],
    [-28, 3, 24, 14],
    [-17, 31, 23, 17],
    [-7, 12, 12, 9],
    [17, 27, 16, 12],
    [31, 9, 18, 13],
    [52, -4, 12, 19],
    [58, 17, 10, 9],
    [5, -22, 16, 10],
    [-37, -23, 12, 9],
    [87, -37, 13, 14],
    [-94, -19, 14, 10],
    [149, 27, 20, 13],
    [-143, -37, 27, 18],
    [166, -42, 16, 9],
  ];
  for (const [lon, lat, w, h] of basins) {
    const phase = lon * 0.079 + lat * 0.13;
    const points = Array.from({ length: 30 }, (_, i) => {
      const a = (tau * i) / 30,
        r = 0.83 + 0.11 * Math.sin(3 * a + phase) + 0.085 * Math.cos(5 * a - phase) + 0.07 * Math.sin(7 * a + phase);
      return [r * Math.cos(a), r * Math.sin(a)];
    });
    ctx.save();
    ctx.translate(lon, lat);
    ctx.scale(w, h);
    ctx.beginPath();
    const last = points[points.length - 1];
    ctx.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2);
    points.forEach(([x, y], i) => {
      const next = points[(i + 1) % points.length];
      ctx.quadraticCurveTo(x, y, (x + next[0]) * 0.5, (y + next[1]) * 0.5);
    });
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha = Math.abs(lon) > 100 ? 0.69 : 0.9;
    ctx.fillStyle = basin;
    ctx.fillRect(-1.12, -1.12, 2.24, 2.24);
    ctx.restore();
  }
  const maria = new Path2D(
    'M-61 22Q-57 37-45 39T-27 46Q-16 51-4 42T2 27Q4 20-5 18L-13 11-9 5-16 0-15-6-27-10-33-5-41-12-49-8-50 2-62 6Z' +
      'M6 31Q10 41 22 37T34 26L27 18 35 18 48 13 49 2 42-4 36 0 29-6 22-2 21 5 13 7 16 17 8 21Z',
  );
  ctx.fillStyle = 'rgba(80,108,0,.71)';
  ctx.fill(maria);
  const highlands = ctx.getImageData(0, 0, width, height).data;
  const bowl = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  bowl.addColorStop(0, 'rgba(190,136,0,.71)');
  bowl.addColorStop(0.19, 'rgba(162,93,0,.76)');
  bowl.addColorStop(0.55, 'rgba(139,74,0,.76)');
  bowl.addColorStop(0.74, 'rgba(146,94,0,.86)');
  bowl.addColorStop(0.85, 'rgba(192,181,0,.96)');
  bowl.addColorStop(0.92, 'rgba(212,148,0,.80)');
  bowl.addColorStop(1, 'rgba(185,128,0,0)');
  function crater(lon: number, lat: number, radius: number) {
    const w = radius / Math.max(0.17, Math.cos((lat * Math.PI) / 180));
    spot(lon, lat, w, radius, bowl);
    if (Math.abs(lon) + w > 180) spot(lon - Math.sign(lon) * 360, lat, w, radius, bowl);
  }
  for (let i = 0; i < 900; i++) {
    const lon = random() * 360 - 180,
      lat = (Math.asin(random() * 2 - 1) * 180) / Math.PI;
    crater(lon, lat, 0.38 + (i < 52 ? 3.1 + random() * 4.1 : random() ** 3 * 3));
  }
  for (const [lon, lat, radius] of [
    [-11, -43, 4.5],
    [-20, 10, 4],
    [16, -9, 3.1],
  ]) {
    for (let i = 0; i < 26; i++) {
      const angle = random() * Math.PI * 2,
        length = radius * (1.8 + random() * 4.3);
      ctx.beginPath();
      ctx.moveTo(lon + Math.cos(angle) * radius, lat + Math.sin(angle) * radius);
      ctx.lineTo(lon + Math.cos(angle + 0.11) * radius, lat + Math.sin(angle + 0.11) * radius);
      ctx.lineTo(lon + Math.cos(angle) * length, lat + Math.sin(angle) * length);
      ctx.fillStyle = 'rgba(246,131,0,.30)';
      ctx.fill();
    }
    crater(lon, lat, radius);
  }
  ctx.restore();
  // Tangent slopes in the final two channels filter smoothly even in a 40 px card window.
  const lunar = ctx.getImageData(0, 0, width, height);
  const elevations = new Uint8Array(width * height);
  for (let i = 0; i < elevations.length; i++) elevations[i] = lunar.data[i * 4 + 1];
  for (let y = 0; y < height; y++) {
    const north = Math.max(0, y - 2) * width,
      south = Math.min(height - 1, y + 2) * width;
    for (let x = 0; x < width; x++) {
      const row = y * width,
        i = 4 * (row + x);
      const detail = 0.24 + 0.56 * (highlands[i] / 210) ** 2;
      lunar.data[i] = highlands[i] + detail * (lunar.data[i] - highlands[i]);
      lunar.data[i + 1] = 128 + (elevations[row + ((x + 2) % width)] - elevations[row + ((x + width - 2) % width)]);
      lunar.data[i + 2] = 128 + (elevations[north + x] - elevations[south + x]);
    }
  }
  ctx.putImageData(lunar, 0, 0);
  ctx.fillStyle = 'black';
  ctx.fillRect(0, height, width, height);
  ctx.translate(width / 2, height * 1.5);
  ctx.scale(scale, -scale);
  const land = new Path2D(continents.join(''));
  ctx.fillStyle = 'rgb(255,26,0)';
  ctx.fill(land);
  ctx.save();
  ctx.translate(-360, 0);
  ctx.fill(land);
  ctx.restore();
  ctx.clip(land);
  const desert = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  desert.addColorStop(0, 'rgb(255,255,0)');
  desert.addColorStop(0.68, 'rgba(255,212,0,.94)');
  desert.addColorStop(1, 'rgba(255,130,0,0)');
  for (const [lon, lat, w, h] of [
    [12, 24, 36, 13],
    [48, 24, 15, 11],
    [87, 41, 26, 12],
    [134, -25, 19, 12],
    [23, -23, 12, 9],
    [-108, 33, 15, 10],
    [-69, -24, 6, 11],
  ]) {
    spot(lon, lat, w, h, desert);
  }
  return new rt.CanvasTexture(canvas);
}

export function particleSeeds(rt: Intro3DRuntime, count: number, salt: number) {
  const data = new Float32Array(count * 3);
  let state = salt;
  for (let i = 0; i < data.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    data[i] = (state >>> 0) / 4294967296;
  }
  const geometry = new rt.BufferGeometry();
  geometry.setAttribute('position', new rt.BufferAttribute(data, 3));
  return geometry;
}

export function portraitAureole(rt: Intro3DRuntime) {
  const position: number[] = [],
    uv: number[] = [],
    layer: number[] = [];
  function vertex(x: number, y: number, across: number, along: number, part: number) {
    position.push(x * 0.5, y * 0.5, 0);
    uv.push(across, along);
    layer.push(part);
  }
  // The compass and diffuse halo occupy only the centre. Each long ray covers its own triangle.
  for (const [x, y] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, -1],
    [1, 1],
    [-1, 1],
  ])
    vertex(x * 0.61, y * 0.61, 0, 0, 0);
  for (const count of [56, 24]) {
    for (let i = 0; i < count; i++) {
      const a = tau * (i / count + (count === 24 ? 0.012 : 0)),
        c = Math.cos(a),
        s = Math.sin(a);
      const seed = (0.16 + i * 0.618034 + i * i * 0.027) % 1;
      const length = count === 56 ? 0.44 + 0.55 * seed : 0.32 + 0.45 * seed;
      const half = (count === 56 ? 0.0039 : 0.0115) * (0.66 + 0.6 * seed),
        part = count === 56 ? 1 : 2;
      vertex(0.1 * c - half * s, 0.1 * s + half * c, -1, 0, part);
      vertex(0.1 * c + half * s, 0.1 * s - half * c, 1, 0, part);
      vertex(length * c, length * s, 0, 1, part);
    }
  }
  const geometry = new rt.BufferGeometry();
  geometry.setAttribute('position', new rt.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new rt.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aLayer', new rt.Float32BufferAttribute(layer, 1));
  return geometry;
}

export function meteorQuads(rt: Intro3DRuntime, count: number) {
  const xyz: number[] = [],
    uv: number[] = [],
    ids: number[] = [];
  for (let i = 0; i < count; i++)
    for (const [x, y] of [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, -1],
      [1, 1],
      [0, 1],
    ]) {
      xyz.push(x, y, 0);
      uv.push(x, y * 0.5 + 0.5);
      ids.push(i);
    }
  const g = new rt.BufferGeometry();
  g.setAttribute('position', new rt.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new rt.Float32BufferAttribute(uv, 2));
  g.setAttribute('aMeteor', new rt.Float32BufferAttribute(ids, 1));
  return g;
}

export function orbitalLines(
  rt: Intro3DRuntime,
  rings: readonly (readonly [radius: number, inclination: number, sides: number])[],
) {
  const pos: number[] = [];
  for (const [radius, tilt, n] of rings) {
    for (let i = 0; i < n; i++) {
      for (const step of [0, 1]) {
        const a = (tau * (i + step)) / n,
          y = radius * Math.sin(a);
        pos.push(radius * Math.cos(a), y * Math.cos(tilt), y * Math.sin(tilt));
      }
    }
  }
  const g = new rt.BufferGeometry();
  g.setAttribute('position', new rt.Float32BufferAttribute(pos, 3));
  return g;
}
