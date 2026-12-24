<template>
  <div ref="hostRef" class="bp-tb-backdrop" aria-hidden="true">
    <svg class="bp-tb-backdrop-svg" viewBox="0 0 464 960" preserveAspectRatio="none">
      <defs>
        <linearGradient :id="`${uid}-day`" x2="0.12" y2="1">
          <stop offset="0%" stop-color="#f8fcff" />
          <stop offset="50%" stop-color="#e5f3fe" />
          <stop offset="100%" stop-color="#eff8ff" />
        </linearGradient>
        <linearGradient :id="`${uid}-night`" x2="0.6" y2="1">
          <stop offset="0%" stop-color="#050c2e" />
          <stop offset="50%" stop-color="#0d1c58" />
          <stop offset="100%" stop-color="#070e36" />
        </linearGradient>
        <marker :id="`${uid}-ticks`" markerUnits="userSpaceOnUse" markerWidth="1" markerHeight="1" overflow="visible" stroke="var(--bp-tb-rim)">
          <line y2="-5" />
          <line x1="7" x2="7" y2="-2" />
          <line x1="14" x2="14" y2="-2" />
          <line x1="21" x2="21" y2="-2" />
        </marker>
      </defs>

      <!-- 完整日夜底板（无过渡闪白，零越界切角） -->
      <rect width="464" height="960" :fill="`url(#${uid}-day)`" />
      <rect width="464" height="960" class="bp-tb-night-skin" :fill="`url(#${uid}-night)`" />

      <!-- 斜向玻璃折射双光带 -->
      <path
        d="M295 0h61L39 960H0V842Zm70 0h18L66 960H47Z"
        class="bp-tb-day-glint"
        fill="#ffffff"
        opacity="0.48"
      />
      <path
        d="M295 0h61L39 960H0V842Zm70 0h18L66 960H47Z"
        class="bp-tb-night-glint"
        fill="#7adcff"
        opacity="0.09"
      />

      <!-- 精密角落十字定位星标 -->
      <g stroke="var(--bp-tb-rim)" fill="none" opacity="0.68" vector-effect="non-scaling-stroke">
        <g transform="translate(18, 54)">
          <path d="M-7 0h5m4 0h5M0-7v5m0 4v5" />
          <rect x="-1" y="-1" width="2" height="2" />
        </g>
        <g transform="translate(446, 902)">
          <path d="M-7 0h5m4 0h5M0-7v5m0 4v5" />
          <rect x="-1" y="-1" width="2" height="2" />
        </g>
      </g>

      <!-- 底部精密导轨刻度与双色三连斜杠 -->
      <g stroke="var(--bp-tb-rim)" fill="none" opacity="0.52" vector-effect="non-scaling-stroke">
        <path :d="bottomTickOrigins" stroke="none" :style="{ marker: `url(#${uid}-ticks)` }" />
      </g>
      <path d="m389 952 6-7h6l-6 7Zm11 0 6-7h6l-6 7Z" fill="var(--bp-tb-edge)" opacity="0.82" />
      <path d="m411 952 6-7h6l-6 7Z" fill="#f03659" opacity="0.9" />
    </svg>

    <canvas ref="canvasRef" class="bp-tb-hologram-canvas"></canvas>
  </div>
</template>

<script lang="ts">
const bottomTickOrigins = Array.from({ length: 7 }, (_, i) => `M${24 + i * 28} 954`).join(' ');
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';

const props = defineProps<{
  midnight: boolean;
  active: boolean;
}>();

const uid = `bp-tb-bg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const hostRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const ORBIT_NODES = Array.from({ length: 97 }, (_, i) => {
  const a = (i * Math.PI) / 48;
  return [Math.cos(a), Math.sin(a), 0] as const;
});

const CRYSTAL_VERTS = [
  [0, -1.6, 0],
  [0.8, -0.24, 0],
  [0, -0.24, 0.77],
  [-0.8, -0.24, 0],
  [0, -0.24, -0.77],
  [0, 1.45, 0],
] as const;

const CRYSTAL_FACES = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 1, 2],
  [5, 2, 3],
  [5, 3, 4],
  [5, 4, 1],
] as const;

const CRYSTALS = [
  [0.09, 0.19, 23],
  [0.9, 0.2, 40],
  [0.13, 0.48, 46],
  [0.92, 0.56, 52],
  [0.25, 0.79, 29],
  [0.81, 0.91, 35],
] as const;

let frame = 0;
let resizeObserver: ResizeObserver | null = null;
let pointerParent: HTMLElement | null = null;
let motionQuery: MediaQueryList | null = null;
let mobileQuery: MediaQueryList | null = null;
let ownerDoc: Document;
let ownerWin: Window & typeof globalThis;
let ctx: CanvasRenderingContext2D | null = null;
let frameInterval = 1000 / 30;
let width = 0;
let height = 0;
let px = 0;
let py = 0;
let tx = 0;
let ty = 0;
let pendingX: number | null = null;
let pendingY = 0;
let elapsed = 0;
let lastTime = 0;

const points = ORBIT_NODES.map(() => ({ x: 0, y: 0, z: 0, screenX: 0, screenY: 0 }));
const faceOrder = new Uint8Array(CRYSTAL_FACES.length);
const faceDepths = new Float64Array(CRYSTAL_FACES.length);

function palette(color: string, light: string) {
  const faceFills = (rgb: string) => CRYSTAL_FACES.map((_, j) => `rgba(${rgb},${(.018 + .013 * j).toFixed(3)})`);
  return {
    orbit: `rgba(${color},.4)`, innerOrbit: `rgba(${light},.2)`, tick: `rgba(${color},.72)`,
    edge: `rgba(${color},.3)`, faces: faceFills(color), lightFaces: faceFills(light),
  };
}
const day = palette('22,98,224', '14,178,214');
const night = palette('78,224,255', '158,135,255');

function rotatePoints(vertices: readonly (readonly number[])[], size: number, ax: number, ay: number, az: number) {
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const cz = Math.cos(az);
  const sz = Math.sin(az);
  for (let i = 0; i < vertices.length; i++) {
    const vertex = vertices[i], point = points[i];
    const a = vertex[0] * size, b = vertex[1] * size, c = vertex[2] * size;
    const m = b * cx - c * sx;
    const n = b * sx + c * cx;
    const l = a * cy + n * sy;
    point.x = l * cz - m * sz;
    point.y = l * sz + m * cz;
    point.z = n * cy - a * sy;
  }
}

function project(i: number, factor: number, cx: number, cy: number) {
  const p = points[i], k = 680 / (680 - p.z * factor);
  p.screenX = cx + (p.x * factor + px) * k;
  p.screenY = cy + (p.y * factor + py) * k;
  return k;
}

function orderFaces() {
  for (let i = 0; i < CRYSTAL_FACES.length; i++) {
    const face = CRYSTAL_FACES[i];
    const depth = points[face[0]].z + points[face[1]].z + points[face[2]].z;
    faceDepths[i] = depth;
    let j = i;
    while (j > 0 && faceDepths[faceOrder[j - 1]] > depth) {
      faceOrder[j] = faceOrder[j - 1];
      j--;
    }
    faceOrder[j] = i;
  }
}

function drawFrame(now: number) {
  frame = 0;
  if (!ctx || !props.active || ownerDoc.hidden || width <= 0 || height <= 0) return;
  if (lastTime && now - lastTime < frameInterval) {
    frame = ownerWin.requestAnimationFrame(drawFrame);
    return;
  }

  const reduced = motionQuery?.matches ?? false;
  if (!reduced) {
    if (pendingX !== null) {
      const rect = pointerParent!.getBoundingClientRect();
      if (rect.width && rect.height) {
        tx = (((pendingX - rect.left) / rect.width) * 2 - 1) * 6;
        ty = (((pendingY - rect.top) / rect.height) * 2 - 1) * 6;
      }
      pendingX = null;
    }
    elapsed += lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
  } else {
    px = 0;
    py = 0;
  }
  lastTime = now;

  ctx.clearRect(0, 0, width, height);
  const colors = props.midnight ? night : day;

  for (let g = 0; g < 2; g++) {
    const radius = width * (g ? 0.59 : 0.67);
    const cx = width * (g ? 0.26 : 0.66);
    const cy = height * (g ? 0.74 : 0.25);
    rotatePoints(ORBIT_NODES, radius, 1.02 + .17 * Math.sin(elapsed * .15 + g), elapsed * .09 + g * .8, -.52 + g * 1.13);
    for (let ring = 0; ring < 2; ring++) {
      ctx.beginPath();
      for (let i = 0; i < ORBIT_NODES.length; i++) {
        project(i, ring ? .94 : 1, cx, cy);
        const p = points[i];
        if (i === 0) ctx.moveTo(p.screenX, p.screenY);
        else ctx.lineTo(p.screenX, p.screenY);
      }
      ctx.strokeStyle = ring ? colors.innerOrbit : colors.orbit;
      ctx.lineWidth = ring ? .8 : 1.25;
      ctx.stroke();
    }

    ctx.fillStyle = colors.tick;
    for (let i = 0; i < ORBIT_NODES.length; i += 3) {
      const k = project(i, 1, cx, cy), p = points[i];
      ctx.fillRect(p.screenX - k, p.screenY - k, 2 * k, 2 * k);
      if (i % 12 === 0) {
        ctx.beginPath();
        ctx.moveTo(p.screenX, p.screenY);
        project(i, .9, cx, cy);
        ctx.lineTo(p.screenX, p.screenY);
        ctx.stroke();
      }
    }
  }

  for (let i = 0; i < CRYSTALS.length; i++) {
    const crystal = CRYSTALS[i];
    const cx = width * crystal[0], cy = height * crystal[1] + Math.sin(elapsed * .34 + i) * 7;
    rotatePoints(CRYSTAL_VERTS, crystal[2], elapsed * .17 + i, elapsed * .23 + i * .7, elapsed * .07 + i * .39);
    for (let v = 0; v < CRYSTAL_VERTS.length; v++) project(v, 1, cx, cy);
    orderFaces();
    ctx.lineWidth = .8;
    ctx.strokeStyle = colors.edge;
    for (let j = 0; j < faceOrder.length; j++) {
      const face = CRYSTAL_FACES[faceOrder[j]];
      const a = points[face[0]], b = points[face[1]], c = points[face[2]];
      ctx.beginPath();
      ctx.moveTo(a.screenX, a.screenY); ctx.lineTo(b.screenX, b.screenY); ctx.lineTo(c.screenX, c.screenY); ctx.closePath();
      ctx.fillStyle = i % 2 ? colors.lightFaces[j] : colors.faces[j];
      ctx.fill();
      ctx.stroke();
    }
  }

  if (!reduced && props.active) {
    frame = ownerWin.requestAnimationFrame(drawFrame);
  }
}

function scheduleDraw() {
  ownerWin.cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  if (props.active && !ownerDoc.hidden) {
    frame = ownerWin.requestAnimationFrame(drawFrame);
  }
}

function syncCanvasSize() {
  const canvas = canvasRef.value;
  if (!canvas || !props.active || ownerDoc.hidden) return;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (width <= 0 || height <= 0) return;
  const mobile = mobileQuery!.matches;
  frameInterval = 1000 / (mobile ? 20 : 30);
  const dpr = mobile ? 1 : Math.min(ownerWin.devicePixelRatio || 1, 1.5);
  const w = Math.round(width * dpr), h = Math.round(height * dpr);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  ctx ??= canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  scheduleDraw();
}

function handlePointerMove(event: PointerEvent) {
  if (!props.active) return;
  pendingX = event.clientX;
  pendingY = event.clientY;
}

function handlePointerLeave() {
  pendingX = null;
  tx = 0;
  ty = 0;
}

function syncActive() {
  if (props.active && !ownerDoc.hidden) syncCanvasSize();
  else scheduleDraw();
}
onMounted(() => {
  ownerDoc = canvasRef.value!.ownerDocument;
  ownerWin = ownerDoc.defaultView ?? window;
  motionQuery = ownerWin.matchMedia('(prefers-reduced-motion: reduce)');
  mobileQuery = ownerWin.matchMedia('(pointer: coarse), (max-width: 768px)');
  motionQuery.addEventListener('change', scheduleDraw);
  mobileQuery.addEventListener('change', syncCanvasSize);
  ownerDoc.addEventListener('visibilitychange', syncActive);

  pointerParent = hostRef.value?.parentElement ?? null;
  pointerParent?.addEventListener('pointermove', handlePointerMove, { passive: true });
  pointerParent?.addEventListener('pointerleave', handlePointerLeave);

  if (canvasRef.value && ownerWin.ResizeObserver) {
    resizeObserver = new ownerWin.ResizeObserver(syncCanvasSize);
    resizeObserver.observe(canvasRef.value);
  }
  syncCanvasSize();
});

onBeforeUnmount(() => {
  ownerWin.cancelAnimationFrame(frame);
  resizeObserver?.disconnect();
  motionQuery?.removeEventListener('change', scheduleDraw);
  mobileQuery?.removeEventListener('change', syncCanvasSize);
  ownerDoc.removeEventListener('visibilitychange', syncActive);
  pointerParent?.removeEventListener('pointermove', handlePointerMove);
  pointerParent?.removeEventListener('pointerleave', handlePointerLeave);
});

watch(
  () => [props.active, props.midnight],
  syncActive,
);
</script>
