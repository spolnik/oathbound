import * as T from "three";
import { hexPoint, gateHex } from "../vault";
import { gateDepth } from "./causeway";
import { stonework } from "./court";
import { Forge, joint, pi } from "./forge";
import type { Frame, Siege } from "../combat";

export function siegeScene(scene: T.Scene, s: Siege, wall: T.Texture) {
  const root = joint(scene),
    gate = joint(root),
    doors = joint(gate),
    cart = joint(root),
    lever = joint(cart);
  const steel = 0x424556,
    brass = 0xc58946,
    oak = 0x61341e,
    stone = 0x937d64,
    edge = 0xc8b395;
  const f = new Forge(),
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  for (const d of [-1, 1]) {
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 8; k++)
        f.box(
          [stone, 0x806f60, 0x756861, 0x9a8974][(k * 7 + j * 3) % 4],
          d * (1.72 + k * 0.57 + (j % 2) * 0.25),
          j * 0.25 + 0.12,
          0,
          0.554,
          0.24,
          0.62,
        );
    for (let j = 0; j < 9; j++)
      f.box(edge, d * (1.58 + j * 0.55), 1.65, 0, 0.31, 0.36, 0.67);
    const x = d * 1.13;
    for (let j = 0; j < 9; j++)
      f.plate(
        j % 3 === 0 ? edge : stone,
        x,
        j * 0.26 + 0.13,
        0,
        0.57,
        0.57,
        0.249,
      );
    f.plate(edge, x, 2.38, 0, 0.66, 0.59, 0.22);
    for (let j = 0; j < 10; j++) {
      const a = (j * pi) / 5;
      f.box(
        edge,
        x + 0.54 * Math.cos(a),
        2.6,
        0.54 * Math.sin(a),
        0.22,
        0.28,
        0.2,
        0,
        -a,
      );
    }
    f.box(steel, x, 1.77, 0.57, 0.105, 0.39, 0.04);
    f.box(s.friendly ? 0x872725 : 0x274686, x, 1.04, 0.59, 0.45, 0.75, 0.03);
    f.box(brass, x, 1.06, 0.62, 0.18, 0.18, 0.025, 0, 0, pi / 4);
  }
  f.box(edge, 0, 1.94, 0, 1.6, 0.32, 0.72);
  stonework(f, gate, wall);
  for (let j = -4; j <= 4; j++)
    f.box(j % 2 ? oak : 0x814428, j * 0.15, 0.9, 0, 0.145, 1.8, 0.14);
  for (const y of [0.23, 0.96, 1.6]) f.box(steel, 0, y, 0.09, 1.4, 0.13, 0.06);
  f.box(brass, 0, 0.95, 0.18, 0.3, 0.3, 0.05, 0, 0, pi / 4);
  f.mesh(doors, mat);
  const ram = s.engine === "Ram";
  for (const d of [-1, 1]) {
    f.box(oak, 0, 0.43, d * 0.34, 1.68, 0.16, 0.15);
    for (const x of [-0.57, 0.57]) {
      f.rod(steel, [x, 0.28, d * 0.35], [x, 0.28, d * 0.54], 0.295);
      f.rod(oak, [x, 0.28, d * 0.54], [x, 0.28, d * 0.56], 0.238);
      f.rod(brass, [x, 0.28, d * 0.56], [x, 0.28, d * 0.59], 0.093);
      f.rod(oak, [x, 0.43, d * 0.34], [ram ? x : 0, 1.21, d * 0.34], 0.085);
    }
    f.box(brass, 0, 1.23, d * 0.34, ram ? 1.6 : 0.4, 0.14, 0.14);
  }
  f.rod(steel, [0, 1.18, -0.44], [0, 1.18, 0.44], 0.088);
  f.mesh(cart, mat);
  if (ram) {
    f.rod(oak, [-0.95, 0, 0], [0.98, 0, 0], 0.2);
    f.rod(steel, [0.92, 0, 0], [1.23, 0, 0], 0.265, 0.17);
    for (const x of [-0.65, 0.55])
      f.rod(brass, [x, 0, 0], [x + 0.09, 0, 0], 0.22);
  } else {
    f.box(oak, -0.32, 0, 0, 1.73, 0.14, 0.14);
    f.orb(steel, -1.16, 0.06, 0, 0.3, 0.15, 0.28);
    f.box(brass, 0.48, 0, 0, 0.27, 0.39, 0.35);
  }
  f.mesh(lever, mat);
  // The cover travels with the carriage. Leave the catapult's arm clear.
  if (s.covered) {
    for (const d of [-1, 1]) {
      const z = d * 0.49;
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * 0.23;
        f.box(j % 2 ? oak : 0x9a5c32, x, 0.96, z, 0.219, 1.14, 0.07, d * 0.12);
        for (const y of [0.59, 1.33])
          f.orb(brass, x, y, z + d * 0.076, 0.025, 0.025, 0.02);
      }
      for (const y of [0.59, 1.33])
        f.box(steel, 0, y, z + d * 0.05, 1.68, 0.085, 0.06);
      if (ram) {
        f.box(steel, 0, 1.61, d * 0.31, 1.85, 0.055, 0.75, d * 0.47);
        for (const x of [-0.86, 0, 0.86])
          f.box(brass, x, 1.645, d * 0.31, 0.04, 0.033, 0.75, d * 0.47);
      }
    }
    f.mesh(cart, mat);
  }
  // Fire a quarrel at every actual target. The shaft follows the tangent
  // of the arc so the point, rather than its tail, reaches the shield first.
  const bolts = Array.from({ length: Math.min(4, s.archers ?? 1) }, () => {
    const bolt = joint(root);
    f.rod(0xdd8f47, [0, 0, -0.65], [0, 0, 0], 0.017);
    f.rod(0xffe6af, [0, 0, -0.1], [0, 0, 0.07], 0.05, 0);
    for (let i = 0; i < 3; i++)
      f.box(0xd24928, 0, 0, -0.56, 0.014, 0.098, 0.17, 0, 0, (i * pi) / 3);
    f.mesh(bolt, mat);
    const streak = new T.Mesh(
      new T.ConeGeometry(0.038, 1.32, 6),
      new T.MeshBasicMaterial({
        color: 0xffae53,
        opacity: 0.64,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    streak.rotation.x = -pi / 2;
    streak.position.z = -0.76;
    bolt.add(streak);
    const sparks = joint(root);
    for (let i = 0; i < 9; i++) {
      const r = 0.25 + (i % 3) * 0.1;
      const theta = i * 2.4;
      f.rod(
        i % 2 ? 0xffbe5b : 0xfff2ae,
        [Math.cos(theta) * r * 0.5, Math.sin(theta) * r * 0.5, 0],
        [Math.cos(theta) * r, Math.sin(theta) * r, ((i % 3) - 1) * 0.12],
        0.019,
        0,
      );
    }
    f.mesh(sparks, new T.MeshBasicMaterial({ vertexColors: true }));
    return { bolt, sparks };
  });
  const shot = new T.Mesh(
    new T.IcosahedronGeometry(0.15, 1),
    new T.MeshBasicMaterial({ color: 0xffb345 }),
  );
  scene.add(shot);
  const glow = new T.PointLight(0xff7110, 0, 4);
  scene.add(glow);
  const side = s.friendly ? 1 : -1;
  return (
    frame: Frame,
    p: number,
    portrait: boolean,
    homes: TVector[],
    impact: number,
  ) => {
    const a = frame.siege!;
    const t = Math.min(1, p / impact),
      b = Math.max(0, (p - impact) / (1 - impact));
    const engine = frame.volley === "engine",
      tower = frame.volley === "tower";
    const siege = !!frame.vault?.wall;
    const gx = hexPoint(gateHex)[0];
    const x = siege && !portrait ? gx : 0,
      z = siege ? (portrait ? -gx : 0) : gateDepth(portrait);
    gate.position.set(0, 0, siege && !portrait ? -6.79 : gateDepth(portrait));
    const broken = !a.gate;
    doors.position.y = broken ? -2 * (engine ? Math.min(1, b * 2.6) : 1) : 0;
    doors.rotation.z =
      engine && b > 0 ? Math.sin(b * pi * 5) * (1 - b) * 0.12 : 0;
    cart.position.set(
      ram ? x : -side * (portrait ? 3.72 : 5.86),
      0,
      z + (ram ? 1.86 : 1.04),
    );
    cart.rotation.y = ram ? pi / 2 : side === 1 ? 0 : pi;
    if (siege) {
      const offset =
        ram && engine ? 7.42 - (7.42 - 2.22) * Math.sin(pi * p) ** 2 : 7.42;
      cart.scale.setScalar(0.78);
      cart.position.set(
        portrait ? 0 : -side * offset,
        0,
        portrait ? side * offset : 0,
      );
      cart.rotation.y = (portrait ? pi / 2 : 0) + (side === 1 ? 0 : pi);
      cart.visible = !broken || engine;
    }
    lever.position.set(
      engine && ram ? Math.pow(t, 3) * (1 - b) * (portrait ? 0.85 : 1.26) : 0,
      ram ? 0.92 : 1.18,
      0,
    );
    lever.rotation.z = ram
      ? 0
      : -0.34 - (engine ? Math.min(1, t * 3) * (1 - b) * 1.57 : 0);
    shot.visible = engine && !ram && t < 1;
    if (shot.visible)
      shot.position.set(
        T.MathUtils.lerp(cart.position.x, x, t),
        1.8 - 0.8 * t + 5.8 * t * (1 - t),
        T.MathUtils.lerp(cart.position.z, z, t),
      );
    bolts.forEach(({ bolt, sparks }, j) => {
      const target = homes[frame.affected[j]];
      bolt.visible = tower && !!target && t < 1;
      sparks.visible = tower && !!target && b > 0 && b < 0.44;
      if (!tower || !target) return;
      const [tx, tz] = hexPoint([13, 31, 4, 40][j]);
      const startX = siege
        ? portrait
          ? tz
          : tx
        : x + (j === 0 ? -side : side) * (j === 2 ? 2.54 : 1.13);
      const startZ = siege ? (portrait ? -tx : tz) : z;
      const u = Math.max(0, (t - 0.055 * j) / (1 - 0.055 * j));
      const arc = 3.7 + j * 0.48;
      bolt.position.set(
        T.MathUtils.lerp(startX, target.x, u),
        2.65 - (1.6 - target.y) * u + arc * u * (1 - u),
        T.MathUtils.lerp(startZ, target.z, u),
      );
      bolt.lookAt(
        bolt.position.x + target.x - startX,
        bolt.position.y - 1.6 + target.y + arc * (1 - 2 * u),
        bolt.position.z + target.z - startZ,
      );
      sparks.position.set(target.x, 1.05 + target.y, target.z + 0.12);
      sparks.scale.setScalar(Math.sin(Math.min(b / 0.44, 1) * pi) * 1.25);
    });
    glow.position.set(x, 1, z + 0.8);
    glow.intensity = engine && b > 0 ? 12 * (1 - b) ** 3 : 0;
    return tower && t < 1 ? bolts.filter(({ bolt }) => bolt.visible).length : 0;
  };
}
type TVector = T.Vector3;
