import type { CampusRegion } from './campus-map-data';
import { grounds, regionCenters, survey } from './hd2d/grounds';

// Label centres on a 400-unit-wide survey. A leader connects each one to its real island anchor.
const placards: Record<string, [string, number, number, string, string]> = {
  teaching: ['教学', 39, 141, '#87d6ff', 'M1 7 12 2l11 5-11 5ZM5 11l7 3 7-3v6q-7 5-14 0Zm16-1h2v9h-2Z'],
  research: ['图研', 40, 55, '#97e2ff', 'M1 4q5-3 10 1v16q-5-4-10-1Zm22 0q-5-3-10 1v16q5-4 10-1Z'],
  commercial: ['商街', 106, 102, '#ffa8bc', 'M4 3h16l3 6-4 2-4-2-3 2-3-2-4 2-4-2Zm0 9h3v6h3v-5h4v5h4v-6h2v9H4Z'],
  central: ['校务', 180, 138, '#ffdb8d', 'M12 0l3.1 8.9L24 12l-8.9 3.1L12 24l-3.1-8.9L0 12l8.9-3.1Z'],
  dormitory: ['宿舍', 233, 19, '#ffc09c', 'M1 11 12 2l11 9-2 2-2-2v10h-5v-7h-4v7H5V11l-2 2Z'],
  residence: ['会馆', 321, 20, '#ffc09c', 'M1 8 12 2l11 6v2H1Zm3 4h3v6H4Zm6 0h4v6h-4Zm7 0h3v6h-3ZM2 19h20v3H2Z'],
  clubs: ['社团', 235, 77, '#c9b4ff', 'M12 4Q2-3 3 7q-7 6 2 9 1 9 7 3 9 5 8-4 9-5 0-9 0-8-8-2ZM12 7l2 4 4 1-4 2-2 4-2-4-4-2 4-1Z'],
  sports: ['运动', 355, 91, '#9decc1', 'M5 2h14v3h4q0 8-7 8l-2 2v3h5v3H5v-3h5v-3l-2-2Q1 13 1 5h4Zm0 5H3q0 3 3 4Zm14 0-1 4q3-1 3-4Z'],
  services: ['生活', 256, 193, '#ffbd99', 'M4 4h16l1 18H3Zm4 3v3a4 4 0 0 0 8 0V7h-2v3a2 2 0 0 1-4 0V7Z'],
  mountain: ['后山', 124, 18, '#a4eec8', 'M0 20 9 3l4 8 3-5 8 14ZM6 12l3-2 3 2-3-6Z'],
  beach: ['海滨', 337, 208, '#7fe7ed', 'M2 13a10 10 0 0 1 20 0h-3a7 7 0 0 0-14 0Zm0 3 5-2 5 2 5-2 5 2v3l-5-2-5 2-5-2-5 2Z'],
  underground: ['地下', 322, 146, '#c8bce9', 'm1 7 11-5 11 5-11 5Zm0 4 11 5 11-5v3l-11 5-11-5Zm3 6 8 4 8-4-8 6Z'],
};

const wideLabels: Record<string,[number, number]> = {
  teaching:[45,184],research:[42,84],commercial:[108,110],central:[184,158],
  dormitory:[239,22],residence:[331,36],clubs:[241,101],sports:[352,114],
  services:[253,225],mountain:[110,23],beach:[347,244],underground:[334,178],
};
export function makeChartStation(region: CampusRegion, anchor: readonly [number, number] = region.anchor, wide = false) {
  const [label, origX, origY, accent, path] = placards[region.id];
  const {width,height}=wide?grounds:survey;
  const [x,y]=wide?wideLabels[region.id]:[origX,origY];
  const [ax,ay]=wide?regionCenters[region.id]:anchor;
  const dx = x - ax * 400 / width;
  const dy = y - ay * 400 / width;
  return {
    label, path,
    style: {
      left: anchor[0] / width * 100 + '%', top: anchor[1] / height * 100 + '%',
      '--pod-y': y < 30 ? '18px' : '-17px',
      '--pod-x': x > 340 ? '-20px' : '20px',
      '--sx': dx, '--sy': dy, '--gem': accent,
      '--bearing': Math.atan2(-dy, -dx) + 'rad',
      '--lead': Math.hypot(dx, dy),
    },
  };
}
