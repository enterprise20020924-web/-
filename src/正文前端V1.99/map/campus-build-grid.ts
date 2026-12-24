import survey from './campus-build-survey.json' with { type: 'json' };

export const GRID_COLS = survey.cols;
export const GRID_ROWS = survey.rows;
// Row-major homogeneous matrix fitted to the 1672 × 941 original. (26, 30) is the plaza axis.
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
    return Object.freeze({ ...f, col, row, cols, rows, cellCount: cells.length, cells: Object.freeze(cells) });
  }),
);

export type CampusFootprint = (typeof buildings)[number];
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
  | { kind: 'building'; reason: string; building: CampusFootprint }
  | { kind: 'planned'; reason: string; plan: PlannedBuilding };

const ground: Readonly<Record<string, Cell>> = Object.freeze({
  '.': { kind: 'outside', reason: '岛外海域' },
  g: { kind: 'buildable', reason: '可建造空地' },
  a: { kind: 'blocked', reason: '基座护缘' },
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

export function cellAt(col: number, row: number, reservations?: ReadonlyMap<number, PlannedBuilding>): Cell {
  if (!Number.isInteger(col) || !Number.isInteger(row) || !inBounds(col, row)) return beyond;
  const key = row * GRID_COLS + col;
  if (owner[key]) return built[owner[key] - 1];
  const plan = reservations?.get(key);
  return plan ? { kind: 'planned', reason: plan.name, plan } : ground[terrain[row][col]];
}

export function checkPlacement(
  col: number,
  row: number,
  cols: number,
  rows: number,
  reservations?: ReadonlyMap<number, PlannedBuilding>,
) {
  if (![col, row, cols, rows].every(Number.isSafeInteger) || cols <= 0 || rows <= 0) {
    throw new RangeError('占格坐标和尺寸必须为整数，尺寸必须大于零');
  }
  const tiles: { col: number; row: number; cell: Cell }[] = [];
  for (let r = row; r < row + rows; r++) {
    for (let c = col; c < col + cols; c++) tiles.push({ col: c, row: r, cell: cellAt(c, r, reservations) });
  }
  const conflicts = tiles.filter(tile => tile.cell.kind !== 'buildable');
  return { ok: conflicts.length === 0, tiles, conflicts };
}

// Summed areas make the search independent of stamp area. Visit separated
// footprints first so successive suggestions don't just shift by one square.
export function vacantPlots(cols: number, rows: number, reservations: ReadonlyMap<number, PlannedBuilding>) {
  const plots: { col: number; row: number; onLand: true }[] = [];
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
  for (let row = 0; row < GRID_ROWS; row++) {
    let blocked = 0;
    for (let col = 0; col < GRID_COLS; col++) {
      if (cellAt(col, row, reservations).kind !== 'buildable') blocked++;
      used[(row + 1) * stride + col + 1] = used[row * stride + col + 1] + blocked;
    }
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      for (let row = y; row <= GRID_ROWS - rows; row += rows)
        for (let col = x; col <= GRID_COLS - cols; col += cols) {
          const low = row * stride + col,
            high = low + rows * stride;
          if (used[high + cols] - used[high] === used[low + cols] - used[low]) plots.push({ col, row, onLand: true });
        }
    }
  return plots;
}

export function createCampusPlan() {
  let serial = 0;
  const items = new Map<number, PlannedBuilding>();
  const reservations = new Map<number, PlannedBuilding>();
  return {
    items: items as ReadonlyMap<number, PlannedBuilding>,
    reservations: reservations as ReadonlyMap<number, PlannedBuilding>,
    place(col: number, row: number, cols: number, rows: number) {
      const result = checkPlacement(col, row, cols, rows, reservations);
      if (!result.ok) return null;
      const id = ++serial;
      const plan = { id, name: `规划建筑 ${id}`, col, row, cols, rows };
      for (const tile of result.tiles) reservations.set(tile.row * GRID_COLS + tile.col, plan);
      items.set(id, plan);
      return plan;
    },
    remove(id: number) {
      const plan = items.get(id);
      if (!plan) return;
      for (let r = plan.row; r < plan.row + plan.rows; r++) {
        for (let c = plan.col; c < plan.col + plan.cols; c++) reservations.delete(r * GRID_COLS + c);
      }
      items.delete(id);
    },
    clear() {
      items.clear();
      reservations.clear();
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

// Fills share projected row strips. Every uninterrupted grid line is a single segment.
export const gridPaint = Object.freeze(
  (['blocked', 'buildable', 'building'] as const).map(kind => {
    const has: GroundMask = (c, r) => cellAt(c, r).kind === kind;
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
      kind,
      fill: strips.join(''),
      lines: mesh({ col: 0, row: 0, cols: GRID_COLS, rows: GRID_ROWS }, has, false),
    });
  }),
);
export const buildingPaths = new Map(
  buildings.map((b, index) => {
    const owns: GroundMask = (c, r) => inBounds(c, r) && owner[r * GRID_COLS + c] === index + 1;
    return [b.id, { outline: mesh(b, owns, true), fill: b.rects.map(([c, r, w, h]) => tilePath(c, r, w, h)).join('') }];
  }),
);
export const buildingOutlines = Array.from(buildingPaths.values(), b => b.outline).join('');
