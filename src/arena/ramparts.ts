import * as T from "three";
import { gateHex, hexPoint, ladders, ramparts } from "../vault";
import { flame, glow } from "./effects";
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
  halo: T.Texture,
) {
  const blocks = new Forge(),
    trim = new Forge();
  const iron = 0x342f36,
    brass = 0xe5ad53,
    oak = 0x814426;
  const towerLights: ReturnType<typeof flame>[] = [];
  const mantle = side === 1 ? 0x8e1d23 : 0x234174;
  const stoneColors = [0x968a7e, 0x897f7a, 0xb4a08c, 0x8f8475, 0xa2998c];
  const ends = joint(parent);
  const extended = new Forge();
  // A continuous strip runs under the staggered playable hexes. Only C5
  // has an opening. The rest of the curtain meets the off-board towers.
  for (const d of [-1, 1]) {
    const center = d * 2.52;
    blocks.box(0x585252, 0, 0.54, center, 1.44, 1.09, 3.8);
    for (let n = 0; n < 5; n++) {
      const count = n % 2 ? 7 : 6,
        length = 3.82 / count;
      for (let j = 0; j < count; j++) {
        blocks.box(
          stoneColors[(n * 3 + j) % 5],
          0,
          (n + 0.5) * 0.212,
          d * (0.63 + length * (j + 0.5)),
          n ? 1.52 : 1.69,
          0.2,
          length - 0.012,
        );
      }
    }
    for (let k = 0; k < 8; k++) {
      const z = d * (0.87 + 0.47 * k);
      blocks.box(0xd0bfa9, 0, 1.105, z, 1.58, 0.105, 0.46);
      for (const wing of [-1, 1]) {
        const edge = wing * 0.74;
        const ladder = wing === -side && Math.abs(Math.abs(z) - 2.53) < 0.56;
        const steps = wing === side && Math.abs(Math.abs(z) - 1.26) < 0.48;
        if (ladder || steps) continue;
        blocks.box(0xc9b592, edge, 1.19, z, 0.2, 0.14, 0.475);
        if (k % 2 === 0) continue;
        blocks.box(0xb7a695, edge, 1.395, z, 0.23, 0.33, 0.41);
        blocks.box(0xe4cfad, edge, 1.58, z, 0.27, 0.06, 0.46);
        trim.box(iron, edge, 1.53, z, 0.24, 0.05, 0.43);
      }
    }
    // Crenellated round bastions anchor both ends in portrait and
    // landscape. Their braziers sit outside the last selectable tile.
    const z = d * 4.31;
    for (let n = 0; n < 7; n++) {
      const r = n === 0 ? 1.13 : n === 6 ? 1.06 : 0.975;
      blocks.plate(
        stoneColors[n % 5],
        0,
        0.12 + 0.239 * n,
        z,
        r,
        r,
        0.23,
        1,
        0,
        0,
        24,
      );
    }
    for (const y of [0.29, 1.24, 1.62])
      blocks.plate(0xd9c7ab, 0, y, z, 1.092, 1.09, 0.092, 1, 0, 0, 24);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6,
        x = 0.93 * Math.cos(a),
        tz = z + 0.93 * Math.sin(a);
      if (Math.abs(tz) < 3.52) continue;
      blocks.box(0xb6a18a, x, 1.81, tz, 0.26, 0.34, 0.29, 0, -a);
      blocks.box(0xe2ceb3, x, 2, tz, 0.31, 0.06, 0.32, 0, -a);
      if (i % 2 === 0) {
        trim.box(
          iron,
          x * 1.058,
          0.83,
          z + (tz - z) * 1.058,
          0.024,
          0.49,
          0.108,
          0,
          -a,
        );
      }
    }
    for (const wing of [-1, 1]) {
      const x = wing * 0.993;
      trim.box(mantle, x, 0.874, z, 0.048, 0.96, 0.46);
      for (const off of [-0.202, 0.202])
        trim.box(brass, x * 1.026, 0.88, z + off, 0.02, 0.95, 0.021);
      trim.box(brass, x * 1.03, 0.96, z, 0.045, 0.2, 0.2, pi / 4);
    }
    trim.plate(iron, 0, 1.795, z, 0.51, 0.28, 0.25, 1, 0, 0, 16);
    trim.plate(brass, 0, 1.94, z, 0.54, 0.53, 0.065, 1, 0, 0, 16);
    for (let n = 0; n < 10; n++) {
      const a = (n * pi) / 5;
      trim.rod(
        iron,
        [Math.cos(a) * 0.25, 1.68, z + Math.sin(a) * 0.25],
        [Math.cos(a) * 0.54, 2.1, z + Math.sin(a) * 0.54],
        0.035,
      );
    }
    const fire = flame(parent, 1.26, 1.7);
    fire.position.set(0, 2.37, z);
    towerLights.push(fire);
    const aura = glow(parent, halo, 0xff7929, 2.55);
    aura.position.set(0, 2.07, z);
    aura.material.opacity = 0.65;
    // The narrower portrait bridge ends at the bastions. Continue
    // the curtain beyond the landscape camera, even at a shallow pitch.
    for (let j = 0; j < (d === 1 ? 10 : 4); j++) {
      const at = d * (5.05 + j * 0.64);
      extended.box(stoneColors[j % 5], 0, 0.56, at, 1.46, 1.14, 0.635);
      extended.box(0xd1bea2, 0, 1.15, at, 1.54, 0.12, 0.63);
      for (const e of [-1, 1]) {
        extended.box(0x968a7e, e * 0.64, 1.39, at, 0.23, 0.38, 0.35);
        extended.box(0xe4cfad, e * 0.64, 1.61, at, 0.27, 0.065, 0.38);
      }
    }
  }
  stonework(extended, ends, stone);
  for (const cell of ramparts) {
    const [x, z] = hexPoint(cell);
    // Short corbels support the projecting outer edge of each tile.
    for (const d of [-1, 1]) {
      const px = Math.sign(x) * 0.815;
      blocks.box(0x95836f, px, 0.78, z + d * 0.27, 0.33, 0.69, 0.24);
      blocks.box(0xd2bfa8, px, 1.042, z + d * 0.27, 0.43, 0.115, 0.31);
    }
    blocks.plate(0xcdbaa3, x, 1.117, z, 0.85, 0.82, 0.085, 1, 0, 0, 6);
    if (ladders.includes(cell)) {
      const rail = -side * Math.max(0.78, 0.68 - side * x);
      for (const d of [-1, 1]) {
        const edge = z + d * 0.26;
        trim.rod(
          oak,
          [rail - side * 0.4, 0.035, edge],
          [rail, wallHeight + 0.23, edge],
          0.068,
        );
        trim.orb(brass, rail, wallHeight + 0.23, edge, 0.077, 0.08, 0.08);
      }
      for (let j = 0; j < 6; j++)
        trim.rod(
          j === 5 ? brass : 0xbb8650,
          [rail - side * (0.37 - j * 0.07), 0.13 + j * 0.2, z - 0.27],
          [rail - side * (0.37 - j * 0.07), 0.13 + j * 0.2, z + 0.27],
          0.044,
        );
    } else {
      for (let j = 0; j < 5; j++)
        blocks.box(
          0xb5aa99,
          side * (Math.max(0.8, 0.72 + side * x) + j * 0.115),
          (5 - j) * 0.104,
          z,
          0.14,
          (5 - j) * 0.208,
          0.68,
        );
      trim.box(
        side === 1 ? 0x8e1d23 : 0x234174,
        -side * Math.max(0.78, 0.71 - side * x),
        0.68,
        z,
        0.044,
        0.83,
        0.43,
      );
      trim.box(
        brass,
        -side * Math.max(0.815, 0.75 - side * x),
        0.72,
        z,
        0.045,
        0.18,
        0.18,
        pi / 4,
      );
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
    trim.box(j % 2 ? oak : 0xab6030, 0, 0.746, j * 0.139, 0.59, 1.49, 0.132);
    trim.box(iron, 0, 1.51, j * 0.139, 0.64, 0.063, 0.135);
  }
  for (const h of [0.16, 0.69, 1.32]) {
    trim.box(iron, 0, h, 0, 0.637, 0.092, 1.26);
    for (let j = -2; j <= 2; j++)
      trim.orb(brass, -side * 0.33, h, j * 0.23, 0.03, 0.03, 0.03);
  }
  trim.box(brass, -side * 0.34, 0.78, 0, 0.05, 0.35, 0.35, pi / 4);
  trim.box(iron, -side * 0.37, 0.78, 0, 0.05, 0.21, 0.21, pi / 4);
  trim.mesh(gate, metal);
  return {
    gate,
    animate(t: number, portrait: boolean) {
      ends.visible = !portrait;
      for (const [i, fire] of towerLights.entries()) {
        fire.rotation.set(-0.83, portrait ? -pi / 2 : 0, 0, "YXZ");
        fire.material.uniforms.time.value = t + i * 2.7;
      }
    },
  };
}
