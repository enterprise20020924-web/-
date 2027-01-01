import { grounds } from './hd2d/grounds';

export const MAP_ASPECT = grounds.width / grounds.height;
export const MAP_H = 11;
export const MAP_W = MAP_H * MAP_ASPECT;
export const FOV = 35;
export const halfFovTangent = Math.tan((FOV * Math.PI) / 360);
export const approachYaw = -0.115;
export const approachPitch = (aspect: number) => (aspect < 0.9 ? 0.51 : 0.69);
export const approachSouth = (worldY: number) => Math.min(0.95, Math.max(0, worldY + MAP_H * 0.41));
export const approachWest = 0.27;
export function approachDistance(aspect: number, endDistance: number) {
  const fit = Math.min(MAP_H, MAP_W / aspect) / (2 * halfFovTangent);
  return Math.min(endDistance * 0.82, fit * (aspect < 0.9 ? 0.88 : 0.73));
}

// The print and the GPU layer must agree at t=0, including on tall phone screens.
export function frameSurvey(canvas: HTMLCanvasElement, anchor: readonly [number, number], targetHeight: number) {
  const host = canvas.parentElement!;
  const height = host.clientHeight;
  if (!height || !host.clientWidth || !targetHeight) return;
  const aspect = host.clientWidth / height;
  const pitch = approachPitch(aspect);
  const zx = Math.sin(pitch) * Math.sin(approachYaw);
  const zy = -Math.sin(pitch) * Math.cos(approachYaw);
  const zz = Math.cos(pitch);
  const len = Math.hypot(zx, zz);
  const focal = height / (2 * halfFovTangent);
  const distance = approachDistance(aspect, (MAP_H * focal) / targetHeight);
  const g = MAP_H / canvas.height / distance;
  const k = g * focal;
  const x = canvas.width * (anchor[0] / grounds.width - approachWest / MAP_W);
  const north = 0.5 - anchor[1] / grounds.height;
  const y = canvas.height * (0.5 - north + approachSouth(north * MAP_H) / MAP_H);
  const matrix = [(k * zz) / len, (k * zx * zy) / len, 0, -g * zx, 0, k * len, 0, g * zy, 0, 0, 1, 0, 0, 0, 0, 1];
  canvas.style.transform = `matrix3d(${matrix.join(',')}) translate(${-x}px,${-y}px)`;
}

// Use the decoded relief map directly; its red channel identifies buildings, green is linework.
export function drawSurvey(canvas: HTMLCanvasElement, atlas: HTMLImageElement) {
  canvas.width = atlas.naturalWidth;
  canvas.height = atlas.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(atlas, 0, 0);
  const plate = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const p = plate.data;
  for (let i = 0; i < p.length; i += 4) {
    const masonry = p[i] !== 0;
    const edge = p[i + 1];
    const tone = p[i + 2];
    const level = edge * (masonry ? 0.87 : 0.52) + tone * (masonry ? 0.16 : 0.066);
    p[i] = 5 + 0.47 * level;
    p[i + 1] = 20 + 0.89 * level;
    p[i + 2] = 60 + level;
    p[i + 3] = edge || masonry ? 255 : 86;
  }
  ctx.putImageData(plate, 0, 0);
}
