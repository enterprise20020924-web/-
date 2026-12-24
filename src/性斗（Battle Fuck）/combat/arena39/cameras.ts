import sun from './shots/court-day.webp?asset-url';
import sunset from './shots/court-dusk.webp?asset-url';
import moon from './shots/court-night.webp?asset-url';
import skyA from './shots/dome-day.webp?asset-url';
import skyB from './shots/dome-dusk.webp?asset-url';
import skyC from './shots/dome-night.webp?asset-url';
import gateA from './shots/entry-day.webp?asset-url';
import gateB from './shots/entry-dusk.webp?asset-url';
import gateC from './shots/entry-night.webp?asset-url';
import day from './shots/approach-day.webm?asset-url';
import tallDay from './shots/approach-tall-day.webm?asset-url';
import dusk from './shots/approach-dusk.webm?asset-url';
import tallDusk from './shots/approach-tall-dusk.webm?asset-url';
import tallNight from './shots/approach-tall-night.webm?asset-url';
import night from './shots/approach-night.webm?asset-url';

export { default as abyss } from './actors/abyss.webp?asset-url';
export { default as crane } from './actors/crane.webp?asset-url';
export { default as lastStar } from './actors/last-star.webm?asset-url';
export { default as padStandby } from './actors/pad-standby.webp?asset-url';
export { default as padZero } from './actors/pad-zero.webp?asset-url';
export const approach = { daylight: day, dusk, night };
export const verticalApproach = { daylight: tallDay, dusk: tallDusk, night: tallNight };
export const shots = {
  court: { daylight: sun, dusk: sunset, night: moon },
  dome: { daylight: skyA, dusk: skyB, night: skyC },
  entry: { daylight: gateA, dusk: gateB, night: gateC },
} as const;
