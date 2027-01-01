import type { Intro3DRuntime } from '../shared-three-loader';
import type { ForestState } from '../campus-build-grid';
import { GRID_COLS, GRID_ROWS } from '../campus-build-grid';
import { W, type Pixel } from '../hd2d/glasswork';
import survey from '../campus-build-survey.json' with { type: 'json' };

// The relief camera turns the native pixel crowns toward the viewer, not their roots.
export function treeSprites(T: Intro3DRuntime, forest: ForestState, uniforms: Record<string, { value: unknown }>) {
  const trees = forest.index.trees;
  const slots = new Map<Pixel, [number, number]>();
  const width = 1024;
  let x = 0,
    y = 0,
    line = 0;
  for (const { image } of trees) {
    if (slots.has(image)) continue;
    if (x + image.width > width) {
      y += line;
      line = x = 0;
    }
    slots.set(image, [x, y]);
    line = Math.max(line, image.height);
    x += image.width;
  }
  const height = y + line;
  const rgba = new Uint8Array(width * height * 4);
  for (const [image, [x, y]] of slots) {
    for (let v = 0; v < image.height; v++)
      for (let u = 0; u < image.width; u++) {
        const key = image.color[v * image.width + u];
        if (!key) continue;
        const i = ((y + v) * width + x + u) * 4;
        rgba[i] = key >> 16;
        rgba[i + 1] = key >> 8;
        rgba[i + 2] = key;
        rgba[i + 3] = 255;
      }
  }
  const atlas = new T.DataTexture(rgba, width, height);
  atlas.needsUpdate = true;
  const geometry = new T.BufferGeometry();
  const points = [],
    offset = [],
    uv = [];
  const unit = GRID_COLS / W;
  for (const t of trees) {
    const [x, y] = slots.get(t.image)!;
    const elevation = t.kind === 5 ? -0.27 : t.elevation / survey.unit + 0.065;
    for (const [a, b] of [
      [0, 0],
      [t.image.width, 0],
      [0, t.image.height],
      [t.image.width, t.image.height],
    ]) {
      points.push(t.posX, elevation, t.posZ);
      offset.push((t.left + a - t.x) * unit, (t.y - t.top - b) * unit);
      uv.push((x + a) / width, (y + b) / height);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('offset', new T.Float32BufferAttribute(offset, 2));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const flags = new T.BufferAttribute(new Uint8Array(trees.length * 4), 1);
  geometry.setAttribute('picked', flags);
  function mark(ids: readonly number[]) {
    flags.array.fill(0);
    for (const id of ids) flags.array.fill(1, (id - 1) * 4, id * 4);
    flags.needsUpdate = true;
  }
  const indices = new Uint16Array(trees.length * 6);
  const faces = new T.BufferAttribute(indices, 1);
  geometry.setIndex(faces);
  function update() {
    let n = 0;
    for (const t of trees) {
      if (forest.removed.has(t.id)) continue;
      const k = (t.id - 1) * 4;
      indices[n++] = k;
      indices[n++] = k + 2;
      indices[n++] = k + 1;
      indices[n++] = k + 1;
      indices[n++] = k + 2;
      indices[n++] = k + 3;
    }
    geometry.setDrawRange(0, n);
    faces.needsUpdate = true;
  }
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, crowns: { value: atlas } },
    vertexShader: `
      attribute vec2 offset;
      attribute float picked;
      varying vec2 identity;
      varying vec2 texel;
      varying vec2 foot;
      void main(){
        identity=vec2(float(gl_VertexID/4+1),picked);
        texel=uv;
        foot=position.xz;
        vec4 p=modelViewMatrix*vec4(position,1.);
        p.xy+=offset;
        gl_Position=projectionMatrix*p;
      }
    `,
    fragmentShader: `
      uniform sampler2D crowns;
      uniform sampler2D survey;
      uniform vec2 light;
      uniform vec4 cursor;
      uniform float draft;
      uniform float highlight;
      uniform bool treePass;
      varying vec2 identity;
      varying vec2 texel;
      varying vec2 foot;
      void main(){
        vec4 leaf=texture2D(crowns,texel);
        if(leaf.a<.5)discard;
        if(treePass){
          float id=floor(identity.x+.5);
          gl_FragColor=vec4(mod(id,256.)/255.,floor(id/256.)/255.,0.,1.);
          return;
        }
        vec3 rgb=leaf.rgb*vec3(.98,1.06,1.04);
        rgb*=mix(vec3(1.),vec3(1.13,.77,.66),light.x);
        rgb=mix(rgb,rgb*vec3(.35,.41,.73)+vec3(.015,.042,.125),light.y);
        vec4 cell=texture2D(survey,foot/vec2(${GRID_COLS}.,${GRID_ROWS}.));
        vec2 d=foot-cursor.xy;
        bool inside=all(greaterThanEqual(d,vec2(0.)))&&all(lessThan(d,cursor.zw));
        if(cell.r>.5 && cell.b<.5){
          if(inside&&draft>.1)rgb=mix(rgb,vec3(1.,.53,.08),.8);
          else if(highlight>.5&&(draft<.1||cell.a>.5))rgb=mix(rgb,vec3(1.,.7,.2),.42);
        }
        if(identity.y>.5)rgb=mix(rgb,vec3(1.,.68,.12),.76);
        gl_FragColor=vec4(rgb,1.);
      }
    `,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    update,
    mark,
    dispose() {
      geometry.dispose();
      material.dispose();
      atlas.dispose();
    },
  };
}
