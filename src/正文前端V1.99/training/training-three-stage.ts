import {
  createIntroClock,
  prepareThreeIntro,
  loadThreeIntroRuntime,
  type IntroResources,
  type Intro3DRuntime,
} from '../map/shared-three-loader';
import type { TrainingEmblem, TrainingMode, TrainingStageVisualPreset } from './catalog';
import { createSlashOverlay, impactAt } from './slash-overlay';
import {
  celestialAtlas,
  celestialSphere,
  celestialInstrument,
  engravedWheels,
  orbitalLines,
  weatherTexture,
  particleSeeds,
  meteorQuads,
  portraitAureole,
} from './stage-geometries';
import * as shader from './stage-shaders';

const rad = Math.PI / 180;
const lens = Math.tan(19 * rad);
const celestialOrder = ['luna', 'terra', 'sol'] as const satisfies readonly TrainingEmblem[];
const poses = [
  { earth: [18, -28, -6], tilt: [16, -22, 8, 41], speed: [0.08, -0.05, 0.11, -0.07], look: [-0.18, 0.14, 0] },
  { earth: [-14, 24, 19], tilt: [-48, 32, -26, 58], speed: [0.22, -0.31, 0.18, -0.13], look: [0, 0, 0] },
  { earth: [34, 68, -22], tilt: [62, -54, 15, 82], speed: [0.16, -0.24, 0.35, -0.14], look: [0.22, -0.12, -0.35] },
];
const layouts = [
  { z: 13.069, x: 0, earth: [-5.6, 0.42, -5.2, 1], wheel: [5.85, 0.28, -3, 1], grid: [48, 32], dpr: 1.25 },
  {
    z: 13.6,
    x: 0.25,
    earth: [-4.85, 0.38, -5.4, 0.88],
    wheel: [5.1, 0.28, -3.2, 0.86],
    grid: [36, 24],
    dpr: 1.25,
  },
  { z: 12.2, x: 0, earth: [-5.4, 0.3, -5.2, 0.82], wheel: [5.5, 0.22, -3, 0.78], grid: [36, 24], dpr: 1.25 },
  {
    z: 15.2,
    x: 0.1,
    earth: [-2.9, 1.65, -6, 0.72],
    wheel: [2.35, 0.45, -3.4, 0.68],
    grid: [32, 20],
    dpr: 1.2,
  },
];
const tierFor = (w: number, h: number) => (h < 560 && w >= 560 ? 2 : w < 760 ? 3 : w < 1050 ? 1 : 0);
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const out = (x: number) => 1 - (1 - clamp01(x)) ** 3;
function release(x: number, overshoot: number) {
  const t = clamp01(x) - 1;
  return 1 + (overshoot + 1) * t * t * t + overshoot * t * t;
}
export interface TrainingSceneState {
  index: number;
  mode: TrainingMode;
  midnight: boolean;
  observing: boolean;
  preset?: TrainingStageVisualPreset;
}

export interface TelescopeView {
  yaw: number;
  pitch: number;
  magnification: number;
  sunlight: number;
}

export function createTrainingStage(
  host: HTMLElement,
  readState: () => TrainingSceneState,
  signal: AbortSignal,
  onLoss: () => void,
  onImpact: () => void,
) {
  const job = prepareThreeIntro(resources => initialize(host, readState, resources, onLoss, onImpact));
  signal.addEventListener('abort', job.destroy, { once: true });
  return job.ready;
}

async function initialize(
  host: HTMLElement,
  readState: () => TrainingSceneState,
  resources: IntroResources,
  onLoss: () => void,
  onImpact: () => void,
) {
  const { signal, keep } = resources;
  const doc = host.ownerDocument,
    win = doc.defaultView!;
  const entered = win.performance.now();
  const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = doc.createElement('canvas');
  canvas.className = 'amami-training-gl';
  canvas.setAttribute('aria-hidden', 'true');
  const mobile = tierFor(host.clientWidth, host.clientHeight) === 3;
  const options: WebGLContextAttributes = {
    alpha: true,
    premultipliedAlpha: true,
    antialias: !mobile,
    powerPreference: mobile ? 'low-power' : 'high-performance',
  };
  const gl = canvas.getContext('webgl2', options);
  if (!gl) return null;
  const lose = gl.getExtension('WEBGL_lose_context');
  let renderer: InstanceType<Intro3DRuntime['WebGLRenderer']> | undefined;
  let pendingPrograms: Set<unknown> | undefined;
  signal.addEventListener(
    'abort',
    () => {
      pendingPrograms?.clear();
      if (renderer && gl.isContextLost()) {
        // The context-lost event already released the context. Its extensions are unavailable here.
        const lostRenderer = renderer;
        resources.renderer = undefined;
        queueMicrotask(() => lostRenderer.dispose());
      }
      if (!renderer && !gl.isContextLost()) lose?.loseContext();
      canvas.remove();
    },
    { once: true },
  );
  canvas.addEventListener('webglcontextlost', onLoss, { signal });
  const runtime = await loadThreeIntroRuntime(signal).catch(() => null);
  if (signal.aborted) return null;
  if (!runtime) {
    onLoss();
    return null;
  }
  const rt = runtime;
  try {
    renderer = resources.renderer = new rt.WebGLRenderer({ canvas, context: gl, ...options });
  } catch {
    onLoss();
    return null;
  }
  const gpu = renderer!;
  gpu.setClearColor(0, 0);
  host.prepend(canvas);
  const scene = new rt.Scene(),
    camera = new rt.PerspectiveCamera(38, 1, 0.1, 48);
  const astrolabeGroup = new rt.Group(),
    celestialGroup = new rt.Group();
  astrolabeGroup.name = 'astrolabe';
  celestialGroup.name = 'celestial-sphere';
  scene.add(celestialGroup, astrolabeGroup);
  let state = readState();
  const aim = new rt.Vector3();
  let view: TelescopeView = { yaw: 0, pitch: 0, magnification: 1, sunlight: 57 };
  let zoom = 1,
    yaw = 0,
    pitch = 0;
  let tier = tierFor(host.clientWidth, host.clientHeight),
    layout = layouts[tier];
  let width = 1,
    height = 1,
    sx = 1,
    sy = 1,
    hostLeft = 0,
    hostTop = 0;
  const ptr = new rt.Vector2(),
    ptrGoal = new rt.Vector2(),
    look = new rt.Vector3();
  const ray = new rt.Vector3(),
    style = new rt.Vector3(),
    targetStyle = new rt.Vector3();
  const colorKeys = ['uDark', 'uField', 'uFresnel', 'uMetal', 'uEdge', 'uLight', 'uAccent', 'uCorona'] as const;
  const palette = () => shader.palettes[state.midnight ? 'midnight' : 'day'][state.mode][state.index];
  const colors = colorKeys.map((_, i) => new rt.Color(palette().surface[i]));
  const targets = colors.map(c => c.clone());
  const time = { value: 0 },
    special = { value: Number(state.mode === 'special') },
    night = { value: Number(state.midnight) };
  const weatherTex = keep(weatherTexture(rt, doc));
  const atlasTex = keep(celestialAtlas(rt, doc));
  const uniforms = {
    ...Object.fromEntries(colorKeys.map((key, i) => [key, { value: colors[i] }])),
    uTime: time,
    uFlow: { value: 0 },
    uWeather: { value: weatherTex },
    uAtlas: { value: atlasTex },
    uPointer: { value: ptr },
    uViewport: { value: new rt.Vector2() },
    uCardBounds: { value: new rt.Vector3() },
    uSpecial: special,
    uNight: night,
    uStyle: { value: style },
    uScan: { value: 1 },
    uIgnition: { value: 0.2 },
    uBeamLight: { value: 0 },
    uStrike: { value: 0 },
    uSurvey: { value: Number(state.observing) },
    uSunward: { value: 57 * rad },
    uTurn: { value: 0 },
    uDpr: { value: 1 },
    uHeader: { value: 0 },
    uRadius: { value: 7.4 },
    uLens: { value: new rt.Vector2() },
    uPlanetView: { value: new rt.Vector3() },
    uFocusView: { value: new rt.Vector3() },
  };
  function material(vertexShader: string, fragmentShader: string, extra = {}, options = {}) {
    const mat = keep(
      new rt.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { ...uniforms, ...extra },
        ...options,
      }),
    );
    mat.forceSinglePass = true;
    return mat;
  }
  const additive = { transparent: true, depthWrite: false, blending: rt.AdditiveBlending };
  const quad = keep(new rt.PlaneGeometry(1, 1));
  const field = new rt.Mesh(quad, material(shader.fieldVertex, shader.fieldFragment, {}, { depthWrite: false }));
  field.frustumCulled = false;
  // Drawing the opaque hemisphere first lets early depth rejection skip its covered sky pixels.
  field.renderOrder = -4;
  scene.add(field);

  const globes = new Map<number, InstanceType<typeof rt.BufferGeometry>>();
  function globe() {
    const [u, v] = state.observing ? [112, 76] : layout.grid;
    if (!globes.has(u)) globes.set(u, keep(celestialSphere(rt, u, v)));
    return globes.get(u);
  }
  const earth = new rt.Group(),
    chartFrame = new rt.Object3D();
  const globeMesh = new rt.Mesh(
    globe(),
    material(shader.planetVertex, shader.planetFragment, { uChartFrame: { value: chartFrame.matrix } }),
  );
  const north = new rt.Vector3(0, 1, 0),
    eyeDirection = new rt.Vector3();
  globeMesh.scale.setScalar(7.4);
  globeMesh.renderOrder = -5;
  celestialGroup.add(earth, globeMesh);
  const equatorMat = keep(new rt.LineBasicMaterial({ ...additive, opacity: 0.5 }));
  const equator = new rt.LineSegments(
    keep(
      orbitalLines(rt, [
        [7.52, 1.51, 192],
        [7.63, 1.52, 192],
      ]),
    ),
    equatorMat,
  );
  earth.add(equator);
  const orbitVeils = [
    [7.64, 8.01, 1.52],
    [8.18, 8.32, 1.46],
  ].map(([inner, outer, tilt]) => {
    const ring = new rt.Mesh(
      keep(new rt.RingGeometry(inner, outer, 192, 1)),
      material(
        shader.orbitVertex,
        shader.orbitFragment,
        { uOrbitRadii: { value: new rt.Vector2(inner, outer) } },
        { ...additive, side: rt.DoubleSide },
      ),
    );
    ring.rotation.x = tilt;
    earth.add(ring);
    return ring;
  });
  const moons = new rt.Points(
    keep(particleSeeds(rt, 12, 15367)),
    material(shader.satelliteVertex, shader.satelliteFragment, {}, additive),
  );
  moons.frustumCulled = false;
  moons.rotation.x = 1.49;
  earth.add(moons);

  const wheels = Array.from({ length: 4 }, () => new rt.Object3D());
  const outerCarrier = new rt.Object3D();
  const wheelUniform = { value: wheels.map(w => w.matrix) };
  const radii = [4.55, 3.65, 2.45, 3.04];
  const dial = new rt.Mesh(
    quad,
    material(
      shader.surfaceVertex,
      shader.dialFragment,
      {},
      { transparent: true, depthWrite: false, side: rt.DoubleSide },
    ),
  );
  dial.name = 'celestial-dial';
  dial.position.z = -0.39;
  dial.scale.setScalar(7.72);
  dial.renderOrder = 1;
  const burst = new rt.Mesh(quad, material(shader.surfaceVertex, shader.burstFragment, {}, additive));
  burst.name = 'crown-sunburst';
  burst.position.z = -0.035;
  burst.scale.setScalar(6.1);
  burst.renderOrder = 2;
  astrolabeGroup.add(dial, burst);
  for (const metal of [true, false]) {
    const geo = keep(engravedWheels(rt, radii, metal));
    const mat = material(
      shader.wheelVertex,
      shader.wheelFragment,
      {
        uWheels: wheelUniform,
        uMetalBand: { value: Number(metal) },
      },
      { transparent: true, depthWrite: metal, side: rt.DoubleSide },
    );
    const mesh = metal ? new rt.Mesh(geo, mat) : new rt.LineSegments(geo, mat);
    mesh.renderOrder = metal ? 3 : 4;
    astrolabeGroup.add(mesh);
  }
  const instruments = celestialOrder.map(kind => keep(celestialInstrument(rt, kind)));
  const bodyStyles = celestialOrder.map((_, i) => new rt.Vector3(Number(i === 0), Number(i === 1), Number(i === 2)));
  const morph = bodyStyles[state.index].clone();
  function miniature(index: number, foreground: boolean) {
    const bodyStyle = { value: foreground ? bodyStyles[index] : morph };
    const open = { value: foreground ? 0 : 1 },
      spin = { value: 0 },
      tilt = { value: 0 },
      pulse = { value: 0 };
    const phase = { value: 0 },
      layer = { value: Number(foreground) };
    const body = new rt.Mesh(
      quad,
      material(
        shader.bodyVertex,
        shader.bodyFragment,
        {
          uBodyStyle: bodyStyle,
          uSpin: spin,
          uTilt: tilt,
          uPulse: pulse,
          uForeground: layer,
        },
        { transparent: true },
      ),
    );
    const rigStyle = { value: bodyStyles[index] };
    const rig = new rt.Mesh(
      instruments[index],
      material(
        shader.instrumentVertex,
        shader.instrumentFragment,
        {
          uBodyStyle: rigStyle,
          uOpen: open,
          uPhase: phase,
          uForeground: layer,
        },
        { transparent: true, side: rt.DoubleSide },
      ),
    );
    const group = new rt.Group();
    body.renderOrder = foreground ? 6 : 5;
    rig.renderOrder = foreground ? 7 : 5.1;
    group.add(body, rig);
    return { group, body, rig, rigStyle, open, spin, tilt, pulse, phase };
  }
  const center = miniature(state.index, false);
  center.group.name = 'central-orrery';
  astrolabeGroup.add(center.group);
  const impact = { value: 1 };
  const shock = new rt.Mesh(
    keep(new rt.RingGeometry(0.82, 1, 144, 1)),
    material(shader.impactVertex, shader.impactFragment, { uImpact: impact }, { ...additive, side: rt.DoubleSide }),
  );
  shock.name = 'impact-wave';
  shock.renderOrder = 5;
  shock.frustumCulled = false;
  astrolabeGroup.add(shock);
  const horizon = new rt.Mesh(
    keep(new rt.PlaneGeometry(1, 1, 64, 1)),
    material(shader.horizonVertex, shader.horizonFragment, {}, { ...additive, depthTest: false }),
  );
  horizon.name = 'aurora';
  horizon.frustumCulled = false;
  horizon.renderOrder = -3;
  scene.add(horizon);
  const beamGeo = keep(new rt.BufferGeometry());
  const plane = quad.toNonIndexed();
  for (const key of ['position', 'uv']) {
    const attr = plane.getAttribute(key);
    beamGeo.setAttribute(
      key,
      new rt.Float32BufferAttribute([...attr.array, ...attr.array, ...attr.array], attr.itemSize),
    );
  }
  plane.dispose();
  beamGeo.setAttribute(
    'aBeam',
    new rt.Float32BufferAttribute(
      Array.from({ length: 18 }, (_, i) => Math.floor(i / 6)),
      1,
    ),
  );
  const beams = new rt.Mesh(
    beamGeo,
    material(shader.beamVertex, shader.beamFragment, {}, { ...additive, side: rt.DoubleSide }),
  );
  beams.position.set(2.43, -0.33, -1.1);
  beams.renderOrder = -2;
  beams.frustumCulled = false;
  scene.add(beams);
  const glory = new rt.Mesh(
    keep(portraitAureole(rt)),
    material(shader.gloryVertex, shader.gloryFragment, {}, { ...additive, depthTest: false }),
  );
  glory.name = 'portrait-aureole';
  glory.frustumCulled = false;
  glory.renderOrder = 2;
  const headNdc = new rt.Vector2(),
    portraitHub = new rt.Vector2();
  let portraitHubRadius = 0;
  let gloryPixels = 1;
  scene.add(glory);
  function motes(layer: number, count: number, seed: number) {
    const geo = keep(particleSeeds(rt, count, seed));
    const points = new rt.Points(
      geo,
      material(shader.motesVertex, shader.motesFragment, { uLayer: { value: layer } }, additive),
    );
    points.frustumCulled = false;
    points.renderOrder = layer === 0 ? -3 : 5;
    scene.add(points);
    return geo;
  }
  const stars = motes(0, 420, 41727),
    embers = motes(1, 132, 31419),
    flares = motes(2, 8, 23971);
  const fixedStars = [
    [0.076, 0.834, 0.72],
    [0.27, 0.91, 0.42],
    [0.382, 0.57, 0.88],
    [0.505, 0.78, 0.61],
    [0.68, 0.94, 0.53],
    [0.89, 0.66, 1],
    [0.93, 0.32, 0.68],
    [0.56, 0.15, 0.79],
  ];
  fixedStars.forEach(([x, y, s], i) => flares.attributes.position.setXYZ(i, x, y, s));
  const meteors = new rt.Mesh(
    keep(meteorQuads(rt, 12)),
    material(shader.meteorVertex, shader.meteorFragment, {}, { ...additive, side: rt.DoubleSide }),
  );
  meteors.frustumCulled = false;
  meteors.renderOrder = -1;
  scene.add(meteors);

  const slots = celestialOrder.map((kind, i) => {
    const core = miniature(i, true);
    const group = core.group;
    group.name = 'slot-' + kind;
    scene.add(group);
    return {
      group,
      core,
      hover: 0,
      button: null as HTMLButtonElement | null,
      x: 0,
      y: 0,
      w: 1,
      left: 0,
      top: 0,
      bw: 1,
      bh: 1,
      slide: 0,
      fromSlide: 0,
      fromActive: 0,
      progress: 0,
      lastSlide: NaN,
      spin: [0.13, 0.39, -0.15][i],
      leanX: 0,
      leanY: 0,
      pulseAt: -Infinity,
    };
  });
  const sockets = slots.map(() => new rt.Vector3());
  const liners = new rt.InstancedMesh(
    quad,
    material(
      shader.socketVertex,
      shader.socketFragment,
      { uSockets: { value: sockets } },
      { transparent: true, depthTest: false, depthWrite: false },
    ),
    sockets.length,
  );
  liners.frustumCulled = false;
  liners.renderOrder = 5.5;
  scene.add(liners);
  // Instance attributes are owned by the mesh in r170.
  keep(liners);
  const character = host.querySelector<HTMLElement>('.amami-training-character')!;
  let charX = 0,
    charY = 0;
  let rim: Animation | undefined;
  const front = doc.createElement('canvas');
  front.className = 'amami-training-slash-fx';
  front.setAttribute('aria-hidden', 'true');
  host.append(front);
  const slash = createSlashOverlay(front, rt, camera, slots, astrolabeGroup);
  signal.addEventListener(
    'abort',
    () => {
      slash.dispose();
      front.remove();
      rim?.cancel();
      character.style.removeProperty('--tr-char-x');
      character.style.removeProperty('--tr-char-y');
      // Release offscreen procedural canvases and shrink the detached WebGL backing store after teardown.
      for (const tex of [weatherTex, atlasTex]) {
        const img = tex.image as HTMLCanvasElement | undefined;
        if (img) img.width = img.height = 0;
      }
      queueMicrotask(() => {
        canvas.width = 0;
        canvas.height = 0;
      });
    },
    { once: true },
  );
  doc.addEventListener(
    'visibilitychange',
    () => {
      host.style.setProperty('--tr-motion-state', doc.hidden || !visible ? 'paused' : 'running');
      if (doc.hidden) slash.sleep();
    },
    { signal },
  );
  let introAt = win.performance.now(),
    changedAt = -Infinity,
    assembledAt = -Infinity,
    lastPointerAt = -Infinity,
    lastRenderAt = 0,
    accDt = 0,
    renderedOnce = false;
  let modeAt = -Infinity,
    fromSpecial = special.value,
    flip = 0,
    fromFlip = 0,
    toFlip = 0;
  let visible = false,
    selected = state.index,
    hovered = -1;
  let earthState = state,
    wheelState = state;
  const fromMorph = morph.clone();
  const pointerLocal = new rt.Vector2();
  const ang = wheels.map((_, i) => i * 0.74);
  const incl = wheels.map((_, i) => poses[selected].tilt[i] * rad);
  const cant = wheels.map((_, i) => Math.sin(i * 1.9 + selected) * 0.37);
  const speed = [...poses[selected].speed];
  function setTargets() {
    targets.forEach((c, i) => c.set(palette().surface[i]));
    if (state.preset?.accentOverride) targets[6].set(state.preset.accentOverride[Number(state.midnight)]);
    targetStyle.set(Number(selected === 0), Number(selected === 1), Number(selected === 2));
  }
  setTargets();
  style.copy(targetStyle);
  morph.copy(style);
  function movePortrait(x: number, y: number) {
    if (x === charX && y === charY) return;
    charX = x;
    charY = y;
    character.style.setProperty('--tr-char-x', x + 'px');
    character.style.setProperty('--tr-char-y', y + 'px');
  }
  function resize() {
    const box = host.getBoundingClientRect();
    width = host.clientWidth;
    height = host.clientHeight;
    if (!width || !height || !box.width || !box.height) return;
    sx = box.width / width;
    sy = box.height / height;
    tier = tierFor(width, height);
    layout = layouts[tier];
    if (tier >= 2) {
      leave();
      ptr.set(0, 0);
      movePortrait(0, 0);
    }
    const dpr = Math.min(win.devicePixelRatio, layout.dpr);
    if (uniforms.uDpr.value !== dpr) gpu.setPixelRatio(dpr);
    uniforms.uDpr.value = dpr;
    gpu.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    uniforms.uLens.value.set(lens * camera.aspect, lens);
    uniforms.uViewport.value.set(width, height);
    uniforms.uHeader.value = host.querySelector<HTMLElement>('.amami-training-header')!.offsetHeight;
    const [px, py, pz, ps] = layout.earth,
      [ax, ay, az, as] = layout.wheel;
    celestialGroup.position.set(px, py, pz);
    celestialGroup.scale.setScalar(ps);
    astrolabeGroup.position.set(ax, ay, az);
    astrolabeGroup.scale.setScalar(as);
    center.group.scale.setScalar(1.43);
    uniforms.uRadius.value = 7.4 * ps;
    globeMesh.geometry = globe();
    eyeDirection.set(layout.x, 0, layout.z).sub(celestialGroup.position).normalize();
    globeMesh.quaternion.setFromUnitVectors(north, eyeDirection);
    stars.setDrawRange(0, tier === 0 ? 420 : tier === 3 ? 160 : 256);
    embers.setDrawRange(0, tier === 0 ? 132 : tier === 3 ? 54 : 84);
    meteors.geometry.setDrawRange(0, (tier === 0 ? 12 : 8) * 6);
    measureAnchors(box);
    lastRenderAt = 0;
    if (still && visible) request();
  }
  function measureAnchors(box: DOMRect) {
    hostLeft = box.left;
    hostTop = box.top;
    const list = host.querySelector<HTMLElement>('.amami-training-stage-list')!;
    const title = host.querySelector('.amami-training-feature')!.getBoundingClientRect();
    const figure = host.querySelector<HTMLImageElement>('.amami-training-character img:not([hidden])')!;
    const image = figure.getBoundingClientRect();
    const headX = image.width
      ? (image.left + image.width * 0.49 - box.left) / sx - charX
      : width * (tier === 3 ? 0.7 : 0.64);
    const headY = (image.top + image.height * 0.12 - box.top) / sy - charY;
    if (tier === 3) {
      const caption = host.querySelector('.amami-training-character-caption')!.getBoundingClientRect();
      portraitHubRadius = Math.min(width * 0.072, height * 0.043);
      const x = (caption.right - box.left) / sx - portraitHubRadius;
      const y = (caption.bottom - box.top) / sy + 1.25 * portraitHubRadius;
      portraitHub.set((2 * x) / width - 1, 1 - (2 * y) / height);
    }
    headNdc.set((2 * headX) / width - 1, 1 - (2 * headY) / height);
    gloryPixels = 0.79 * Math.min(height * 0.65, width * (tier === 3 ? 0.89 : 0.43));
    slash.resize(
      width,
      height,
      uniforms.uDpr.value,
      tier,
      (title.left - box.left) / sx,
      (title.top - box.top) / sy,
      title.width / sx,
      title.height / sy,
    );
    const deck = list.getBoundingClientRect(),
      left = deck.left;
    uniforms.uCardBounds.value.set(
      (deck.right - box.left) / box.width,
      (deck.top - box.top) / box.height,
      (deck.bottom - box.top) / box.height,
    );
    slots.forEach((slot, i) => {
      slot.button = list.children[i] as HTMLButtonElement;
      const btn = slot.button.getBoundingClientRect(),
        emblem = slot.button.querySelector('.amami-training-emblem-slot')!.getBoundingClientRect();
      slot.left = (left - box.left) / sx;
      slot.top = (btn.top - box.top) / sy;
      slot.bw = btn.width / sx;
      slot.bh = btn.height / sy;
      slot.x = (left - btn.left + emblem.left + emblem.width / 2 - box.left) / sx;
      slot.y = (emblem.top + emblem.height / 2 - box.top) / sy;
      slot.w = emblem.width / sx;
    });
  }
  function updateState(selectedAt = win.performance.now()) {
    const next = readState(),
      change = next.index !== selected || next.mode !== state.mode;
    const modeChanged = next.mode !== state.mode;
    const toggle = state.observing !== next.observing;
    state = next;
    selected = state.index;
    setTargets();
    lastRenderAt = 0;
    if (toggle) {
      globeMesh.geometry = globe();
      lastPointerAt = win.performance.now();
      leave();
      slash.sleep();
      measureAnchors(host.getBoundingClientRect());
    }
    if (state.observing) {
      if (change) {
        changedAt = still ? -Infinity : selectedAt;
        if (still) earthState = state;
      }
      if (still && visible) request();
      return;
    }
    if (change) {
      changedAt = selectedAt;
      measureAnchors(host.getBoundingClientRect());
      slots[selected].pulseAt = changedAt;
      rim?.cancel();
      if (visible && !doc.hidden) {
        rim = character.querySelector('img:not([hidden])')!.animate(
          [
            {
              offset: 0.43,
              filter: 'drop-shadow(-2px 4px 10px var(--tr-char-rim))',
            },
          ],
          { duration: 425, easing: 'ease-out' },
        );
      }
      if (modeChanged) {
        modeAt = changedAt;
        fromSpecial = special.value;
        fromFlip = flip;
        toFlip = flip + Math.PI;
      }
      if (visible && !doc.hidden) slash.fire(changedAt, selected, modeChanged ? 0.75 : 1, state.mode === 'special');
      slots.forEach(s => {
        s.fromSlide = s.slide;
        s.fromActive = s.progress;
      });
    }
  }
  function pointer(clientX: number, clientY: number, index: number) {
    if (tier >= 2 || state.observing) return;
    lastPointerAt = win.performance.now();
    const x = (clientX - hostLeft) / sx,
      y = (clientY - hostTop) / sy;
    ptrGoal.set((2 * x) / width - 1, 1 - (2 * y) / height);
    hovered = index;
    const slot = slots[index];
    if (slot) pointerLocal.set((2 * (x - slot.left - slot.slide)) / slot.bw - 1, 1 - (2 * (y - slot.top)) / slot.bh);
  }
  function leave() {
    lastPointerAt = win.performance.now();
    ptrGoal.set(0, 0);
    pointerLocal.set(0, 0);
    hovered = -1;
  }
  function setView(next: TelescopeView) {
    view = next;
    lastPointerAt = win.performance.now();
    if (still && visible) {
      lastRenderAt = 0;
      request();
    }
  }
  function draw(dt: number) {
    if (!visible || doc.hidden || !width || !height) return;
    const now = win.performance.now(),
      intro = still ? 2000 : now - introAt,
      age = now - changedAt;
    const interactive =
      !renderedOnce ||
      slash.active ||
      intro < 1050 ||
      age < 1100 ||
      now - modeAt < 750 ||
      now - lastPointerAt < 700 ||
      ptr.distanceToSquared(ptrGoal) > 1e-4;
    accDt += dt;
    // Pace ambient slow rotation to ~30 fps and boost cleanly to ~60 fps during transitions or hover.
    const minInterval = interactive ? 15.5 : 32;
    if (lastRenderAt && now - lastRenderAt < minInterval) return;
    const stepDt = renderedOnce ? Math.min(accDt, 0.1) : dt;
    accDt = 0;
    lastRenderAt = now;
    renderedOnce = true;
    const camBlend = still ? 1 : damp(5.8, stepDt),
      blend = still ? 1 : damp(9, stepDt),
      t = (time.value += stepDt);
    const hand = still ? 1 : damp(20, stepDt);
    const focus = uniforms.uSurvey;
    focus.value += (Number(state.observing) - focus.value) * blend;
    if (Math.abs(Number(state.observing) - focus.value) < 0.001) focus.value = Number(state.observing);
    const f = focus.value;
    yaw += (view.yaw - yaw) * hand;
    pitch += (view.pitch - pitch) * hand;
    zoom += (view.magnification - zoom) * hand;
    uniforms.uSunward.value += (view.sunlight * rad - uniforms.uSunward.value) * hand;
    uniforms.uFlow.value += stepDt * (0.48 + 1.13 * style.y + 0.35 * style.z + 0.4 * special.value);
    const modePhase = clamp01((now - modeAt) / 520);
    const calibration = modePhase < 0.5 ? 4 * modePhase ** 3 : 1 - (-2 * modePhase + 2) ** 3 / 2;
    special.value = fromSpecial + (Number(state.mode === 'special') - fromSpecial) * calibration;
    flip = fromFlip + (toFlip - fromFlip) * out((now - modeAt) / 360);
    night.value += (Number(state.midnight) - night.value) * blend;
    colors.forEach((c, i) => c.lerp(targets[i], blend));
    ptr.lerp(ptrGoal, damp(7.2, stepDt));
    if (ptr.distanceToSquared(ptrGoal) < 1e-6) ptr.copy(ptrGoal);
    const nextX = tier < 2 ? Math.round(ptr.x * 9 * 4) / 4 : 0;
    const nextY = tier < 2 ? Math.round(-ptr.y * 4.5 * 4) / 4 : 0;
    movePortrait(nextX, nextY);
    if (age >= 110) earthState = state;
    if (age >= impactAt && assembledAt !== changedAt) {
      assembledAt = changedAt;
      wheelState = state;
      fromMorph.copy(morph);
      center.rig.geometry = instruments[selected];
      center.rigStyle.value = bodyStyles[selected];
      onImpact();
    }
    const pose = poses[earthState.index],
      wheelPose = poses[wheelState.index];
    style.lerp(targetStyle, blend);
    const bodyScale = 1 - 0.13 * style.z;
    const [px, py, pz, ps] = layout.earth;
    const k = lens * Math.min(tier === 2 ? 0.6 : 0.66, 0.77 * camera.aspect) * zoom;
    const distance = layout.z - pz;
    // Project the apparent angular radius so the disk fits both orientations.
    const radius = (distance * k) / Math.sqrt(1 + k * k);
    aim.set(0, tier === 3 ? 0.32 : 0.11, pz);
    celestialGroup.position.set(px, py, pz).lerp(aim, f);
    celestialGroup.scale.setScalar(ps + (radius / (7.4 * bodyScale) - ps) * f);
    eyeDirection.set(layout.x, 0, layout.z).sub(celestialGroup.position).normalize();
    globeMesh.quaternion.setFromUnitVectors(north, eyeDirection);
    const spin = 0.085 * uniforms.uFlow.value;
    const pivot = yaw - spin;
    uniforms.uTurn.value = spin + Math.atan2(Math.sin(pivot), Math.cos(pivot)) * f;
    const inScene = f < 0.995;
    astrolabeGroup.visible = inScene;
    astrolabeGroup.scale.setScalar(layout.wheel[3] * (1 - f));
    glory.visible = beams.visible = horizon.visible = inScene;
    liners.visible = !state.observing;
    globeMesh.scale.setScalar(7.4 * bodyScale);
    earth.scale.setScalar(bodyScale);
    uniforms.uRadius.value = 7.4 * bodyScale * celestialGroup.scale.x;
    const lookAt = pose.look;
    look.x += (lookAt[0] * (1 - f) - look.x) * camBlend;
    look.y += (lookAt[1] * (1 - f) - look.y) * camBlend;
    look.z += (lookAt[2] * (1 - f) - look.z) * camBlend;
    camera.position.set(layout.x * (1 - f) + ptr.x * 0.16, ptr.y * 0.1, layout.z + (1 - out(intro / 680)) * 1.531);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    if (tier === 3) {
      ray.set(portraitHub.x, portraitHub.y, -1).unproject(camera).sub(camera.position);
      const distance = (layout.wheel[2] - camera.position.z) / ray.z;
      astrolabeGroup.position.copy(camera.position).addScaledVector(ray, distance);
      center.group.scale.setScalar(
        (2 * portraitHubRadius * (camera.position.z - layout.wheel[2]) * lens) / (height * layout.wheel[3] * 0.68),
      );
    }
    uniforms.uPlanetView.value.copy(celestialGroup.position).applyMatrix4(camera.matrixWorldInverse);
    uniforms.uFocusView.value.copy(astrolabeGroup.position).applyMatrix4(camera.matrixWorldInverse);
    uniforms.uIgnition.value = 0.2 + 0.8 * out(intro / 680);
    uniforms.uBeamLight.value = (1 - f) * out((intro - 280) / 580) * (0.62 + 0.03 * night.value + 0.3 * special.value);
    ray
      .set(headNdc.x + (2 * charX) / width, headNdc.y - (2 * charY) / height, -1)
      .unproject(camera)
      .sub(camera.position);
    glory.position.copy(camera.position).addScaledVector(ray, (-1.1 - camera.position.z) / ray.z);
    glory.scale.setScalar((4 * gloryPixels * (camera.position.z + 1.1) * lens) / height);
    glory.quaternion.copy(camera.quaternion);
    beams.position.x = glory.position.x;
    const euler = earthState.preset?.planetEuler;
    earth.rotation.x +=
      ((euler?.[0] ?? pose.earth[0] * rad) * (1 - f) + pitch * f - earth.rotation.x) *
      (state.observing ? hand : camBlend);
    earth.rotation.y +=
      ((euler?.[1] ?? pose.earth[1] * rad) * (1 - f) - 22 * rad * (1 - out(intro / 680)) - earth.rotation.y) * camBlend;
    earth.rotation.z += ((euler?.[2] ?? pose.earth[2] * rad) * (1 - f) - earth.rotation.z) * camBlend;
    chartFrame.quaternion.copy(earth.quaternion).invert().multiply(globeMesh.quaternion);
    chartFrame.updateMatrix();
    equatorMat.color.setRGB(
      0.48 * style.x + 0.13 * style.y + 0.98 * style.z,
      0.58 * style.x + 0.51 * style.y + 0.43 * style.z,
      0.7 * style.x + 0.77 * style.y + 0.09 * style.z,
    );
    equatorMat.opacity = (0.18 + 0.11 * special.value + 0.22 * style.z) * (1 - f);
    equator.visible = moons.visible = inScene;
    orbitVeils[0].visible = f < 0.55;
    orbitVeils[0].rotation.x = 1.39 + 0.13 * style.z;
    orbitVeils[1].rotation.x = 1.43 - 0.27 * style.y;
    orbitVeils[1].rotation.z = 0.29 * style.y + 0.035 * style.z;
    orbitVeils[1].visible = f < 0.55 && style.y + style.z > 0.01;
    uniforms.uScan.value = clamp01((age - impactAt) / 410);
    const strike = age >= impactAt ? (1 - clamp01((age - impactAt) / 295)) ** 2 : 0;
    uniforms.uStrike.value = strike;
    impact.value = clamp01((age - impactAt) / 340);
    shock.visible = age >= impactAt && impact.value < 1;
    shock.rotation.set(0.15 + 0.34 * style.z, -0.17 - 0.33 * style.y, 0.12);
    dial.rotation.set(0.12 + 0.24 * style.y, -0.19 - 0.12 * style.z, 0.055 * Math.sin(t * 0.13) - 0.17 * style.y);
    burst.rotation.z = 0.04 * Math.sin(t * 0.31);
    for (let i = 0; i < wheels.length; i++) {
      incl[i] += ((wheelState.preset?.astrolabeTilts[i] ?? wheelPose.tilt[i] * rad) - incl[i]) * camBlend;
      cant[i] += (Math.sin(i * 1.9 + wheelState.index) * 0.37 - cant[i]) * camBlend;
      speed[i] += (wheelPose.speed[i] * (wheelState.preset?.orbitSpeedScale ?? 1) - speed[i]) * blend;
      ang[i] += stepDt * speed[i] * (1 + 0.45 * special.value) * (1 + 2.4 * strike);
      const wheel = wheels[i];
      wheel.rotation.set(incl[i], i === 0 ? 0 : cant[i] + Math.sin(ang[i]) * 0.18, ang[i], i === 0 ? 'XYZ' : 'ZXY');
      const crown = i === 3 ? Math.max(special.value, style.z) : i === 2 ? Math.max(special.value, 1 - style.y) : 1;
      wheel.scale.setScalar((0.76 + 0.24 * out((intro - i * 60) / 500)) * crown);
      wheel.updateMatrix();
      if (i === 0) {
        // The frame presents its engraved face while the inner gimbals cross the hub.
        outerCarrier.rotation.set(-incl[i] * 0.44, 0.47 + 0.045 * Math.sin(ang[i]), 0.08 * Math.sin(ang[i]), 'YXZ');
        outerCarrier.updateMatrix();
        wheel.matrix.premultiply(outerCarrier.matrix);
      }
    }
    const impactAge = now - assembledAt - impactAt,
      form = wheelState.index;
    morph.lerpVectors(fromMorph, bodyStyles[form], out(impactAge / 220));
    center.open.value = release(impactAge / 255, 0.45);
    center.spin.value = 0.25 + t * 0.16;
    center.tilt.value = -0.14 - 0.23 * morph.y;
    center.phase.value = t * 0.5;
    center.rig.rotation.set(0.08 * Math.sin(t * 0.24), 0.16 * Math.sin(t * 0.33), 0.1 * Math.sin(t * 0.25));
    center.pulse.value = strike * 0.45;
    slots.forEach((s, i) => {
      s.group.visible = !state.observing;
      if (state.observing) return;
      const goal = Number(i === selected),
        shift = tier === 3 ? 4 : 8;
      const transition = changedAt === -Infinity ? out((now - entered - 80 - 55 * i) / 300) : out(age / 180);
      s.slide =
        changedAt === -Infinity
          ? goal * shift - 24 * (1 - transition)
          : s.fromSlide + (goal * shift - s.fromSlide) * transition;
      if (s.slide !== s.lastSlide) {
        s.button!.style.setProperty('--tr-slide', s.slide + 'px');
        s.lastSlide = s.slide;
      }
      ray
        .set((2 * (s.x + s.slide)) / width - 1, 1 - (2 * s.y) / height, -1)
        .unproject(camera)
        .sub(camera.position);
      s.group.position.copy(camera.position).addScaledVector(ray, (1.8 - camera.position.z) / ray.z);
      sockets[i].set(s.x + s.slide, s.y, s.w * 0.48);
      s.group.scale.setScalar((0.46 * s.w * 2 * (camera.position.z - 1.8) * lens) / height);
      const elapsed = changedAt === -Infinity ? intro - 260 : age;
      const unlock = goal ? release(elapsed / 420, 1.5) : out(elapsed / 260);
      s.progress = s.fromActive + (goal - s.fromActive) * unlock;
      s.hover += (Number(i === hovered && tier < 2) - s.hover) * damp(22, stepDt);
      const heat = s.hover,
        active = clamp01(s.progress);
      s.core.open.value = Math.max(active, heat);
      s.core.rig.visible = i === 0 || s.core.open.value > 0.018;
      const lean = i === hovered ? 1 : 0;
      s.leanX += ((-lean * pointerLocal.y * (7 + 9 * active) + 8 * heat) * rad - s.leanX) * damp(15, stepDt);
      s.leanY += (lean * pointerLocal.x * rad * (7 + 11 * active) - s.leanY) * damp(15, stepDt);
      s.spin += stepDt * (0.115 + 0.065 * heat + 0.1 * active);
      s.core.spin.value = s.spin + 0.43 * Math.sin(flip) + s.leanY;
      s.core.tilt.value = (i === 1 ? -0.28 : 0.05) + s.leanX;
      s.core.phase.value = t * 0.64;
      s.core.rig.rotation.set(s.leanX, s.leanY + 0.14 * Math.sin(s.spin), 0.12 * Math.sin(s.spin * 0.8));
      s.core.body.scale.setScalar(1 + 0.033 * heat + 0.025 * active);
      const pulseAge = changedAt === -Infinity && i === selected ? intro - 260 : now - s.pulseAt;
      s.core.pulse.value = pulseAge < 0 ? 0 : (1 - clamp01(pulseAge / 320)) ** 3;
    });
    gpu.render(scene, camera);
    if (slash.active) {
      gpu.getContext().flush();
      slash.draw(now, palette().ribbon);
    }
  }

  resize();
  earth.rotation.set(
    poses[selected].earth[0] * rad,
    (poses[selected].earth[1] - 22) * rad,
    poses[selected].earth[2] * rad,
  );
  // r170 polls the Set returned by compile(). Empty it on abort before disposing its programs.
  const compile = gpu.compile;
  gpu.compile = (...args: unknown[]) => (pendingPrograms = compile.apply(gpu, args));
  const ready = gpu.compileAsync(scene, camera);
  gpu.compile = compile;
  await ready;
  pendingPrograms = undefined;
  if (signal.aborted) return null;
  updateState();
  resize();
  introAt = win.performance.now();
  const request = createIntroClock(doc, signal, () => visible && !still, draw);
  const observer = new win.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    host.style.setProperty('--tr-motion-state', visible && !doc.hidden ? 'running' : 'paused');
    if (visible) {
      lastRenderAt = 0;
      accDt = 0;
      request();
    } else {
      slash.sleep();
    }
  });
  observer.observe(host);
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  return { resize, updateState, pointer, leave, setView };
}
