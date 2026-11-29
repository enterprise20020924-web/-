import type { CampusSchedulePeriod } from './campus-character-schedule';

const RUNTIME_COMMIT = '340393cc9f2009d6a0387ca654401d5eea8d477b';
const RUNTIME_PATH = 'llm1/libs/three-0.170.0-intro.js';

export const MAP_INTRO_3D_RUNTIME_URLS = [
  `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@${RUNTIME_COMMIT}/${RUNTIME_PATH}`,
  `https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@${RUNTIME_COMMIT}/${RUNTIME_PATH}`,
  `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/${RUNTIME_PATH}`,
] as const;

const MAP_PX = [1672, 941] as const;
const MAP_W = 16.72;
const MAP_H = 9.41;
const MAP_ASPECT = MAP_W / MAP_H;
const FOV = 35;
const SCAN_HEX = '#5ff0ff';
const FOLLOW_HEX = '#ff8fb8';
const NAVY_HEX = '#071b4a';
const CJK_FONT = '"MiSans", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';
const ID_STEP = 9;
const MAX_BUILDINGS = 28;
const LIFT_HEIGHT = 0.24;
const NEAREST_FILTER = 1003;
const COVER_AT = 0.42;
const WAIT_READY_AT = 1.0;
const TEAR_AT = 1.54;
const END_AT = 1.8;
const IMAGE_LOAD_TIMEOUT_MS = 4000;
const AVATAR_LOAD_TIMEOUT_MS = 3200;
const FONT_WAIT_TIMEOUT_MS = 180;

interface Intro3DRuntime {
  AdditiveBlending: any;
  BufferGeometry: any;
  CanvasTexture: any;
  Color: any;
  EffectComposer: any;
  Float32BufferAttribute: any;
  LineBasicMaterial: any;
  LineSegments: any;
  MathUtils: {
    degToRad(deg: number): number;
    lerp(a: number, b: number, t: number): number;
    clamp(v: number, min: number, max: number): number;
  };
  Mesh: any;
  MeshBasicMaterial: any;
  NormalBlending: any;
  OutputPass: any;
  PerspectiveCamera: any;
  PlaneGeometry: any;
  Points: any;
  RenderPass: any;
  SRGBColorSpace: any;
  Scene: any;
  ShaderMaterial: any;
  ShaderPass: any;
  Texture: any;
  UnrealBloomPass: any;
  Vector2: any;
  Vector3: any;
  WebGLRenderer: any;
  gsap: {
    timeline(vars?: Record<string, unknown>): any;
  };
}

export interface MapIntroPersonMember {
  name: string;
  avatarUrls: readonly string[];
  followed: boolean;
}

export interface MapIntroPeopleGroup {
  anchorPx: readonly [number, number];
  members: readonly MapIntroPersonMember[];
}

export interface MapIntroTargetRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface MapIntro3DOptions {
  blueprintUrl: string;
  origin?: readonly [number, number];
  anchorPx?: readonly [number, number];
  placeName?: string;
  period?: CampusSchedulePeriod;
  landmarksPx?: ReadonlyArray<readonly [number, number]>;
  contours: Readonly<Record<string, string>>;
  peopleGroups?: readonly MapIntroPeopleGroup[];
  getTargetRect?: () => MapIntroTargetRect | null;
  onCover?: () => void;
  onWaitingChange?: (waiting: boolean) => void;
  onTear?: () => void;
  onComplete?: () => void;
  onContextLost?: () => void;
}

export interface MapIntro3DHandle {
  play(): void;
  setColorArtwork(source: HTMLImageElement | string | null): Promise<void>;
  setPeriod(period: CampusSchedulePeriod): void;
  skip(): void;
  seek(seconds: number): void;
  setSpeed(value: number): void;
  readonly waiting: boolean;
  readonly torn: boolean;
  destroy(): void;
}

let cachedRuntimePromise: Promise<Intro3DRuntime> | undefined;

export function loadMapIntro3DRuntime(): Promise<Intro3DRuntime> {
  if (cachedRuntimePromise) return cachedRuntimePromise;
  cachedRuntimePromise = (async () => {
    let lastError: unknown;
    for (const url of MAP_INTRO_3D_RUNTIME_URLS) {
      try {
        const mod = (await import(/* webpackIgnore: true */ url)) as Intro3DRuntime;
        if (typeof mod?.WebGLRenderer === 'function' && typeof mod?.EffectComposer === 'function' && mod?.gsap) {
          return mod;
        }
        lastError = new Error(`Invalid 3D runtime exports from ${url}`);
      } catch (error) {
        lastError = error;
      }
    }
    cachedRuntimePromise = undefined;
    throw lastError ?? new Error('Failed to load 3D map intro runtime');
  })();
  return cachedRuntimePromise;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const easeOutBack = (p: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
};

const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function periodToMode(period: CampusSchedulePeriod | undefined) {
  if (period === 'afterSchool') return 1;
  if (period === 'home') return 2;
  return 0;
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
  }
}

function drawRoundedRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (typeof g.roundRect === 'function') {
    g.roundRect(x, y, w, h, r);
    return;
  }
  const rad = Math.min(r, w / 2, h / 2);
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

function loadImageElement(
  ownerDoc: Document,
  ownerWin: Window,
  url: string,
  timeout = IMAGE_LOAD_TIMEOUT_MS,
): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    if (!url) {
      resolve(null);
      return;
    }
    const image = ownerDoc.createElement('img');
    let settled = false;
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      ownerWin.clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      resolve(value);
    };
    const timer = ownerWin.setTimeout(() => finish(null), timeout);
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => finish(image.naturalWidth > 0 && image.naturalHeight > 0 ? image : null);
    image.onerror = () => finish(null);
    image.src = url;
  });
}

async function loadImageWithFallbacks(
  ownerDoc: Document,
  ownerWin: Window,
  urls: readonly string[],
  timeout = AVATAR_LOAD_TIMEOUT_MS,
): Promise<HTMLImageElement | null> {
  const unique = [...new Set(urls.map(u => u.trim()).filter(Boolean))];
  for (const url of unique) {
    const img = await loadImageElement(ownerDoc, ownerWin, url, timeout);
    if (img) return img;
  }
  return null;
}

function imageToTexture(rt: Intro3DRuntime, image: HTMLImageElement) {
  const texture = new rt.Texture(image);
  texture.colorSpace = rt.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

function waitFontsBounded(ownerDoc: Document, ownerWin: Window): Promise<void> {
  const ready = ownerDoc.fonts?.ready;
  if (!ready) return Promise.resolve();
  return new Promise(resolve => {
    const timer = ownerWin.setTimeout(resolve, FONT_WAIT_TIMEOUT_MS);
    void ready
      .then(() => {
        ownerWin.clearTimeout(timer);
        resolve();
      })
      .catch(() => {
        ownerWin.clearTimeout(timer);
        resolve();
      });
  });
}

function createCanvasTexture(rt: Intro3DRuntime, canvas: HTMLCanvasElement) {
  const texture = new rt.CanvasTexture(canvas);
  texture.colorSpace = rt.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function labelTexture(rt: Intro3DRuntime, ownerDoc: Document, title: string, place: string) {
  const canvas = ownerDoc.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = 'rgba(4,20,58,0.88)';
    g.beginPath();
    g.moveTo(16, 24);
    g.lineTo(624, 24);
    g.lineTo(624, 112);
    g.lineTo(600, 136);
    g.lineTo(16, 136);
    g.closePath();
    g.fill();
    g.fillStyle = SCAN_HEX;
    g.fillRect(16, 24, 6, 112);
    g.font = `700 30px ${CJK_FONT}`;
    setLetterSpacing(g, '6px');
    g.fillStyle = '#9feeff';
    g.textBaseline = 'middle';
    g.fillText(title, 44, 60);
    setLetterSpacing(g, '0px');
    let placeSize = 44;
    g.font = `800 ${placeSize}px ${CJK_FONT}`;
    while (g.measureText(place).width > 540 && placeSize > 26) {
      placeSize -= 2;
      g.font = `800 ${placeSize}px ${CJK_FONT}`;
    }
    g.fillStyle = '#ffffff';
    g.fillText(place, 44, 104);
  }
  return createCanvasTexture(rt, canvas);
}

interface BuildingFootprint {
  id: number;
  key: string;
  uvMin: any;
  uvMax: any;
  centroid: any;
}

/** Paints every building contour into one nearest-sampled ID texture and measures footprints. */
function buildBuildingIndex(
  rt: Intro3DRuntime,
  ownerDoc: Document,
  ownerWin: Window & typeof globalThis,
  contours: Readonly<Record<string, string>>,
) {
  const [W, H] = MAP_PX;
  const canvas = ownerDoc.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const PathCtor = ownerWin.Path2D ?? Path2D;
  const keys = Object.keys(contours).slice(0, MAX_BUILDINGS);

  if (g) {
    keys.forEach((key, i) => {
      const pathData = contours[key];
      if (!pathData) return;
      g.fillStyle = `rgb(${(i + 1) * ID_STEP},0,0)`;
      g.fill(new PathCtor(pathData));
    });
  }

  const data = g ? g.getImageData(0, 0, W, H).data : new Uint8ClampedArray(0);
  const stats = keys.map(() => ({ minX: W, minY: H, maxX: -1, maxY: -1, sx: 0, sy: 0, n: 0 }));
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const r = data[(y * W + x) * 4];
      const k = Math.round(r / ID_STEP);
      if (k < 1 || k > keys.length || Math.abs(r - k * ID_STEP) > 1) continue;
      const s = stats[k - 1];
      if (x < s.minX) s.minX = x;
      if (x > s.maxX) s.maxX = x;
      if (y < s.minY) s.minY = y;
      if (y > s.maxY) s.maxY = y;
      s.sx += x;
      s.sy += y;
      s.n += 1;
    }
  }

  const texture = new rt.CanvasTexture(canvas);
  texture.minFilter = NEAREST_FILTER;
  texture.magFilter = NEAREST_FILTER;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  const buildings: BuildingFootprint[] = stats
    .map((s, i) => ({ ...s, id: i + 1, key: keys[i] }))
    .filter(s => s.n > 150)
    .map(s => ({
      id: s.id,
      key: s.key,
      uvMin: new rt.Vector2(Math.max(0, (s.minX - 3) / W), Math.max(0, 1 - (s.maxY + 4) / H)),
      uvMax: new rt.Vector2(Math.min(1, (s.maxX + 4) / W), Math.min(1, 1 - (s.minY - 3) / H)),
      centroid: new rt.Vector2(s.sx / s.n / W, 1 - s.sy / s.n / H),
    }));
  return { texture, buildings };
}

function drawCircleAvatar(
  g: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  ring: string,
  fallback: string,
) {
  g.save();
  g.beginPath();
  g.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  g.closePath();
  g.fillStyle = '#0d2c66';
  g.fill();
  g.clip();
  if (image) {
    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    g.drawImage(image, x + (size - w) / 2, y + (size - h) * 0.12, w, h);
  } else {
    g.fillStyle = '#cdf6ff';
    g.font = `800 ${size * 0.44}px ${CJK_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(fallback, x + size / 2, y + size / 2 + 2);
  }
  g.restore();
  g.lineWidth = 5;
  g.strokeStyle = ring;
  g.beginPath();
  g.arc(x + size / 2, y + size / 2, size / 2 - 2, 0, Math.PI * 2);
  g.stroke();
}

interface PeopleCardAsset {
  texture: any;
  aspect: number;
  heightPx: number;
  followed: boolean;
}

function createPeopleCard(
  rt: Intro3DRuntime,
  ownerDoc: Document,
  ownerWin: Window,
  group: MapIntroPeopleGroup,
  isAborted: () => boolean,
): PeopleCardAsset {
  const members = [...group.members].sort((a, b) => Number(b.followed) - Number(a.followed));
  const shown = members.slice(0, 3);
  const extra = members.length - shown.length;
  const followedNames = members.filter(m => m.followed).map(m => m.name);
  const size = 104;
  const step = 76;
  const pad = 14;
  const rowW = size + step * Math.max(0, shown.length - 1) + (extra > 0 ? step : 0);
  const nameLine = followedNames.length ? `关注 · ${followedNames.slice(0, 2).join('、')}` : '';

  const canvas = ownerDoc.createElement('canvas');
  const g = canvas.getContext('2d');
  let textW = 0;
  if (g && nameLine) {
    g.font = `700 30px ${CJK_FONT}`;
    textW = g.measureText(nameLine).width + 28;
  }
  canvas.width = Math.ceil(Math.max(rowW, textW) + pad * 2);
  canvas.height = size + pad * 2 + (nameLine ? 46 : 0) + 18;
  const accent = followedNames.length ? FOLLOW_HEX : SCAN_HEX;
  const bodyH = canvas.height - 18;
  const rowX = (canvas.width - rowW) / 2;

  const images: Array<HTMLImageElement | null> = shown.map(() => null);
  const texture = createCanvasTexture(rt, canvas);

  const paint = () => {
    if (!g) return;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = 'rgba(4,20,58,0.86)';
    g.strokeStyle = accent;
    g.lineWidth = 3;
    g.beginPath();
    drawRoundedRect(g, 1.5, 1.5, canvas.width - 3, bodyH - 3, 18);
    g.fill();
    g.stroke();

    g.fillStyle = accent;
    g.beginPath();
    g.moveTo(canvas.width / 2 - 12, bodyH - 2);
    g.lineTo(canvas.width / 2 + 12, bodyH - 2);
    g.lineTo(canvas.width / 2, canvas.height);
    g.closePath();
    g.fill();

    if (extra > 0) {
      const x = rowX + step * shown.length;
      g.fillStyle = '#0d2c66';
      g.beginPath();
      g.arc(x + size / 2, pad + size / 2, size / 2, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = SCAN_HEX;
      g.stroke();
      g.fillStyle = '#e6fcff';
      g.font = `800 38px ${CJK_FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`+${extra}`, x + size / 2, pad + size / 2 + 2);
    }

    for (let i = shown.length - 1; i >= 0; i -= 1) {
      drawCircleAvatar(
        g,
        images[i],
        rowX + step * i,
        pad,
        size,
        shown[i].followed ? FOLLOW_HEX : SCAN_HEX,
        shown[i].name.slice(0, 1),
      );
    }

    if (nameLine) {
      g.font = `700 30px ${CJK_FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffd3e3';
      g.fillText(nameLine, canvas.width / 2, pad * 2 + size + 16);
    }
    texture.needsUpdate = true;
  };

  paint();

  // Stream character portraits in parallel without blocking opening frame 0.
  shown.forEach((member, idx) => {
    if (!member.avatarUrls.length) return;
    void loadImageWithFallbacks(ownerDoc, ownerWin, member.avatarUrls).then(img => {
      if (!img || isAborted()) return;
      images[idx] = img;
      paint();
    });
  });

  return {
    texture,
    aspect: canvas.width / canvas.height,
    heightPx: canvas.height,
    followed: followedNames.length > 0,
  };
}

/* ---------- shaders ---------- */

const mapVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const pieceVertex = /* glsl */ `
  uniform vec2 uUvMin;
  uniform vec2 uUvMax;
  varying vec2 vUv;
  void main() {
    vUv = mix(uUvMin, uUvMax, uv);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const mapFragment = /* glsl */ `
  uniform sampler2D uBlueprint;
  uniform sampler2D uColorMap;
  uniform sampler2D uIdMap;
  uniform float uHasColor;
  uniform float uPeriodMode;
  uniform vec2 uAnchor;
  uniform float uAspect;
  uniform float uScan;
  uniform float uFill;
  uniform float uSweep;
  uniform float uSweepA;
  uniform float uLines;
  uniform float uGrid;
  uniform float uSettle;
  uniform vec3 uScanColor;
  uniform vec3 uNavy;
  uniform vec2 uTexel;
  #ifdef PIECE
    uniform float uId;
    uniform float uLift;
  #else
    uniform float uLifts[${MAX_BUILDINGS + 1}];
  #endif
  varying vec2 vUv;

  const float TAU = 6.2831853;

  float idAt(vec2 uv) {
    float r = texture2D(uIdMap, uv).r * 255.0;
    float k = floor(r / ${ID_STEP}.0 + 0.5);
    return abs(r - k * ${ID_STEP}.0) < 1.5 ? k : 0.0;
  }

  vec3 gradePeriod(vec3 linCol) {
    if (uPeriodMode < 0.5) return linCol;
    vec3 srgb = pow(max(linCol, vec3(0.0)), vec3(1.0 / 2.2));
    float luma = dot(srgb, vec3(0.2126, 0.7152, 0.0722));
    if (uPeriodMode < 1.5) {
      // afterSchool: saturate(1.1) contrast(1.04) brightness(0.98) + subtle sunset warmth
      srgb = mix(vec3(luma), srgb, 1.1);
      srgb = (srgb - 0.5) * 1.04 + 0.5;
      srgb *= vec3(1.01, 0.96, 0.92);
    } else {
      // home: brightness(0.56) saturate(0.84) contrast(1.14) + cool night shift
      srgb = mix(vec3(luma), srgb, 0.84);
      srgb = (srgb - 0.5) * 1.14 + 0.5;
      srgb *= vec3(0.50, 0.55, 0.65);
    }
    return pow(clamp(srgb, 0.0, 1.0), vec3(2.2));
  }

  void main() {
    #ifdef PIECE
      if (abs(idAt(vUv) - uId) > 0.5) discard;
    #else
      float k = idAt(vUv);
      float lift = k > 0.5 ? uLifts[int(k)] : 0.0;
    #endif

    vec2 p = (vUv - uAnchor) * vec2(uAspect, 1.0);
    float d = length(p);

    vec3 col = uNavy * mix(1.25, 0.7, smoothstep(0.0, 1.4, d));
    vec2 cell = abs(fract(vUv * vec2(uAspect, 1.0) * 24.0) - 0.5);
    float grid = smoothstep(0.03, 0.0, min(cell.x, cell.y));
    col += uScanColor * grid * 0.05 * uGrid;

    float revealed = smoothstep(uScan + 0.002, uScan - 0.03, d);
    float front = smoothstep(0.018, 0.0, abs(d - uScan)) * step(0.001, uScan);
    float ang = atan(p.y, p.x);
    float lag = mod(uSweep - ang, TAU);
    float wedge = exp(-lag * 2.4) * uSweepA * revealed;

    float line = texture2D(uBlueprint, vUv).a;
    vec3 lineCol = uScanColor * line * revealed * (0.9 + wedge * 1.8);
    col += uScanColor * 0.07 * wedge;
    col += lineCol * 0.85;
    col += uScanColor * front * (0.9 + 0.8 * line);

    float filled = smoothstep(uFill + 0.002, uFill - 0.07, d) * uHasColor;
    float fillFront = smoothstep(0.016, 0.0, abs(d - uFill)) * uHasColor * step(0.001, uFill);
    vec3 mapCol = gradePeriod(texture2D(uColorMap, vUv).rgb);
    vec3 filledCol = mapCol + uScanColor * line * 0.52 * uLines;
    col = mix(col, filledCol, filled);
    // Keep the coloring wave luminous without clipping the central plaza white.
    col += vec3(0.58, 0.94, 1.0) * fillFront * 0.44 * (1.0 - uSettle);

    #ifdef PIECE
      float edge = 0.0;
      edge = max(edge, step(0.5, abs(idAt(vUv + vec2(uTexel.x * 2.5, 0.0)) - uId)));
      edge = max(edge, step(0.5, abs(idAt(vUv - vec2(uTexel.x * 2.5, 0.0)) - uId)));
      edge = max(edge, step(0.5, abs(idAt(vUv + vec2(0.0, uTexel.y * 2.5)) - uId)));
      edge = max(edge, step(0.5, abs(idAt(vUv - vec2(0.0, uTexel.y * 2.5)) - uId)));
      col += uScanColor * (edge * 1.25 + 0.06) * uLift;
      gl_FragColor = vec4(col, 1.0);
    #else
      col *= 1.0 - 0.62 * lift;
      float border = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
      float alpha = mix(smoothstep(0.0, 0.05, border), 1.0, uSettle);
      gl_FragColor = vec4(col, alpha);
    #endif
  }
`;

const groundVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vP = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const groundFragment = /* glsl */ `
  uniform vec3 uNavy;
  uniform vec3 uSeaColor;
  uniform vec3 uScanColor;
  uniform float uGrid;
  uniform float uSettle;
  varying vec2 vP;
  void main() {
    vec2 cell = abs(fract(vP * 1.4) - 0.5);
    float grid = smoothstep(0.025, 0.0, min(cell.x, cell.y));
    float fade = smoothstep(26.0, 4.0, length(vP));
    vec3 base = mix(uNavy * 0.55, uSeaColor, uSettle);
    gl_FragColor = vec4(base + uScanColor * grid * 0.06 * fade * uGrid, 1.0);
  }
`;

const blipVertex = /* glsl */ `
  attribute float aDist;
  uniform float uScan;
  uniform float uFill;
  uniform float uSettle;
  uniform float uPixel;
  varying float vI;
  void main() {
    float since = uScan - aDist;
    float flash = exp(-max(since, 0.0) * 9.0);
    float afterFill = smoothstep(0.0, 0.15, uFill - aDist);
    vI = step(0.0, since) * (0.35 + flash) * (1.0 - afterFill * 0.65) * (1.0 - uSettle);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * (1.0 + flash * 1.6) * (18.0 / -mv.z);
  }
`;

const blipFragment = /* glsl */ `
  uniform vec3 uScanColor;
  varying float vI;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = (smoothstep(0.07, 0.0, abs(r - 0.36)) * 0.9 + smoothstep(0.14, 0.06, r)) * vI;
    gl_FragColor = vec4(uScanColor * 2.1 * a, a);
  }
`;

const markerFragment = /* glsl */ `
  uniform vec3 uScanColor;
  uniform float uTime;
  uniform float uMarker;
  uniform float uPing;
  varying vec2 vUv;
  void main() {
    float r = length(vUv - 0.5) * 2.0;
    float core = smoothstep(0.032, 0.02, r);
    float halo = smoothstep(0.075, 0.025, r) * 0.28;
    float pulse = fract(uTime * 0.9);
    float rings = smoothstep(0.008, 0.0, abs(r - 0.03 - pulse * 0.13)) * (1.0 - pulse);
    float ping = smoothstep(0.03, 0.0, abs(r - uPing)) * (1.0 - uPing) * step(0.001, uPing);
    float a = (core + halo + rings * 0.78) * uMarker + ping;
    vec3 col = mix(uScanColor * 1.4, vec3(1.35), core);
    gl_FragColor = vec4(col * a, a);
  }
`;

function createFinishShader(rt: Intro3DRuntime) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      uOpen: { value: 0 },
      uOrigin: { value: new rt.Vector2(0.9, 0.9) },
      uAspect: { value: 1.6 },
      uVignette: { value: 1 },
      uCA: { value: 0 },
      uRim: { value: new rt.Color(SCAN_HEX).multiplyScalar(2.2) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uOpen, uAspect, uVignette, uCA;
      uniform vec2 uOrigin;
      uniform vec3 uRim;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        vec2 off = c * uCA * 0.01;
        vec3 col = vec3(
          texture2D(tDiffuse, vUv + off).r,
          texture2D(tDiffuse, vUv).g,
          texture2D(tDiffuse, vUv - off).b
        );
        col *= mix(1.0, smoothstep(0.95, 0.25, length(c * vec2(1.0, 1.15))) * 0.55 + 0.45, uVignette);
        float d = length((vUv - uOrigin) * vec2(uAspect, 1.0));
        float a = smoothstep(uOpen + 0.004, uOpen - 0.004, d);
        float rim = smoothstep(0.012, 0.0, abs(d - uOpen)) * step(0.001, uOpen) * step(uOpen, 2.5);
        col += uRim * rim;
        a = max(a, rim);
        gl_FragColor = vec4(col * a, a);
      }
    `,
  };
}

function periodSeaHex(period: CampusSchedulePeriod | undefined) {
  if (period === 'afterSchool') return '#5c4b86';
  if (period === 'home') return '#07184c';
  return '#0eaaf9';
}

function initialState() {
  return {
    open: 0,
    ca: 0.8,
    marker: 0,
    ping: 0,
    scan: 0,
    sweep: 0,
    sweepA: 0,
    fill: 0,
    cam: 0,
    lines: 1,
    grid: 1,
    settle: 0,
    vignette: 1,
    overlayAlpha: 1,
  };
}

export async function createMapIntro3D(host: HTMLElement, options: MapIntro3DOptions): Promise<MapIntro3DHandle> {
  const rt = await loadMapIntro3DRuntime();
  if (!host.isConnected) {
    throw new Error('Map intro host detached while loading 3D runtime');
  }

  const ownerDoc = host.ownerDocument;
  const ownerWin = (ownerDoc.defaultView ?? window) as Window & typeof globalThis;
  const TAN = Math.tan(rt.MathUtils.degToRad(FOV / 2));
  const pxToUv = (px: readonly [number, number]) => new rt.Vector2(px[0] / MAP_PX[0], 1 - px[1] / MAP_PX[1]);
  const uvToWorld = (uv: { x: number; y: number }) => new rt.Vector3((uv.x - 0.5) * MAP_W, (uv.y - 0.5) * MAP_H, 0);

  const origin: readonly [number, number] = options.origin ?? [0.9, 0.1];
  const anchorPx: readonly [number, number] = options.anchorPx ?? [835, 477];
  const placeName = options.placeName?.trim() || '中心广场';
  const landmarksPx = options.landmarksPx ?? [];
  const peopleGroups = options.peopleGroups ?? [];
  let currentPeriod: CampusSchedulePeriod = options.period ?? 'daytime';

  const canvas = ownerDoc.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;will-change:opacity;';
  const renderer = new rt.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);

  const disposables: Array<{ dispose?: () => void }> = [];
  const keep = <T extends { dispose?: () => void }>(item: T, ...rest: Array<{ dispose?: () => void }>): T => {
    disposables.push(item, ...rest);
    return item;
  };

  let aborted = false;
  let blueprintImage: HTMLImageElement | null = null;
  try {
    [blueprintImage] = await Promise.all([
      loadImageElement(ownerDoc, ownerWin, options.blueprintUrl, IMAGE_LOAD_TIMEOUT_MS),
      waitFontsBounded(ownerDoc, ownerWin),
    ]);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }

  if (!blueprintImage || !host.isConnected) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error(!blueprintImage ? 'Failed to load campus blueprint texture' : 'Map intro host detached');
  }

  const blueprintTexture = keep(imageToTexture(rt, blueprintImage));
  const index = buildBuildingIndex(rt, ownerDoc, ownerWin, options.contours);
  keep(index.texture);

  const cards = peopleGroups.map(group => createPeopleCard(rt, ownerDoc, ownerWin, group, () => aborted));
  cards.forEach(card => keep(card.texture));

  host.appendChild(renderer.domElement);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

  const scene = new rt.Scene();
  scene.background = new rt.Color(NAVY_HEX).multiplyScalar(0.5);
  const camera = new rt.PerspectiveCamera(FOV, 1, 0.05, 400);

  const composer = new rt.EffectComposer(renderer);
  composer.addPass(new rt.RenderPass(scene, camera));
  const bloomPass = new rt.UnrealBloomPass(new rt.Vector2(256, 256), 0.72, 0.48, 1.0);
  composer.addPass(bloomPass);
  const finishPass = new rt.ShaderPass(createFinishShader(rt));
  composer.addPass(finishPass);
  composer.addPass(new rt.OutputPass());

  const anchorUv = pxToUv(anchorPx);
  const anchorWorld = uvToWorld(anchorUv);
  const distanceTo = (uv: { x: number; y: number }) => Math.hypot((uv.x - anchorUv.x) * MAP_ASPECT, uv.y - anchorUv.y);
  const maxDist = Math.max(...[
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ].map(([x, y]) => distanceTo({ x, y }))) + 0.08;

  /* ground */
  const groundMaterial = keep(
    new rt.ShaderMaterial({
      vertexShader: groundVertex,
      fragmentShader: groundFragment,
      uniforms: {
        uNavy: { value: new rt.Color(NAVY_HEX) },
        uSeaColor: { value: new rt.Color(periodSeaHex(currentPeriod)) },
        uScanColor: { value: new rt.Color(SCAN_HEX) },
        uGrid: { value: 1 },
        uSettle: { value: 0 },
      },
    }),
  );
  const ground = new rt.Mesh(keep(new rt.PlaneGeometry(140, 140)), groundMaterial);
  ground.position.z = -0.02;
  scene.add(ground);

  /* map base */
  const shared = {
    uBlueprint: { value: blueprintTexture },
    uColorMap: { value: blueprintTexture as any },
    uIdMap: { value: index.texture },
    uHasColor: { value: 0 },
    uPeriodMode: { value: periodToMode(currentPeriod) },
    uAnchor: { value: anchorUv },
    uAspect: { value: MAP_ASPECT },
    uScan: { value: 0 },
    uFill: { value: 0 },
    uSweep: { value: 0 },
    uSweepA: { value: 0 },
    uLines: { value: 1 },
    uGrid: { value: 1 },
    uSettle: { value: 0 },
    uScanColor: { value: new rt.Color(SCAN_HEX) },
    uNavy: { value: new rt.Color(NAVY_HEX) },
    uTexel: { value: new rt.Vector2(1 / MAP_PX[0], 1 / MAP_PX[1]) },
  };
  const lifts = new Array<number>(MAX_BUILDINGS + 1).fill(0);
  const mapMesh = new rt.Mesh(
    keep(new rt.PlaneGeometry(MAP_W, MAP_H)),
    keep(
      new rt.ShaderMaterial({
        vertexShader: mapVertex,
        fragmentShader: mapFragment,
        uniforms: { ...shared, uLifts: { value: lifts } },
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  mapMesh.renderOrder = 0;
  scene.add(mapMesh);

  /* rising buildings */
  const unitPlane = keep(new rt.PlaneGeometry(1, 1));
  const pieces = index.buildings.map(building => {
    const material = keep(
      new rt.ShaderMaterial({
        vertexShader: pieceVertex,
        fragmentShader: mapFragment,
        defines: { PIECE: '' },
        uniforms: {
          ...shared,
          uId: { value: building.id },
          uLift: { value: 0 },
          uUvMin: { value: building.uvMin },
          uUvMax: { value: building.uvMax },
        },
      }),
    );
    const mesh = new rt.Mesh(unitPlane, material);
    const a = uvToWorld(building.uvMin);
    const b = uvToWorld(building.uvMax);
    mesh.scale.set(b.x - a.x, b.y - a.y, 1);
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
    mesh.renderOrder = 1;
    scene.add(mesh);
    return { mesh, material, id: building.id, dist: distanceTo(building.centroid) };
  });

  /* blips */
  const blipPositions: number[] = [];
  const blipDistances: number[] = [];
  for (const px of [...landmarksPx, ...peopleGroups.map(g => g.anchorPx)]) {
    const uv = pxToUv(px);
    const w = uvToWorld(uv);
    blipPositions.push(w.x, w.y, 0.02);
    blipDistances.push(distanceTo(uv));
  }
  const blipGeo = keep(new rt.BufferGeometry());
  blipGeo.setAttribute('position', new rt.Float32BufferAttribute(blipPositions, 3));
  blipGeo.setAttribute('aDist', new rt.Float32BufferAttribute(blipDistances, 1));
  const blipMaterial = keep(
    new rt.ShaderMaterial({
      vertexShader: blipVertex,
      fragmentShader: blipFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      blending: rt.AdditiveBlending,
      uniforms: {
        uScan: { value: 0 },
        uFill: { value: 0 },
        uSettle: { value: 0 },
        uPixel: { value: 10 },
        uScanColor: { value: new rt.Color(SCAN_HEX) },
      },
    }),
  );
  const blips = new rt.Points(blipGeo, blipMaterial);
  blips.frustumCulled = false;
  blips.renderOrder = 5;
  scene.add(blips);

  /* player marker */
  const markerMaterial = keep(
    new rt.ShaderMaterial({
      vertexShader: mapVertex,
      fragmentShader: markerFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      blending: rt.AdditiveBlending,
      uniforms: {
        uScanColor: { value: new rt.Color(SCAN_HEX) },
        uTime: { value: 0 },
        uMarker: { value: 0 },
        uPing: { value: 0 },
      },
    }),
  );
  const marker = new rt.Mesh(unitPlane, markerMaterial);
  marker.scale.setScalar(MAP_H * 0.9);
  marker.position.copy(anchorWorld).setZ(0.03);
  marker.renderOrder = 6;
  scene.add(marker);

  /* player label billboard (uses Mesh + camera quaternion, compatible with shared runtime) */
  const labelTex = keep(labelTexture(rt, ownerDoc, '当前位置', placeName));
  const labelMaterial = keep(
    new rt.MeshBasicMaterial({
      map: labelTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: rt.NormalBlending,
    }),
  );
  const label = new rt.Mesh(unitPlane, labelMaterial);
  label.renderOrder = 8;
  scene.add(label);

  /* people contacts (billboard Mesh + LineSegments stem) */
  const contacts = peopleGroups.map((group, i) => {
    const uv = pxToUv(group.anchorPx);
    const card = cards[i];
    const material = keep(
      new rt.MeshBasicMaterial({
        map: card.texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: rt.NormalBlending,
      }),
    );
    const mesh = new rt.Mesh(unitPlane, material);
    mesh.renderOrder = card.followed ? 10 : 9;
    const stemMaterial = keep(
      new rt.LineBasicMaterial({
        color: new rt.Color(card.followed ? FOLLOW_HEX : SCAN_HEX).multiplyScalar(1.8),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: rt.AdditiveBlending,
      }),
    );
    const stemGeo = keep(new rt.BufferGeometry());
    stemGeo.setAttribute('position', new rt.Float32BufferAttribute([0, 0, 0, 0, 0, 1], 3));
    const stem = new rt.LineSegments(stemGeo, stemMaterial);
    stem.renderOrder = 7;
    stem.frustumCulled = false;
    scene.add(mesh, stem);
    return {
      mesh,
      stem,
      stemGeo,
      material,
      stemMaterial,
      card,
      world: uvToWorld(uv),
      dist: distanceTo(uv),
      phase: i * 1.7,
    };
  });

  /* layout & pixel-exact final alignment with CampusMapDialog board */
  let hostW = 1;
  let hostH = 1;
  let aspect = 1;
  let endDist = 10;
  let endTargetX = 0;
  let endTargetY = 0;

  function syncEndAlignment() {
    const rect = options.getTargetRect?.();
    if (rect && rect.width > 1 && rect.height > 1 && hostW > 1 && hostH > 1) {
      endDist = (MAP_H * hostH) / (2 * TAN * rect.height);
      const worldPerPx = MAP_H / rect.height;
      const targetCenterX = rect.left + rect.width * 0.5;
      const targetCenterY = rect.top + rect.height * 0.5;
      endTargetX = -(targetCenterX - hostW * 0.5) * worldPerPx;
      endTargetY = (targetCenterY - hostH * 0.5) * worldPerPx;
    } else {
      endDist = Math.min(MAP_H, MAP_W / aspect) / (2 * TAN);
      endTargetX = 0;
      endTargetY = 0;
    }
  }

  function resize() {
    hostW = Math.max(1, host.clientWidth);
    hostH = Math.max(1, host.clientHeight);
    aspect = hostW / hostH;
    renderer.setPixelRatio(Math.min(ownerWin.devicePixelRatio || 1, 2));
    renderer.setSize(hostW, hostH, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(hostW, hostH);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    finishPass.uniforms.uAspect.value = aspect;
    syncEndAlignment();
  }

  /* timeline (driven manually via ownerWin RAF for cross-realm reliability) */
  const CAM_HOLD = 0.45;
  const S = initialState();
  const tl = rt.gsap.timeline({ paused: true });
  const add = (vars: Record<string, unknown>, at: number) => tl.to(S, vars, at);
  const openRadius = () => {
    const [ox, oy] = origin;
    return (
      Math.max(
        ...[
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ].map(([x, y]) => Math.hypot((x - ox) * aspect, y - oy)),
      ) + 0.05
    );
  };

  tl.set(S, initialState(), 0);
  add({ open: () => openRadius(), duration: COVER_AT, ease: 'power3.out' }, 0);
  add({ ca: 0, duration: 0.4, ease: 'power2.out' }, 0.05);
  add({ marker: 1, duration: 0.2, ease: 'power2.out' }, 0.08);
  add({ ping: 1, duration: 0.7, ease: 'power2.out' }, 0.12);
  add({ scan: maxDist, duration: 0.84, ease: 'power2.inOut' }, 0.14);
  add({ sweep: Math.PI * 2.2, duration: 1.0, ease: 'none' }, 0.14);
  add({ sweepA: 1, duration: 0.15 }, 0.14);
  add({ cam: CAM_HOLD, duration: 0.9, ease: 'power2.out' }, 0.05);
  add({ fill: maxDist, duration: 0.56, ease: 'power1.inOut' }, WAIT_READY_AT);
  add({ cam: 1, duration: 0.6, ease: 'power3.inOut' }, WAIT_READY_AT);
  add({ sweepA: 0, duration: 0.28 }, 1.04);
  add({ lines: 0, grid: 0, settle: 1, vignette: 0, duration: 0.34, ease: 'power2.inOut' }, 1.32);
  add({ overlayAlpha: 0, duration: END_AT - TEAR_AT, ease: 'power2.inOut' }, TEAR_AT);

  const observer = new (ownerWin.ResizeObserver ?? ResizeObserver)(resize);
  observer.observe(host);
  resize();

  let colorReady = false;
  let ownedColorTexture: { dispose?: () => void } | null = null;
  let playing = false;
  let waiting = false;
  let covered = false;
  let torn = false;
  let completed = false;
  let playhead = 0;
  let idleTime = 0;
  let speedScale = 1;
  let lastTimestamp = 0;
  let frame = 0;
  let colorRequestSeq = 0;

  const setWaiting = (next: boolean) => {
    if (waiting === next) return;
    waiting = next;
    options.onWaitingChange?.(next);
  };

  const triggerCover = () => {
    if (covered) return;
    covered = true;
    options.onCover?.();
  };

  const triggerTear = () => {
    if (torn) return;
    triggerCover();
    torn = true;
    options.onTear?.();
  };

  const triggerComplete = () => {
    if (completed) return;
    triggerTear();
    completed = true;
    playing = false;
    setWaiting(false);
    options.onComplete?.();
  };

  const lerp = rt.MathUtils.lerp;
  const endTargetVec = new rt.Vector3();
  const targetVec = new rt.Vector3();
  const camRight = new rt.Vector3();
  const camUp = new rt.Vector3();
  const cardCenter = new rt.Vector3();
  const tipPos = new rt.Vector3();
  const projVec = new rt.Vector3();

  function update(T: number) {
    syncEndAlignment();
    endTargetVec.set(endTargetX, endTargetY, 0);
    targetVec.copy(anchorWorld).lerp(endTargetVec, S.cam);

    const coverDist = Math.min(MAP_H, MAP_W / aspect) / (2 * TAN);
    const startDist = Math.min(endDist * 0.56, coverDist * 0.52);
    const dist = lerp(startDist, endDist, S.cam);
    const pitch = lerp(0.92, 0, S.cam) + (waiting ? Math.sin(idleTime * 0.45) * 0.03 : 0);
    const yaw = lerp(-0.32, 0, S.cam) + (waiting ? Math.sin(idleTime * 0.6) * 0.06 : 0);

    camera.position.set(
      targetVec.x + Math.sin(pitch) * Math.sin(yaw) * dist,
      targetVec.y - Math.sin(pitch) * Math.cos(yaw) * dist,
      Math.cos(pitch) * dist,
    );
    camera.lookAt(targetVec);
    camera.updateMatrixWorld();

    const m = camera.matrixWorld.elements;
    camRight.set(m[0], m[1], m[2]);
    camUp.set(m[4], m[5], m[6]);

    shared.uScan.value = S.scan;
    shared.uFill.value = S.fill;
    shared.uSweep.value = S.sweep + (waiting ? idleTime * 2.2 : 0);
    shared.uSweepA.value = waiting ? Math.max(S.sweepA, 0.8) : S.sweepA;
    shared.uLines.value = S.lines;
    shared.uGrid.value = S.grid;
    shared.uSettle.value = S.settle;
    groundMaterial.uniforms.uGrid.value = S.grid;
    groundMaterial.uniforms.uSettle.value = S.settle;

    for (const piece of pieces) {
      const up = easeOutBack(clamp01((S.scan - piece.dist) / 0.12));
      const down = smoothstep(0, 0.14, S.fill - piece.dist);
      const lift = Math.max(0, up * (1 - down));
      lifts[piece.id] = Math.min(1, lift);
      piece.material.uniforms.uLift.value = Math.min(1, lift);
      piece.mesh.position.z = lift * LIFT_HEIGHT;
    }

    blipMaterial.uniforms.uScan.value = S.scan;
    blipMaterial.uniforms.uFill.value = S.fill;
    blipMaterial.uniforms.uSettle.value = S.settle;
    blipMaterial.uniforms.uPixel.value = 12 * renderer.getPixelRatio();

    const markerFillFade = 1 - smoothstep(0.06, 0.34, S.fill);
    const markerVis = S.marker * (1 - S.settle) * markerFillFade;
    markerMaterial.uniforms.uTime.value = T;
    markerMaterial.uniforms.uMarker.value = markerVis;
    markerMaterial.uniforms.uPing.value = S.ping;
    marker.visible = markerVis > 0.001 || (S.ping > 0.001 && S.ping < 0.999);

    const unit = dist * TAN;
    const labelW = unit * 0.44;
    const labelH = unit * 0.11;
    label.scale.set(labelW, labelH, 1);
    label.quaternion.copy(camera.quaternion);
    label.position
      .copy(anchorWorld)
      .setZ(0.05)
      .addScaledVector(camRight, 0.56 * labelW)
      .addScaledVector(camUp, -0.75 * labelH);
    labelMaterial.opacity = S.marker * (1 - S.settle);
    label.visible = labelMaterial.opacity > 0.001;

    const cardScaleFactor = aspect < 0.9 ? 0.125 : 0.145;
    for (const contact of contacts) {
      const p = clamp01((S.scan - contact.dist) / 0.09);
      const pop = p > 0 ? easeOutBack(p) : 0;
      const opacity = Math.min(1, p * 3) * (1 - S.settle);
      const cardH = unit * cardScaleFactor * (contact.card.heightPx / 150) * pop;
      const cardW = cardH * contact.card.aspect;
      const stemH = unit * 0.095 * pop + Math.sin(T * 1.6 + contact.phase) * unit * 0.006;

      tipPos.copy(contact.world).setZ(stemH);
      cardCenter.copy(tipPos).addScaledVector(camUp, cardH * 0.5);

      // Keep edge cards readable inside the viewport while the camera is tilted.
      if (pop > 0.01 && opacity > 0.01) {
        projVec.copy(cardCenter).project(camera);
        const depth = Math.max(0.5, cardCenter.distanceTo(camera.position));
        const halfHAtDepth = depth * TAN;
        const halfWAtDepth = halfHAtDepth * aspect;
        const ndcHalfW = (cardW * 0.5) / halfWAtDepth;
        const ndcHalfH = (cardH * 0.5) / halfHAtDepth;
        const marginX = 0.965;
        const marginY = 0.93;
        let shiftNdcX = 0;
        let shiftNdcY = 0;
        if (projVec.x - ndcHalfW < -marginX) shiftNdcX = -marginX + ndcHalfW - projVec.x;
        else if (projVec.x + ndcHalfW > marginX) shiftNdcX = marginX - ndcHalfW - projVec.x;
        if (projVec.y + ndcHalfH > marginY) shiftNdcY = marginY - ndcHalfH - projVec.y;
        else if (projVec.y - ndcHalfH < -marginY) shiftNdcY = -marginY + ndcHalfH - projVec.y;
        if (Math.abs(shiftNdcX) > 1e-4) {
          const dxWorld = shiftNdcX * halfWAtDepth;
          cardCenter.addScaledVector(camRight, dxWorld);
          tipPos.addScaledVector(camRight, dxWorld);
        }
        if (Math.abs(shiftNdcY) > 1e-4) {
          const dyWorld = shiftNdcY * halfHAtDepth;
          cardCenter.addScaledVector(camUp, dyWorld);
          tipPos.addScaledVector(camUp, dyWorld);
        }
      }

      contact.mesh.position.copy(cardCenter);
      contact.mesh.quaternion.copy(camera.quaternion);
      contact.mesh.scale.set(Math.max(1e-4, cardW), Math.max(1e-4, cardH), 1);
      contact.material.opacity = opacity;
      contact.mesh.visible = opacity > 0.001 && pop > 0.001;

      const pos = contact.stemGeo.attributes.position;
      pos.setXYZ(0, contact.world.x, contact.world.y, 0);
      pos.setXYZ(1, tipPos.x, tipPos.y, tipPos.z);
      pos.needsUpdate = true;
      contact.stemMaterial.opacity = opacity;
      contact.stem.visible = contact.mesh.visible;
    }

    bloomPass.strength = 0.7 * (1 - S.settle);
    finishPass.uniforms.uOpen.value = S.open;
    finishPass.uniforms.uOrigin.value.set(origin[0], 1 - origin[1]);
    finishPass.uniforms.uVignette.value = S.vignette;
    finishPass.uniforms.uCA.value = S.ca;
    renderer.domElement.style.opacity = String(clamp01(S.overlayAlpha));
  }

  function render(now: number) {
    if (aborted) return;
    frame = ownerWin.requestAnimationFrame(render);
    const dt = lastTimestamp > 0 ? Math.min((now - lastTimestamp) / 1000, 0.1) : 0;
    lastTimestamp = now;

    if (playing) {
      if (waiting) {
        if (colorReady) {
          setWaiting(false);
        } else {
          idleTime += dt * speedScale;
        }
      }
      if (!waiting) {
        const next = playhead + dt * speedScale;
        if (!colorReady && playhead <= WAIT_READY_AT && next >= WAIT_READY_AT) {
          playhead = WAIT_READY_AT;
          tl.seek(playhead, true);
          triggerCover();
          setWaiting(true);
        } else {
          playhead = Math.min(next, END_AT);
          tl.seek(playhead, true);
          if (playhead >= COVER_AT && !covered) triggerCover();
          if (playhead >= TEAR_AT && !torn) triggerTear();
          if (playhead >= END_AT && !completed) {
            triggerComplete();
            if (aborted) return;
          }
        }
      }
    }

    update(playhead + idleTime);
    composer.render(dt);
  }

  frame = ownerWin.requestAnimationFrame(render);

  return {
    play() {
      playhead = 0;
      idleTime = 0;
      covered = false;
      torn = false;
      completed = false;
      setWaiting(false);
      tl.seek(0, true);
      playing = true;
    },
    async setColorArtwork(source: HTMLImageElement | string | null) {
      const seq = ++colorRequestSeq;
      if (!source) {
        shared.uColorMap.value = blueprintTexture;
        shared.uHasColor.value = 0;
        colorReady = false;
        return;
      }
      const image =
        typeof source === 'string'
          ? await loadImageElement(ownerDoc, ownerWin, source, IMAGE_LOAD_TIMEOUT_MS)
          : source;
      if (aborted || seq !== colorRequestSeq || !image) return;
      const nextTex = imageToTexture(rt, image);
      ownedColorTexture?.dispose?.();
      ownedColorTexture = nextTex;
      shared.uColorMap.value = nextTex;
      shared.uHasColor.value = 1;
      colorReady = true;
      if (waiting) setWaiting(false);
    },
    setPeriod(period: CampusSchedulePeriod) {
      currentPeriod = period;
      shared.uPeriodMode.value = periodToMode(period);
      groundMaterial.uniforms.uSeaColor.value.set(periodSeaHex(period));
    },
    skip() {
      if (completed) return;
      if (!colorReady) {
        if (playhead < WAIT_READY_AT) {
          playhead = WAIT_READY_AT;
          tl.seek(playhead, true);
          triggerCover();
          playing = true;
          setWaiting(true);
        }
        return;
      }
      if (playhead < TEAR_AT) {
        playhead = TEAR_AT;
        tl.seek(playhead, true);
        triggerTear();
        setWaiting(false);
        playing = true;
      } else {
        playhead = END_AT;
        tl.seek(playhead, true);
        triggerComplete();
      }
    },
    seek(seconds: number) {
      playing = false;
      setWaiting(false);
      idleTime = 0;
      playhead = rt.MathUtils.clamp(seconds, 0, END_AT);
      tl.seek(playhead, true);
      if (playhead >= COVER_AT) triggerCover();
      if (playhead >= TEAR_AT) triggerTear();
    },
    setSpeed(value: number) {
      speedScale = Math.max(0.05, value);
    },
    get waiting() {
      return waiting;
    },
    get torn() {
      return torn;
    },
    destroy() {
      if (aborted) return;
      aborted = true;
      ownerWin.cancelAnimationFrame(frame);
      tl.kill();
      observer.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      ownedColorTexture?.dispose?.();
      ownedColorTexture = null;
      disposables.forEach(item => item.dispose?.());
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
