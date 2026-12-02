import { observeStageVisibility } from './observeStageVisibility';
import type { ArenaTheme } from '../announcer/jikimaoAnnouncer';

export type StageDisplayMode = 'fullscreen' | 'inline' | 'standalone';
export type CameraMode = 'idle' | 'focus' | 'playerCast' | 'enemyTurn' | 'climax';

const THREE_MODULE_URLS = [
  'https://testingcf.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
  'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',
  'https://unpkg.com/three@0.170.0/build/three.module.js',
] as const;

let cachedThreePromise: Promise<any> | undefined;

async function loadThreeModule(): Promise<any> {
  if (cachedThreePromise) return cachedThreePromise;
  cachedThreePromise = (async () => {
    let lastError: unknown;
    for (const url of THREE_MODULE_URLS) {
      try {
        const mod = await import(/* webpackIgnore: true */ url);
        if (mod && typeof mod.WebGLRenderer === 'function' && typeof mod.Scene === 'function') {
          return mod;
        }
        lastError = new Error(`Invalid Three.js exports from ${url}`);
      } catch (err) {
        lastError = err;
      }
    }
    cachedThreePromise = undefined;
    throw lastError ?? new Error('Failed to load Three.js module');
  })();
  return cachedThreePromise;
}

export interface Arena3DOptions {
  canvas: HTMLCanvasElement;
  hostEl: HTMLElement;
  initialTheme?: ArenaTheme;
  displayMode?: StageDisplayMode;
  reducedMotion?: boolean;
  onCameraLabel?: (label: string) => void;
  onOrbitPose?: (pose: { springX: number; springY: number; elapsed: number; rawDt: number }) => void;
  onFallback?: (reason: unknown) => void;
}

export interface StrikeFxOptions {
  attacker: 'player' | 'enemy';
  crit?: boolean;
  climax?: boolean;
  dodged?: boolean;
  colorHex?: string;
}

export interface Arena3DHandle {
  setTheme(theme: ArenaTheme): void;
  setDisplayMode(mode: StageDisplayMode): void;
  setReducedMotion(reduced: boolean): void;
  setUnitTexture(side: 'player' | 'enemy', url: string): void;
  setSpotlight(active: boolean, colorHex?: string): void;
  setCameraMode(mode: CameraMode): void;
  playStrikeLunge(opts: StrikeFxOptions): void;
  playStrikeImpact(opts: StrikeFxOptions): { left: string; top: string };
  playDodgeStep(defender: 'player' | 'enemy'): { left: string; top: string };
  playBuffPulse(side: 'player' | 'enemy', colorHex?: string): void;
  triggerClimaxMoment(side: 'player' | 'enemy', durationMs?: number): void;
  projectUnitPoint(side: 'player' | 'enemy', yFrac?: number, xOff?: number): { left: string; top: string };
  dispose(): void;
}

interface AlphaBounds {
  topFrac: number;
  botFrac: number;
  fill: number;
}

const alphaBoundsCache = new Map<string, AlphaBounds>();

function measureAlphaBounds(img: HTMLImageElement): AlphaBounds {
  const key = img.currentSrc || img.src || `${img.width}x${img.height}`;
  const cached = alphaBoundsCache.get(key);
  if (cached) return cached;
  const fallback: AlphaBounds = { topFrac: 0.03, botFrac: 0.96, fill: 0.93 };
  if (!img.width || !img.height) return fallback;
  try {
    const targetH = Math.min(256, img.height);
    const targetW = Math.max(1, Math.round((img.width / img.height) * targetH));
    const c = document.createElement('canvas');
    c.width = targetW;
    c.height = targetH;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const data = ctx.getImageData(0, 0, targetW, targetH).data;
    let top = targetH;
    let bot = 0;
    for (let y = 0; y < targetH; y++) {
      const row = y * targetW * 4;
      for (let x = 0; x < targetW; x++) {
        if (data[row + x * 4 + 3] > 18) {
          if (y < top) top = y;
          if (y > bot) bot = y;
          break;
        }
      }
    }
    const topFrac = top < targetH ? top / targetH : 0.02;
    const botFrac = bot > top ? (bot + 1) / targetH : 0.96;
    const bounds = { topFrac, botFrac, fill: Math.max(0.45, botFrac - topFrac) };
    alphaBoundsCache.set(key, bounds);
    return bounds;
  } catch {
    alphaBoundsCache.set(key, fallback);
    return fallback;
  }
}

export async function createArena3DEngine(options: Arena3DOptions): Promise<Arena3DHandle | null> {
  let THREE: any;
  try {
    THREE = await loadThreeModule();
  } catch (err) {
    options.onFallback?.(err);
    return null;
  }

  let renderer: any;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    options.onFallback?.(err);
    return null;
  }

  let disposed = false;
  let activeTheme: ArenaTheme = options.initialTheme ?? 'daylight';
  let displayMode: StageDisplayMode = options.displayMode ?? 'fullscreen';
  let reducedMotion = Boolean(options.reducedMotion);
  let spotActive = false;
  const spotColor = new THREE.Color('#3be0ff');
  let climaxResetTimer: ReturnType<typeof setTimeout> | null = null;

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0xdcf0fb, 0.014);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(37, 1360 / 860, 0.1, 220);

  const RING_CENTER = new THREE.Vector3(0, 0, -1.2);
  const RING_RADIUS = 8.1;

  const THEMES: Record<ArenaTheme, Record<string, any>> = {
    daylight: {
      skyTop: new THREE.Color('#58a8ee'),
      skyMid: new THREE.Color('#9dd0f5'),
      skyBot: new THREE.Color('#cde6f9'),
      fog: new THREE.Color('#c4e0f6'),
      fogDensity: 0.0125,
      ringCenter: new THREE.Color('#dbe9f5'),
      ringEdge: new THREE.Color('#b6d1eb'),
      ringBand: new THREE.Color('#188ae6'),
      concourse: new THREE.Color('#b8d2e9'),
      seatBase: new THREE.Color('#557fb4'),
      seatRiser: new THREE.Color('#d6e7f5'),
      pillar: new THREE.Color('#e1eef9'),
      domeRib: new THREE.Color('#bdd6ed'),
      holo: new THREE.Color('#1aaaf0'),
      bannerA: new THREE.Color('#2389e6'),
      bannerB: new THREE.Color('#7bd4ff'),
    },
    dusk: {
      skyTop: new THREE.Color('#5a4e8c'),
      skyMid: new THREE.Color('#f2a68d'),
      skyBot: new THREE.Color('#ffe4c4'),
      fog: new THREE.Color('#f2cdb8'),
      fogDensity: 0.015,
      ringCenter: new THREE.Color('#fff7f2'),
      ringEdge: new THREE.Color('#edd6dc'),
      ringBand: new THREE.Color('#f25c84'),
      concourse: new THREE.Color('#dec4ce'),
      seatBase: new THREE.Color('#7a6389'),
      seatRiser: new THREE.Color('#f5dfe0'),
      pillar: new THREE.Color('#fcedea'),
      domeRib: new THREE.Color('#f7dcd6'),
      holo: new THREE.Color('#ff7ca8'),
      bannerA: new THREE.Color('#d94876'),
      bannerB: new THREE.Color('#ffb88c'),
    },
    night: {
      skyTop: new THREE.Color('#050e21'),
      skyMid: new THREE.Color('#0c254a'),
      skyBot: new THREE.Color('#143b6b'),
      fog: new THREE.Color('#0a1f3d'),
      fogDensity: 0.016,
      ringCenter: new THREE.Color('#1a395c'),
      ringEdge: new THREE.Color('#0e2340'),
      ringBand: new THREE.Color('#3be0ff'),
      concourse: new THREE.Color('#08172e'),
      seatBase: new THREE.Color('#133056'),
      seatRiser: new THREE.Color('#1d4470'),
      pillar: new THREE.Color('#1b3f68'),
      domeRib: new THREE.Color('#2c6294'),
      holo: new THREE.Color('#4ce8ff'),
      bannerA: new THREE.Color('#0d63b8'),
      bannerB: new THREE.Color('#4ce8ff'),
    },
  };

  const curPal: Record<string, any> = {};
  const initPalette = THEMES[activeTheme] || THEMES.daylight;
  for (const k of Object.keys(initPalette)) {
    if (initPalette[k] instanceof THREE.Color) curPal[k] = initPalette[k].clone();
  }
  fog.color.copy(curPal.fog);
  fog.density = initPalette.fogDensity;

  /* --- 1. Sunlit Glass Skylight Sky Dome --- */
  const skyUniforms = {
    uTop: { value: curPal.skyTop },
    uMid: { value: curPal.skyMid },
    uBot: { value: curPal.skyBot },
    uDim: { value: 0 },
    uTime: { value: 0 },
  };
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(95, 40, 28),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform vec3 uTop, uMid, uBot;
          uniform float uDim, uTime;
          varying vec3 vDir;
          float lattice(vec2 p) { return fract(sin(dot(p,vec2(91.73,47.21))) * 4375.54); }
          float cloudNoise(vec2 p) {
            vec2 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(lattice(i),lattice(i+vec2(1,0)),f.x), mix(lattice(i+vec2(0,1)),lattice(i+1.0),f.x),f.y);
          }
          void main() {
            float h = clamp(vDir.y * 2.4, 0.0, 1.0);
            vec3 c = mix(uBot, uMid, smoothstep(0.02, 0.36, h));
            c = mix(c, uTop, smoothstep(0.32, 0.85, h));
            vec2 sky = vDir.xz / max(0.08,vDir.y + 0.13) * 3.8;
            sky.x += uTime * 0.008;
            float cloud = cloudNoise(sky)*0.56 + cloudNoise(sky*2.15)*0.30 + cloudNoise(sky*5.3)*0.14;
            c = mix(c, vec3(0.92,0.97,1.0), smoothstep(0.48,0.68,cloud)*smoothstep(0.08,0.40,h)*uMid.b*0.84);
            c *= (1.0 - uDim * 0.22);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    ),
  );

  /* --- 2. Outer Stadium Concourse Floor --- */
  const concourseUniforms = {
    uCol: { value: curPal.concourse },
    uBand: { value: curPal.ringBand },
    uDim: { value: 0 },
  };
  const concourseMesh = new THREE.Mesh(
    new THREE.RingGeometry(RING_RADIUS + 0.15, 36, 96),
    new THREE.ShaderMaterial({
      uniforms: concourseUniforms,
      vertexShader: `varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `
        uniform vec3 uCol, uBand;
        uniform float uDim;
        varying vec3 vW;
        void main() {
          vec2 rel = vW.xz - vec2(0.0, -1.2);
          float r = length(rel);
          float ang = atan(rel.y, rel.x);
          float spoke = smoothstep(0.02, 0.003, abs(sin(ang * 12.0)));
          float ringLine = smoothstep(0.08, 0.015, abs(fract(r * 0.45) - 0.5));
          vec3 c = mix(uCol, vec3(1.0), (spoke * 0.18 + ringLine * 0.12));
          float moat = smoothstep(0.35, 0.02, abs(r - 8.65));
          c = mix(c, uBand, moat * 0.55);
          c *= (1.0 - uDim * 0.26);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  concourseMesh.rotation.x = -Math.PI / 2;
  concourseMesh.position.set(RING_CENTER.x, -0.34, RING_CENTER.z);
  scene.add(concourseMesh);

  /* --- 3. Elevated Circular Duel Ring Platform --- */
  const ringUniforms = {
    uCenter: { value: curPal.ringCenter },
    uEdge: { value: curPal.ringEdge },
    uBand: { value: curPal.ringBand },
    uTime: { value: 0 },
    uDim: { value: 0 },
    uDayMix: { value: activeTheme === 'daylight' ? 1 : 0 },
    uDuskMix: { value: activeTheme === 'dusk' ? 1 : 0 },
  };
  const ringTopMesh = new THREE.Mesh(
    new THREE.CircleGeometry(RING_RADIUS, 112),
    new THREE.ShaderMaterial({
      uniforms: ringUniforms,
      vertexShader: `varying vec3 vW; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: `
        uniform vec3 uCenter, uEdge, uBand;
        uniform float uTime, uDim, uDayMix, uDuskMix;
        varying vec3 vW;
        void main() {
          vec2 p = vW.xz - vec2(0.0, -1.2);
          float r = length(p);
          float ang = atan(p.y, p.x);
          vec3 col = mix(uCenter, uEdge, smoothstep(1.5, 7.2, r));
          float across = dot(p, vec2(0.91, 0.42));
          float pane = fract(across * 0.24 + 0.28);
          float lit = smoothstep(0.10, 0.19, pane) * (1.0 - smoothstep(0.88, 0.98, pane));
          float crossbar = smoothstep(0.035, 0.085, abs(fract(dot(p, vec2(-0.42, 0.91)) * 0.18) - 0.5));
          vec3 daylightPane = mix(sRGBTransferEOTF(vec4(0.765,0.863,0.937,1.0)).rgb,
                                  sRGBTransferEOTF(vec4(0.929,0.965,0.992,1.0)).rgb, lit * crossbar);
          vec3 duskPane = mix(sRGBTransferEOTF(vec4(0.84,0.72,0.77,1.0)).rgb,
                              sRGBTransferEOTF(vec4(0.99,0.91,0.86,1.0)).rgb, lit * crossbar);
          col = mix(col, daylightPane, uDayMix * 0.66);
          col = mix(col, duskPane, uDuskMix * 0.58);
          float circles = min(abs(r - 4.35), abs(r - 1.55));
          float marking = 1.0 - smoothstep(0.012, 0.045, circles);
          float spokes = (1.0 - smoothstep(0.004, 0.014, abs(sin(ang * 3.0)))) * step(1.55,r) * step(r,6.72);
          col = mix(col, uEdge * 0.48, max(marking, spokes) * 0.7);
          float band = smoothstep(6.74, 6.78, r) * (1.0 - smoothstep(7.59, 7.64, r));
          float seam = 1.0 - smoothstep(0.012, 0.036, abs(sin(ang * 12.0)));
          vec3 blue = uBand * (0.88 + 0.12 * sin(ang * 4.0 - uTime * 1.6));
          col = mix(col, mix(blue, vec3(0.74,0.93,1.0), seam), band);
          float trim = 1.0 - smoothstep(0.014,0.044,min(abs(r-6.74),abs(r-7.64)));
          col = mix(col, vec3(0.64,0.9,1.0), trim);
          col *= (1.0 - uDim * 0.16);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  ringTopMesh.rotation.x = -Math.PI / 2;
  ringTopMesh.position.copy(RING_CENTER);
  scene.add(ringTopMesh);

  const curbMat = new THREE.MeshBasicMaterial({ color: 0xe3f1fa });
  const ringCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(RING_RADIUS + 0.06, RING_RADIUS + 0.38, 0.34, 96, 1, true),
    curbMat,
  );
  ringCurb.position.set(RING_CENTER.x, -0.17, RING_CENTER.z);
  scene.add(ringCurb);

  const curbLedMat = new THREE.MeshBasicMaterial({ color: 0x2cc9ff });
  const curbLed = new THREE.Mesh(
    new THREE.CylinderGeometry(RING_RADIUS + 0.22, RING_RADIUS + 0.25, 0.06, 96, 1, true),
    curbLedMat,
  );
  curbLed.position.set(RING_CENTER.x, -0.16, RING_CENTER.z);
  scene.add(curbLed);

  const veilMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uCol: { value: curPal.ringBand }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uCol;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float fade = (1.0 - vUv.y) * (1.0 - vUv.y);
        float pulse = 0.7 + 0.3 * sin(vUv.x * 37.699 - uTime * 2.5);
        gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.35), fade * pulse * 0.16);
      }
    `,
  });
  const ringVeil = new THREE.Mesh(new THREE.CylinderGeometry(7.64, 7.64, 0.48, 96, 1, true), veilMat);
  ringVeil.position.set(RING_CENTER.x, 0.24, RING_CENTER.z);
  scene.add(ringVeil);

  /* --- 4. 360° Curved Tiered Stadium Seating Bowl --- */
  const stadiumGroup = new THREE.Group();
  stadiumGroup.position.copy(RING_CENTER);
  scene.add(stadiumGroup);

  const parapetMat = new THREE.MeshBasicMaterial({ color: 0xebf6fc, side: THREE.DoubleSide });
  const glassRailMat = new THREE.MeshBasicMaterial({
    color: 0x9ce3ff,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const bayAngle = Math.PI / 3;
  const PORTAL_PHASE = Math.PI / 6;
  const entryAngle = Math.asin(1.24 / 12.2);
  for (const [upper, lower, height, y, material] of [
    [12.2, 11.8, 0.95, 0.14, parapetMat],
    [12.35, 12.2, 0.52, 0.88, glassRailMat],
  ] as const) {
    const section = new THREE.CylinderGeometry(upper, lower, height, 18, 1, true, entryAngle, bayAngle - 2 * entryAngle);
    for (let i = 0; i < 6; i++) {
      const panel = new THREE.Mesh(section, material);
      panel.rotation.y = i * bayAngle + PORTAL_PHASE;
      panel.position.y = y;
      stadiumGroup.add(panel);
    }
  }

  const bowlPts = [
    new THREE.Vector2(12.3, 0.62),
    new THREE.Vector2(15.6, 2.05),
    new THREE.Vector2(16.5, 2.08),
    new THREE.Vector2(21.8, 4.55),
    new THREE.Vector2(22.8, 4.65),
  ];
  const bowlUniforms = {
    uSeat: { value: curPal.seatBase },
    uRiser: { value: curPal.seatRiser },
    uBand: { value: curPal.ringBand },
    uDim: { value: 0 },
  };
  stadiumGroup.add(
    new THREE.Mesh(
      new THREE.LatheGeometry(bowlPts, 112),
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: bowlUniforms,
        vertexShader: `varying vec3 vLocal; void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          uniform vec3 uSeat, uRiser, uBand;
          uniform float uDim;
          varying vec3 vLocal;
          void main() {
            float r = length(vLocal.xz);
            float ang = atan(vLocal.z, vLocal.x);
            float bay = abs(fract(ang * 16.0 / 6.283185 + 0.5) - 0.5);
            float stairs = 1.0 - smoothstep(0.044,0.065,bay);
            float row = fract((r - 12.3) * 2.0);
            float seatX = abs(fract(ang * 192.0 / 6.283185 + 0.5) - 0.5);
            float back = 1.0 - smoothstep(0.38,0.48,seatX);
            back *= smoothstep(0.08,0.19,row) * (1.0 - smoothstep(0.79,0.91,row));
            vec3 seat = uSeat * mix(0.53,1.24,smoothstep(0.18,0.77,row));
            vec3 riser = uRiser * mix(0.43,0.85,smoothstep(0.45,0.85,row));
            vec3 col = mix(riser, seat, back);
            col = mix(col,uRiser * (0.56 + 0.40 * smoothstep(0.23,0.36,row)),stairs);
            float walkway = smoothstep(15.5,15.65,r) * (1.0 - smoothstep(16.38,16.5,r));
            col = mix(col,uRiser * 0.90,walkway);
            float localAngle = mod(ang + 1.5707963, 1.0471976) - .5235988;
            float doorX = abs(sin(localAngle))*r;
            float doorZ = cos(localAngle)*r;
            float mouthWidth = mix(1.26,1.04,clamp((doorZ-12.1)/3.5,0.0,1.0));
            if (doorZ < 15.60 && doorX < mouthWidth) discard;
            col *= (1.0 - uDim * 0.26);
            gl_FragColor = vec4(col, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    ),
  );

  const seatProfile = new THREE.Shape();
  seatProfile.moveTo(-0.19, 0);
  seatProfile.lineTo(-0.21, 0.24);
  seatProfile.quadraticCurveTo(-0.21, 0.31, -0.14, 0.31);
  seatProfile.lineTo(0.14, 0.31);
  seatProfile.quadraticCurveTo(0.21, 0.31, 0.21, 0.24);
  seatProfile.lineTo(0.19, 0);
  seatProfile.closePath();
  const seatGeometry = new THREE.ExtrudeGeometry(seatProfile, {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.018,
    bevelThickness: 0.015,
    curveSegments: 2,
  });
  const seatMaterial = new THREE.MeshLambertMaterial({ color: curPal.seatBase.clone() });
  const seatRows = [12.95, 13.5, 14.05, 14.6, 15.15, 16.9, 17.45, 18, 18.55, 19.1, 19.65, 20.2, 20.75, 21.3, 21.85];
  const seatMatrices: any[] = [];
  const seatPose = new THREE.Object3D();
  for (const r of seatRows) {
    const count = Math.floor((Math.PI * 2 * r) / 0.51);
    for (let i = 0; i < count; i++) {
      const angle = (2 * Math.PI * i) / count;
      const x = Math.sin(angle) * r;
      const z = Math.cos(angle) * r;
      const aisle = (Math.abs(Math.sin(angle * 8)) * r) / 8;
      const entrance = (Math.abs(Math.cos(angle * 3)) * r) / 3;
      if (z > 4 || aisle < 0.5 || (r < 15.5 && entrance < 1.53)) continue;
      const y = r < 15.6 ? 0.62 + (r - 12.3) * 0.433 : 2.08 + (r - 16.5) * 0.466;
      seatPose.position.set(x, y, z);
      seatPose.rotation.set(0, angle, 0);
      seatPose.rotateX(0.12);
      seatPose.updateMatrix();
      seatMatrices.push(seatPose.matrix.clone());
    }
  }
  const seats = new THREE.InstancedMesh(seatGeometry, seatMaterial, seatMatrices.length);
  seatMatrices.forEach((matrix, index) => seats.setMatrixAt(index, matrix));
  stadiumGroup.add(seats);

  const pillarMat = new THREE.MeshLambertMaterial({ color: curPal.pillar.clone() });
  const portalSteel = new THREE.MeshLambertMaterial({ color: '#263c55' });
  const portalWall = new THREE.MeshLambertMaterial({ color: '#c5d7e5' });
  const portalReveal = new THREE.MeshLambertMaterial({ color: '#6588ab' });
  const portalCap = new THREE.MeshLambertMaterial({ color: '#fafcff' });
  const portalLamp = new THREE.MeshBasicMaterial({ color: '#c7faff' });
  const lampRim = new THREE.MeshBasicMaterial({ color: '#5bc3e6' });
  const portalBox = new THREE.BoxGeometry(1, 1, 1);
  const doorLeaf = portalBox.clone();
  const topInk = new THREE.Color('#14263d');
  const floorBounce = new THREE.Color('#395b82');
  const leafTints: number[] = [];
  for (let i = 0; i < doorLeaf.attributes.position.count; i++) {
    const tint = doorLeaf.attributes.position.getY(i) > 0 ? topInk : floorBounce;
    leafTints.push(tint.r, tint.g, tint.b);
  }
  doorLeaf.setAttribute('color', new THREE.Float32BufferAttribute(leafTints, 3));
  const doorFinish = new THREE.MeshBasicMaterial({ vertexColors: true });
  const cheekProfile = new THREE.Shape();
  cheekProfile.moveTo(0, 0);
  cheekProfile.lineTo(2.92, 0);
  cheekProfile.lineTo(2.92, 2.52);
  cheekProfile.lineTo(0, 0.42);
  cheekProfile.closePath();
  const cheekGeometry = new THREE.ExtrudeGeometry(cheekProfile, { depth: 0.17, bevelEnabled: false });
  const copingLength = Math.hypot(2.1, 2.92);
  const copingSlope = Math.atan2(2.1, 2.92);
  const portalPart = (parent: any, material: any, x: number, y: number, z: number, width: number, height: number, depth: number) => {
    const mesh = new THREE.Mesh(portalBox, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  };
  for (let i = 0; i < 6; i++) {
    const door = new THREE.Group();
    door.rotation.y = (i * Math.PI) / 3 + PORTAL_PHASE;
    stadiumGroup.add(door);
    for (let step = 0; step < 3; step++) {
      const height = 0.17 * (step + 1);
      const z = -11.85 - step * 0.46;
      portalPart(door, portalWall, 0, height / 2, z, 2.54, height, 0.47);
      portalPart(door, portalCap, 0, height - 0.016, z + 0.214, 2.54, 0.032, 0.052);
    }
    portalPart(door, portalReveal, 0, 0.246, -14.38, 2.52, 0.51, 2.84);
    portalPart(door, portalSteel, 0, 1.42, -15.6, 2.17, 2.0, 0.16);
    portalPart(door, portalSteel, 0, 2.27, -14.96, 2.16, 0.15, 1.32);
    portalPart(door, portalWall, 0, 2.45, -14.64, 2.52, 0.29, 0.76);
    portalPart(door, portalCap, 0, 2.6, -14.64, 2.57, 0.06, 0.8);
    portalPart(door, portalSteel, 0, 2.45, -14.25, 1.56, 0.15, 0.045);
    portalPart(door, lampRim, 0, 2.45, -14.22, 1.41, 0.098, 0.028);
    portalPart(door, portalLamp, 0, 2.46, -14.2, 1.3, 0.05, 0.016);
    portalPart(door, portalSteel, 0, 1.4, -15.35, 0.046, 1.8, 0.08);
    portalPart(door, portalSteel, 0, 1.75, -15.34, 1.91, 0.026, 0.035);
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(doorLeaf, doorFinish);
      leaf.position.set(side * 0.481, 1.4, -15.43);
      leaf.scale.set(0.92, 1.78, 0.12);
      door.add(leaf);
      portalPart(door, portalReveal, side * 0.085, 1.22, -15.32, 0.026, 0.23, 0.042);
      portalPart(door, portalReveal, side * 1.0, 1.39, -14.98, 0.12, 1.84, 1.23);
      portalPart(door, portalWall, side * 1.09, 1.4, -14.39, 0.2, 2.02, 0.26);
      const flank = new THREE.Group();
      flank.position.set(side * 1.24, 0, -11.57);
      flank.rotation.y = side * 0.061;
      door.add(flank);
      const cheek = new THREE.Mesh(cheekGeometry, [portalReveal, portalWall]);
      cheek.rotation.y = Math.PI / 2;
      cheek.position.x = -0.085;
      flank.add(cheek);
      portalPart(flank, portalCap, 0, 1.48, -1.46, 0.23, 0.065, copingLength + 0.04).rotation.x = copingSlope;
    }
  }

  const railSteel = new THREE.MeshLambertMaterial({ color: '#a8bed0' });
  for (const [r, y] of [
    [12.24, 1.14],
    [16.25, 2.63],
    [22.62, 4.98],
  ]) {
    const lowRail = r < 13;
    const railGeo = new THREE.TorusGeometry(r, 0.031, 6, lowRail ? 28 : 160, lowRail ? bayAngle - 2 * entryAngle : 2 * Math.PI);
    for (let i = 0; i < (lowRail ? 6 : 1); i++) {
      const rail = new THREE.Mesh(railGeo, railSteel);
      rail.rotation.set(Math.PI / 2, 0, lowRail ? Math.PI / 2 + entryAngle + i * bayAngle + PORTAL_PHASE : 0);
      rail.position.y = y;
      stadiumGroup.add(rail);
    }
    const postGeo = new THREE.BoxGeometry(0.045, 0.52, 0.045);
    const posts = new THREE.InstancedMesh(postGeo, railSteel, 96);
    let postCount = 0;
    for (let i = 0; i < 96; i++) {
      const a = (i * Math.PI) / 48;
      if (lowRail && Math.abs(Math.sin(3 * a)) < Math.sin(3 * entryAngle)) continue;
      posts.setMatrixAt(postCount++, new THREE.Matrix4().makeTranslation(r * Math.cos(a), y - 0.26, r * Math.sin(a)));
    }
    posts.count = postCount;
    stadiumGroup.add(posts);
  }

  const windowGlassMat = new THREE.MeshBasicMaterial({
    color: 0xbce6ff,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const upperWindowRing = new THREE.Mesh(new THREE.CylinderGeometry(23.2, 22.8, 3.2, 84, 1, true), windowGlassMat);
  upperWindowRing.position.y = 6.2;
  stadiumGroup.add(upperWindowRing);

  const upperCornice = new THREE.Mesh(new THREE.TorusGeometry(23.1, 0.36, 10, 96), pillarMat);
  upperCornice.rotation.x = Math.PI / 2;
  upperCornice.position.y = 7.75;
  stadiumGroup.add(upperCornice);

  const bannerMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: {
      uColA: { value: curPal.bannerA },
      uColB: { value: curPal.bannerB },
      uTime: { value: 0 },
      uDim: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = (1.0 - uv.y) * (1.0 - uv.y);
        p.z += sin(uTime * 1.9 + position.x * 0.8 + uv.y * 3.0) * 0.16 * sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColA, uColB;
      uniform float uDim;
      varying vec2 vUv;
      void main() {
        float pointCut = abs(vUv.x - 0.5) * 0.36;
        if (vUv.y < pointCut) discard;
        vec3 c = mix(uColA, uColB, 1.0 - vUv.y);
        float chev = smoothstep(0.06, 0.015, abs(vUv.y - 0.24 - abs(vUv.x - 0.5) * 0.38));
        float dia = smoothstep(0.16, 0.13, abs(vUv.x - 0.5) + abs(vUv.y - 0.56) * 0.85);
        float border = step(vUv.x, 0.06) + step(0.94, vUv.x);
        c = mix(c, vec3(1.0), clamp(chev * 0.85 + dia * 0.9 + border * 0.55, 0.0, 1.0));
        c *= (1.0 - uDim * 0.22);
        gl_FragColor = vec4(c, 0.94);
      }
    `,
  });

  const COL_COUNT = 14;
  for (let i = 0; i < COL_COUNT; i++) {
    const ang = (i / COL_COUNT) * Math.PI * 2;
    const cx = Math.sin(ang) * 22.4;
    const cz = Math.cos(ang) * 22.4;
    if (cz > 8) continue;

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.2, 1.25), pillarMat);
    col.position.set(cx, 6.1, cz);
    col.rotation.y = ang;
    col.rotation.x = 0.12;
    stadiumGroup.add(col);

    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.75, 4, 10), bannerMat);
    banner.position.set(Math.sin(ang) * 21.1, 6.0, Math.cos(ang) * 21.1);
    banner.rotation.y = ang + Math.PI;
    stadiumGroup.add(banner);
  }

  /* --- 5. Geodesic Glass Skylight Dome Ribs + Overhead Holographic Ring --- */
  const domeRibMat = new THREE.MeshLambertMaterial({ color: curPal.domeRib.clone() });
  const mullions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 2.96, 0.14), domeRibMat, 98);
  for (let i = 0; i < 98; i++) {
    const a = (i * 2 * Math.PI) / 98;
    seatPose.position.set(22.9 * Math.sin(a), 6.16, 22.9 * Math.cos(a));
    seatPose.rotation.set(0, a, 0);
    seatPose.updateMatrix();
    mullions.setMatrixAt(i, seatPose.matrix);
  }
  stadiumGroup.add(mullions);

  const domePoint = (radius: number, y: number, angle: number) =>
    new THREE.Vector3(radius * Math.sin(angle), y, radius * Math.cos(angle));
  const roofBeam = new THREE.BoxGeometry(1, 1, 1);
  const beamUp = new THREE.Vector3(0, 1, 0);
  const connectDomePoints = (start: any, end: any, width: number) => {
    const beam = new THREE.Mesh(roofBeam, domeRibMat);
    const axis = end.clone().sub(start);
    beam.scale.set(width, axis.length(), width * 0.72);
    beam.position.copy(start).lerp(end, 0.5);
    beam.quaternion.setFromUnitVectors(beamUp, axis.normalize());
    stadiumGroup.add(beam);
  };
  const roofRings = [
    [23, 7.75],
    [18, 8.0],
    [12.6, 8.45],
    [7.2, 8.8],
  ];
  roofRings.forEach(([r, y], tier) => {
    const purlin = new THREE.Mesh(new THREE.TorusGeometry(r, 0.085, 8, 112), domeRibMat);
    purlin.rotation.x = Math.PI / 2;
    purlin.position.y = y;
    stadiumGroup.add(purlin);
    if (tier === 0) return;
    const [outer, baseY] = roofRings[tier - 1];
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI) / 14;
      if (Math.cos(a) > 0.5) continue;
      const start = domePoint(outer, baseY, a);
      connectDomePoints(start, domePoint(r, y, a), 0.15);
      connectDomePoints(start, domePoint(r, y, a + Math.PI / 14), 0.06);
    }
  });

  const holoRig = new THREE.Group();
  holoRig.position.set(0, 6.33, -7.8);
  scene.add(holoRig);

  const gantrySteel = new THREE.MeshLambertMaterial({ color: '#a8c3de' });
  scene.add(new THREE.HemisphereLight(0xf1f9ff, 0x546981, 1.35));
  const roofLight = new THREE.DirectionalLight(0xf0f8ff, 1.7);
  roofLight.position.set(-7, 14, 5);
  scene.add(roofLight);

  const outerGantry = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.15, 12, 96), gantrySteel);
  outerGantry.rotation.x = Math.PI / 2;
  holoRig.add(outerGantry);

  const innerGantry = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.14, 10, 72), gantrySteel);
  innerGantry.rotation.x = Math.PI / 2;
  innerGantry.position.y = -0.68;
  holoRig.add(innerGantry);

  const gantryGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.52, 0.08, 8, 84),
    new THREE.MeshBasicMaterial({ color: 0x4ce8ff }),
  );
  gantryGlowRing.rotation.x = Math.PI / 2;
  gantryGlowRing.position.y = -0.14;
  holoRig.add(gantryGlowRing);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.5, 0.18), gantrySteel);
    strut.position.set(Math.cos(a) * 4.2, 2.2, Math.sin(a) * 4.2);
    holoRig.add(strut);
  }

  const holoCanvas = document.createElement('canvas');
  holoCanvas.width = 1024;
  holoCanvas.height = 192;
  const holoTex = new THREE.CanvasTexture(holoCanvas);
  holoTex.colorSpace = THREE.SRGBColorSpace;
  holoTex.wrapS = THREE.RepeatWrapping;

  const paintHoloScreenTexture = () => {
    const g = holoCanvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 1024, 192);
    g.fillStyle = 'rgba(11, 56, 108, 0.42)';
    g.fillRect(0, 14, 1024, 164);
    g.strokeStyle = '#58dcff';
    g.lineWidth = 3;
    g.strokeRect(0, 18, 1024, 156);
    g.font = 'italic 800 36px "Bahnschrift", "DIN Alternate", sans-serif';
    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    g.fillText('SKYLINK ARENA 39  //  RANKED DUEL  //  CROSS DISTANCE  //', 28, 108);
    g.fillStyle = 'rgba(140, 245, 255, 0.55)';
    for (let x = 40; x < 1000; x += 160) {
      g.beginPath();
      g.moveTo(x, 154);
      g.lineTo(x + 22, 122);
      g.lineTo(x + 44, 154);
      g.closePath();
      g.stroke();
    }
    holoTex.needsUpdate = true;
  };
  paintHoloScreenTexture();

  const holoScreen = new THREE.Mesh(
    new THREE.CylinderGeometry(4.35, 3.35, 1.0, 84, 1, true),
    new THREE.MeshBasicMaterial({
      map: holoTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.56,
      side: THREE.FrontSide,
      blending: THREE.NormalBlending,
      depthWrite: false,
    }),
  );
  holoScreen.position.y = -0.44;
  holoRig.add(holoScreen);

  const holoBackVeil = new THREE.Mesh(
    new THREE.CylinderGeometry(4.32, 3.32, 0.96, 84, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x4ce8ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  holoBackVeil.position.y = -0.44;
  holoRig.add(holoBackVeil);

  /* --- 6. Audience Bokeh Sparkles & Skylight Sunbeams --- */
  const cheerCount = 90;
  const cheerPos = new Float32Array(cheerCount * 3);
  for (let i = 0; i < cheerCount; i++) {
    const a = Math.PI * 0.62 + Math.random() * Math.PI * 0.76;
    const r = 13.2 + Math.random() * 8.6;
    cheerPos[i * 3] = Math.sin(a) * r;
    cheerPos[i * 3 + 1] = 1.0 + ((r - 12.3) / 10.5) * 3.8 + Math.random() * 0.35;
    cheerPos[i * 3 + 2] = RING_CENTER.z + Math.cos(a) * r;
  }
  const cheerGeo = new THREE.BufferGeometry();
  cheerGeo.setAttribute('position', new THREE.BufferAttribute(cheerPos, 3));
  const cheerMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uCol: { value: curPal.holo }, uTime: { value: 0 }, uBoost: { value: 0.4 } },
    vertexShader: `
      uniform float uTime, uBoost;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp((36.0 + uBoost * 24.0) / -mv.z, 2.0, 9.0);
        vA = (0.3 + 0.7 * abs(sin(uTime * 2.6 + position.x * 2.3 + position.z))) * uBoost;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uCol;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.55), smoothstep(0.5, 0.05, d) * vA);
      }
    `,
  });
  scene.add(new THREE.Points(cheerGeo, cheerMat));

  const sunRayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color('#ffffff') }, uOp: { value: 0.065 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uCol;
      uniform float uOp;
      varying vec2 vUv;
      void main() {
        float e = sin(vUv.x * 3.14159);
        float v = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        gl_FragColor = vec4(uCol, e * v * uOp);
      }
    `,
  });
  [-4.5, 1.2, 5.5].forEach((rx, idx) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + idx * 0.4, 15), sunRayMat);
    ray.position.set(rx, 5.5, -3.5 - idx * 1.5);
    ray.rotation.z = -0.34;
    ray.renderOrder = 2;
    scene.add(ray);
  });

  /* --- 7. Character Standees (True sRGB, Alpha-Normalized) --- */
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin('anonymous');

  const createStandeeMaterial = (texture: any) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: texture },
        uHasMap: { value: texture ? 1 : 0 },
        uFlash: { value: 0 },
        uEnvTint: { value: new THREE.Color('#ffffff') },
        uEnvMix: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uHasMap, uFlash, uEnvMix;
        uniform vec3 uEnvTint;
        varying vec2 vUv;
        void main() {
          if (uHasMap < 0.5) discard;
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.02) discard;
          vec3 col = mix(tex.rgb, tex.rgb * uEnvTint, uEnvMix);
          col = mix(col, vec3(1.0), uFlash);
          gl_FragColor = vec4(col, tex.a);
          #include <colorspace_fragment>
        }
      `,
    });

  const createReflectionMaterial = (texture: any) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uMap: { value: texture }, uHasMap: { value: texture ? 1 : 0 }, uOpacity: { value: 0.24 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform float uHasMap, uOpacity;
        varying vec2 vUv;
        void main() {
          if (uHasMap < 0.5) discard;
          vec4 tex = texture2D(uMap, vec2(vUv.x, 1.0 - vUv.y));
          if (tex.a < 0.02) discard;
          float fade = smoothstep(0.42, 0.96, vUv.y);
          gl_FragColor = vec4(tex.rgb, tex.a * fade * uOpacity);
          #include <colorspace_fragment>
        }
      `,
    });

  const createFloorPad = (colorHex: string, scale = 1) => {
    const group = new THREE.Group();
    group.scale.setScalar(scale);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 1.4),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
        fragmentShader: `varying vec2 vUv; void main(){ float d=length((vUv-0.5)*2.0); gl_FragColor=vec4(vec3(0.05,0.16,0.28), smoothstep(1.0,0.1,d)*0.30); }`,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    group.add(shadow);

    const padMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uCol: { value: new THREE.Color(colorHex) },
        uTime: { value: 0 },
        uFocus: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uCol;
        uniform float uTime, uFocus;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          float ang = atan(p.y, p.x);
          float baseRing = smoothstep(0.05, 0.012, abs(r - 0.72));
          float arc = smoothstep(0.035, 0.008, abs(r - 0.56)) * step(0.0, sin(ang * 4.0 + uTime * 1.6));
          float rippleR = fract(uTime * 0.9) * 0.42 + 0.56;
          float ripple = smoothstep(0.045, 0.008, abs(r - rippleR)) * (1.0 - fract(uTime * 0.9)) * uFocus;
          float glow = smoothstep(0.92, 0.25, r) * (0.1 + uFocus * 0.22);
          float a = clamp(baseRing * 0.8 + arc * 0.55 + ripple * 0.95 + glow, 0.0, 1.0);
          gl_FragColor = vec4(mix(uCol, vec3(1.0), (baseRing + ripple) * 0.35), a);
        }
      `,
    });
    const ringMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), padMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.022;
    ringMesh.renderOrder = 2;
    group.add(ringMesh);
    group.userData = { padMat };
    return group;
  };

  const createUnit3D = (cfg: { x: number; z: number; bodyHeight: number; colorHex: string; padScale?: number }) => {
    const root = new THREE.Group();
    root.position.set(cfg.x, 0, cfg.z);
    scene.add(root);

    const pad = createFloorPad(cfg.colorHex, cfg.padScale ?? 1);
    root.add(pad);

    const mat = createStandeeMaterial(null);
    const reflMat = createReflectionMaterial(null);
    const standee = new THREE.Mesh(new THREE.PlaneGeometry(cfg.bodyHeight * 0.5, cfg.bodyHeight), mat);
    standee.position.y = cfg.bodyHeight * 0.5;
    standee.renderOrder = 10;
    root.add(standee);

    const reflection = new THREE.Mesh(new THREE.PlaneGeometry(cfg.bodyHeight * 0.5, cfg.bodyHeight * 0.52), reflMat);
    reflection.position.set(0, 0.015, 0.65);
    reflection.rotation.x = -Math.PI / 2;
    reflection.renderOrder = 1;
    root.add(reflection);

    let loadedUrl = '';
    let loadSeq = 0;

    return {
      root,
      standee,
      reflection,
      pad,
      mat,
      reflMat,
      basePos: new THREE.Vector3(cfg.x, 0, cfg.z),
      offset: new THREE.Vector3(),
      height: cfg.bodyHeight,
      hitFlash: 0,
      setTexture(url: string) {
        if (!url || url === loadedUrl) return;
        loadedUrl = url;
        const seq = ++loadSeq;
        texLoader.load(
          url,
          (tex: any) => {
            if (disposed || seq !== loadSeq) {
              tex.dispose();
              return;
            }
            const prevTex = mat.uniforms.uMap.value;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            const img = tex.image as HTMLImageElement;
            const aspect = img.width && img.height ? img.width / img.height : 0.55;
            const bounds = measureAlphaBounds(img);
            const quadH = cfg.bodyHeight / bounds.fill;
            const quadW = quadH * aspect;

            standee.geometry.dispose();
            standee.geometry = new THREE.PlaneGeometry(quadW, quadH);
            standee.position.y = 0.02 + (bounds.botFrac - 0.5) * quadH;

            reflection.geometry.dispose();
            reflection.geometry = new THREE.PlaneGeometry(quadW * 0.92, quadH * 0.52);
            reflection.position.set(0, 0.016, cfg.bodyHeight * 0.25);

            mat.uniforms.uMap.value = tex;
            mat.uniforms.uHasMap.value = 1;
            reflMat.uniforms.uMap.value = tex;
            reflMat.uniforms.uHasMap.value = 1;
            if (prevTex && prevTex !== tex) prevTex.dispose();
          },
          undefined,
          () => {
            if (seq === loadSeq) {
              mat.uniforms.uHasMap.value = 0;
              reflMat.uniforms.uHasMap.value = 0;
            }
          },
        );
      },
    };
  };

  const unitP = createUnit3D({ x: -3.22, z: 3.55, bodyHeight: 3.68, colorHex: '#07b9eb', padScale: 1.0 });
  const unitE = createUnit3D({ x: 4.16, z: -1.12, bodyHeight: 4.1, colorHex: '#eb2f70', padScale: 1.1 });
  const playerLane = unitP.basePos.x;
  const enemyLane = unitE.basePos.x;

  const spotConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCol: { value: new THREE.Color('#6eeeff') },
      uIntensity: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vN;
      void main() {
        vUv = uv;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uCol;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vN;
      void main() {
        float rim = pow(abs(vN.z), 1.45);
        float vFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.1, vUv.y);
        gl_FragColor = vec4(mix(uCol, vec3(1.0), 0.32), rim * vFade * uIntensity * 0.17);
      }
    `,
  });
  const spotCone = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 2.25, 9.2, 48, 1, true), spotConeMat);
  spotCone.position.set(unitE.basePos.x - 0.22, 4.5, unitE.basePos.z);
  spotCone.rotation.z = 0.08;
  spotCone.renderOrder = 4;
  scene.add(spotCone);

  /* --- 8. Dynamic VFX Pools (Shards, Waves, Flash-Step Afterimages) --- */
  const activeShards: Array<{ mesh: any; vel: any; baseLen: number; life: number; maxLife: number }> = [];
  const shardGeo = new THREE.OctahedronGeometry(0.052, 0);
  const shardUp = new THREE.Vector3(0, 1, 0);

  const spawn3DShards = (origin: any, colorHex: string | number, count = 20, speedScale = 1) => {
    if (reducedMotion) return;
    const n = Math.min(34, Math.max(12, Math.round(count * 0.6)));
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : colorHex,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      mesh.position.copy(origin);
      mesh.position.y += 1.35 + Math.random() * 1.45;
      const len = 1.6 + Math.random() * 2.4;
      mesh.scale.set(0.42, len, 0.25);
      mesh.renderOrder = 25;
      scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = (3.0 + Math.random() * 4.8) * speedScale;
      const vel = new THREE.Vector3(Math.cos(angle) * spd, 0.9 + Math.random() * 2.8, Math.sin(angle) * spd * 0.24);
      mesh.quaternion.setFromUnitVectors(shardUp, vel.clone().normalize());
      activeShards.push({ mesh, vel, baseLen: len, life: 0, maxLife: 0.34 + Math.random() * 0.26 });
    }
  };

  const activeWaves: Array<{ mesh: any; life: number; maxLife: number }> = [];
  const spawnRingWave = (origin: any, colorHex: string | number) => {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.76, 0.92, 64), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(origin.x, 0.04, origin.z);
    mesh.renderOrder = 15;
    scene.add(mesh);
    activeWaves.push({ mesh, life: 0, maxLife: 0.44 });
  };

  const activeGhosts: Array<{ mesh: any; mat: any; drift: any; life: number; maxLife: number }> = [];
  const spawnAfterimage = (unit: typeof unitP, tintHex = '#3be0ff', driftVec?: any) => {
    if (reducedMotion) return;
    const tex = unit.mat.uniforms.uMap.value;
    if (!tex) return;
    const gMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMap: { value: tex },
        uTint: { value: new THREE.Color(tintHex) },
        uAlpha: { value: 0.56 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uTint;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          vec4 t = texture2D(uMap, vUv);
          if (t.a < 0.05) discard;
          vec3 col = mix(t.rgb * uTint, uTint, 0.62);
          gl_FragColor = vec4(col, t.a * uAlpha);
        }
      `,
    });
    const ghost = new THREE.Mesh(unit.standee.geometry.clone(), gMat);
    ghost.position.copy(unit.root.position);
    ghost.position.y += unit.standee.position.y;
    ghost.rotation.copy(unit.standee.rotation);
    ghost.renderOrder = 9;
    scene.add(ghost);
    activeGhosts.push({
      mesh: ghost,
      mat: gMat,
      drift: driftVec || new THREE.Vector3(),
      life: 0,
      maxLife: 0.34,
    });
  };

  /* --- 9. Ringside Broadcast Camera Rig (Fullscreen vs Inline vs Narrow Framing) --- */
  const CAM_PRESETS: Record<string, { pos: any; look: any; fov: number; roll: number; label: string }> = {
    idle: {
      pos: new THREE.Vector3(-0.12, 2.76, 11.45),
      look: new THREE.Vector3(0.28, 1.74, -2.0),
      fov: 37,
      roll: 0,
      label: 'ARENA 39 // RING BROADCAST',
    },
    idleInline: {
      pos: new THREE.Vector3(-0.08, 2.82, 12.15),
      look: new THREE.Vector3(0.28, 1.76, -2.0),
      fov: 38.5,
      roll: 0,
      label: 'ARENA 39 // RING BROADCAST',
    },
    idleNarrow: {
      pos: new THREE.Vector3(-0.08, 2.88, 13.55),
      look: new THREE.Vector3(0.32, 1.8, -2.0),
      fov: 41,
      roll: 0,
      label: 'ARENA 39 // RING BROADCAST',
    },
    focus: {
      pos: new THREE.Vector3(0.06, 2.68, 11.05),
      look: new THREE.Vector3(0.46, 1.76, -2.25),
      fov: 36,
      roll: -0.008,
      label: 'ARENA 39 // STAGE SPOTLIGHT',
    },
    focusInline: {
      pos: new THREE.Vector3(0.06, 2.74, 11.75),
      look: new THREE.Vector3(0.44, 1.78, -2.25),
      fov: 37.5,
      roll: -0.006,
      label: 'ARENA 39 // STAGE SPOTLIGHT',
    },
    focusNarrow: {
      pos: new THREE.Vector3(0.06, 2.82, 13.15),
      look: new THREE.Vector3(0.46, 1.82, -2.25),
      fov: 40,
      roll: -0.006,
      label: 'ARENA 39 // STAGE SPOTLIGHT',
    },
    playerCast: {
      pos: new THREE.Vector3(-0.26, 2.58, 11.15),
      look: new THREE.Vector3(0.52, 1.8, -1.75),
      fov: 36.5,
      roll: -0.018,
      label: 'ARENA 39 // STRIKE CAM',
    },
    enemyTurn: {
      pos: new THREE.Vector3(-0.24, 2.64, 11.2),
      look: new THREE.Vector3(0.05, 1.78, -1.7),
      fov: 36.8,
      roll: 0.016,
      label: 'ARENA 39 // COUNTER CAM',
    },
    climax: {
      pos: new THREE.Vector3(-0.95, 2.25, 8.6),
      look: new THREE.Vector3(-1.85, 2.0, 2.4),
      fov: 32,
      roll: -0.03,
      label: 'ARENA 39 // CLIMAX BREAK',
    },
  };

  const camState = {
    mode: 'idle' as CameraMode,
    curPos: CAM_PRESETS.idle.pos.clone(),
    curLook: CAM_PRESETS.idle.look.clone(),
    curFov: CAM_PRESETS.idle.fov,
    curRoll: 0,
    mouseX: 0,
    mouseY: 0,
    springX: 0,
    springY: 0,
    velX: 0,
    velY: 0,
    trauma: 0,
    hitstopUntil: 0,
    slowMoScale: 1,
  };

  const projectToStagePct = (worldVec: any): { left: string; top: string } => {
    const v = worldVec.clone().project(camera);
    return {
      left: `${((v.x * 0.5 + 0.5) * 100).toFixed(2)}%`,
      top: `${((-v.y * 0.5 + 0.5) * 100).toFixed(2)}%`,
    };
  };

  let pointer: PointerEvent | null = null;
  const onPointerMove = (e: PointerEvent) => { pointer = e; };
  const updatePointer = (e: PointerEvent) => {
    const r = options.hostEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    camState.mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    camState.mouseY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  };
  const onPointerLeave = () => {
    pointer = null;
    camState.mouseX = 0;
    camState.mouseY = 0;
  };
  options.hostEl.addEventListener('pointermove', onPointerMove);
  options.hostEl.addEventListener('pointerleave', onPointerLeave);

  let visible = false;
  let contextLost = false;
  const resizeRenderer = () => {
    if (disposed) return;
    const w = Math.max(1, options.hostEl.clientWidth || 1000);
    const h = Math.max(1, options.hostEl.clientHeight || 640);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const portrait = options.hostEl.closest('.combat-inline') && w <= 520 && w < h;
    const laneScale = portrait ? camera.aspect / 1.6 : 1;
    // Leave the command wheel a clear lane to the left of the two standees.
    const centerOffset = portrait ? 0.85 : 0;
    unitP.basePos.x = playerLane * laneScale + centerOffset;
    unitE.basePos.x = enemyLane * laneScale + centerOffset;
    spotCone.position.x = unitE.basePos.x - 0.22;
    camera.updateProjectionMatrix();
    if (visible && !contextLost) renderer.render(scene, camera);
  };
  const resizeObserver = new ResizeObserver(resizeRenderer);
  resizeObserver.observe(options.hostEl);
  resizeRenderer();

  const onContextLost = (e: Event) => {
    e.preventDefault();
    contextLost = true;
    stopFrames();
    options.onFallback?.('webglcontextlost');
  };
  options.canvas.addEventListener('webglcontextlost', onContextLost);

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  let resumeTimer = 0;
  function stopFrames() {
    cancelAnimationFrame(rafId);
    window.clearTimeout(resumeTimer);
    rafId = resumeTimer = 0;
  }

  function scheduleFrame() {
    if (visible && !disposed && !contextLost && !rafId) rafId = requestAnimationFrame(animateScene);
  }

  const units = [unitP, unitE];
  const paletteKeys = Object.keys(curPal);
  const origin = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const enemyPadColor = new THREE.Color('#eb2f70');
  const surfaceColors = (curb: string, parapet: string, steel: string, tint: string) => ({
    curb: new THREE.Color(curb), parapet: new THREE.Color(parapet), steel: new THREE.Color(steel), tint: new THREE.Color(tint),
  });
  const surfaces = {
    daylight: surfaceColors('#e3f1fa', '#ebf6fc', '#a8c3de', '#ffffff'),
    dusk: surfaceColors('#eedae0', '#f6e7e8', '#cbb7c6', '#ffdfd0'),
    night: surfaceColors('#193a5e', '#153354', '#355c82', '#9cc8f5'),
  };

  function animateScene(now: number) {
    rafId = 0;
    if (now < camState.hitstopUntil) {
      resumeTimer = window.setTimeout(scheduleFrame, camState.hitstopUntil - now);
      lastTime = camState.hitstopUntil;
      return;
    }
    scheduleFrame();
    if (pointer) {
      updatePointer(pointer);
      pointer = null;
    }
    const rawDt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
    lastTime = now;

    const dt = rawDt * camState.slowMoScale;
    elapsed += reducedMotion ? dt * 0.15 : dt;

    const tTheme = THEMES[activeTheme] || THEMES.daylight;
    const lr = Math.min(1, dt * 4.8);
    for (const k of paletteKeys) curPal[k].lerp(tTheme[k], lr);
    fog.color.copy(curPal.fog);
    fog.density += (tTheme.fogDensity - fog.density) * lr;
    pillarMat.color.copy(curPal.pillar);
    seatMaterial.color.copy(curPal.seatBase);
    domeRibMat.color.copy(curPal.domeRib);

    const isNight = activeTheme === 'night';
    const isDusk = activeTheme === 'dusk';
    curbMat.color.lerp(surfaces[activeTheme].curb, lr);
    parapetMat.color.lerp(surfaces[activeTheme].parapet, lr);
    gantrySteel.color.lerp(surfaces[activeTheme].steel, lr);
    ringUniforms.uDayMix.value += ((activeTheme === 'daylight' ? 1 : 0) - ringUniforms.uDayMix.value) * lr;
    ringUniforms.uDuskMix.value += ((isDusk ? 1 : 0) - ringUniforms.uDuskMix.value) * lr;

    const envTintTarget = surfaces[activeTheme].tint;
    const envMixTarget = isNight ? 0.14 : isDusk ? 0.11 : 0.0;
    units.forEach(u => {
      u.mat.uniforms.uEnvTint.value.lerp(envTintTarget, lr);
      u.mat.uniforms.uEnvMix.value += (envMixTarget - u.mat.uniforms.uEnvMix.value) * lr;
    });
    curbLedMat.color.copy(curPal.ringBand);
    gantryGlowRing.material.color.copy(curPal.holo);
    sunRayMat.uniforms.uOp.value += ((isNight ? 0.15 : 0.065) - sunRayMat.uniforms.uOp.value) * lr;
    cheerMat.uniforms.uBoost.value += ((isNight ? 0.95 : 0.36) - cheerMat.uniforms.uBoost.value) * lr;

    const targetDim = spotActive ? 1.0 : 0.0;
    skyUniforms.uDim.value += (targetDim - skyUniforms.uDim.value) * lr;
    ringUniforms.uDim.value = skyUniforms.uDim.value;
    concourseUniforms.uDim.value = skyUniforms.uDim.value;
    bowlUniforms.uDim.value = skyUniforms.uDim.value;
    bannerMat.uniforms.uDim.value = skyUniforms.uDim.value;

    spotConeMat.uniforms.uIntensity.value +=
      ((spotActive ? 1.0 : 0.0) - spotConeMat.uniforms.uIntensity.value) * Math.min(1, dt * 7);
    spotConeMat.uniforms.uCol.value.lerp(spotColor, lr * 1.4);
    unitE.pad.userData.padMat.uniforms.uFocus.value = spotConeMat.uniforms.uIntensity.value;
    unitE.pad.userData.padMat.uniforms.uCol.value.lerp(
      spotActive ? spotColor : enemyPadColor,
      lr * 1.4,
    );

    skyUniforms.uTime.value = elapsed;
    ringUniforms.uTime.value = elapsed;
    veilMat.uniforms.uTime.value = elapsed;
    bannerMat.uniforms.uTime.value = elapsed;
    cheerMat.uniforms.uTime.value = elapsed;
    unitP.pad.userData.padMat.uniforms.uTime.value = elapsed;
    unitE.pad.userData.padMat.uniforms.uTime.value = elapsed;

    holoTex.offset.x = -elapsed * 0.045;
    innerGantry.rotation.z = elapsed * 0.12;

    /* Damped Harmonic Spring for Mouse Parallax */
    const stiffness = 115;
    const damping = 15;
    const ax = (camState.mouseX - camState.springX) * stiffness - camState.velX * damping;
    const ay = (camState.mouseY - camState.springY) * stiffness - camState.velY * damping;
    camState.velX += ax * rawDt;
    camState.velY += ay * rawDt;
    camState.springX += camState.velX * rawDt;
    camState.springY += camState.velY * rawDt;

    const isNarrow = camera.aspect < 1.32;
    const isInlineCompact = displayMode === 'inline' && !isNarrow;
    let camKey: string = camState.mode;
    if (camState.mode === 'idle') {
      camKey = isNarrow ? 'idleNarrow' : isInlineCompact ? 'idleInline' : 'idle';
    } else if (camState.mode === 'focus') {
      camKey = isNarrow ? 'focusNarrow' : isInlineCompact ? 'focusInline' : 'focus';
    }
    const preset = CAM_PRESETS[camKey] || CAM_PRESETS.idle;

    const breathX = reducedMotion ? 0 : Math.sin(elapsed * 0.65) * 0.07 + camState.springX * 0.24;
    const breathY = reducedMotion ? 0 : Math.cos(elapsed * 0.5) * 0.035 - camState.springY * 0.12;

    camState.curPos.lerp(cameraTarget.set(breathX, breathY, 0).add(preset.pos), Math.min(1, dt * 5.2));
    camState.curLook.lerp(preset.look, Math.min(1, dt * 5.2));
    camState.curFov += (preset.fov - camState.curFov) * Math.min(1, dt * 5.2);
    camState.curRoll += (preset.roll - camState.curRoll) * Math.min(1, dt * 5.2);

    camera.position.copy(camState.curPos);
    if (camState.trauma > 0.001) {
      if (!reducedMotion) {
        const s = camState.trauma * camState.trauma * 0.34;
        camera.position.x += (Math.random() - 0.5) * s;
        camera.position.y += (Math.random() - 0.5) * s;
      }
      camState.trauma = Math.max(0, camState.trauma - rawDt * 2.4);
    }
    if (camera.fov !== camState.curFov) {
      camera.fov = camState.curFov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(camState.curLook);
    camera.rotation.z += camState.curRoll;

    units.forEach((u, idx) => {
      u.root.position.copy(u.basePos).add(u.offset);
      u.offset.lerp(origin, Math.min(1, dt * 8));
      const b = reducedMotion ? 1 : 1 + Math.sin(elapsed * 1.85 + idx * 2.1) * 0.009;
      u.standee.scale.set(1, b, 1);
      const angleY = Math.atan2(camera.position.x - u.root.position.x, camera.position.z - u.root.position.z);
      u.standee.rotation.y = angleY * 0.52;
      u.reflection.rotation.z = -angleY * 0.28;
      if (u.hitFlash > 0) {
        u.hitFlash = Math.max(0, u.hitFlash - rawDt * 3.5);
        u.mat.uniforms.uFlash.value = u.hitFlash;
      }
    });

    options.onOrbitPose?.({
      springX: camState.springX,
      springY: camState.springY,
      elapsed,
      rawDt,
    });

    for (let i = activeWaves.length - 1; i >= 0; i--) {
      const w = activeWaves[i];
      w.life += dt;
      const p = w.life / w.maxLife;
      if (p >= 1) {
        scene.remove(w.mesh);
        w.mesh.geometry.dispose();
        w.mesh.material.dispose();
        activeWaves.splice(i, 1);
      } else {
        const sc = 1 + p * 3.8;
        w.mesh.scale.set(sc, sc, 1);
        w.mesh.material.opacity = (1 - p) * 0.75;
      }
    }

    for (let i = activeGhosts.length - 1; i >= 0; i--) {
      const g = activeGhosts[i];
      g.life += dt;
      const p = g.life / g.maxLife;
      if (p >= 1) {
        scene.remove(g.mesh);
        g.mesh.geometry.dispose();
        g.mat.dispose();
        activeGhosts.splice(i, 1);
      } else {
        g.mesh.position.addScaledVector(g.drift, dt);
        g.mat.uniforms.uAlpha.value = (1 - p) * (1 - p) * 0.56;
      }
    }

    for (let i = activeShards.length - 1; i >= 0; i--) {
      const s = activeShards[i];
      s.life += dt;
      const p = s.life / s.maxLife;
      if (p >= 1) {
        scene.remove(s.mesh);
        s.mesh.material.dispose();
        activeShards.splice(i, 1);
      } else {
        const drag = Math.max(0.2, 1 - 3.2 * dt);
        s.vel.multiplyScalar(drag);
        s.vel.y -= 2.4 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.scale.set(0.42 * (1 - p * 0.5), s.baseLen * (1 - p * 0.65), 0.25);
        s.mesh.material.opacity = (1 - p) * (1 - p);
      }
    }

    renderer.render(scene, camera);
  }

  const stopObserving = observeStageVisibility(options.hostEl, nextVisible => {
    if (nextVisible === visible) return;
    visible = nextVisible;
    if (visible) {
      lastTime = performance.now();
      scheduleFrame();
    } else {
      stopFrames();
    }
  });

  return {
    setTheme(theme) {
      activeTheme = theme;
    },
    setDisplayMode(mode) {
      displayMode = mode;
    },
    setReducedMotion(reduced) {
      reducedMotion = reduced;
    },
    setUnitTexture(side, url) {
      (side === 'player' ? unitP : unitE).setTexture(url);
    },
    setSpotlight(active, colorHex) {
      spotActive = active;
      if (colorHex) spotColor.set(colorHex);
    },
    setCameraMode(mode) {
      camState.mode = mode;
      options.onCameraLabel?.((CAM_PRESETS[mode] || CAM_PRESETS.idle).label);
    },
    playStrikeLunge({ attacker, crit, colorHex }) {
      const unit = attacker === 'player' ? unitP : unitE;
      const col = colorHex || (crit ? '#ffd452' : attacker === 'player' ? '#3be0ff' : '#ff4d94');
      spawnAfterimage(
        unit,
        col,
        attacker === 'player' ? new THREE.Vector3(-0.45, 0, 0.35) : new THREE.Vector3(0.45, 0, -0.35),
      );
      spawnRingWave(unit.basePos, col);
      if (attacker === 'player') {
        unit.offset.set(crit ? 2.4 : 2.1, 0.09, crit ? -2.1 : -1.85);
      } else {
        unit.offset.set(crit ? -2.3 : -2.0, 0.09, crit ? 2.0 : 1.75);
      }
    },
    playStrikeImpact({ attacker, crit, climax, colorHex }) {
      const target = attacker === 'player' ? unitE : unitP;
      const col = colorHex || (climax ? '#ff5fa2' : crit ? '#f5b82e' : attacker === 'player' ? '#3be0ff' : '#eb2f70');
      target.hitFlash = 1.0;
      if (attacker === 'player') {
        target.offset.set(0.62, 0.06, -0.48);
      } else {
        target.offset.set(-0.56, 0.05, 0.45);
      }
      spawnRingWave(target.basePos, col);
      spawn3DShards(target.basePos, col, climax ? 44 : crit ? 32 : 22, crit || climax ? 1.25 : 1);
      cheerMat.uniforms.uBoost.value = 1.35;
      camState.trauma = crit || climax ? 0.85 : 0.52;
      if (!reducedMotion) {
        camState.hitstopUntil = performance.now() + (crit ? 82 : 48);
      }
      const hitWorld = target.basePos.clone().add(new THREE.Vector3(0, target.height * 0.56, 0));
      return projectToStagePct(hitWorld);
    },
    playDodgeStep(defender) {
      const unit = defender === 'player' ? unitP : unitE;
      spawnAfterimage(unit, defender === 'player' ? '#3be0ff' : '#ff5fa2', new THREE.Vector3(0.28, 0, 0.15));
      unit.offset.set(defender === 'player' ? -0.45 : 0.45, 0.1, defender === 'player' ? -0.95 : 0.85);
      spawnRingWave(unit.basePos, defender === 'player' ? '#3be0ff' : '#ff5fa2');
      const pos = unit.basePos.clone().add(new THREE.Vector3(defender === 'player' ? 0.28 : -0.28, unit.height * 0.54, 0));
      return projectToStagePct(pos);
    },
    playBuffPulse(side, colorHex = '#3be0ff') {
      const unit = side === 'player' ? unitP : unitE;
      spawnRingWave(unit.basePos, colorHex);
      spawn3DShards(unit.basePos, colorHex, 16, 0.85);
    },
    triggerClimaxMoment(side, durationMs = 1100) {
      const unit = side === 'player' ? unitP : unitE;
      camState.mode = side === 'player' ? 'climax' : 'focus';
      camState.slowMoScale = reducedMotion ? 1 : 0.28;
      spawnRingWave(unit.basePos, '#ff5fa2');
      spawn3DShards(unit.basePos, '#ff7ec2', 52, 1.35);
      if (climaxResetTimer) clearTimeout(climaxResetTimer);
      climaxResetTimer = setTimeout(() => {
        camState.slowMoScale = 1;
        camState.mode = 'idle';
        climaxResetTimer = null;
      }, durationMs);
    },
    projectUnitPoint(side, yFrac = 0.72, xOff = 0) {
      const unit = side === 'player' ? unitP : unitE;
      const pos = unit.basePos.clone().add(new THREE.Vector3(xOff, unit.height * yFrac, 0));
      return projectToStagePct(pos);
    },
    dispose() {
      disposed = true;
      stopObserving();
      stopFrames();
      if (climaxResetTimer) clearTimeout(climaxResetTimer);
      resizeObserver.disconnect();
      options.hostEl.removeEventListener('pointermove', onPointerMove);
      options.hostEl.removeEventListener('pointerleave', onPointerLeave);
      options.canvas.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m: any) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      holoTex.dispose();
      renderer.dispose();
    },
  };
}
