const crest = {
  duo: 'M0 38C118 12 208 75 315 75S513 39 600 39S781 79 894 79S1115 46 1200 9',
  solo: 'M0 40C118 9 185 39 305 48S515 78 600 78S821 36 900 36S1114 44 1200 9',
  trio: 'M0 32C90 5 177 78 255 78S475 61 600 69S845 80 942 80S1121 45 1200 9',
  scene: 'M0 55C110 16 196 28 307 31S516 53 600 53S805 85 923 83S1110 60 1200 9',
};
export function waterProfile(frame: string) {
  if (frame === 'two') return crest.duo;
  if (frame === 'three') return crest.trio;
  if (frame === 'single' || frame === 'close') return crest.solo;
  return crest.scene;
}
