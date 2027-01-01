import type { CampusSchedulePeriod } from './campus-character-schedule';
import footprints from './generated/diorama-plots.json';
import { grounds, entrances } from './hd2d/grounds';
import {
  createIntroClock,
  loadIntroImageCandidates,
  type Intro3DRuntime,
  type IntroResources,
} from './shared-three-loader';

export {
  loadThreeIntroRuntime as loadMapIntro3DRuntime,
  THREE_INTRO_RUNTIME_URLS as MAP_INTRO_3D_RUNTIME_URLS,
} from './shared-three-loader';
export { createMapIntro3D } from './map-intro-loader';

import {
  MAP_ASPECT,
  MAP_H,
  MAP_W,
  FOV,
  halfFovTangent as TAN,
  approachDistance,
  approachPitch,
  approachYaw,
  approachWest,
  approachSouth,
} from './map-intro-view';
const SCAN_HEX = '#68e6ff';
const FOLLOW_HEX = '#ff93b3';
const NAVY_HEX = '#081f5d';
const CJK_FONT = '"MiSans", "HarmonyOS Sans SC", "Microsoft YaHei", sans-serif';
const COVER_AT = 0.24;
const WAIT_READY_AT = 0.79;
const TEAR_AT = 1.34;
const END_AT = 1.6;
const AVATAR_LOAD_TIMEOUT_MS = 2600;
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
  reliefUrl: string | Promise<string>;
  onSurvey?: (atlas: HTMLImageElement) => void;
  anchorPx?: readonly [number, number];
  placeName?: string;
  period?: CampusSchedulePeriod;
  landmarksPx?: ReadonlyArray<readonly [number, number]>;
  peopleGroups?: readonly MapIntroPeopleGroup[];
  watchTargetLayout?: (invalidate: () => void) => () => void;
  getTargetRect?: () => MapIntroTargetRect | null;
  onCover?: () => void;
  onWaitingChange?: (waiting: boolean) => void;
  onTear?: () => void;
  onComplete?: () => void;
  onContextLost?: () => void;
}

export interface MapIntro3DHandle {
  play(): void;
  setColorArtwork(source: HTMLCanvasElement | null): void;
  setPeriod(period: CampusSchedulePeriod): void;
  skip(): void;
  seek(seconds: number): void;
  setSpeed(value: number): void;
  readonly waiting: boolean;
  readonly torn: boolean;
  destroy(): void;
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

function setLetterSpacing(ctx: CanvasRenderingContext2D, value: string) {
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = value;
  }
}

function drawRoundedRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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
    g.fillStyle = 'rgba(5,22,54,.94)';
    g.beginPath();
    g.moveTo(12, 18);
    g.lineTo(631, 18);
    g.lineTo(631, 116);
    g.lineTo(602, 145);
    g.lineTo(12, 145);
    g.closePath();
    g.fill();
    g.strokeStyle = '#85deff';
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = '#ffda88';
    g.fillRect(12, 18, 9, 128);
    g.fillStyle = '#8fe7fd';
    g.font = `700 28px ${CJK_FONT}`;
    setLetterSpacing(g, '5px');
    g.textBaseline = 'middle';
    g.fillText(title, 46, 51);
    setLetterSpacing(g, '0px');
    g.fillStyle = '#fffdf5';
    g.font = `900 56px ${CJK_FONT}`;
    g.fillText(place, 44, 104, 545);
    g.strokeStyle = '#69c5ec77';
    g.beginPath();
    g.moveTo(210, 49);
    g.lineTo(573, 49);
    g.stroke();
    g.fillStyle = '#ffdd9a';
    g.beginPath();
    g.moveTo(582, 38);
    g.lineTo(592, 49);
    g.lineTo(582, 60);
    g.lineTo(572, 49);
    g.fill();
  }
  return createCanvasTexture(rt, canvas);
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
    const crop = image.naturalHeight > image.naturalWidth * 1.15 ? 1.48 : 1.18;
    const scale = crop * Math.max(size / image.naturalWidth, size / image.naturalHeight);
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
  group: MapIntroPeopleGroup,
  signal: AbortSignal,
  requestPaint: (paint: () => void) => void,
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
    void loadIntroImageCandidates(ownerDoc, member.avatarUrls, AVATAR_LOAD_TIMEOUT_MS, signal).then(loaded => {
      if (!loaded || signal.aborted) return;
      images[idx] = loaded.image;
      requestPaint(paint);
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
  attribute vec3 aPlot;
  uniform float uScan;
  uniform float uFill;
  uniform float uSettle;
  varying vec2 vUv;
  varying vec2 vPiece;

  void main() {
    float dt=uScan-aPlot.y;
    float rise=smoothstep(-.045,.125,dt);
    float fade=smoothstep(-.042,.082,uFill-aPlot.y);
    float lift=rise*(1.0-fade)*(1.0-uSettle);
    vUv=uv;
    vPiece=vec2(aPlot.x,lift);
    vec3 point=position;
    point.z+=aPlot.z*lift;
    gl_Position=lift<.001?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(point,1.);
  }
`;
const mapFragment = /* glsl */ `
  uniform sampler2D uRelief;
  uniform sampler2D uColorMap;
  uniform float uHasColor;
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
  uniform vec3 uTrim;
  varying vec2 vUv;
  #ifdef PIECE
    varying vec2 vPiece;
  #endif

  const float TAU = 6.2831853;
  float stroke(float x, float r, float w) {
    return 1.0-smoothstep(w*.25,w,abs(x-r));
  }
  void main() {
    vec3 atlas=texture2D(uRelief,vUv).rgb;
    #ifdef PIECE
      if(abs(atlas.r*255.0-vPiece.x)>.49)discard;
    #endif
    vec2 p=(vUv-uAnchor)*vec2(uAspect,1.0);
    float d=length(p);
    float angle=atan(p.y,p.x);
    float sweep=exp(-mod(uSweep-angle,TAU)*2.85)*uSweepA;
    float reveal=1.0-smoothstep(uScan-.052,uScan+.005,d);
    float fill=(1.0-smoothstep(uFill-.115,uFill+.002,d))*uHasColor;
    float beam=stroke(d,uScan,.017)*step(.001,uScan);
    float pixel=max(.00072,fwidth(d));
    float lip=stroke(d,uFill-.018,2.5*pixel+.002);
    float filament=stroke(d,uFill-.029,1.5*pixel)*step(.27,fract(angle*28./TAU));
    float relay=step(.001,atlas.r);
    float border=step(.97,atlas.g);
    float tone=atlas.b;
    float ink=atlas.g*(.39+.43*relay)+border*.48;
    vec3 lineColor=mix(uScanColor,uTrim,border*.31);
    vec3 under=uNavy*(.54+.55*tone)+vec3(.015,.063,.19)*tone*relay;
    #ifdef PIECE
      under+=uScanColor*(.045+.145*tone)*vPiece.y;
    #else
      vec2 cell=abs(fract(p*22.0+.5)-.5);
      float net=1.-smoothstep(.002,.022,min(cell.x,cell.y));
      under+=uScanColor*net*.061*uGrid;
      under*=1.-relay*reveal*.45*(1.-uSettle);
    #endif
    vec3 col=under+lineColor*ink*(.38+reveal*(.32+sweep))+uScanColor*reveal*sweep*.09;
    col+=uScanColor*beam*(.7+.7*ink);
    float ticks=abs(fract(angle*104./TAU+.5)-.5);
    float scale=stroke(d,.173,.0018)+
      stroke(d,.162,.009)*step(.38,ticks)+
      stroke(d,.32,.0012)*step(.18,fract(angle*36./TAU));
    float sector=step(.41,fract(angle*4./TAU+.2));
    col+=(uScanColor*.43*scale+uTrim*stroke(d,.181,.0027)*sector)*uGrid*reveal;
    vec4 living=texture2D(uColorMap,vUv);
    col=mix(col,living.rgb+uScanColor*ink*.16*uLines,fill);
    float lit=(1.-uSettle)*step(.032,uFill)*uHasColor;
    col+=(uTrim*lip*.88+uScanColor*filament*.8+vec3(.036,.072,.14)*stroke(d,uFill-.02,.047))*lit;
    #ifdef PIECE
      col+=vPiece.y*border*lineColor*.49;
      gl_FragColor=vec4(col,1.);
    #else
      float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
      gl_FragColor=vec4(col,mix(smoothstep(.0,.046,edge),living.a,uSettle));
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
    vec2 p=abs(vUv-.5)*2.;
    float r=length(p);
    float gem=p.x+p.y*.78;
    float core=1.-smoothstep(.011,.016,gem);
    float rim=1.-smoothstep(.001,.005,abs(gem-.028));
    float halo=(1.-smoothstep(.01,.075,r))*.16;
    float pulse = fract(uTime * 0.9);
    float rings = smoothstep(0.008, 0.0, abs(r - 0.03 - pulse * 0.13)) * (1.0 - pulse);
    float ping = smoothstep(0.03, 0.0, abs(r - uPing)) * (1.0 - uPing) * step(0.001, uPing);
    float a=(halo+rings*.69)*uMarker+ping;
    vec3 col=uScanColor*1.2*a+(vec3(.45,.9,1.)*core+vec3(1.,.69,.24)*rim)*uMarker;
    gl_FragColor=vec4(col,min(1.,a+(core+rim)*uMarker));
  }
`;

function createFinishShader() {
  return {
    uniforms: {
      tDiffuse: { value: null },
      uVignette: { value: 1 },
      uCA: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uVignette, uCA;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        vec2 off = c * uCA * 0.01;
        vec3 col = uCA == 0.0 ? texture2D(tDiffuse, vUv).rgb : vec3(
          texture2D(tDiffuse, vUv + off).r,
          texture2D(tDiffuse, vUv).g,
          texture2D(tDiffuse, vUv - off).b
        );
        col *= 1.0 - smoothstep(0.25,0.95,length(c*vec2(1.,1.15)))*.55*uVignette;
        gl_FragColor = vec4(col,1.);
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
    ca: 0.2,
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

export async function initializeMapIntro(
  host: HTMLElement,
  options: MapIntro3DOptions,
  resources: IntroResources,
  rt: Intro3DRuntime,
  reliefImage: HTMLImageElement,
): Promise<MapIntro3DHandle> {
  const ownerDoc = host.ownerDocument;
  const ownerWin = ownerDoc.defaultView!;
  const { signal, keep } = resources;
  let requestDraw: (() => void) | undefined;
  const pxToUv = (px: readonly [number, number]) => new rt.Vector2(px[0] / grounds.width, 1 - px[1] / grounds.height);
  const uvToWorld = (uv: { x: number; y: number }) => new rt.Vector3((uv.x - 0.5) * MAP_W, (uv.y - 0.5) * MAP_H, 0);

  const anchorPx: readonly [number, number] = options.anchorPx ?? entrances.plaza;
  const placeName = options.placeName?.trim() || '中心广场';
  const landmarksPx = options.landmarksPx ?? [];
  // Keep distant districts as return pings so they don't hide the architecture.
  const groups = options.peopleGroups ?? [];
  const followed = (group: MapIntroPeopleGroup) => group.members.some(person => person.followed);
  const distance = (group: MapIntroPeopleGroup) =>
    Math.hypot(group.anchorPx[0] - anchorPx[0], group.anchorPx[1] - anchorPx[1]);
  const peopleGroups = [
    ...groups.filter(followed),
    ...groups
      .filter(g => !followed(g))
      .sort((a, b) => distance(a) - distance(b))
      .slice(0, 4),
  ];
  const currentPeriod: CampusSchedulePeriod = options.period ?? 'daytime';

  const canvas = ownerDoc.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;will-change:opacity;';
  const renderer = (resources.renderer = new rt.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  }));
  renderer.setClearColor(0x000000, 0);

  const relief = keep(new rt.Texture(reliefImage));
  relief.minFilter = relief.magFilter = rt.NearestFilter;
  relief.generateMipmaps = false;
  relief.needsUpdate = true;
  const dirtyCards = new Set<() => void>();
  const cards = peopleGroups.map(group =>
    createPeopleCard(rt, ownerDoc, group, signal, paint => {
      dirtyCards.add(paint);
      requestDraw?.();
    }),
  );
  cards.forEach(card => keep(card.texture));

  host.appendChild(renderer.domElement);

  const onContextLost = (event: Event) => {
    event.preventDefault();
    options.onContextLost?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost, { signal });

  const scene = new rt.Scene();
  scene.background = new rt.Color(NAVY_HEX).multiplyScalar(0.5);
  const camera = new rt.PerspectiveCamera(FOV, 1, 0.05, 400);

  const composer = (resources.composer = new rt.EffectComposer(renderer));
  composer.addPass(new rt.RenderPass(scene, camera));
  const bloomPass = new rt.UnrealBloomPass(new rt.Vector2(256, 256), 0.72, 0.48, 1.0);
  // UnrealBloomPass r170 leaves its luminosity filter material to the caller.
  keep(bloomPass.materialHighPassFilter);
  composer.addPass(bloomPass);
  const finishPass = new rt.ShaderPass(createFinishShader());
  composer.addPass(finishPass);
  composer.addPass(new rt.OutputPass());

  const anchorUv = pxToUv(anchorPx);
  const anchorWorld = uvToWorld(anchorUv);
  const distanceTo = (uv: { x: number; y: number }) => Math.hypot((uv.x - anchorUv.x) * MAP_ASPECT, uv.y - anchorUv.y);
  const maxDist =
    Math.max(
      ...[
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([x, y]) => distanceTo({ x, y })),
    ) + 0.08;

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
    uRelief: { value: relief },
    uColorMap: { value: relief },
    uHasColor: { value: 0 },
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
    uTrim: { value: new rt.Color('#ffda85') },
    uNavy: { value: new rt.Color(NAVY_HEX) },
  };
  const mapMesh = new rt.Mesh(
    keep(new rt.PlaneGeometry(MAP_W, MAP_H)),
    keep(
      new rt.ShaderMaterial({
        vertexShader: mapVertex,
        fragmentShader: mapFragment,
        uniforms: shared,
        transparent: true,
        depthWrite: false,
      }),
    ),
  );
  mapMesh.renderOrder = 0;
  scene.add(mapMesh);

  // All silhouettes lift separately, but depth-sorted quads share one draw call.
  const positions: number[] = [],
    uvs: number[] = [],
    plotAttributes: number[] = [];
  for (const building of [...footprints].sort((a, b) => b.uvMin[1] - a.uvMin[1])) {
    const [x, y] = building.uvMin,
      [r, t] = building.uvMax;
    const dist = distanceTo(new rt.Vector2(...building.centroid));
    const reliefHeight = 0.1 + 0.34 * Math.min(building.rise / 92, 1);
    for (const [u, v] of [
      [x, y],
      [r, y],
      [r, t],
      [x, y],
      [r, t],
      [x, t],
    ]) {
      positions.push((u - 0.5) * MAP_W, (v - 0.5) * MAP_H, 0.002);
      uvs.push(u, v);
      plotAttributes.push(building.id, dist, reliefHeight);
    }
  }
  const geometry = keep(new rt.BufferGeometry());
  geometry.setAttribute('position', new rt.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new rt.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('aPlot', new rt.Float32BufferAttribute(plotAttributes, 3));
  const reliefMesh = new rt.Mesh(
    geometry,
    keep(
      new rt.ShaderMaterial({
        vertexShader: pieceVertex,
        fragmentShader: mapFragment,
        uniforms: shared,
        defines: { PIECE: '' },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    ),
  );
  reliefMesh.renderOrder = 1;
  reliefMesh.frustumCulled = false;
  scene.add(reliefMesh);
  const unitPlane = keep(new rt.PlaneGeometry(1, 1));
  /* blips */
  const blipPositions: number[] = [];
  const blipDistances: number[] = [];
  for (const px of [...landmarksPx, ...groups.map(g => g.anchorPx)]) {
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
  let hostW = 0;
  let hostH = 0;
  let aspect = 1;
  let endDist = 10;
  let endTargetX = 0;
  let endTargetY = 0;

  let alignmentDirty = true;
  function invalidateAlignment() {
    alignmentDirty = true;
    requestDraw?.();
  }
  function syncEndAlignment() {
    alignmentDirty = false;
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
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const ratio = Math.min(ownerWin.devicePixelRatio || 1, 1.5, Math.max(1, Math.sqrt(2080000 / (width * height))));
    const pixelRatioChanged = ratio !== renderer.getPixelRatio();
    if (width === hostW && height === hostH && !pixelRatioChanged) return;
    renderer.setDrawingBufferSize(width, height, ratio);
    if (pixelRatioChanged) composer.setPixelRatio(ratio);
    if (width !== hostW || height !== hostH) composer.setSize(width, height);
    hostW = width;
    hostH = height;
    aspect = hostW / hostH;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    invalidateAlignment();
  }

  /* timeline (driven manually via ownerWin RAF for cross-realm reliability) */
  const S = initialState();
  const tl = rt.gsap.timeline({ paused: true });
  signal.addEventListener('abort', () => tl.kill(), { once: true });
  const add = (vars: Record<string, unknown>, at: number) => tl.to(S, vars, at);
  tl.set(S, initialState(), 0);
  add({ open: 1, duration: COVER_AT, ease: 'sine.inOut' }, 0);
  add({ ca: 0, duration: 0.23, ease: 'power2.out' }, 0);
  add({ marker: 1, duration: 0.19, ease: 'power2.out' }, 0.16);
  add({ ping: 1, duration: 0.62, ease: 'power2.out' }, 0.13);
  add({ scan: maxDist, duration: 0.78, ease: 'power2.out' }, 0.035);
  add({ sweep: Math.PI * 2.2, duration: 0.97, ease: 'none' }, 0.02);
  add({ sweepA: 1, duration: 0.18 }, 0.04);
  add({ cam: 1, duration: 1.34, ease: 'sine.inOut' }, 0);
  add({ fill: maxDist, duration: 0.61, ease: 'power1.inOut' }, WAIT_READY_AT);

  add({ sweepA: 0, duration: 0.22 }, 0.8);
  add({ lines: 0, grid: 0, settle: 1, vignette: 0, duration: 0.37, ease: 'power2.inOut' }, 1.015);
  add({ overlayAlpha: 0, duration: END_AT - TEAR_AT, ease: 'sine.inOut' }, TEAR_AT);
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
    syncEndAlignment();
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
    if (alignmentDirty) syncEndAlignment();
    endTargetVec.set(endTargetX, endTargetY, 0);
    // The approach looks up the avenue. The last pose is the actual board, including its drawer offset.
    const tracking = smoothstep(0.18, 1, S.cam);
    const approach = 1 - S.cam;
    targetVec.copy(anchorWorld).lerp(endTargetVec, tracking);
    targetVec.y -= approachSouth(anchorWorld.y) * approach * approach;
    targetVec.x -= approachWest * approach;
    const startDist = approachDistance(aspect, endDist);
    const dist = lerp(startDist, endDist, S.cam);
    const pitch = approachPitch(aspect) * approach;
    const yaw = approachYaw * approach;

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

    blipMaterial.uniforms.uScan.value = S.scan;
    blipMaterial.uniforms.uFill.value = S.fill;
    blipMaterial.uniforms.uSettle.value = S.settle;
    blipMaterial.uniforms.uPixel.value = 9 * renderer.getPixelRatio();

    const markerFillFade = 1 - smoothstep(0.06, 0.34, S.fill);
    const markerVis = S.marker * (1 - S.settle) * markerFillFade;
    markerMaterial.uniforms.uTime.value = T;
    markerMaterial.uniforms.uMarker.value = markerVis;
    markerMaterial.uniforms.uPing.value = S.ping;
    marker.visible = markerVis > 0.001 || (S.ping > 0.001 && S.ping < 0.999);

    const unit = dist * TAN;
    const labelW = unit * Math.min(0.54, aspect * 0.74);
    const labelH = labelW * 0.25;
    label.scale.set(labelW, labelH, 1);
    label.quaternion.copy(camera.quaternion);
    label.position
      .copy(anchorWorld)
      .setZ(0.05)
      .addScaledVector(camRight, (aspect < 0.9 ? 0 : 0.55) * labelW)
      .addScaledVector(camUp, (aspect < 0.9 ? -1.03 : -0.78) * labelH);
    labelMaterial.opacity = S.marker * (1 - smoothstep(0.13, 0.66, S.fill));
    label.visible = labelMaterial.opacity > 0.001;

    const cardScaleFactor = aspect < 0.9 ? 0.108 : 0.116;
    for (const contact of contacts) {
      const p = clamp01((Math.min(S.scan, (T - 0.21) * 1.9) - contact.dist) / 0.22);
      const pop = p > 0 ? easeOutBack(p) : 0;
      const opacity = Math.min(1, p * 3) * (1 - smoothstep(0.0, 0.21, S.fill - contact.dist)) * (1 - S.settle);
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
        const marginY = 0.91;
        if (Math.abs(projVec.x) > 1.06 || Math.abs(projVec.y) > 1.04) {
          contact.mesh.visible = contact.stem.visible = false;
          continue;
        }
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

    bloomPass.strength = 0.52 * (1 - S.settle);
    finishPass.uniforms.uVignette.value = S.vignette;
    finishPass.uniforms.uCA.value = S.ca;
    renderer.domElement.style.opacity = String(clamp01(S.open * S.overlayAlpha));
  }

  function render(dt: number) {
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
            if (signal.aborted) return;
          }
        }
      }
    }

    for (const paint of dirtyCards) paint();
    dirtyCards.clear();
    update(playhead + idleTime);
    composer.render(dt);
  }

  await resources.warm([[scene, camera]]);
  requestDraw = createIntroClock(ownerDoc, signal, () => playing, render);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  const stopLayoutWatch = options.watchTargetLayout?.(invalidateAlignment);
  signal.addEventListener(
    'abort',
    () => {
      observer.disconnect();
      stopLayoutWatch?.();
      ownedColorTexture?.dispose?.();
    },
    { once: true },
  );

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
      requestDraw!();
    },
    setColorArtwork(source: HTMLCanvasElement | null) {
      if (ownedColorTexture) {
        ownedColorTexture.dispose?.();
        ownedColorTexture = null;
      }
      if (!source) {
        shared.uColorMap.value = relief;
        shared.uHasColor.value = 0;
        colorReady = false;
        requestDraw!();
        return;
      }
      const texture = new rt.CanvasTexture(source);
      texture.colorSpace = rt.SRGBColorSpace;
      texture.magFilter = rt.NearestFilter;
      renderer.initTexture(texture);
      ownedColorTexture = texture;
      shared.uColorMap.value = texture;
      shared.uHasColor.value = 1;
      colorReady = true;
      if (waiting) setWaiting(false);
      requestDraw!();
    },
    setPeriod(period: CampusSchedulePeriod) {
      groundMaterial.uniforms.uSeaColor.value.set(periodSeaHex(period));
      requestDraw!();
    },
    skip() {
      if (completed) return;
      requestDraw!();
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
      requestDraw!();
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
    destroy: resources.destroy,
  };
}
