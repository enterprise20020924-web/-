import { drawCampus, renderInSlices, type CampusOverlay } from './hd2d/campus';
import { paintTree, shadeTree } from './hd2d/gardens';
import { W, H, Pixel, Plate, blend, heightScale, type Plant } from './hd2d/glasswork';
import { rasterScale } from './hd2d/grounds';
import { GRID_COLS, GRID_ROWS, pixelToGrid } from './campus-build-grid';

const round = Math.round;
const SIDE = 40,
  AREA = SIDE * SIDE,
  STRIDE = Math.ceil(W / SIDE);
const keyAt = (x: number, y: number) => Math.floor(y / SIDE) * STRIDE + Math.floor(x / SIDE);
const species = ['阔叶树', '乔木', '松树', '樱树', '枫树', '棕榈树'];

interface Shadow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  opacity: number;
}
interface Stroke {
  rank: number;
  shadows: Shadow[];
}
// Palm fronds land on half pixels. Round in map space before translating to a local sprite.
class PalmTile extends Pixel {
  constructor(
    w: number,
    h: number,
    private left: number,
    private top: number,
  ) {
    super(w, h);
  }
  override dot(x: number, y: number, c: number, l = 0) {
    super.dot(round(x) - this.left, round(y) - this.top, c, l);
  }
  override rect(x: number, y: number, w: number, h: number, c: number, l = 0) {
    const u = round(x),
      v = round(y);
    super.rect(u - this.left, v - this.top, round(x + w) - u, round(y + h) - v, c, l);
  }
}
// A shadow must never count as a clickable leaf.
const crowns = new Map<number, Pixel>();
function drawCrown(tree: Plant) {
  const size = tree.kind === 5 ? tree.size : Math.max(12, round(tree.size / 2) * 2);
  const key = tree.kind * 1000 + size * 4 + tree.variant;
  const radius = round(size * 0.86) + 5,
    anchorY = tree.kind === 5 ? Math.ceil(size * 1.45) + 12 : size + 7;
  const left = round(tree.x) - radius,
    top = round(tree.y) - anchorY;
  const w = radius * 2 + 1,
    h = anchorY + round(size * 0.21) + 6;
  let image = crowns.get(key);
  if (tree.kind === 5) {
    image = new PalmTile(w, h, left, top);
    paintTree(image, tree, tree.x, tree.y, false);
  } else if (!image) {
    image = new Pixel(w, h);
    paintTree(image, tree, radius, anchorY, false);
    crowns.set(key, image);
  }
  const shadows: Shadow[] = [];
  shadeTree(
    {
      shade(x, y, rx, ry, opacity = 0.45) {
        shadows.push({ x: round(x), y: round(y), rx, ry: round(ry), opacity });
      },
    },
    tree,
  );
  return { image, left, top, shadows };
}

export type CampusTree = Plant &
  Stroke &
  ReturnType<typeof drawCrown> & {
    id: number;
    name: string;
    col: number;
    row: number;
    key: number;
    posX: number;
    posZ: number;
  };

class SurveyPlate extends Plate {
  readonly trees: CampusTree[] = [];
  readonly streetShadows: Stroke[] = [];
  override shade(x: number, y: number, rx: number, ry: number, opacity = 0.45) {
    if (!this.rank) return super.shade(x, y, rx, ry, opacity);
    // Street furniture and pedestrians can cast a shadow between two tree strokes.
    this.streetShadows.push({ rank: ++this.rank, shadows: [{ x: round(x), y: round(y), rx, ry: round(ry), opacity }] });
  }
  override plant(t: Plant) {
    this.place(t.y, () => {
      const ground = pixelToGrid(t.x / rasterScale, (t.y + t.elevation * heightScale) / rasterScale);
      const col = Math.floor(ground.col),
        row = Math.floor(ground.row);
      const key = col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS ? -1 : row * GRID_COLS + col;
      this.trees.push({
        ...t,
        ...drawCrown(t),
        id: this.trees.length + 1,
        rank: ++this.rank,
        name: species[t.kind],
        col,
        row,
        key,
        posX: ground.col,
        posZ: ground.row,
      });
    });
  }
  override *paint() {
    this.cover = new Uint16Array(W * H);
    yield* super.paint();
  }
}
interface Patch {
  x: number;
  y: number;
  base: Uint32Array;
  glow?: Uint32Array;
  barrier: Uint16Array;
  layers: (CampusTree | Stroke)[];
  visible?: Uint16Array;
}
function makePatch(p: SurveyPlate, key: number): Patch {
  const x = (key % STRIDE) * SIDE,
    y = Math.floor(key / STRIDE) * SIDE;
  const base = new Uint32Array(AREA),
    barrier = new Uint16Array(AREA);
  let glow: Uint32Array | undefined;
  for (let j = 0; j < SIDE; j++) {
    const i = (y + j) * W + x;
    base.set(p.color.subarray(i, i + SIDE), j * SIDE);
    barrier.set(p.cover!.subarray(i, i + SIDE), j * SIDE);
    const row = p.glow.subarray(i, i + SIDE);
    if (row.some(Boolean)) (glow ??= new Uint32Array(AREA)).set(row, j * SIDE);
  }
  return { x, y, base, glow, barrier, layers: [] };
}
function eachPatch(t: CampusTree, visit: (key: number) => void) {
  const { left, top, image } = t;
  for (let y = Math.max(0, Math.floor(top / SIDE)); y < Math.ceil(Math.min(H, top + image.height) / SIDE); y++)
    for (let x = Math.max(0, Math.floor(left / SIDE)); x < Math.ceil(Math.min(W, left + image.width) / SIDE); x++)
      visit(y * STRIDE + x);
}
function* collect(plate: SurveyPlate) {
  const cells = new Map<number, number[]>(),
    tiles = new Map<number, Patch>();
  for (const tree of plate.trees) {
    const ids = cells.get(tree.key);
    if (ids) ids.push(tree.id);
    else cells.set(tree.key, [tree.id]);
    eachPatch(tree, key => {
      let tile = tiles.get(key);
      if (!tile) {
        tile = makePatch(plate, key);
        tiles.set(key, tile);
      }
      tile.layers.push(tree);
    });
    if (tree.id % 80 === 0) yield;
  }
  for (const shadow of plate.streetShadows) {
    const [{ x, y, rx, ry }] = shadow.shadows;
    for (let j = Math.floor((y - ry) / SIDE); j <= Math.floor((y + ry) / SIDE); j++)
      for (let i = Math.floor((x - round(rx)) / SIDE); i <= Math.floor((x + round(rx)) / SIDE); i++) {
        const layers = tiles.get(j * STRIDE + i)?.layers;
        if (!layers) continue;
        const at = layers.findIndex(t => t.rank > shadow.rank);
        if (at < 0) layers.push(shadow);
        else layers.splice(at, 0, shadow);
      }
  }
  return new Woods(plate.trees, cells, tiles);
}
function paintLeaves(tile: Patch, t: CampusTree, visit: (i: number, color: number) => void) {
  const { left, top, image, rank } = t;
  const dx = left - tile.x,
    dy = top - tile.y;
  const a = Math.max(0, dx),
    b = Math.min(SIDE, dx + image.width);
  const low = Math.max(0, dy),
    high = Math.min(SIDE, dy + image.height);
  for (let row = low; row < high; row++) {
    const src = (row - dy) * image.width - dx;
    for (let col = a; col < b; col++) {
      const k = row * SIDE + col;
      const c = image.color[src + col];
      if (c && tile.barrier[k] < rank) visit(k, c);
    }
  }
}
function paintShade(tile: Patch, t: Stroke, dest: Uint32Array) {
  for (const s of t.shadows) {
    const x = s.x - tile.x,
      y = s.y - tile.y;
    for (let dy = Math.max(-y, -s.ry); dy <= Math.min(SIDE - y - 1, s.ry); dy++) {
      const r = round(s.rx * Math.sqrt(1 - (dy / (s.ry + 0.5)) ** 2));
      for (let u = Math.max(0, x - r); u <= Math.min(SIDE - 1, x + r); u++) {
        const i = (dy + y) * SIDE + u;
        if (tile.barrier[i] < t.rank) dest[i] = blend(dest[i], 0x122445, s.opacity);
      }
    }
  }
}
function patchCanvas(doc: Document, colors: Uint32Array, original: Uint32Array) {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d')!,
    buf = ctx.createImageData(SIDE, SIDE);
  for (let j = 0; j < AREA; j++) {
    const key = colors[j];
    if (!key || key === original[j]) continue;
    const i = j * 4;
    buf.data[i] = key >> 16;
    buf.data[i + 1] = (key >> 8) & 255;
    buf.data[i + 2] = key & 255;
    buf.data[i + 3] = 255;
  }
  ctx.putImageData(buf, 0, 0);
  return canvas;
}
function clearTile(doc: Document, tile: Patch, removed: ReadonlySet<number>): CampusOverlay {
  const dest = tile.base.slice(),
    original = tile.base.slice(),
    glow = tile.glow?.slice() ?? new Uint32Array(AREA);
  for (const t of tile.layers) {
    const keep = !('id' in t) || !removed.has(t.id);
    paintShade(tile, t, original);
    if (keep) paintShade(tile, t, dest);
    if (!('id' in t)) continue;
    paintLeaves(tile, t, (i, color) => {
      original[i] = color;
      if (keep) {
        dest[i] = color;
        glow[i] = 0;
      }
    });
  }
  for (let i = 0; i < AREA; i++) if (dest[i] === original[i]) glow[i] = 0;
  return {
    x: tile.x,
    y: tile.y,
    depth: 0,
    base: patchCanvas(doc, dest, original),
    lighting: patchCanvas(doc, glow, new Uint32Array(AREA)),
  };
}
export class Woods {
  constructor(
    readonly trees: readonly CampusTree[],
    readonly cells: ReadonlyMap<number, readonly number[]>,
    private tiles: Map<number, Patch>,
  ) {}
  get(id: number) {
    return this.trees[id - 1];
  }
  private visibleId(x: number, y: number, removed: ReadonlySet<number>) {
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    const tile = this.tiles.get(keyAt(x, y));
    if (!tile) return 0;
    if (!tile.visible) {
      const owners = new Uint16Array(AREA);
      for (const tree of tile.layers)
        if ('id' in tree && !removed.has(tree.id))
          paintLeaves(tile, tree, i => {
            owners[i] = tree.id;
          });
      tile.visible = owners;
    }
    return tile.visible[(y - tile.y) * SIDE + x - tile.x];
  }
  pick(x: number, y: number, removed: ReadonlySet<number>) {
    const id = this.visibleId(Math.floor(x * rasterScale), Math.floor(y * rasterScale), removed);
    return id ? this.get(id) : undefined;
  }
  projectedPeers(tree: CampusTree) {
    const tile = this.tiles.get(keyAt(round(tree.x), round(tree.y)));
    return (tile?.layers ?? []).flatMap(t =>
      'id' in t && t.key !== tree.key && round(t.x) === round(tree.x) && round(t.y) === round(tree.y) ? [t.id] : [],
    );
  }
  nearest(x: number, y: number, radius: number, removed: ReadonlySet<number>) {
    const u = x * rasterScale,
      v = y * rasterScale,
      r = radius * rasterScale;
    let best: CampusTree | undefined,
      distance = r * r;
    for (
      let j = Math.max(0, Math.floor((v - r) / SIDE));
      j <= Math.min(H / SIDE - 1, Math.floor((v + r) / SIDE));
      j++
    ) {
      for (
        let i = Math.max(0, Math.floor((u - r) / SIDE));
        i <= Math.min(STRIDE - 1, Math.floor((u + r) / SIDE));
        i++
      ) {
        const tile = this.tiles.get(j * STRIDE + i);
        if (!tile) continue;
        for (const t of tile.layers) {
          if (!('id' in t)) continue;
          const d = (round(t.x) + 0.5 - u) ** 2 + (round(t.y) + 0.5 - v) ** 2;
          if (d < distance && !removed.has(t.id)) {
            best = t;
            distance = d;
          }
        }
      }
    }
    return best;
  }
  private readonly paintCache = new Map<number, CampusOverlay>();
  private readonly masks = new Map<number, { fill: string; outline: string }>();
  private hidden = new Set<number>();
  private floor?: WeakRef<CampusOverlay>;
  // In the rotating view only the shadows belong on the ground. Crowns are separate geometry.
  private underlay(doc: Document, removed: ReadonlySet<number>, changed: ReadonlySet<number>): CampusOverlay {
    let floor = this.floor?.deref();
    if (floor && !changed.size) return floor;
    const tiles = floor ? Array.from(changed, k => this.tiles.get(k)!) : this.tiles.values();
    if (!floor) {
      const base = doc.createElement('canvas'),
        lighting = doc.createElement('canvas');
      base.width = lighting.width = W;
      base.height = lighting.height = H;
      floor = { x: 0, y: 0, depth: 0, base, lighting };
      this.floor = new WeakRef(floor);
    }
    const { base, lighting } = floor;
    const ctx = base.getContext('2d')!,
      lamps = lighting.getContext('2d')!;
    const ink = ctx.createImageData(SIDE, SIDE);
    function blit(c: CanvasRenderingContext2D, tile: Patch, pixels: Uint32Array) {
      for (let i = 0; i < AREA; i++) {
        const rgb = pixels[i],
          j = i * 4;
        ink.data[j] = rgb >> 16;
        ink.data[j + 1] = (rgb >> 8) & 255;
        ink.data[j + 2] = rgb & 255;
        ink.data[j + 3] = rgb ? 255 : 0;
      }
      c.putImageData(ink, tile.x, tile.y);
    }
    const pixels = new Uint32Array(AREA);
    for (const tile of tiles) {
      pixels.set(tile.base);
      for (const t of tile.layers) if (!('id' in t) || !removed.has(t.id)) paintShade(tile, t, pixels);
      blit(ctx, tile, pixels);
      if (tile.glow) {
        pixels.fill(0);
        for (const t of tile.layers)
          if ('id' in t)
            paintLeaves(tile, t, i => {
              pixels[i] = tile.glow![i];
            });
        blit(lamps, tile, pixels);
      }
    }
    return floor;
  }
  // A cut only repaints the tiles under its leaves and shadows, never the original campus canvases.
  overlays(doc: Document, removed: ReadonlySet<number>, relief = false) {
    const dirty = new Set<number>();
    for (const id of removed) if (!this.hidden.has(id)) eachPatch(this.get(id), key => dirty.add(key));
    for (const id of this.hidden) if (!removed.has(id)) eachPatch(this.get(id), key => dirty.add(key));
    this.hidden = new Set(removed);
    for (const key of dirty) {
      const tile = this.tiles.get(key)!;
      tile.visible = undefined;
      for (const t of tile.layers) if ('id' in t) this.masks.delete(t.id);
      if (tile.layers.some(t => 'id' in t && removed.has(t.id)))
        this.paintCache.set(key, clearTile(doc, tile, removed));
      else this.paintCache.delete(key);
    }
    if (relief) return [this.underlay(doc, removed, dirty)];
    this.floor = undefined;
    return [...this.paintCache.values()];
  }
  silhouette(id: number, removed: ReadonlySet<number>, covered?: (x: number, y: number) => boolean) {
    const known = covered ? undefined : this.masks.get(id);
    if (known !== undefined) return known;
    const { left, top, image } = this.get(id);
    let fill = '',
      outline = '';
    const previous = new Uint8Array(image.width);
    for (let j = 0; j <= image.height; j++) {
      let from = -1;
      for (let i = 0; i <= image.width; i++) {
        const inside =
          i < image.width &&
          j < image.height &&
          !!image.color[j * image.width + i] &&
          this.visibleId(left + i, top + j, removed) === id &&
          !covered?.(left + i, top + j);
        if (i < image.width && !!previous[i] !== inside) {
          outline += `M${left + i} ${top + j}h1`;
          previous[i] = inside ? 1 : 0;
        }
        if (from >= 0 !== inside) outline += `M${left + i} ${top + j}v1`;
        if (inside) {
          if (from < 0) from = i;
        } else if (from >= 0) {
          fill += `M${left + from} ${top + j}h${i - from}v1h-${i - from}z`;
          from = -1;
        }
      }
    }
    const mask = { fill, outline };
    if (!covered) this.masks.set(id, mask);
    return mask;
  }
}
export function* surveyTrees() {
  const p = new SurveyPlate();
  yield* drawCampus(p);
  return yield* collect(p);
}
export function mapTrees(doc: Document, closed: () => boolean) {
  return renderInSlices(doc, closed, surveyTrees());
}
