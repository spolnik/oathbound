import * as T from "three";
import { Forge, joint, pi } from "../arena/forge";
import { glow, haze, texture } from "../arena/effects";
import type { Plot } from "./capital";
import { upperCourt } from "./academyArt";
import { styles } from "./wardStyle";

const ashlar = 0xffecd0,
  trim = 0xe0c89d,
  ledge = 0x9e886e,
  oak = 0x553320,
  plank = 0xad7641,
  brass = 0xe6a640,
  iron = 0x2d303c,
  shadow = 0x19141a,
  light = 0xffc15b;
const roofs = [
  0x254677, 0x236058, 0x43628e, 0x137668, 0x923926, 0x782737, 0x563672,
  0x1689a2, 0x861527,
];
const stones = [
  ashlar,
  0xddd4c6,
  0xe3efff,
  0xfff9d4,
  0xb7b5af,
  0x927678,
  0x827993,
  0xd1e4fd,
  0x685e66,
];
const towerProfiles: Record<number, number[]> = {
  1: [1.08, 0.76, 0.62, 0.62, 0.48, 0.27, 0.12, 0],
  2: [1.13, 0.91, 0.7, 0.62, 0.49, 0.28, 0.18, 0],
  3: [1.27, 0.85, 0.58, 0.44, 0.33, 0.23, 0.12, 0],
  4: [1.04, 1.08, 1.01, 0.92, 0.79, 0.63, 0.36, 0],
  5: [1.24, 0.75, 0.73, 0.45, 0.5, 0.27, 0.19, 0],
  6: [1, 0.61, 0.45, 0.33, 0.22, 0.13, 0.06, 0],
  8: [1.32, 1.06, 0.79, 0.88, 0.58, 0.68, 0.28, 0],
  7: [0.89, 0.81, 0.97, 0.85, 0.62, 0.4, 0.21, 0],
};
export type Animation = (seconds: number) => void;

// Batch masonry separately so mortar courses keep the same scale on every wall.
export function masonry(f: Forge, root: T.Object3D, map: T.Texture) {
  const mesh = f.mesh(
    root,
    new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.96 }),
  );
  const { position: p, normal: n } = mesh.geometry.attributes;
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    uv.setXY(
      i,
      (Math.abs(n.getX(i)) > 0.65 ? z : x) / 2.25,
      (Math.abs(n.getY(i)) > 0.7 ? z : p.getY(i)) / 1.55,
    );
  }
  mesh.geometry.setAttribute("uv", uv);
  return mesh;
}
function pennant(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  color: number,
  animate: Animation[],
) {
  const geo = new T.PlaneGeometry(0.84, 0.38, 16, 2);
  const cloth = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ side: T.DoubleSide, color }),
  );
  parent.add(cloth);
  cloth.position.set(x, y, z);
  const { position: p, uv } = geo.attributes;
  animate.push((t) => {
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      p.setXYZ(
        i,
        u * 0.84,
        (v - 0.5) * 0.4 * (1 - u * 0.55) -
          u * 0.09 +
          0.025 * u * Math.cos(t * 3 - u * 7),
        0.12 * u * Math.sin(t * 4.4 + x - u * 8),
      );
    }
    p.needsUpdate = true;
  });
}

function shingles(f: Forge, root: T.Group) {
  // A small repeating slate texture shared by all the pitches of one building.
  const slate = texture(256, (g) => {
    g.fillStyle = "#767e8c";
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = i * 32 + (j % 2) * 16,
          y = j * 16;
        const l = 183 + Math.floor(24 * Math.cos(i * 13.4 + j * 9));
        g.fillStyle = "rgb(" + l + "," + l + "," + (l + 6) + ")";
        g.fillRect(x, y, 31, 13);
        g.fillStyle = "#f5f2e7";
        g.fillRect(x + 1, y + 12, 29, 2);
      }
  });
  slate.wrapS = slate.wrapT = T.RepeatWrapping;
  slate.anisotropy = 4;
  const mesh = f.mesh(
    root,
    new T.MeshStandardMaterial({
      map: slate,
      vertexColors: true,
      roughness: 0.72,
    }),
  );
  const { position: p, normal: n } = mesh.geometry.attributes;
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) {
    const h = Math.max(0.001, Math.hypot(n.getX(i), n.getZ(i)));
    uv.setXY(
      i,
      (p.getX(i) * n.getZ(i) - p.getZ(i) * n.getX(i)) / (h * 1.52),
      p.getY(i) / 1.44,
    );
  }
  mesh.geometry.setAttribute("uv", uv);
}
// Saw marks, dark joints and paired pegs in the original timber courses.
function timber() {
  const map = texture(256, (g) => {
    g.fillStyle = "#442314";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) {
      const y = i * 32;
      const band = g.createLinearGradient(0, y, 0, y + 31);
      band.addColorStop(0, "#ecb675");
      band.addColorStop(0.14, ["#bd804e", "#b97b41", "#d79856"][i % 3]);
      band.addColorStop(1, "#884822");
      g.fillStyle = band;
      g.fillRect(0, y, 256, 30);
      for (let k = 0; k < 19; k++) {
        const v = y + 3 + ((k * 13) % 25);
        g.strokeStyle = k % 2 ? "#fcca881f" : "#37180832";
        g.beginPath();
        g.moveTo(0, v);
        g.bezierCurveTo(
          85,
          v + 5 * Math.sin(i + k),
          160,
          v - 5 * Math.cos(k),
          256,
          v,
        );
        g.stroke();
      }
      const x = 32 + ((i * 97) % 188);
      g.fillStyle = "#4a251b";
      g.fillRect(x, y, 2, 31);
      for (const d of [-6, 6])
        for (const dy of [7, 21]) g.fillRect(x + d, y + dy, 3, 3);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
class Mason {
  base = new Forge();
  tile = new Forge();
  tiled = false;
  wall = new Forge();
  f = new Forge();
  roof: number;
  stone: number;
  constructor(
    readonly chapter: number,
    readonly level: number,
  ) {
    this.roof = roofs[chapter];
    this.stone = level === 3 ? stones[chapter] : 0xffefda;
  }
  finish(root: T.Group, map: T.Texture) {
    masonry(this.wall, root, this.level === 3 ? map : timber());
    if (this.level === 2) masonry(this.base, root, map);
    if (this.tiled) shingles(this.tile, root);
    this.f.mesh(
      root,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.78,
        flatShading: true,
      }),
    );
  }
  // A recessed door or lancet, with individual arch stones and a threshold.
  arch(x: number, y: number, z: number, w: number, h: number, door = false) {
    const f = this.f,
      r = w / 2,
      top = y + h - r;
    f.box(shadow, x, y + (h - r) / 2, z, w, h - r, 0.045);
    f.plate(shadow, x, top, z, r, r, 0.045, 1, pi / 2);
    for (const s of [-1, 1])
      f.box(trim, x + s * r * 1.1, y + (h - r) / 2, z, 0.2 * r, h - r, 0.088);
    for (let j = 0; j < 9; j++) {
      const a = (pi * (j + 0.5)) / 9;
      f.box(
        j === 4 ? brass : trim,
        x + Math.cos(a) * r * 1.1,
        top + Math.sin(a) * r * 1.1,
        z,
        0.23 * r,
        0.35 * r,
        0.093,
        0,
        0,
        a,
      );
    }
    if (door) {
      for (let j = -3; j <= 3; j++) {
        const height = h - r + r * Math.sqrt(1 - (j / 3.5) ** 2);
        f.box(
          j % 2 ? oak : 0x603620,
          x + (j * w) / 7,
          y + height / 2,
          z + 0.025,
          w * 0.122,
          height,
          0.025,
        );
      }
      for (const a of [0.22, 0.61])
        f.box(iron, x, y + h * a, z + 0.05, w, 0.045, 0.02);
      for (const s of [-1, 1])
        f.orb(
          brass,
          x + s * w * 0.1,
          y + h * 0.45,
          z + 0.07,
          0.04,
          0.04,
          0.025,
        );
    } else {
      f.box(light, x, y + h * 0.48, z + 0.024, w * 0.6, h * 0.79, 0.01);
      f.box(iron, x, y + h * 0.5, z + 0.035, 0.029, h * 0.87, 0.013);
      f.box(iron, x, y + h * 0.56, z + 0.035, w * 0.78, 0.027, 0.014);
    }
    f.box(ledge, x, y, z, w * 1.33, 0.06, 0.14);
  }
  spire(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    color = this.roof,
  ) {
    const f = this.f;
    // Copper cupolas, flared tiled eaves and crystal needles give the
    // towers the same profile at street level and on the travel map.
    const profile = towerProfiles[this.chapter];
    const sides =
      this.chapter === 8
        ? 4
        : this.chapter === 4
          ? 8
          : this.chapter === 7
            ? 6
            : 16;
    const ring = (j: number) => profile?.[j] ?? 1 - j / 7;
    for (let j = 0; j < 7; j++) {
      this.tiled = true;
      this.tile.plate(
        j === 0
          ? iron
          : this.chapter === 2 && j % 3 !== 0
            ? 0xe0f3ff
            : this.chapter === 4 && j % 2 === 0
              ? 0xd48246
              : color,
        x,
        y + ((j + 0.5) * h) / 7,
        z,
        r * ring(j + 1),
        r * (ring(j) + 0.06),
        h / 7 + 0.012,
        1,
        0,
        0,
        sides,
      );
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * pi) / 4;
      if (profile) {
        const point = (k: number): [number, number, number] => [
          x + Math.sin(a) * r * (ring(k) + 0.044),
          y + (h * k) / 7,
          z + Math.cos(a) * r * (ring(k) + 0.044),
        ];
        for (const k of [0, 2, 4, 6])
          f.rod(
            this.chapter === 3 || this.chapter === 4 ? brass : ledge,
            point(k),
            point(Math.min(k + 2, 7)),
            0.016,
            0.013,
          );
      } else
        f.rod(
          ledge,
          [x + Math.sin(a) * r * 1.06, y, z + Math.cos(a) * r * 1.06],
          [x, y + h, z],
          0.016,
          0.009,
        );
    }
    f.plate(brass, x, y + h + 0.055, z, 0.005, 0.053, 0.27);
    f.orb(brass, x, y + h - 0.035, z, 0.057, 0.06, 0.057);
  }
  tower(x: number, z: number, r: number, h: number, spire: number) {
    const f = this.f;
    if (this.level === 2)
      this.base.plate(
        stones[this.chapter],
        x,
        h * 0.235,
        z,
        r * 1.065,
        r * 1.14,
        h * 0.47,
        1,
        0,
        0,
        16,
      );
    this.wall.plate(this.stone, x, h / 2, z, r, r * 1.08, h, 1, 0, 0, 16);
    for (const [y, s, t] of [
      [0.13, 1.22, 0.24],
      [h * 0.46, 1.1, 0.07],
      [h - 0.24, 1.09, 0.1],
      [h - 0.13, 1.19, 0.13],
      [h, 1.23, 0.14],
    ])
      f.plate(
        this.level === 1 ? (y === h ? plank : oak) : y === h ? trim : ledge,
        x,
        y,
        z,
        r * s,
        r * s,
        t,
        1,
        0,
        0,
        16,
      );
    for (let i = 0; i < 12; i++) {
      const a = (pi * i) / 6;
      const bar = (c: number, y: number, d: number, w: number, t: number) =>
        f.box(
          c,
          x + d * Math.sin(a),
          y,
          z + d * Math.cos(a),
          w,
          t,
          0.055,
          0,
          a,
        );
      if (this.level < 3 && i % 2 === 1)
        bar(oak, h * 0.5, r * 1.047, 0.063, h * 0.9);
      if (this.level === 3 && i % 3 === 0)
        bar(brass, h - 0.17, r * 1.19, 0.08, 0.14);
      bar(this.level === 1 ? oak : ledge, h - 0.26, r * 1.06, r * 0.24, 0.25);
      if (!spire) bar(trim, h + 0.14, r * 1.11, r * 0.34, 0.25);
      if (i % 2 === 0) {
        bar(shadow, h * 0.68, r * 1.025, r * 0.29, 0.38);
        bar(light, h * 0.68, r * 1.05, r * 0.13, 0.26);
      }
    }
    if (spire) this.spire(x, h + 0.05, z, r * 1.4, spire);
  }
  hip(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color = this.roof,
  ) {
    const f = this.f;
    for (let i = 0; i < 6; i++) {
      const a = i / 6,
        b = (i + 1) / 6;
      const section = new T.CylinderGeometry(1, 1, h / 6 + 0.01, 4).rotateY(
        pi / 4,
      );
      const p = section.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const v = p.getY(j) > 0 ? b : a - 0.05;
        p.setXYZ(
          j,
          p.getX(j) * (w - v * d * 0.87) * 0.7071,
          p.getY(j),
          p.getZ(j) * d * (1 - v * 0.9) * 0.7071,
        );
      }
      section.computeVertexNormals();
      this.tiled = true;
      const shingle =
        this.chapter === 2 && i > 1
          ? 0xd5eafa
          : this.chapter === 4 && i % 2 === 0
            ? 0xb75826
            : color;
      this.tile.add(section, i ? shingle : iron, x, y + ((i + 0.5) * h) / 6, z);
    }
    f.box(brass, x, y + h, z, w - d * 0.84, 0.055, 0.12);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        f.rod(
          ledge,
          [x + s * w * 0.51, y + 0.02, z + k * d * 0.521],
          [x + (s * (w - d * 0.84)) / 2, y + h + 0.015, z + k * d * 0.047],
          0.022,
        );
      }
  }
  house(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    color = this.roof,
  ) {
    const f = this.f;
    this.wall.box(this.stone, x, h * 0.5, z, w, h, d);
    if (this.level === 2)
      this.base.box(
        stones[this.chapter],
        x,
        h * 0.21,
        z,
        w + 0.055,
        h * 0.42,
        d + 0.055,
      );
    if (this.level < 3)
      for (const side of [-1, 1]) {
        f.rod(
          oak,
          [x + side * w * 0.49, h - 0.08, z + d * 0.505],
          [x + side * w * 0.23, h * 0.57, z + d * 0.505],
          0.047,
        );
        f.box(oak, x + side * w * 0.217, h / 2, z + d * 0.505, 0.059, h, 0.075);
      }
    f.box(
      this.level === 1 ? oak : ledge,
      x,
      0.115,
      z,
      w + 0.12,
      0.23,
      d + 0.11,
    );
    f.box(oak, x, h - 0.025, z, w + 0.08, 0.135, d + 0.08);
    const regional = this.chapter >= 3;
    this.hip(
      x,
      h,
      z,
      w + 0.29,
      d + 0.29,
      0.48 + d * 0.18,
      regional ? this.roof : color,
    );
    for (const s of [-1, 1]) {
      for (const k of [-1, 1])
        f.box(oak, x + (s * w) / 2, h * 0.5, z + (k * d) / 2, 0.095, h, 0.095);
      for (let i = -1; i <= 1; i++) {
        f.box(
          shadow,
          x + s * w * 0.505,
          h * 0.52,
          z + i * d * 0.27,
          0.045,
          0.42,
          0.18,
        );
        f.box(
          light,
          x + s * (w / 2 + 0.028),
          h * 0.52,
          z + i * d * 0.27,
          0.035,
          0.32,
          0.115,
        );
      }
      if (w > 1.55)
        this.arch(x + s * w * 0.33, 0.42, z + d / 2 + 0.015, 0.21, 0.42);
    }
    this.arch(x, 0.07, z + d / 2 + 0.03, 0.42, 0.78, true);
  }
  banner(x: number, y: number, z: number) {
    const f = this.f;
    f.box(this.roof, x, y, z, 0.42, 0.91, 0.055);
    f.box(brass, x, y + 0.46, z, 0.59, 0.056, 0.075);
    f.box(brass, x, y - 0.38, z + 0.03, 0.42, 0.05, 0.024);
    f.box(brass, x, y + 0.045, z + 0.033, 0.21, 0.21, 0.018, 0, 0, pi / 4);
    f.box(this.roof, x, y + 0.045, z + 0.045, 0.106, 0.106, 0.02, 0, 0, pi / 4);
  }
}

// Broken courses share the district's material batch. Only the hot ruins
// need transparent smoke, which is gone when the carpenters arrive.
function breach(
  root: T.Group,
  f: Forge,
  animate: Animation[],
  days: number,
  x: number,
  z: number,
  wood: boolean,
  hall = false,
) {
  const framing = days === 1;
  const depth = hall ? 1.48 : 0.48;
  const stone = wood ? 0x794329 : 0xa99982;
  f.box(0x392c2a, x, 0.045, z, 2.34, 0.09, depth + 0.48);
  for (const side of [-1, 1]) {
    for (let i = -3; i <= 3; i++) {
      const rows =
        (framing ? 3 : 1) + Math.max(0, Math.abs(i) - 1) + (i === -3 ? 1 : 0);
      if (hall && side === 1 && Math.abs(i) <= 1) continue;
      for (let j = 0; j < rows; j++)
        f.box(
          (i + j) % 3 ? stone : 0x64493c,
          x + i * 0.308 + (j % 2) * 0.041,
          0.16 + j * 0.145,
          z + side * (depth / 2 - 0.09),
          0.296,
          0.14,
          0.198,
        );
    }
    if (hall) {
      f.box(0x47312b, x + side * 0.98, 0.41, z, 0.17, 0.75, depth);
      f.rod(
        0x372222,
        [x + side * 0.94, 0.64, z - 0.4],
        [x + side * 0.41, 1.1, z - 0.4],
        0.074,
      );
    }
  }
  for (let i = 0; i < (framing ? 6 : 23); i++) {
    const a = i * 2.39,
      r = 0.36 + (i % 6) * 0.14;
    f.box(
      [0x55403a, stone, 0x92745d, 0x312726][i % 4],
      x + Math.cos(a) * r,
      0.14 + (i % 3) * 0.042,
      z + 0.12 + Math.sin(a) * r * 0.75,
      0.26,
      0.16,
      0.18,
      a,
      0.4,
      0.21,
    );
  }
  if (framing) return;
  for (const s of [-1, 1])
    f.box(
      0x36211c,
      x + 0.32 * s,
      0.43,
      z + depth * 0.49,
      1.04,
      0.093,
      0.12,
      0,
      0,
      s * 0.69,
    );
  // A ragged, soft edge reads against both dark roofs and pale masonry.
  const soot = texture(128, (ctx) => {
    for (let i = 0; i < 38; i++) {
      const radius = 12 + ((i * 7) % 21),
        offset = 8 + ((i * 13) % 26);
      const a = 64 + offset * Math.cos(i * 2.39),
        b = 64 + offset * Math.sin(i * 2.39);
      const cloud = ctx.createRadialGradient(a, b, 0, a, b, radius);
      cloud.addColorStop(0, i % 3 ? "#ebded19c" : "#6f606090");
      cloud.addColorStop(1, "#e3dbd400");
      ctx.fillStyle = cloud;
      ctx.fillRect(0, 0, 128, 128);
    }
  });
  const ember = glow(root, haze(), 0xff6818, 1.9);
  ember.position.set(x, 0.51, z + depth / 2);
  animate.push((t) => {
    ember.material.opacity = 0.81 + 0.17 * Math.sin(t * 7);
    ember.scale.y = 1.86 + 0.38 * Math.sin(t * 9 + x);
  });
  for (let i = 0; i < 5; i++) {
    const smoke = new T.Sprite(
      new T.SpriteMaterial({
        map: soot,
        color: 0xbeb1ac,
        transparent: true,
        depthWrite: false,
      }),
    );
    root.add(smoke);
    animate.push((t) => {
      const a = (t * 0.38 + i / 5) % 1;
      smoke.position.set(
        x + 1.16 * a * a + 0.12 * Math.sin(a * 7 + t),
        0.41 + a * 2.85,
        z + 0.12 * Math.sin(t + i),
      );
      smoke.scale.setScalar(0.83 + 1.46 * a);
      smoke.material.rotation = i + 0.8 * a;
      smoke.material.opacity = Math.min(1, a * 10) * (1 - a) * 0.86;
    });
  }
}

export function keep(
  root: T.Group,
  chapter: number,
  map: T.Texture,
  animate: Animation[],
  level: number,
  repair = 0,
) {
  const m = new Mason(chapter, level),
    f = m.f;
  const trim = level === 1 ? plank : 0xe0c89d,
    ledge = level === 1 ? oak : 0x9e886e;
  if (level === 2) {
    m.base.box(stones[chapter], 0, 0.31, -2.62, 5.32, 0.62, 4.59);
    m.base.box(stones[chapter], 0, 0.84, -2.85, 3.62, 1.68, 2.85);
    m.base.box(stones[chapter], 0, 1.24, -0.85, 1.6, 1.87, 1.045);
  }
  // Terraced inner keep and paired gate towers remain even with no improvements.
  m.wall.box(m.stone, 0, 0.29, -2.62, 5.25, 0.58, 4.52);
  f.box(ledge, 0, 0.55, -2.62, 5.34, 0.14, 4.6);
  m.wall.box(m.stone, 0, 1.58, -2.85, 3.54, 2.94, 2.79);
  m.hip(0, 3, -2.85, 3.89, 3.07, 1.26);
  const flame = haze();
  for (const s of [-1, 1]) {
    for (const z of [1.32, 2.34, 4.76]) {
      const fire = glow(root, flame, 0xff9123, 1.19);
      fire.position.set(1.08 * s, 0.8, z);
      animate.push((t) => {
        fire.material.opacity =
          0.62 + 0.14 * Math.sin(t * 7 + s + z) + 0.11 * Math.sin(t * 13 - z);
      });
    }
    for (const x of [0.83, 0.29]) {
      f.box(ledge, x * s, 3.32, -1.47, 0.38, 0.43, 0.42);
      m.hip(x * s, 3.52, -1.44, 0.52, 0.47, 0.3);
      m.arch(x * s, 3.14, -1.24, 0.17, 0.31);
    }
    f.rod(brass, [s * 1.82, 4.58, -1.64], [s * 1.82, 5.21, -1.64], 0.016);
    pennant(root, s * 1.82, 5.06, -1.64, m.roof, animate);
  }
  m.tower(-0.46, -3.3, 0.76, 4.05, 1.74);
  if (level === 3) m.tower(0.83, -3.8, 0.51, 3.72, 1.38);
  for (const side of [-1, 1]) {
    if (level >= 2) m.tower(1.95 * side, -3.98, 0.49, 2.86, 1.15);
    m.tower(1.82 * side, -1.64, 0.52, 3.28, 1.37);
    if (level === 3) {
      m.tower(side * 2.35, -4.43, 0.44, 3.64, 1.29);
      m.banner(side * 1.17, 2.46, -1.37);
    }
    if (repair && side === 1) {
      breach(root, f, animate, repair, 1.7, -0.53, level === 1);
      continue;
    }
    if (level >= 2) m.tower(2.2 * side, -0.84, 0.4, 1.89, 0.95);
    m.wall.box(m.stone, side * 1.65, 0.94, -0.66, 1.5, 1.1, 0.46);
    for (let i = 0; i < 5; i++)
      f.box(trim, side * (1.16 + i * 0.25), 1.58, -0.66, 0.14, 0.23, 0.5);
    m.banner(side * 1.55, 1.1, -0.4);
    m.tower(side * 0.85, -0.7, 0.32, 2.24, level === 1 ? 0 : 0.86);
    m.banner(side * 0.86, 1.64, -0.337);
    for (let i = 0; i < 5; i++) {
      f.box(trim, side * 1.78, 1.51, -3.75 + i * 0.52, 0.14, 1.97, 0.13);
      f.box(shadow, side * 1.785, 2.59, -3.68 + i * 0.46, 0.06, 0.53, 0.18);
    }
  }
  for (const y of [1.69, 2.93]) f.box(trim, 0, y, -2.82, 3.68, 0.125, 2.92);
  for (let i = -3; i <= 3; i++) m.arch(i * 0.39, 2.06, -1.44, 0.2, 0.6);
  m.wall.box(m.stone, 0, 1.25, -0.85, 1.57, 1.85, 1.03);
  f.box(trim, 0, 2.17, -0.85, 1.66, 0.12, 1.06);
  for (let i = -3; i <= 3; i++)
    f.box(trim, i * 0.204, 2.32, -0.36, 0.13, 0.21, 0.2);
  m.arch(0, 0.61, -0.312, 0.94, 1.37, true);
  for (let i = 0; i < 6; i++)
    f.box(
      i % 2 ? ledge : trim,
      0,
      0.055 + i * 0.1,
      0.69 - i * 0.163,
      1.77,
      0.112,
      0.23,
    );
  f.rod(brass, [-0.46, 5.72, -3.3], [-0.46, 6.65, -3.3], 0.022);
  pennant(root, -0.46, 6.4, -3.3, m.roof, animate);
  m.finish(root, map);
}

export function buildPlot(
  root: T.Group,
  p: Pick<Plot, "id" | "level" | "district"> & { repair?: number },
  chapter: number,
  map: T.Texture,
  animate: Animation[],
) {
  const m = new Mason(chapter, p.level),
    f = m.f;
  if (p.repair && p.id !== 6) {
    breach(root, f, animate, p.repair, 0, 0, p.level === 1, true);
    f.mesh(
      root,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 }),
    );
    return;
  }
  switch (p.id) {
    case 0: // Town hall, clock and open belfry
      m.house(0, 0, 2.5, 1.31, 1.37);
      m.wall.box(m.stone, 0, 1.68, 0.28, 0.81, 1.04, 0.8);
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          f.box(oak, s * 0.32, 2.42, 0.28 + k * 0.32, 0.085, 0.58, 0.085);
      f.plate(brass, 0, 2.45, 0.28, 0.12, 0.21, 0.26);
      m.hip(0, 2.67, 0.28, 1, 1, 0.71);
      for (const [r, c, z] of [
        [0.29, brass, 0.688],
        [0.241, iron, 0.71],
      ])
        f.plate(c, 0, 1.85, z, r, r, 0.05, 1, pi / 2);
      f.rod(brass, [0, 1.85, 0.75], [0.12, 1.94, 0.75], 0.023);
      f.rod(brass, [0, 1.85, 0.75], [-0.1, 2.02, 0.75], 0.016);
      break;
    case 1: // Hall of Vows
      m.house(0, 0.08, 1.57, 1.52, 1.55, 0x763344);
      for (const s of [-1, 1]) m.tower(s * 0.88, 0.45, 0.26, 1.81, 1.08);
      for (let i = 0; i < 8; i++)
        f.box(brass, 0, 1.28, 0.88, 0.065, 0.63, 0.054, 0, 0, (i * pi) / 8);
      f.plate(0x61d9fa, 0, 1.28, 0.938, 0.13, 0.13, 0.07, 1, pi / 2);
      break;
    case 2: // Barracks, weapon racks and two archery targets
      m.house(0, -0.32, 2.34, 1.03, 1.02, 0x863832);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const x = s * (0.55 + j * 0.19);
          f.rod(oak, [x, 0.04, 0.4], [x, 0.99, 0.21], 0.023);
          f.plate(0xb9cbd0, x, 1.07, 0.2, 0, 0.06, 0.21);
        }
        f.box(plank, s * 0.8, 0.43, 0.33, 0.84, 0.08, 0.08);
        for (let i = 0; i < 4; i++) {
          const r = 0.32 - i * 0.08;
          f.plate(
            i % 2 ? 0xa63727 : trim,
            s * 0.91,
            0.42,
            0.65 + i * 0.023,
            r,
            r,
            0.045,
            1,
            pi / 2,
          );
        }
      }
      break;
    case 3: // Blacksmith
      m.house(0.34, -0.16, 1.73, 1.26, 1.14, 0x593335);
      m.wall.box(0xb1876e, -0.74, 0.65, 0, 0.92, 1.3, 1.02);
      m.wall.box(0xa78879, -0.74, 1.71, 0, 0.45, 1.63, 0.48);
      f.box(iron, -0.74, 2.55, 0, 0.59, 0.14, 0.63);
      f.box(shadow, -0.74, 0.49, 0.52, 0.7, 0.6, 0.05);
      for (let i = 0; i < 10; i++) {
        const x = -0.96 + i * 0.049;
        f.box(
          i % 2 ? 0xffab28 : 0xd43c15,
          x,
          0.348,
          0.556,
          0.052,
          0.23 + Math.sin(i * 2.35) * 0.12,
          0.048,
        );
        if (i % 2) f.rod(iron, [x, 0.22, 0.588], [x, 0.412, 0.631], 0.016);
      }
      f.box(iron, -0.74, 0.346, 0.626, 0.61, 0.038, 0.045);
      // The coals brighten under the draught. Sparks die off above the flue.
      const sparks = new T.BufferGeometry();
      const flecks = new T.BufferAttribute(new Float32Array(24 * 3), 3);
      sparks.setAttribute("position", flecks);
      const plume = new T.Points(
        sparks,
        new T.PointsMaterial({
          color: 0xffbf55,
          size: 0.034,
          blending: T.AdditiveBlending,
          depthWrite: false,
          transparent: true,
        }),
      );
      plume.frustumCulled = false;
      root.add(plume);
      animate.push((t) => {
        for (let i = 0; i < flecks.count; i++) {
          const a = (i * 0.382 + t * (0.71 + 0.075 * (i % 5))) % 1;
          flecks.setXYZ(
            i,
            -0.74 + 0.19 * Math.sin(i * 1.6) + a * a * 0.65,
            2.55 + a * (0.57 + (i % 5) * 0.24),
            0.135 * Math.cos(i + a * 2),
          );
        }
        flecks.needsUpdate = true;
      });
      const mist = haze();
      const fire = glow(root, mist, 0xff5716, 2.08);
      fire.position.set(-0.74, 0.47, 0.66);
      animate.push((t) => {
        fire.material.opacity = 0.88 + 0.12 * Math.sin(t * 6);
      });
      for (let j = 0; j < 7; j++) {
        const smoke = new T.Sprite(
          new T.SpriteMaterial({
            map: mist,
            color: 0xb1a496,
            transparent: true,
            depthWrite: false,
          }),
        );
        root.add(smoke);
        animate.push((t) => {
          const a = (t * 0.35 + j / 7) % 1;
          smoke.position.set(
            -0.74 + a * a * 0.92,
            2.55 + a * 1.73,
            0.11 * Math.sin(t + j),
          );
          smoke.scale.setScalar(0.51 + a * 1.05);
          smoke.material.opacity = (1 - a) * 0.53;
        });
      }
      f.box(plank, 0.39, 0.2, 0.86, 0.37, 0.45, 0.4);
      f.box(iron, 0.39, 0.5, 0.86, 0.62, 0.18, 0.25);
      break;
    case 4: // Academy observatory
      m.tower(0, 0, 0.96, 1.55, 0);
      if (p.district) {
        upperCourt(
          root,
          styles[chapter].house,
          p.district,
          p.level,
          f,
          animate,
        );
        m.arch(0, 0.04, 1.02, 0.52, 0.96, true);
        break;
      }
      f.orb(
        [
          0x368280, 0x23504b, 0x9fcee7, 0x51b688, 0xae6031, 0x5c2e32, 0x573964,
          0x7ddee1, 0x96402d,
        ][chapter],
        0,
        1.63,
        0,
        1.03,
        0.96,
        1.03,
      );
      for (let j = 0; j < 10; j++)
        f.rod(
          brass,
          [0, 2.66, 0],
          [0.96 * Math.sin(0.63 * j), 1.73, 0.96 * Math.cos(0.63 * j)],
          0.025,
        );
      for (const a of [0, 0.82, -0.82])
        f.add(
          new T.TorusGeometry(0.45, 0.034, 6, 32),
          brass,
          0,
          2.91,
          0,
          0.41,
          a,
        );
      f.orb(light, 0, 2.91, 0, 0.15, 0.15, 0.15);
      m.arch(0, 0.04, 1.02, 0.52, 0.96, true);
      break;
    case 5: // Infirmary
      m.house(0, -0.15, 2.26, 1.32, 1.17, 0x547566);
      f.box(0xfde5c4, 0, 1.31, 0.642, 0.65, 0.66, 0.08);
      for (const a of [0, pi / 2])
        f.box(0xac2823, 0, 1.31, 0.697, 0.16, 0.53, 0.06, 0, 0, a);
      for (const s of [-1, 1])
        f.box(0xc9ae81, 0.78 * s, 0.23, 0.79, 0.69, 0.32, 0.47);
      break;
    case 6: // Outer defenses framing the existing road
      for (const s of [-1, 1]) {
        if (s === 1 && p.repair) {
          for (const x of [1.71, 5.37]) {
            m.wall.box(m.stone, x, 0.48, 0, 1.37, 0.96, 0.46);
            f.box(trim, x, 0.98, 0, 1.38, 0.085, 0.54);
            for (const dx of [-0.48, 0, 0.48])
              f.box(ledge, x + dx, 1.13, 0, 0.21, 0.25, 0.49);
          }
          breach(root, f, animate, p.repair, 3.54, 0, p.level === 1);
          m.tower(6.11, 0, 0.48, 1.48, 0);
          m.tower(1, 0, 0.41, 1.61, 0.82);
          continue;
        }
        if (p.level === 2)
          m.base.box(stones[chapter], s * 3.54, 0.28, 0, 5.05, 0.56, 0.52);
        if (p.level === 1) {
          for (let j = 0; j < 20; j++) {
            const x = s * (1.15 + j * 0.25);
            f.box(j % 2 ? plank : 0x87542f, x, 0.55, 0.24, 0.218, 1.1, 0.135);
            f.plate(plank, x, 1.18, 0.24, 0.006, 0.136, 0.21, 1, 0, 0, 5);
          }
          for (const y of [0.23, 0.83])
            f.box(oak, s * 3.54, y, 0.32, 5, 0.084, 0.085);
        }
        m.wall.box(m.stone, s * 3.54, 0.48, 0, 5.02, 0.96, 0.46);
        f.box(p.level === 1 ? oak : trim, s * 3.54, 0.98, 0, 5.14, 0.085, 0.54);
        if (p.level > 1)
          for (let i = 0; i < 14; i++)
            f.box(ledge, s * (1.2 + i * 0.35), 1.13, 0, 0.21, 0.25, 0.49);
        m.tower(s * 6.11, 0, 0.48, 1.48, 0);
        m.tower(s * 1, 0, 0.41, 1.61, 0.82);
        m.banner(s * 1, 0.9, 0.45);
      }
      m.wall.box(m.stone, 0, 1.48, 0, 1.54, 0.37, 0.53);
      for (let j = -3; j <= 3; j++)
        f.box(iron, j * 0.164, 1.21, 0, 0.047, 0.35, 0.08);
      break;
    case 7: // Signal tower
      m.tower(0, 0, 0.56, 2.73, 1.17);
      f.rod(brass, [0, 3.79, 0], [0, 4.57, 0], 0.021);
      pennant(root, 0, 4.34, 0, m.roof, animate);
      break;
    case 8: // Stables, timber stalls and paddock
      m.house(0, -0.32, 2.25, 1.02, 0.96, 0x996543);
      for (let j = -1; j <= 1; j++) {
        f.box(shadow, j * 0.73, 0.43, 0.267, 0.61, 0.8, 0.05);
        for (let i = 0; i < 5; i++)
          f.box(
            plank,
            j * 0.73 + (i - 2) * 0.107,
            0.22,
            0.316,
            0.095,
            0.43,
            0.07,
          );
        f.box(oak, j * 0.73, 0.26, 0.374, 0.56, 0.059, 0.044, 0, 0, 0.52);
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          f.box(oak, s * 1.1, 0.27, 0.25 + i * 0.26, 0.08, 0.54, 0.08);
          if (i < 2)
            f.box(plank, s * 1.1, 0.19 + i * 0.25, 0.64, 0.06, 0.05, 0.94);
        }
      f.plate(0xd9a94f, -0.79, 0.25, 0.69, 0.24, 0.24, 0.41, 1, pi / 2);
      break;
  }
  m.finish(root, map);
}

export function worksite(root: T.Group, p: Plot, animate: Animation[]) {
  const f = new Forge(),
    progress = p.progress;
  const gate = p.id === 6;
  const width = gate ? 2.36 : p.id === 7 ? 1.64 : 2.44;
  const platform = 0.49 + progress * 1.35;
  // Stack the courses of the unfinished foundation as days elapse.
  for (const side of gate ? [-1, 1] : [0]) {
    const x = side * 3.48,
      span = gate ? 4.95 : width,
      depth = gate ? 0.58 : 1.55;
    if (!p.complete)
      f.box(0x825c40, x, 0.036, 0, span + 0.4, 0.07, depth + 0.34);
    const blocks = Math.round(span / 0.38);
    if (!p.complete)
      for (let row = 0; row < 1 + Math.floor(progress * 7); row++) {
        for (const s of [-1, 1]) {
          for (let j = 0; j < blocks; j++) {
            if (s === 1 && Math.abs(j - (blocks - 1) / 2) < 1 && !gate)
              continue;
            f.box(
              (row + j) % 3 ? plank : oak,
              x - span / 2 + (span * (j + 0.5)) / blocks,
              0.15 + row * 0.173,
              (s * depth) / 2,
              span / blocks - 0.018,
              0.16,
              0.22,
            );
          }
          if (!gate)
            f.box(
              ledge,
              x + (s * span) / 2,
              0.15 + row * 0.173,
              0,
              0.22,
              0.16,
              depth - 0.2,
            );
        }
      }
    for (const s of [-1, 1]) {
      const z = s * (depth * 0.5 + 0.17);
      for (const a of [-1, 0, 1]) {
        f.box(
          oak,
          x + (a * span) / 2,
          platform * 0.5 + 0.27,
          z,
          0.087,
          platform + 0.54,
          0.087,
        );
        if (a !== 1)
          f.rod(
            plank,
            [x + (a * span) / 2, 0.1, z],
            [x + ((a + 1) * span) / 2, platform, z],
            0.05,
          );
      }
      for (const a of [0, 0.38])
        f.box(oak, x, platform + a, z, span + 0.31, 0.064, 0.067);
      for (let k = 0; k < 3; k++)
        f.box(
          plank,
          x,
          platform + 0.071,
          z + (k - 1) * 0.142,
          span + 0.28,
          0.068,
          0.134,
        );
    }
    if (progress >= 0.5 && !gate && !p.complete) {
      for (const a of [-1, 0, 1])
        for (const s of [-1, 1])
          f.rod(
            plank,
            [x + a * width * 0.47, platform, -0.86 * s],
            [x + a * width * 0.47, platform + 0.78, 0],
            0.07,
          );
      f.box(oak, x, platform + 0.78, 0, width, 0.08, 0.08);
    }
  }
  const cx = gate ? 1.25 : -width * 0.4,
    cy = 2.26 + progress * 0.95;
  // Timber crane, counterweight and suspended stone.
  f.rod(oak, [cx, 0, -0.3], [cx, cy + 0.52, -0.3], 0.099);
  f.box(plank, cx + 0.53, cy, -0.3, 2.34, 0.14, 0.15);
  f.box(iron, cx - 0.49, cy - 0.15, -0.3, 0.35, 0.37, 0.38);
  f.rod(oak, [cx, cy - 1, -0.3], [cx + 1.12, cy, -0.3], 0.074);
  f.rod(iron, [cx, cy + 0.5, -0.3], [cx + 1.55, cy, -0.3], 0.021);
  f.plate(brass, cx + 1.55, cy, -0.3, 0.14, 0.14, 0.17, 1, pi / 2);
  const rope = new T.Mesh(
    new T.CylinderGeometry(0.017, 0.017, 1, 6),
    new T.MeshStandardMaterial({ color: oak }),
  );
  root.add(rope);
  const cargo = joint(root, cx + 1.55, 0, -0.3),
    block = new Forge();
  block.box(trim, 0, -0.11, 0, 0.42, 0.24, 0.34);
  for (const s of [-1, 1])
    block.box(iron, s * 0.13, -0.11, 0, 0.05, 0.27, 0.36);
  block.mesh(cargo, new T.MeshStandardMaterial({ vertexColors: true }));
  animate.push((t) => {
    const height = 0.49 + 0.46 * (1 + Math.sin(t * 1.7));
    rope.position.set(cx + 1.55, cy - height / 2, -0.3);
    rope.scale.y = height;
    cargo.position.y = cy - height;
  });
  const pile = gate ? -1.9 : -0.85;
  for (let j = 0; j < 4; j++)
    f.rod(
      j === 3 ? plank : oak,
      [pile - 0.49, j === 3 ? 0.28 : 0.12, 1.31 + (j % 3) * 0.16],
      [pile + 0.48, j === 3 ? 0.28 : 0.12, 1.31 + (j % 3) * 0.16],
      0.087,
    );
  const lx = gate ? 2.6 : 0.62,
    back = gate ? 0.45 : 0.94;
  for (const d of [-0.14, 0.14])
    f.rod(
      plank,
      [lx + d, 0.05, back + 0.55],
      [lx + d, platform + 0.24, back],
      0.033,
    );
  for (let i = 0; i <= platform / 0.19; i++)
    f.box(
      trim,
      lx,
      0.097 + i * 0.19,
      back + 0.55 - (0.55 * (i * 0.19)) / (platform + 0.24),
      0.32,
      0.04,
      0.05,
    );
  // A carpenter on the scaffold works a mallet while the stone is hoisted.
  const worker = joint(root, gate ? -1.9 : -0.51, platform + 0.108, back);
  const body = new Forge();
  for (const x of [-0.06, 0.06])
    body.box(iron, x, 0.102, 0, 0.079, 0.205, 0.109);
  body.plate(0xb04a21, 0, 0.323, 0, 0.109, 0.137, 0.25, 0.78);
  body.orb(0xce8c57, 0, 0.513, 0, 0.086, 0.102, 0.085);
  body.plate(brass, 0, 0.59, 0, 0.075, 0.113, 0.1);
  body.mesh(worker, new T.MeshStandardMaterial({ vertexColors: true }));
  const hand = joint(worker, 0.074, 0.39, 0);
  const tool = new Forge();
  tool.rod(oak, [0, 0, 0], [0.28, 0, 0], 0.034);
  tool.box(iron, 0.26, 0, 0, 0.095, 0.15, 0.092);
  tool.mesh(hand, new T.MeshStandardMaterial({ vertexColors: true }));
  animate.push((t) => {
    hand.rotation.z = 0.12 + 0.96 * Math.sin(t * 5.8);
  });
  f.mesh(root, new T.MeshStandardMaterial({ vertexColors: true }));
}
