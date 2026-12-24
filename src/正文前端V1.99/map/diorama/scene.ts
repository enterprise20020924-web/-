import { buildings, cellAt, GRID_COLS as width, GRID_ROWS as height, type PlannedBuilding } from '../campus-build-grid';
import { loadThreeIntroRuntime, type Intro3DRuntime } from '../shared-three-loader';
import type { CampusSchedulePeriod } from '../campus-character-schedule';
import survey from '../campus-build-survey.json' with { type: 'json' };
import { Kit, Surface, hitModel, type MeshPart } from './geometry';
import { terrain, crossing } from './grounds';
import { offshore } from './offshore';
import { architecture, maquettes } from './landmarks';
import { vertex, pixel, shadowPixel, shadowVertex } from './lighting';

export interface CellPoint {
  col: number;
  row: number;
  onLand: boolean;
}
export type ModelSelection = {
  hit: CellPoint | null;
  locked: string;
  tool: readonly [number, number];
  highlight: boolean;
  permitted: boolean;
};
export type SceneView = {
  yaw: number;
  pitch: number;
  zoom: number;
  x: number;
  z: number;
};
export type ModelLabel = { x: number; z: number; height: number; title: string; key: string; priority: number };
const bound = (n: number, l: number, h: number) => Math.min(h, Math.max(l, n));
const byId = new Map(buildings.map((b, i) => [b.id, i + 1]));
const landmarks = [
  'power',
  'library',
  'arena',
  'teaching',
  'shrine',
  'gate',
  'dorm-b',
  'pool',
  'shops',
  'gym',
  'exchange',
  'dining',
  'hospital',
  'clubs',
  'dojo',
  'volleyball',
];
const codes = new Uint8Array(width * height * 4);
for (let i = 0; i < width * height; i++) {
  const cell = cellAt(i % width, Math.floor(i / width));
  codes[i * 4] = cell.kind === 'outside' ? 0 : cell.kind === 'buildable' ? 255 : 68;
  codes[i * 4 + 1] = cell.kind === 'building' ? byId.get(cell.building.id)! : 0;
}
function ocean() {
  const g = new Kit();
  g.flat(26, 23, 450, 450, -0.6, 0x177ebe, Surface.Sea);
  return g.finish();
}
const rays: Record<CampusSchedulePeriod, [number, number]> = {
  daytime: [-0.56, 0.42],
  afterSchool: [-1.12, -0.82],
  home: [0.78, -0.64],
};
const fixtureKey = (b: PlannedBuilding) => 'plan-' + b.id;
// Red and green store the pools of warm and cool light at road level.
function lightMap(doc: Document, T: Intro3DRuntime) {
  const el = doc.createElement('canvas');
  el.width = (width + 4) * 9;
  el.height = (height + 4) * 9;
  const ctx = el.getContext('2d')!;
  ctx.scale(9, 9);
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
    for (let i = 0; i < cols; i += 1.68) spot(col + i + 0.5, row + rows - 0.08, side > 3 ? 2.26 : 1.22, false, 0.747);
    for (let j = 0; j < rows; j += 1.97) spot(col + 0.19, row + 0.52 + j, 1.99, false, 0.528);
  }
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      if (survey.terrain[row][col] === 'w' && row % 2 === 1) spot(col + 0.5, row + 0.5, 2.75, true, 0.64);
    }
  for (const [x, z, r] of [
    [26, 30, 4.7],
    [26, 22, 6],
    [7.6, 20.5, 5],
    [46.6, 32, 3],
    [9.75, 9.3, 3.5],
    [41.5, 25, 6],
    [46.8, 25, 6],
  ])
    spot(x, z, r, true);
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) spot(26 + 3 * side, 39 + i * 1.65, 1.68, false, 0.84);
  const texture = new T.CanvasTexture(el);
  texture.flipY = false;
  return texture;
}
export async function openModel(
  canvas: HTMLCanvasElement,
  options: {
    signal: AbortSignal;
    phase: CampusSchedulePeriod;
    reduce: boolean;
    plans: PlannedBuilding[];
    mark: ModelSelection;
    fail: (error: unknown) => void;
    view: (pose: SceneView, w: number, h: number, scale: number, labels: ModelLabel[]) => void;
  },
) {
  const signal = options.signal;
  const T = await loadThreeIntroRuntime(signal);
  signal.throwIfAborted();
  const doc = canvas.ownerDocument,
    win = doc.defaultView!;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false });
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
    camera = new T.OrthographicCamera(-32, 32, 20, -20, 0.1, 370);
  const size = win.innerWidth <= 720 ? 1024 : 2048;
  const target = retain(
    new T.WebGLRenderTarget(size, size, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: true }),
  );
  const lanterns = retain(lightMap(doc, T));
  const atlas = codes.slice(),
    info = retain(new T.DataTexture(atlas, width, height));
  const uniforms = {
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
    inspected: { value: 0 },
    hovering: { value: 0 },
    riseId: { value: -1 },
    rise: { value: 1 },
    restoring: { value: 1 },
    draft: { value: 0 },
    planting: { value: 0 },
    detail: { value: 0 },
    focusPulse: { value: 0 },
  };
  const lit = retain(
    new T.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: pixel, side: T.DoubleSide }),
  );
  const shadow = retain(
    new T.ShaderMaterial({
      uniforms: { sun: uniforms.sun, survey: uniforms.survey, planting: uniforms.planting },
      vertexShader: shadowVertex,
      fragmentShader: shadowPixel,
      side: T.DoubleSide,
    }),
  );
  function addMesh(data: MeshPart) {
    const geometry = retain(new T.BufferGeometry());
    geometry.setAttribute('position', new T.BufferAttribute(data.positions, 3));
    const packed = new T.InterleavedBuffer(data.paints, 5);
    geometry.setAttribute('paint', new T.InterleavedBufferAttribute(packed, 4, 0));
    geometry.setAttribute('landmark', new T.InterleavedBufferAttribute(packed, 1, 4));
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
  const fixedLabels = island.bounds
    .map(b => {
      const facility = buildings[b.owner - 1],
        p = landmarks.indexOf(facility.id);
      return {
        x: (b.minX + b.maxX) * 0.5,
        z: (b.minZ + b.maxZ) * 0.5,
        height: b.top,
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
    entrance = reduce ? 1 : 0,
    anim = 1;
  const pose: SceneView = { x: 26, z: 24, zoom: 1, yaw: -0.235, pitch: 0.78 },
    goal = { ...pose };
  const home = () => ({
    x: 26,
    z: 24,
    zoom: 1,
    yaw: w > h * 2 ? -0.149 : -0.235,
    pitch: w > h * 2 ? 0.486 : w < h * 1.13 ? 0.87 : 0.696,
  });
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
    uniforms.light.value.set(phase === 'afterSchool' ? 1 : 0, phase === 'home' ? 1 : 0);
    uniforms.sun.value.set(...rays[phase]);
    shadeDirty = true;
    schedule();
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
    shapes = maquettes(plans);
    atlas.set(codes);
    if (items.length) planMesh = addMesh(shapes);
    plans.forEach((item, i) => {
      for (let z = item.row; z < item.row + item.rows; z++)
        for (let x = item.col; x < item.col + item.cols; x++) {
          const p = (z * width + x) * 4;
          atlas[p] = 68;
          atlas[p + 1] = 100 + i;
          atlas[p + 2] = 255;
        }
    });
    labels = shapes.bounds
      .map(({ owner, top }) => {
        const b = plans[owner - 100];
        return {
          x: b.col + b.cols * 0.5,
          z: b.row + b.rows * 0.5,
          height: top,
          title: '规划 ' + b.id,
          key: fixtureKey(b),
          priority: -1,
        };
      })
      .concat(fixedLabels);
    info.needsUpdate = true;
    buildAt = fresh ? now : -1;
    uniforms.riseId.value = fresh ? plans.findIndex(b => b.id === lastId) + 100 : -1;
    shadeDirty = viewDirty = true;
    setMark(marked);
  }
  const locate = (key: string) =>
    byId.get(key) ?? (key.startsWith('plan-') ? plans.findIndex(p => fixtureKey(p) === key) + 100 : 0);
  function setMark(m: ModelSelection) {
    const prior = marked;
    marked = m;
    uniforms.highlight.value = m.highlight ? 1 : 0;
    uniforms.inspected.value = locate(m.locked);
    const active = !!m.tool[0];
    if (active !== !!uniforms.planting.value) {
      shadeDirty = true;
      uniforms.planting.value = active ? 1 : 0;
    }
    if (active !== !!prior.tool[0]) {
      goal.pitch = active ? 1.174 : home().pitch;
      if (active) goal.zoom = Math.max(goal.zoom, w < h ? 1.87 : 1.46);
      viewDirty = true;
    }
    const { hit } = m;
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
      if (!active && hit.onLand) uniforms.hovering.value = atlas[(hit.row * width + hit.col) * 4 + 1] || 0;
    } else uniforms.cursor.value.set(0, 0, 0, 0);
    if (prior.locked !== m.locked) viewDirty = true;
    schedule();
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(1.7, win.devicePixelRatio || 1, Math.sqrt(1850000 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (starting || (!marked.tool[0] && Math.abs(goal.zoom - 1) < 0.00001)) {
      const model = home();
      if (starting) {
        Object.assign(goal, model);
        Object.assign(pose, goal);
      } else goal.pitch = model.pitch;
    }
    viewDirty = true;
    schedule();
  }
  function projectView() {
    const pitch = pose.pitch,
      yaw = pose.yaw;
    scale = Math.min(w / (w < h ? 60 : 57.3), h / (w > h * 2 ? 29.2 : 37.75)) * pose.zoom;
    const l = w / (2 * scale),
      t = h / (2 * scale);
    camera.left = -l;
    camera.right = l;
    camera.top = t;
    camera.bottom = -t;
    camera.updateProjectionMatrix();
    const dir = uniforms.eye.value;
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.set(pose.x + dir.x * 150, dir.y * 150, pose.z + dir.z * 150);
    camera.lookAt(pose.x, 0, pose.z);
    camera.updateMatrixWorld();
    uniforms.detail.value = bound((scale - 9) / 16, 0, 1);
    options.view(pose, w, h, scale, labels);
  }
  function renderShadows() {
    scene.overrideMaterial = shadow;
    if (draftMesh) draftMesh.visible = false;
    sea.visible = wildlife.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    sea.visible = wildlife.visible = true;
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
      entrance >= 1 &&
      (auto || anim >= 1)
    ) {
      schedule();
      return;
    }
    const dt = last ? Math.min(0.076, (timestamp - last) * 0.001) : 0.016;
    last = timestamp;
    if (!reduce) now += dt;
    const amount = reduce ? 1 : 1 - Math.exp(-dt * 13);
    if (entrance < 1) {
      entrance = reduce ? 1 : Math.min(1, entrance + dt * 1.4);
      uniforms.restoring.value = 1 - 0.82 * (1 - entrance) ** 3;
      viewDirty = true;
    }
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
    const x = ((now * 1.43 + 21) % 81) - 14;
    const lane = (u: number) => 45.54 + 6.52 * Math.exp(-(((u - 26) / 8.2) ** 2)) + 3.58 * bound((u - 30) / 9, 0, 1);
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
  function pick(x: number, y: number): CellPoint | null {
    if (!w || !h || !scale) return null;
    const foot = projectGround(x, y);
    if (!marked.tool[0]) {
      const dx = Math.sin(pose.yaw) / Math.tan(pose.pitch),
        dz = Math.cos(pose.yaw) / Math.tan(pose.pitch);
      const a = hitModel(island, foot.x, foot.z, dx, dz);
      const b = hitModel(shapes, foot.x, foot.z, dx, dz, a.height);
      if (b.owner) {
        const p = plans[b.owner - 100];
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
    goal.yaw += Math.round((pose.yaw - goal.yaw) / (2 * Math.PI)) * 2 * Math.PI;
    constrain();
  }
  function focus(key: string) {
    const owner = locate(key);
    const mesh = owner >= 100 ? shapes : island;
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
    goal.zoom = bound(fit / (scale / pose.zoom), 1, 4.6);
    constrain();
  }
  function showPlot(cell: CellPoint) {
    goal.x = cell.col + marked.tool[0] * 0.5;
    goal.z = cell.row + marked.tool[1] * 0.5;
    goal.pitch = 1.011;
    goal.zoom = bound((Math.min(w, h) * 0.068) / (scale / pose.zoom), 2.04, 4.57);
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
