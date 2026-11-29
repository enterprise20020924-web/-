import { campusImageUrl } from './generated/campus-image-payload';

let artwork: Promise<string> | null = null;
let decoded = false;
let decodedImage: HTMLImageElement | null = null;
export const isCampusMapArtworkReady = () => decoded;
export const getCampusMapArtworkImage = () => decodedImage;
export function loadCampusMapArtwork() {
  if (artwork === null) {
    artwork = Promise.resolve()
      .then(async () => {
        const image = new Image();
        image.crossOrigin = 'anonymous';
        image.src = campusImageUrl;
        await image.decode();
        decoded = true;
        decodedImage = image;
        return campusImageUrl;
      })
      .catch(error => {
        artwork = null;
        throw error;
      });
  }
  return artwork;
}
