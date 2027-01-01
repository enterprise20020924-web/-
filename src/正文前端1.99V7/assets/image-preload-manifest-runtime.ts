import { fetchGzipJson } from '../compressed-json';
import { IMAGE_PRELOAD_MANIFEST_URL } from './generated/image-preload-manifest-bundle';
import type { ImageAssetGroup, PreloadImageAsset } from './image-preload-types';

interface CompactPreloadManifest {
  g: ImageAssetGroup[];
  p: string[];
  r: Array<[number, number, string, string]>;
}

let cachedAssets: PreloadImageAsset[] | null = null;
let loadPromise: Promise<PreloadImageAsset[]> | null = null;

function expandManifest(data: CompactPreloadManifest): PreloadImageAsset[] {
  return data.r.map(([groupIdx, prefixIdx, tail, label]) => ({
    url: new URL(data.p[prefixIdx] + tail).href,
    label,
    group: data.g[groupIdx],
  }));
}

export function prepareForkImageAssets(): Promise<PreloadImageAsset[]> {
  if (cachedAssets !== null) return Promise.resolve(cachedAssets);
  loadPromise ??= fetchGzipJson<CompactPreloadManifest>(IMAGE_PRELOAD_MANIFEST_URL).then(
    data => {
      cachedAssets = expandManifest(data);
      return cachedAssets;
    },
    error => {
      loadPromise = null;
      throw error;
    },
  );
  return loadPromise;
}

export function getPreparedForkImageAssets(): PreloadImageAsset[] {
  return cachedAssets ?? [];
}
