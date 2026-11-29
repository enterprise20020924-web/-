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
        <path v-for="tick in bottomTicks" :key="tick.x" :d="tick.d" />
      </g>
      <path d="m389 952 6-7h6l-6 7Zm11 0 6-7h6l-6 7Z" fill="var(--bp-tb-edge)" opacity="0.82" />
      <path d="m411 952 6-7h6l-6 7Z" fill="#f03659" opacity="0.9" />
    </svg>

    <canvas ref="canvasRef" class="bp-tb-hologram-canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';

const props = defineProps<{
  midnight: boolean;
  active: boolean;
}>();

const uid = `bp-tb-bg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
const hostRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

const bottomTicks = Array.from({ length: 28 }, (_, i) => ({
  x: 24 + i * 7,
  d: `M${24 + i * 7} 954v-${i % 4 === 0 ? 5 : 2}`,
}));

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
let width = 0;
let height = 0;
let px = 0;
let py = 0;
let tx = 0;
let ty = 0;
let elapsed = 0;
let lastTime = 0;

function makeRotation(ax: number, ay: number, az: number) {
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);
  const cz = Math.cos(az);
  const sz = Math.sin(az);
  return ([a, b, c]: readonly [number, number, number]): [number, number, number] => {
    const m = b * cx - c * sx;
    const n = b * sx + c * cx;
    const l = a * cy + n * sy;
    return [l * cz - m * sz, l * sz + m * cz, n * cy - a * sy];
  };
}

function projectPoint([x, y, z]: readonly [number, number, number], cx: number, cy: number): [number, number, number] {
  const k = 680 / (680 - z);
  return [cx + (x + px) * k, cy + (y + py) * k, z];
}

function tracePoly(ctx: CanvasRenderingContext2D, points: Array<[number, number, number]>, close: boolean) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  if (close) ctx.closePath();
}

function drawFrame(now: number) {
  frame = 0;
  const canvas = canvasRef.value;
  if (!canvas || !props.active || document.hidden || width <= 0 || height <= 0) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduced = motionQuery?.matches ?? false;
  if (!reduced) {
    elapsed += lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    px += (tx - px) * 0.08;
    py += (ty - py) * 0.08;
  } else {
    px = 0;
    py = 0;
  }
  lastTime = now;

  ctx.clearRect(0, 0, width, height);
  const color = props.midnight ? '78,224,255' : '22,98,224';
  const light = props.midnight ? '158,135,255' : '14,178,214';

  for (let g = 0; g < 2; g++) {
    const rot = makeRotation(1.02 + 0.17 * Math.sin(elapsed * 0.15 + g), elapsed * 0.09 + g * 0.8, -0.52 + g * 1.13);
    const radius = width * (g ? 0.59 : 0.67);
    const cx = width * (g ? 0.26 : 0.66);
    const cy = height * (g ? 0.74 : 0.25);
    const nodes = ORBIT_NODES.map(v => rot([v[0] * radius, v[1] * radius, 0]));

    for (const factor of [1, 0.94]) {
      const pts = nodes.map(v => projectPoint([v[0] * factor, v[1] * factor, v[2] * factor], cx, cy));
      tracePoly(ctx, pts, false);
      ctx.strokeStyle = `rgba(${factor === 1 ? color : light},${factor === 1 ? 0.4 : 0.2})`;
      ctx.lineWidth = factor === 1 ? 1.25 : 0.8;
      ctx.stroke();
    }

    for (let i = 0; i < nodes.length; i += 3) {
      const v = nodes[i];
      const [x, y, z] = projectPoint(v, cx, cy);
      const k = 680 / (680 - z);
      ctx.fillStyle = `rgba(${color},0.72)`;
      ctx.fillRect(x - k, y - k, 2 * k, 2 * k);
      if (i % 12 === 0) {
        tracePoly(ctx, [[x, y, z], projectPoint([v[0] * 0.9, v[1] * 0.9, v[2] * 0.9], cx, cy)], false);
        ctx.stroke();
      }
    }
  }

  for (let i = 0; i < CRYSTALS.length; i++) {
    const [rx, ry, size] = CRYSTALS[i];
    const rot = makeRotation(elapsed * 0.17 + i, elapsed * 0.23 + i * 0.7, elapsed * 0.07 + i * 0.39);
    const vs = CRYSTAL_VERTS.map(v =>
      projectPoint(rot([v[0] * size, v[1] * size, v[2] * size]), width * rx, height * ry + Math.sin(elapsed * 0.34 + i) * 7),
    );
    const ordered = CRYSTAL_FACES.map(face => face.map(idx => vs[idx])).sort(
      (a, b) => a.reduce((s, p) => s + p[2], 0) - b.reduce((s, p) => s + p[2], 0),
    );
    for (let j = 0; j < ordered.length; j++) {
      tracePoly(ctx, ordered[j], true);
      ctx.fillStyle = `rgba(${i % 2 ? light : color},${(0.018 + 0.013 * j).toFixed(3)})`;
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = `rgba(${color},0.3)`;
      ctx.stroke();
    }
  }

  if (!reduced && props.active) {
    frame = requestAnimationFrame(drawFrame);
  }
}

function scheduleDraw() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = 0;
  if (props.active && !document.hidden) {
    frame = requestAnimationFrame(drawFrame);
  }
}

function syncCanvasSize() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  if (width <= 0 || height <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  scheduleDraw();
}

function handlePointerMove(event: PointerEvent) {
  if (!pointerParent) return;
  const rect = pointerParent.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  tx = (((event.clientX - rect.left) / rect.width) * 2 - 1) * 6;
  ty = (((event.clientY - rect.top) / rect.height) * 2 - 1) * 6;
}

function handlePointerLeave() {
  tx = 0;
  ty = 0;
}

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionQuery.addEventListener('change', scheduleDraw);
  document.addEventListener('visibilitychange', scheduleDraw);

  pointerParent = hostRef.value?.parentElement ?? null;
  pointerParent?.addEventListener('pointermove', handlePointerMove, { passive: true });
  pointerParent?.addEventListener('pointerleave', handlePointerLeave);

  if (canvasRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncCanvasSize);
    resizeObserver.observe(canvasRef.value);
  }
  syncCanvasSize();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  resizeObserver?.disconnect();
  motionQuery?.removeEventListener('change', scheduleDraw);
  document.removeEventListener('visibilitychange', scheduleDraw);
  pointerParent?.removeEventListener('pointermove', handlePointerMove);
  pointerParent?.removeEventListener('pointerleave', handlePointerLeave);
});

watch(
  () => [props.active, props.midnight],
  () => {
    scheduleDraw();
  },
);
</script>
