import * as T from "three";
import { Forge, pi } from "./forge";
import { stonework } from "./court";
import { glow } from "./effects";

// Keep the origin near the fighters. The terrain, boundary stones, gates and
// defeated guards move together by the same world distance as the party runs.
export const span = 15;
export function passage(
  scene: T.Scene,
  map: T.Texture,
  zone: number,
  dark: boolean,
  stone: T.Texture,
) {
  const road = new T.Group();
  scene.add(road);
  const paving = new Forge(),
    jewels = new Forge();
  const ice = zone === 2,
    crypt = zone === 3,
    cave = zone === 6;
  const rock = ice ? 0x75889e : crypt ? 0x56605b : cave ? 0x463637 : 0x5d4942;
  const color = ice ? 0x67eaff : crypt ? 0x7affb6 : dark ? 0xcd7aff : 0xff621d;
  const bronze = ice ? 0x98835a : 0x815137;
  const lanterns: ReturnType<typeof glow>[] = [];
  for (let i = -6; i < 25; i++) {
    const x = i * 1.52;
    for (const side of [-1, 1]) {
      const z = side * 4.44;
      if (!cave) {
        const jitter = Math.sin(i * 42 + side);
        const edge = z + side * (0.14 + 0.027 * jitter);
        paving.box(rock, x, -0.039, edge, 1.49, 0.15, 0.29, 0, 0.014 * jitter);
        for (const offset of [-0.118, 0.118])
          paving.box(bronze, x, 0.038, edge + offset, 1.49, 0.014, 0.02);
        if (i % 2 === 0) {
          paving.box(bronze, x, 0.038, edge, 0.165, 0.027, 0.165, 0, pi / 4);
          jewels.box(color, x, 0.055, edge, 0.083, 0.012, 0.083, 0, pi / 4);
        }
      }
      for (let j = 0; j < 3; j++) {
        const t = i * 4 + j * 9 + side;
        paving.add(
          new T.DodecahedronGeometry(0.16 + 0.13 * Math.cos(t * 7)).scale(
            1,
            0.7,
            1,
          ),
          rock,
          x + 0.49 * Math.sin(t),
          0.012,
          z + side * (0.4 + Math.abs(Math.cos(t))),
          0,
          t,
        );
      }
    }
  }
  for (const x of [-6.6, 6.9, 8.2, 15, 21.8, 23.1, 30, 36.8]) {
    for (const side of [-1, 1]) {
      const z = side * 4.62;
      const height = side === 1 ? 1.06 : x > 20 ? 4 : 2.6;
      paving.box(rock, x, 0.29, z, 0.98, 0.58, 0.98);
      paving.plate(rock, x, height * 0.5, z, 0.34, 0.45, height, 1, 0, 0, 8);
      for (const y of [0.56, height - 0.22, height])
        paving.plate(bronze, x, y, z, 0.44, 0.47, 0.12, 1, 0, 0, 8);
      if (crypt) {
        paving.box(rock, x, height + 0.28, z, 0.18, 0.94, 0.18);
        paving.box(rock, x, height + 0.48, z, 0.68, 0.14, 0.18);
      } else if (ice || cave) {
        for (const d of [-1, 0, 1])
          jewels.plate(
            color,
            x + 0.16 * d,
            height + 0.2,
            z,
            0,
            0.135,
            d === 0 ? 0.97 : 0.58,
            1,
            0,
            -0.38 * d,
            5,
          );
      } else {
        for (const d of [-1, 1])
          paving.box(
            bronze,
            x + 0.29 * d,
            height + 0.27,
            z,
            0.115,
            0.69,
            0.38,
            0,
            0,
            -d * 0.22,
          );
        jewels.box(color, x, height + 0.22, z, 0.23, 0.55, 0.23, 0, pi / 4);
      }
      const light = glow(road, map, color, 2.1);
      light.position.set(x, height + 0.37, z);
      lanterns.push(light);
    }
  }
  // The approach narrows at each threshold. Cross the inlaid sill before
  // the next enemy formation reaches melee distance.
  for (const x of [7.5, 22.5]) {
    if (cave) continue;
    for (let j = -5; j <= 5; j++) {
      paving.box(rock, x, 0.012, j * 0.76, 0.84, 0.04, 0.74);
      paving.box(bronze, x, 0.036, j * 0.76, 0.25, 0.01, 0.25, 0, pi / 4);
      jewels.box(color, x, 0.05, j * 0.76, 0.085, 0.01, 0.085, 0, pi / 4);
    }
    for (const s of [-1, 1])
      paving.box(bronze, x + 0.385 * s, 0.038, 0, 0.028, 0.018, 8.54);
  }
  stonework(paving, road, stone);
  jewels.mesh(
    road,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  );
  return (time: number, portrait: boolean, distance: number) => {
    road.rotation.y = portrait ? pi / 2 : 0;
    road.position.set(portrait ? 0 : -distance, 0, portrait ? distance : 0);
    lanterns.forEach(
      (g, i) => (g.material.opacity = 0.7 + 0.17 * Math.sin(5 * time + i)),
    );
  };
}
