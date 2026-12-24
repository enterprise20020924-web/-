// The fullscreen host maps physical insets into the current stage orientation.
export function bindStageSafeArea(host: HTMLElement, target: () => HTMLElement | null | undefined) {
  const root = host.ownerDocument.documentElement;
  function sync() {
    const element = target();
    if (!element) return;
    const styles = getComputedStyle(host);
    for (const side of ['top', 'right', 'bottom', 'left']) {
      const key = `--bp-safe-${side}`;
      element.style.setProperty(key, styles.getPropertyValue(key).trim() || '0px');
    }
  }
  const resize = new ResizeObserver(sync);
  const insets = new MutationObserver(sync);
  resize.observe(host);
  insets.observe(root, { attributes: true, attributeFilter: ['style'] });
  host.addEventListener('load', sync);
  sync();
  return () => {
    resize.disconnect();
    insets.disconnect();
    host.removeEventListener('load', sync);
  };
}
