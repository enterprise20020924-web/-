import { onScopeDispose, shallowRef } from 'vue';
import { campusImageUrl } from './generated/campus-image-payload';

export { campusImageUrl };

// CSS masks, SVG images and WebGL textures reuse one session Blob URL across map reopens.
const campusOverlayUrls = new Map<string, string>();
const campusOverlayLoads = new Map<string, Promise<string>>();

function loadCampusOverlayUrl(url: string): Promise<string> {
  const cached = campusOverlayUrls.get(url);
  if (cached) return Promise.resolve(cached);
  let pending = campusOverlayLoads.get(url);
  if (!pending) {
    pending = fetch(url, { cache: 'force-cache' })
      .then(async response => {
        if (!response.ok) throw new Error(`地图图层读取失败 (${response.status})`);
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        campusOverlayUrls.set(url, objectUrl);
        return objectUrl;
      })
      .finally(() => {
        campusOverlayLoads.delete(url);
      });
    campusOverlayLoads.set(url, pending);
  }
  return pending;
}

export function useCampusOverlay(url: string) {
  const source = shallowRef<string | undefined>(campusOverlayUrls.get(url));
  let disposed = false;
  onScopeDispose(() => {
    disposed = true;
  });
  return {
    source,
    load: async () => {
      const objectUrl = await loadCampusOverlayUrl(url);
      if (!disposed) source.value = objectUrl;
      return objectUrl;
    },
  };
}

export function createCampusImage(url: string) {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  return image;
}

