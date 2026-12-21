import { budget, graphics } from "../graphics";
import * as T from "three";
import { flocks } from "./flocks";
import { crossings } from "./crossings";
import { highway, scree, regionPalette, regionSurface } from "./regions";
import type { Decoration } from "./atlasDetail";
import { elevation, grade } from "./contours";
import type { Land } from "./land";
import { channel, th, tw } from "./paint";

const sun = `
uniform float clockTime, wet, dusk;
varying vec3 world;
vec3 daylight(vec3 color,vec3 n){
  float cloud=sin(world.x*.009+clockTime*.17+sin(world.z*.01))*cos(world.z*.008-clockTime*.09);
  float shade=smoothstep(.04,.94,cloud);
  float light=dot(n,normalize(vec3(-.72,.92,.28)));
  vec3 day=vec3(.57,.68,.79)+vec3(.64,.48,.27)*max(0.,light);
  day *= mix(vec3(1.),vec3(.68,.76,.87),shade*.8+wet*.38);
  return color*mix(day,day*vec3(.81,.72,.92),dusk);
}
`;
const soil =
  `
uniform sampler2D ground,grain,borders,occlusion;
uniform vec2 pixel;
varying vec4 bed; varying vec2 coords;
varying vec3 slopes;
` +
  sun +
  regionSurface +
  `
void main(){
  vec3 base=texture2D(ground,coords).rgb;
  vec2 p=world.xz;
  vec4 tint=texture2D(borders,coords);
  vec3 color=terrain(base,p,normalize(slopes));
  float shadow=0.;
  for(int i=1;i<=5;i++){
    float s=float(i);
    float hill=texture2D(occlusion, coords-vec2(1.,.33)*s*pixel).r;
    shadow+=smoothstep(.15,.55,hill-s*.085)*.2;
  }
  color*=mix(vec3(1.),vec3(.39,.50,.70),shadow);
  // Signed distance to the same meandering banks the land generator uses.
  float bank=bed.y-abs(bed.x);
  float light=smoothstep(18.,42.,bed.z);
  if(bank > -12.){
    float shore=1.-smoothstep(.0,10.,abs(bank));
    color=mix(color,ice>.5?vec3(.87,.94,.99):vec3(.22,.15,.12),shore*.64);
    color=mix(color,current(p,bank,light),smoothstep(-2.,4.,bank));
  }
  color=mix(color,tint.rgb,tint.a*smoothstep(-3.,8.,-bank));
  gl_FragColor=vec4(color,1.);
}`;

// Build one indexed relief mesh per viewport. The canopy and crag textures
// wrap over raised, irregular crests. Roots sit in the same heightfield as
// the hills and cast a long shadow on the eastern slope.
function landscape(
  b: Land,
  height: ReturnType<typeof elevation>,
  left: number,
  top: number,
  w: number,
  h: number,
  visible: Decoration[],
) {
  const spacing = w > 2600 ? 16 : 9;
  const x0 = Math.floor(left / spacing) * spacing;
  const y0 = Math.floor((top - 60) / spacing) * spacing;
  const nx = Math.ceil(w / spacing) + 2,
    ny = Math.ceil((h + 120) / spacing) + 2;
  const earth = new T.PlaneGeometry(nx * spacing, ny * spacing, nx, ny);
  const pos = earth.attributes.position;
  const bed = new Float32Array(pos.count * 4);
  for (let j = 0; j <= ny; j++) {
    const y = y0 + j * spacing,
      river = channel(b.chapter, b.cols, y);
    // Unsigned distance avoids interpolating a false crossing halfway
    // between adjacent bridges. Rapids lie 3½ cells downstream.
    let shade = 1e4,
      rapids = 1e4;
    for (const row of b.crossings) {
      const offset = y - (row + 0.5) * th;
      shade = Math.min(shade, Math.abs(offset - 8));
      rapids = Math.min(rapids, Math.abs(offset - 3.5 * th));
    }
    for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i,
        x = x0 + i * spacing;
      const e = height(x, y);
      const above =
        e > 5 ? e * 0.08 * Math.sin(x * 0.31) * Math.cos(y * 0.28) : 0;
      pos.setXYZ(k, x, e + above, y / grade);
      earth.attributes.uv.setXY(k, x / (tw * b.cols), 1 - y / (th * b.rows));
      bed[k * 4] = x - river.x;
      bed[k * 4 + 1] = river.radius;
      bed[k * 4 + 2] = shade;
      bed[k * 4 + 3] = rapids;
    }
  }
  earth.setAttribute("riverBed", new T.BufferAttribute(bed, 4));
  earth.computeVertexNormals();
  const wilds = new T.BufferGeometry();
  const points: number[] = [],
    tex: number[] = [],
    wind: number[] = [],
    ids: number[] = [];
  const X = [0, 415, 831, 1254],
    Y = [0, 412, 814, 1254];
  for (const d of visible) {
    if (!d.wild) continue;
    const { index, px, py, width, flip } = d.wild;
    const rock = index >= 6,
      c = index % 3,
      r = Math.floor(index / 3);
    const n = w > 2600 ? 4 : 8,
      start = points.length / 3;
    const root = height(d.x, d.y);
    for (let j = 0; j <= n; j++) {
      const v = j / n;
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          x = px + width * (u - 0.5);
        const ridge = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        const relief = ridge * (0.25 + 0.06 * Math.sin(i * 3.1 + px + j * 2.7));
        const rise = width * (v * (rock ? 0.92 : 0.78) + relief);
        const z = py / grade + width * (relief * 0.73 - v * 0.48);
        points.push(x, root * 0.3 + rise, z);
        tex.push(
          (X[c] + 4 + (flip ? 1 - u : u) * (X[c + 1] - X[c] - 8)) / 1254,
          1 - (Y[r] + 4 + (1 - v) * (Y[r + 1] - Y[r] - 8)) / 1254,
        );
        wind.push(rock ? 0 : v * v, px, v);
        if (i < n && j < n) {
          const a = start + j * (n + 1) + i;
          ids.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
        }
      }
    }
  }
  wilds.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  wilds.setAttribute("uv", new T.Float32BufferAttribute(tex, 2));
  wilds.setAttribute("wind", new T.Float32BufferAttribute(wind, 3));
  wilds.setIndex(ids);
  wilds.computeVertexNormals();
  return { earth, wilds };
}
export type Highlands = ReturnType<typeof highlands>;
export function highlands(
  canvas: HTMLCanvasElement,
  b: Land,
  land: HTMLCanvasElement,
  tint: HTMLCanvasElement,
  art: { wilds: HTMLImageElement; ground: HTMLImageElement },
  refresh: () => void,
) {
  const mode = graphics();
  canvas.dataset.graphics = mode;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 22000);
  let compiled = true;
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    if (import.meta.env.DEV)
      console.warn(
        gl.getProgramInfoLog(program),
        gl.getShaderInfoLog(vertex),
        gl.getShaderInfoLog(fragment),
      );
    compiled = false;
    console.warn(
      "The landscape shader is unavailable. Showing the painted map.",
    );
  };
  const height = elevation(b);
  const ground = new T.CanvasTexture(land),
    grain = new T.Texture(art.ground),
    grove = new T.Texture(art.wilds);
  grain.wrapS = grain.wrapT = T.MirroredRepeatWrapping;
  grain.needsUpdate = grove.needsUpdate = true;
  const borders = new T.CanvasTexture(tint);
  const canopy = Uint8Array.from(b.surface, (kind) =>
    kind === "rock" ? 255 : kind === "wood" ? 218 : 0,
  );
  const occlusion = new T.DataTexture(canopy, b.cols, b.rows, T.RedFormat);
  occlusion.flipY = true;
  occlusion.minFilter = occlusion.magFilter = T.LinearFilter;
  occlusion.needsUpdate = true;
  const routes = highway(b),
    grit = scree();
  const uniforms = {
    ...regionPalette(b.chapter),
    routes: { value: routes },
    grit: { value: grit },
    ice: { value: Number(b.chapter === 2) },
    province: { value: grain },
    localArt: { value: 0 },
    borders: { value: borders },
    occlusion: { value: occlusion },
    pixel: { value: new T.Vector2(0.47 / b.cols, 0.47 / b.rows) },
    ground: { value: ground },
    grain: { value: grain },
    grove: { value: grove },
    clockTime: { value: 0 },
    wet: { value: 0 },
    dusk: { value: 0 },
    lava: { value: Number(b.chapter === 5) },
  };
  const floor = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
    varying vec2 coords; varying vec4 bed;
    varying vec3 world, slopes;
    attribute vec4 riverBed;
    void main(){
      coords=uv;bed=riverBed;world=position;slopes=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
    }`,
      fragmentShader: soil,
    }),
  );
  const trees = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
    varying vec2 coords; varying vec3 world,slopes;
    attribute vec3 wind;uniform float clockTime, wet;
    varying float tip;
    void main(){
      world=position;
      world.x+=wind.x*(1.15+1.6*wet)*sin(clockTime*2.3+world.z*.025+wind.y*.013);
      coords=uv;slopes=normal;tip=wind.z;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
    }`,
      fragmentShader:
        sun +
        `
    varying vec2 coords; varying vec3 slopes; varying float tip;
    uniform sampler2D grove;
    void main(){
      vec4 c=texture2D(grove,coords);
      if(c.a<.42) discard;
      vec3 n=normalize(slopes);
      vec3 lit=daylight(c.rgb,n);
      gl_FragColor=vec4(lit*(.77+.39*smoothstep(.0,.79,tip)),1.);
    }`,
    }),
  );
  const bridges = crossings(b, uniforms, sun);
  const wildlife = flocks(b);
  scene.add(floor, trees, bridges.group, wildlife.flock);
  let live = true,
    play = false,
    visible = false,
    raf = 0,
    last = 0;
  // Let the relief render immediately. A delayed or missing texture
  // leaves the fully navigable base terrain in place.
  const tile = new T.TextureLoader().load(
    "/atlas/terrain-" + b.chapter + ".webp",
    (tex) => {
      if (!live) return;
      tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
      uniforms.province.value = tex;
      uniforms.localArt.value = 1;
      canvas.dataset.province = String(b.chapter);
      if (canvas.dataset.relief) renderer.render(scene, camera);
    },
    undefined,
    () => {
      if (live) canvas.dataset.province = "base";
    },
  );
  const lost = () => {
    delete canvas.dataset.relief;
    delete canvas.dataset.graphics;
    refresh();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", refresh);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    animate();
  });
  observer.observe(canvas);
  function animate() {
    cancelAnimationFrame(raf);
    if (!play || !visible || !live || !canvas.dataset.relief) return;
    raf = requestAnimationFrame((time) => {
      if (time - last >= 50) {
        uniforms.clockTime.value += Math.min(0.12, (time - last) / 1000);
        last = time;
        wildlife.fly(uniforms.clockTime.value);
        renderer.render(scene, camera);
      }
      animate();
    });
  }
  let frame:
    | { left: number; top: number; w: number; h: number; zoom: number }
    | undefined;
  function project(zoom: number) {
    if (!frame) return;
    const { left, top, w, h } = frame;
    frame.zoom = zoom;
    // Compensate for camera pitch in the frustum, leaving the projected
    // address of each road cell fixed as tall scenery looms on approach.
    const tilt = T.MathUtils.clamp(0.89 - 0.15 * zoom, 0.61, 0.84);
    const half = (h * tilt) / (2 * grade);
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: half,
      bottom: -half,
    });
    const x = left + w / 2,
      z = (top + h / 2) / grade;
    camera.position.set(x, tilt * 9000, z + Math.sqrt(1 - tilt * tilt) * 9000);
    camera.lookAt(x, 0, z);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return {
    zoom(value: number) {
      if (canvas.dataset.relief && frame?.zoom !== value) project(value);
    },
    borders() {
      borders.needsUpdate = true;
      if (canvas.dataset.relief) renderer.render(scene, camera);
    },
    weather(on: boolean, sky: string) {
      play = on;
      uniforms.wet.value = Number(sky === "Rain" || sky === "Snow");
      uniforms.dusk.value = Number(sky === "Eclipse" || sky === "Blood moon");
      if (canvas.dataset.relief) renderer.render(scene, camera);
      animate();
    },
    render(
      left: number,
      top: number,
      w: number,
      h: number,
      cw: number,
      ch: number,
      zoom: number,
      visible: Decoration[],
    ) {
      if (!compiled || renderer.getContext().isContextLost()) return false;
      const size = Math.min(1, Math.sqrt(budget[mode].atlas / (cw * ch)));
      renderer.setSize(Math.round(cw * size), Math.round(ch * size), false);
      Object.assign(canvas.style, {
        left: left + "px",
        top: top + "px",
        width: w + "px",
        height: h + "px",
      });
      const { earth, wilds } = landscape(b, height, left, top, w, h, visible);
      floor.geometry.dispose();
      trees.geometry.dispose();
      floor.geometry = earth;
      trees.geometry = wilds;
      frame = { left, top, w, h, zoom };
      project(zoom);
      if (!compiled || renderer.getContext().isContextLost()) return false;
      canvas.dataset.relief = "ready";
      animate();
      return true;
    },
    dispose() {
      live = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", refresh);
      delete canvas.dataset.relief;
      delete canvas.dataset.graphics;
      for (const m of [floor, trees]) {
        m.geometry.dispose();
        m.material.dispose();
      }
      delete canvas.dataset.province;
      bridges.dispose();
      wildlife.dispose();
      tile.dispose();
      routes.dispose();
      grit.dispose();
      ground.dispose();
      grain.dispose();
      grove.dispose();
      borders.dispose();
      occlusion.dispose();
      renderer.dispose();
    },
  };
}
