import { timberYard } from "./timberYard";
import * as T from "three";
import { valleyBatches, type Placement } from "./valleyBatches";
import { noise, randomFor } from "./land";
import {
  clamp,
  coordinate,
  smooth,
  type ValleyGround,
  type Chart,
} from "./valleyGround";
import { estateYard, extractionSite } from "./estateYard";
import { dragonGate, furnace } from "./dragonGate";
import { farmstead } from "./farmstead";
import { rivalCitadel } from "./rivalCitadel";
import { landmark } from "./valleyBuildings";
import {
  broadleaf,
  windSails,
  outcrop,
  countryside,
  cropland,
  highway,
} from "./countryside";
import {
  fogRidge,
  joinEdge,
  mistField,
  veilShader,
  riverPalette,
  riverShader,
  outerSea,
} from "./valleyCoast";
import { home } from "./realms";
import { disposeScene } from "../arena/forge";

const tau = Math.PI * 2;
const colour = (hex: number) => new T.Color(hex);
type Shade = number | T.Color;
function pine() {
  const p: number[] = [],
    c: number[] = [],
    r = randomFor(4512);
  for (let j = 0; j < 7; j++) {
    const radius = 0.49 - 0.055 * j,
      low = 0.09 + j * 0.12;
    for (let i = 0; i < 9; i++) {
      const a = (tau * (i + j * 0.47)) / 9,
        b = a + tau / 9 + 0.08,
        s = radius * (0.68 + r() * 0.36);
      const y = low + r() * 0.06;
      p.push(
        0,
        low + 0.24 - j * 0.013,
        0,
        Math.sin(a) * s,
        y,
        Math.cos(a) * s,
        Math.sin((a + b) / 2) * radius,
        y - 0.055,
        Math.cos((a + b) / 2) * radius,
        0,
        low + 0.24 - j * 0.013,
        0,
        Math.sin((a + b) / 2) * radius,
        y - 0.055,
        Math.cos((a + b) / 2) * radius,
        Math.sin(b) * s,
        y + 0.03,
        Math.cos(b) * s,
      );
      const l = 0.29 + j * 0.156 + r() * 0.24;
      for (let q = 0; q < 6; q++) {
        const tone = l * (q % 3 === 0 ? 1.18 : 0.82);
        c.push(tone * (0.84 + j * 0.054), tone, tone * (1.12 - j * 0.05));
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

// Neutral mortar, worn stone edges and overlapping slate. The instance
// colour supplies the realm tint. Only the landmark batch needs these maps.
function courses(roof: boolean) {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    rand = randomFor(84);
  const cell = roof ? 16 : 32,
    row = roof ? 16 : 12.8;
  const wash = Array.from({ length: 400 }, () => rand() * 17);
  for (let i = 0; i < n * n; i++) {
    const y = Math.floor(i / n),
      tier = Math.floor(y / row);
    const x = ((i % n) + ((tier % 2) * cell) / 2) % n;
    const h = y - tier * row,
      u = x % cell,
      tile = (tier * n) / cell + Math.floor(x / cell);
    const seam = u < 1.6 || h < 1.5;
    const shade = seam ? 151 : roof ? 194 + (36 * h) / row : h < 3 ? 246 : 224;
    const value = shade + rand() * 22 - wash[tile];
    data.set([value, value, value, 255], 4 * i);
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// Batch the many small, differently tinted details by silhouette.
export function pieces(
  parent: T.Object3D,
  wind?: { value: number },
  grain?: T.Texture,
  stream?: ReturnType<typeof valleyBatches>,
) {
  const shapes = {
    pine,
    dragonGate,
    oak: broadleaf,
    cliff: outcrop,
    sails: windSails,
    tuft: () => {
      const a: number[] = [];
      for (let j = 0; j < 7; j++) {
        const angle = j * 2.39,
          x = Math.cos(angle),
          z = Math.sin(angle);
        a.push(
          0.31 * x - 0.12 * z,
          0,
          0.31 * z + 0.12 * x,
          0.31 * x + 0.12 * z,
          0,
          0.31 * z - 0.12 * x,
          0.58 * x,
          0.52 + j * 0.075,
          0.58 * z,
        );
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
      g.computeVertexNormals();
      return g;
    },
    stone: () => new T.DodecahedronGeometry(0.55, 0),
    block: () => new T.BoxGeometry(),
    pane: () => new T.BoxGeometry(),
    roof: () => new T.ConeGeometry(0.74, 1, 4, 1, false, Math.PI / 4),
    spire: () => new T.ConeGeometry(0.5, 1, 8),
    tower: () => new T.CylinderGeometry(0.5, 0.53, 1, 10),
    masonry: () => new T.CylinderGeometry(0.5, 0.53, 1, 16),
    hall: () => new T.BoxGeometry(),
  };
  type Shape = keyof typeof shapes;
  const groups = new Map<Shape, Placement[]>();
  const o = new T.Object3D();
  function place(
    kind: Shape,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: Shade,
    yaw = 0,
    tilt = 0,
  ) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(0, yaw, tilt);
    o.updateMatrix();
    if (!groups.has(kind)) groups.set(kind, []);
    groups.get(kind)!.push({ m: o.matrix.clone(), c: new T.Color(tint) });
  }
  function prototypeFor(kind: Shape) {
    const geo = shapes[kind]();
    if (kind === "pane")
      return new T.Mesh(geo, new T.MeshBasicMaterial({ toneMapped: false }));
    const material = new T.MeshStandardMaterial({
      roughness: 0.93,
      map:
        kind === "masonry" || kind === "hall"
          ? courses(false)
          : kind === "roof" || kind === "spire"
            ? courses(true)
            : null,
      vertexColors:
        kind === "pine" ||
        kind === "oak" ||
        kind === "cliff" ||
        kind === "sails" ||
        kind === "dragonGate",
      flatShading: true,
      side: kind === "pine" || kind === "tuft" ? T.DoubleSide : T.FrontSide,
    });
    if (kind === "dragonGate") furnace(material, wind ?? { value: 0 }, grain);
    // Bend crowns in world space after instance rotation. The base stays
    // planted and the same gust travels across streamed tile boundaries.
    if (wind && (kind === "pine" || kind === "oak" || kind === "tuft")) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.windTime = wind;
        shader.vertexShader =
          "uniform float windTime;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            `
        vec4 mvPosition=instanceMatrix*vec4(transformed,1.);
        vec2 grove=instanceMatrix[3].xz;
        float gust=sin(dot(grove,vec2(.62,.27))-windTime*1.65);
        float flutter=sin(dot(grove,vec2(2.5,-1.7))-windTime*3.1+position.y);
        float bend=max(0.,position.y);
        mvPosition.xz+=bend*bend*vec2(.046,.021)*(.32+gust+.36*flutter);
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;
        `,
          );
      };
    }
    // Borrow the terrain grain. The landscape owns it across tile changes.
    if (
      grain &&
      (kind === "oak" ||
        kind === "pine" ||
        kind === "cliff" ||
        kind === "block")
    ) {
      const shade = material.onBeforeCompile.bind(material);
      const rock = kind === "cliff",
        building = kind === "block";
      material.customProgramCacheKey = () => "valley-" + kind;
      material.onBeforeCompile = (shader, renderer) => {
        shade(shader, renderer);
        shader.uniforms.surfaceGrain = { value: grain };
        shader.vertexShader =
          "varying vec3 natural;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nnatural=position;",
          );
        shader.fragmentShader =
          "uniform sampler2D surfaceGrain;varying vec3 natural;\n" +
          shader.fragmentShader.replace(
            "#include <map_fragment>",
            `
            vec2 grainUV=natural.xz+natural.y*vec2(.31,.77);
            float coarse=texture2D(surfaceGrain,grainUV*.091).r;
            float speck=texture2D(surfaceGrain,grainUV*.29).r;
            ${
              rock
                ? `
              float split=fract(natural.y*4.8+natural.x*1.72+natural.z*.48+coarse*1.07+speck*.22);
              float crack=1.-.29*smoothstep(.74,.99,split);
              diffuseColor.rgb*=crack*(.24+coarse*.7+speck*.56);
              diffuseColor.rgb*=mix(vec3(1.),vec3(.87,.98,.79),smoothstep(.38,.57,natural.y)*smoothstep(.45,.8,coarse));`
                : building
                  ? `
              float seam=fract((natural.x+natural.y+natural.z)*9.);
              diffuseColor.rgb*=(.73+.37*speck)*(1.-.19*smoothstep(.79,.99,seam));`
                  : `
              float fleck=smoothstep(.56,.86,coarse*.74+.26*speck);
              diffuseColor.rgb*=mix(vec3(.49,.57,.60),vec3(1.67,1.49,1.17),fleck);
              diffuseColor.rgb+=vec3(.016,.012,.002)*fleck;
            `
            }
          `,
          );
      };
    }
    return new T.Mesh(geo, material);
  }
  function finish() {
    for (const [kind, batch] of groups) {
      if (stream && parent instanceof T.Group) {
        stream.add(kind, parent, batch, () => prototypeFor(kind));
        continue;
      }
      const { geometry, material } = prototypeFor(kind);
      const mesh = new T.InstancedMesh(geometry, material, batch.length);
      mesh.name = kind;
      batch.forEach((v, i) => {
        mesh.setMatrixAt(i, v.m);
        mesh.setColorAt(i, v.c);
      });
      mesh.receiveShadow = true;
      mesh.castShadow = kind !== "tuft";
      parent.add(mesh);
    }
    groups.clear();
  }
  return { place, finish };
}
function grainTexture() {
  const size = 256,
    data = new Uint8Array(size * size * 4),
    r = randomFor(78),
    cloud = mistField();
  for (let i = 0; i < size * size; i++) {
    const v = r() ** 2;
    const shade = 140 + 90 * r() + 25 * Math.sin((i / size) * 6.28 * 6) * v;
    data.set([shade, shade, shade * 0.94, cloud[i]], i * 4);
  }
  const t = new T.DataTexture(data, size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
const range = 12;
const closeSteps = 8;
// A crossing can span a hundred cells in one frame. Only the ground grid
// needs a lighter first pass. Keep the same roads, shore seams and fog,
// and leave all trees, water and pickable meshes in place when refining.
type Patch = {
  west: number;
  north: number;
  width: number;
  depth: number;
  autumn: boolean;
  snow: boolean;
  burnt: boolean;
};
function surfaceGeometry(v: ValleyGround, patch: Patch, steps: number) {
  const { west, north, width, depth, autumn, snow, burnt } = patch;
  const { seed } = v;
  const nx = width * steps,
    nz = depth * steps;
  const geo = new T.PlaneGeometry(width, depth, nx, nz);
  const pos = geo.attributes.position,
    uv = geo.attributes.uv;
  const colours = new Float32Array(pos.count * 3);
  // Keep the original eight bytes per vertex and one upload. Ground
  // elevation fits ±8 cells, track intensity 0–1.27. Decode in the vertex
  // shader before interpolating, including across detail boundaries.
  const country = new Int16Array(pos.count * 4);
  const meadow = colour(
      snow
        ? 0xb7d2dc
        : burnt
          ? 0xa37340
          : autumn
            ? 0xb79650
            : v.sky.season === "Summer"
              ? 0xb0a050
              : 0x87964e,
    ),
    leaf = colour(snow ? 0x71879a : burnt ? 0x564835 : 0x334629),
    crag = colour(snow ? 0xaec2ce : 0x888473),
    high = colour(0xe6e5d4),
    mud = colour(0x756344),
    path = colour(snow ? 0xb19a80 : 0xceaa71),
    dark = colour(0x182b3c);
  const c = new T.Color();
  const readVertex = v.terrainSampler();
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = west + i / steps,
        z = north + j / steps,
        k = i + j * (nx + 1);
      const {
        light: a,
        ground: base,
        river,
        track,
        approach,
        harvest,
        shelter,
      } = readVertex(x, z);
      const ridge = fogRidge(v, x, z, a);
      const g = base + ridge;
      const wobble = Math.sin(47 * x + 77 * z) * Math.cos(22 * x - 32 * z);
      const y = g + Math.max(0, g - 0.49) * 0.16 * wobble;
      pos.setXYZ(k, x, y + river, z);
      uv.setXY(k, x * 0.45, z * 0.45);
      c.copy(meadow).lerp(
        leaf,
        clamp(
          (noise(x * 1.7, z * 1.7, seed) + 2) * 0.13 +
            0.28 * (g > 0.51 ? 1 : 0),
        ),
      );
      c.lerp(mud, clamp((0.14 - y) * 6))
        .lerp(crag, clamp((g - 0.52) * 1.8))
        .lerp(high, clamp((g - 1.6) * 1.7 + wobble * 0.32));
      const field =
        a < 0.44
          ? -smooth(1 - a / 0.44)
          : harvest * (1 - smooth(clamp(track * 2.7)));
      country[4 * k] = field * 32767;
      country[4 * k + 1] = clamp(g, -8, 8) * (32767 / 8);
      country[4 * k + 2] = track * (32767 / 2);
      country[4 * k + 3] = approach * 32767;
      const rut = track + wobble * 0.047;
      c.lerp(mud, smooth(clamp((rut - 0.41) * 4))).lerp(
        path,
        smooth(clamp((rut - 0.63) * 4)),
      );
      c.multiplyScalar(
        0.94 +
          noise(x * 6, z * 6, 7) * 0.078 +
          wobble * 0.1 +
          Math.sin(2.4 * x + z) * 0.065,
      );
      c.r *= 1 - shelter;
      c.g *= 1 - shelter * 0.9;
      c.b *= 1 - shelter * 0.58;
      c.lerp(dark, 1 - smooth(a));
      if (ridge > 0) c.lerp(crag, 0.11 * clamp(ridge));
      c.toArray(colours, k * 3);
    }
  if (steps > 2) {
    joinEdge(pos, 0, 1, nx, steps / 2);
    joinEdge(pos, (nx + 1) * nz, 1, nx, steps / 2);
    joinEdge(pos, 0, nx + 1, nz, steps / 2);
    joinEdge(pos, nx, nx + 1, nz, steps / 2);
  }
  geo.setAttribute("countryData", new T.BufferAttribute(country, 4, true));
  geo.setAttribute("color", new T.BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  return geo;
}

function hills(
  v: ValleyGround,
  x0: number,
  z0: number,
  detail: boolean,
  grain: T.Texture,
  daylight: { value: number },
  stream: ReturnType<typeof valleyBatches>,
  unseen: boolean,
  preview: boolean,
  compact: boolean,
) {
  const { b, seed } = v;
  const group = new T.Group();
  const autumn = v.sky.season === "Autumn",
    snow =
      b.chapter === 2 || v.sky.season === "Winter" || v.sky.weather === "Snow",
    burnt = b.chapter === 5;
  const { place, finish } = pieces(group, daylight, grain, stream);
  const steps = unseen ? 2 : detail ? closeSteps : 4;
  // Finish the final tile at the playable half-cell instead of extending
  // a partial tile several cells into the sea.
  const west = x0 === 0 ? -0.5 : x0,
    north = z0 === 0 ? -0.5 : z0;
  const width = Math.min(x0 + range, b.cols - 0.5) - west;
  const depth = Math.min(z0 + range, b.rows - 0.5) - north;
  const patch = { west, north, width, depth, autumn, snow, burnt };
  const draft = preview && !unseen;
  const geo = surfaceGeometry(v, patch, draft ? 2 : steps);
  const r = randomFor(seed + x0 * 31 + z0 * 933);
  const high = colour(0xe6e5d4);
  let wet = false;
  const earth = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: v.sky.weather === "Rain" ? 0.48 : 1,
      map: grain,
    }),
  );
  earth.material.onBeforeCompile = (shader) => {
    shader.uniforms.daylight = daylight;
    shader.uniforms.winter = { value: snow ? 1 : 0 };
    shader.uniforms.province = { value: b.chapter };
    shader.vertexShader =
      "attribute vec4 countryData; varying vec4 country;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncountry=countryData*vec4(1.,8.,2.,1.);",
      );
    shader.fragmentShader =
      veilShader +
      "uniform float daylight, winter, province; varying vec4 country;\n" +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
       vec2 q=vMapUv;
       vec3 t=texture2D(map,q).rgb;
       float tufts=texture2D(map,q*.28).r;
       vec2 wind=q*.71+daylight*vec2(.015,-.009);
       float cloud=sin(wind.x+cos(wind.y*1.71))*cos(wind.y*1.44-wind.x*.52);
       float shade=smoothstep(.03,.94,cloud+.21*sin(wind.y*3.+wind.x*1.45));
       vec3 sky=mix(vec3(1.055,1.02,1.),vec3(.55,.65,.82),shade);
       diffuseColor.rgb*=t*(.53+tufts*.65)*sky;
       ${cropland}
       ${highway}
     `,
      )
      .replace(
        "#include <tonemapping_fragment>",
        `#include <tonemapping_fragment>
     if(country.x<0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,mistBank(map,land,daylight),-.91*country.x);
    `,
      );
  };
  earth.receiveShadow = true;
  group.add(earth);
  const wood =
    autumn && !snow
      ? [0x9f4d24, 0xb57926, 0xd19331, 0x6a5421, 0x274938, 0x774524]
      : [0x1d4838, 0x235b46, 0x426e45, 0x536731, 0x274938, 0x456349];
  // The same seed gives a different mix of trees in each realm.
  // Starfall has high spreading crowns, Frosthaven spindly firs.
  const forest = [
    { oak: 0.03, reach: 1, hue: 0x84a640 },
    { oak: -0.52, reach: 1.05, hue: 0x638962 },
    { oak: -2, reach: 1.1, hue: 0x94afba },
    { oak: 0.67, reach: 1.23, hue: 0x47ab86 },
    { oak: -0.78, reach: 0.94, hue: 0xb7823c },
    { oak: -0.19, reach: 0.85, hue: 0xc04919 },
  ][b.chapter];
  const verge = countryside(v, place, detail, snow, autumn);
  for (let z = z0; z < z0 + range; z++)
    for (let x = x0; x < x0 + range; x++) {
      const k = v.cell(x, z);
      if (k < 0 || !v.known(k)) continue;
      const kind = b.surface[k],
        y = v.height(x, z);
      const light = v.light(x, z);
      verge(k, x, z, light);
      if (kind === "water" || kind === "bridge") wet = true;
      if (kind === "wood") {
        const trees = detail ? 5 : 2;
        for (let i = 0; i < trees; i++) {
          const a = x + (r() - 0.5) * 0.88,
            d = z + (r() - 0.5) * 0.88;
          const age = r(),
            stand =
              Math.sin(x * 0.71 + z * 0.55) + Math.cos(x * 0.46 - z * 0.5),
            broad =
              !snow &&
              (stand + forest.oak > (i - 2) * 0.42 || (i === 2 && !burnt)),
            h =
              (0.63 + age * 1.16 + 0.19 * stand) *
              (detail ? 1 : 1.17) *
              forest.reach,
            width =
              (0.68 + 0.21 * Math.sin(a * 7 + d * 11) + (broad ? 0.12 : 0)) *
              Math.sqrt(h);
          const l = v.height(a, d);
          const shade = colour(
            wood[Math.floor(r() * wood.length)],
          ).multiplyScalar(light);
          if (snow) shade.lerp(high, 0.24 + r() * 0.49);
          else if (broad || burnt)
            shade.lerp(
              colour(autumn ? 0xd69426 : forest.hue),
              0.21 + 0.53 * age,
            );
          if (!broad && detail)
            place("tower", a, l + 0.1, d, 0.072, 0.46, 0.072, 0x392615);
          place(
            broad ? "oak" : "pine",
            a,
            l - 0.04,
            d,
            width,
            h,
            width * (0.77 + 0.3 * age),
            shade,
            r() * tau,
            0.085 * Math.sin(2 * a + d),
          );
        }
      } else if (kind === "rock") {
        for (let i = 0; i < (detail ? 3 : 1); i++) {
          const a = x + r() - 0.5,
            d = z + r() - 0.5;
          const h = 0.76 + r() * 0.76,
            peak = i === 0;
          // Omit one shoulder on narrow views. Consume the same samples
          // so resizing never moves trees or changes the remaining crags.
          const shade = 0.54 + r() * 0.72,
            turn = r() * tau,
            lean = (r() - 0.5) * 0.49;
          if (compact && i === 2) continue;
          place(
            "cliff",
            a,
            v.height(a, d) - 0.12,
            d,
            h * (peak ? 0.98 : 0.78),
            h * (peak ? (snow ? 2.21 : 1.88) : 1.22),
            h * (peak ? 1.18 : 0.92),
            colour(
              snow
                ? 0xbdccd8
                : burnt
                  ? 0x674139
                  : b.chapter === 4
                    ? 0x926b53
                    : 0x777368,
            ).multiplyScalar(shade * light),
            turn,
            lean,
          );
        }
      } else if (kind === "bridge") {
        const level = v.river(x, z);
        for (const s of [-1, 1]) {
          if (b.surface[k + s] === "bridge") continue;
          const bank = v.height(x + s, z),
            rise = bank - level - 0.3;
          place(
            "block",
            x + s * 0.76,
            level + 0.248 + rise * 0.5,
            z,
            0.59,
            0.11,
            0.73,
            0x765034,
            0,
            s * Math.atan2(rise, 0.56),
          );
          for (const d of [-1, 1])
            place(
              "stone",
              x + s * 0.7,
              level + 0.088,
              z + d * 0.47,
              0.49,
              0.5,
              0.38,
              0x6a6859,
              r(),
              r() * 0.34,
            );
        }
        for (let i = 0; i < 5; i++) {
          place(
            "block",
            x + i * 0.2 - 0.4,
            level + 0.24,
            z,
            0.191,
            0.11,
            0.73,
            colour(0x97633b).multiplyScalar(0.69 + r() * 0.53),
          );
        }
        for (const s of [-1, 1]) {
          if (b.surface[k - 1] !== "bridge" || b.surface[k + 1] !== "bridge") {
            const bank = x + (b.surface[k - 1] !== "bridge" ? -0.37 : 0.37);
            place(
              "tower",
              bank,
              level + 0.31,
              z + s * 0.43,
              0.24,
              0.92,
              0.24,
              0x918475,
            );
            place(
              "tower",
              bank,
              level + 0.78,
              z + s * 0.43,
              0.31,
              0.095,
              0.31,
              0xc0ad8e,
            );
            place(
              "block",
              bank,
              level + 0.92,
              z + s * 0.43,
              0.107,
              0.22,
              0.107,
              0xffbd49,
            );
            place(
              "block",
              bank,
              level + 1.04,
              z + s * 0.43,
              0.17,
              0.052,
              0.17,
              0x453123,
            );
          }
          place(
            "block",
            x,
            level + 0.44,
            z + s * 0.34,
            1,
            0.048,
            0.042,
            0x643a20,
          );
          place(
            "block",
            x,
            level + 0.17,
            z + s * 0.32,
            1,
            0.12,
            0.083,
            0x392818,
          );
          for (const a of [-0.25, 0.25])
            place(
              "block",
              x + a,
              level + 0.14,
              z + s * 0.34,
              0.075,
              0.75,
              0.075,
              0x62422a,
            );
        }
      } else if (kind === "water" && detail) {
        for (const s of [-1, 1]) {
          if (
            !v.known(k + s) ||
            b.surface[k + s] === "water" ||
            b.surface[k + s] === "bridge"
          )
            continue;
          for (let i = 0; i < 8; i++) {
            const a = x + s * (0.41 + 0.24 * r()),
              d = z + r() - 0.5,
              h = 0.078 + r() * 0.29;
            place(
              "stone",
              a,
              Math.max(v.river(a, d) - 0.065, v.height(a, d) - 0.03),
              d,
              h * 1.36,
              h,
              h * 1.12,
              colour(0x767569).multiplyScalar(0.52 + r() * 0.55),
              r() * tau,
              r() - 0.5,
            );
          }
        }
      } else if (detail && kind !== "wall" && v.harvest(x, z) < 0.54) {
        for (let i = 0; i < 2; i++) {
          const a = x + r() - 0.5,
            d = z + r() - 0.5;
          const h = 0.014 + r() * 0.053;
          if (v.track(a, d) > 0.71) continue;
          place(
            "stone",
            a,
            v.height(a, d),
            d,
            h * 1.55,
            h,
            h,
            colour(i % 3 ? 0xc0ad62 : 0x485025).multiplyScalar(light),
            r() * tau,
            r(),
          );
        }
        const density = noise(x * 1.35, z * 1.35, seed + 21);
        if (!snow && kind !== "road" && density > -0.48) {
          for (let j = 0; j < 6; j++) {
            const u = x + r() - 0.5,
              t = z + r() - 0.5;
            const h = 0.048 + 0.065 * r() + 0.04 * density;
            const tone = colour(j % 3 ? 0x729030 : 0xb2ac4f).multiplyScalar(
              light,
            );
            place(
              "tuft",
              u,
              v.height(u, t) - 0.02,
              t,
              h * 1.45,
              h,
              h * 1.45,
              tone,
              r() * tau,
            );
            if (r() < 0.1)
              place(
                "stone",
                u,
                v.height(u, t) + h * 0.66,
                t,
                0.036,
                0.034,
                0.036,
                density > 1 ? 0xffbe53 : 0xf9ebe6,
              );
          }
        }
        if (kind === "heath" && y > 0.1)
          place("stone", x, y, z, 0.35, 0.27, 0.25, 0x928873, r(), r());
      }
    }
  finish();
  if (wet) {
    const stream = new T.PlaneGeometry(
      width,
      depth,
      Math.ceil(width * 3),
      depth * 8,
    );
    const points = stream.attributes.position;
    const foam = new Float32Array(points.count),
      clarity = new Float32Array(points.count);
    for (let i = 0; i < points.count; i++) {
      const x = west + width / 2 + points.getX(i),
        z = north + depth / 2 - points.getY(i);
      const surface = v.river(x, z);
      points.setZ(i, surface);
      // UVs are unused by this world-space shader. Store bank height and
      // occlusion beneath the crossing in the existing vertex stream.
      let shade = 0;
      for (const row of b.crossings)
        shade = Math.max(
          shade,
          1 - smooth(clamp((Math.abs(z - row - 0.13) - 0.24) / 0.54)),
        );
      stream.attributes.uv.setXY(
        i,
        clamp(1 + (v.height(x, z) - surface + 0.035) / 0.345, 0, 1.42),
        shade,
      );
      clarity[i] = v.light(x, z);
      for (const row of b.crossings)
        foam[i] = Math.max(
          foam[i],
          smooth(clamp(1.7 - Math.abs(z - row - 3.6) * 2.65)),
        );
    }
    stream.setAttribute("clarity", new T.BufferAttribute(clarity, 1));
    stream.setAttribute("foam", new T.BufferAttribute(foam, 1));
    const water = new T.Mesh(
      stream,
      new T.ShaderMaterial({
        uniforms: {
          ...riverPalette(b.chapter),
          time: { value: 0 },
          grain: { value: grain },
        },
        vertexShader: `
       varying vec2 bankLight;
       varying vec3 p;attribute float foam;varying float falls;attribute float clarity;varying float sight;
       void main(){bankLight=uv;sight=clarity;falls=foam;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `
       ${veilShader}
       uniform float time,night;
       uniform sampler2D grain;
       varying float falls,sight;varying vec2 bankLight;
       varying vec3 p;
       ${riverShader}
       void main(){
       vec3 c=riverColour(falls,sight,bankLight.x)*(1.-.56*bankLight.y*sight);
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
       }`,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(west + width / 2, -0.035, north + depth / 2);
    group.add(water);
  }
  return { group, earth, unseen, patch, steps };
}
export function terrain(scene: T.Scene, v: ValleyGround, night = 0) {
  const grain = grainTexture();
  const batches = valleyBatches(scene);
  const daylight = { value: 0 };
  const sea = outerSea(scene, v, grain, daylight, night);
  const tiles = new Map<string, ReturnType<typeof hills>>();
  const { b } = v;
  const known = new Set<number>();
  for (let k = 0; k < b.ids.length; k++)
    if (v.known(k)) {
      const x = k % b.cols,
        z = Math.floor(k / b.cols);
      known.add(Math.floor(x / range) + Math.floor(z / range) * 100);
    }
  const water = new Set<T.ShaderMaterial>();
  const pending = new Set<ReturnType<typeof hills>>();
  // One close grid or four distant grids cost roughly the same number
  // of vertices. Search only the live set so changing course cancels work.
  function refine(x: number, z: number) {
    let budget = closeSteps ** 2;
    while (pending.size && budget > 0) {
      let next: ReturnType<typeof hills> | undefined;
      let closest = Infinity;
      for (const tile of pending) {
        const { west, north, width, depth } = tile.patch;
        const distance = Math.hypot(
          west + width / 2 - x,
          north + depth / 2 - z,
        );
        if (distance < closest) {
          closest = distance;
          next = tile;
        }
      }
      if (!next || next.steps ** 2 > budget) break;
      budget -= next.steps ** 2;
      const previous = next.earth.geometry;
      next.earth.geometry = surfaceGeometry(v, next.patch, next.steps);
      previous.dispose();
      pending.delete(next);
    }
  }
  function drop(key: string) {
    const tile = tiles.get(key)!;
    pending.delete(tile);
    tile.earth.material.map = null;
    batches.drop(tile.group);
    scene.remove(tile.group);
    tile.group.children.forEach((t) => {
      if (t instanceof T.Mesh && t.material instanceof T.ShaderMaterial)
        water.delete(t.material);
    });
    disposeScene(tile.group);
    tiles.delete(key);
  }
  function view(
    x: number,
    z: number,
    radius: number,
    preview = false,
    compact = false,
  ) {
    sea.view(x, z, radius);
    const keys = new Set<string>();
    const minX = Math.max(0, Math.floor((x - radius - range) / range));
    const minZ = Math.max(0, Math.floor((z - radius - range) / range));
    for (
      let row = minZ;
      row * range < Math.min(b.rows, z + radius + range);
      row++
    )
      for (
        let col = minX;
        col * range < Math.min(b.cols, x + radius + range);
        col++
      ) {
        const at = col + row * 100,
          x0 = col * range,
          z0 = row * range;
        const d = Math.hypot(x0 + range / 2 - x, z0 + range / 2 - z);
        if (d > radius + range) continue;
        const near = known.has(at) && d < 19 && radius < 45;
        const key = at + ":" + (near && compact ? "compact" : near);
        keys.add(key);
        if (!tiles.has(key)) {
          const tile = hills(
            v,
            x0,
            z0,
            near,
            grain,
            daylight,
            batches,
            !known.has(at),
            preview,
            compact,
          );
          if (preview && !tile.unseen) pending.add(tile);
          tiles.set(key, tile);
          scene.add(tile.group);
          tile.group.children.forEach((t) => {
            if (t instanceof T.Mesh && t.material instanceof T.ShaderMaterial) {
              t.material.uniforms.night = { value: night };
              water.add(t.material);
            }
          });
        }
      }
    for (const key of tiles.keys()) if (!keys.has(key)) drop(key);
  }
  return {
    view,
    refine,
    pending: () => pending.size,
    grain,
    project: batches.project,
    flow(t: number) {
      daylight.value = t;
      batches.turn(t);
      water.forEach((m) => (m.uniforms.time.value = t));
    },
    targets: () =>
      [...tiles.values()].filter((t) => !t.unseen).map((t) => t.earth),
    dispose() {
      for (const key of tiles.keys()) drop(key);
      sea.dispose();
      batches.dispose();
      grain.dispose();
    },
  };
}

export function landmarks(
  parent: T.Group,
  v: ValleyGround,
  nav: Chart,
  grain?: T.Texture,
) {
  const time = { value: 0 };
  const setback = 1.04;
  const { place, finish } = pieces(parent, time, grain);
  for (const ice of nav.ice) {
    const l = coordinate(v.b, ice.west),
      r = coordinate(v.b, ice.east);
    // Interlock flat floes over a darker core. Small loose shards mark the edge.
    const steps = (r.x - l.x) * 5;
    for (let i = 0; i < steps; i++) {
      const x = l.x + (i + 0.5) / 5;
      const top = Math.max(0.083 + v.river(x, l.z), v.height(x, l.z) + 0.022);
      place("block", x, top - 0.116, l.z, 0.212, 0.18, 0.68, 0x68adc6);
      for (const d of [-1, 1]) {
        const a = i * 13.9 + d * 2.7;
        place(
          "stone",
          x + 0.05 * Math.sin(a),
          top - 0.052,
          l.z + d * (0.18 + 0.055 * Math.cos(a)),
          0.52,
          0.118,
          0.63,
          [0x9edce4, 0xbcebed, 0xabe0ed, 0x95cadd][(i + (d === 1 ? 2 : 0)) % 4],
          a,
        );
        if (Math.sin(a) > 0.13)
          place(
            "stone",
            x,
            top - 0.03,
            l.z + d * (0.54 + 0.15 * Math.sin(a)),
            0.22 + 0.12 * Math.sin(a),
            0.094,
            0.12 + 0.12 * Math.cos(a),
            0xd2f6ff,
            a,
          );
      }
    }
    for (const end of [l, r])
      for (const side of [-1, 1]) {
        const z = end.z + 0.47 * side,
          at = v.deck(end.x, end.z);
        place("tower", end.x, at + 0.23, z, 0.045, 0.58, 0.045, 0x483e35);
        place(
          "block",
          end.x + 0.105,
          at + 0.43,
          z,
          0.21,
          0.122,
          0.035,
          0x2785a7,
        );
      }
  }
  const stamp = place;
  for (const id of v.sights) {
    const { kind, owner } = nav.sites.get(id)!;
    const { x, z: gate } = coordinate(v.b, id),
      z = gate - (kind === "C" ? 2.24 : kind === "P" ? 0 : setback),
      y = v.deck(x, gate);
    if (id === home[0]) continue;
    // Scale smaller destinations around the entrance, including the flag
    // and yard, so roads still reach them. Keep large sites at native size.
    const placeInfo = v.places.get(id)!;
    const size =
      placeInfo.wonder ||
      placeInfo.hunt ||
      placeInfo.venue !== undefined ||
      kind === "C" ||
      kind === "P" ||
      placeInfo.building === "lair"
        ? 1
        : placeInfo.building
          ? 1.13
          : 1.22;
    const place: typeof stamp =
      size === 1
        ? stamp
        : (shape, u, v, t, w, h, d, ...rest) =>
            stamp(
              shape,
              x + (u - x) * size,
              y + (v - y) * size,
              gate + (t - gate) * size,
              w * size,
              h * size,
              d * size,
              ...rest,
            );
    const roof = owner === 0 ? 0x305674 : owner === 1 ? 0x993822 : 0x63372a;
    const banner = owner === 0 ? 0x36aff1 : owner === 1 ? 0xdf3325 : 0xedb34e;
    const stone = 0xb3a38b;
    const tower = (a: number, d: number, h: number, w: number) => {
      place("tower", a, y + h * 0.45, d, w, h * 1.1, w, stone);
      place("tower", a, y + h, d, w * 1.26, h * 0.16, w * 1.26, 0x806a56);
      place("spire", a, y + h * 1.42, d, w * 1.51, h * 0.71, w * 1.51, roof);
      place(
        "tower",
        a,
        y + h * 0.78,
        d + w * 0.49,
        w * 0.18,
        h * 0.19,
        w * 0.1,
        0x2a1812,
      );
      place("spire", a, y + h * 1.78, d, 0.052, 0.18, 0.052, 0xecc271);
    };
    const house = (a: number, d: number, h: number, lot: number) => {
      const k = h * 1.83;
      const frame: typeof stamp = (shape, u, r, t, w, height, depth, ...rest) =>
        place(
          shape,
          a + u * k,
          y + r * k,
          d + t * k,
          w * k,
          height * k,
          depth * k,
          ...rest,
        );
      const snow =
        v.b.chapter === 2 ||
        v.sky.season === "Winter" ||
        v.sky.weather === "Snow";
      farmstead(
        frame,
        v.b.chapter,
        Math.abs(id) + lot,
        snow ? 0xb1bdba : roof,
        snow,
      );
    };
    const custom =
      kind !== "C" && landmark(place, placeInfo, x, y, z, roof, banner);
    if (kind === "C") {
      rivalCitadel(place, v.b.chapter, x, y, z, banner, !!placeInfo.wallRepair);
      if (placeInfo.wallRepair) {
        const framing = placeInfo.wallRepair === 1;
        for (let i = 0; i < 7; i++) {
          place(
            "block",
            x + 0.42 + i * 0.15,
            y + 0.205,
            z + 1.23 + 0.086 * Math.sin(i),
            0.17,
            framing ? 0.34 : 0.14,
            0.22,
            framing ? stone : 0x49332e,
            i * 0.38,
          );
          place(
            "block",
            x + 1.27,
            y + 0.185,
            z + 0.16 * i,
            0.18,
            0.31,
            0.16,
            0x806a56,
          );
        }
        if (framing) {
          for (const post of [0.43, 0.86, 1.29])
            place(
              "block",
              x + post,
              y + 0.4,
              z + 1.33,
              0.06,
              0.8,
              0.06,
              0x62381d,
            );
          for (const rail of [0.36, 0.69])
            place(
              "block",
              x + 0.86,
              y + rail,
              z + 1.33,
              1.03,
              0.064,
              0.12,
              0xdb9947,
            );
        } else
          place(
            "block",
            x + 1.19,
            y + 0.276,
            z + 1.21,
            0.43,
            0.31,
            0.44,
            0x44332f,
            0.45,
          );
      }
    } else if (custom) {
      // A venue can occupy a regional seat. The pennant still reflects the estate.
    } else if (kind === "B") {
      // Dyed canvas, split palisade and an open approach to the field camp.
      for (const side of [-1, 1]) {
        for (let j = 0; j < 7; j++) {
          const a = side * (0.42 + 0.335 * Math.sin(j * 0.48)),
            d = j * 0.185 - 0.57;
          place("tower", x + a, y + 0.19, z + d, 0.088, 0.48, 0.088, 0x603422);
          place("spire", x + a, y + 0.47, z + d, 0.093, 0.122, 0.093, 0xcca05b);
        }
        place(
          "block",
          x + side * 0.404,
          y + 0.135,
          z + 0.273,
          0.32,
          0.31,
          0.39,
          0x963329,
        );
        place(
          "roof",
          x + side * 0.404,
          y + 0.397,
          z + 0.273,
          0.466,
          0.26,
          0.56,
          0xdfb574,
        );
      }
      place("tower", x, y + 0.209, z - 0.236, 0.92, 0.452, 0.92, 0xb63b23);
      place("spire", x, y + 0.75, z - 0.236, 1.08, 0.69, 1.08, 0xbb3821);
      place("spire", x, y + 0.972, z - 0.236, 0.577, 0.33, 0.577, 0xf2bc59);
      place("block", x, y + 0.193, z + 0.222, 0.231, 0.379, 0.07, 0x260d0a);
    } else if (kind === "H") {
      place("tower", x, y + 0.077, z, 1.27, 0.176, 1.27, 0xd3c297);
      for (let j = 0; j < 7; j++) {
        const a = (j * 2 * Math.PI) / 7;
        place(
          "masonry",
          x + 0.5 * Math.sin(a),
          y + 0.51,
          z + 0.5 * Math.cos(a),
          0.124,
          0.83,
          0.124,
          0xe5d6b3,
        );
      }
      place("tower", x, y + 0.953, z, 1.32, 0.128, 1.32, 0xcda969);
      place("spire", x, y + 1.164, z, 1.47, 0.394, 1.47, 0x348784);
      place("spire", x, y + 1.413, z, 0.151, 0.277, 0.151, 0xffd77e);
      place("stone", x, y + 0.493, z, 0.39, 0.612, 0.39, 0x85eae8);
    } else if (kind === "T" || kind === "F") {
      tower(x, z, kind === "T" ? 1.5 : 1.04, 0.6);
      if (kind === "T")
        for (const side of [-1, 1]) {
          place(
            "spire",
            x + side * 0.485,
            y + 0.963,
            z,
            0.41,
            1.174,
            0.41,
            0x46c9cc,
            0,
            -side * 0.22,
          );
          place(
            "spire",
            x + side * 0.307,
            y + 1.183,
            z + 0.308,
            0.24,
            1.234,
            0.24,
            0x79f6fc,
            0,
            -side * 0.135,
          );
        }
      for (const s of [-1, 1]) tower(x + 0.41 * s, z + 0.21, 0.58, 0.23);
    } else if (kind === "G" || kind === "O" || kind === "S") {
      extractionSite(place, kind, x, y, z);
    } else if (kind === "D" || kind === "R") {
      for (let i = 0; i < 10; i++) {
        const t = i * 0.61;
        const h =
          (0.38 + 0.77 * Math.sin(t * 0.51)) * (kind === "D" ? 1.67 : 1);
        place(
          "stone",
          x + Math.sin(t) * 0.49,
          y + h * 0.28,
          z + Math.cos(t) * 0.44,
          0.43,
          h,
          0.54,
          0x645f52,
          t,
          t * 0.19,
        );
      }
      if (kind === "R") tower(x + 0.23, z - 0.12, 0.94, 0.36);
      if (kind !== "R") {
        place("block", x, y + 0.16, z + 0.51, 0.55, 0.49, 0.33, 0x251610);
        for (const s of [-1, 1])
          place(
            "block",
            x + s * 0.28,
            y + 0.21,
            z + 0.69,
            0.084,
            0.56,
            0.11,
            0x906237,
          );
        place("block", x, y + 0.48, z + 0.7, 0.8, 0.099, 0.12, 0x976438);
      }
    } else if (kind === "W") {
      if (!placeInfo.estate) house(x - 0.56, z + 0.16, 0.44, 0);
      timberYard(
        (shape, a, h, d, ...args) => place(shape, x + a, y + h, z + d, ...args),
        placeInfo.estate,
        v.b.chapter,
        v.b.chapter === 2 ||
          v.sky.season === "Winter" ||
          v.sky.weather === "Snow",
      );
    } else if (kind !== "P") {
      if (!placeInfo.estate) house(x - 0.24, z + 0.16, 0.44, 0);
      house(x + 0.36, z - 0.21, 0.47, 1);
      if (kind === "V") {
        // A dovecote above the byres distinguishes villages from isolated farms.
        place(
          "masonry",
          x - 0.22,
          y + 0.399,
          z - 0.451,
          0.481,
          0.96,
          0.481,
          0xe1ceb2,
        );
        place(
          "tower",
          x - 0.22,
          y + 0.842,
          z - 0.451,
          0.53,
          0.112,
          0.53,
          0x674529,
        );
        place(
          "spire",
          x - 0.22,
          y + 1.136,
          z - 0.451,
          0.692,
          0.562,
          0.692,
          roof,
        );
        place(
          "block",
          x - 0.22,
          y + 0.69,
          z - 0.207,
          0.092,
          0.146,
          0.039,
          0x321f11,
        );
      } else house(x - 0.26, z - 0.43, 0.31, 2);
    }
    if (!placeInfo.wonder) estateYard(place, placeInfo, kind, x, y, z, roof);
    const poleX =
      x +
      (kind === "C"
        ? 1.01
        : placeInfo.building === "lair"
          ? 1.16
          : placeInfo.town?.hall
            ? 0.79
            : 0.64);
    place("tower", poleX, y + 0.55, z + 0.44, 0.03, 1.24, 0.03, 0x6a4621);
    place("block", poleX + 0.19, y + 1.07, z + 0.44, 0.39, 0.2, 0.043, banner);
  }
  for (const id of v.chests) {
    const { x, z } = coordinate(v.b, id),
      y = v.deck(x, z);
    place("tower", x, y + 0.035, z, 0.8, 0.084, 0.79, 0x51483c);
    place("block", x, y + 0.196, z, 0.56, 0.27, 0.39, 0x862313);
    place("tower", x, y + 0.321, z, 0.39, 0.56, 0.39, 0x932e11, 0, Math.PI / 2);
    for (const a of [-0.21, 0.21]) {
      place(
        "tower",
        x + a,
        y + 0.326,
        z,
        0.411,
        0.059,
        0.414,
        0xffc64a,
        0,
        Math.PI / 2,
      );
      place("block", x + a, y + 0.19, z, 0.059, 0.27, 0.42, 0xffb232);
    }
    place("block", x, y + 0.3, z, 0.58, 0.044, 0.427, 0xffd252);
    place("block", x, y + 0.27, z + 0.21, 0.126, 0.159, 0.06, 0xffda73);
  }
  finish();
  const gates = parent.getObjectByName("dragonGate");
  return {
    flow(t: number) {
      time.value = t;
    },
    // The crags jut out beyond the usual footprint. Intersect the actual
    // surface without widening the box over the surrounding road. District
    // culling can reorder instances, so read the current transform.
    gateAt(ray: T.Raycaster) {
      if (!(gates instanceof T.InstancedMesh)) return;
      const hit = ray.intersectObject(gates, false)[0];
      if (hit?.instanceId === undefined) return;
      const transform = new T.Matrix4();
      gates.getMatrixAt(hit.instanceId, transform);
      const e = transform.elements;
      const id = v.hit(e[12], e[14] + setback);
      if (id === undefined || v.places.get(id)?.building !== "lair") return;
      return { id, distance: hit.distance };
    },
  };
}
