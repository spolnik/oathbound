import * as T from "three";
import { randomFor } from "./land";

// A fallen drake's skull shelters the volcanic stair. +Z faces the road.
// Each ring gives the centre, width and optional depth of a cross section.
type Ring = [number, number, number, number, number?];
const pi = Math.PI;
export function dragonGate() {
  const pos: number[] = [],
    colors: number[] = [],
    heat: number[] = [],
    faces: number[] = [];
  const random = randomFor(731);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const color = new T.Color();
  function vertex(x: number, y: number, z: number, shade: number, fire = 0) {
    color.setHex(shade).multiplyScalar(0.86 + 0.24 * random());
    pos.push(x, y, z);
    colors.push(color.r, color.g, color.b);
    heat.push(fire);
    return heat.length - 1;
  }
  function loft(path: Ring[], shades: number[], n = 7, fire = 0) {
    // Transport the section axes through the bend so curved horns don't twist.
    const start = heat.length;
    for (let i = 0; i < path.length; i++) {
      const [x, y, z, rx, ry = rx] = path[i];
      const p = path[Math.max(0, i - 1)],
        q = path[Math.min(path.length - 1, i + 1)];
      c.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
      if (!i)
        a.set(Math.abs(c.x) > 0.85 ? 0 : 1, 0, Math.abs(c.x) > 0.85 ? 1 : 0);
      b.crossVectors(c, a).normalize();
      a.crossVectors(b, c);
      const shade = shades[Math.min(i, shades.length - 1)];
      for (let j = 0; j < n; j++) {
        const angle = (j * pi * 2) / n;
        const u = Math.cos(angle) * rx,
          v = Math.sin(angle) * ry;
        vertex(
          x + a.x * u + b.x * v,
          y + a.y * u + b.y * v,
          z + a.z * u + b.z * v,
          shade,
          fire,
        );
        if (!i) continue;
        const l = start + i * n + j,
          r = start + i * n + ((j + 1) % n);
        faces.push(l - n, r - n, l, l, r - n, r);
      }
    }
    const last = heat.length - n;
    for (let j = 1; j < n - 1; j++)
      faces.push(start, start + j + 1, start + j, last, last + j, last + j + 1);
  }
  const basalt = [0x241e21, 0x453636, 0x726257],
    bone = [0x805046, 0xe3b983, 0xffe6bc],
    ivory = [0xcd965b, 0xf5d59a, 0xfff0cc],
    coal = [0x1d0f18];
  // Split basalt chimneys with iron-red seams and broken scree at their feet.
  for (let i = 0; i < 19; i++) {
    const t = 0.76 + (i * (2 * pi - 1.52)) / 18;
    const x = Math.sin(t),
      z = Math.cos(t);
    const h = (0.49 + 0.58 * random()) * (1 - z * 0.64);
    const r = 0.83 + random() * 0.21;
    const u = x * r,
      v = z * r - 0.16;
    loft(
      [
        [u, -0.28, v, 0.37],
        [u * 0.98, h * 0.39, v, 0.305],
        [u * 1.07, h * 0.89, v * 1.07, 0.21],
        [u * 1.1, h, v * 1.1, 0.052],
      ],
      basalt,
      6,
    );
    if (i % 2 === 0)
      loft(
        [
          [u * 1.11, 0.07, v * 1.11, 0.11],
          [u * 1.08, h * 0.67, v * 1.07, 0.032],
        ],
        [0xfe4409],
        4,
        0.83,
      );
    loft(
      [
        [u * 1.22, -0.13, v * 1.22, 0.21],
        [u * 1.26, 0.14, v * 1.26, 0.24],
        [u * 1.29, 0.21 + random() * 0.34, v * 1.25, 0.085],
      ],
      basalt,
      5,
    );
  }
  // The buried end of the tunnel glows through a series of cooled rock rings.
  loft(
    [
      [0, 0.44, -0.58, 0.66, 0.68],
      [0, 0.44, 0.05, 0.62, 0.55],
    ],
    [0xf52c04, 0xff950f],
    12,
    1.4,
  );
  for (let j = 0; j < 3; j++) {
    const arch: Ring[] = [];
    const r = 0.42 + j * 0.105;
    for (let i = 0; i <= 14; i++) {
      const t = (pi * i) / 14;
      arch.push([
        Math.cos(t) * r,
        0.01 + Math.sin(t) * r * 1.64,
        0.18 + j * 0.18,
        0.123,
      ]);
    }
    loft(
      arch,
      [0xfb490d, 0xaf2607, 0x441821].slice(j, j + 1),
      6,
      [0.8, 0.33, 0.06][j],
    );
  }
  // Broad cranial vault narrowing to the snout between the eye sockets.
  loft(
    [
      [0, 1.11, -0.74, 0.34, 0.31],
      [0, 1.21, -0.18, 0.66, 0.53],
      [0, 1.22, 0.22, 0.52, 0.45],
      [0, 1.09, 0.55, 0.31, 0.29],
      [0, 0.93, 0.87, 0.39, 0.2],
      [0, 0.89, 1.02, 0.33, 0.135],
    ],
    [0x553237, 0xb97e51, 0xe7be86, 0xd19354, 0xf7d292, 0xe7b476],
    10,
  );
  for (const s of [-1, 1]) {
    const branch = (path: Ring[], shades: number[], n = 7, fire = 0) =>
      loft(
        path.map(([x, y, z, r, d]) => [x * s, y, z, r, d]),
        shades,
        n,
        fire,
      );
    // Swept horns, bony eye ridges and a hooked cheek spur.
    branch(
      [
        [0.41, 1.4, 0.02, 0.23],
        [0.69, 1.59, -0.09, 0.204],
        [0.92, 1.77, -0.32, 0.161],
        [1.04, 1.94, -0.66, 0.111],
        [1, 2.1, -0.94, 0.062],
        [0.85, 2.24, -1.15, 0.008],
      ],
      [0x6f3a29, 0xa3613c, 0xe0aa67, 0xf7d493, 0xe5b376, 0x693c28],
      9,
    );
    branch(
      [
        [0.41, 1.25, 0.1, 0.22],
        [0.68, 1.21, 0.17, 0.15],
        [1.02, 1.46, -0.08, 0.007],
      ],
      bone,
    );
    branch(
      [
        [0.44, 1.17, 0.23, 0.175],
        [0.42, 0.96, 0.58, 0.13],
        [0.28, 0.88, 0.87, 0.08],
      ],
      bone,
    );
    branch(
      [
        [0.36, 1.26, 0.34, 0.212, 0.12],
        [0.405, 1.32, 0.52, 0.18, 0.13],
      ],
      coal,
      9,
    );
    branch(
      [
        [0.36, 1.31, 0.53, 0.069, 0.061],
        [0.387, 1.35, 0.565, 0.019, 0.048],
      ],
      [0xff7306],
      6,
      1.06,
    );
    branch(
      [
        [0.17, 1.33, 0.58, 0.097],
        [0.37, 1.52, 0.38, 0.123],
        [0.66, 1.6, 0.16, 0.069],
        [0.84, 1.71, 0.04, 0.008],
      ],
      ivory,
    );
    branch(
      [
        [0.17, 1.05, 0.857, 0.073, 0.06],
        [0.188, 1.064, 0.958, 0.054, 0.047],
      ],
      coal,
    );
    branch(
      [
        [0.36, 0.94, 0.79, 0.119],
        [0.436, 0.66, 0.88, 0.086],
        [0.39, 0.38, 1.01, 0.012],
      ],
      ivory,
    );
    for (let j = 0; j < 3; j++) {
      const x = 0.056 + j * 0.112;
      branch(
        [
          [x, 0.83, 0.97, 0.061],
          [x, 0.73, 0.996, 0.048],
          [x, 0.61 - 0.05 * (j % 2), 1.01, 0.004],
        ],
        ivory,
        5,
      );
    }
    // Lava channels either side of the stairs, under broken stepping stones.
    branch(
      [
        [0.3, 0.118, 0.24, 0.135, 0.06],
        [0.39, 0.072, 0.77, 0.083, 0.05],
        [0.45, 0.052, 1.11, 0.062, 0.032],
        [0.64, 0.032, 1.24, 0.037, 0.023],
        [0.73, 0.019, 1.32, 0.004],
      ],
      [0xffad27, 0xff6304, 0xe74505, 0xb62004],
      6,
      0.87,
    );
    for (let j = 0; j < 4; j++) {
      const x = 0.53 + j * 0.11,
        y = 0.08 + random() * 0.2;
      branch(
        [
          [x, -0.09, 0.91, 0.15],
          [x, y, 0.92, 0.116],
          [x + 0.07, y + 0.05, 0.88, 0.048],
        ],
        basalt,
        5,
      );
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("heat", new T.Float32BufferAttribute(heat, 1));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

export function furnace(
  material: T.MeshStandardMaterial,
  time: { value: number },
  grain?: T.Texture,
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.furnaceTime = time;
    if (grain) shader.uniforms.basalt = { value: grain };
    shader.vertexShader =
      "attribute float heat; varying float warmth; varying vec3 fossil;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      warmth=heat; fossil=position;`,
      );
    shader.fragmentShader =
      "uniform float furnaceTime; varying float warmth; varying vec3 fossil; uniform sampler2D basalt;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
      float pulse=.79+.23*sin(furnaceTime*3.1)+.10*sin(furnaceTime*7.9+warmth);
      ${
        grain
          ? `
      vec2 uvRock=fossil.xz+fossil.y*vec2(.31,.77);
      float mineral=texture2D(basalt,uvRock*.24).r;
      float fissure=fract(fossil.y*9.+fossil.z*2.15+.41*mineral);
      float shade=(.48+mineral*.73)*(1.-.46*smoothstep(.79,.99,fissure));
      diffuseColor.rgb*=mix(shade,1.,smoothstep(.0,.6,warmth));
      `
          : ""
      }
      totalEmissiveRadiance+=diffuseColor.rgb*.105;
      totalEmissiveRadiance+=vec3(.98,.115,.003)*warmth*pulse;
      totalEmissiveRadiance+=vec3(.52,.073,.002)*max(0.,1.-length((fossil-vec3(0.,.39,.82))*vec3(1.48,1.78,1.45)))*pulse;`,
      );
  };
}
