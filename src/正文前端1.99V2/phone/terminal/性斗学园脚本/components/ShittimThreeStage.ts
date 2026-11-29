export interface ShittimThreeStageHandle {
  update(dt: number, progress: number, velocity: number): void;
  spawnRipple(normX: number, normY: number): void;
  triggerUnlockBurst(): void;
  setPointer(clientX: number, clientY: number, inside: boolean): void;
  setTheme(night: boolean): void;
  setFxLevel(level: number): void;
  resize(): void;
  destroy(): void;
}

let cachedThreePromise: Promise<any> | null = null;
let cachedThreeBlobUrl = '';

export function loadShittimThreeRuntime(runtimeUrl: string): Promise<any> {
  if (!runtimeUrl) return Promise.reject(new Error('Missing Three.js runtime URL'));
  if (!cachedThreePromise) {
    cachedThreePromise = import(/* webpackIgnore: true */ runtimeUrl)
      .catch(async () => {
        const res = await fetch(runtimeUrl, { cache: 'force-cache' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const code = await res.text();
        if (!cachedThreeBlobUrl) {
          cachedThreeBlobUrl = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        }
        return import(/* webpackIgnore: true */ cachedThreeBlobUrl);
      })
      .catch(err => {
        cachedThreePromise = null;
        throw err;
      });
  }
  return cachedThreePromise;
}

export async function createShittimThreeStage(
  canvas: HTMLCanvasElement,
  hostEl: HTMLElement,
  threeRuntimeUrl: string,
): Promise<ShittimThreeStageHandle | null> {
  let THREE: any;
  try {
    THREE = await loadShittimThreeRuntime(threeRuntimeUrl);
  } catch {
    return null;
  }

  if (!canvas.isConnected || !hostEl.isConnected) return null;

  let renderer: any;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
    });
  } catch {
    return null;
  }

  const ownerWin = hostEl.ownerDocument.defaultView ?? window;
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(ownerWin.devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  camera.position.set(0, 0, 5.2);

  let width = 480;
  let height = 960;
  let aspect = 0.5;
  let viewH = 4.0;
  let viewW = 2.0;

  let isNight = false;
  let fxLevel = 1.0;
  let swipeP = 0;
  let swipeVel = 0;
  let prevP = 0;
  let unlockBurst = 0;
  let pointerNdcX = 0;
  let pointerNdcY = 0;
  let pointerInside = false;

  const MAX_RIPPLES = 6;
  const rippleVecs = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector4(-10, -10, -10, 0));
  let rippleCursor = 0;

  const sweepUniforms = {
    uTime: { value: 0 },
    uAspect: { value: 0.5 },
    uProgress: { value: 0 },
    uEnergy: { value: 0 },
    uBurst: { value: 0 },
    uFx: { value: 1.0 },
    uNight: { value: 0 },
    uRipples: { value: rippleVecs },
  };

  const sweepMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: sweepUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform float uAspect;
      uniform float uProgress;
      uniform float uEnergy;
      uniform float uBurst;
      uniform float uFx;
      uniform float uNight;
      uniform vec4 uRipples[${MAX_RIPPLES}];

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 col = vec3(0.0);
        float alpha = 0.0;

        vec3 cCobalt = vec3(0.06, 0.34, 0.88);
        vec3 cAzure  = vec3(0.05, 0.64, 1.00);
        vec3 cCyan   = vec3(0.20, 0.95, 1.00);
        vec3 cWhite  = vec3(0.98, 1.00, 1.00);

        float absP = clamp(abs(uProgress), 0.0, 1.0);
        float activeWindow = sin(absP * 3.14159265);
        float energy = clamp(uEnergy * 1.05 + activeWindow * 0.68 + uBurst * 0.65, 0.0, 1.25) * uFx;

        if (energy > 0.005) {
          float tilt = (vUv.y - 0.5) * 0.11;
          bool infoSide = uProgress < 0.0;
          float waveX = infoSide ? mix(-0.05, 1.05, absP) + tilt : mix(1.05, -0.05, absP) - tilt;
          float dx = (vUv.x - waveX) * (infoSide ? -1.0 : 1.0);
          if (infoSide) cWhite = mix(cWhite, vec3(1.0, 0.91, 0.56), 0.18);

          float razorCore = exp(-abs(dx) * 145.0);
          float cobaltHair = exp(-abs(dx + 0.009) * 95.0);
          float cyanHalo = exp(-abs(dx - 0.006) * 48.0);
          float trailMask = exp(-max(dx, 0.0) * 10.5) * smoothstep(-0.02, 0.01, dx);

          vec2 gUv = vec2(vUv.x * 22.0 * uAspect - uProgress * 2.6, vUv.y * 22.0);
          float d1 = abs(fract(gUv.x + gUv.y * 0.58) - 0.5);
          float d2 = abs(fract(gUv.x - gUv.y * 0.58) - 0.5);
          float lattice = (smoothstep(0.478, 0.5, d1) + smoothstep(0.478, 0.5, d2)) * 0.42;

          float c1 = noise(vec2(vUv.x * 14.0 * uAspect - uProgress * 5.2, vUv.y * 12.0 + uTime * 0.8));
          float c2 = noise(vec2(vUv.x * 24.0 * uAspect + uTime * 0.5, vUv.y * 18.0 - uTime * 0.9));
          float caustic = pow(clamp(c1 * c2 * 2.35, 0.0, 1.0), 2.1);

          float scanTicks = smoothstep(0.955, 0.995, sin(vUv.y * 110.0 - uTime * 4.0)) * exp(-abs(dx) * 58.0);

          float bladeA = clamp(
            (razorCore * 0.92 + cobaltHair * 0.48 + cyanHalo * 0.42 +
             trailMask * (0.08 + caustic * 0.28 + lattice * 0.24) + scanTicks * 0.55) * energy,
            0.0, 0.88
          );

          vec3 bladeCol = mix(cCobalt, cAzure, clamp(caustic + lattice, 0.0, 1.0));
          bladeCol = mix(bladeCol, cCyan, clamp(cyanHalo * 0.9 + caustic * 0.55, 0.0, 1.0));
          bladeCol = mix(bladeCol, cWhite, clamp(razorCore * 0.95 + scanTicks * 0.7, 0.0, 1.0));

          col = mix(col, bladeCol, bladeA);
          alpha = max(alpha, bladeA);

          if (uBurst > 0.01) {
            vec2 center = vec2(infoSide ? 0.56 : 0.44, 0.41);
            vec2 p = (vUv - center) * vec2(uAspect, 1.0);
            float r = length(p);
            float targetR = mix(0.04, 0.72, 1.0 - uBurst);
            float outerR = exp(-abs(r - targetR) * 74.0) * uBurst;
            float innerR = exp(-abs(r - targetR * 0.76) * 92.0) * uBurst * 0.65;
            float bA = clamp((outerR * 0.72 + innerR * 0.48) * uFx, 0.0, 0.82);
            vec3 bCol = mix(cAzure, cWhite, clamp(outerR * 0.75 + innerR * 0.6, 0.0, 1.0));
            col = mix(col, bCol, bA);
            alpha = max(alpha, bA);
          }
        }

        float edgeDistance = min(vUv.x, 1.0 - vUv.x);
        float edges = (1.0 - smoothstep(0.0, 0.1, absP)) * (1.0 - smoothstep(0.0, 0.04, edgeDistance));
        float vFocus = exp(-pow((vUv.y - 0.5) * 4.2, 2.0));
        float breath = 0.5 + 0.5 * sin(uTime * 2.1);
        float edgeA = edges * vFocus * breath * 0.26 * uFx;
        if (edgeA > 0.004) {
          vec3 edgeCol = mix(cAzure, cCyan, 0.7);
          col = mix(col, edgeCol, edgeA);
          alpha = max(alpha, edgeA);
        }

        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec4 rp = uRipples[i];
          if (rp.z >= 0.0 && rp.z < 1.15) {
            float age = rp.z;
            vec2 d = (vUv - rp.xy) * vec2(uAspect, 1.26);
            float dist = length(d);
            float rad1 = age * 0.34;
            float rad2 = max(0.0, age - 0.10) * 0.26;
            float rad3 = max(0.0, age - 0.21) * 0.19;

            float fade = (1.0 - smoothstep(0.14, 1.12, age)) * smoothstep(0.0, 0.035, age);
            float w1 = exp(-abs(dist - rad1) * 96.0);
            float w1Shadow = exp(-abs(dist - (rad1 + 0.006)) * 78.0) * 0.52;
            float w2 = exp(-abs(dist - rad2) * 108.0) * 0.72;
            float w3 = exp(-abs(dist - rad3) * 120.0) * 0.45;

            float ang = atan(d.y, d.x);
            float glint = 0.74 + 0.26 * sin(ang * 5.0 + uTime * 3.4);
            float rA = clamp((w1 * 0.92 + w1Shadow * 0.42 + w2 * 0.7 + w3 * 0.44) * fade * glint, 0.0, 0.9);
            vec3 rCol = mix(cCobalt, cWhite, clamp((w1 * 1.15 + w2 * 0.75) / max(0.001, w1 + w1Shadow + w2), 0.0, 1.0));
            rCol = mix(rCol, cCyan, 0.24);

            col = mix(col, rCol, rA);
            alpha = max(alpha, rA);
          }
        }

        if (vUv.y < 0.34) {
          vec2 water = vec2(vUv.x * uAspect, vUv.y);
          float swell = sin(water.x * 13.0 + uTime * 0.24) + 0.46 * sin(water.x * 21.0 - uTime * 0.17);
          float crest = 1.0 - smoothstep(0.02, 0.46, abs(sin(water.y * 62.0 + swell + uTime * 0.3)));
          float shimmer = 0.72 + 0.28 * sin(water.x * 17.0 + water.y * 9.0 - uTime * 0.35);
          float fade = 1.0 - smoothstep(0.06, 0.34, water.y);
          float waterAlpha = clamp(0.11 * crest * shimmer * fade * uFx, 0.0, 0.11);
          float underlay = waterAlpha * (1.0 - alpha);
          vec3 waterTint = mix(cCyan, cWhite, mix(0.64, 0.28, uNight));
          col = mix(col, waterTint, underlay / max(alpha + underlay, 0.0001));
          alpha += underlay;
        }

        alpha = clamp(alpha, 0.0, 0.9);
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const sweepPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sweepMat);
  sweepPlane.position.z = -0.15;
  scene.add(sweepPlane);

  const haloGroup = new THREE.Group();
  scene.add(haloGroup);

  const cobaltRingMat = new THREE.MeshBasicMaterial({
    color: 0x0e56e8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cyanRingMat = new THREE.MeshBasicMaterial({
    color: 0x28eeff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const whiteRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const redTickMat = new THREE.MeshBasicMaterial({
    color: 0xf4365b,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerRingGroup = new THREE.Group();
  outerRingGroup.add(new THREE.Mesh(new THREE.RingGeometry(0.562, 0.57, 72), cobaltRingMat));

  const arcConfigs: [number, number][] = [
    [0.08, Math.PI * 0.42],
    [Math.PI * 0.58, Math.PI * 0.34],
    [Math.PI * 1.04, Math.PI * 0.44],
    [Math.PI * 1.58, Math.PI * 0.32],
  ];
  arcConfigs.forEach(([start, len], idx) => {
    const baseArc = new THREE.Mesh(new THREE.RingGeometry(0.625, 0.646, 56, 1, start, len), cobaltRingMat);
    baseArc.position.z = -0.003;
    outerRingGroup.add(baseArc);

    const hiArc = new THREE.Mesh(
      new THREE.RingGeometry(0.631, 0.641, 56, 1, start + 0.015, len - 0.03),
      idx % 2 === 0 ? cyanRingMat : whiteRingMat,
    );
    hiArc.position.z = 0.003;
    outerRingGroup.add(hiArc);
  });

  const tickGeo = new THREE.PlaneGeometry(0.0085, 0.036);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const isCardinal = i % 9 === 0;
    const tick = new THREE.Mesh(tickGeo, isCardinal ? redTickMat : i % 3 === 0 ? whiteRingMat : cobaltRingMat);
    const r = isCardinal ? 0.692 : 0.682;
    tick.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.004);
    tick.rotation.z = a - Math.PI / 2;
    if (isCardinal) tick.scale.set(1.25, 1.45, 1);
    outerRingGroup.add(tick);
  }
  haloGroup.add(outerRingGroup);

  const orbitRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.0052, 12, 84), whiteRingMat);
  orbitRing1.rotation.x = Math.PI * 0.36;
  haloGroup.add(orbitRing1);

  const orbitRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.0045, 12, 76), cobaltRingMat);
  orbitRing2.rotation.x = -Math.PI * 0.28;
  orbitRing2.rotation.y = Math.PI * 0.24;
  haloGroup.add(orbitRing2);

  const satelliteGeo = new THREE.OctahedronGeometry(0.024, 0);
  const satellites = [0, 1, 2].map(idx => {
    const sat = new THREE.Mesh(satelliteGeo, idx === 0 ? whiteRingMat : cyanRingMat);
    orbitRing1.add(sat);
    return { mesh: sat, offset: (idx / 3) * Math.PI * 2 };
  });

  const crystalUniforms = { uOpacity: { value: 0 }, uTime: { value: 0 } };
  const crystalMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: crystalUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      uniform float uOpacity;
      uniform float uTime;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
        float fresnel = pow(1.0 - ndv, 2.0);
        vec3 deepCobalt = vec3(0.07, 0.30, 0.88);
        vec3 elecCyan = vec3(0.18, 0.94, 1.0);
        vec3 whiteSpec = vec3(0.99, 1.0, 1.0);
        vec3 col = mix(deepCobalt, elecCyan, fresnel * 0.85 + 0.15);
        col = mix(col, whiteSpec, pow(fresnel, 2.4));
        float a = clamp((0.38 + fresnel * 0.62) * uOpacity, 0.0, 0.94);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), crystalMat);
  haloGroup.add(coreCrystal);

  const coreWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.145, 0)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 }),
  );
  haloGroup.add(coreWire);

  const PARTICLE_COUNT = 148;
  const pPos = new Float32Array(PARTICLE_COUNT * 3);
  const pSeed = new Float32Array(PARTICLE_COUNT * 4);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 2.8;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 4.2;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 2.2;
    pSeed[i * 4] = 0.45 + Math.random() * 1.1;
    pSeed[i * 4 + 1] = 2.6 + Math.random() * 5.2;
    pSeed[i * 4 + 2] = Math.random() * Math.PI * 2;
    pSeed[i * 4 + 3] = i < 42 ? 1.0 : 0.0;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 4));

  const particleUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(ownerWin.devicePixelRatio || 1, 2) },
    uEnergy: { value: 0 },
    uVelocity: { value: 0 },
    uFx: { value: 1.0 },
  };

  const particleMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: particleUniforms,
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uEnergy;
      uniform float uVelocity;
      uniform float uFx;
      varying float vAlpha;
      varying float vTint;
      varying float vStreak;

      void main() {
        vec3 pos = position;
        float speed = aSeed.x;
        float phase = aSeed.z;
        float isAmbient = aSeed.w;

        pos.y += sin(uTime * (0.65 * speed) + phase) * 0.07;
        pos.x += cos(uTime * (0.45 * speed) + phase) * 0.035;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float depthScale = 4.6 / max(1.2, -mvPosition.z);
        float burstScale = 1.0 + uEnergy * 0.85;
        gl_PointSize = clamp(aSeed.y * depthScale * burstScale * uPixelRatio, 1.8, 22.0);

        float twinkle = 0.55 + 0.45 * sin(uTime * 2.5 * speed + phase);
        float baseAlpha = isAmbient * 0.34 * twinkle;
        float swipeAlpha = (1.0 - isAmbient * 0.25) * uEnergy * 0.9 * twinkle;
        vAlpha = clamp((baseAlpha + swipeAlpha) * uFx, 0.0, 0.92);
        vTint = fract(phase * 1.7);
        vStreak = clamp(abs(uVelocity) * 1.5, 0.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying float vAlpha;
      varying float vTint;
      varying float vStreak;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        uv.y *= mix(1.0, 2.5, vStreak);
        float diamond = abs(uv.x) + abs(uv.y);
        float circle = length(uv);
        float shape = mix(smoothstep(0.5, 0.05, circle), smoothstep(0.55, 0.03, diamond), 0.65);
        float core = smoothstep(0.2, 0.0, circle);

        vec3 rimCol = mix(vec3(0.06, 0.46, 0.98), vec3(0.18, 0.94, 1.0), vTint);
        vec3 col = mix(rimCol, vec3(0.98, 1.0, 1.0), core * 0.88);
        float a = shape * vAlpha;
        if (a < 0.012) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  const SHARD_COUNT = 26;
  const shardGeo = new THREE.OctahedronGeometry(0.032, 0);
  const shardUniforms = { uOpacity: { value: 0 } };
  const shardMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: shardUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 worldPos = instanceMatrix * vec4(position, 1.0);
        vec4 mvPos = modelViewMatrix * worldPos;
        vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      uniform float uOpacity;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewDir))), 1.7);
        vec3 col = mix(vec3(0.08, 0.48, 0.98), vec3(0.97, 1.0, 1.0), f);
        float a = clamp((0.44 + f * 0.56) * uOpacity, 0.0, 0.9);
        if (a < 0.01) discard;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const shards = new THREE.InstancedMesh(shardGeo, shardMat, SHARD_COUNT);
  const shardData = Array.from({ length: SHARD_COUNT }, (_, i) => ({
    y: (Math.random() - 0.5) * 3.3,
    z: (Math.random() - 0.5) * 1.4,
    offsetX: (Math.random() - 0.5) * 0.44,
    scale: 0.45 + Math.random() * 1.0,
    rotSpeed: (Math.random() - 0.5) * 4.8,
    phase: (i / SHARD_COUNT) * Math.PI * 2,
  }));
  const dummy = new THREE.Object3D();
  scene.add(shards);

  function resize() {
    const rect = hostEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    aspect = width / height;

    renderer.setPixelRatio(Math.min(ownerWin.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const vFovRad = THREE.MathUtils.degToRad(camera.fov);
    viewH = 2 * Math.tan(vFovRad / 2) * camera.position.z;
    viewW = viewH * aspect;

    sweepPlane.scale.set(viewW, viewH, 1);
    sweepUniforms.uAspect.value = aspect;
    particleUniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  resize();
  const resizeObserver = new ResizeObserver(() => resize());
  resizeObserver.observe(hostEl);

  let elapsed = 0;

  function spawnRipple(normX: number, normY: number) {
    rippleVecs[rippleCursor].set(normX, 1.0 - normY, 0.0, 1.0);
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
  }

  function triggerUnlockBurst() {
    unlockBurst = 1.0;
  }

  function setPointer(clientX: number, clientY: number, inside: boolean) {
    pointerInside = inside;
    if (!inside) return;
    const rect = hostEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNdcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdcY = -(((clientY - rect.top) / rect.height) * 2 - 1);
  }

  function setTheme(night: boolean) {
    isNight = !!night;
    sweepUniforms.uNight.value = isNight ? 1.0 : 0.0;
  }

  function setFxLevel(level: number) {
    fxLevel = Number(level) || 1.0;
    sweepUniforms.uFx.value = fxLevel;
    particleUniforms.uFx.value = fxLevel;
  }

  function update(dt: number, progress: number, velocity: number) {
    elapsed += dt;
    swipeP = progress;
    swipeVel = velocity;

    const absVel = Math.abs(velocity);
    const absP = Math.min(1, Math.abs(swipeP));
    const direction = swipeP < 0 ? -1 : 1;
    const activeWindow = Math.sin(absP * Math.PI);
    const energy = Math.min(1.3, activeWindow * 0.92 + Math.min(absVel * 0.42, 0.85) + unlockBurst * 0.65);

    if (unlockBurst > 0) unlockBurst = Math.max(0, unlockBurst - dt * 1.9);

    for (let i = 0; i < MAX_RIPPLES; i++) {
      if (rippleVecs[i].z >= 0) {
        rippleVecs[i].z += dt * 1.2;
        if (rippleVecs[i].z > 1.2) rippleVecs[i].z = -10;
      }
    }

    const dp = swipeP - prevP;
    prevP = swipeP;
    const posAttr = particleGeo.attributes.position;
    const halfW = viewW * 0.74;
    const halfH = viewH * 0.56;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const zDepth = (pPos[i * 3 + 2] + 1.4) * 0.76;
      let x = pPos[i * 3] - dp * viewW * 1.28 * zDepth - direction * dt * 0.022 * pSeed[i * 4];
      let y = pPos[i * 3 + 1] + dt * 0.038 * pSeed[i * 4];
      if (x < -halfW) x += halfW * 2;
      if (x > halfW) x -= halfW * 2;
      if (y > halfH) y -= halfH * 2;
      if (y < -halfH) y += halfH * 2;
      pPos[i * 3] = x;
      pPos[i * 3 + 1] = y;
    }
    posAttr.needsUpdate = true;

    sweepUniforms.uTime.value = elapsed;
    sweepUniforms.uProgress.value = swipeP;
    sweepUniforms.uEnergy.value = Math.min(1.2, absVel * 0.48 + activeWindow * 0.56);
    sweepUniforms.uBurst.value = unlockBurst;
    particleUniforms.uTime.value = elapsed;
    particleUniforms.uEnergy.value = energy;
    particleUniforms.uVelocity.value = swipeVel;

    const haloScale = THREE.MathUtils.lerp(0.18, 0.62, activeWindow) * (0.88 + 0.12 * fxLevel);
    const haloX = direction * THREE.MathUtils.lerp(viewW * 0.48, -viewW * 0.42, absP);
    const haloY = -0.34 + activeWindow * 0.12;
    const haloZ = activeWindow * 0.55;

    haloGroup.position.set(haloX, haloY, haloZ);
    haloGroup.scale.setScalar(Math.max(0.001, haloScale));

    const hoverTiltY = pointerInside ? pointerNdcX * 0.22 : 0;
    const hoverTiltX = pointerInside ? -pointerNdcY * 0.14 : 0;
    haloGroup.rotation.y = direction * THREE.MathUtils.lerp(-0.56, 0.64, absP) + hoverTiltY;
    haloGroup.rotation.x = activeWindow * 0.2 + hoverTiltX;

    const spinRate = 0.6 + Math.min(absVel * 2.5, 6.2);
    outerRingGroup.rotation.z -= dt * spinRate * 0.95;
    orbitRing1.rotation.z += dt * spinRate * 1.5;
    orbitRing1.rotation.y += dt * spinRate * 0.65;
    orbitRing2.rotation.z -= dt * spinRate * 1.2;
    coreCrystal.rotation.y += dt * (1.35 + absVel * 2.8);
    coreCrystal.rotation.x += dt * 0.85;
    coreWire.rotation.y = coreCrystal.rotation.y;
    coreWire.rotation.x = coreCrystal.rotation.x;

    for (let i = 0; i < satellites.length; i++) {
      const a = elapsed * 2.4 + satellites[i].offset;
      satellites[i].mesh.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0);
      satellites[i].mesh.rotation.y = a * 2;
    }

    const totalHaloOp = Math.min(
      0.95,
      (activeWindow * 0.95 + Math.min(absVel * 0.3, 0.45) + unlockBurst * 0.5) * fxLevel,
    );
    cobaltRingMat.opacity = totalHaloOp * 0.78;
    cyanRingMat.opacity = totalHaloOp * 0.94;
    whiteRingMat.opacity = totalHaloOp * 0.96;
    redTickMat.opacity = totalHaloOp * 0.92;
    crystalUniforms.uOpacity.value = totalHaloOp;
    crystalUniforms.uTime.value = elapsed;
    coreWire.material.opacity = totalHaloOp * 0.94;
    haloGroup.visible = totalHaloOp > 0.012;

    const shardOp = Math.min(0.88, (activeWindow * 0.8 + unlockBurst * 0.8) * fxLevel);
    shardUniforms.uOpacity.value = shardOp;
    shards.visible = shardOp > 0.015;
    if (shards.visible) {
      for (let i = 0; i < SHARD_COUNT; i++) {
        const s = shardData[i];
        const spread = 1 + unlockBurst * 1.85;
        dummy.position.set(
          haloX + direction * s.offsetX * spread,
          s.y + Math.sin(elapsed * 1.7 + s.phase) * 0.14,
          s.z + Math.cos(elapsed * 1.4 + s.phase) * 0.26,
        );
        dummy.rotation.set(elapsed * s.rotSpeed + s.phase, elapsed * s.rotSpeed * 0.85, s.phase);
        dummy.scale.setScalar(s.scale * (0.55 + activeWindow * 0.75 + unlockBurst * 0.5));
        dummy.updateMatrix();
        shards.setMatrixAt(i, dummy.matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  function destroy() {
    resizeObserver.disconnect();
    renderer.dispose();
  }

  return {
    update,
    spawnRipple,
    triggerUnlockBurst,
    setPointer,
    setTheme,
    setFxLevel,
    resize,
    destroy,
  };
}
