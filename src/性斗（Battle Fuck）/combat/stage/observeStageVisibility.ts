export function observeStageVisibility(element: Element, changed: (visible: boolean) => void) {
  const doc = element.ownerDocument;
  let intersects = false;
  const update = () => changed(intersects && !doc.hidden);
  const observer = new IntersectionObserver(entries => {
    intersects = entries[entries.length - 1].isIntersecting;
    update();
  });
  observer.observe(element);
  doc.addEventListener('visibilitychange', update);
  return () => {
    observer.disconnect();
    doc.removeEventListener('visibilitychange', update);
  };
}
