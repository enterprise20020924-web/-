const RUNTIME_COMMIT = '340393cc9f2009d6a0387ca654401d5eea8d477b';
const RUNTIME_PATH = 'llm1/libs/three-0.170.0-intro.js';

export const BATTLE_INTRO_3D_RUNTIME_URLS = [
  `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@${RUNTIME_COMMIT}/${RUNTIME_PATH}`,
  `https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@${RUNTIME_COMMIT}/${RUNTIME_PATH}`,
  `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/${RUNTIME_PATH}`,
] as const;

const PLAYER_HEX = '#36d8ff';
const ENEMY_HEX = '#ff3d64';
const NAVY_HEX = '#0a1f5c';
const FOV = 35;
const FRAME_H = 12;
const SEAM_K = 0.29;
const SEAM_GAP = 0.08;
const DISPLAY_FONT = '"Bahnschrift", "DIN Alternate", "Arial Black", sans-serif';
const CJK_FONT = '"MiSans", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';
const PORTRAIT_LOAD_TIMEOUT_MS = 4500;
const FONT_WAIT_TIMEOUT_MS = 500;

interface BattleIntroRuntime {
  AdditiveBlending: any;
  BufferAttribute: any;
  BufferGeometry: any;
  CanvasTexture: any;
  Color: any;
  DoubleSide: any;
  Float32BufferAttribute: any;
  Group: any;
  InstancedMesh: any;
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
  Object3D: any;
  PerspectiveCamera: any;
  PlaneGeometry: any;
  Points: any;
  RingGeometry: any;
  SRGBColorSpace: any;
  Scene: any;
  ShaderMaterial: any;
  Texture: any;
  Vector2: any;
  Vector3: any;
  WebGLRenderer: any;
  EffectComposer: any;
  RenderPass: any;
  UnrealBloomPass: any;
  ShaderPass: any;
  OutputPass: any;
  gsap: {
    timeline(vars?: Record<string, unknown>): any;
  };
}

export interface BattleIntro3DOptions {
  playerName: string;
  enemyName: string;
  playerPortraits: string[];
  enemyPortraits: string[];
  playerLabel?: string;
  enemyLabel?: string;
  playerFaceY?: number;
  enemyFaceY?: number;
  watermark?: string;
  caption?: string;
  onWaitingChange?: (waiting: boolean) => void;
  onReveal?: () => void;
  onComplete?: () => void;
  onContextLost?: () => void;
}

export interface BattleIntro3DHandle {
  play(): void;
  setReady(value: boolean): void;
  skip(): void;
  seek(seconds: number): void;
  setSpeed(value: number): void;
  readonly waiting: boolean;
  readonly revealed: boolean;
  destroy(): void;
}

interface LoadedPortrait {
  texture: { dispose(): void; colorSpace: unknown; anisotropy: number; needsUpdate: boolean };
  aspect: number;
  isStandee: boolean;
}

let cachedRuntimePromise: Promise<BattleIntroRuntime> | undefined;

export function loadBattleIntro3DRuntime(): Promise<BattleIntroRuntime> {
  if (cachedRuntimePromise) return cachedRuntimePromise;
  cachedRuntimePromise = (async () => {
    let lastError: unknown;
    for (const url of BATTLE_INTRO_3D_RUNTIME_URLS) {
      try {
        const mod = (await import(/* webpackIgnore: true */ url)) as BattleIntroRuntime;
        if (typeof mod?.WebGLRenderer === 'function' && typeof mod?.EffectComposer === 'function' && mod?.gsap) {
          return mod;
        }
        lastError = new Error(`Invalid 3D runtime exports from ${url}`);
      } catch (error) {
        lastError = error;
      }
    }
    cachedRuntimePromise = undefined;
    throw lastError ?? new Error('Failed to load 3D battle intro runtime');
  })();
  return cachedRuntimePromise;
}

function isStandeeUrl(url: string) {
  return /全身立绘|%E5%85%A8%E8%BA%AB%E7%AB%8B%E7%BB%98/i.test(url);
}

function createCanvasTexture(
  rt: BattleIntroRuntime,
  ownerDoc: Document,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const canvas = ownerDoc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const texture = new rt.CanvasTexture(canvas);
  texture.colorSpace = rt.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function overlayMaterial(rt: BattleIntroRuntime, map: unknown, color: unknown = 0xffffff, additive = false) {
  return new rt.MeshBasicMaterial({
    map,
    color,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: additive ? rt.AdditiveBlending : rt.NormalBlending,
  });
}

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
  }
}

/* ---------- procedural textures ---------- */

function glowBarTexture(rt: BattleIntroRuntime, ownerDoc: Document) {
  return createCanvasTexture(rt, ownerDoc, 4, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(120,240,255,0)');
    grad.addColorStop(0.42, 'rgba(120,240,255,0.35)');
    grad.addColorStop(0.49, 'rgba(255,255,255,1)');
    grad.addColorStop(0.51, 'rgba(255,255,255,1)');
    grad.addColorStop(0.58, 'rgba(120,240,255,0.35)');
    grad.addColorStop(1, 'rgba(120,240,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function streakTexture(rt: BattleIntroRuntime, ownerDoc: Document) {
  return createCanvasTexture(rt, ownerDoc, 128, 4, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.8, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function versusTexture(rt: BattleIntroRuntime, ownerDoc: Document) {
  return createCanvasTexture(rt, ownerDoc, 1024, 1024, g => {
    g.translate(512, 512);
    g.save();
    g.rotate(Math.PI / 4);
    g.fillStyle = 'rgba(5,20,64,0.94)';
    g.fillRect(-250, -250, 500, 500);
    g.strokeStyle = '#8ff3ff';
    g.lineWidth = 7;
    g.strokeRect(-250, -250, 500, 500);
    g.strokeStyle = 'rgba(143,243,255,0.35)';
    g.lineWidth = 2;
    g.strokeRect(-285, -285, 570, 570);
    g.restore();
    g.transform(1, 0, -0.14, 1, 0, 0);
    g.font = `italic 900 380px ${DISPLAY_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const draw = (dx: number, dy: number, color: string) => {
      g.fillStyle = color;
      g.fillText('V', -105 + dx, 10 + dy);
      g.fillText('S', 115 + dx, 10 + dy);
    };
    draw(16, 16, ENEMY_HEX);
    draw(-12, -10, PLAYER_HEX);
    draw(0, 0, '#ffffff');
  });
}

function reticleTexture(rt: BattleIntroRuntime, ownerDoc: Document) {
  return createCanvasTexture(rt, ownerDoc, 512, 512, g => {
    g.translate(256, 256);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    g.setLineDash([70, 16, 6, 16]);
    g.beginPath();
    g.arc(0, 0, 200, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(0, 0, 168, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 5;
    for (let i = 0; i < 4; i += 1) {
      g.save();
      g.rotate((i * Math.PI) / 2);
      g.beginPath();
      g.moveTo(0, -238);
      g.lineTo(0, -212);
      g.moveTo(-8, -150);
      g.lineTo(0, -136);
      g.lineTo(8, -150);
      g.stroke();
      g.restore();
    }
  });
}

function nameTexture(
  rt: BattleIntroRuntime,
  ownerDoc: Document,
  label: string,
  name: string,
  color: string,
  alignRight: boolean,
) {
  return createCanvasTexture(rt, ownerDoc, 1600, 360, (g, w) => {
    const x = alignRight ? w - 20 : 20;
    g.textAlign = alignRight ? 'right' : 'left';
    g.textBaseline = 'alphabetic';
    g.font = `700 40px ${DISPLAY_FONT}`;
    setLetterSpacing(g, '12px');
    g.fillStyle = color;
    const labelWidth = g.measureText(label).width;
    g.fillText(label, alignRight ? x - 84 : x + 84, 80);
    g.fillRect(alignRight ? x - 62 : x, 64, 62, 7);
    setLetterSpacing(g, '0px');
    let size = 150;
    g.font = `900 ${size}px ${CJK_FONT}`;
    while (g.measureText(name).width > 1540 && size > 70) {
      size -= 6;
      g.font = `900 ${size}px ${CJK_FONT}`;
    }
    g.fillStyle = 'rgba(2,10,34,0.65)';
    g.fillText(name, x + 6, 262);
    g.fillStyle = '#ffffff';
    g.fillText(name, x, 254);
    g.fillStyle = color;
    g.fillRect(alignRight ? x - Math.min(labelWidth + 84, 1500) : x, 300, Math.min(labelWidth + 84, 1500), 3);
  });
}

function wordTexture(rt: BattleIntroRuntime, ownerDoc: Document, word: string, fill: string, echo: string) {
  return createCanvasTexture(rt, ownerDoc, 2400, 600, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.transform(1, 0, -0.18, 1, 0, 0);
    g.font = `italic 900 470px ${DISPLAY_FONT}`;
    setLetterSpacing(g, '-18px');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 4;
    g.strokeStyle = echo;
    g.globalAlpha = 0.18;
    g.strokeText(word, -70, 60);
    g.globalAlpha = 0.4;
    g.strokeText(word, -30, 26);
    g.globalAlpha = 1;
    g.fillStyle = '#021a48';
    g.fillText(word, 14, 20);
    g.fillStyle = fill;
    g.fillText(word, 0, 0);
  });
}

function captionTexture(rt: BattleIntroRuntime, ownerDoc: Document, text: string) {
  return createCanvasTexture(rt, ownerDoc, 1024, 128, (g, w, h) => {
    g.font = `600 56px ${CJK_FONT}`;
    setLetterSpacing(g, '30px');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#b8f3ff';
    g.fillText(text, w / 2 + 15, h / 2);
    const half = g.measureText(text).width / 2 + 40;
    g.fillRect(w / 2 - half - 120, h / 2 - 1, 120, 2);
    g.fillRect(w / 2 + half, h / 2 - 1, 120, 2);
  });
}

function bandTexture(rt: BattleIntroRuntime, ownerDoc: Document) {
  return createCanvasTexture(rt, ownerDoc, 4, 256, (g, w, h) => {
    g.fillStyle = 'rgba(4,22,66,0.93)';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5fe6ff';
    g.fillRect(0, 6, w, 3);
    g.fillRect(0, h - 9, w, 3);
    g.fillStyle = 'rgba(95,230,255,0.35)';
    g.fillRect(0, 16, w, 1);
    g.fillRect(0, h - 17, w, 1);
  });
}

function watermarkTexture(rt: BattleIntroRuntime, ownerDoc: Document, text: string) {
  return createCanvasTexture(rt, ownerDoc, 2048, 360, (g, _w, h) => {
    g.font = `italic 900 300px ${DISPLAY_FONT}`;
    setLetterSpacing(g, '-14px');
    g.textBaseline = 'middle';
    g.lineWidth = 3;
    g.strokeStyle = '#9fe9ff';
    g.strokeText(text, 20, h / 2);
  });
}

/* ---------- shaders ---------- */

const panelVertex = /* glsl */ `
  uniform vec2 uSize;
  varying vec2 vUv;
  varying vec2 vLocal;
  void main() {
    vUv = uv;
    vLocal = (uv - 0.5) * uSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const panelFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec2 uSize;
  uniform float uImgAspect;
  uniform vec2 uFocus;
  uniform float uHeadroom;
  uniform float uImageScale;
  uniform float uReveal;
  uniform float uTime;
  uniform float uFlash;
  uniform float uZoom;
  uniform float uSide;
  uniform float uSeamX;
  uniform float uSeamK;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec2 vLocal;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    float seam = uSeamX + uSeamK * vLocal.y;
    float inside = (seam - vLocal.x) * uSide;
    if (inside < 0.0) discard;

    float pa = uSize.x / uSize.y;
    vec2 s = vec2(1.0);
    if (uImgAspect > pa) s.x = pa / uImgAspect; else s.y = uImgAspect / pa;
    s *= uImageScale;

    float across = uSide > 0.0 ? vUv.x : 1.0 - vUv.x;
    float sweep = across * 0.78 + (1.0 - vUv.y) * 0.22;
    float d = sweep - (uReveal * 1.3 - 0.15);
    float band = smoothstep(0.16, 0.0, abs(d));

    vec2 uv = vUv;
    float row = floor(vUv.y * 90.0);
    uv.x += (hash(row + floor(uTime * 24.0)) - 0.5) * 0.06 * band;

    vec2 base = (1.0 - s) * vec2(uFocus.x, 1.0 - uFocus.y);
    if (uHeadroom > 0.0) base.y = 1.0 - s.y * (1.0 - uHeadroom);
    vec2 center = base + s * 0.5;
    vec2 uvI = ((uv * s + base) - center) / uZoom + center;

    vec3 backdrop = mix(vec3(0.025, 0.08, 0.22), uColor * 0.34, clamp(vUv.y * 0.9, 0.0, 1.0));
    vec3 img = backdrop;
    if (uHasMap > 0.5) {
      vec4 sampled = texture2D(uMap, clamp(uvI, vec2(0.0), vec2(1.0)));
      float inBounds = step(0.0, uvI.x) * step(uvI.x, 1.0) * step(0.0, uvI.y) * step(uvI.y, 1.0);
      img = mix(backdrop, sampled.rgb, sampled.a * inBounds);
    }

    float hatch = step(0.5, fract((vLocal.x * 0.55 + vLocal.y * 0.32) * 2.6));
    vec3 slab = mix(uColor * 0.26, uColor * 0.4, hatch);
    float scan = 0.62 + 0.38 * step(0.5, fract(vUv.y * 240.0));
    float shown = smoothstep(0.02, -0.02, d);
    vec3 holo = mix(slab, img * uColor * 1.7, band) * scan;
    vec3 col = mix(holo, img, shown);

    col += uColor * 3.2 * smoothstep(0.012, 0.0, abs(d));
    col *= mix(0.3, 1.0, smoothstep(0.04, 0.42, vUv.y));
    col += uColor * 2.6 * smoothstep(0.07, 0.0, inside);
    col = mix(col, vec3(1.0), uFlash);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const backgroundVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vP = world.xy;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const backgroundFragment = /* glsl */ `
  uniform float uTime;
  uniform float uSplit;
  uniform float uK;
  uniform vec3 uNavy;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vP;
  void main() {
    vec2 p = vP;
    float r = length(p * vec2(0.55, 1.0));
    vec3 col = mix(uNavy * 1.5, uNavy * 0.35, smoothstep(0.0, 13.0, r));
    float side = p.x - uK * p.y;
    vec3 tint = side < 0.0 ? uA : uB;
    col += tint * 0.12 * uSplit * smoothstep(14.0, 0.0, abs(side));
    float stripe = fract((p.x * 0.5 + p.y * 0.9) * 0.32 - uTime * 0.55);
    col += tint * 0.07 * uSplit * smoothstep(0.035, 0.0, abs(stripe - 0.5));
    vec2 grid = abs(fract(p * 0.5) - 0.5);
    col += vec3(0.22, 0.55, 1.0) * 0.035 * smoothstep(0.025, 0.0, min(grid.x, grid.y));
    gl_FragColor = vec4(col, 1.0);
  }
`;

const sparkVertex = /* glsl */ `
  attribute vec3 aDir;
  attribute float aSpeed;
  attribute vec3 aColor;
  uniform float uBurst;
  uniform float uPixel;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float b = clamp(uBurst, 0.0, 1.0);
    float dist = (1.0 - pow(1.0 - b, 3.0)) * aSpeed;
    vec3 p = aDir * dist;
    p.y -= b * b * 1.2;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * (1.0 - b * 0.6) * (24.0 / -mv.z);
    vColor = aColor;
    vAlpha = (1.0 - b) * step(0.001, b);
  }
`;

const sparkFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.0, length(c)) * vAlpha;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

const shardVertex = /* glsl */ `
  attribute vec3 aCenter;
  attribute vec3 aRand;
  attribute float aDelay;
  uniform float uT;
  varying vec2 vUv;
  varying float vT;
  varying float vR;
  mat3 rotAxis(vec3 axis, float a) {
    axis = normalize(axis);
    float s = sin(a), c = cos(a), oc = 1.0 - c;
    return mat3(
      oc * axis.x * axis.x + c, oc * axis.x * axis.y + axis.z * s, oc * axis.z * axis.x - axis.y * s,
      oc * axis.x * axis.y - axis.z * s, oc * axis.y * axis.y + c, oc * axis.y * axis.z + axis.x * s,
      oc * axis.z * axis.x + axis.y * s, oc * axis.y * axis.z - axis.x * s, oc * axis.z * axis.z + c
    );
  }
  void main() {
    float t = clamp((uT - aDelay) / (1.0 - aDelay), 0.0, 1.0);
    vT = t;
    vR = aRand.x;
    vUv = uv;
    vec2 dir = normalize(aCenter.xy + vec2(1e-4, 0.0));
    float radial = (1.0 - pow(1.0 - t, 3.0)) * (0.5 + aRand.x * 1.4) + t * t * 2.5;
    float toward = t * t * (5.0 + aRand.y * 6.0) + t * 1.4;
    vec3 axis = vec3(aRand.y - 0.5, aRand.z - 0.5, 0.35);
    vec3 p = rotAxis(axis, t * (2.0 + aRand.z * 5.0)) * position;
    p += aCenter + vec3(dir * radial, toward);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const shardFragment = /* glsl */ `
  uniform sampler2D tMap;
  uniform float uFlash;
  varying vec2 vUv;
  varying float vT;
  varying float vR;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb;
    c *= mix(1.0, 0.82 + 0.4 * vR, smoothstep(0.0, 0.12, vT));
    c = mix(c, vec3(1.0), uFlash);
    float a = 1.0 - smoothstep(0.5, 1.0, vT);
    gl_FragColor = vec4(c * a, a);
  }
`;

function createFinishShader(rt: BattleIntroRuntime) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      uCA: { value: 0 },
      uShock: { value: 0 },
      uShockS: { value: 0 },
      uZoom: { value: 0 },
      uFlash: { value: 0 },
      uFade: { value: 0 },
      uAspect: { value: 1.6 },
      uCenter: { value: new rt.Vector2(0.5, 0.52) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uCA, uShock, uShockS, uZoom, uFlash, uFade, uAspect;
      uniform vec2 uCenter;
      varying vec2 vUv;
      vec3 samp(vec2 uv, vec2 dir) {
        float r = texture2D(tDiffuse, uv + dir * uCA * 0.012).r;
        float g = texture2D(tDiffuse, uv).g;
        float b = texture2D(tDiffuse, uv - dir * uCA * 0.012).b;
        return vec3(r, g, b);
      }
      void main() {
        vec2 uv = vUv;
        vec2 d = uv - uCenter;
        float dist = length(d * vec2(uAspect, 1.0));
        vec2 dir = dist > 1e-4 ? d / dist : vec2(0.0);
        float band = smoothstep(0.1, 0.0, abs(dist - uShock));
        uv -= dir * band * uShockS * 0.035;
        vec3 col = vec3(0.0);
        if (uZoom > 0.001) {
          for (int i = 0; i < 10; i++) {
            float s = 1.0 - uZoom * 0.12 * float(i) / 9.0;
            col += samp(vec2(0.5) + (uv - vec2(0.5)) * s, dir);
          }
          col /= 10.0;
        } else {
          col = samp(uv, dir);
        }
        col += band * uShockS * vec3(0.25, 0.6, 0.85);
        col *= mix(0.5, 1.0, smoothstep(1.3, 0.35, dist));
        col = mix(col, vec3(1.0), uFlash * uFlash);
        col *= uFade;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
}

/* ---------- image loading via host iframe cache ---------- */

function loadSinglePortrait(
  rt: BattleIntroRuntime,
  ownerDoc: Document,
  ownerWin: Window,
  url: string,
): Promise<LoadedPortrait | null> {
  return new Promise(resolve => {
    const img = ownerDoc.createElement('img');
    let settled = false;
    const finish = (value: LoadedPortrait | null) => {
      if (settled) return;
      settled = true;
      ownerWin.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(value);
    };
    const timer = ownerWin.setTimeout(() => finish(null), PORTRAIT_LOAD_TIMEOUT_MS);
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        finish(null);
        return;
      }
      const texture = new rt.Texture(img);
      texture.colorSpace = rt.SRGBColorSpace;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
      finish({
        texture,
        aspect: img.naturalWidth / img.naturalHeight,
        isStandee: isStandeeUrl(url),
      });
    };
    img.onerror = () => finish(null);
    img.src = url;
  });
}

async function loadPortraitWithFallbacks(
  rt: BattleIntroRuntime,
  ownerDoc: Document,
  ownerWin: Window,
  urls: string[],
): Promise<LoadedPortrait | null> {
  const unique = [...new Set(urls.map(u => u.trim()).filter(Boolean))];
  for (const url of unique) {
    const loaded = await loadSinglePortrait(rt, ownerDoc, ownerWin, url);
    if (loaded) return loaded;
  }
  return null;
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

function initialState() {
  return {
    fade: 0,
    tear: 0,
    tearA: 0,
    push: 2.5,
    roll: -0.12,
    pIn: 0,
    pRev: 0,
    zoomP: 1.14,
    nameP: 0,
    eIn: 0,
    eRev: 0,
    zoomE: 1.14,
    nameE: 0,
    camA: 0,
    camWide: 0,
    zoomBlur: 0,
    speed: 0,
    split: 0,
    ret: 0,
    retA: 1,
    vsO: 0,
    vsZ: 14,
    vsPop: 1,
    ring: 0.3,
    ringO: 0,
    burst: 0,
    shock: 0,
    shockS: 0,
    ca: 0,
    flash: 0,
    bloom: 0.7,
    shake: 0,
    idle: 0,
    band: 0,
    wB: 0,
    wS: 0,
    crack: 0,
    shatter: 0,
    sFlash: 0,
  };
}

export async function createBattleIntro3D(host: HTMLElement, options: BattleIntro3DOptions): Promise<BattleIntro3DHandle> {
  const rt = await loadBattleIntro3DRuntime();
  if (!host.isConnected) {
    throw new Error('Battle intro host detached while loading 3D runtime');
  }

  const ownerDoc = host.ownerDocument;
  const ownerWin = (ownerDoc.defaultView ?? window) as Window & typeof globalThis;
  const hdr = (hex: string, k: number) => new rt.Color(hex).multiplyScalar(k);

  const opts = {
    playerLabel: 'CHALLENGER',
    enemyLabel: 'OPPONENT',
    playerFaceY: 0.28,
    enemyFaceY: 0.28,
    watermark: 'BATTLE FUCK',
    caption: '性斗开始',
    ...options,
  };

  const canvas = ownerDoc.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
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
  let playerLoaded: LoadedPortrait | null = null;
  let enemyLoaded: LoadedPortrait | null = null;

  try {
    [playerLoaded, enemyLoaded] = await Promise.all([
      loadPortraitWithFallbacks(rt, ownerDoc, ownerWin, opts.playerPortraits),
      loadPortraitWithFallbacks(rt, ownerDoc, ownerWin, opts.enemyPortraits),
      waitFontsBounded(ownerDoc, ownerWin),
    ]);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }

  if (!host.isConnected) {
    playerLoaded?.texture.dispose();
    enemyLoaded?.texture.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    throw new Error('Battle intro host detached during initialization');
  }

  if (playerLoaded) keep(playerLoaded.texture);
  if (enemyLoaded) keep(enemyLoaded.texture);

  host.appendChild(renderer.domElement);

  const scene = new rt.Scene();
  const camera = new rt.PerspectiveCamera(FOV, 1, 0.1, 200);
  const zWide = FRAME_H / 2 / Math.tan(rt.MathUtils.degToRad(FOV / 2));
  let zClose = 13;

  const shardScene = new rt.Scene();
  const shardCamera = new rt.PerspectiveCamera(FOV, 1, 0.1, 100);
  const shardZ = 10;
  const shardH = 2 * shardZ * Math.tan(rt.MathUtils.degToRad(FOV / 2));
  shardCamera.position.set(0, 0, shardZ);

  const composer = new rt.EffectComposer(renderer);
  composer.addPass(new rt.RenderPass(scene, camera));
  const bloomPass = new rt.UnrealBloomPass(new rt.Vector2(256, 256), 0.7, 0.55, 1.0);
  composer.addPass(bloomPass);
  const finishPass = new rt.ShaderPass(createFinishShader(rt));
  composer.addPass(finishPass);
  composer.addPass(new rt.OutputPass());

  /* background */
  const background = new rt.Mesh(
    keep(new rt.PlaneGeometry(160, 100)),
    keep(
      new rt.ShaderMaterial({
        vertexShader: backgroundVertex,
        fragmentShader: backgroundFragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uSplit: { value: 0 },
          uK: { value: SEAM_K },
          uNavy: { value: new rt.Color(NAVY_HEX) },
          uA: { value: new rt.Color(PLAYER_HEX) },
          uB: { value: new rt.Color(ENEMY_HEX) },
        },
      }),
    ),
  );
  background.position.z = -6;
  background.renderOrder = 0;
  scene.add(background);

  const watermarkTex = keep(watermarkTexture(rt, ownerDoc, opts.watermark));
  const watermark = new rt.Mesh(keep(new rt.PlaneGeometry(1, 1)), keep(overlayMaterial(rt, watermarkTex)));
  watermark.renderOrder = 1;
  scene.add(watermark);

  /* panels */
  const unitPlane = keep(new rt.PlaneGeometry(1, 1));
  function makePanel(loaded: LoadedPortrait | null, side: number, colorHex: string) {
    const focusY = loaded?.isStandee ? 0.1 : 0.2;
    const material = keep(
      new rt.ShaderMaterial({
        vertexShader: panelVertex,
        fragmentShader: panelFragment,
        depthTest: false,
        depthWrite: false,
        side: rt.DoubleSide,
        uniforms: {
          uMap: { value: loaded?.texture ?? null },
          uHasMap: { value: loaded ? 1 : 0 },
          uSize: { value: new rt.Vector2(1, 1) },
          uImgAspect: { value: loaded ? loaded.aspect : 0.7 },
          uFocus: { value: new rt.Vector2(0.5, focusY) },
          uHeadroom: { value: 0 },
          uImageScale: { value: 1 },
          uReveal: { value: 0 },
          uTime: { value: 0 },
          uFlash: { value: 0 },
          uZoom: { value: 1 },
          uSide: { value: side },
          uSeamX: { value: 0 },
          uSeamK: { value: SEAM_K },
          uColor: { value: new rt.Color(colorHex) },
        },
      }),
    );
    const mesh = new rt.Mesh(unitPlane, material);
    mesh.renderOrder = 2;
    scene.add(mesh);
    return mesh;
  }
  const playerPanel = makePanel(playerLoaded, 1, PLAYER_HEX);
  const enemyPanel = makePanel(enemyLoaded, -1, ENEMY_HEX);
  const playerFaceY = playerLoaded?.isStandee ? 0.18 : opts.playerFaceY;
  const enemyFaceY = enemyLoaded?.isStandee ? 0.18 : opts.enemyFaceY;

  /* names */
  const playerNameTex = keep(nameTexture(rt, ownerDoc, opts.playerLabel, opts.playerName, '#8ff3ff', false));
  const enemyNameTex = keep(nameTexture(rt, ownerDoc, opts.enemyLabel, opts.enemyName, '#ffb3c2', true));
  const playerName = new rt.Mesh(unitPlane, keep(overlayMaterial(rt, playerNameTex)));
  const enemyName = new rt.Mesh(unitPlane, keep(overlayMaterial(rt, enemyNameTex)));
  playerName.renderOrder = enemyName.renderOrder = 3;
  scene.add(playerName, enemyName);

  /* reticle */
  const reticle = new rt.Mesh(
    unitPlane,
    keep(overlayMaterial(rt, keep(reticleTexture(rt, ownerDoc)), hdr(ENEMY_HEX, 1.6), true)),
  );
  reticle.renderOrder = 4;
  scene.add(reticle);

  /* speed lines */
  const streakTex = keep(streakTexture(rt, ownerDoc));
  const LINE_COUNT = 90;
  const lineMaterial = keep(overlayMaterial(rt, streakTex, new rt.Color(1.4, 2.0, 2.4), true));
  const lines = new rt.InstancedMesh(unitPlane, lineMaterial, LINE_COUNT);
  lines.renderOrder = 5;
  lines.frustumCulled = false;
  const lineRand = seeded(7);
  const lineData = Array.from({ length: LINE_COUNT }, () => ({
    y: lineRand() * 2 - 1,
    z: lineRand() * 3.5 - 0.5,
    len: 1.5 + lineRand() * 5,
    speed: 16 + lineRand() * 18,
    offset: lineRand(),
    thick: 0.015 + lineRand() * 0.035,
  }));
  scene.add(lines);
  const dummy = new rt.Object3D();

  /* versus */
  const versus = new rt.Mesh(unitPlane, keep(overlayMaterial(rt, keep(versusTexture(rt, ownerDoc)))));
  versus.renderOrder = 6;
  scene.add(versus);

  const ring = new rt.Mesh(
    keep(new rt.RingGeometry(0.97, 1, 128)),
    keep(overlayMaterial(rt, null, hdr('#dffaff', 2.6), true)),
  );
  ring.renderOrder = 7;
  scene.add(ring);

  const SPARKS = 180;
  const sparkGeo = keep(new rt.BufferGeometry());
  const sparkRand = seeded(21);
  const sparkDir = new Float32Array(SPARKS * 3);
  const sparkSpeed = new Float32Array(SPARKS);
  const sparkColor = new Float32Array(SPARKS * 3);
  const sparkPalette = [hdr('#ffffff', 2.4), hdr(PLAYER_HEX, 2.6), hdr(ENEMY_HEX, 2.6)];
  for (let i = 0; i < SPARKS; i += 1) {
    const a = sparkRand() * Math.PI * 2;
    const z = sparkRand() * 0.6 - 0.1;
    sparkDir.set([Math.cos(a), Math.sin(a) * 0.75, z], i * 3);
    sparkSpeed[i] = 2 + sparkRand() * 7;
    const c = sparkPalette[i % 3];
    sparkColor.set([c.r, c.g, c.b], i * 3);
  }
  sparkGeo.setAttribute('position', new rt.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  sparkGeo.setAttribute('aDir', new rt.BufferAttribute(sparkDir, 3));
  sparkGeo.setAttribute('aSpeed', new rt.BufferAttribute(sparkSpeed, 1));
  sparkGeo.setAttribute('aColor', new rt.BufferAttribute(sparkColor, 3));
  const sparkMaterial = keep(
    new rt.ShaderMaterial({
      vertexShader: sparkVertex,
      fragmentShader: sparkFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      blending: rt.AdditiveBlending,
      uniforms: { uBurst: { value: 0 }, uPixel: { value: 6 } },
    }),
  );
  const sparks = new rt.Points(sparkGeo, sparkMaterial);
  sparks.renderOrder = 8;
  sparks.frustumCulled = false;
  scene.add(sparks);

  /* outro group */
  const outro = new rt.Group();
  outro.rotation.z = -0.122;
  scene.add(outro);
  const band = new rt.Mesh(unitPlane, keep(overlayMaterial(rt, keep(bandTexture(rt, ownerDoc)))));
  band.renderOrder = 9;
  const caption = new rt.Mesh(unitPlane, keep(overlayMaterial(rt, keep(captionTexture(rt, ownerDoc, opts.caption)))));
  caption.renderOrder = 10;
  const wordB = new rt.Mesh(
    unitPlane,
    keep(overlayMaterial(rt, keep(wordTexture(rt, ownerDoc, 'BATTLE', '#ffffff', '#92e8ff')))),
  );
  const wordS = new rt.Mesh(
    unitPlane,
    keep(overlayMaterial(rt, keep(wordTexture(rt, ownerDoc, 'START', '#8af1ff', '#e4fbff')))),
  );
  wordB.renderOrder = wordS.renderOrder = 11;
  outro.add(band, caption, wordB, wordS);

  /* tear */
  const tear = new rt.Mesh(
    unitPlane,
    keep(overlayMaterial(rt, keep(glowBarTexture(rt, ownerDoc)), hdr('#bff6ff', 3), true)),
  );
  tear.renderOrder = 12;
  tear.rotation.z = -0.5;
  scene.add(tear);

  /* shards */
  const shardMaterial = keep(
    new rt.ShaderMaterial({
      vertexShader: shardVertex,
      fragmentShader: shardFragment,
      transparent: true,
      premultipliedAlpha: true,
      depthTest: false,
      depthWrite: false,
      side: rt.DoubleSide,
      uniforms: { tMap: { value: null }, uT: { value: 0 }, uFlash: { value: 0 } },
    }),
  );
  const crackMaterial = keep(
    new rt.LineBasicMaterial({
      color: hdr('#e8fdff', 1),
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: rt.AdditiveBlending,
    }),
  );
  let shardMesh: { geometry: { dispose(): void }; frustumCulled: boolean } | null = null;
  let crackLines: { geometry: { dispose(): void }; renderOrder: number; frustumCulled: boolean; visible: boolean } | null =
    null;

  function buildShards(aspect: number) {
    if (shardMesh && crackLines) {
      shardScene.remove(shardMesh, crackLines);
      shardMesh.geometry.dispose();
      crackLines.geometry.dispose();
    }
    const rand = seeded(42);
    const N = 16;
    const radii = [0, 0.06, 0.15, 0.29, 0.5, 0.85, 1.7];
    const cy = 0.52;
    const angles = Array.from({ length: N }, (_, i) => ((i + (rand() - 0.5) * 0.6) / N) * Math.PI * 2);
    const vertex = radii.map((r, j) =>
      angles.map(a => {
        const rr = j === 0 ? 0 : r * (1 + (rand() - 0.5) * 0.28);
        return [Math.cos(a) * rr, Math.sin(a) * rr] as [number, number];
      }),
    );
    const toWorld = ([px, py]: [number, number]): [number, number] => [px * shardH, (py + cy - 0.5) * shardH];
    const toUv = ([px, py]: [number, number]): [number, number] => [px / aspect + 0.5, py + cy];
    const pos: number[] = [];
    const uvs: number[] = [];
    const centers: number[] = [];
    const rands: number[] = [];
    const delays: number[] = [];
    const crack: number[] = [];
    for (let j = 0; j < radii.length - 1; j += 1) {
      for (let i = 0; i < N; i += 1) {
        const k = (i + 1) % N;
        const poly =
          j === 0
            ? [vertex[0][0], vertex[1][i], vertex[1][k]]
            : [vertex[j][i], vertex[j][k], vertex[j + 1][k], vertex[j + 1][i]];
        const world = poly.map(toWorld);
        const cx = world.reduce((s, p) => s + p[0], 0) / world.length;
        const cyw = world.reduce((s, p) => s + p[1], 0) / world.length;
        const r3: [number, number, number] = [rand(), rand(), rand()];
        const delay = Math.min(0.3, j * 0.045 + rand() * 0.03);
        const tris = poly.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]];
        for (const tri of tris) {
          for (const idx of tri) {
            const w = world[idx];
            const t = toUv(poly[idx]);
            pos.push(w[0] - cx, w[1] - cyw, 0);
            uvs.push(t[0], t[1]);
            centers.push(cx, cyw, 0);
            rands.push(...r3);
            delays.push(delay);
          }
        }
        if (j > 0) {
          const a = toWorld(vertex[j][i]);
          const b = toWorld(vertex[j][k]);
          const c = toWorld(vertex[j + 1][i]);
          crack.push(a[0], a[1], 0.01, b[0], b[1], 0.01, a[0], a[1], 0.01, c[0], c[1], 0.01);
        }
      }
    }
    const geo = new rt.BufferGeometry();
    geo.setAttribute('position', new rt.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new rt.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aCenter', new rt.Float32BufferAttribute(centers, 3));
    geo.setAttribute('aRand', new rt.Float32BufferAttribute(rands, 3));
    geo.setAttribute('aDelay', new rt.Float32BufferAttribute(delays, 1));
    shardMesh = new rt.Mesh(geo, shardMaterial);
    shardMesh!.frustumCulled = false;
    const crackGeo = new rt.BufferGeometry();
    crackGeo.setAttribute('position', new rt.Float32BufferAttribute(crack, 3));
    crackLines = new rt.LineSegments(crackGeo, crackMaterial);
    crackLines!.renderOrder = 1;
    crackLines!.frustumCulled = false;
    shardScene.add(shardMesh, crackLines);
  }

  /* layout */
  let frameW = FRAME_H;
  let captured = false;
  let versusBaseScale = FRAME_H * 0.36;
  let reticleBaseScale = 3.4;
  let bandBaseHeight = FRAME_H * 0.42;
  const faces = { player: new rt.Vector2(), enemy: new rt.Vector2() };

  function faceOffset(panel: { material: { uniforms: Record<string, { value: { x: number; y: number } & number }> } }, faceY: number) {
    const u = panel.material.uniforms;
    const pa = u.uSize.value.x / u.uSize.value.y;
    const ia = u.uImgAspect.value;
    const sy = Math.min(1, ia / pa) * u.uImageScale.value;
    const fy = u.uFocus.value.y;
    const baseY = u.uHeadroom.value > 0 ? 1 - sy * (1 - u.uHeadroom.value) : (1 - sy) * (1 - fy);
    const v = (1 - faceY - baseY) / sy;
    return (v - 0.5) * u.uSize.value.y;
  }

  function resize() {
    if (aborted) return;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const aspect = width / height;
    const compact = width <= 520 || height <= 500;
    frameW = FRAME_H * aspect;
    const narrow = Math.min(1, frameW / (FRAME_H * 1.25));
    const seamK = SEAM_K * (0.42 + 0.58 * narrow);
    zClose = rt.MathUtils.lerp(17.5, 13, narrow);

    renderer.setPixelRatio(Math.min(ownerWin.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    camera.aspect = shardCamera.aspect = aspect;
    camera.updateProjectionMatrix();
    shardCamera.updateProjectionMatrix();
    finishPass.uniforms.uAspect.value = aspect;
    background.material.uniforms.uK.value = seamK;

    const pw = frameW * 0.75;
    const ph = FRAME_H * 1.15;
    for (const [panel, side] of [
      [playerPanel, 1],
      [enemyPanel, -1],
    ] as const) {
      panel.scale.set(pw, ph, 1);
      const u = panel.material.uniforms;
      u.uSize.value.set(pw, ph);
      // The panel overscans the viewport vertically. Frame the crown at the visible top edge.
      u.uHeadroom.value = compact ? (ph - FRAME_H) / (2 * ph) : 0;
      const imageHeightFraction = Math.min(1, u.uImgAspect.value * ph / pw);
      u.uImageScale.value = compact ? Math.min(1.38, Math.max(1, .76 / imageHeightFraction)) : 1;
      u.uSeamK.value = seamK;
      u.uSeamX.value = side * (frameW * 0.25 - SEAM_GAP / 2);
    }
    faces.player.set(-frameW * 0.25, faceOffset(playerPanel, playerFaceY));
    faces.enemy.set(frameW * 0.25, faceOffset(enemyPanel, enemyFaceY));

    const nameW = Math.min(frameW * (0.42 + (1 - narrow) * 0.08), 9.5);
    playerName.scale.set(nameW, nameW * (360 / 1600), 1);
    enemyName.scale.copy(playerName.scale);
    reticleBaseScale = Math.min(3.4, frameW * 0.45);
    reticle.scale.setScalar(reticleBaseScale);
    versusBaseScale = Math.min(FRAME_H * (compact ? 0.30 : 0.36), frameW * 0.44);
    versus.scale.setScalar(versusBaseScale);
    watermark.scale.set(frameW * 1.3, frameW * 1.3 * (360 / 2048), 1);

    bandBaseHeight = FRAME_H * (0.34 + 0.08 * narrow);
    band.scale.set(frameW * 1.8, bandBaseHeight, 1);
    const captionW = Math.min(6, frameW * 0.78);
    caption.scale.set(captionW, captionW * (128 / 1024), 1);
    caption.position.set(0, bandBaseHeight * 0.39, 0);
    const wordW = frameW * (0.5 + (1 - narrow) * 0.32);
    wordB.scale.set(wordW, wordW / 4, 1);
    wordS.scale.set(wordW * 1.12, (wordW * 1.12) / 4, 1);

    buildShards(aspect);
    captured = false;
  }

  /* timeline */
  const WAIT_READY_AT = 2.7;
  const SHATTER_AT = 3.22;
  const END_AT = 4.12;

  const S = initialState();
  const tl = rt.gsap.timeline({ paused: true });
  const add = (vars: Record<string, unknown>, at: number) => tl.to(S, vars, at);
  const from = (fromVars: Record<string, unknown>, vars: Record<string, unknown>, at: number) =>
    tl.fromTo(S, fromVars, { ...vars, immediateRender: false }, at);

  tl.set(S, initialState(), 0);
  add({ fade: 1, duration: 0.18, ease: 'power2.out' }, 0);
  add({ tear: 1, duration: 0.22, ease: 'power3.out' }, 0.02);
  add({ tearA: 1, duration: 0.04 }, 0.02);
  add({ tearA: 0, duration: 0.3, ease: 'power2.in' }, 0.3);
  from({ flash: 0.5, ca: 0.8 }, { flash: 0, ca: 0, duration: 0.3, ease: 'power2.out' }, 0.04);
  add({ push: 0, duration: 0.9, ease: 'power2.out' }, 0);
  add({ pIn: 1, duration: 0.42, ease: 'expo.out' }, 0.1);
  add({ pRev: 1, duration: 0.5, ease: 'power2.inOut' }, 0.28);
  add({ zoomP: 1, duration: 2.4, ease: 'sine.out' }, 0.28);
  add({ nameP: 1, duration: 0.4, ease: 'expo.out' }, 0.5);

  add({ camA: 1, duration: 0.3, ease: 'expo.inOut' }, 0.82);
  add({ roll: 0.09, duration: 0.3, ease: 'expo.inOut' }, 0.82);
  add({ zoomBlur: 0.9, duration: 0.15, ease: 'power2.in' }, 0.82);
  add({ zoomBlur: 0, duration: 0.2, ease: 'power2.out' }, 0.97);
  add({ speed: 1, duration: 0.3 }, 0.82);
  add({ eIn: 1, duration: 0.42, ease: 'expo.out' }, 0.8);
  add({ eRev: 1, duration: 0.5, ease: 'power2.inOut' }, 0.98);
  add({ zoomE: 1, duration: 2.4, ease: 'sine.out' }, 0.98);
  add({ nameE: 1, duration: 0.4, ease: 'expo.out' }, 1.12);
  add({ ret: 1, duration: 0.28, ease: 'expo.out' }, 1.2);
  add({ retA: 0, duration: 0.2 }, 1.55);

  add({ camWide: 1, duration: 0.5, ease: 'expo.inOut' }, 1.35);
  add({ roll: 0, duration: 0.5, ease: 'expo.inOut' }, 1.35);
  add({ split: 1, duration: 0.5 }, 1.35);

  tl.set(S, { vsO: 1 }, 1.58);
  add({ vsZ: 0, duration: 0.27, ease: 'power4.in' }, 1.58);
  tl.set(S, { flash: 0.55, ca: 1, shake: 1, bloom: 1.35 }, 1.85);
  from({ vsPop: 1.16 }, { vsPop: 1, duration: 0.3, ease: 'back.out(3)' }, 1.92);
  add({ flash: 0, duration: 0.3, ease: 'power2.out' }, 1.92);
  add({ ca: 0, shake: 0, duration: 0.45, ease: 'power2.out' }, 1.92);
  add({ bloom: 0.8, duration: 0.6 }, 1.92);
  from({ shock: 0, shockS: 1 }, { shock: 1.3, shockS: 0, duration: 0.65, ease: 'power2.out' }, 1.92);
  from({ ring: 0.3, ringO: 1 }, { ring: 3.2, ringO: 0, duration: 0.55, ease: 'power3.out' }, 1.92);
  add({ burst: 1, duration: 0.8, ease: 'none' }, 1.92);
  add({ speed: 0.3, duration: 0.6 }, 1.95);
  add({ idle: 1, duration: 0.8 }, 2.1);

  add({ vsO: 0, duration: 0.15 }, WAIT_READY_AT);
  add({ band: 1, duration: 0.2, ease: 'expo.out' }, 2.72);
  add({ wB: 1, duration: 0.26, ease: 'expo.out' }, 2.74);
  add({ wS: 1, duration: 0.26, ease: 'expo.out' }, 2.8);
  add({ push: -1.6, duration: 0.55, ease: 'power2.in' }, WAIT_READY_AT);
  add({ speed: 1, duration: 0.2 }, WAIT_READY_AT);
  tl.set(S, { flash: 0.28, shake: 0.8, ca: 0.7 }, 2.94);
  add({ flash: 0, shake: 0, ca: 0, duration: 0.2, ease: 'power2.out' }, 2.98);
  tl.set(S, { crack: 1, sFlash: 0.3 }, 3.12);
  add({ shatter: 1, duration: 0.9, ease: 'none' }, SHATTER_AT);
  add({ sFlash: 0, duration: 0.3, ease: 'power2.out' }, SHATTER_AT);
  tl.seek(0, true);

  let ready = false;
  let playing = false;
  let waiting = false;
  let revealed = false;
  let completed = false;
  let playhead = 0;
  let idleTime = 0;
  let speedScale = 1;

  function setWaiting(next: boolean) {
    if (waiting === next) return;
    waiting = next;
    opts.onWaitingChange?.(next);
  }

  function triggerReveal() {
    if (revealed) return;
    revealed = true;
    opts.onReveal?.();
  }

  function triggerComplete() {
    if (completed) return;
    triggerReveal();
    completed = true;
    playing = false;
    setWaiting(false);
    opts.onComplete?.();
  }

  const pointer = new rt.Vector2();
  const onPointer = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, ((event.clientY - rect.top) / rect.height) * 2 - 1);
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    opts.onContextLost?.();
  };
  host.addEventListener('pointermove', onPointer);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  const ResizeObserverCtor = ownerWin.ResizeObserver ?? ResizeObserver;
  const observer = new ResizeObserverCtor(resize);
  observer.observe(host);
  resize();

  let lastTimestamp = 0;
  let frame = 0;
  const mix = rt.MathUtils.lerp;

  function update(T: number) {
    background.material.uniforms.uTime.value = T;
    background.material.uniforms.uSplit.value = S.split * 0.7 + 0.3 * Math.max(S.pRev, S.eRev);

    watermark.position.set(-frameW * 0.05 + T * 0.15, FRAME_H * 0.33, -3);
    watermark.material.opacity = 0.07 * S.fade;

    const pu = playerPanel.material.uniforms;
    const eu = enemyPanel.material.uniforms;
    playerPanel.position.set(-frameW * 0.25 - (1 - S.pIn) * frameW * 0.75, 0, (1 - S.pIn) * 2.5);
    playerPanel.rotation.y = (1 - S.pIn) * 0.45;
    playerPanel.visible = S.pIn > 0.001;
    enemyPanel.position.set(frameW * 0.25 + (1 - S.eIn) * frameW * 0.75, 0, (1 - S.eIn) * 2.5);
    enemyPanel.rotation.y = -(1 - S.eIn) * 0.45;
    enemyPanel.visible = S.eIn > 0.001;
    pu.uReveal.value = S.pRev;
    eu.uReveal.value = S.eRev;
    pu.uZoom.value = S.zoomP;
    eu.uZoom.value = S.zoomE;
    pu.uTime.value = eu.uTime.value = T;
    pu.uFlash.value = eu.uFlash.value = 0;

    const nameW = playerName.scale.x;
    playerName.position.set(-frameW / 2 + nameW / 2 + frameW * 0.035 - (1 - S.nameP) * 2, -FRAME_H * 0.33, 0.4);
    playerName.material.opacity = S.nameP;
    enemyName.position.set(frameW / 2 - nameW / 2 - frameW * 0.035 + (1 - S.nameE) * 2, -FRAME_H * 0.33, 0.4);
    enemyName.material.opacity = S.nameE;

    reticle.position.set(faces.enemy.x, faces.enemy.y, 0.3);
    reticle.scale.setScalar(reticleBaseScale * mix(2.2, 1, S.ret));
    reticle.rotation.z = T * 0.8;
    reticle.material.opacity = S.ret * S.retA;
    reticle.visible = reticle.material.opacity > 0.001;

    lineMaterial.opacity = S.speed * 0.55;
    lines.visible = S.speed > 0.001;
    if (lines.visible) {
      const range = frameW * 2.4;
      lineData.forEach((line, i) => {
        const x = range / 2 - ((line.offset * range + T * line.speed) % range);
        dummy.position.set(x, line.y * FRAME_H * 0.62, line.z);
        dummy.rotation.set(0, 0, -0.2);
        dummy.scale.set(line.len, line.thick, 1);
        dummy.updateMatrix();
        lines.setMatrixAt(i, dummy.matrix);
      });
      lines.instanceMatrix.needsUpdate = true;
    }

    versus.position.set(0, 0.3, S.vsZ);
    versus.scale.setScalar(versusBaseScale * S.vsPop);
    versus.material.opacity = S.vsO;
    versus.visible = S.vsO > 0.001;
    ring.position.set(0, 0.3, 0.4);
    ring.scale.setScalar(S.ring * 2.6);
    ring.material.opacity = S.ringO;
    ring.visible = S.ringO > 0.001;
    sparks.position.set(0, 0.3, 0.5);
    sparkMaterial.uniforms.uBurst.value = S.burst;
    sparkMaterial.uniforms.uPixel.value = 7 * renderer.getPixelRatio();

    outro.position.set(0, -0.2, 1.5);
    band.scale.y = bandBaseHeight * S.band;
    band.visible = S.band > 0.001;
    band.material.opacity = 1;
    caption.material.opacity = S.band;
    caption.visible = S.band > 0.001;
    wordB.position.set(mix(-frameW * 1.3, -frameW * 0.07, S.wB), bandBaseHeight * 0.165, 0);
    wordB.material.opacity = Math.min(1, S.wB * 4);
    wordB.visible = S.wB > 0.001;
    wordS.position.set(mix(frameW * 1.3, frameW * 0.09, S.wS), -bandBaseHeight * 0.2, 0);
    wordS.material.opacity = Math.min(1, S.wS * 4);
    wordS.visible = S.wS > 0.001;

    tear.position.set(0, 0.2, 2);
    tear.scale.set(frameW * 1.8 * S.tear, 0.8, 1);
    tear.material.opacity = S.tearA;
    tear.visible = S.tearA > 0.001;

    const close = new rt.Vector3(
      mix(faces.player.x, faces.enemy.x, S.camA),
      mix(faces.player.y, faces.enemy.y, S.camA) * 0.8,
      zClose,
    );
    const pos = close.lerp(new rt.Vector3(0, 0, zWide), S.camWide);
    const shakeX = S.shake * 0.28 * (Math.sin(T * 71.3) * 0.6 + Math.sin(T * 43.7) * 0.4);
    const shakeY = S.shake * 0.22 * (Math.sin(T * 63.1) * 0.6 + Math.sin(T * 37.9) * 0.4);
    const swayX = S.idle * (Math.sin(T * 0.7) * 0.22 + pointer.x * 0.35);
    const swayY = S.idle * (Math.cos(T * 0.5) * 0.1 - pointer.y * 0.2);
    camera.position.set(pos.x + shakeX + swayX, pos.y + shakeY + swayY, pos.z + S.push);
    camera.lookAt(pos.x + swayX * 0.4, pos.y + swayY * 0.4, 0);
    camera.rotateZ(S.roll);

    bloomPass.strength = S.bloom;
    const f = finishPass.uniforms;
    f.uCA.value = S.ca;
    f.uShock.value = S.shock;
    f.uShockS.value = S.shockS;
    f.uZoom.value = S.zoomBlur;
    f.uFlash.value = S.flash;
    f.uFade.value = S.fade;
  }

  function render(now: number) {
    if (aborted) return;
    frame = ownerWin.requestAnimationFrame(render);
    const dt = lastTimestamp > 0 ? Math.min((now - lastTimestamp) / 1000, 0.1) : 0;
    lastTimestamp = now;

    if (playing) {
      if (waiting) {
        if (ready) {
          setWaiting(false);
        } else {
          idleTime += dt * speedScale;
        }
      }
      if (!waiting) {
        const next = playhead + dt * speedScale;
        if (!ready && playhead <= WAIT_READY_AT && next >= WAIT_READY_AT) {
          playhead = WAIT_READY_AT;
          tl.seek(playhead, true);
          setWaiting(true);
        } else {
          playhead = Math.min(next, END_AT);
          tl.seek(playhead, true);
          if (playhead >= SHATTER_AT && !revealed) {
            triggerReveal();
          }
          if (playhead >= END_AT && !completed) {
            triggerComplete();
            if (aborted) return;
          }
        }
      }
    }

    const T = playhead + idleTime;
    if (S.crack > 0) {
      if (!captured) {
        update(T);
        composer.renderToScreen = false;
        composer.render(dt);
        composer.renderToScreen = true;
        shardMaterial.uniforms.tMap.value = composer.readBuffer.texture;
        captured = true;
      }
      shardMaterial.uniforms.uT.value = S.shatter;
      shardMaterial.uniforms.uFlash.value = S.sFlash;
      crackMaterial.opacity = Math.max(0, 1 - S.shatter * 6);
      if (crackLines) crackLines.visible = crackMaterial.opacity > 0;
      renderer.setRenderTarget(null);
      renderer.clear();
      renderer.render(shardScene, shardCamera);
      return;
    }
    captured = false;
    update(T);
    composer.render(dt);
  }

  frame = ownerWin.requestAnimationFrame(render);

  return {
    play() {
      playhead = 0;
      idleTime = 0;
      revealed = false;
      completed = false;
      captured = false;
      setWaiting(false);
      tl.seek(0, true);
      playing = true;
    },
    setReady(value: boolean) {
      ready = value;
      if (ready && waiting) {
        setWaiting(false);
      }
    },
    skip() {
      if (completed) return;
      if (playhead < WAIT_READY_AT) {
        playhead = WAIT_READY_AT;
        tl.seek(playhead, true);
        playing = true;
        if (ready) {
          setWaiting(false);
        } else {
          setWaiting(true);
        }
      } else if (waiting) {
        if (ready) setWaiting(false);
      } else if (ready) {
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
    },
    setSpeed(value: number) {
      speedScale = Math.max(0.05, value);
    },
    get waiting() {
      return waiting;
    },
    get revealed() {
      return revealed;
    },
    destroy() {
      if (aborted) return;
      aborted = true;
      ownerWin.cancelAnimationFrame(frame);
      tl.kill();
      observer.disconnect();
      host.removeEventListener('pointermove', onPointer);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      shardMesh?.geometry.dispose();
      crackLines?.geometry.dispose();
      disposables.forEach(item => item.dispose?.());
      composer.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
