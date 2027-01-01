import { computed, onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue';
import { grounds,rasterScale } from './hd2d/grounds';

interface MapCameraOptions {
  viewport: Ref<HTMLElement | null>;
  reducedMotion: Ref<boolean>;
  fullIsland?: Ref<boolean>;
  artwork: Ref<{width: number; height: number}>;
  getSafeInsets: () => { left: number; right: number };
}

interface MapBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CameraPosition {
  zoom: number;
  x: number;
  y: number;
}

export interface MapCameraSnapshot {
  readonly zoom: number;
  readonly pan: Readonly<{ x: number; y: number }>;
  readonly viewportSize: Readonly<{ width: number; height: number }>;
  readonly baseSize: Readonly<{ width: number; height: number }>;
  readonly safeInsets: Readonly<{ left: number; right: number }>;
  readonly overviewZoom: number;
}

const CONTENT_LEFT = 100;
const CONTENT_RIGHT = 1655;
const CONTENT_TOP = 0;
const CONTENT_BOTTOM = 941;
const CONTENT_WIDTH = CONTENT_RIGHT - CONTENT_LEFT;
const CONTENT_HEIGHT = CONTENT_BOTTOM - CONTENT_TOP;
const DEFAULT_HEIGHT_MULTIPLIER = 1.1;
const MAX_ZOOM_MULTIPLIER = 2.6;
const CAMERA_DURATION = 380;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** A single interruptible camera keeps the raster, SVG hit areas and labels together. */
export function useMapCamera({ viewport, reducedMotion, fullIsland, artwork, getSafeInsets }: MapCameraOptions) {
  const position = shallowRef<CameraPosition>({ zoom: 1, x: 0, y: 0 });
  const zoom = computed(() => position.value.zoom);
  const pan = computed(() => ({ x: position.value.x, y: position.value.y }));
  const viewportSize = ref({ width: 1, height: 1 });
  const moving = ref(false);
  let animationFrame: number | null = null;
  let animationWindow: Window | null = null;
  let animationTarget: CameraPosition | null = null;
  let disposed = false;
  let pendingInput: CameraPosition | null = null;
  let inputFrame = 0;
  let inputView: Window | null = null;
  let inputRect: DOMRect | undefined;

  const safeInsets = computed(() => {
    const insets = getSafeInsets();
    const limit = Math.max(0, viewportSize.value.width - 1);
    const left = clamp(Number.isFinite(insets.left) ? insets.left : 0, 0, limit);
    const right = clamp(Number.isFinite(insets.right) ? insets.right : 0, 0, limit);
    const ratio = left + right > limit ? limit / (left + right) : 1;
    return { left: left * ratio, right: right * ratio };
  });
  const rightInset = computed(() => safeInsets.value.right);
  const visibleWidth = computed(() => Math.max(1, viewportSize.value.width - rightInset.value));
  const safeWidth = computed(() =>
    Math.max(1, viewportSize.value.width - safeInsets.value.left - safeInsets.value.right),
  );
  const centerX = computed(() => (safeInsets.value.left - safeInsets.value.right) / 2);
  const baseSize = computed(() => {
    const ratio = Math.min(viewportSize.value.width / artwork.value.width, viewportSize.value.height / artwork.value.height);
    return { width: artwork.value.width * ratio, height: artwork.value.height * ratio };
  });
  const fillZoom = computed(() =>
    Math.max(
      (visibleWidth.value / baseSize.value.width) * (artwork.value.width / CONTENT_WIDTH),
      (viewportSize.value.height / baseSize.value.height) * (artwork.value.height / CONTENT_HEIGHT),
    ),
  );
  const overviewZoom = computed(() =>
    fullIsland?.value ? 1 : Math.max(
      fillZoom.value,
      (viewportSize.value.height / baseSize.value.height) * (artwork.value.height / CONTENT_HEIGHT) * DEFAULT_HEIGHT_MULTIPLIER,
    ),
  );
  const maxZoom = computed(() => Math.max(overviewZoom.value * MAX_ZOOM_MULTIPLIER,
    fullIsland?.value ? (artwork.value.width===grounds.width ? Math.min(13,2.5*grounds.width*rasterScale/baseSize.value.width) : 1.25 * artwork.value.width / baseSize.value.width) : 0));
  const boardMetrics = computed(() => {
    const width = baseSize.value.width * zoom.value;
    const height = baseSize.value.height * zoom.value;
    const left = (viewportSize.value.width - width) / 2 + pan.value.x;
    const top = (viewportSize.value.height - height) / 2 + pan.value.y;
    return { width, height, left, top };
  });
  const boardStyle = computed(() => {
    const { width, height, left, top } = boardMetrics.value;
    return {
      width: `${width}px`,
      height: `${height}px`,
      transform: `translate3d(${left}px, ${top}px, 0)`,
    };
  });

  function constrain(position: CameraPosition): CameraPosition {
    const value = clamp(position.zoom, overviewZoom.value, maxZoom.value);
    const width = baseSize.value.width * value;
    const height = baseSize.value.height * value;
    const scale = width / artwork.value.width;
    const leftEdge = fullIsland?.value ? 0 : CONTENT_LEFT;
    const rightEdge = fullIsland?.value ? artwork.value.width : CONTENT_RIGHT;
    const maxPanX = (width - viewportSize.value.width) / 2 - leftEdge * scale;
    const minPanX = (viewportSize.value.width + width) / 2 - rightInset.value - rightEdge * scale;
    const maxPanY = (height - viewportSize.value.height) / 2 - CONTENT_TOP * scale;
    const minPanY = (viewportSize.value.height + height) / 2 - artwork.value.height * scale;
    const x = minPanX <= maxPanX ? clamp(position.x, minPanX, maxPanX) : (minPanX + maxPanX) / 2;
    const y = minPanY <= maxPanY ? clamp(position.y, minPanY, maxPanY) : (minPanY + maxPanY) / 2;
    return { zoom: value, x, y };
  }

  function atPosition(next: CameraPosition) {
    const current = position.value;
    return next.zoom === current.zoom && next.x === current.x && next.y === current.y;
  }

  function apply(next: CameraPosition) {
    if (!atPosition(next)) position.value = next;
  }

  function clearInput() {
    if (inputFrame) inputView!.cancelAnimationFrame(inputFrame);
    inputFrame = 0;
    inputRect = undefined;
    pendingInput = null;
    inputView = null;
  }

  function queueInput(next: CameraPosition) {
    pendingInput = constrain(next);
    if (inputFrame) return;
    cancel();
    if (atPosition(pendingInput)) {
      clearInput();
      return;
    }
    inputView = viewport.value!.ownerDocument.defaultView!;
    inputFrame = inputView.requestAnimationFrame(() => {
      apply(pendingInput!);
      inputFrame = 0;
      inputRect = undefined;
      pendingInput = null;
      inputView = null;
    });
  }

  function queuePan(dx: number, dy: number) {
    const from = pendingInput ?? position.value;
    queueInput({ zoom: from.zoom, x: from.x + dx, y: from.y + dy });
  }

  function queueZoom(factor: number, clientX: number, clientY: number) {
    const from = pendingInput ?? position.value;
    const next = from.zoom * factor;
    if (clamp(next, overviewZoom.value, maxZoom.value) === from.zoom) return queueInput(from);
    inputRect ??= viewport.value!.getBoundingClientRect();
    queueInput(zoomPosition(from, next, clientX, clientY, inputRect));
  }

  function cancel() {
    if (animationFrame !== null) animationWindow?.cancelAnimationFrame(animationFrame);
    animationFrame = null;
    animationWindow = null;
    animationTarget = null;
    moving.value = false;
  }

  function travelTo(position: CameraPosition, animated: boolean, exact = false, duration = CAMERA_DURATION) {
    if (disposed) return;
    clearInput();
    cancel();
    const target = exact ? position : constrain(position);
    const from = { zoom: zoom.value, x: pan.value.x, y: pan.value.y };
    const view = viewport.value?.ownerDocument.defaultView;
    if (
      !animated ||
      reducedMotion.value ||
      !view ||
      (Math.abs(target.zoom - from.zoom) < 0.0001 && Math.abs(target.x - from.x) + Math.abs(target.y - from.y) < 0.1)
    ) {
      apply(target);
      return;
    }

    animationWindow = view;
    animationTarget = target;
    moving.value = true;
    const startedAt = view.performance.now();
    const step = (now: number) => {
      const progress = clamp((now - startedAt) / Math.max(1, duration), 0, 1);
      const eased = 1 - (1 - progress) ** 5;
      apply(progress === 1 ? target : {
        zoom: from.zoom + (target.zoom - from.zoom) * eased,
        x: from.x + (target.x - from.x) * eased,
        y: from.y + (target.y - from.y) * eased,
      });
      if (progress < 1) animationFrame = view.requestAnimationFrame(step);
      else cancel();
    };
    animationFrame = view.requestAnimationFrame(step);
  }

  function clampPan() {
    cancel();
    apply(constrain({ zoom: zoom.value, ...pan.value }));
  }

  function resize() {
    // The dialog entrance scales its visual rect. Read layout dimensions so the
    // first camera position does not retain that temporary scale after entry.
    const width = viewport.value?.clientWidth ?? 0;
    const height = viewport.value?.clientHeight ?? 0;
    if (width <= 0 || height <= 0) return false;
    if (Math.abs(width - viewportSize.value.width) < 0.25 && Math.abs(height - viewportSize.value.height) < 0.25)
      return false;
    cancel();
    clearInput();
    viewportSize.value = { width, height };
    apply(constrain({ zoom: zoom.value, ...pan.value }));
    return true;
  }

  function resetView(animated = true, magnification = 1, duration = CAMERA_DURATION) {
    travelTo({ zoom: overviewZoom.value * magnification, x: -rightInset.value / 2, y: 0 }, animated, false, duration);
  }

  function focusPoint(
    point: readonly [number, number],
    magnification = 1,
    animated = true,
    duration = CAMERA_DURATION,
  ) {
    const [ax, ay] = point;
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) return;
    const value = clamp(overviewZoom.value * magnification, overviewZoom.value, maxZoom.value);
    const scale = (baseSize.value.width * value) / artwork.value.width;
    travelTo(
      {
        zoom: value,
        x: -rightInset.value / 2 + (artwork.value.width / 2 - ax) * scale,
        y: (artwork.value.height / 2 - ay) * scale,
      },
      animated,
      false,
      duration,
    );
  }

  function captureView(): MapCameraSnapshot {
    return {
      zoom: zoom.value,
      pan: { ...pan.value },
      viewportSize: { ...viewportSize.value },
      baseSize: { ...baseSize.value },
      safeInsets: { ...safeInsets.value },
      overviewZoom: overviewZoom.value,
    };
  }

  function restoreView(snapshot: MapCameraSnapshot, animated = true) {
    if (
      ![
        snapshot.zoom,
        snapshot.pan.x,
        snapshot.pan.y,
        snapshot.viewportSize.width,
        snapshot.viewportSize.height,
        snapshot.baseSize.width,
        snapshot.baseSize.height,
        snapshot.safeInsets.left,
        snapshot.safeInsets.right,
        snapshot.overviewZoom,
      ].every(Number.isFinite) ||
      snapshot.zoom <= 0 ||
      snapshot.viewportSize.width <= 0 ||
      snapshot.viewportSize.height <= 0 ||
      snapshot.baseSize.width <= 0 ||
      snapshot.baseSize.height <= 0 ||
      snapshot.overviewZoom <= 0
    )
      return;

    const sameFrame =
      Math.abs(snapshot.viewportSize.width - viewportSize.value.width) < 0.25 &&
      Math.abs(snapshot.viewportSize.height - viewportSize.value.height) < 0.25 &&
      Math.abs(snapshot.baseSize.width - baseSize.value.width) < 0.25 &&
      Math.abs(snapshot.baseSize.height - baseSize.value.height) < 0.25 &&
      Math.abs(snapshot.safeInsets.left - safeInsets.value.left) < 0.25 &&
      Math.abs(snapshot.safeInsets.right - safeInsets.value.right) < 0.25;
    if (sameFrame) {
      // An interrupted camera may be between the old and new safe-area limits.
      // Preserve the actual captured view instead of introducing a return jump.
      travelTo({ zoom: snapshot.zoom, ...snapshot.pan }, animated, true);
      return;
    }

    const previousScale = (snapshot.baseSize.width * snapshot.zoom) / artwork.value.width;
    const previousCenterX = (snapshot.safeInsets.left - snapshot.safeInsets.right) / 2;
    const artworkCenterX = artwork.value.width / 2 + (previousCenterX - snapshot.pan.x) / previousScale;
    const centerY = artwork.value.height / 2 - snapshot.pan.y / previousScale;
    const value = clamp(
      (snapshot.zoom / snapshot.overviewZoom) * overviewZoom.value,
      overviewZoom.value,
      maxZoom.value,
    );
    const scale = (baseSize.value.width * value) / artwork.value.width;
    // Keep the same artwork point in the new unobscured center, with the same
    // magnification relative to its overview rather than the old pixel size.
    travelTo(
      {
        zoom: value,
        x: centerX.value + (artwork.value.width / 2 - artworkCenterX) * scale,
        y: (artwork.value.height / 2 - centerY) * scale,
      },
      animated,
    );
  }

  function zoomPosition(from: CameraPosition, next: number, clientX?: number, clientY?: number, rect?: DOMRect) {
    const value = clamp(next, overviewZoom.value, maxZoom.value);
    const ratio = value / from.zoom;
    const x = clientX !== undefined && rect ? clientX - rect.left - viewportSize.value.width / 2 : centerX.value;
    const y = clientY !== undefined && rect ? clientY - rect.top - viewportSize.value.height / 2 : 0;
    return { zoom: value, x: x - (x - from.x) * ratio, y: y - (y - from.y) * ratio };
  }

  function zoomAt(next: number, clientX?: number, clientY?: number, animated = true) {
    if (!Number.isFinite(next)) return;
    const rect = clientX !== undefined || clientY !== undefined ? viewport.value?.getBoundingClientRect() : undefined;
    travelTo(zoomPosition(pendingInput ?? position.value, next, clientX, clientY, rect), animated);
  }

  function focusBounds(bounds: MapBounds, animated = true) {
    if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite)) return;
    if (bounds.width <= 0 || bounds.height <= 0) return;
    const scale = baseSize.value.width / artwork.value.width;
    // Keep automatic focus within the artwork's native resolution. Manual zoom
    // can go further, but selecting a small region should not magnify soft pixels.
    const focusLimit = Math.max(overviewZoom.value, Math.min(maxZoom.value, 1 / scale));
    const value = clamp(
      Math.min(
        (safeWidth.value * 0.86) / (bounds.width * scale),
        (viewportSize.value.height * 0.86) / (bounds.height * scale),
      ),
      overviewZoom.value,
      focusLimit,
    );
    travelTo(
      {
        zoom: value,
        x: centerX.value + (artwork.value.width / 2 - bounds.x - bounds.width / 2) * scale * value,
        y: (artwork.value.height / 2 - bounds.y - bounds.height / 2) * scale * value,
      },
      animated,
    );
  }

  function moveBy(dx: number, dy: number) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    travelTo({ zoom: zoom.value, x: pan.value.x + dx, y: pan.value.y + dy }, false);
  }

  const stopMotionWatch = watch(reducedMotion, value => {
    if (!value || !animationTarget) return;
    const target = animationTarget;
    cancel();
    apply(target);
  });

  function dispose() {
    disposed = true;
    clearInput();
    cancel();
    stopMotionWatch();
  }
  onScopeDispose(dispose);

  return {
    zoom,
    artwork,
    pan,
    viewportSize,
    baseSize,
    boardMetrics,
    boardStyle,
    overviewZoom,
    maxZoom,
    moving,
    resize,
    resetView,
    focusPoint,
    captureView,
    restoreView,
    zoomAt,
    focusBounds,
    moveBy,
    queuePan,
    queueZoom,
    clampPan,
    cancel,
    dispose,
  };
}
