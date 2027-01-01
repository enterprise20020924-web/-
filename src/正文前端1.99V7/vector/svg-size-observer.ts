import { shallowRef, watch, watchPostEffect, type Ref } from 'vue';

type WriteSize = (rect: DOMRectReadOnly) => void;

interface SharedObserver {
  observer: ResizeObserver;
  subscribers: Map<Element, Set<WriteSize>>;
}

const observers = new WeakMap<Window, SharedObserver>();

export function subscribeSvgSize(target: Element, write: WriteSize) {
  const view = target.ownerDocument.defaultView!;
  let shared = observers.get(view);
  if (!shared) {
    const subscribers = new Map<Element, Set<WriteSize>>();
    const observer = new view.ResizeObserver(entries => {
      const batch = entries.map(({ target }) => ({
        rect: target.getBoundingClientRect(),
        writers: subscribers.get(target)!,
      }));
      for (const { rect, writers } of batch) {
        for (const writer of writers) writer(rect);
      }
    });
    shared = { observer, subscribers };
    observers.set(view, shared);
  }

  const { observer, subscribers } = shared;
  let writers = subscribers.get(target);
  if (!writers) {
    writers = new Set();
    subscribers.set(target, writers);
    observer.observe(target);
  }
  writers.add(write);

  return () => {
    if (!writers.delete(write) || writers.size) return;
    observer.unobserve(target);
    subscribers.delete(target);
    if (!subscribers.size) {
      observer.disconnect();
      observers.delete(view);
    }
  };
}

export function observeSvgSize(surface: Readonly<Ref<Element | null>>, initial = { width: 0, height: 0 }) {
  const width = shallowRef(initial.width);
  const height = shallowRef(initial.height);
  watch(surface, (target, _, onCleanup) => {
    if (!target) return;
    if (width.value <= 0) width.value = initial.width;
    if (height.value <= 0) height.value = initial.height;
    onCleanup(subscribeSvgSize(target, rect => {
      if (rect.width <= 0 || rect.height <= 0) return;
      width.value = rect.width;
      height.value = rect.height;
    }));
  }, { flush: 'post' });
  return { width, height };
}

interface SvgDefinition {
  id: string;
  markup: string;
}

interface RootDefinitions {
  defs: SVGDefsElement;
  entries: Map<SvgDefinition, { element: Element; users: number }>;
}

const definitions = new WeakMap<Document | ShadowRoot, RootDefinitions>();

export function useSharedSvgDefinition(surface: Readonly<Ref<SVGSVGElement | null>>, definition: () => SvgDefinition) {
  watchPostEffect(onCleanup => {
    const target = surface.value;
    if (!target) return;
    const doc = target.ownerDocument;
    const root = target.getRootNode() as Document | ShadowRoot;
    let library = definitions.get(root);
    if (!library) {
      const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '0');
      svg.setAttribute('height', '0');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none';
      const defs = doc.createElementNS('http://www.w3.org/2000/svg', 'defs');
      svg.appendChild(defs);
      (root === doc ? doc.body : root).appendChild(svg);
      library = { defs, entries: new Map() };
      definitions.set(root, library);
    }
    const { defs, entries } = library;
    const spec = definition();
    let entry = entries.get(spec);
    if (!entry) {
      defs.insertAdjacentHTML('beforeend', spec.markup);
      const element = defs.lastElementChild!;
      element.id = spec.id;
      entry = { element, users: 0 };
      entries.set(spec, entry);
    }
    entry.users++;
    onCleanup(() => {
      if (--entry.users) return;
      entry.element.remove();
      entries.delete(spec);
      if (!entries.size) {
        defs.ownerSVGElement!.remove();
        definitions.delete(root);
      }
    });
  });
}
