import { isPresetPanelSource } from '../engine/preset-panels';
import type { ContentRendererContext } from '../types/content-renderer';

export function findPanelSources(
  root: HTMLElement,
  context: ContentRendererContext,
  kind: 'choices' | 'variables',
) {
  const selector =
    kind === 'choices'
      ? 'choice, option, w2p, option_analysis, choice_analysis, w2p_analysis'
      : 'updatevariable, jsonpatch';
  const outsideNarrative = (element: HTMLElement) => {
    if (element.closest('[data-baipo-content-renderer-hidden], .TH-render')) return false;
    const pre = element.closest('pre');
    return !(pre && isPresetPanelSource(pre)) && !Array.from(element.querySelectorAll('pre')).some(isPresetPanelSource);
  };
  const tagged = [...root.querySelectorAll<HTMLElement>(selector)].filter(outsideNarrative);
  // Some message formatters unwrap custom tags; locate their remaining text blocks.
  const normalize = (text: string) => text.replace(/\s+/g, '');
  const needles =
    kind === 'choices'
      ? [
          ...context.choice_options.map(option => normalize(option.text)),
          ...(context.choice_analysis ?? '')
            .split('\n')
            .map(line => normalize(line.replace(/^\s*[-*+]\s+/, '')))
            .filter(Boolean),
        ]
      : context.json_patch_blocks.map(normalize);
  const matches = [...root.querySelectorAll<HTMLElement>('p, pre, code, li, ul, ol')].filter(element => {
    if (!outsideNarrative(element) || element.querySelector('iframe')) return false;
    const text = normalize(element.textContent ?? '');
    return needles.some(needle => needle.length > 0 && text.includes(needle));
  });
  const originals = new Set([...tagged, ...matches]);
  return [...originals].filter(element => {
    for (let parent = element.parentElement; parent && parent !== root; parent = parent.parentElement) {
      if (originals.has(parent)) return false;
    }
    return true;
  });
}

export function hidePanelSources(root: HTMLElement, originals: Iterable<HTMLElement>) {
  const hiddenElements: Array<{ element: HTMLElement; display: string; priority: string }> = [];
  function hideOriginalElement(element: HTMLElement) {
    hiddenElements.push({
      element,
      display: element.style.getPropertyValue('display'),
      priority: element.style.getPropertyPriority('display'),
    });
    element.style.setProperty('display', 'none', 'important');
  }
  for (const element of originals) hideOriginalElement(element);
  for (const paragraph of root.querySelectorAll<HTMLElement>(':scope > p')) {
    if (
      root.ownerDocument.defaultView!.getComputedStyle(paragraph).display !== 'none' &&
      !paragraph.querySelector(
        'iframe, [data-bp-detached-panel], img, svg, video, audio, button, input, textarea',
      ) &&
      !paragraph.innerText.trim()
    ) {
      hideOriginalElement(paragraph);
    }
  }
  return () => {
    for (const { element, display, priority } of hiddenElements) element.style.setProperty('display', display, priority);
  };
}
