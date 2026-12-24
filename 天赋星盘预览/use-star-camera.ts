import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue';
import { WORLD, NODES } from './reference-data.mjs';

export type StarView = { x: number; y: number; scale: number };
type Point = { x: number; y: number };

export function useStarCamera(
  element: Ref<HTMLElement | null>,
  worldLayer: Ref<HTMLElement | null>,
  zoomLabel: Ref<HTMLElement | null>,
  initialView?: StarView | null,
  pelagic = false,
) {
  const cam = { x: 0, y: 0, scale: 0.7, width: 0, height: 0 };
  const dragging = ref(false),
    moving = ref(false),
    interacting = ref(false);
  const pointers = new Map<number, Point>();
  const ownerWin = () => element.value?.ownerDocument.defaultView ?? window;
  let observer: ResizeObserver | undefined;
  let frame = 0,
    motionTimer = 0,
    idleTimer = 0;
  let totalTravel = 0,
    pinchDistance = 0,
    suppressClickUntil = 0;
  let pinchMiddle = { x: 0, y: 0 };
  let gestureBounds: DOMRect;
  let firstFit = true;

  const lowLandscape = () => cam.height > 0 && cam.height <= 520 && cam.width >= 560;
  function overviewScale() {
    if (!cam.width || !cam.height) return 0.28;
    if (pelagic) return Math.max(0.12, Math.min((cam.width - 28) / 1318, (cam.height - 12) / 855, 1.5));
    const overlay = cam.width > 600 && !lowLandscape() ? Math.min(224, cam.height / 2) : 0;
    return Math.min(
      cam.width / (WORLD.width + 96),
      cam.height / (WORLD.height + 140),
      (cam.height - overlay) / WORLD.height,
      1.4,
    );
  }
  function clampScale(scale: number) {
    return Math.max(Math.min(0.28, overviewScale()), Math.min(1.65, scale));
  }
  function flushTransform() {
    if (frame) return;
    frame = ownerWin().requestAnimationFrame(() => {
      frame = 0;
      if (worldLayer.value) {
        worldLayer.value.style.transform = `translate3d(${cam.x.toFixed(2)}px, ${cam.y.toFixed(2)}px, 0) scale(${cam.scale.toFixed(5)})`;
      }
      const percent = String(Math.round(cam.scale * 100));
      if (zoomLabel.value && zoomLabel.value.textContent !== percent) zoomLabel.value.textContent = percent;
    });
  }
  function clampPan() {
    cam.x = Math.min(cam.width - 70, Math.max(70 - WORLD.width * cam.scale, cam.x));
    cam.y = Math.min(cam.height - 70, Math.max(70 - WORLD.height * cam.scale, cam.y));
    flushTransform();
  }
  function beginInteraction() {
    if (!interacting.value) interacting.value = true;
    ownerWin().clearTimeout(idleTimer);
  }
  function settle() {
    if (moving.value || pointers.size) return;
    ownerWin().clearTimeout(idleTimer);
    idleTimer = ownerWin().setTimeout(() => {
      interacting.value = false;
    }, 140);
  }
  function animateView() {
    beginInteraction();
    moving.value = true;
    ownerWin().clearTimeout(motionTimer);
    motionTimer = ownerWin().setTimeout(() => {
      moving.value = false;
      settle();
    }, 280);
  }
  function interruptMotion() {
    if (!moving.value || !worldLayer.value) return;
    const win = ownerWin();
    const matrix = new win.DOMMatrixReadOnly(win.getComputedStyle(worldLayer.value).transform);
    cam.x = matrix.e;
    cam.y = matrix.f;
    cam.scale = matrix.a;
    win.clearTimeout(motionTimer);
    moving.value = false;
    flushTransform();
  }
  function center(x: number, y: number, scale = cam.scale, animate = true) {
    if (animate) animateView();
    cam.scale = clampScale(scale);
    cam.x = cam.width / 2 - x * cam.scale;
    cam.y = cam.height / 2 - y * cam.scale;
    clampPan();
  }
  function fit(animate = true) {
    center(WORLD.x, WORLD.y, overviewScale(), animate);
  }
  function captureView(): StarView | null {
    if (!cam.width || !cam.height) return null;
    return { x: (cam.width / 2 - cam.x) / cam.scale, y: (cam.height / 2 - cam.y) / cam.scale, scale: cam.scale };
  }
  function screenToWorld(clientX: number, clientY: number) {
    const rect = element.value!.getBoundingClientRect();
    return { x: (clientX - rect.left - cam.x) / cam.scale, y: (clientY - rect.top - cam.y) / cam.scale };
  }
  function worldToScreen(wx: number, wy: number) {
    const rect = element.value!.getBoundingClientRect();
    return { x: rect.left + cam.x + wx * cam.scale, y: rect.top + cam.y + wy * cam.scale };
  }
  function zoom(factor: number, anchor = { x: cam.width / 2, y: cam.height / 2 }, animate = false) {
    if (animate) animateView();
    else {
      interruptMotion();
      beginInteraction();
    }
    const scale = clampScale(cam.scale * factor);
    const ratio = scale / cam.scale;
    cam.x = anchor.x - (anchor.x - cam.x) * ratio;
    cam.y = anchor.y - (anchor.y - cam.y) * ratio;
    cam.scale = scale;
    clampPan();
    settle();
  }
  function focusBranch(branchId: string) {
    const nodes = NODES.filter(node => node.branch === branchId);
    if (!nodes.length) return fit();
    const minX = Math.min(...nodes.map(n => n.x)) - 90,
      maxX = Math.max(...nodes.map(n => n.x)) + 90;
    const minY = Math.min(...nodes.map(n => n.y)) - 90,
      maxY = Math.max(...nodes.map(n => n.y)) + 90;
    center((minX + maxX) / 2, (minY + maxY) / 2, Math.min(cam.width / (maxX - minX), cam.height / (maxY - minY), 1.35));
  }
  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    interruptMotion();
    gestureBounds = element.value!.getBoundingClientRect();
    pointers.set(event.pointerId, { x: event.clientX - gestureBounds.left, y: event.clientY - gestureBounds.top });
    if (pointers.size === 1) totalTravel = 0;
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      pinchMiddle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      beginInteraction();
    }
    if (!(event.target as Element).closest('button')) element.value?.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent) {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    const x = event.clientX - gestureBounds.left,
      y = event.clientY - gestureBounds.top;
    const dx = x - point.x,
      dy = y - point.y;
    point.x = x;
    point.y = y;
    if (pointers.size >= 2) {
      const [a, b] = pointers.values();
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
      if (pinchDistance > 0) zoom(distance / pinchDistance, pinchMiddle);
      cam.x += mx - pinchMiddle.x;
      cam.y += my - pinchMiddle.y;
      pinchDistance = distance;
      pinchMiddle.x = mx;
      pinchMiddle.y = my;
      totalTravel = 100;
    } else {
      totalTravel += Math.hypot(dx, dy);
      if (totalTravel <= 5) return;
      cam.x += dx;
      cam.y += dy;
    }
    if (!dragging.value) {
      dragging.value = true;
      beginInteraction();
    }
    if (!element.value?.hasPointerCapture(event.pointerId)) element.value?.setPointerCapture(event.pointerId);
    event.preventDefault();
    clampPan();
  }
  function endPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return;
    if (element.value?.hasPointerCapture(event.pointerId)) element.value.releasePointerCapture(event.pointerId);
    if (dragging.value) suppressClickUntil = ownerWin().performance.now() + 220;
    if (pointers.size < 2) pinchDistance = 0;
    if (!pointers.size) {
      dragging.value = false;
      if (interacting.value) settle();
    }
  }
  function onWheel(event: WheelEvent) {
    event.preventDefault();
    const rect = element.value!.getBoundingClientRect();
    zoom(Math.exp(-Math.max(-180, Math.min(180, event.deltaY)) * 0.002), {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  }
  const steps: Record<string, [number, number]> = {
    ArrowLeft: [60, 0],
    ArrowRight: [-60, 0],
    ArrowUp: [0, 60],
    ArrowDown: [0, -60],
  };
  function onKeydown(event: KeyboardEvent) {
    if (event.target !== element.value) return;
    if (steps[event.key]) {
      event.preventDefault();
      interruptMotion();
      beginInteraction();
      cam.x += steps[event.key][0];
      cam.y += steps[event.key][1];
      clampPan();
      settle();
    } else if (['+', '=', '-', '0', 'Home'].includes(event.key)) {
      event.preventDefault();
      if (event.key === '0' || event.key === 'Home') fit();
      else zoom(event.key === '-' ? 1 / 1.2 : 1.2, undefined, true);
    }
  }
  function resize(width: number, height: number) {
    if (width <= 0 || height <= 0 || (width === cam.width && height === cam.height)) return;
    const previous = firstFit ? initialView : captureView();
    const atOverview =
      previous &&
      Math.abs(previous.x - WORLD.x) < 0.01 &&
      Math.abs(previous.y - WORLD.y) < 0.01 &&
      Math.abs(previous.scale - overviewScale()) < 0.0001;
    cam.width = width;
    cam.height = height;
    if (!firstFit) {
      beginInteraction();
      settle();
    }
    if (atOverview) fit(false);
    else if (previous) center(previous.x, previous.y, previous.scale, false);
    else if (pelagic && width <= 600 && height > width) center(WORLD.x, WORLD.y, Math.min(0.84, width / 495), false);
    else if (pelagic) fit(false);
    else if (lowLandscape()) center(WORLD.x, WORLD.y, 0.8, false);
    else if (width <= 600) center(WORLD.x, WORLD.y, 1, false);
    else fit(false);
    firstFit = false;
  }
  // A panel can change the usable rectangle before ResizeObserver delivers its next entry.
  function refreshViewport() {
    const viewport = element.value;
    if (viewport) {
      const rect = viewport.getBoundingClientRect();
      resize(rect.width, rect.height);
    }
  }
  onMounted(() => {
    const win = ownerWin();
    const viewport = element.value!;
    resize(viewport.clientWidth, viewport.clientHeight);
    observer = new win.ResizeObserver(([entry]) => resize(entry.contentRect.width, entry.contentRect.height));
    observer.observe(viewport);
    win.addEventListener('pointerup', endPointer);
    win.addEventListener('pointercancel', endPointer);
  });
  onBeforeUnmount(() => {
    const win = ownerWin();
    observer?.disconnect();
    win.cancelAnimationFrame(frame);
    win.clearTimeout(motionTimer);
    win.clearTimeout(idleTimer);
    win.removeEventListener('pointerup', endPointer);
    win.removeEventListener('pointercancel', endPointer);
  });
  return {
    dragging,
    moving,
    interacting,
    fit,
    center,
    focusBranch,
    zoom,
    captureView,
    refreshViewport,
    screenToWorld,
    worldToScreen,
    getCameraSnapshot: () => ({ ...cam }),
    onPointerDown,
    onPointerMove,
    onWheel,
    onKeydown,
    canClick: () => ownerWin().performance.now() > suppressClickUntil,
  };
}
