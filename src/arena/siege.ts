import * as T from "three";
import { Forge, joint, pi } from "./forge";
import type { Frame, Siege } from "../combat";

export function siegeScene(scene: T.Scene, s: Siege) {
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
  f.mesh(gate, mat);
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
    const x = portrait ? 0 : side * 3.48,
      z = portrait ? -5.93 : -3.96;
    gate.position.set(x, 0, z);
    const broken = !a.gate;
    doors.position.y = broken ? -2 * (engine ? Math.min(1, b * 2.6) : 1) : 0;
    doors.rotation.z =
      engine && b > 0 ? Math.sin(b * pi * 5) * (1 - b) * 0.12 : 0;
    const near = portrait ? 1.67 : 2.08;
    cart.position.set(
      x - side * (ram ? near : portrait ? 2.45 : 6.45),
      0,
      z + (ram ? 1.16 : 0.38),
    );
    cart.rotation.y = ram
      ? side === 1
        ? 0.53
        : pi - 0.53
      : side === 1
        ? 0
        : pi;
    lever.position.set(
      engine && ram ? Math.pow(t, 3) * (1 - b) * (portrait ? 0.85 : 1.26) : 0,
      ram ? 0.92 : 1.18,
      0,
    );
    lever.rotation.z = ram
      ? 0
      : -0.34 - (engine ? Math.min(1, t * 3) * (1 - b) * 1.57 : 0);
    shot.visible = (tower || (engine && !ram)) && t < 1;
    if (shot.visible) {
      const target = homes[frame.affected[0]];
      const from = tower
        ? [x - side * 1.1, 2.6, z]
        : [cart.position.x, 1.8, cart.position.z];
      const to = tower ? [target.x, 1, target.z] : [x, 1, z];
      shot.position.set(
        ...(from.map(
          (v, i) =>
            v + (to[i] - v) * t + (i === 1 ? Math.sin(pi * t) * 1.45 : 0),
        ) as [number, number, number]),
      );
      shot.scale.setScalar(tower ? 0.54 : 1);
    }
    glow.position.set(x, 1, z + 0.8);
    glow.intensity = engine && b > 0 ? 12 * (1 - b) ** 3 : 0;
  };
}
type TVector = T.Vector3;
