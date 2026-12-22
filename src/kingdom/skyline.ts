import * as T from "three";
import { Forge, joint, pi } from "../arena/forge";
import type { Animation } from "./architecture";
import type { House } from "./economy";

export function skyline(
  root: T.Group,
  house: House,
  motion: Animation[],
  city: number,
) {
  const gold = 0xe7ac51,
    wood = 0x613a28,
    metal = 0x403e44,
    bone = 0xd4bf95;
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.72,
  });
  for (const d of [-1, 1]) {
    const base = joint(root, d * 3.13, 0, house === "human" ? -5.46 : -3.18);
    const f = new Forge(),
      rotor = new Forge(),
      pivot = joint(base, 0, 2.38, 0.7);
    if (city === 1 || city === 2) {
      // Briarwatch hangs a bell between its buttresses. Frosthaven keeps
      // braziers above the snow line, pointing home through the pass.
      const ice = city === 2;
      const roof = ice ? 0xd4e7f2 : 0x1e514b;
      pivot.position.set(0, 3.55, 0);
      f.plate(
        ice ? 0x82a1b5 : 0x8c8072,
        0,
        1.04,
        0,
        0.68,
        0.92,
        2.08,
        1,
        0,
        0,
        8,
      );
      for (const y of [0.23, 1.95, 2.1])
        f.plate(wood, 0, y, 0, 0.86, 0.92, 0.16, 1, 0, 0, 8);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          f.box(wood, 0.48 * a, 2.91, 0.48 * b, 0.11, 1.69, 0.11);
          f.rod(gold, [0.48 * a, 3.02, 0.48 * b], [0, 3.66, 0.48 * b], 0.033);
          f.box(gold, 0.48 * a, 2.46, 0.48 * b, 0.137, 0.16, 0.137);
        }
      for (let j = 0; j < 4; j++)
        f.plate(
          roof,
          0,
          3.8 + j * 0.32,
          0,
          0.71 - 0.21 * j,
          1.09 - 0.26 * j,
          0.35,
          1,
          0,
          0,
          8,
        );
      f.rod(gold, [0, 4.96, 0], [0, 5.48, 0], 0.078, 0.005);
      if (ice) {
        f.plate(metal, 0, 2.35, 0, 0.53, 0.27, 0.39);
        pivot.position.y = 2.54;
        for (let i = -1; i < 2; i++)
          rotor.plate(
            i ? 0xff8222 : 0xffe399,
            i * 0.2,
            0.2,
            0,
            0.01,
            0.217,
            0.59 + (!i ? 0.35 : 0),
          );
        motion.push((t) => {
          pivot.scale.y =
            1 + 0.13 * Math.sin(t * 7 + d) + 0.08 * Math.sin(t * 13);
        });
      } else {
        rotor.plate(gold, 0, -0.52, 0, 0.23, 0.46, 0.74);
        rotor.plate(0xb87537, 0, -0.94, 0, 0.48, 0.56, 0.14);
        rotor.rod(metal, [0, -0.92, 0], [0, -1.23, 0], 0.045);
        rotor.orb(gold, 0, -1.19, 0, 0.11, 0.14, 0.11);
        motion.push((t) => {
          pivot.rotation.z = 0.29 * Math.sin(t * 1.6 + d);
        });
      }
    } else if (house === "human") {
      f.plate(0xceae8d, 0, 1.3, 0, 0.51, 0.73, 2.6);
      f.plate(0x243b60, 0, 3.04, 0, 0, 0.68, 0.97);
      f.box(wood, 0, 0.48, 0.68, 0.45, 0.96, 0.08);
      for (const h of [0.14, 1.13, 2.24, 2.59]) {
        const r = 0.77 - h * 0.08;
        f.plate(wood, 0, h, 0, r, r, 0.083);
      }
      for (let j = 0; j < 10; j++) {
        const yaw = (pi * j) / 5;
        const x = Math.sin(yaw),
          z = Math.cos(yaw);
        f.rod(
          wood,
          [x * 0.735, 0, z * 0.735],
          [x * 0.52, 2.62, z * 0.52],
          0.035,
        );
        f.box(metal, x * 0.595, 1.77, z * 0.595, 0.144, 0.35, 0.042, 0, yaw);
        f.box(gold, x * 0.622, 1.77, z * 0.622, 0.075, 0.22, 0.031, 0, yaw);
      }
      for (let n = 0; n < 4; n++) {
        const a = (pi * n) / 2;
        rotor.rod(
          wood,
          [0, 0, 0],
          [1.48 * Math.cos(a), 1.48 * Math.sin(a), 0],
          0.05,
        );
        for (let i = 0; i < 6; i++) {
          const r = 0.413 + i * 0.204;
          rotor.box(
            wood,
            r * Math.cos(a) - 0.17 * Math.sin(a),
            r * Math.sin(a) + 0.17 * Math.cos(a),
            0.024,
            0.021,
            0.34,
            0.031,
            0,
            0,
            a,
          );
        }
        rotor.box(
          0xf4e1bc,
          0.92 * Math.cos(a) - 0.17 * Math.sin(a),
          0.92 * Math.sin(a) + 0.17 * Math.cos(a),
          0,
          1.03,
          0.29,
          0.036,
          0,
          0,
          a,
        );
      }
      rotor.orb(gold, 0, 0, 0.07, 0.17, 0.17, 0.15);
      motion.push((t) => (pivot.rotation.z = t * 0.53));
    } else if (house === "elf") {
      f.rod(wood, [0, 0, 0], [0, 2.8, 0], 0.41, 0.2);
      pivot.position.set(0, 2.15, 0);
      for (let i = 0; i < 11; i++) {
        const a = i * 2.39,
          r = 1.3 - i * 0.116,
          x = r * Math.sin(a),
          z = r * Math.cos(a),
          y = 0.64 + i * 0.23;
        rotor.rod(wood, [0, 0, 0], [x, y, z], 0.142, 0.046);
        for (let k = 0; k < 4; k++)
          rotor.orb(
            [0x193e28, 0x29613e, 0x3c824b, i % 3 === 0 ? 0xc2a447 : 0x669144][
              k
            ],
            x + 0.26 * Math.cos(k * 3 + i),
            y + k * 0.18,
            z,
            0.79 - k * 0.08,
            0.29,
            0.53,
            0,
            i + k,
            0.21 * Math.cos(i),
          );
        if (i % 2 === 0) {
          rotor.rod(gold, [x, y, z], [x, y - 0.81, z], 0.014);
          rotor.orb(0xffde81, x, y - 0.86, z, 0.1, 0.21, 0.1);
        }
      }
      motion.push((t) => (pivot.rotation.z = Math.sin(t * 1.35 + d) * 0.052));
    } else if (house === "dwarf") {
      for (const x of [-0.42, 0.42]) {
        const h = 3.45 + x * d;
        f.plate(metal, x, h / 2, 0, 0.31, 0.52, h, 1, 0, 0, 8);
        for (const y of [1.32, h - 0.43, h])
          f.plate(0xce753d, x, y, 0, 0.385, 0.39, 0.2);
      }
      pivot.position.set(0, 1.45, 0.64);
      rotor.add(new T.TorusGeometry(0.89, 0.134, 6, 24), gold, 0, 0, 0);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        rotor.box(
          0x995135,
          Math.cos(a),
          Math.sin(a),
          0,
          0.46,
          0.21,
          0.28,
          0,
          0,
          a,
        );
        if (i % 2 === 0)
          rotor.rod(
            metal,
            [0, 0, 0],
            [0.9 * Math.cos(a), 0.9 * Math.sin(a), 0],
            0.086,
          );
      }
      rotor.orb(gold, 0, 0, 0.03, 0.24, 0.24, 0.15);
      motion.push((t) => (pivot.rotation.z = t * 0.38 * d));
    } else if (house === "hobgoblin") {
      // Watch platforms with three spearheads and hanging war drums.
      const crimson = 0x94172c;
      f.plate(metal, 0, 1.31, 0, 0.61, 0.92, 2.62, 1, 0, 0, 8);
      for (const h of [0.14, 1.89, 2.47, 2.65])
        f.plate(
          gold,
          0,
          h,
          0,
          h > 2 ? 0.86 : 0.93 - h * 0.095,
          h > 2 ? 0.86 : 0.93 - h * 0.095,
          0.085,
          1,
          0,
          0,
          8,
        );
      for (let j = 0; j < 8; j++) {
        const a = (j * pi) / 4;
        f.box(
          crimson,
          0.74 * Math.sin(a),
          1.27,
          0.74 * Math.cos(a),
          0.38,
          1.48,
          0.08,
          -0.12,
          a,
        );
        f.box(
          gold,
          0.78 * Math.sin(a),
          1.3,
          0.78 * Math.cos(a),
          0.205,
          0.205,
          0.045,
          0,
          a,
          pi / 4,
        );
      }
      for (const side of [-1, 1]) {
        f.box(wood, side * 0.53, 3.54, 0, 0.095, 1.97, 0.103);
        f.rod(
          gold,
          [side * 0.53, 4.52, 0],
          [side * 0.53, 5.25, 0],
          0.214,
          0.007,
        );
      }
      f.box(metal, 0, 4.13, 0, 1.63, 0.145, 0.21);
      f.rod(gold, [0, 4.18, 0], [0, 5.66, 0], 0.18, 0.001);
      pivot.position.set(0, 4, 0);
      rotor.rod(crimson, [0, -0.56, -0.33], [0, -0.56, 0.32], 0.48);
      for (const side of [-1, 1]) {
        rotor.rod(
          gold,
          [0, -0.56, side * 0.265],
          [0, -0.56, side * 0.34],
          0.514,
        );
        rotor.rod(
          bone,
          [0, -0.56, side * 0.34],
          [0, -0.56, side * 0.353],
          0.445,
        );
        rotor.rod(
          metal,
          [0, -0.56, side * 0.355],
          [0, -0.56, side * 0.366],
          0.23,
        );
      }
      motion.push((t) => (pivot.rotation.z = 0.105 * Math.sin(t * 1.6 + d)));
    } else if (house === "goblin") {
      for (const x of [-0.5, 0.5]) {
        f.rod(wood, [x, 0, 0], [x * 1.55, 3.55, 0], 0.22, 0.11);
        f.rod(bone, [x * 1.55, 3.5, 0], [x * 2, 4.52, 0], 0.22, 0.005);
      }
      f.rod(metal, [-0.89, 3.27, 0], [0.89, 3.27, 0], 0.105);
      pivot.position.set(0, 3.27, 0);
      for (const x of [-0.36, 0.36])
        rotor.rod(metal, [x * 0.48, 0, 0], [x, -1.34, 0], 0.04);
      rotor.plate(metal, 0, -1.5, 0, 0.53, 0.27, 0.39);
      for (let i = -1; i < 2; i++)
        rotor.plate(0xff7c18, i * 0.23, -1, 0, 0.01, 0.22, i ? 0.61 : 1);
      motion.push((t) => (pivot.rotation.z = Math.sin(t * 1.8 + d) * 0.17));
    } else {
      const death = house === "undead",
        accent = death ? 0xbb75ff : 0x72efff;
      for (let i = -1; i < 2; i++) {
        const h = i ? 2.45 : 3.47;
        f.plate(
          death ? 0x372c43 : 0x4a7484,
          i * 0.49,
          h / 2,
          0,
          0.06,
          0.42,
          h,
          1,
          0,
          0,
          5,
        );
        f.plate(gold, i * 0.49, h * 0.7, 0, 0.177, 0.221, 0.2);
      }
      if (death) {
        f.orb(bone, 0, 2.02, 0.16, 0.68, 0.73, 0.47);
        f.box(bone, 0, 1.44, 0.34, 0.63, 0.54, 0.32);
        for (const x of [-0.27, 0.27])
          f.orb(0x261832, x, 2, 0.56, 0.18, 0.22, 0.11);
        for (let n = 0; n < 7; n++)
          rotor.orb(
            accent,
            Math.cos(n * 2) * 0.74,
            n * 0.29 - 1.1,
            Math.sin(n * 2) * 0.74,
            0.092,
            0.23,
            0.092,
          );
      } else {
        rotor.add(
          new T.OctahedronGeometry(0.66).scale(0.7, 1.42, 0.7),
          accent,
          0,
          0,
          0,
        );
        for (const a of [-1, 1])
          rotor.add(
            new T.TorusGeometry(0.78, 0.05, 6, 32),
            gold,
            0,
            0,
            0,
            0.82 * a,
            0,
            0.4,
          );
      }
      pivot.position.set(0, 3.86, 0);
      motion.push((t) => {
        pivot.rotation.y = t * d;
        pivot.position.y = 3.86 + 0.25 * Math.sin(t * 1.86 + d);
      });
    }
    f.mesh(base, mat);
    rotor.mesh(pivot, mat);
  }
}
