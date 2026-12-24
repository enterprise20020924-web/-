import type { Tab } from './stage-types';

export const slots: Tab[] = ['skills', 'items', 'standby', 'special'];
export const dial = { width: 640, height: 460, x: 320, y: 230, track: 108 };
export const angles: Record<Tab, number> = {
  skills: -139,
  items: 153,
  standby: -27,
  special: 52,
  equipment: -91,
  ultimate: 99,
};
export const stellarDial = { width: 640, height: 460, x: 152, y: -73, track: 405 };
export const stellarAngles: Record<Tab, number> = {
  skills: 60,
  items: 36,
  standby: 83,
  special: 103,
  equipment: 19,
  ultimate: 49,
};
const rad = Math.PI / 180;
export const point = (r: number, a: number) => [r * Math.cos(a * rad), r * Math.sin(a * rad)];
export const xy = (r: number, a: number) =>
  point(r, a)
    .map(v => v.toFixed(2))
    .join(' ');
export const arc = (r: number, a: number, b: number) =>
  'M' + xy(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + xy(r, b);
export const shortestTurn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export function resolveBearing(x: number, y: number, extra: Tab[] = [], stellar = false) {
  const center = stellar ? stellarDial : dial;
  const stops = stellar ? stellarAngles : angles;
  const raw = Math.atan2(y - center.y, x - center.x) / rad;
  let command: Tab = 'skills',
    distance = 360;
  for (const key of extra.length && !stellar ? [...slots, ...extra] : slots) {
    const difference = shortestTurn(raw, stops[key]);
    if (Math.abs(difference) < Math.abs(distance)) {
      distance = difference;
      command = key;
    }
  }
  const t = Math.max(0, Math.min(1, (Math.abs(distance) - 4) / 11));
  return { command, angle: raw + distance * (1 - t * t * (3 - 2 * t)), radius: Math.hypot(x - center.x, y - center.y) };
}
export function socketStyle(key: Tab, stellar = false) {
  const center = stellar ? stellarDial : dial;
  const r = stellar && key === 'ultimate' ? 258 : center.track;
  const [x, y] = point(r, stellar ? stellarAngles[key] : angles[key]);
  return { left: ((center.x + x) * 100) / center.width + '%', top: ((center.y + y) * 100) / center.height + '%' };
}

export const marks = (major: boolean) =>
  Array.from({ length: 80 }, (_, i) => {
    if ((i % 5 === 0) !== major) return '';
    return 'M' + xy(major ? 69 : 74, 4.5 * i) + 'L' + xy(78, 4.5 * i);
  }).join('');

// Closed-form damping keeps the same response on displays with different refresh rates.
export function advanceNeedle(position: number, velocity: number, target: number, seconds: number) {
  const k = 41;
  const distance = position - target;
  const attenuation = Math.exp(-k * seconds);
  const slope = velocity + k * distance;
  return {
    position: target + (distance + slope * seconds) * attenuation,
    velocity: (velocity - k * slope * seconds) * attenuation,
  };
}
