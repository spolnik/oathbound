import * as T from "three";
import { gateHex, hexPoint, ladders, ramparts } from "../vault";
import { stonework } from "./court";
import { Forge, joint, pi } from "./forge";

export const wallHeight = 1.16;
export const deckY = (cell: number) =>
  ramparts.includes(cell) ? wallHeight : 0;

// One shared coordinate system for the staggered masonry, ladder landings,
// unit feet and the projected, clickable surface of each wall tile.
export function makeRamparts(
  parent: T.Group,
  surface: T.Material,
  stone: T.Texture,
  side: number,
) {
  const blocks = new Forge(),
    trim = new Forge();
  const iron = 0x342f36,
    brass = 0xe5ad53,
    oak = 0x814426;
  for (const cell of ramparts) {
    const [x, z] = hexPoint(cell);
    for (let n = 0; n < 5; n++) {
      const radius = n === 0 ? 0.89 : n === 4 ? 0.845 : 0.795;
      blocks.plate(
        n === 4 ? 0xe4cfad : 0xa2a0a5,
        x,
        (n + 0.5) * 0.232,
        z,
        radius,
        radius,
        0.227,
        1,
        0,
        0,
        6,
      );
      for (let j = 0; j < 6; j++) {
        const a = (j * pi) / 3 + pi / 6;
        blocks.box(
          n % 2 ? 0x887d73 : 0x938780,
          x + Math.sin(a) * 0.69,
          n * 0.232 + 0.116,
          z + Math.cos(a) * 0.69,
          0.035,
          0.23,
          0.032,
        );
      }
    }
    const sign = ladders.includes(cell) ? 1 : -1;
    // Leave the path into the next landing and its stairs unobstructed.
    for (const d of [-1, 1]) {
      const px = x + side * sign * 0.62;
      blocks.box(
        0xd1c3b0,
        px,
        wallHeight + 0.13,
        z + d * 0.24,
        0.17,
        0.26,
        0.23,
      );
      trim.box(iron, px, wallHeight + 0.28, z + d * 0.24, 0.18, 0.04, 0.24);
      trim.box(brass, px, wallHeight + 0.31, z + d * 0.24, 0.15, 0.025, 0.21);
    }
    if (ladders.includes(cell)) {
      for (const d of [-1, 1]) {
        const edge = z + d * 0.26;
        trim.rod(
          oak,
          [x - side * 1.1, 0.035, edge],
          [x - side * 0.56, wallHeight + 0.23, edge],
          0.068,
        );
        trim.orb(
          brass,
          x - side * 0.56,
          wallHeight + 0.23,
          edge,
          0.077,
          0.08,
          0.08,
        );
      }
      for (let j = 0; j < 6; j++)
        trim.rod(
          j === 5 ? brass : 0xbb8650,
          [x - side * (1.07 - j * 0.08), 0.13 + j * 0.2, z - 0.27],
          [x - side * (1.07 - j * 0.08), 0.13 + j * 0.2, z + 0.27],
          0.044,
        );
    } else {
      for (let j = 0; j < 5; j++)
        blocks.box(
          0xb5aa99,
          x + side * (0.72 + j * 0.116),
          (5 - j) * 0.104,
          z,
          0.14,
          (5 - j) * 0.208,
          0.68,
        );
      trim.box(
        side === 1 ? 0x8e1d23 : 0x234174,
        x - side * 0.708,
        0.68,
        z,
        0.044,
        0.83,
        0.43,
      );
      trim.box(brass, x - side * 0.74, 0.72, z, 0.045, 0.18, 0.18, pi / 4);
    }
    const cap = new T.CircleGeometry(0.817, 6, pi / 6);
    const { position, uv } = cap.attributes;
    for (let i = 0; i < position.count; i++)
      uv.setXY(
        i,
        0.5 + (position.getX(i) + x) / 16,
        0.5 + (position.getY(i) - z) / 8,
      );
    const overlay = new T.Mesh(cap, surface);
    overlay.rotation.x = -pi / 2;
    overlay.position.set(x, wallHeight + 0.023, z);
    parent.add(overlay);
  }
  const [x] = hexPoint(gateHex);
  for (const d of [-1, 1]) {
    for (let j = 0; j < 7; j++)
      blocks.box(
        j === 6 ? 0xd4c3a9 : 0x96897c,
        x,
        j * 0.225 + 0.112,
        d * 0.716,
        0.49,
        0.216,
        0.23,
      );
    trim.box(iron, x, 1.58, d * 0.716, 0.49, 0.08, 0.25);
    trim.orb(brass, x, 1.68, d * 0.716, 0.09, 0.11, 0.09);
  }
  stonework(blocks, parent, stone);
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.36,
    roughness: 0.57,
  });
  trim.mesh(parent, metal);
  const gate = joint(parent, x, 0, 0);
  for (let j = -4; j <= 4; j++) {
    trim.box(j % 2 ? oak : 0xab6030, 0, 0.746, j * 0.139, 0.235, 1.49, 0.132);
    trim.box(iron, 0, 1.51, j * 0.139, 0.26, 0.05, 0.135);
  }
  for (const h of [0.16, 0.69, 1.32]) {
    trim.box(iron, 0, h, 0, 0.265, 0.092, 1.26);
    for (let j = -2; j <= 2; j++)
      trim.orb(brass, -side * 0.145, h, j * 0.23, 0.03, 0.03, 0.03);
  }
  trim.box(brass, -side * 0.17, 0.78, 0, 0.05, 0.35, 0.35, pi / 4);
  trim.box(iron, -side * 0.2, 0.78, 0, 0.05, 0.21, 0.21, pi / 4);
  trim.mesh(gate, metal);
  return gate;
}
