import { onScopeDispose, shallowRef } from 'vue';
import { campusImageUrl } from './generated/campus-image-payload';

export { campusImageUrl };

// CSS masks, SVG images and WebGL textures can use one download across documents.
export function useCampusOverlay(url: string) {
  const source = shallowRef<string>();
  const lifetime = new AbortController();
  let pending: Promise<string> | undefined;
  async function fetchSource() {
    const response = await fetch(url, { signal: lifetime.signal });
    if (!response.ok) throw new Error(`地图图层读取失败 (${response.status})`);
    const blob = await response.blob();
    lifetime.signal.throwIfAborted();
    return source.value = URL.createObjectURL(blob);
  }
  onScopeDispose(() => {
    lifetime.abort();
    if (source.value) URL.revokeObjectURL(source.value);
  });
  return {
    source,
    load: () => pending ??= fetchSource().catch(error => {
      pending = undefined;
      throw error;
    }),
  };
}

export function createCampusImage(url: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  return image;
}

