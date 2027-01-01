import survey from './campus-build-survey.json' with { type: 'json' };
import type { Woods } from './campus-build-woods';

export const GRID_COLS = survey.cols;
export const GRID_ROWS = survey.rows;
// East/north metres meet at the fountain, independent of the active camera.
export const east = (m: number) => survey.axis + m / survey.unit;
export const north = (m: number) => survey.origin - m / survey.unit;
export const groundHomography = Object.freeze(survey.homography);
const [xx, xr, x0, , yr, y0, , dr] = groundHomography;

// Ground-plane rows have horizontal images. The denominator is shared by both pixel axes.
export function gridToPixel(col: number, row: number) {
  const w = 1 + dr * row;
  return { x: (xx * col + xr * row + x0) / w, y: (yr * row + y0) / w };
}

export function pixelToGrid(x: number, y: number) {
  const row = (y0 - y) / (y * dr - yr);
  return { col: (x * (1 + dr * row) - xr * row - x0) / xx, row };
}

export const landOutlines = Object.freeze(survey.land.map(ring => 'M' + ring.map(p => p.join(',')).join('L') + 'Z'));

export function onCampusLand(x: number, y: number) {
  return survey.land.some(ring => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i];
      const [bx, by] = ring[j];
      if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
    }
    return inside;
  });
}

function vertex(col: number, row: number) {
  const { x, y } = gridToPixel(col, row);
  return `${+x.toFixed(2)},${+y.toFixed(2)}`;
}

export function tilePath(col: number, row: number, width = 1, height = 1) {
  return `M${vertex(col, row)}L${vertex(col + width, row)}L${vertex(col + width, row + height)}L${vertex(col, row + height)}Z`;
}

const owner = new Uint8Array(GRID_COLS * GRID_ROWS);
export const buildings = Object.freeze(
  survey.facilities.map((f, index) => {
    const cells: number[] = [];
    const col = Math.min(...f.rects.map(rect => rect[0]));
    const row = Math.min(...f.rects.map(rect => rect[1]));
    const cols = Math.max(...f.rects.map(([c, , w]) => c + w)) - col;
    const rows = Math.max(...f.rects.map(([, r, , h]) => r + h)) - row;
    for (const [c, r, w, h] of f.rects) {
      for (let y = r; y < r + h; y++) {
        for (let x = c; x < c + w; x++) {
          const key = y * GRID_COLS + x;
          cells.push(key);
          owner[key] = index + 1;
        }
      }
    }
    return Object.freeze({
      ...f,
      label: f.name,
      col,
      row,
      cols,
      rows,
      cellCount: cells.length,
      cells: Object.freeze(cells),
    });
  }),
);

export type CampusFootprint = (typeof buildings)[number];
export const PLAN_BASE = buildings.length + 1;
// Baked parcels use red for IDs and green for rims. Blue never exceeds 240, leaving four high ID bits.
export const OWNER_BLUE_BASE = 240;
export const GHOST_OWNER = (256 - OWNER_BLUE_BASE) * 256 - 1;
export function buildingAtImage(x: number, y: number) {
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i],
      [left, top, right, bottom] = b.image;
    if (x < left || y < top || x >= right || y >= bottom) continue;
    const k = Math.floor((y - top) / survey.profileStep) * 2;
    if (x - left >= b.profile[k] && x - left < b.profile[k + 1]) return b;
  }
}

export const landmarks = [
  'power',
  'library',
  'arena',
  'teaching',
  'shrine',
  'gate',
  'shops',
  'dorm-b',
  'pool',
  'clubs',
  'dining',
  'exchange',
  'hospital',
  'gym',
  'dojo',
  'onsen',
  'plaza',
  'rental',
];
export interface PlannedBuilding {
  id: number;
  name: string;
  col: number;
  row: number;
  cols: number;
  rows: number;
}

type Cell =
  | { kind: 'outside' | 'blocked' | 'buildable'; reason: string }
  | { kind: 'woodland'; reason: string; trees: number[] }
  | { kind: 'building'; reason: string; building: CampusFootprint }
  | { kind: 'planned'; reason: string; plan: PlannedBuilding };

const ground: Readonly<Record<string, Cell>> = Object.freeze({
  '.': { kind: 'outside', reason: '岛外海域' },
  g: { kind: 'buildable', reason: '可建造空地' },
  a: { kind: 'blocked', reason: '校园保留用地' },
  b: { kind: 'blocked', reason: '桥面与通行引道' },
  c: { kind: 'blocked', reason: '围墙与堤岸' },
  h: { kind: 'blocked', reason: '后山岩坡林地' },
  p: { kind: 'blocked', reason: '海滨木栈桥' },
  r: { kind: 'blocked', reason: '铺装道路' },
  s: { kind: 'blocked', reason: '海岸与滩边设施' },
  w: { kind: 'blocked', reason: '人工湖与水道' },
});
const beyond: Cell = Object.freeze({ kind: 'outside', reason: '网格越界' });
const built: readonly Cell[] = Object.freeze(
  buildings.map(building => ({
    kind: 'building' as const,
    reason: building.name,
    building,
  })),
);
const terrain = Object.freeze(survey.terrain);
const inBounds = (col: number, row: number) => col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS;

export interface ForestState {
  index: Woods;
  removed: ReadonlySet<number>;
}

export function cellAt(
  col: number,
  row: number,
  reservations?: ReadonlyMap<number, PlannedBuilding>,
  forest?: ForestState,
): Cell {
  if (!Number.isInteger(col) || !Number.isInteger(row) || !inBounds(col, row)) return beyond;
  const key = row * GRID_COLS + col;
  if (owner[key]) return built[owner[key] - 1];
  const plan = reservations?.get(key);
  if (plan) return { kind: 'planned', reason: plan.name, plan };
  const code = terrain[row][col];
  if (code === 'g' && forest) {
    const trees = forest.index.cells.get(key)?.filter(id => !forest.removed.has(id));
    if (trees?.length) return { kind: 'woodland', reason: '可清理林地', trees };
  }
  return ground[code];
}

export function checkPlacement(
  col: number,
  row: number,
  cols: number,
  rows: number,
  reservations?: ReadonlyMap<number, PlannedBuilding>,
  forest?: ForestState,
) {
  if (![col, row, cols, rows].every(Number.isSafeInteger) || cols <= 0 || rows <= 0) {
    throw new RangeError('占格坐标和尺寸必须为整数，尺寸必须大于零');
  }
  const tiles: { col: number; row: number; cell: Cell }[] = [];
  for (let r = row; r < row + rows; r++) {
    for (let c = col; c < col + cols; c++) tiles.push({ col: c, row: r, cell: cellAt(c, r, reservations, forest) });
  }
  const conflicts = tiles.filter(tile => tile.cell.kind !== 'buildable' && tile.cell.kind !== 'woodland');
  const toCut = conflicts.length ? [] : tiles.flatMap(t => (t.cell.kind === 'woodland' ? t.cell.trees : []));
  return { ok: conflicts.length === 0, tiles, conflicts, toCut };
}

// Summed areas make the search independent of stamp area. Visit separated
// footprints first so successive suggestions don't just shift by one square.
export function vacantPlots(
  cols: number,
  rows: number,
  reservations: ReadonlyMap<number, PlannedBuilding>,
  forest?: ForestState,
) {
  const plots: { col: number; row: number; onLand: true; cuts: number }[] = [];
  if (
    !Number.isSafeInteger(cols) ||
    !Number.isSafeInteger(rows) ||
    cols < 1 ||
    rows < 1 ||
    cols > GRID_COLS ||
    rows > GRID_ROWS
  )
    return plots;
  const stride = GRID_COLS + 1;
  const used = new Uint16Array(stride * (GRID_ROWS + 1));
  const woods = new Uint16Array(used.length);
  for (let row = 0; row < GRID_ROWS; row++) {
    let blocked = 0,
      planted = 0;
    for (let col = 0; col < GRID_COLS; col++) {
      const cell = cellAt(col, row, reservations, forest);
      if (cell.kind === 'woodland') planted += cell.trees.length;
      else if (cell.kind !== 'buildable') blocked++;
      const i = (row + 1) * stride + col + 1;
      used[i] = used[i - stride] + blocked;
      woods[i] = woods[i - stride] + planted;
    }
  }
  for (let row = 0; row <= GRID_ROWS - rows; row++)
    for (let col = 0; col <= GRID_COLS - cols; col++) {
      const low = row * stride + col,
        high = low + rows * stride;
      if (used[high + cols] - used[high] === used[low + cols] - used[low])
        plots.push({
          col,
          row,
          onLand: true,
          cuts: woods[high + cols] - woods[high] - woods[low + cols] + woods[low],
        });
    }
  const distance = ({ col, row }: (typeof plots)[number]) =>
    (col + cols / 2 - survey.axis) ** 2 + (row + rows / 2 - survey.origin) ** 2;
  const leads: typeof plots = [],
    rest: typeof plots = [];
  for (const p of plots.sort((a, b) => distance(a) - distance(b))) {
    const adjacent = leads.some(
      q => Math.abs(q.col - p.col) < Math.max(6, cols) && Math.abs(q.row - p.row) < Math.max(6, rows),
    );
    (adjacent ? rest : leads).push(p);
  }
  return leads.concat(rest);
}

// Every highlighted cell points to a full, unobstructed footprint under the pointer.
export function matchSites(cols: number, rows: number, plots: ReturnType<typeof vacantPlots>) {
  const matches = new Map<number, (typeof plots)[number]>();
  for (const p of plots) {
    for (let r = p.row; r < p.row + rows; r++)
      for (let c = p.col; c < p.col + cols; c++) {
        const key = r * GRID_COLS + c;
        const previous = matches.get(key);
        const distance = (q: typeof p) => (q.col + (cols - 1) / 2 - c) ** 2 + (q.row + (rows - 1) / 2 - r) ** 2;
        if (!previous || (!!p.cuts !== !!previous.cuts ? previous.cuts > 0 : distance(p) < distance(previous)))
          matches.set(key, p);
      }
  }
  return matches;
}

// Prefer a site that uses the most freshly cleared land without asking for extra cuts.
export function siteOnClearing(
  cols: number,
  rows: number,
  plots: ReturnType<typeof vacantPlots>,
  cleared: readonly { col: number; row: number }[],
) {
  let best: (typeof plots)[number] | undefined,
    most = 0;
  for (const p of plots) {
    let overlap = 0;
    for (const t of cleared)
      if (t.col >= p.col && t.col < p.col + cols && t.row >= p.row && t.row < p.row + rows) overlap++;
    if (!overlap) continue;
    if (!best || p.cuts < best.cuts || (p.cuts === best.cuts && overlap > most)) {
      best = p;
      most = overlap;
    }
  }
  return best;
}

export function createCampusPlan(index?: Woods) {
  let serial = 0;
  const items = new Map<number, PlannedBuilding>();
  const reservations = new Map<number, PlannedBuilding>();
  const removed = new Set<number>();
  let forest: ForestState | undefined = index && { index, removed };
  const history: { plan?: number; cuts: number[] }[] = [];
  function restore(i: number) {
    const [entry] = history.splice(i, 1);
    for (const id of entry.cuts) removed.delete(id);
    if (!entry.plan) return;
    const plan = items.get(entry.plan)!;
    for (let r = plan.row; r < plan.row + plan.rows; r++)
      for (let c = plan.col; c < plan.col + plan.cols; c++) reservations.delete(r * GRID_COLS + c);
    items.delete(plan.id);
  }
  return {
    items: items as ReadonlyMap<number, PlannedBuilding>,
    reservations: reservations as ReadonlyMap<number, PlannedBuilding>,
    get forest() {
      return forest;
    },
    get last() {
      return history.at(-1);
    },
    attach(index: Woods) {
      forest = { index, removed };
    },
    fell(ids: readonly number[]) {
      const cuts = [...new Set(ids)];
      if (!forest || !cuts.length || cuts.some(id => removed.has(id) || forest!.index.trees[id - 1]?.id !== id))
        return false;
      cuts.forEach(id => removed.add(id));
      history.push({ cuts });
      return true;
    },
    place(col: number, row: number, cols: number, rows: number, approved: readonly number[] = []) {
      const result = checkPlacement(col, row, cols, rows, reservations, forest);
      // Never clear additional trees if the preview moved or became stale.
      const cuts = result.toCut;
      if (!result.ok || cuts.length !== approved.length || !cuts.every(id => approved.includes(id))) return null;
      const id = ++serial;
      const plan = { id, name: `规划建筑 ${id}`, col, row, cols, rows };
      cuts.forEach(key => removed.add(key));
      for (const tile of result.tiles) reservations.set(tile.row * GRID_COLS + tile.col, plan);
      items.set(id, plan);
      history.push({ plan: id, cuts });
      return plan;
    },
    remove(id: number) {
      const i = history.findIndex(entry => entry.plan === id);
      if (i >= 0) restore(i);
    },
    undo() {
      if (history.length) restore(history.length - 1);
    },
    clear() {
      items.clear();
      reservations.clear();
      removed.clear();
      history.length = 0;
    },
  };
}

export type CampusPlan = ReturnType<typeof createCampusPlan>;

const totals = { outside: 0, blocked: 0, building: 0, buildable: 0 };
for (let r = 0; r < GRID_ROWS; r++) {
  for (let c = 0; c < GRID_COLS; c++) {
    if (owner[r * GRID_COLS + c]) totals.building++;
    else totals[terrain[r][c] === '.' ? 'outside' : terrain[r][c] === 'g' ? 'buildable' : 'blocked']++;
  }
}
export const gridStats = Object.freeze({ ...totals, inside: GRID_COLS * GRID_ROWS - totals.outside });

type Span = (start: number, end: number) => void;
function runs(start: number, end: number, includes: (n: number) => boolean, span: Span) {
  let from = start;
  for (let i = start; i <= end; i++) {
    if (i < end && includes(i)) continue;
    if (from < i) span(from, i);
    from = i + 1;
  }
}

type GroundMask = (c: number, r: number) => boolean;
interface GridBox {
  col: number;
  row: number;
  cols: number;
  rows: number;
}
function mesh(box: GridBox, has: GroundMask, perimeter: boolean) {
  const { col, row, cols, rows } = box;
  const paths: string[] = [];
  const edge = (a: boolean, b: boolean) => (perimeter ? a !== b : a || b);
  for (let r = row; r <= row + rows; r++) {
    runs(
      col,
      col + cols,
      c => edge(has(c, r), has(c, r - 1)),
      (start, end) => paths.push(`M${vertex(start, r)}L${vertex(end, r)}`),
    );
  }
  for (let c = col; c <= col + cols; c++) {
    runs(
      row,
      row + rows,
      r => edge(has(c, r), has(c - 1, r)),
      (start, end) => paths.push(`M${vertex(c, start)}L${vertex(c, end)}`),
    );
  }
  return paths.join('');
}

export function paintLots(choices?: ReadonlyMap<number, unknown>) {
  const has: GroundMask = (c, r) =>
    inBounds(c, r) && (choices ? choices.has(r * GRID_COLS + c) : cellAt(c, r).kind === 'buildable');
  const strips: string[] = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    runs(
      0,
      GRID_COLS,
      c => has(c, r),
      (start, end) => strips.push(tilePath(start, r, end - start)),
    );
  }
  return Object.freeze({
    fill: strips.join(''),
    lines: mesh({ col: 0, row: 0, cols: GRID_COLS, rows: GRID_ROWS }, has, false),
    outline: mesh({ col: 0, row: 0, cols: GRID_COLS, rows: GRID_ROWS }, has, true),
  });
}
export const buildingPaths = new Map(
  buildings.map((b, index) => {
    const owns: GroundMask = (c, r) => inBounds(c, r) && owner[r * GRID_COLS + c] === index + 1;
    return [b.id, { outline: mesh(b, owns, true), fill: b.rects.map(([c, r, w, h]) => tilePath(c, r, w, h)).join('') }];
  }),
);
