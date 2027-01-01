import {
  buildings,
  OWNER_BLUE_BASE,
  PLAN_BASE,
  type ForestState,
  cellAt,
  gridToPixel,
  pixelToGrid,
  landmarks,
  GRID_COLS as width,
  GRID_ROWS as height,
  type PlannedBuilding,
} from '../campus-build-grid';
import { loadIntroImage, loadThreeIntroRuntime, type Intro3DRuntime } from '../shared-three-loader';
import { grounds, rasterScale } from '../hd2d/grounds';
import { heightScale } from '../hd2d/glasswork';
import reliefUrl from '../generated/diorama-relief.png?asset-url';
import { blueprintSheets, projectBuilding, pickPrint } from '../campus-build-art';
import type { CampusSchedulePeriod } from '../campus-character-schedule';
import survey from '../campus-build-survey.json' with { type: 'json' };
import { Kit, Surface, hitModel, type MeshPart } from './geometry';
import { terrain, crossing } from './grounds';
import { treeSprites } from './forest';
import { offshore } from './offshore';
import { architecture, maquettes } from './landmarks';
import { vertex, pixel, shadowPixel, shadowVertex } from './lighting';

export interface CellPoint {
  col: number;
  row: number;
  onLand: boolean;
  treeId?: number;
}
export type ModelSelection = {
  hit: CellPoint | null;
  timber: readonly number[] | null;
  locked: string;
  tool: readonly [number, number];
  highlight: boolean;
  matches: ReadonlyMap<number, CellPoint & { cuts: number }>;
  permitted: boolean;
};
export type SceneView = {
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  z: number;
};
export type ModelLabel = {
  x: number;
  z: number;
  height: number;
  depth: number;
  title: string;
  key: string;
  priority: number;
};
const bound = (n: number, l: number, h: number) => Math.min(h, Math.max(l, n));
const origin = gridToPixel(0, 0),
  cell = gridToPixel(1, 1);
const span = cell.x - origin.x,
  run = cell.y - origin.y;
const eyePitch = Math.asin(run / span);
const center = pixelToGrid(grounds.width * 0.5, grounds.height * 0.5);
const byId = new Map(buildings.map((b, i) => [b.id, i + 1]));
const codes = new Uint8Array(width * height * 4);
for (let i = 0; i < width * height; i++) {
  const cell = cellAt(i % width, Math.floor(i / width));
  codes[i * 4] = cell.kind === 'outside' ? 0 : cell.kind === 'buildable' ? 255 : 68;
  codes[i * 4 + 1] = cell.kind === 'building' ? byId.get(cell.building.id)! : 0;
}
function ocean() {
  const g = new Kit();
  g.flat(width / 2, height / 2, 1400, 1400, -0.6, 0x177ebe, Surface.Sea);
  return g.finish();
}
const rays: Record<CampusSchedulePeriod, [number, number]> = {
  daytime: [-0.56, 0.42],
  afterSchool: [-1.12, -0.82],
  home: [0.78, -0.64],
};
const fixtureKey = (b: PlannedBuilding) => 'plan-' + b.id;
const ownerBlue = (owner: number) => OWNER_BLUE_BASE + (owner >>> 8);
// Red and green store the pools of warm and cool light at road level.
function lightMap(doc: Document, T: Intro3DRuntime) {
  const el = doc.createElement('canvas');
  el.width = (width + 4) * 4;
  el.height = (height + 4) * 4;
  const ctx = el.getContext('2d')!;
  // Store light falloff in RGB; an unpremultiplied transparent texel loses its intensity.
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, el.width, el.height);
  ctx.scale(4, 4);
  ctx.translate(2, 2);
  ctx.globalCompositeOperation = 'lighter';
  function spot(x: number, z: number, r: number, cool = false, power = 1) {
    const gradient = ctx.createRadialGradient(x, z, 0.05, x, z, r);
    const rgb = cool ? '0,255,0' : '255,0,0';
    gradient.addColorStop(0, 'rgba(' + rgb + ',' + power + ')');
    gradient.addColorStop(0.47, 'rgba(' + rgb + ',' + power * 0.381 + ')');
    gradient.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (const building of buildings) {
    const { cols, rows, col, row } = building;
    const side = Math.max(cols, rows);
    if (building.id === 'arena' || building.id === 'library') {
      const [x, z, w] = building.plot;
      for (let j = 0; j < 20; j++) {
        const t = (Math.PI * j) / 10;
        spot(x + (Math.cos(t) * w) / 2, z + (Math.sin(t) * w) / 2, 2.28, j % 2 === 0, 0.87);
      }
      continue;
    }
    for (let i = 0; i < cols; i += 1.68) spot(col + i + 0.5, row + rows - 0.08, side > 3 ? 2.26 : 1.22, false, 0.61);
    for (let j = 0; j < rows; j += 1.97) spot(col + 0.19, row + 0.52 + j, 1.99, false, 0.37);
  }
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      if (survey.terrain[row][col] === 'w' && row % 3 === 1) spot(col + 0.5, row + 0.5, 2.34, true, 0.27);
    }
  for (const [axis, line, from, to] of survey.streets) {
    for (let u = +from + 5; u < +to; u += 43) {
      const x = survey.axis + (axis === 'E' ? u : +line) / survey.unit;
      const z = survey.origin - (axis === 'E' ? +line : u) / survey.unit;
      spot(x, z, 2.74, false, 0.52);
    }
  }
  for (const [x, z, r] of [
    [64, 81, 8],
    [64, 56, 9],
    [38, 84, 5],
    [105.3, 75.2, 8],
    [111.8, 96, 5],
    [20.3, 59.2, 6],
    [86.7, 117.6, 6],
  ])
    spot(x, z, r, true);
  for (const side of [-1, 1]) for (let i = 0; i < 25; i++) spot(64 + 2 * side, 61 + i * 3.38, 2.06, i % 3 === 1, 0.84);
  const texture = new T.CanvasTexture(el);
  texture.flipY = false;
  return texture;
}
export async function openModel(
  canvas: HTMLCanvasElement,
  options: {
    signal: AbortSignal;
    campusArt: HTMLCanvasElement;
    phase: CampusSchedulePeriod;
    reduce: boolean;
    plans: PlannedBuilding[];
    forest: ForestState;
    initialView?: SceneView;
    mark: ModelSelection;
    fail: (error: unknown) => void;
    view: (pose: SceneView, w: number, h: number, scale: number, labels: ModelLabel[]) => void;
  },
) {
  const signal = options.signal;
  const doc = canvas.ownerDocument,
    win = doc.defaultView!;
  const [T, parcels] = await Promise.all([loadThreeIntroRuntime(signal), loadIntroImage(doc, reliefUrl, 4800, signal)]);
  signal.throwIfAborted();
  if (!parcels) return null;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: false, alpha: false });
  renderer.debug.onShaderError = (
    context: WebGL2RenderingContext,
    program: WebGLProgram,
    vs: WebGLShader,
    fs: WebGLShader,
  ) => {
    throw Error(
      [context.getProgramInfoLog(program), context.getShaderInfoLog(vs), context.getShaderInfoLog(fs)]
        .filter(Boolean)
        .join('\n'),
    );
  };
  const allocations = new Set<{ dispose: () => void }>();
  const retain = <T extends { dispose: () => void }>(thing: T) => {
    allocations.add(thing);
    return thing;
  };
  let frame = 0;
  signal.addEventListener(
    'abort',
    () => {
      win.cancelAnimationFrame(frame);
      for (const item of allocations) item.dispose();
      renderer.dispose();
      if (!gl.isContextLost()) renderer.forceContextLoss();
    },
    { once: true },
  );
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-32, 32, 20, -20, 0.1, 740);
  const size = win.innerWidth <= 720 ? 1024 : 2048;
  const target = retain(
    new T.WebGLRenderTarget(size, size, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true }),
  );
  const lanterns = retain(lightMap(doc, T));
  const idPixel = retain(new T.WebGLRenderTarget(1, 1));
  const texel = new Uint8Array(4);
  // The street map is the front projection; the ID pass stops a facade spilling onto a neighbouring roof as the camera turns.
  const paper = retain(new T.CanvasTexture(options.campusArt));
  const layers = doc.createElement('canvas');
  layers.width = parcels.naturalWidth;
  layers.height = parcels.naturalHeight;
  const ids = layers.getContext('2d')!;
  ids.imageSmoothingEnabled = false;
  const faces = retain(new T.CanvasTexture(layers));
  paper.flipY = faces.flipY = false;
  paper.magFilter = faces.magFilter = faces.minFilter = T.NearestFilter;
  faces.generateMipmaps = false;
  faces.needsUpdate = true;
  const atlas = codes.slice(),
    info = retain(new T.DataTexture(atlas, width, height));
  const uniforms = {
    paper: { value: paper },
    faces: { value: faces },
    projectionGrid: {
      value: new T.Vector4(
        span / grounds.width,
        run / grounds.height,
        origin.y / grounds.height,
        (heightScale * survey.unit) / (rasterScale * grounds.height),
      ),
    },
    passage: { value: new T.Vector4() },
    sun: { value: new T.Vector2(...rays[options.phase]) },
    clock: { value: 0 },
    shade: { value: target.texture },
    survey: { value: info },
    lanterns: { value: lanterns },
    shadeStep: { value: new T.Vector2(1 / size, 1 / size) },
    cursor: { value: new T.Vector4(0, 0, 0, 0) },
    eye: { value: new T.Vector3() },
    light: { value: new T.Vector2(0, 0) },
    highlight: { value: 0 },
    treePass: { value: false },
    inspected: { value: 0 },
    hovering: { value: 0 },
    riseId: { value: -1 },
    rise: { value: 1 },
    draft: { value: 0 },
    detail: { value: 0 },
    focusPulse: { value: 0 },
  };
  const lit = retain(
    new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: pixel, side: T.DoubleSide }),
  );
  const shadow = retain(
    new T.ShaderMaterial({
      uniforms: { sun: uniforms.sun },
      vertexShader: shadowVertex,
      fragmentShader: shadowPixel,
      side: T.DoubleSide,
    }),
  );
  function addMesh(data: MeshPart) {
    const geometry = retain(new T.BufferGeometry());
    geometry.setAttribute('position', new T.BufferAttribute(data.positions, 3));
    const packed = new T.InterleavedBuffer(data.paints, 6);
    geometry.setAttribute('paint', new T.InterleavedBufferAttribute(packed, 4, 0));
    geometry.setAttribute('landmark', new T.InterleavedBufferAttribute(packed, 2, 4));
    geometry.setIndex(new T.BufferAttribute(data.indices, 1));
    const mesh = new T.Mesh(geometry, lit);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  const island = architecture();
  addMesh(terrain());
  addMesh(island);
  addMesh(crossing());
  const sea = addMesh(ocean());
  const wildlife = addMesh(offshore());
  const forest = retain(treeSprites(T, options.forest, uniforms));
  scene.add(forest.mesh);
  const fixedLabels = island.bounds
    .map(b => {
      const facility = buildings[b.owner - 1],
        p = landmarks.indexOf(facility.id);
      return {
        x: (b.minX + b.maxX) * 0.5,
        z: (b.minZ + b.maxZ) * 0.5,
        height: b.top,
        depth: (b.maxZ - b.minZ) * 0.5,
        title: facility.label,
        key: facility.id,
        priority: p < 0 ? 45 : p,
      };
    })
    .sort((a, b) => a.priority - b.priority);
  let planMesh: ReturnType<typeof addMesh> | undefined,
    shapes: MeshPart = maquettes([]);
  let draftMesh: ReturnType<typeof addMesh> | undefined,
    draftSize = 0;
  let plans: PlannedBuilding[] = [],
    labels: ModelLabel[] = fixedLabels;
  let w = 0,
    h = 0,
    scale = 1,
    visible = false,
    reduce = options.reduce;
  let shadeDirty = true,
    viewDirty = true,
    marked = options.mark,
    auto = false,
    starting = true;
  let last = 0,
    now = 0,
    buildAt = -1,
    anim = 1;
  const home = () => ({
    x: center.col,
    z: center.row,
    zoom: 1,
    yaw: 0,
    pitch: eyePitch,
  });
  const pose: SceneView = home(),
    goal = { ...pose };
  function schedule() {
    if (!frame && visible && !doc.hidden && !signal.aborted) frame = win.requestAnimationFrame(renderFrame);
  }
  function renderFrame(time: number) {
    try {
      draw(time);
    } catch (error) {
      options.fail(error);
    }
  }
  function setPhase(phase: CampusSchedulePeriod) {
    paper.needsUpdate = true;
    uniforms.light.value.set(phase === 'afterSchool' ? 1 : 0, phase === 'home' ? 1 : 0);
    uniforms.sun.value.set(...rays[phase]);
    shadeDirty = true;
    schedule();
  }
  let atlasNeedsSites = true;
  const brush = doc.createElement('canvas');
  const sprites: ReturnType<typeof projectBuilding>[] = [];
  function drawOwners(items: PlannedBuilding[]) {
    ids.drawImage(parcels!, 0, 0);
    sprites.length = 0;
    if (items.length) {
      const sx = layers.width / (grounds.width * rasterScale),
        sy = layers.height / (grounds.height * rasterScale);
      const prints = blueprintSheets(doc);
      const stamps = items.map((entry, i) => ({ sprite: projectBuilding(entry, prints), owner: PLAN_BASE + i }));
      stamps.sort((a, b) => a.sprite.row + a.sprite.rows - b.sprite.row - b.sprite.rows);
      for (const { sprite, owner } of stamps) {
        sprites.push(sprite);
        const { x, y, base } = sprite.ink;
        brush.width = base.width;
        brush.height = base.height;
        const c = brush.getContext('2d')!;
        c.drawImage(base, 0, 0);
        c.globalCompositeOperation = 'source-in';
        c.fillStyle = `rgb(${owner & 255},0,${ownerBlue(owner)})`;
        c.fillRect(0, 0, brush.width, brush.height);
        ids.drawImage(brush, x * sx, y * sy, base.width * sx, base.height * sy);
      }
    }
    paper.needsUpdate = faces.needsUpdate = true;
  }
  function setPlans(items: PlannedBuilding[]) {
    const lastId = items[items.length - 1]?.id;
    const fresh = plans.length < items.length && !starting;
    if (planMesh) {
      scene.remove(planMesh);
      allocations.delete(planMesh.geometry);
      planMesh.geometry.dispose();
      planMesh = undefined;
    }
    plans = items;
    drawOwners(items);
    shapes = maquettes(plans);
    atlas.set(codes);
    forest.update();
    for (const [key, ids] of options.forest.index.cells) {
      if (atlas[key * 4] === 255 && ids.some(id => !options.forest.removed.has(id))) atlas[key * 4] = 180;
    }
    atlasNeedsSites = true;
    if (items.length) planMesh = addMesh(shapes);
    plans.forEach((item, i) => {
      const owner = PLAN_BASE + i;
      for (let z = item.row; z < item.row + item.rows; z++)
        for (let x = item.col; x < item.col + item.cols; x++) {
          const p = (z * width + x) * 4;
          atlas[p] = 68;
          atlas[p + 1] = owner & 255;
          atlas[p + 2] = ownerBlue(owner);
        }
    });
    labels = shapes.bounds
      .map(({ owner, top }) => {
        const b = plans[owner - PLAN_BASE];
        return {
          x: b.col + b.cols * 0.5,
          z: b.row + b.rows * 0.5,
          height: top,
          depth: b.rows * 0.5,
          title: '规划 ' + b.id,
          key: fixtureKey(b),
          priority: -1,
        };
      })
      .concat(fixedLabels);
    info.needsUpdate = true;
    buildAt = fresh ? now : -1;
    uniforms.riseId.value = fresh ? plans.findIndex(b => b.id === lastId) + PLAN_BASE : -1;
    shadeDirty = viewDirty = true;
    setMark(marked);
  }
  const locate = (key: string) =>
    byId.get(key) ?? (key.startsWith('plan-') ? plans.findIndex(p => fixtureKey(p) === key) + PLAN_BASE : 0);
  function setMark(m: ModelSelection) {
    const prior = marked;
    marked = m;
    if (starting || prior.timber !== m.timber) forest.mark(m.timber ?? []);
    if (m.timber && !prior.timber && goal.zoom < 2.5) {
      goal.x = 59;
      goal.z = 24;
      goal.zoom = 5.4;
      viewDirty = true;
    }
    uniforms.highlight.value = m.highlight ? 1 : 0;
    uniforms.inspected.value = locate(m.locked);
    const active = !!m.tool[0];
    if (active && (prior.matches !== m.matches || atlasNeedsSites)) {
      for (let i = 3; i < atlas.length; i += 4) atlas[i] = 0;
      for (const [key, p] of m.matches) atlas[4 * key + 3] = p.cuts ? 180 : 255;
      atlasNeedsSites = false;
      info.needsUpdate = true;
    }
    if (active !== !!prior.tool[0]) {
      goal.pitch = active ? 1.174 : home().pitch;
      if (active) goal.zoom = Math.max(goal.zoom, w < h ? 2.64 : 1.85);
      viewDirty = true;
    }
    const hit = m.timber ? null : m.hit;
    if (m.permitted && m.tool[0] !== draftSize) {
      if (draftMesh) {
        scene.remove(draftMesh);
        allocations.delete(draftMesh.geometry);
        draftMesh.geometry.dispose();
      }
      draftSize = m.tool[0];
      draftMesh = addMesh(maquettes([{ id: 0, name: '', col: 0, row: 0, cols: draftSize, rows: m.tool[1] }], true));
    }
    if (draftMesh) draftMesh.visible = !!hit && m.permitted;
    uniforms.hovering.value = 0;
    if (hit) {
      uniforms.cursor.value.set(hit.col, hit.row, m.tool[0] || 1, m.tool[1] || 1);
      if (!active && hit.onLand) {
        const p = (hit.row * width + hit.col) * 4;
        uniforms.hovering.value = atlas[p + 1] + 256 * Math.max(0, atlas[p + 2] - OWNER_BLUE_BASE);
      }
    } else uniforms.cursor.value.set(0, 0, 0, 0);
    if (prior.locked !== m.locked) viewDirty = true;
    schedule();
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(1.5, win.devicePixelRatio || 1, Math.sqrt(1500000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (starting || (!marked.tool[0] && Math.abs(goal.zoom - 1) < 0.00001)) {
      const model = home();
      if (starting) {
        Object.assign(goal, model);
        if (marked.tool[0]) {
          goal.pitch = 1.174;
          goal.zoom = w < h ? 2.64 : 1.85;
        }
        if (options.initialView) Object.assign(goal, options.initialView);
        Object.assign(pose, goal);
      } else goal.pitch = model.pitch;
    }
    viewDirty = true;
    schedule();
  }
  function baseScale() {
    return Math.min(w / grounds.width, h / grounds.height) * span;
  }
  function projectView() {
    const pitch = pose.pitch,
      yaw = pose.yaw;
    scale = baseScale() * pose.zoom;
    const l = w / (2 * scale),
      t = h / (2 * scale);
    camera.left = -l;
    camera.right = l;
    camera.top = t;
    camera.bottom = -t;
    camera.updateProjectionMatrix();
    const dir = uniforms.eye.value;
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.set(pose.x + dir.x * 340, dir.y * 340, pose.z + dir.z * 340);
    camera.lookAt(pose.x, 0, pose.z);
    camera.updateMatrixWorld();
    uniforms.detail.value = bound((scale - 3) / 10, 0, 1);
    options.view(pose, w, h, scale, labels);
  }
  function renderShadows() {
    scene.overrideMaterial = shadow;
    if (draftMesh) draftMesh.visible = false;
    forest.mesh.visible = sea.visible = wildlife.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    forest.mesh.visible = sea.visible = wildlife.visible = true;
    scene.overrideMaterial = null;
    if (draftMesh) draftMesh.visible = !!marked.hit && marked.permitted;
    shadeDirty = false;
  }
  function draw(timestamp: number) {
    frame = 0;
    if (!visible || doc.hidden || !w || !h || signal.aborted) return;
    if (
      !viewDirty &&
      !shadeDirty &&
      timestamp - last <= (auto ? 15.6 : 39.5) &&
      buildAt < 0 &&
      (auto || !reduce) &&
      (auto || anim >= 1)
    ) {
      schedule();
      return;
    }
    const dt = last ? Math.min(0.076, (timestamp - last) * 0.001) : 0.016;
    last = timestamp;
    if (!reduce) now += dt;
    const amount = reduce ? 1 : 1 - Math.exp(-dt * 13);
    const draft = marked.tool[0] ? 1 : 0;
    if (uniforms.draft.value !== draft) {
      const next = uniforms.draft.value + amount * (draft - uniforms.draft.value);
      uniforms.draft.value = Math.abs(next - draft) < 0.003 ? draft : next;
      viewDirty = true;
    }
    if (auto) {
      goal.yaw += dt * 0.136;
      viewDirty = true;
    }
    anim = 1;
    for (const k of ['yaw', 'pitch', 'zoom', 'x', 'z'] as const) {
      if (pose[k] === goal[k]) continue;
      const d = goal[k] - pose[k];
      pose[k] = Math.abs(d) < 0.0007 ? goal[k] : pose[k] + d * amount;
      if (pose[k] !== goal[k]) anim = 0;
      viewDirty = true;
    }
    if (viewDirty) {
      projectView();
      viewDirty = false;
    }
    if (shadeDirty) renderShadows();
    uniforms.clock.value = now;
    // The outer shipping lane bends around the bridge and the eastern pier.
    const x = ((now * 2.14 + 32) % 164) - 18;
    const lane = (u: number) => {
      const bridge = Math.exp(-(((u - 64) / 11.9) ** 2));
      return u < 64 ? 154 + 8.93 * bridge : 141.43 + 21.5 * bridge + 9.8 * bound((u - 70) / 16, 0, 1);
    };
    const depth = -0.52 + 0.17 * Math.cos(now * 0.864) - 0.82 * Math.max(0, Math.sin(now * 0.404 - 1)) ** 4;
    uniforms.passage.value.set(x, depth, lane(x), Math.atan((lane(x + 1) - lane(x - 1)) * 0.5));
    uniforms.focusPulse.value = 0.5 + 0.5 * Math.sin(now * 4);
    const rising = buildAt < 0 || reduce ? 1 : Math.min(1, (now - buildAt) * 2.5);
    uniforms.rise.value = 1 - (1 - rising) ** 3;
    if (rising >= 1) buildAt = -1;
    renderer.render(scene, camera);
    if (!reduce || auto) schedule();
  }
  function projectGround(x: number, y: number, view = pose, s = scale) {
    const a = (x - w * 0.5) / s,
      b = (y - h * 0.5) / s / Math.sin(view.pitch);
    const sn = Math.sin(view.yaw),
      cs = Math.cos(view.yaw);
    return { x: view.x + a * cs + b * sn, z: view.z - a * sn + b * cs };
  }
  // A one-pixel pass on tap uses the actual rotated silhouettes and depth buffer, including intervening walls.
  function pickTree(x: number, y: number) {
    const px = Math.floor((x * canvas.width) / w),
      py = Math.floor((y * canvas.height) / h);
    camera.setViewOffset(canvas.width, canvas.height, px, py, 1, 1);
    uniforms.treePass.value = true;
    try {
      renderer.setRenderTarget(idPixel);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(idPixel, 0, 0, 1, 1, texel);
    } finally {
      renderer.setRenderTarget(null);
      uniforms.treePass.value = false;
      camera.clearViewOffset();
    }
    const id = texel[0] + 256 * texel[1];
    if (!id) return null;
    const { col, row } = options.forest.index.get(id);
    return { col, row, onLand: true, treeId: id };
  }
  function pick(x: number, y: number): CellPoint | null {
    if (!w || !h || !scale) return null;
    if (marked.timber) return pickTree(x, y);
    const foot = projectGround(x, y);
    if (!marked.tool[0]) {
      if (Math.cos(pose.yaw) > 0.999999 && Math.abs(pose.pitch - eyePitch) < 0.001) {
        const point = gridToPixel(foot.x, foot.z);
        if (point.x < 0 || point.x >= grounds.width || point.y < 0 || point.y >= grounds.height) return null;
        return pickPrint(point.x, point.y, sprites);
      }
      const dx = Math.sin(pose.yaw) / Math.tan(pose.pitch),
        dz = Math.cos(pose.yaw) / Math.tan(pose.pitch);
      const a = hitModel(island, foot.x, foot.z, dx, dz);
      const b = hitModel(shapes, foot.x, foot.z, dx, dz, a.height);
      if (b.owner) {
        const p = plans[b.owner - PLAN_BASE];
        return { col: p.col, row: p.row, onLand: true };
      }
      if (a.owner) {
        const f = buildings[a.owner - 1],
          key = f.cells[0];
        const col = Math.floor(foot.x + a.height * dx),
          row = Math.floor(foot.z + a.height * dz);
        return f.cells.includes(row * width + col)
          ? { col, row, onLand: true }
          : { col: key % width, row: Math.floor(key / width), onLand: true };
      }
    }
    const col = Math.floor(foot.x),
      row = Math.floor(foot.z);
    if (col < 0 || col >= width || row < 0 || row >= height) return null;
    return { col, row, onLand: cellAt(col, row).kind !== 'outside' };
  }
  function constrain() {
    goal.x = bound(goal.x, 0, width);
    goal.z = bound(goal.z, 0, height);
    goal.pitch = bound(goal.pitch, 0.285, 1.486);
    viewDirty = true;
    schedule();
  }
  function pan(dx: number, dy: number) {
    const p = projectGround(w * 0.5 - dx, h * 0.5 - dy, goal, (scale / pose.zoom) * goal.zoom);
    goal.x = p.x;
    goal.z = p.z;
    constrain();
  }
  function rotate(dx: number, dy: number) {
    goal.yaw -= dx * 0.0084;
    goal.pitch += dy * 0.0067;
    constrain();
  }
  function zoom(factor: number, x = w * 0.5, y = h * 0.5) {
    const unit = scale / pose.zoom;
    const before = projectGround(x, y, goal, unit * goal.zoom);
    goal.zoom = bound(goal.zoom * factor, 0.75, 6.5);
    const after = projectGround(x, y, goal, unit * goal.zoom);
    goal.x += before.x - after.x;
    goal.z += before.z - after.z;
    constrain();
  }
  function homeView() {
    Object.assign(goal, home());
    if (marked.tool[0]) goal.pitch = 1.174;
    goal.yaw += Math.round((pose.yaw - goal.yaw) / (2 * Math.PI)) * 2 * Math.PI;
    constrain();
  }
  function focus(key: string) {
    const owner = locate(key);
    const mesh = owner >= PLAN_BASE ? shapes : island;
    const part = mesh.bounds.find(b => b.owner === owner);
    if (!part) return;
    const sn = Math.sin(goal.yaw),
      cs = Math.cos(goal.yaw),
      up = Math.cos(goal.pitch),
      depth = Math.sin(goal.pitch);
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (let i = part.first; i < part.last; i++) {
      const idx = mesh.indices[i] * 3;
      const x = mesh.positions[idx],
        y = mesh.positions[idx + 1],
        z = mesh.positions[idx + 2];
      const u = x * cs - z * sn,
        v = (x * sn + z * cs) * depth - y * up;
      left = Math.min(left, u);
      right = Math.max(right, u);
      top = Math.min(top, v);
      bottom = Math.max(bottom, v);
    }
    const across = (left + right) * 0.5,
      along = ((top + bottom) * 0.5) / depth;
    goal.x = across * cs + along * sn;
    goal.z = along * cs - across * sn;
    const fit = Math.min((0.66 * w) / (right - left), (0.713 * h) / (bottom - top));
    goal.zoom = bound(fit / baseScale(), 1, 6.5);
    constrain();
  }
  function showPlot(cell: CellPoint) {
    goal.x = cell.col + marked.tool[0] * 0.5;
    goal.z = cell.row + marked.tool[1] * 0.5;
    goal.pitch = 1.077;
    goal.zoom = bound((Math.min(w, h) * 0.059) / baseScale(), 2.28, 6.5);
    constrain();
  }
  function syncVisibility() {
    if (!visible || doc.hidden) {
      win.cancelAnimationFrame(frame);
      frame = last = 0;
    } else {
      viewDirty = true;
      schedule();
    }
  }
  const intersect = new win.IntersectionObserver(([entry]) => {
    if (entry) {
      visible = entry.isIntersecting;
      syncVisibility();
    }
  });
  const sizing = new win.ResizeObserver(resize);
  function onVisibility() {
    syncVisibility();
  }
  signal.addEventListener(
    'abort',
    () => {
      sizing.disconnect();
      intersect.disconnect();
      doc.removeEventListener('visibilitychange', onVisibility);
    },
    { once: true },
  );
  doc.addEventListener('visibilitychange', onVisibility);
  intersect.observe(canvas);
  sizing.observe(canvas);
  setPhase(options.phase);
  resize();
  setPlans(options.plans);
  starting = false;
  return {
    setPlans,
    captureView: () => ({ ...pose }),
    setMark,
    setPhase,
    zoom,
    pan,
    rotate,
    homeView,
    focus,
    showPlot,
    pick,
    motion(quiet: boolean) {
      reduce = quiet;
      viewDirty = true;
      schedule();
    },
    orbit(enabled: boolean) {
      auto = enabled;
      schedule();
    },
    refresh() {
      viewDirty = true;
      schedule();
    },
  };
}
