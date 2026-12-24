import * as T from "three";
import { noise, randomFor } from "./land";
import { clamp, mix, smooth, type ValleyGround } from "./valleyGround";

// The first and last cells own a half-cell outside their centres. Beyond
// that boundary this relief is decorative, independent of the path grid.
const span = 24;
// A seamless cloud field in the otherwise unused grain alpha channel.
// Bake once across realm changes, without keeping any WebGL objects alive.
let mist: Uint8Array | undefined;
export function mistField() {
  if (mist) return mist;
  const size = 256,
    field = new Float32Array(size * size),
    rng = randomFor(769);
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => rng() - 0.5);
    const amplitude = 0.74 * Math.pow(4 / n, 0.77);
    for (let y = 0; y < size; y++) {
      const j = (y * n) / size,
        b = Math.floor(j),
        z = smooth(j - b);
      const upper = b * n,
        lower = ((b + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const i = (x * n) / size,
          a = Math.floor(i),
          c = (a + 1) % n,
          f = smooth(i - a);
        field[x + y * size] +=
          amplitude *
          mix(
            mix(grid[a + upper], grid[c + upper], f),
            mix(grid[a + lower], grid[c + lower], f),
            z,
          );
      }
    }
  }
  return (mist = Uint8Array.from(field, (f) => 255 * clamp(f + 0.5)));
}

export const veilShader = `
 vec3 mistBank(sampler2D field,vec2 world,float t){
    vec2 flow=vec2(.002,-.0012)*t;
    float swell=texture2D(field,world*.036+flow).a;
    float fold=texture2D(field,world*.079-flow*.61+swell*.16).a;
    float curl=texture2D(field,world*.15+fold*.1+flow*1.6).a;
    float haze=smoothstep(.15,.83,swell*.56+fold*.31+curl*.13);
    return mix(vec3(.002,.006,.014),vec3(.043,.079,.114),haze*haze);
 }
`;
// Shared by estuary and inland tiles, in the same colour space.
export function riverPalette(chapter: number) {
  const [deep, shallows] = [
    [0x114258, 0x55ad9e],
    [0x142f42, 0x5e9483],
    [0x1b4b73, 0x8bcfdb],
    [0x0b4352, 0x4bd0ae],
    [0x1f404c, 0x849f88],
    [0x362a38, 0xb46a47],
  ][chapter] ?? [0x114258, 0x55ad9e];
  return {
    currentDeep: { value: new T.Color(deep) },
    currentBank: { value: new T.Color(shallows) },
  };
}
export const riverShader = `
       uniform vec3 currentDeep,currentBank;
       float ripple(vec2 uv){
        return texture2D(grain,uv).r;
       }
       vec3 riverColour(float rapids,float clarity,float shallows){
       vec2 flow=p.xz*vec2(.047,.079)-vec2(.003,.051)*time;
       float eddy=sin(4.5*p.x+sin(p.z*3.1+time*.86))*.003;
       float r=ripple(flow+eddy);
       float foam=ripple(flow*2.7+vec2(.01*r,time*.033));
       float wave=sin(p.z*11.+p.x*1.5+5.*r-time*4.);
       float n=.70*r+.3*foam+.033*wave;
       // Cross ripples break highlights into short bands. Fade fine detail
       // as the camera rises and keep the bank fixed to the submerged ground.
       float detail=1.-smoothstep(15.,36.,distance(cameraPosition,p));
       float bank=smoothstep(.04,.91,shallows+.17*(r-.5));
       float streak=ripple(vec2(p.x*.095,p.z*.014-time*.07));
       float glint=sin(p.z*19.+p.x*4.4+foam*11.+streak*9.-time*2.6);
       float sun=smoothstep(.817,.966,n+.074*glint)*detail;
       vec3 c=mix(currentDeep,currentBank,.02+.45*bank+.34*smoothstep(.51,.91,n));
       float lace=smoothstep(.68,.92,foam+.081*wave+.046*glint)*smoothstep(.62,1.,bank);
       c+=vec3(.56,.63,.54)*sun+vec3(.29,.38,.35)*lace;
       float plume=clamp((foam-.52)*2.1+(streak-.7)*2.+.14*wave,0.,1.);
       c=mix(c,vec3(.70,.83,.80),rapids*(.25+.71*plume));
       c=mix(c,c*vec3(.29,.46,.74)+vec3(.26,.41,.62)*sun,night);
       c=mix(mistBank(grain,p.xz,time),c,clarity);
       return c;
       }
`;
const depths = [
  0, 0.14, 0.32, 0.52, 0.76, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.8, 3.1, 3.4,
  3.7, 4, 4.35, 4.7, 5.1, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 10, 11, 12, 14, 17,
  22, 32, 49, 74, 112,
];
export type CoastSide = "west" | "east" | "north" | "south";
const sides: CoastSide[] = ["west", "east", "north", "south"];
function horizontal(side: CoastSide) {
  return side === "north" || side === "south";
}

// Unscouted tiles have no terrain data. Give the rim a neutral silhouette
// from the public map seed alone. It never uses the hidden surface or sites.
export function fogRidge(v: ValleyGround, x: number, z: number, light: number) {
  if (light >= 0.45) return 0;
  const d = Math.min(x + 0.5, z + 0.5, v.b.cols - 0.5 - x, v.b.rows - 0.5 - z);
  if (d > 7) return 0;
  const peak =
    0.85 +
    0.49 * noise(x * 0.87, z * 0.87, v.seed + 29) +
    0.19 * noise(x * 2, z * 2, v.seed + 2);
  return (
    Math.max(0.18, peak) *
    smooth(clamp(1 - d / 7)) *
    (1 - smooth(clamp(light / 0.45)))
  );
}

// Detail changes with zoom. Adjacent meshes always meet at half-cell
// anchors, including when a high detail tile meets a mist tile.
export function joinEdge(
  p: T.BufferAttribute | T.InterleavedBufferAttribute,
  offset: number,
  stride: number,
  segments: number,
  interval: number,
) {
  for (let i = 0; i < segments; i += interval) {
    const first = offset + i * stride,
      a = p.getY(first),
      b = p.getY(first + interval * stride);
    for (let j = 1; j < interval; j++)
      p.setY(first + j * stride, mix(a, b, j / interval));
  }
}

export function coastline(v: ValleyGround, side: CoastSide, start: number) {
  const { cols, rows, chapter } = v.b;
  const alongX = horizontal(side);
  const length = alongX ? cols : rows;
  const end = Math.min(length, start + span);
  const n = (end - start) * 4;
  const geo = new T.PlaneGeometry(1, 1, n, depths.length - 1);
  const p = geo.attributes.position,
    uv = geo.attributes.uv;
  const outlet = new Float32Array(p.count);
  const read = v.terrainSampler();
  // At each corner the neighbouring panels share the diagonal. Spread
  // its extra width over the first eight cells instead of one long face.
  for (let i = 0; i <= n; i++) {
    const u = start + i / 4;
    const spread = clamp(1 - (length - u) / 8) - clamp(1 - u / 8);
    const edgeX = alongX ? u - 0.5 : side === "west" ? -0.5 : cols - 0.5;
    const edgeZ = !alongX ? u - 0.5 : side === "north" ? -0.5 : rows - 0.5;
    const { ground: land, river, light } = read(edgeX, edgeZ);
    const ground = land + fogRidge(v, edgeX, edgeZ, light);
    const mouth = smooth(clamp(-ground * 3));
    const shore =
      ground +
      Math.max(0, ground - 0.49) *
        0.16 *
        Math.sin(47 * edgeX + 77 * edgeZ) *
        Math.cos(22 * edgeX - 32 * edgeZ);
    for (let j = 0; j < depths.length; j++) {
      const d = depths[j];
      const x = edgeX + d * (alongX ? spread : side === "west" ? -1 : 1);
      const z = edgeZ + d * (!alongX ? spread : side === "north" ? -1 : 1);
      const k = i + j * (n + 1);
      const water = river * (1 - smooth(clamp(d / 10))) - 0.035;
      let h = -6;
      if (d < 14) {
        const ridge = noise(x * 1.72, z * 1.72, v.seed + 14);
        const grit = noise(x * 5.6, z * 5.6, v.seed + 56);
        const mass = noise(x * 0.62, z * 0.62, v.seed);
        const ledge = 1.38 + mass * 0.56 + ridge * 0.42 + grit * 0.17;
        const stacks = (ridge * 0.68 + mass * 0.53 + grit * 0.22 - 1.11) * 1.32;
        const rough = Math.max(
          (ledge - d) * 1.28,
          stacks - 0.18 * Math.max(0, d - 6),
        );
        const bank = rough > 0 ? rough * (chapter === 4 ? 1.54 : 1) : rough;
        h = mix(
          shore + 0.035,
          bank - mouth * (1 - smooth(clamp(d / 4))) * 2.7,
          smooth(clamp(d / 1.26)),
        );
        h = mix(h, -6, smooth(clamp((d - 8) / 6)));
      }
      // Carry the current beyond the boundary and feather it out to sea.
      outlet[k] =
        Math.min(1, light * 2.22) *
        smooth(clamp((0.36 - ground) / 0.38)) *
        (1 - smooth(clamp((d - 0.18) / 2.75)));
      p.setXYZ(k, x, water + Math.max(0, h), z);
      uv.setXY(k, h, mix(light, 1, smooth(clamp(d / 3.5))));
    }
  }
  joinEdge(p, 0, 1, n, 2);
  geo.setAttribute("outlet", new T.BufferAttribute(outlet, 1));
  geo.deleteAttribute("normal");
  return geo;
}

// One material, a shared grain map and the same clock as the river.
// The signed rock height drives the shoal colour and breaking waves.
function breakers(
  v: ValleyGround,
  grain: T.Texture,
  time: { value: number },
  night: number,
) {
  const winter =
    v.b.chapter === 2 || v.sky.season === "Winter" || v.sky.weather === "Snow";
  const burnt = v.b.chapter === 5;
  const [deep, shoal, rock, cap] = [
    [0x102e43, 0x37868a, 0x524f49, 0x788352],
    [0x101f35, 0x366865, 0x423e46, 0x648451],
    [0x152d49, 0x71b4ca, 0x54788f, 0xe3f6ff],
    [0x112941, 0x24af99, 0x5d6371, 0x8db061],
    [0x142332, 0x44797a, 0x794635, 0xcd9257],
    [0x211c2b, 0x714037, 0x382a2b, 0x944029],
  ][v.b.chapter];
  return new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      time,
      night: { value: night },
      ...riverPalette(v.b.chapter),
      deep: { value: new T.Color(deep) },
      shoal: { value: new T.Color(shoal) },
      rock: { value: new T.Color(rock) },
      cap: { value: new T.Color(winter ? 0xdef2ff : cap) },
      ember: { value: burnt ? 1 : 0 },
    },
    side: T.DoubleSide,
    vertexShader: `
    varying vec3 p;
    varying vec2 coast;
    varying float estuary;
    attribute float outlet;
    void main(){
      p=position;
      estuary=outlet;
      coast=uv;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    ${veilShader}
    uniform sampler2D grain;
    uniform vec3 deep,shoal,rock,cap;
    uniform float time,night,ember;
    varying vec2 coast;
    varying float estuary;
    varying vec3 p;
    ${riverShader}
    float sampleGrain(vec2 pos){return texture2D(grain,pos).r;}
    void main(){
      vec2 q=p.xz;
      float farMist=smoothstep(14.,65.,distance(cameraPosition,p));
      vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
      if(normal.y<0.)normal=-normal;
      float swash=sampleGrain(q*.013+vec2(time*.004,-time*.003));
      float ripple=sampleGrain(q*vec2(.056,.136)+vec2(.002,-.018)*time+.004*swash);
      float chop=sampleGrain(q*vec2(.093,.27)+vec2(-.008,.026)*time);
      float tide=coast.x+(swash-.75)*.75+.047*sin(time*1.7+q.y*2.);
      float visibility=min(1.,coast.y*2.23);
      float light=.78+.22*visibility;
      float reef=smoothstep(-3.,.25,tide+.42*(ripple-.75));
      float wave=sin(14.*tide-2.2*time+swash*9.+ripple*3.);
      float spray=smoothstep(.72,1.06, .46*ripple+.54*chop+.14*wave);
      vec3 sea=mix(deep,shoal,reef*.87);
      sea*=.74+.28*ripple+.15*sin(q.x*.74+q.y*2.+swash*4.+time*.56);
      float glitter=smoothstep(.89,.97,ripple*.56+.44*chop);
      sea+=vec3(.41,.52,.54)*glitter;
      float foam=(1.-smoothstep(.0,1.25,abs(tide)))*(.17+.85*spray);
      vec3 froth=mix(vec3(.77,.94,.96),vec3(1.,.185,.016),ember);
      sea=mix(sea,froth,clamp(foam,0.,1.));
      float bands=sampleGrain(q*.065+p.y*.19);
      float layers=sin(p.y*26.+swash*8.+bands*1.4);
      float face=.26+.85*max(dot(normal,normalize(vec3(-.72,.8,-.52))),0.);
      vec3 cliff=mix(rock,cap,smoothstep(.47,.95,normal.y+bands*.34-.15));
      cliff*=face*(.45+.73*bands+.15*layers)*mix(.49,1.,smoothstep(.05,.81,tide));
      vec3 col=mix(sea,cliff,smoothstep(-.02,.105,tide));
      col*=light*mix(vec3(1.),vec3(.32,.44,.69),night);
      col+=ember*froth*foam*(1.-smoothstep(0.,.11,tide))*.48;
      col=mix(col,deep+vec3(.046,.065,.09)*(1.-night),farMist*.72);
      if(visibility<1.)col=mix(mistBank(grain,q,time),col,smoothstep(.0,.98,visibility));
      if(estuary>.001)col=mix(col,riverColour(0.,coast.y,0.),estuary);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  });
}
export function outerSea(
  scene: T.Scene,
  v: ValleyGround,
  grain: T.Texture,
  time: { value: number },
  night: number,
) {
  const coast = breakers(v, grain, time, night);
  const live = new Map<string, T.Mesh>();
  function view(x: number, z: number, radius: number) {
    const keep = new Set<string>();
    for (const side of sides) {
      const across = horizontal(side);
      const distance =
        side === "west"
          ? x + 0.5
          : side === "east"
            ? v.b.cols - 0.5 - x
            : side === "north"
              ? z + 0.5
              : v.b.rows - 0.5 - z;
      if (distance > radius + 8) continue;
      const focus = (across ? x : z) + 0.5;
      const length = across ? v.b.cols : v.b.rows;
      const margin = radius + 10;
      const first = Math.max(0, Math.floor((focus - margin) / span) * span);
      for (
        let start = first;
        start < Math.min(length, focus + margin);
        start += span
      ) {
        const key = side + start;
        keep.add(key);
        if (live.has(key)) continue;
        const mesh = new T.Mesh(coastline(v, side, start), coast);
        mesh.name = "Outer sea " + key;
        live.set(key, mesh);
        scene.add(mesh);
      }
    }
    for (const [key, mesh] of live)
      if (!keep.has(key)) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        live.delete(key);
      }
  }
  function dispose() {
    for (const mesh of live.values()) {
      scene.remove(mesh);
      mesh.geometry.dispose();
    }
    live.clear();
    coast.dispose();
  }
  return { view, dispose };
}
