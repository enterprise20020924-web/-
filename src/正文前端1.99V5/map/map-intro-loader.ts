import buildingIdsUrl from './generated/campus-building-ids.png?asset-url';
import type { MapIntro3DOptions } from './map-intro-3d';
import { loadIntroImage, loadThreeIntroRuntime, prepareThreeIntro, waitForIntroFonts } from './shared-three-loader';

export function createMapIntro3D(host: HTMLElement, options: MapIntro3DOptions) {
  const doc = host.ownerDocument;
  return prepareThreeIntro(async resources => {
    const { signal } = resources;
    const [{ initializeMapIntro }, runtime, blueprint, ids] = await Promise.all([
      import(/* webpackChunkName: "map-intro-3d" */ './map-intro-3d'),
      loadThreeIntroRuntime(signal),
      loadIntroImage(doc, options.blueprintUrl, 4000, signal),
      loadIntroImage(doc, buildingIdsUrl, 4000, signal),
      waitForIntroFonts(doc, 180, signal),
    ]);
    signal.throwIfAborted();
    if (!host.isConnected || !blueprint || !ids) throw new Error('Campus intro textures or host unavailable');
    return initializeMapIntro(host, options, resources, runtime, blueprint, ids);
  });
}
