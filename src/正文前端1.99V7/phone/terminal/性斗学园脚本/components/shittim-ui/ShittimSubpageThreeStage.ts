import { loadShittimThreeRuntime } from '../ShittimThreeStage';
import type { ShittimPulseTone, ShittimSubpageDomain } from './shittimContext';

export interface ShittimSubpageThreeHandle {
  setDomain(domain: ShittimSubpageDomain): void;
  setTheme(midnight: boolean): void;
  setActive(active: boolean): void;
  setPointer(clientX: number, clientY: number, inside: boolean): void;
  triggerPulse(tone?: ShittimPulseTone): void;
  resize(): void;
  destroy(): void;
}

const palettes = {
  shittim: ['#42d8ff', '#ffffff', '#42d8ff'],
  momotalk: ['#ff82aa', '#ffd8e8', '#ff82aa'],
  pass: ['#58d6ff', '#ffe882', '#58d6ff'],
  vault: ['#ffd954', '#52caff', '#ffd954'],
  recruit: ['#44c2ff', '#ffe45c', '#ff9ae6'],
  radar: ['#1ee0ff', '#a8f6ff', '#1ee0ff'],
} satisfies Record<ShittimSubpageDomain, string[]>;

const crystalPalettes = {
  ...palettes,
  momotalk: ['#ff7fa5', '#fff0f6', '#ff7fa5'],
  vault: ['#ffd84d', '#28d4ff', '#ffd84d'],
  recruit: ['#22a8ff', '#ffe047', '#ff8ce2'],
};
const dustMotion = {
  shittim: { rise: 1, sway: 0.013 },
  momotalk: { rise: 0.77, sway: 0.043 },
  pass: { rise: 0.62, sway: 0.009 },
  vault: { rise: 0.83, sway: 0.006 },
  recruit: { rise: 1.36, sway: 0.027 },
  radar: { rise: 0.71, sway: 0.003 },
} satisfies Record<ShittimSubpageDomain, { rise: number; sway: number }>;
const pulseColors = { cyan: '#26ceff', gold: '#ffda42', pink: '#ff81ac', rainbow: '#ff9ae6' };
const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export async function createShittimSubpageThreeStage(
  canvas: HTMLCanvasElement,
  hostEl: HTMLElement,
  threeRuntimeUrl: string,
): Promise<ShittimSubpageThreeHandle | null> {
  let THREE: any;
  let renderer: any;
  try {
    THREE = await loadShittimThreeRuntime(threeRuntimeUrl);
    if (!canvas.isConnected || !hostEl.isConnected) return null;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (error) {
    console.warn('[手机副屏] 子页三维背景加载失败', error);
    return null;
  }

  const win = hostEl.ownerDocument.defaultView!;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 36);
  camera.position.z = 5;
  renderer.setClearColor(0x000000, 0);

  const time = { value: 0 };
  const driftTime = { value: 0 };
  const sway = { value: dustMotion.shittim.sway };
  let rise = dustMotion.shittim.rise;
  const night = { value: 0 };
  const radar = { value: 0 };
  const energy = { value: 0 };
  const colors = palettes.shittim.map(color => new THREE.Color(color));
  const targetColors = colors.map(color => color.clone());
  const pointer = new THREE.Vector2();
  const pointerGoal = new THREE.Vector2();
  const view = { value: new THREE.Vector2(2, 4) };
  const dpr = { value: 1 };
  const tau = Math.PI * 2;
  const halo = new THREE.Group();
  const materialOptions = { transparent: true, depthWrite: false };
  const outerMaterial = new THREE.LineBasicMaterial({ ...materialOptions, opacity: 0.62 });
  const innerMaterial = new THREE.LineBasicMaterial({ ...materialOptions, opacity: 0.72 });
  function polar(angle: number, radius: number) {
    return new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
  }
  const outerPoints = Array.from({ length: 72 }, (_, i) => polar((tau * i) / 72, 0.62));
  const outer = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(outerPoints), outerMaterial);
  const innerPoints = [];
  for (let i = 0; i < 36; i++) {
    const angle = (tau * i) / 36;
    innerPoints.push(polar(angle, 0.52), polar(angle + (tau * 0.66) / 36, 0.52));
    if (i % 9 === 0) {
      innerPoints.push(
        polar(angle, 0.57),
        polar(angle, 0.68),
        polar(angle - 0.043, 0.646),
        polar(angle + 0.043, 0.646),
      );
    }
  }
  const inner = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(innerPoints), innerMaterial);
  inner.rotation.x = 0.19;
  halo.add(outer, inner);
  scene.add(halo);

  // Barycentric coordinates draw the faces and rims of all seven crystals in one pass.
  const shardGeometry = new THREE.OctahedronGeometry(1, 0);
  const barycentric = new Float32Array(shardGeometry.attributes.position.count * 3);
  for (let i = 0; i < shardGeometry.attributes.position.count; i++) barycentric[i * 3 + (i % 3)] = 1;
  shardGeometry.setAttribute('barycentric', new THREE.BufferAttribute(barycentric, 3));
  const shardMaterial = new THREE.ShaderMaterial({
    ...materialOptions,
    uniforms: { uNight: night, uTime: time, uEnergy: energy },
    vertexShader: /* glsl */ `
      attribute vec3 barycentric;
      varying vec3 vEdge;
      varying vec3 vTint;
      varying float vLight;
      void main() {
        vEdge = barycentric;
        vTint = instanceColor;
        vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal);
        vLight = abs(dot(n, normalize(vec3(-.4,.7,1.))));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight, uTime, uEnergy;
      varying vec3 vEdge, vTint;
      varying float vLight;
      void main() {
        vec3 coverage = smoothstep(vec3(0.), max(fwidth(vEdge), vec3(.001)) * .92, vEdge);
        float rim = 1. - min(min(coverage.x, coverage.y), coverage.z);
        float glint = .5 + .5 * sin(uTime * 2.6 + vLight * 9.);
        vec3 tint = mix(vTint * (.55 + .45 * vLight), vec3(1.), .42 * rim + .12 * vLight);
        gl_FragColor = vec4(tint, .16 + .13 * vLight + .43 * rim + .1 * uNight + .12 * uEnergy * glint);
        #include <colorspace_fragment>
      }`,
  });
  const shardAnchors = [
    [-0.88, 0.38, -0.7, 0.105],
    [0.84, 0.58, -0.9, 0.082],
    [-0.77, -0.3, -0.8, 0.073],
    [0.91, -0.08, -0.65, 0.12],
    [-0.54, -0.78, -1.5, 0.13],
    [0.64, -0.65, -0.75, 0.087],
    [0.35, -0.88, -1.3, 0.064],
  ];
  const shards = new THREE.InstancedMesh(shardGeometry, shardMaterial, shardAnchors.length);
  const shardColors = shardAnchors.map((_, i) => colors[i % 3].clone());
  const targetShards = shardColors.map(color => color.clone());
  const dummy = new THREE.Object3D();
  shards.frustumCulled = false;
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shardColors.forEach((color, i) => shards.setColorAt(i, color));
  if (shards.instanceColor) shards.instanceColor.needsUpdate = true;
  scene.add(shards);
  const seeds = new Float32Array(64 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const dustMaterial = new THREE.ShaderMaterial({
    ...materialOptions,
    uniforms: {
      uTime: time,
      uDriftTime: driftTime,
      uSway: sway,
      uView: view,
      uDpr: dpr,
      uEnergy: energy,
      uColors: { value: colors },
      uNight: night,
    },
    vertexShader: /* glsl */ `
      uniform float uTime, uDriftTime, uSway, uDpr, uEnergy;
      uniform vec2 uView;
      varying float vSeed, vAlpha;
      void main() {
        vSeed = position.z;
        float phase = position.z * 6.283;
        float y = fract(position.y + uDriftTime * (.018 + .018 * position.z));
        vec2 p = vec2(position.x - .5, y - .5);
        p.x += sin(uTime * .5 + phase + y * 3.) * uSway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p * uView * 1.14, -.65 - position.z, 1.);
        gl_PointSize = uDpr * (2.2 + 3.6 * position.z + uEnergy * sin(uTime * 2. + phase));
        vAlpha = smoothstep(0., .1, y) * (1. - smoothstep(.88, 1., y)) * (.64 + .3 * sin(phase + uTime));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColors[3];
      uniform float uNight;
      varying float vSeed, vAlpha;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        float halo = 1. - smoothstep(.12, 1., r);
        vec3 tint = vSeed < .34 ? uColors[0] : (vSeed < .68 ? uColors[1] : uColors[2]);
        gl_FragColor = vec4(mix(tint, vec3(1.), .18 * halo), halo * vAlpha * (.75 + .2 * uNight));
        #include <colorspace_fragment>
      }`,
  });
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;
  scene.add(dust);

  const gridMaterial = new THREE.ShaderMaterial({
    ...materialOptions,
    uniforms: { uTime: time, uOpacity: radar },
    vertexShader: surfaceVertex,
    fragmentShader: /* glsl */ `
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 cell = vUv * vec2(22., 16.);
        vec2 dist = abs(fract(cell - .5) - .5) / max(fwidth(cell), vec2(.0001));
        float lines = 1. - clamp(min(dist.x, dist.y), 0., 1.);
        float sweep = exp(-abs(vUv.y - fract(uTime * .17)) * 95.);
        float fade = (1. - smoothstep(.62, 1., vUv.y)) * smoothstep(0., .1, vUv.y);
        gl_FragColor = vec4(.12, .82, 1., max(lines, sweep) * fade * uOpacity * .24);
      }`,
  });
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gridMaterial);
  grid.rotation.x = -1.14;
  grid.renderOrder = -2;
  scene.add(grid);

  const pulseAge = { value: 1 };
  const pulseMaterial = new THREE.ShaderMaterial({
    ...materialOptions,
    blending: THREE.AdditiveBlending,
    uniforms: { uAge: pulseAge, uColor: { value: new THREE.Color() }, uRainbow: { value: 0 } },
    vertexShader: surfaceVertex,
    fragmentShader: /* glsl */ `
      uniform float uAge, uRainbow;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - .5;
        float r = length(p);
        float radius = .035 + .44 * (1. - pow(1. - uAge, 2.));
        float edge = abs(r - radius);
        float light = .74 * exp(-edge * 240.) + .26 * exp(-edge * 66.);
        vec3 spectrum = .62 + .38 * cos(atan(p.y,p.x) + vec3(0.,2.,4.) - uAge * 3.);
        gl_FragColor = vec4(mix(uColor, spectrum, uRainbow), light * (1. - uAge));
        #include <colorspace_fragment>
      }`,
  });
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pulseMaterial);
  wave.renderOrder = 3;
  wave.visible = false;
  scene.add(wave);

  let domain: ShittimSubpageDomain = 'shittim';
  let passWeight = 0;
  let midnight = false;
  let active = false;
  let frame = 0;
  let lastTime = 0;
  let pulseStart = -Infinity;
  let destroyed = false;

  function resize() {
    const width = hostEl.clientWidth;
    const height = hostEl.clientHeight;
    if (!width || !height) return;
    dpr.value = Math.min(win.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr.value);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const viewH = 2 * Math.tan((camera.fov * Math.PI) / 360) * (camera.position.z + 1.2);
    view.value.set(viewH * camera.aspect, viewH);
    grid.position.set(0, -viewH * 0.36, -1.8);
    grid.scale.set(view.value.x * 1.85, viewH * 1.18, 1);
    wave.position.set(0, viewH * 0.12, -0.4);
    wave.scale.setScalar(Math.min(view.value.x * 1.5, viewH));
  }
  function setDomain(next: ShittimSubpageDomain) {
    if (next === domain) return;
    domain = next;
    for (let i = 0; i < 3; i++) {
      targetColors[i].set(palettes[next][i]);
    }
    targetShards.forEach((color, i) => color.set(crystalPalettes[next][i % (next === 'vault' ? 2 : 3)]));
  }
  function setPointer(clientX: number, clientY: number, inside: boolean) {
    if (!inside) {
      pointerGoal.set(0, 0);
      return;
    }
    const rect = hostEl.getBoundingClientRect();
    if (rect.width && rect.height)
      pointerGoal.set(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
  }
  function onMove(event: PointerEvent) {
    if (active) setPointer(event.clientX, event.clientY, true);
  }
  function onLeave() {
    setPointer(0, 0, false);
  }

  function render(now: number) {
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.06) : 0;
    lastTime = now;
    time.value += dt;
    const t = time.value;
    const blend = 1 - Math.exp(-dt * 6.7);
    rise += (dustMotion[domain].rise - rise) * blend;
    sway.value += (dustMotion[domain].sway - sway.value) * blend;
    driftTime.value += dt * rise;
    passWeight += (Number(domain === 'pass') - passWeight) * blend;
    radar.value += (Number(domain === 'radar') - radar.value) * blend;
    energy.value += (Number(domain === 'recruit') - energy.value) * blend;
    night.value += (Number(midnight) - night.value) * blend;
    pointer.lerp(pointerGoal, blend);
    for (let i = 0; i < 3; i++) {
      colors[i].lerp(targetColors[i], blend);
    }

    const { x: w, y: h } = view.value;
    halo.position.set(
      (0.26 * (1 - passWeight) + 0.018 * pointer.x) * w,
      (0.23 + 0.048 * passWeight + 0.009 * pointer.y) * h,
      -1.2,
    );
    halo.scale.setScalar(Math.min(1, w * 0.43) * (1 + 0.22 * passWeight));
    halo.rotation.set(
      -0.42 + 0.26 * radar.value + 0.075 * pointer.y,
      0.28 - 0.17 * radar.value + 0.1 * pointer.x,
      0.18,
    );
    outer.rotation.y = Math.sin(t * 0.12) * 0.13;
    outer.rotation.z = t * 0.075;
    inner.rotation.z = -t * 0.12;
    outerMaterial.color.copy(colors[0]);
    innerMaterial.color.copy(colors[1]);
    outerMaterial.opacity = 0.6 + night.value * 0.14;

    shardAnchors.forEach(([x, y, z, size], i) => {
      const phase = i * 2.41;
      dummy.position.set(x * w * 0.5 + pointer.x * 0.024, y * h * 0.5 + Math.sin(t * 0.51 + phase) * 0.048, z);
      dummy.rotation.set(t * 0.17 + phase, t * (0.22 + i * 0.018) + phase, Math.sin(t * 0.29 + phase) * 0.24);
      dummy.scale.set(size * 0.78, size * (1.38 + 0.13 * energy.value), size);
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
      shards.setColorAt(i, shardColors[i].lerp(targetShards[i], blend));
    });
    shards.instanceMatrix.needsUpdate = true;
    shards.instanceColor.needsUpdate = true;
    grid.visible = radar.value > 0.002;
    pulseAge.value = Math.min(1, Math.max(0, (now - pulseStart) / 750));
    wave.visible = pulseAge.value < 1;
    renderer.render(scene, camera);
    frame = win.requestAnimationFrame(render);
  }
  function setActive(next: boolean) {
    if (destroyed || active === next) return;
    active = next;
    if (active) {
      resize();
      lastTime = 0;
      frame = win.requestAnimationFrame(render);
    } else {
      win.cancelAnimationFrame(frame);
      pulseStart = -Infinity;
      onLeave();
    }
  }
  const observer = new ResizeObserver(() => { if (active) resize(); });
  observer.observe(hostEl);
  hostEl.addEventListener('pointermove', onMove, { passive: true });
  hostEl.addEventListener('pointerleave', onLeave);
  if (typeof renderer.compileAsync === 'function') {
    wave.visible = true;
    const compileJob = renderer.compileAsync(scene, camera);
    wave.visible = false;
    void compileJob.catch(() => {});
  }

  return {
    setDomain,
    setActive,
    setPointer,
    resize,
    setTheme(value) {
      midnight = value;
    },
    triggerPulse(tone = 'cyan') {
      if (!active) return;
      pulseMaterial.uniforms.uColor.value.set(pulseColors[tone]);
      pulseMaterial.uniforms.uRainbow.value = Number(tone === 'rainbow');
      pulseStart = win.performance.now();
    },
    destroy() {
      setActive(false);
      destroyed = true;
      observer.disconnect();
      hostEl.removeEventListener('pointermove', onMove);
      hostEl.removeEventListener('pointerleave', onLeave);
      for (const object of [outer, inner, shards, dust, grid, wave]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      shards.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
