import { arenaClock } from './clock';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import type { FireStyle } from './stage-types';
import type { ArenaTheme } from '../announcer/stage';

type Anchor = { x: number; feet: number; height: number };
type Cast = { player: Anchor; enemy: Anchor };
type Lighting = {
  stellar: boolean;
  light: ArenaTheme;
  focused: boolean;
  boss?: string;
  pressure: number;
  visible: boolean;
};
const colors: Record<FireStyle, number> = {
  impact: 0xffcc70,
  bind: 0x57f7ff,
  charm: 0xff83bd,
  spirit: 0x988aff,
  recover: 0x66ffd0,
};
const fragment = `
  varying float power;
  varying vec3 tint;
  void main() {
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float d=length(p);
    float rays=pow(max(0.,1.-p.x*p.y*36.-d*.96),3.);
    float core=1.-smoothstep(.05,.29,d);
    gl_FragColor=vec4(tint,(rays+core+.12*max(0.,1.-d))*power);
  }`;

// Screen-space anchors come from the two layouts. The effect particles themselves are
// projected in the same 3D space, so a camera change does not require another simulation.
export async function createProjector(canvas: HTMLCanvasElement, signal: AbortSignal) {
  const url =
    getEmbeddedCombatContext()?.threeRuntimeUrl ||
    'https://testingcf.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  const T = await import(/* webpackIgnore: true */ url);
  if (signal.aborted) return;
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    stencil: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: false });
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 80);
  camera.position.z = 13.2;
  const span = 2 * Math.tan((21 * Math.PI) / 180);
  const uniforms = {
    time: { value: 0 },
    stars: { value: 0 },
    phase: { value: 2 },
    flash: { value: 0 },
    focus: { value: 0 },
    height: { value: 1 },
    warmth: { value: 0 },
    life: { value: 0 },
    accent: { value: new T.Color(0x50dfff) },
    flare: { value: new T.Color(0xffd35c) },
    target: { value: new T.Vector3() },
  };
  const common = { uniforms, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending };
  const floor = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      ...common,
      vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      uniform float time,focus,phase,flash;
      uniform vec3 accent,flare;
      varying vec2 v;
      void main(){
        float r=length(v), a=atan(v.y,v.x);
        float spin=sin(a*3.+time*1.74);
        float sweep=smoothstep(.64,.99,spin);
        float core=1.-smoothstep(.003,.025,abs(.59-r));
        float glow=exp(-abs(.58-r)*17.);
        float echo=exp(-abs(.72-r)*110.)*step(.56,sin(16.*a-time));
        float surge=max(0.,1.-phase)*exp(-abs(.32+.61*phase-r)*23.)*flash;
        float base=(.43+.39*focus+.13*sweep)*(core+glow*1.13+echo*.85)+.38*exp(-r*3.);
        gl_FragColor=vec4(mix(accent,flare,clamp(surge,0.,1.)),base+surge);
      }`,
    }),
  );
  floor.rotation.x = -1.24;
  scene.add(floor);

  const seeds = new Float32Array(360 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = ((Math.sin(i * 783.173 + 42.1) * 1751.142) % 1) * 0.5 + 0.5;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const sparks = new T.Points(
    geometry,
    new T.ShaderMaterial({
      ...common,
      fragmentShader: fragment,
      vertexShader: `
      uniform float time,phase,flash,stars,warmth,height,life;
      uniform vec3 accent,flare,target;
      varying float power;
      varying vec3 tint;
      void main() {
        vec3 s=position;
        vec3 p;
        float size;
        if(gl_VertexID<116) {
          float twinkle=pow(.5+.5*sin(time*(1.2+2.*s.y)+s.z*200.),4.);
          p=vec3((s.x-.5)*27.+sin(s.y*39.+time*.41)*.16, (fract(s.y+time*.013)-.5)*8.,s.z*12.-6.);
          power=(.08+.47*twinkle)*(.55+.55*stars+.35*life);
          tint=mix(accent,vec3(1.,.9,.68),warmth*.6+twinkle*.4);
          size=1.8+twinkle*7.;
        } else {
          float t=clamp(phase*(1.0+s.y*.44),0.,1.);
          float angle=s.x*62.83185;
          float arc=(1.-pow(1.-t,2.))*(.53+s.z*1.59)*(.9+flash*.34);
          p=target+vec3(cos(angle)*arc,sin(angle)*arc+.72*t-1.66*t*t,(s.y-.5)*arc*2.);
          power=flash*pow(1.-t,1.5);
          tint=mix(flare,vec3(1.),s.z*.83);
          size=(4.+s.y*20.)*(1.-t*.82);
        }
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(size*height*.017/max(3.,-view.z),1.,48.);
        gl_Position=projectionMatrix*view;
      }`,
    }),
  );
  sparks.frustumCulled = false;
  scene.add(sparks);

  let frame = 0,
    last = 0,
    onset = -1000,
    state: Lighting | undefined,
    actors: Cast | undefined;
  let lost = false;
  function locate(a: Anchor, depth: number, ratio: number) {
    const scale = span * depth;
    return [
      (a.x - 0.5) * scale * camera.aspect,
      (0.5 - a.feet + a.height * ratio) * scale,
      camera.position.z - depth,
    ] as const;
  }
  function resize(w: number, h: number, cast: Cast) {
    if (!(w && h) || signal.aborted) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1800000 / (w * h)));
    const x = Math.max(1, Math.round(w * dpr)),
      y = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== x || canvas.height !== y) renderer.setSize(x, y, false);
    uniforms.height.value = y;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    actors = cast;
    floor.position.set(...locate(cast.enemy, 13.2, 0));
    const scale = cast.enemy.height * span * 13.2;
    floor.scale.set(scale * 0.51, scale * 0.37, 1);
    wake();
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  function wake() {
    if (!lost && !signal.aborted && actors && state?.visible && !arenaClock.paused.value && !frame)
      frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    if (lost || signal.aborted || !state?.visible || arenaClock.paused.value) return;
    const tick = arenaClock.now();
    const t = (tick - onset) / 590;
    if (t < 1.1 || tick - last >= 1000 / 25 - 1) {
      uniforms.phase.value = Math.max(0, t);
      uniforms.time.value = tick / 1000;
      renderer.render(scene, camera);
      last = tick;
    }
    wake();
  }
  function setState(next: Lighting) {
    state = next;
    uniforms.warmth.value = next.light === 'dusk' ? 1 : 0.28;
    uniforms.stars.value = next.light === 'night' || next.boss === 'eden' ? 1 : 0;
    uniforms.focus.value = next.focused ? 1 : 0;
    uniforms.life.value = next.pressure;
    uniforms.accent.value.set(next.boss === 'zhuangFangyi' ? 0x72deff : next.stellar ? 0xffb563 : 0x35dafa);
    canvas.hidden = lost || !next.visible;
    if (!next.visible) stop();
    else wake();
  }
  function hit(side: 'enemy' | 'player', style: FireStyle, critical: boolean) {
    if (!actors || !state?.visible || lost) return;
    onset = arenaClock.now();
    uniforms.target.value.set(
      ...locate(actors[side], side === 'player' ? 10 : 13.2, side === 'player' && !state.stellar ? 0.7 : 0.58),
    );
    uniforms.flash.value = critical ? 1.6 : 1;
    uniforms.flare.value.set(critical ? 0xffc548 : colors[style]);
    wake();
  }
  function onLost(e: Event) {
    e.preventDefault();
    lost = true;
    stop();
    canvas.hidden = true;
  }
  function onReady() {
    lost = false;
    canvas.hidden = !state?.visible;
    wake();
  }
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onReady);
  signal.addEventListener(
    'abort',
    () => {
      stop();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onReady);
      for (const mesh of [sparks, floor]) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      renderer.dispose();
    },
    { once: true },
  );
  return { resize, setState, hit };
}
