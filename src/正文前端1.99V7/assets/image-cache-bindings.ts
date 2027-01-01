import type { ImageAssetResolver } from './persistent-image-cache';

type Release = () => void;
interface ImageRequest { source: string; release?: Release; ready?: Promise<void> }
interface Binding { shown?: Release; request?: ImageRequest }

/** The bound element keeps its listeners, attributes and last painted pixels across a source change. */
export function bindCachedImages(target: Window, resolver: ImageAssetResolver): () => void {
  const realm = target as Window & typeof globalThis;
  const prototype = realm.HTMLImageElement.prototype;
  const src = Object.getOwnPropertyDescriptor(prototype, 'src')!;
  const setAttributeDescriptor = Object.getOwnPropertyDescriptor(prototype, 'setAttribute');
  const removeAttributeDescriptor = Object.getOwnPropertyDescriptor(prototype, 'removeAttribute');
  const originalSetAttribute = prototype.setAttribute;
  const originalRemoveAttribute = prototype.removeAttribute;
  const originalDecode = prototype.decode;
  const bindings = new WeakMap<HTMLImageElement, Binding>();
  const leases = new Set<Binding>();
  let disposed = false;

  function release(binding: Binding) {
    binding.shown?.();
    binding.request?.release?.();
    binding.shown = binding.request = undefined;
    leases.delete(binding);
  }
  // Detached Image instances and nodes adopted into another frame have the same ownership as mounted nodes.
  const collected = new FinalizationRegistry(release);
  function unbind(image: HTMLImageElement) {
    const binding = bindings.get(image);
    if (!binding) return;
    collected.unregister(binding);
    release(binding);
    bindings.delete(image);
  }

  function setSource(image: HTMLImageElement, source: string) {
    if (!resolver.handles(source)) {
      unbind(image);
      src.set!.call(image, source);
      return;
    }
    let binding = bindings.get(image);
    if (!binding) {
      binding = {};
      bindings.set(image, binding);
      leases.add(binding);
      collected.register(image, binding, binding);
    }
    binding.request?.release?.();
    const request: ImageRequest = { source, release: resolver.retain(source) };
    binding.request = request;
    const priority = image.fetchPriority === 'low' ? 'low' : 'high';
    image.fetchPriority = priority;
    const current = () => !disposed && binding.request === request;
    const commit = (url: string) => {
      src.set!.call(image, url);
      binding.shown?.();
      binding.shown = request.release;
      request.release = undefined;
    };
    const existing = resolver.peek(source);
    if (existing) {
      commit(existing);
      return;
    }

    const next = new realm.Image();
    next.fetchPriority = priority;
    const decode = (url: string) => {
      src.set!.call(next, url);
      return originalDecode.call(next);
    };
    request.ready = (async () => {
      let url: string;
      try {
        url = await resolver.resolve(source, decode, priority);
      } catch {
        if (!current()) return;
        // A native image request can still display a server that disallows reading its response with fetch.
        request.release?.();
        request.release = undefined;
        try {
          await decode(source);
          url = source;
        } catch (error) {
          if (current()) image.dispatchEvent(new realm.Event('error'));
          throw error;
        }
      }
      if (current()) commit(url);
    })();
    // DOM callers may consume only the load/error event, or explicitly await img.decode().
    void request.ready.catch(() => undefined);
  }

  const descriptor: PropertyDescriptor = {
    ...src,
    get(this: HTMLImageElement) {
      return bindings.get(this)?.request?.source ?? src.get!.call(this);
    },
    set(this: HTMLImageElement, value: string) {
      setSource(this, String(value));
    },
  };
  const setAttribute: typeof originalSetAttribute = function (this: HTMLImageElement, name, value) {
    if (name.toLowerCase() === 'src') setSource(this, String(value));
    else originalSetAttribute.call(this, name, value);
  };
  const removeAttribute: typeof originalRemoveAttribute = function (this: HTMLImageElement, name) {
    if (name.toLowerCase() === 'src') unbind(this);
    originalRemoveAttribute.call(this, name);
  };
  const decode = function (this: HTMLImageElement) {
    const ready = bindings.get(this)?.request?.ready;
    return ready ? ready.then(() => originalDecode.call(this)) : originalDecode.call(this);
  };
  Object.defineProperty(prototype, 'src', descriptor);
  prototype.setAttribute = setAttribute;
  prototype.removeAttribute = removeAttribute;
  prototype.decode = decode;
  return () => {
    disposed = true;
    for (const binding of leases) {
      collected.unregister(binding);
      release(binding);
    }
    if (Object.getOwnPropertyDescriptor(prototype, 'src')?.set === descriptor.set) {
      Object.defineProperty(prototype, 'src', src);
    }
    if (prototype.setAttribute === setAttribute) {
      if (setAttributeDescriptor) Object.defineProperty(prototype, 'setAttribute', setAttributeDescriptor);
      else Reflect.deleteProperty(prototype, 'setAttribute');
    }
    if (prototype.removeAttribute === removeAttribute) {
      if (removeAttributeDescriptor) Object.defineProperty(prototype, 'removeAttribute', removeAttributeDescriptor);
      else Reflect.deleteProperty(prototype, 'removeAttribute');
    }
    if (prototype.decode === decode) prototype.decode = originalDecode;
  };
}
