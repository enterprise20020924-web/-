/** 酒馆助手挂载前是 pre，挂载后在原位包上一层 TH-render。 */
export function isPresetPanelSource(pre: Element) {
  return pre.tagName === 'PRE' && /<(?:!doctype\s+html\b|html[\s>]|head[\s>]|body[\s>])/i.test(pre.textContent ?? '');
}

function panelBranches(parent: ParentNode) {
  return Array.from(parent.children).flatMap(node => {
    const pre = node.matches('pre') ? node : Array.from(node.querySelectorAll('pre')).find(isPresetPanelSource);
    if (!pre || !isPresetPanelSource(pre)) return [];
    const isPanel = node === pre || node === pre.closest('.TH-render');
    return [{ node, source: pre.textContent, isPanel }];
  });
}

/** Replace the gaps in document order. Moving a mounted panel would reload its iframe. */
function updateChildren(root: Element, incoming: Element) {
  const existing = panelBranches(root);
  const liveRange = root.ownerDocument.createRange();
  liveRange.selectNodeContents(root);
  let start = 0;
  for (const panel of panelBranches(incoming)) {
    const index = existing.findIndex((item, i) => i >= start && item.source === panel.source &&
      item.isPanel === panel.isPanel && (item.isPanel || item.node.tagName === panel.node.tagName));
    if (index < 0) continue;
    const anchor = existing[index].node;
    liveRange.setEndBefore(anchor);
    liveRange.deleteContents();
    while (incoming.firstChild && incoming.firstChild !== panel.node) anchor.before(incoming.firstChild);
    if (!panel.isPanel) {
      for (const name of anchor.getAttributeNames()) {
        if (!panel.node.hasAttribute(name)) anchor.removeAttribute(name);
      }
      for (const { name, value } of Array.from(panel.node.attributes)) anchor.setAttribute(name, value);
      updateChildren(anchor, panel.node);
    }
    panel.node.remove();
    liveRange.setStartAfter(anchor);
    start = index + 1;
  }
  liveRange.setEnd(root, root.childNodes.length);
  liveRange.deleteContents();
  root.append(...Array.from(incoming.childNodes));
}

export function writeMessageDisplay(root: HTMLElement, html: string) {
  const incoming = root.ownerDocument.createElement('div');
  incoming.innerHTML = html;
  updateChildren(root, incoming);
}
