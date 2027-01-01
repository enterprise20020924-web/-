import type { Intro3DRuntime } from '../map/shared-three-loader';
import type { SlashInk } from './stage-shaders';

const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const impactAt = 185;
const ignition = 20;
const flight = impactAt - ignition;
const lifetime = 564;
const advance = (t: number) => t * (1.27 - 0.27 * t);
const nodes = 28;
const enum Ribbon {
  Born,
  Card,
  Power,
  Fade,
  Stride,
}
const enum Shard {
  Ribbon,
  Born,
  Phase,
  Offset,
  Spread,
  Size,
  Tint,
  Stride,
}

export function createSlashOverlay(
  canvas: HTMLCanvasElement,
  rt: Intro3DRuntime,
  camera: InstanceType<Intro3DRuntime['PerspectiveCamera']>,
  slots: readonly { group: InstanceType<Intro3DRuntime['Group']> }[],
  astrolabeGroup: InstanceType<Intro3DRuntime['Group']>,
) {
  const win = canvas.ownerDocument.defaultView!;
  canvas.width = 0;
  canvas.height = 0;
  const ink = canvas.getContext('2d')!;
  const ribbons = new Float32Array(3 * Ribbon.Stride).fill(-1);
  const particles = new Float32Array(48 * Shard.Stride).fill(-1);
  const strip = new Float32Array(nodes * 3),
    normals = new Float32Array(nodes * 2);
  const start = new rt.Vector3(),
    end = new rt.Vector3(),
    p = new rt.Vector3();
  let width = 1,
    height = 1,
    dpr = 1,
    tier = 0,
    active = false,
    hasInk = false,
    wakeAt = 0,
    deadline = 0,
    timer = 0,
    ribbonCursor = 0,
    particleCursor = 0;
  let px = 0,
    py = 0,
    perspective = 1;
  let titleLeft = 0,
    titleTop = 0,
    titleWidth = 1,
    titleHeight = 1;
  const veil = canvas.ownerDocument.createElement('canvas');
  veil.width = veil.height = 64;
  const mask = veil.getContext('2d')!;
  const ramp = mask.createLinearGradient(0, 0, 64, 0);
  ramp.addColorStop(0, 'transparent');
  ramp.addColorStop(0.22, '#000e');
  mask.fillStyle = ramp;
  mask.fillRect(0, 0, 64, 64);
  mask.globalCompositeOperation = 'destination-in';
  const rise = mask.createLinearGradient(0, 0, 0, 64);
  rise.addColorStop(0, 'transparent');
  rise.addColorStop(0.4, 'black');
  mask.fillStyle = rise;
  mask.fillRect(0, 0, 64, 64);

  function syncBackingSize() {
    const targetW = Math.max(1, Math.round(width * dpr));
    const targetH = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      hasInk = false;
    }
    ink.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function resize(w: number, h: number, ratio: number, quality: number, x: number, y: number, tw: number, th: number) {
    width = w;
    height = h;
    tier = quality;
    dpr = ratio;
    titleLeft = x - 18;
    titleTop = y - 20;
    titleWidth = tw + 36;
    titleHeight = th + 40;
    if (active) syncBackingSize();
  }
  function sleep() {
    win.clearTimeout(timer);
    timer = 0;
    if (active) {
      active = false;
      ribbons.fill(-1);
      particles.fill(-1);
    }
    hasInk = false;
    // Collapsing the off-duty 2D overlay releases its full-screen GPU backing store immediately.
    if (canvas.width !== 0 || canvas.height !== 0) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
  function dispose() {
    sleep();
    veil.width = 0;
    veil.height = 0;
  }
  function fire(now: number, index: number, power: number, special: boolean) {
    syncBackingSize();
    for (let i = 0; i < ribbons.length; i += Ribbon.Stride) {
      if (ribbons[i + Ribbon.Born] >= 0 && ribbons[i + Ribbon.Fade] < 0) ribbons[i + Ribbon.Fade] = now;
    }
    const r = ribbonCursor * Ribbon.Stride;
    ribbons[r + Ribbon.Born] = now;
    ribbons[r + Ribbon.Card] = index;
    ribbons[r + Ribbon.Power] = power;
    ribbons[r + Ribbon.Fade] = -1;
    const count = tier === 3 ? 14 : tier === 0 ? (special ? 34 : 24) : 20;
    const impactCount = special ? (tier === 3 ? 4 : 8) : 4;
    for (let i = 0; i < count; i++) {
      const j = particleCursor * Shard.Stride;
      particles[j + Shard.Ribbon] = r;
      particles[j + Shard.Born] = ribbons[r + Ribbon.Born];
      particles[j + Shard.Phase] =
        i >= count - impactCount ? -(i - count + impactCount + 1) : (i + 0.5) / (count - impactCount);
      particles[j + Shard.Offset] = (((i * 0.61803399) % 1) - 0.5) * 2;
      particles[j + Shard.Spread] = 0.4 + ((i * 0.41421356) % 1) * 0.6;
      particles[j + Shard.Size] = 0.48 + ((i * 0.73205081) % 1) * 0.52;
      particles[j + Shard.Tint] = i % 5;
      particleCursor = (particleCursor + 1) % 48;
    }
    ribbonCursor = (ribbonCursor + 1) % 3;
    if (!active) wakeAt = now + ignition;
    deadline = now + lifetime;
    active = true;
    win.clearTimeout(timer);
    timer = win.setTimeout(sleep, Math.max(0, deadline - win.performance.now()));
  }

  // Both endpoints use the moving scene in this frame. The ribbon shares the stage camera even during a resize.
  function endpoints(card: number) {
    slots[card].group.getWorldPosition(start);
    end.copy(astrolabeGroup.position).applyMatrix4(astrolabeGroup.parent.matrixWorld);
  }
  function project(t: number, card: number) {
    const v = 1 - t,
      a = v * v * v,
      b = 3 * v * v * t,
      c = 3 * v * t * t,
      d = t * t * t;
    const dx = end.x - start.x,
      dy = end.y - start.y;
    const bow = (card === 1 ? -2.7 : card === 0 ? -1.62 : -2.05) * (tier === 3 ? 0.48 : 1);
    p.set(
      a * start.x + b * (start.x + dx * 0.24) + c * (start.x + dx * 0.82) + d * end.x,
      a * start.y + b * (start.y + dy * 0.12 + bow) + c * (end.y - dy * 0.15 + bow * 0.84) + d * end.y,
      a * start.z + b * (start.z + 0.94) + c * (end.z + 0.35) + d * end.z,
    );
    p.applyMatrix4(camera.matrixWorldInverse);
    perspective = 13.069 / -p.z;
    p.applyMatrix4(camera.projectionMatrix);
    px = (1 + p.x) * width * 0.5;
    py = (1 - p.y) * height * 0.5;
  }
  function band(weight: number, color: string, alpha: number, offset = 0) {
    ink.fillStyle = color;
    ink.globalAlpha = alpha;
    ink.beginPath();
    for (let pass = 0; pass < 2; pass++) {
      const sign = pass === 0 ? 1 : -1;
      for (let k = 0; k < nodes; k++) {
        const i = pass === 0 ? k : nodes - 1 - k,
          r = (offset + sign * weight) * strip[i * 3 + 2];
        const x = strip[i * 3] + normals[2 * i] * r,
          y = strip[i * 3 + 1] + normals[2 * i + 1] * r;
        if (pass === 0 && k === 0) ink.moveTo(x, y);
        else ink.lineTo(x, y);
      }
    }
    ink.closePath();
    ink.fill();
  }
  function trail(card: number, head: number, tail: number, power: number, alpha: number, palette: SlashInk) {
    const size = Math.min(1, Math.max(0.44, width / 1300));
    for (let k = 0; k < nodes; k++) {
      const s = k / (nodes - 1);
      project(tail + (head - tail) * s, card);
      strip[k * 3] = px;
      strip[k * 3 + 1] = py;
      const profile = s ** 1.12 * Math.min(1, (1 - s) * 8);
      strip[k * 3 + 2] = perspective * size * power * profile;
    }
    for (let k = 0; k < nodes; k++) {
      const left = Math.max(0, k - 1) * 3,
        right = Math.min(nodes - 1, k + 1) * 3;
      const dx = strip[right] - strip[left],
        dy = strip[right + 1] - strip[left + 1],
        len = Math.hypot(dx, dy) || 1;
      normals[k * 2] = -dy / len;
      normals[k * 2 + 1] = dx / len;
    }
    const depthVeil = 1 - 0.19 * Math.exp(-(((px / width - 0.61) / 0.11) ** 2));
    const light = alpha * depthVeil;
    band(14, palette[1], 0.12 * light);
    band(7.8, palette[1], 0.68 * light);
    band(3.3, palette[0], 0.95 * light, -0.9);
    band(0.8, palette[2], 0.88 * light, 10);
    const tip = (nodes - 1) * 2;
    const nx = normals[tip],
      ny = normals[tip + 1];
    const coreSize = size * power * (0.69 + 0.31 * Math.sin(Math.PI * head));
    ink.save();
    ink.transform(ny, -nx, nx, ny, px, py);
    ink.scale(coreSize, coreSize);
    ink.fillStyle = palette[1];
    ink.globalAlpha = light * 0.77;
    ink.beginPath();
    ink.moveTo(19, 0);
    ink.lineTo(0, 7.8);
    ink.lineTo(-24, 0);
    ink.lineTo(0, -7.8);
    ink.closePath();
    ink.fill();
    ink.fillStyle = palette[0];
    ink.globalAlpha = light;
    ink.beginPath();
    ink.moveTo(23, 0);
    ink.lineTo(1.5, 3.3);
    ink.lineTo(-1, 14);
    ink.lineTo(-3.4, 2.5);
    ink.lineTo(-17, 0);
    ink.lineTo(-3, -2);
    ink.lineTo(0, -14);
    ink.lineTo(1.7, -2.4);
    ink.closePath();
    ink.fill();
    ink.restore();
  }
  function draw(now: number, palette: SlashInk) {
    if (!active || now < wakeAt) return;
    if (now >= deadline) {
      sleep();
      return;
    }
    if (canvas.width === 0 || canvas.height === 0) syncBackingSize();
    if (hasInk) ink.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    hasInk = false;
    if (now >= deadline - 16) {
      sleep();
      return;
    }
    ink.globalCompositeOperation = 'lighter';
    for (let r = 0; r < ribbons.length; r += Ribbon.Stride) {
      const born = ribbons[r + Ribbon.Born],
        fade = ribbons[r + Ribbon.Fade];
      if (born < 0) continue;
      const since = now - born,
        release = fade < 0 ? 0 : Math.max(0, now - fade);
      if (since >= lifetime || release >= 95) {
        ribbons[r + Ribbon.Born] = -1;
        continue;
      }
      if (since < ignition) continue;
      const card = ribbons[r + Ribbon.Card],
        power = ribbons[r + Ribbon.Power];
      const age = since + 1.5 * release;
      const alpha = (1 - clamp(release / 95)) * (1 - clamp((age - 345) / 195));
      if (alpha < 0.005) continue;
      endpoints(card);
      const head = advance(clamp((age - ignition) / flight));
      const tail = advance(clamp((age - ignition - 83) / flight));
      const bladeAlpha = alpha * (1 - clamp((age - impactAt) / 84));
      if (head > tail && bladeAlpha > 0.005) {
        hasInk = true;
        trail(card, head, tail, power, bladeAlpha, palette);
      }
      for (let j = 0; j < particles.length; j += Shard.Stride) {
        if (particles[j + Shard.Ribbon] !== r || particles[j + Shard.Born] !== born) continue;
        const phase = particles[j + Shard.Phase],
          offset = particles[j + Shard.Offset],
          spread = particles[j + Shard.Spread];
        const impact = phase < 0;
        const agePart = impact ? clamp((age - impactAt) / 350) : clamp((age - ignition - phase * flight) / 228);
        const at = impact ? 1 : advance(phase);
        if (agePart === 0 || agePart === 1) continue;
        hasInk = true;
        project(at, card);
        const x = px,
          y = py,
          depth = perspective;
        project(Math.max(0, at - 0.012), card);
        const dx = x - px,
          dy = y - py,
          len = Math.hypot(dx, dy) || 1;
        const vx = impact ? Math.cos(phase * 2.39996) : dx / len,
          vy = impact ? Math.sin(phase * 2.39996) : dy / len;
        const travel = (impact ? 9 + 58 * spread : 6 + 33 * spread) * (1 - (1 - agePart) ** 2) * depth * power;
        const distance = impact ? 0 : offset * (2 + 22 * agePart) * depth * power;
        const cx = x + vx * travel - vy * distance,
          cy = y + vy * travel + vx * distance + 12 * agePart * agePart;
        const radius = (1.1 + particles[j + Shard.Size]) * depth * power * (tier === 3 ? 0.6 : 1);
        const streak = (3 + 11 * spread * (1 - agePart)) * depth * power;
        ink.fillStyle = particles[j + Shard.Tint] === 0 ? palette[2] : palette[0];
        ink.globalAlpha = alpha * Math.min(1, agePart * 13) * (1 - agePart) ** 1.3;
        ink.beginPath();
        ink.moveTo(cx + vx * streak, cy + vy * streak);
        ink.lineTo(cx - vy * radius, cy + vx * radius);
        ink.lineTo(cx - vx * streak, cy - vy * streak);
        ink.lineTo(cx + vy * radius, cy - vx * radius);
        ink.closePath();
        if (impact || particles[j + Shard.Tint] === 0) {
          const sx = cx - vx * streak * 1.72 + vy * radius * 2.8,
            sy = cy - vy * streak * 1.72 - vx * radius * 2.8;
          ink.moveTo(sx, sy - radius * 2.8);
          ink.lineTo(sx + radius * 0.6, sy);
          ink.lineTo(sx, sy + radius * 2.8);
          ink.lineTo(sx - radius * 0.6, sy);
          ink.closePath();
        }
        ink.fill();
      }
    }
    if (!hasInk) return;
    ink.globalAlpha = 1;
    ink.globalCompositeOperation = 'destination-out';
    ink.drawImage(veil, titleLeft, titleTop, titleWidth, titleHeight);
    ink.globalCompositeOperation = 'source-over';
  }
  return {
    resize,
    fire,
    draw,
    sleep,
    dispose,
    get active() {
      return active;
    },
  };
}
