import type { Pt, Plot } from './glasswork';
export const survey = { width: 1672, height: 941 };
export const grounds = { width: 6400, height: 4400 };
export const rasterScale = 0.4;
// The paving, parcel survey and site finder share these ten-metre-aligned boundaries.
type Court = [west: number, south: number, east: number, north: number];
export const shoreLots: Court[] = [
  [-530, -570, -170, -450],
  [120, 680, 270, 730],
  [270, 680, 500, 730],
];
export const moorings: [number, number, number][] = [
  [-611, -663, 1],
  [-435, -697, -1],
  [-191, -693, 1],
  [-83, -625, -1],
  [107, -612, 1],
  [262, -626, 1],
  [479, -683, -1],
  [596, -537, 1],
  [610, 391, -1],
  [-554, 544, 1],
];
export const entrances: Record<string, Pt> = {
  teaching: [1000, 2216],
  services: [2245, 3271],
  hospital: [2245, 3120],
  library: [1015, 1570],
  shops: [1900, 2398],
  power: [3200, 1486],
  plaza: [3200, 2326],
  lake: [2495, 2058],
  gate: [3200, 3547],
  'dorm-a': [3920, 759],
  'dorm-b': [4350, 759],
  exchange: [5125, 933],
  clubs: [4020, 1744],
  arena: [5265, 1800],
  gym: [4880, 2701],
  pool: [5590, 2685],
  dojo: [4105, 2668],
  dining: [4335, 3260],
  underground: [5520, 3178],
  mountain: [1675, 930],
  shrine: [1675, 490],
  onsen: [1025, 795],
  tea: [2045, 614],
  beach: [5330, 3792],
  volleyball: [5505, 3503],
  rental: [5820, 3363],
};
const roomDoors: Partial<Record<number, Pt>> = {
  4: [1000, 2002],
  5: [1000, 3320],
  15: [3200, 675],
  16: [3200, 1110],
  17: [3200, 803],
  18: [3200, 716],
  24: [4120, 1434],
  26: [3925, 1971],
  27: [4280, 1964],
  45: [4305, 1648],
  46: [1675, 1055],
  30: [4915, 883],
  31: [5335, 883],
  34: [5680, 858],
};
export function streetAddress(landmark: string, room?: number) {
  return (room && roomDoors[room]) || entrances[landmark];
}
export function buildingAt(plots: Plot[], x: number, y: number) {
  for (const {
    footprint: [nw, , se],
    rise,
    id,
  } of plots) {
    if (id === 6 || x < nw[0] || x > se[0] || y < nw[1] - rise || y > se[1]) continue;
    if (id === 43 && y > 3240 && x > 1971) return 42;
    return id;
  }
}
export const regionCenters: Record<string, Pt> = {
  teaching: [1000, 2481],
  research: [1015, 1570],
  commercial: [1900, 1985],
  central: [3200, 2326],
  dormitory: [4135, 827],
  residence: [5125, 935],
  clubs: [4106, 1823],
  sports: [5265, 2130],
  services: [4335, 3260],
  mountain: [1675, 750],
  beach: [5469, 3725],
  underground: [5520, 3178],
};
export const campusSigns: Record<string, Pt> = {
  teaching: [1000, 2547],
  research: [1015, 1751],
  commercial: [1900, 2100],
  central: [3200, 2570],
  dormitory: [4105, 750],
  residence: [5195, 1121],
  clubs: [4106, 1850],
  sports: [5265, 2210],
  services: [4335, 3442],
  mountain: [1731, 849],
  beach: [5400, 3790],
  underground: [5520, 3169],
};
export const frames: Record<string, [number, number, number, number]> = {
  teaching: [310, 1810, 2610, 4050],
  research: [331, 1122, 1601, 1889],
  commercial: [1593, 1237, 2198, 2892],
  central: [2170, 554, 3780, 3650],
  dormitory: [3606, 185, 4550, 1161],
  residence: [4549, 185, 5968, 1204],
  clubs: [3755, 1202, 4550, 2302],
  sports: [3774, 1100, 5994, 2943],
  services: [3765, 2928, 4850, 3531],
  mountain: [438, 69, 2743, 1168],
  beach: [4696, 3190, 6324, 4220],
  underground: [5223, 3040, 5792, 3279],
};
// East-west avenues run at 408, 151, 12, -214 and -407 metres north of the fountain.
export const campusGrounds: Record<string, string[]> = {
  teaching: ['M390 1896H1600V2936H2595V3486H2450V4022H390Z'],
  research: ['M390 1163H1600V1896H390Z'],
  commercial: ['M1600 1163H2137V2936H1600Z'],
  central: ['M2137 1163H3054V594H3346V1163H3765V3486H3583V3656H3355V4395H3045V3656H2595V2936H2137Z'],
  dormitory: ['M3660 242H3790V208H4550V1163H3660Z'],
  residence: ['M4550 208H5720V348H5950V1163H4550Z'],
  clubs: ['M3765 1163H4550V2292H3765Z'],
  sports: ['M4550 1163H5950V2936H3765V2292H4550Z'],
  services: ['M3765 2936H4850V3486H3765Z'],
  mountain: ['M420 1093L668 649 986 280 1597 52 2165 96 2650 438 2800 1020 2450 1162H474Z'],
  beach: [
    'M4680 3835 5111 3321 5621 3241 6081 3203 6302 3321 6181 3732 6208 4118 5836 4200 5678 3991 5095 4188 4789 4112Z',
  ],
  underground: ['M4850 2936H5950V3203L5244 3308H4850Z'],
};
