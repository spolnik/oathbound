import { fieldWeather } from "./fieldWeather";
import { scenery } from "../game";
import { pavilion, winch, bones } from "./landmarks";
import type { FieldMaps } from "./field";
import { verge, canopy } from "./verge";
import { smoke } from "./rain";
import * as T from "three";
import { passage } from "./procession";
import { Forge, pi } from "./forge";
import { flame, glow, texture } from "./effects";
import { stonework } from "./court";

const tau = pi * 2;
const rock = [
  0xafa08b, 0x597369, 0x92abbe, 0xbdcbb9, 0x665f6a, 0x74433b, 0x413b46,
];
const accent = [
  0xff972d, 0x85f3bd, 0x80eaff, 0x67ffcf, 0xff9836, 0xff4416, 0xff5718,
];

// World coordinates span a twenty-metre square. All terrain is seeded to
// stay stationary through resize, switching views and replays.
function terrain(zone: number, random: () => number) {
  const size = 1024;
  return texture(size, (c) => {
    const colors = [
      [162, 134, 96],
      [75, 90, 58],
      [175, 201, 218],
      [88, 128, 107],
      [85, 78, 79],
      [106, 63, 48],
      [58, 49, 56],
    ][zone];
    const grid = Float32Array.from({ length: 65536 }, () => random() - 0.5);
    const at = (x: number, y: number) => grid[(x & 255) + ((y & 255) << 8)];
    function noise(x: number, y: number) {
      const i = x | 0,
        j = y | 0,
        a = x - i,
        b = y - j;
      return (
        (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
        (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
      );
    }
    const source = c.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const d = (y * size + x) * 4;
        const coarse = noise(x / 78, y / 78),
          fine = noise(x / 13, y / 13);
        const radius = Math.hypot(x - 512, y - 512);
        const track = Math.abs(
          y - 512 + coarse * 40 + 24 * Math.sin(x * 0.012),
        );
        let grain =
          coarse * 0.58 +
          fine * 0.45 +
          noise(x / 3, y / 3) * 0.52 +
          random() * 0.35 -
          0.175;
        if (zone === 0)
          grain +=
            track < 150
              ? 0.08 - Math.exp(-(((track - 68) / 9) ** 2)) * 0.29
              : -0.18;
        if (zone === 1) grain += 0.24 - radius * 0.00092;
        if (zone >= 4) grain += 0.21 - radius * 0.00087;
        grain -= Math.max(0, Math.abs(x - 512) - 285) * 0.00265;
        if (zone === 6) grain += 0.18 * noise(x / 7, y / 7);
        for (let j = 0; j < 3; j++)
          source.data[d + j] =
            colors[j] * (1 + grain) +
            (zone === 0 && track > 155 && j === 1 ? 20 : 0);
        source.data[d + 3] = 255;
      }
    c.putImageData(source, 0, 0);
    if (zone >= 3 && zone <= 5) {
      c.translate(512, 512);
      const inner = zone === 3 ? "#447265" : zone === 4 ? "#48444b" : "#492e2b";
      const edge = zone === 3 ? "#cbb471" : "#bd773c";
      c.globalAlpha = 0.68;
      for (let r = 36; r <= 425; r += 37) {
        const n = Math.max(10, Math.floor(r / 11));
        c.rotate(0.42);
        for (let i = 0; i < n; i++) {
          c.beginPath();
          c.arc(0, 0, r, (i * tau) / n + 0.005, ((i + 1) * tau) / n - 0.005);
          c.strokeStyle = i % 3 ? inner : "#1a171b";
          c.lineWidth = 35;
          c.globalAlpha = 0.16 + random() * 0.31;
          c.stroke();
        }
        c.globalAlpha = 0.76;
        c.strokeStyle = "#100f1a";
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, r + 18, 0, tau);
        c.stroke();
      }
      c.strokeStyle = edge;
      c.lineWidth = 3;
      for (const r of [78, 84, 172, 184, 304, 312]) {
        c.beginPath();
        c.arc(0, 0, r, 0, tau);
        c.stroke();
      }
      const count = zone === 3 ? 12 : zone === 4 ? 8 : 6;
      for (let i = 0; i < count; i++) {
        c.rotate(tau / count);
        c.beginPath();
        c.moveTo(0, 12);
        if (zone === 3) {
          c.bezierCurveTo(58, 72, 9, 119, 0, 168);
          c.bezierCurveTo(-9, 119, -58, 72, 0, 12);
        } else {
          c.lineTo(32, 82);
          c.lineTo(0, 168);
          c.lineTo(-32, 82);
          c.closePath();
        }
        c.stroke();
      }
      c.resetTransform();
      c.globalAlpha = 1;
    }
    if (zone === 2 || zone >= 5) {
      const ice = zone === 2;
      for (let i = 0; i < (zone === 6 ? 47 : 66); i++) {
        let a = i * 2.4,
          x = 512 + Math.cos(a) * 470,
          y = 512 + Math.sin(a) * 470;
        c.beginPath();
        c.moveTo(x, y);
        const l = 8 + random() * (zone === 6 ? 29 : 22);
        for (let j = 0; j < l; j++) {
          const nextX = x - Math.cos(a) * 11 - random() * 32 + 16;
          const nextY = y - Math.sin(a) * 11 - random() * 32 + 16;
          for (let k = 1; k < 6; k++)
            c.lineTo(
              x + ((nextX - x) * k) / 6 + random() * 3 - 1.5,
              y + ((nextY - y) * k) / 6 + random() * 3 - 1.5,
            );
          x = nextX;
          y = nextY;
          c.lineTo(x, y);
        }
        c.lineWidth = 1 + random() * (zone === 6 ? 9 : 5);
        c.strokeStyle = ice ? "#5687a3a6" : "#200e19";
        c.stroke();
        c.shadowColor = ice ? "#dbffff" : "#ff2700";
        c.shadowBlur = ice ? 2 : 11;
        c.lineWidth *= 0.46;
        c.strokeStyle = ice ? "#c3eeff" : "#ff6519";
        c.stroke();
        c.lineWidth *= 0.33;
        c.strokeStyle = ice ? "#ffffff" : "#ffde72";
        c.stroke();
        c.shadowBlur = 0;
      }
    }
    // Fallen leaves, gravel and flecks of reflected light.
    for (let i = 0; i < 6700; i++) {
      const x = random() * size,
        y = random() * size;
      if (Math.hypot(x - 512, y - 512) < 190 && random() < 0.86) continue;
      c.fillStyle =
        zone === 1 || zone === 3
          ? i % 2
            ? "#b7893387"
            : "#1c402ca8"
          : i % 2
            ? "#ffffe92d"
            : "#160e1666";
      c.beginPath();
      c.ellipse(
        x,
        y,
        random() * 3 + 0.5,
        0.4 + random(),
        random() * pi,
        0,
        tau,
      );
      c.fill();
    }
  });
}

export function landscape(
  scene: T.Scene,
  map: T.Texture,
  zone: number,
  { stone: [paving, wall], floor: surface, crags, canopy: oak }: FieldMaps,
  dark: boolean,
  region = zone,
) {
  let seed = 501 + zone;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cave = zone === 6,
    forest = zone === 1,
    elven = zone === 3,
    ice = zone === 2;
  const tint = cave && dark ? 0xad76ff : region === 7 ? 0x49ffb1 : accent[zone];
  const groundMap = surface ? null : terrain(zone, random);
  if (groundMap) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(34, 34),
      new T.MeshStandardMaterial({
        map: groundMap,
        bumpMap: groundMap,
        bumpScale: 0.042,
        roughness: ice ? 0.46 : 0.87,
        emissiveMap: zone >= 5 ? groundMap : null,
        emissive: zone >= 5 ? 0xff6812 : 0,
        emissiveIntensity: 0.42,
      }),
    );
    groundMap.wrapS = groundMap.wrapT = T.MirroredRepeatWrapping;
    groundMap.repeat.setScalar(1.7);
    groundMap.offset.setScalar(-0.35);
    plane.rotation.x = -pi / 2;
    plane.receiveShadow = true;
    scene.add(plane);
  }
  const rear = new T.Group();
  scene.add(rear);
  const cliffs = new Forge();
  const trees: T.Vector3[] = [];
  const stone = new Forge(),
    wood = new Forge(),
    details = new Forge(),
    leaves = new Forge();
  const fires: T.IUniform<number>[] = [];
  const glows: ReturnType<typeof glow>[] = [];
  const gusts: ((time: number) => void)[] = [];
  const brass = 0xb98646;
  function light(x: number, y: number, z: number) {
    if (!ice && !elven && !forest) {
      const fire = flame(rear, 1.12, 1.82);
      fire.position.set(x, y + 0.4, z);
      fire.rotation.x = -0.57;
      fires.push(fire.material.uniforms.time);
      gusts.push(smoke(rear, x, z, y));
    }
    const halo = glow(rear, map, tint, 3.8);
    halo.position.set(x, y + 0.26, z);
    glows.push(halo);
    const point = new T.PointLight(tint, 9, 5);
    point.position.set(x, y + 0.44, z + 0.4);
    rear.add(point);
  }
  function boulder(x: number, z: number, h: number, w: number) {
    const g = new T.IcosahedronGeometry(1, w > 0.55 ? 2 : 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i);
      const r =
        1 +
        0.11 * Math.sin(a * 12 + b * 4 + c * 7 + z) +
        0.09 * Math.sin(c * 17 - b * 4);
      p.setXYZ(i, a * r * w, (b + 0.35) * h * r, c * r * w);
    }
    g.computeVertexNormals();
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) {
      const dx = n.getX(i) + (p.getX(i) * 0.78) / w,
        dy = n.getY(i) + (p.getY(i) / h - 0.35) * 0.78,
        dz = n.getZ(i) + (p.getZ(i) * 0.78) / w;
      const len = Math.hypot(dx, dy, dz);
      n.setXYZ(i, dx / len, dy / len, dz / len);
    }
    cliffs.add(
      g,
      crags
        ? ice
          ? 0xccdeff
          : forest || elven
            ? 0x9ca68a
            : 0xb8a99d
        : rock[zone],
      x,
      -0.1,
      z,
      0,
      random() * tau,
    );
  }
  // A deep, irregular horizon prevents the edge of the stage showing at a low angle.
  for (let i = 0; i < 42; i++) {
    const x = random() * 27 - 13.5;
    boulder(
      x,
      -7 - random() * 4,
      1 + random() * (cave || ice ? 6 : 2),
      1.2 + random(),
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const z = i * 0.95 - 7;
      boulder(
        s * (7.6 + random()),
        z,
        0.25 + random() * (z < 1 ? 1.87 : 0.6),
        0.46 + random() * 0.89,
      );
    }
    for (let i = 0; i < 70; i++) {
      const a = random() * tau,
        r = 5.75 + random() * 2;
      if (Math.sin(a) > 0 && Math.abs(r * Math.cos(a)) < 5.4) continue;
      boulder(
        s * r * Math.cos(a) * 1.22,
        r * Math.sin(a),
        0.04 + random() * 0.18,
        0.06 + random() * 0.27,
      );
    }
  }
  // Complete the flanks outside the playable lanes, including ultrawide screens.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 68; j++) {
      const z = random() * 19 - 10;
      const x = s * (7.25 + random() * 6.9);
      if (ice || cave || zone === 5) {
        const height =
          (0.4 + random() * 2.2) * Math.min(1, (Math.abs(x) - 6) * 0.42);
        boulder(x, z, height * 0.8, 0.43 + random() * 0.97);
      } else if (forest || elven) {
        const crown = 0.95 + random() * 1.7;
        wood.rod(
          forest ? 0x463723 : 0x756858,
          [x, 0, z],
          [x + 0.13, crown, z],
          0.21,
          0.085,
        );
        if (oak) {
          trees.push(new T.Vector3(x, crown, z));
          continue;
        }
        const greens = elven
          ? [0x345f4b, 0x467766, 0x73a87a]
          : [0x243b20, 0x3c582a, 0x62823a];
        for (let k = 0; k < 8; k++) {
          const a = k * 2.4;
          const radius = (1 - k / 9) * 0.8;
          leaves.add(
            new T.DodecahedronGeometry(0.45 + random() * 0.34).scale(
              1,
              0.58,
              0.85,
            ),
            greens[k < 4 ? 0 : k < 7 ? 1 : 2],
            x + Math.sin(a) * radius,
            crown - 0.42 + 0.13 * k,
            z + Math.cos(a) * radius,
            random() * 0.45,
            a,
          );
        }
      } else if (zone === 0) {
        boulder(x, z, 0.15 + random() * 0.42, 0.23 + random() * 0.86);
      } else
        stone.box(
          rock[zone],
          x,
          0.06,
          z,
          1.52,
          random() * 0.76,
          1.43,
          0,
          random(),
        );
    }
  }
  if (zone === 0) {
    // King's Road. Timber barricades and a pair of ridge tents.
    for (let i = 0; i < 41; i++) {
      const x = (i - 20) * 0.4;
      if (Math.abs(x) < 1.9) continue;
      const h = 1.5 + random() * 0.67;
      wood.plate(0x794729, x, h / 2, -5.7, 0.16, 0.19, h);
      wood.plate(0xb28956, x, h + 0.19, -5.7, 0, 0.16, 0.4);
    }
    for (const s of [-1, 1]) {
      wood.box(0x522f1d, s * 5, 1.27, -5.49, 6, 0.16, 0.18);
      gusts.push(pavilion(rear, details, s * 3.86));
      wood.rod(0x613618, [s * 3.86, 0, -3.71], [s * 3.86, 2.64, -3.71], 0.072);
      for (let j = 0; j < 3; j++) {
        const x = s * (5.4 + j * 0.79);
        wood.plate(0x784226, x, 0.42, -3.96, 0.4, 0.37, 0.84);
        for (const y of [0.12, 0.68])
          details.plate(0x342b2c, x, y, -3.96, 0.413, 0.413, 0.083);
      }
      for (const h of [0.16, 0.36, 0.53])
        details.plate(0x56372a, s * 2.02, h, -4.54, 0.385, 0.31, 0.14);
      for (let j = 0; j < 7; j++) {
        const a = (tau * j) / 7;
        details.rod(
          0x422c21,
          [s * 2.02 + 0.32 * Math.sin(a), 0.25, -4.54 + 0.32 * Math.cos(a)],
          [s * 2.02 + 0.46 * Math.sin(a), 0.91, -4.54 + 0.46 * Math.cos(a)],
          0.046,
          0.019,
        );
      }
      light(s * 2.02, 0.64, -4.54);
    }
  }
  if (forest || elven) {
    for (let i = 0; i < 32; i++) {
      const x = random() * 23 - 11.5,
        z = -6.05 - random() * 5;
      const bark = elven ? 0x958565 : 0x76513a;
      const r = 0.22 + random() * 0.45;
      const lean = random() - 0.5;
      wood.rod(bark, [x, -0.12, z], [x + lean, 6, z], r, r * 0.64);
      for (let j = 0; j < 7; j++) {
        const a = (tau * j) / 7;
        wood.rod(
          bark,
          [x, 1.04, z],
          [x + Math.cos(a) * r * 3, 0, z + Math.sin(a) * 1.35],
          r * 0.57,
          0.05,
        );
        wood.rod(
          bark,
          [x + lean, 2.65, z],
          [x + Math.cos(a) * 1.62, 4.35, z + Math.sin(a)],
          r * 0.36,
          0.052,
        );
      }
    }
    for (const s of [-1, 1]) light(s * 3.5, 1.26, -4.5);
  }
  // Keep the near bank outside the portrait formation as the far bank
  // recedes between dungeon chambers.
  const bank = new T.Group();
  scene.add(bank);
  if (zone === 0 || forest || elven) {
    gusts.push(
      verge(bank, surface?.name ?? (zone === 0 ? "road" : "wood"), random),
    );
  }
  if (ice || cave) {
    for (let i = 0; i < 64; i++) {
      const x = random() * 18 - 9,
        z = -4.85 - random() * 2.9;
      const h = 0.55 + random() * 3.8;
      stone.plate(
        rock[zone],
        x,
        h * 0.46,
        z,
        0.015,
        0.28 + random() * 0.74,
        h,
        1,
        random() * 0.22,
        random() * 0.62 - 0.31,
        6,
      );
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 16; j++) {
        const x = s * (4.4 + random() * 2.6),
          z = -4.7 + random() * 1.04,
          h = 0.4 + random() * 2.21;
        details.plate(
          ice ? 0x8dd4ec : dark ? 0x685594 : 0x611e15,
          x,
          h * 0.4,
          z,
          0.02,
          0.22,
          h,
          0.88,
          0,
          random() - 0.5,
          5,
        );
      }
      if (cave) {
        bones(details, s * 6.35, -2.91);
        for (let i = 0; i < 290; i++) {
          const x = s * (1.9 + random() * 4.6),
            z = -4.5 - random() * 1.45;
          const y = 0.04 + 0.28 * Math.sin(x * 2) ** 2 * random();
          details.plate(
            dark ? (i % 3 ? 0xa2a3b2 : 0x665d73) : i % 3 ? 0xffb03f : 0xcb7d26,
            x,
            y,
            z,
            0.092,
            0.101,
            0.056,
            1,
            random() * 0.52,
            random(),
            8,
          );
        }
      }
      light(s * 4.86, 0.97, -4.4);
    }
  }
  if ((elven && region !== 7) || zone === 4 || zone === 5) {
    const color = rock[zone];
    for (const x of [-6.4, -3.5, 3.5, 6.4]) {
      const z = -5.48;
      if (elven) {
        stone.plate(0xece3bd, x, 2.65, z, 0.24, 0.46, 5.3);
        for (let i = 0; i < 8; i++)
          details.rod(
            brass,
            [x + 0.38 * Math.cos(i), 0.6, z + 0.38 * Math.sin(i)],
            [x + 0.25 * Math.cos(i), 4.25, z + 0.25 * Math.sin(i)],
            0.032,
          );
        for (let i = 0; i < 12; i++) {
          const a = ((i / 12) * pi) / 2,
            b = (((i + 1) / 12) * pi) / 2;
          const arc = (t: number) => [
            x - Math.sign(x) * Math.abs(x) * (1 - Math.cos(t)),
            2.3 + Math.sin(t) * 3,
            z,
          ];
          stone.rod(0xdad7b4, arc(a), arc(b), 0.21);
        }
      } else {
        stone.box(color, x, 2.65, z, 1.31, 5.3, 1.26);
        for (let j = 0; j < 4; j++)
          details.box(
            brass,
            x,
            1.52 + j * 0.76,
            z + 0.67,
            0.47,
            0.47,
            0.07,
            0,
            0,
            pi / 4,
          );
        if (zone === 5)
          for (let k = -1; k <= 1; k++)
            details.plate(
              0x371b1d,
              x + k * 0.44,
              3.54,
              z + 0.51,
              0.01,
              0.25,
              3,
              1,
              0.05,
              -k * 0.22,
              5,
            );
      }
      for (const y of [0.28, 0.71, 3.7, 4.6])
        stone.plate(color, x, y, z, 0.84, 0.9, 0.4, 1, 0, 0, elven ? 12 : 4);
      details.plate(brass, x, 0.95, z, 0.68, 0.78, 0.08);
    }
    if (!elven)
      for (const s of [-1, 1]) {
        stone.plate(color, s * 2.4, 0.51, -4.72, 0.45, 0.58, 1);
        details.plate(brass, s * 2.4, 1.15, -4.72, 0.62, 0.34, 0.34);
        light(s * 2.4, 1.48, -4.72);
      }
    if (zone === 4 || region === 8) {
      for (const d of [-1, 1]) gusts.push(winch(rear, d * 4.68, -4.73));
    }
    if (zone === 4)
      for (let i = 0; i < 4; i++)
        stone.box(color, 0, 0.18 * i, -4.2 - i * 0.57, 3.46, 0.38, 0.59);
  }
  // Keep the walkable lanes clear in both camera orientations.
  if (region === 6 && ice) {
    // Ribbed nave with gilded bases and inset blue glass.
    const marble = 0x94a9c1;
    for (const side of [-1, 1]) {
      const x = side * 6.28;
      for (let j = 0; j < 4; j++) {
        const z = -4.4 + j * 2.85;
        const height = j === 3 ? 1.32 : 3.58;
        for (const y of [0.12, 0.4, height - 0.18])
          stone.plate(marble, x, y, z, 0.61, 0.66, 0.23, 1, 0, 0, 8);
        stone.plate(marble, x, height / 2, z, 0.36, 0.45, height, 1, 0, 0, 8);
        for (const y of [0.54, height - 0.36])
          details.plate(brass, x, y, z, 0.48, 0.48, 0.09);
        for (let l = 0; l < 8; l++)
          details.rod(
            0xe9f3ff,
            [
              x + 0.4 * Math.sin((l * pi) / 4),
              0.38,
              z + 0.4 * Math.cos((l * pi) / 4),
            ],
            [
              x + 0.34 * Math.sin((l * pi) / 4),
              height - 0.18,
              z + 0.34 * Math.cos((l * pi) / 4),
            ],
            0.064,
          );
        if (j >= 2) continue;
        for (const d of [1, -1]) {
          const arc = (t: number) => [
            x,
            1.67 + 2.6 * Math.sin(t),
            z + 1.425 + d * 1.425 * Math.cos(t),
          ];
          for (let l = 0; l < 12; l++)
            stone.rod(
              marble,
              arc((l * pi) / 24),
              arc(((l + 1) * pi) / 24),
              0.146,
            );
        }
        for (let l = -2; l <= 2; l++) {
          const h = 3.35 - 0.32 * Math.abs(l);
          details.box(
            l % 2 ? 0x1767ac : 0x50cfff,
            x + side * 0.12,
            h / 2,
            z + 1.425 + l * 0.38,
            0.09,
            h,
            0.34,
          );
          details.rod(
            brass,
            [x, 0, z + 1.61 + l * 0.38],
            [x, h, z + 1.61 + l * 0.38],
            0.032,
          );
        }
      }
    }
  }
  if (region === 7) {
    for (const side of [-1, 1]) {
      const x = side * 2.35;
      stone.box(0x3f4544, x, 1.9, -5.7, 0.92, 3.8, 0.93);
      for (let k = 0; k < 4; k++) {
        stone.box(0x646663, x, 0.2 + k * 0.91, -5.7, 1.17, 0.23, 1.17);
        details.box(
          0x888664,
          x,
          0.54 + k * 0.91,
          -5.22,
          0.19,
          0.19,
          0.04,
          0,
          0,
          pi / 4,
        );
      }
      for (let j = 0; j < 7; j++) {
        const a = ((j + 0.5) * pi) / 14;
        stone.box(
          0x536463,
          x * Math.cos(a),
          3.05 + 2.35 * Math.sin(a),
          -5.7,
          0.88,
          0.51,
          0.95,
          0,
          0,
          -side * a,
        );
      }
      for (let j = 0; j < 9; j++) {
        const y = 0.32 + 0.16 * Math.cos(j);
        const px = x - 0.65 + random() * 1.3,
          pz = -4.85 + random() * 0.55;
        details.plate(0xb79866, px, y / 2, pz, 0.047, 0.05, y);
        const wick = glow(rear, map, 0x68ffbe, 0.43);
        wick.position.set(px, y + 0.035, pz);
        glows.push(wick);
      }
    }
    const granite = 0x424750;
    for (const side of [-1, 1])
      for (let row = 0; row < 5; row++) {
        const x = side * (6.36 + random() * 0.23),
          z = -4.2 + row * 2.1,
          h = 1.05 + random() * 0.59;
        stone.box(granite, x, 0.15, z, 1.3, 0.32, 1.8);
        stone.box(0x736d63, x, 0.36, z, 1.08, 0.14, 1.52);
        stone.box(granite, x, h * 0.5, z - 0.53, 0.82, h, 0.29);
        stone.orb(granite, x, h, z - 0.53, 0.41, 0.42, 0.152);
        details.box(0xc5cbbc, x, h, z - 0.37, 0.12, 0.65, 0.07);
        details.box(0xc5cbbc, x, h + 0.09, z - 0.37, 0.45, 0.11, 0.08);
        const mist = glow(rear, map, 0x24ffad, 1.65);
        mist.position.set(x, 0.64, z + 0.3);
        glows.push(mist);
      }
  }
  if (region === 8) {
    for (const side of [-1, 1]) {
      const x = 6.1 * side;
      for (const z of [-3.6, 0.24, 3.8]) {
        stone.plate(0x512925, x, 0.46, z, 0.6, 0.87, 0.94, 1, 0, 0, 8);
        details.box(0x332832, x, 1.14, z, 0.62, 0.56, 0.63);
        details.box(0x704031, x, 1.52, z, 1.35, 0.27, 0.68);
        details.rod(
          0xff9827,
          [x - side * 0.62, 1.54, z],
          [x - side * 1.2, 1.64, z],
          0.18,
          0.014,
        );
        for (let t = 0; t < 9; t++)
          details.add(
            new T.TorusGeometry(0.117, 0.044, 6, 12).scale(1, 1.7, 1),
            t % 2 ? 0x553535 : 0x977363,
            x + side * 0.49,
            1.7 + t * 0.31,
            z,
            0,
            t % 2 ? pi / 2 : 0,
          );
      }
    }
  }
  // Rounded boulders cross multiple projection axes. Blend the three
  // projections per fragment so the rock grain never stretches at a ridge.
  const rockMesh = stonework(cliffs, rear, crags ?? wall);
  rockMesh.material.name = "cliff";
  rockMesh.material.onBeforeCompile = (shader) => {
    const coords = "varying vec3 cliffPoint; varying vec3 cliffNormal;\n";
    shader.vertexShader =
      coords +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
      cliffPoint=position;cliffNormal=normal;`,
      );
    shader.fragmentShader =
      coords +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
        vec3 face=pow(abs(cliffNormal),vec3(4.));
        face/=max(.001,dot(face,vec3(1.)));
        vec3 tex=cliffPoint*.235;
        vec3 rock=texture2D(map,tex.yz).rgb*face.x+texture2D(map,tex.xz).rgb*face.y+texture2D(map,tex.xy).rgb*face.z;
        float relief=dot(rock,vec3(.27,.58,.15));
        diffuseColor.rgb*=rock*(.44+.32*smoothstep(-.1,1.3,cliffPoint.y));
      `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          "normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(relief),dFdy(relief))*.17,faceDirection);",
        );
  };
  // Keep the architecture and ice spires separate from the rock faces.
  if (cave || ice) {
    const strata = texture(512, (c) => {
      const image = c.createImageData(512, 512);
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          const i = (512 * y + x) * 4;
          const layer = Math.sin(
            y * 0.093 + Math.sin(0.034 * x) + 0.7 * Math.sin(0.11 * (y + x)),
          );
          const fleck = random();
          const value =
            132 +
            layer * 8 +
            Math.sin(0.31 * y + layer) * 6 +
            fleck * 98 +
            12 * Math.sin(0.07 * x + 0.055 * y + layer) +
            9 * Math.sin(x * 0.31 + y * 0.12 + layer * 2);
          image.data[i] = value;
          image.data[i + 1] = value;
          image.data[i + 2] = value;
          image.data[i + 3] = 255;
        }
      c.putImageData(image, 0, 0);
    });
    strata.wrapS = strata.wrapT = T.MirroredRepeatWrapping;
    stonework(stone, rear, strata);
  } else if (zone !== 0 && !forest) stonework(stone, rear, wall);
  if (zone !== 0 && !forest && !elven) paving.dispose();
  if (zone === 0 || forest || elven) stonework(wood, rear, paving);
  if (oak) gusts.push(canopy(rear, trees, oak, elven, random));
  else if (forest || elven) {
    const clusters = texture(512, (c) => {
      c.fillStyle = "#777";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 18000; i++) {
        c.fillStyle = ["#343831", "#687569", "#a4afa4", "#eaf8dd"][i % 4];
        c.beginPath();
        c.ellipse(
          random() * 512,
          random() * 512,
          2 + random() * 6,
          1 + random() * 2,
          random() * pi,
          0,
          tau,
        );
        c.fill();
      }
    });
    clusters.wrapS = clusters.wrapT = T.RepeatWrapping;
    clusters.repeat.setScalar(1.7);
    stonework(leaves, rear, clusters);
  }
  if (!forest)
    details.mesh(
      rear,
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: ice ? 0.12 : 0.49,
        roughness: 0.43,
      }),
    );
  const place = cave ? (dark ? "obsidian" : "ashwing") : scenery[region];
  const weather = fieldWeather(scene, place, tint);
  const track =
    cave || (region >= 6 && region <= 8)
      ? passage(scene, map, zone, dark, wall)
      : null;
  return (time: number, portrait: boolean, distance = 0) => {
    rear.position.z = portrait ? -2.28 : 0;
    bank.rotation.y = portrait && region === 7 ? pi / 2 : 0;
    bank.scale.z = portrait && region !== 7 ? (zone === 0 ? 1.95 : 1.47) : 1;
    if (track) {
      track(time, portrait, distance);
      groundMap?.offset.set(
        -0.35 + (portrait ? 0 : distance / 20),
        -0.35 + (portrait ? distance / 20 : 0),
      );
      // Leave space for the winding road through the outer chambers.
      const remaining = 1 - distance / 30;
      rear.scale.x = 1 + (portrait ? 0.14 : 0.74) * remaining;
      rear.position.x = portrait ? 0 : 3.4 * remaining;
      rear.position.z -= remaining * (portrait ? 4.7 : 1.9);
    }
    gusts.forEach((update) => update(time));
    fires.forEach((f, i) => (f.value = time + i));
    glows.forEach(
      (g, i) => (g.material.opacity = 0.53 + 0.13 * Math.cos(time * 7 + i)),
    );
    weather(time);
  };
}
