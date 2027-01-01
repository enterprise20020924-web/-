import type { MapIntro3DOptions } from './map-intro-3d';
import { loadIntroImage, loadThreeIntroRuntime, prepareThreeIntro, waitForIntroFonts } from './shared-three-loader';

export function createMapIntro3D(host: HTMLElement, options: MapIntro3DOptions) {
  const doc = host.ownerDocument;
  return prepareThreeIntro(async resources => {
    const { signal } = resources;
    const [{ initializeMapIntro }, runtime, relief] = await Promise.all([
      import(/* webpackChunkName: "map-intro-3d" */ './map-intro-3d'),
      loadThreeIntroRuntime(signal),
      loadIntroImage(doc, options.reliefUrl, 4000, signal).then(image => {
        if (image && !signal.aborted) options.onSurvey?.(image);
        return image;
      }),
      waitForIntroFonts(doc, 180, signal),
    ]);
    signal.throwIfAborted();
    if (!host.isConnected || !relief) throw new Error('Campus relief or host unavailable');
    return initializeMapIntro(host, options, resources, runtime, relief);
  });
}
