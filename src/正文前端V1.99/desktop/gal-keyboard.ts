export interface GalKeyboardBinding {
  messageId: () => number;
  fullscreen: () => boolean;
  canHandle: () => boolean;
  isAtEnd: () => boolean;
  getRootElement: () => HTMLElement | null;
  advance: () => void;
  retreat: () => void;
  toggleDisplay?: () => boolean;
}

const CTRL_SKIP_DELAY_MS = 160;
const CTRL_SKIP_INTERVAL_MS = 95;
const activeBindings = new Set<GalKeyboardBinding>();

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  if (typeof el.tagName !== 'string') return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  if (typeof el.closest === 'function') {
    if (el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]')) {
      return true;
    }
  }
  return false;
}

function isInteractiveControl(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  if (typeof el.closest !== 'function') return false;
  return Boolean(el.closest('button, a[href], summary, [role="button"], [role="menuitem"], [role="tab"]'));
}

function hasBlockingHostModal(doc: Document | null | undefined): boolean {
  if (!doc || typeof doc.querySelectorAll !== 'function') return false;
  try {
    const view = doc.defaultView;
    const modals = doc.querySelectorAll<HTMLElement>('dialog[open], .popup');
    for (const el of modals) {
      if (view && typeof view.getComputedStyle === 'function') {
        const style = view.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
      }
      if (typeof el.getBoundingClientRect === 'function') {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function resolveActiveBinding(eventDoc: Document | null): GalKeyboardBinding | null {
  const candidates: GalKeyboardBinding[] = [];
  for (const binding of activeBindings) {
    if (binding.canHandle()) candidates.push(binding);
  }
  if (candidates.length === 0) return null;

  const fullscreenBinding = candidates.find(item => item.fullscreen());
  if (fullscreenBinding) return fullscreenBinding;

  const activeEl = eventDoc?.activeElement ?? null;
  if (activeEl) {
    const focused = candidates.find(item => {
      const root = item.getRootElement();
      return root !== null && (root === activeEl || root.contains(activeEl));
    });
    if (focused) return focused;
  }

  let latest = candidates[0];
  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i].messageId() > latest.messageId()) latest = candidates[i];
  }
  return latest;
}

export function installGalKeyboardNavigation(binding: GalKeyboardBinding): () => void {
  let skipDelayTimer: number | null = null;
  let skipIntervalTimer: number | null = null;
  const boundWindows = new Set<Window>();

  function stopCtrlSkip() {
    if (skipDelayTimer !== null) {
      window.clearTimeout(skipDelayTimer);
      skipDelayTimer = null;
    }
    if (skipIntervalTimer !== null) {
      window.clearInterval(skipIntervalTimer);
      skipIntervalTimer = null;
    }
  }

  function stepCtrlSkip() {
    if (!binding.canHandle() || binding.isAtEnd()) {
      stopCtrlSkip();
      return;
    }
    binding.advance();
    if (binding.isAtEnd()) stopCtrlSkip();
  }

  function startCtrlSkip() {
    if (skipDelayTimer !== null || skipIntervalTimer !== null) return;
    if (!binding.canHandle() || binding.isAtEnd()) return;
    skipDelayTimer = window.setTimeout(() => {
      skipDelayTimer = null;
      stepCtrlSkip();
      if (!binding.canHandle() || binding.isAtEnd()) return;
      skipIntervalTimer = window.setInterval(stepCtrlSkip, CTRL_SKIP_INTERVAL_MS);
    }, CTRL_SKIP_DELAY_MS);
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.isComposing || event.defaultPrevented) {
      stopCtrlSkip();
      return;
    }
    const targetDoc = (event.target as Node | null)?.ownerDocument ?? (event.currentTarget as Window | null)?.document ?? null;
    if (
      isEditableElement(event.target) ||
      isEditableElement(targetDoc?.activeElement ?? null) ||
      hasBlockingHostModal(targetDoc)
    ) {
      stopCtrlSkip();
      return;
    }

    if (resolveActiveBinding(targetDoc) !== binding) {
      stopCtrlSkip();
      return;
    }

    // 单按 Control 且持续按住时启动经典 Galgame 快进；任何组合快捷键立即取消快进并放行。
    if (event.key === 'Control') {
      if (event.altKey || event.shiftKey || event.metaKey) {
        stopCtrlSkip();
        return;
      }
      if (!event.repeat) startCtrlSkip();
      return;
    }

    // 按下了其他键（含 Ctrl+C / Ctrl+V / Ctrl+Enter 等组合键）时立即终止快进。
    stopCtrlSkip();
    if (event.ctrlKey || event.altKey || event.metaKey) return;

    if (event.key === 'h' || event.key === 'H') {
      if (!event.repeat && binding.toggleDisplay?.()) event.preventDefault();
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      binding.advance();
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      binding.retreat();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space') {
      if (isInteractiveControl(event.target) || isInteractiveControl(targetDoc?.activeElement ?? null)) return;
      event.preventDefault();
      binding.advance();
    }
  }

  function onKeyup(event: KeyboardEvent) {
    if (event.key === 'Control') stopCtrlSkip();
  }

  function onBlurOrHide() {
    stopCtrlSkip();
  }

  function attachWindow(win: Window | null | undefined) {
    if (!win || boundWindows.has(win)) return;
    try {
      win.addEventListener('keydown', onKeydown);
      win.addEventListener('keyup', onKeyup);
      win.addEventListener('blur', onBlurOrHide);
      boundWindows.add(win);
    } catch {
      // Cross-origin frame boundary.
    }
  }

  activeBindings.add(binding);
  const rootWin = binding.getRootElement()?.ownerDocument?.defaultView;
  attachWindow(rootWin);
  attachWindow(window);
  try {
    if (window.parent && window.parent !== window) attachWindow(window.parent);
  } catch {
    // Ignore cross-origin parent.
  }
  try {
    if (rootWin?.parent && rootWin.parent !== rootWin) attachWindow(rootWin.parent);
  } catch {
    // Ignore cross-origin parent.
  }

  return () => {
    activeBindings.delete(binding);
    stopCtrlSkip();
    for (const win of boundWindows) {
      try {
        win.removeEventListener('keydown', onKeydown);
        win.removeEventListener('keyup', onKeyup);
        win.removeEventListener('blur', onBlurOrHide);
      } catch {
        // Cross-origin frame boundary.
      }
    }
    boundWindows.clear();
  };
}
