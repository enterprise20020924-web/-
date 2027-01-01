// Touch uses the WebView's native scroll chain. A mouse can drag the phone preview too.
export function beginMousePan(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || event.button !== 0 || event.shiftKey) return;
  const area = event.currentTarget as HTMLElement;
  const target = event.target as Element;
  if (target.closest('a, input, textarea, select, .ticket-reel')) return;

  // Action panels live in a shadow root in the host, the stage lives one iframe below it.
  const root = area.getRootNode() as Document | ShadowRoot;
  const anchor = 'host' in root ? root.host : root.defaultView?.frameElement ?? area;
  const panel = target.closest('[data-panel-scroll]');
  const floor = panel ?? anchor.closest('#chat') ?? anchor.ownerDocument.scrollingElement;
  const inner = panel ? null : target.closest('.tide-line, .bp-chat-thread-viewport, pre');
  if (!floor || (floor.scrollHeight <= floor.clientHeight && (!inner || inner.scrollHeight <= inner.clientHeight))) return;

  event.preventDefault();
  target.setPointerCapture(event.pointerId);
  const drag = new AbortController();
  const options = { signal: drag.signal };
  let y = event.screenY;
  let moved = false;
  const move = (next: PointerEvent) => {
    if (next.pointerId !== event.pointerId) return;
    let delta = y - next.screenY;
    if (!moved) {
      if (Math.abs(delta) < 6 || Math.abs(delta) < Math.abs(next.screenX - event.screenX)) return;
      // End the drag on the non-interactive surface, not on the choice or portrait under the cursor.
      area.setPointerCapture(event.pointerId);
      moved = true;
    }
    y = next.screenY;
    if (inner) {
      const before = inner.scrollTop;
      inner.scrollTop += delta;
      delta -= inner.scrollTop - before;
    }
    if (delta) floor.scrollTop += delta;
  };
  const end = () => drag.abort();
  area.addEventListener('pointermove', move, options);
  area.addEventListener('pointerup', end, options);
  area.addEventListener('pointercancel', end, options);
}
