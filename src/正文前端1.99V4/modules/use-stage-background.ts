import { computed, ref, watch } from 'vue';
import type { ComputedRef } from 'vue';
import type { MobileStageSceneView } from '../mobile/scene-runtime';
import { defaultStageBackgroundUrl } from '../engine/stage-backgrounds';

/** Desktop GAL, mobile GAL and the chat backdrop share one loading/fallback path. */
export function useStageBackground(sceneView: ComputedRef<MobileStageSceneView>) {
  const fallbackIndex = ref(0);
  const version = computed<{ location: string; urls: string[] }>(previous => {
    const { locationLabel: location, backgroundUrls } = sceneView.value;
    if (previous?.location === location && previous.urls.length === backgroundUrls.length &&
        previous.urls.every((url, index) => url === backgroundUrls[index])) return previous;
    return { location, urls: [...backgroundUrls] };
  });
  watch(version, () => { fallbackIndex.value = 0; }, { flush: 'sync' });

  const stageSceneBackgroundUrl = computed(() => version.value.urls[fallbackIndex.value] ?? defaultStageBackgroundUrl);
  function handleSceneBackgroundError() {
    if (fallbackIndex.value < version.value.urls.length - 1) fallbackIndex.value += 1;
  }
  return { stageSceneBackgroundUrl, handleSceneBackgroundError };
}
