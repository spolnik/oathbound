import * as T from "three";
import { Forge, joint, pi } from "../arena/forge";
import type { Animation } from "./architecture";
import type { House } from "./economy";
import type { Path } from "./traditions";

// The existing Academy drum and entrance stay in place. Replace its observatory
// and telescope with a new upper court, plus a separate moving assembly.
export function upperCourt(
  root: T.Group,
  house: House,
  path: Path,
  level: number,
  f: Forge,
  animate: Animation[],
) {
  const war = path === "martial",
    brass = 0xe6b566,
    slate = 0x202838,
    steel = 0x74818b,
    ivory = 0xffebbe,
    wood = 0x653d26;
  const [roof, gem] = {
    human: [0x345487, 0xffcb50],
    elf: [0x106448, 0x88ffb6],
    dwarf: [0x853724, 0xff8024],
    goblin: [0x78442c, 0xa7fb45],
    hobgoblin: [0x981627, 0xff7737],
    undead: [0x3e265e, 0xbe86ff],
    elemental: [0x136782, 0x5deafa],
  }[house];
  const trim = level === 1 ? wood : level === 2 ? steel : brass;
  const circle = (
    n: number,
    r: number,
    draw: (x: number, z: number, a: number, k: number) => void,
  ) => {
    for (let k = 0; k < n; k++) {
      const a = ((k + 0.5) * pi * 2) / n;
      draw(Math.sin(a) * r, Math.cos(a) * r, a, k);
    }
  };
  const disc = (y: number, r: number, h: number, c: number, n = 16) =>
    f.plate(c, 0, y, 0, r, r, h, 1, 0, 0, n);
  function cone(
    x: number,
    z: number,
    y: number,
    r: number,
    h: number,
    c: number,
    n = 8,
  ) {
    for (let i = 0; i < 4; i++) {
      const a = r * (1 - i / 4),
        b = r * (1 - (i + 1) / 4);
      f.plate(c, x, y + ((i + 0.5) * h) / 4, z, b, a * 1.1, h / 4, 1, 0, 0, n);
      f.plate(
        i === 0 ? brass : trim,
        x,
        y + (i * h) / 4,
        z,
        a * 1.1,
        a * 1.1,
        0.028,
        1,
        0,
        0,
        n,
      );
    }
    f.orb(brass, x, y + h, z, 0.05, 0.077, 0.05);
  }
  const spinner = joint(root, 0, 2.77, 0),
    wheel = new Forge();
  function cog(g: Forge, r: number, count: number) {
    g.add(new T.TorusGeometry(r, 0.052, 6, 36), brass, 0, 0, 0);
    for (let i = 0; i < count; i++) {
      const a = (i * pi * 2) / count;
      g.box(
        trim,
        r * Math.cos(a),
        r * Math.sin(a),
        0,
        0.19,
        0.076,
        0.12,
        0,
        0,
        a,
      );
      if (i % 3 === 0)
        g.rod(brass, [0, 0, 0], [r * Math.cos(a), r * Math.sin(a), 0], 0.025);
    }
    g.plate(brass, 0, 0, 0, 0.13, 0.13, 0.22, 1, pi / 2);
  }
  // Buttresses, copper bands and enamel banners descend onto the preserved tower.
  circle(10, 1.02, (x, z, a, i) => {
    f.box(trim, x, 0.86, z, 0.095, 1.27, 0.12, 0, a);
    f.box(brass, x * 1.027, 1.27, z * 1.027, 0.13, 0.09, 0.16, 0, a);
    f.box(slate, x * 1.055, 0.33, z * 1.055, 0.17, 0.42, 0.18, 0, a);
    if (i % 2 !== 0) return;
    f.box(roof, x * 1.09, 1, z * 1.09, 0.24, 0.63, 0.039, 0, a);
    f.box(brass, x * 1.11, 1.28, z * 1.11, 0.29, 0.042, 0.063, 0, a);
    f.box(gem, x * 1.12, 1.04, z * 1.12, 0.1, 0.1, 0.028, 0, a, pi / 4);
    f.box(brass, x * 1.11, 0.74, z * 1.11, 0.23, 0.034, 0.042, 0, a);
  });
  disc(1.59, 1.17, 0.085, trim);
  disc(1.65, 1.1, 0.05, slate);
  circle(war ? 12 : 16, 1.04, (x, z, a, i) => {
    if (war) {
      f.box(slate, x, 1.79, z, 0.34, 0.29, 0.2, 0, a);
      f.box(trim, x, 1.94, z, 0.36, 0.055, 0.23, 0, a);
      if (i % 3 === 0)
        f.plate(brass, x, 2.13, z, 0.005, 0.066, 0.36, 1, 0, 0, 5);
    } else {
      f.rod(trim, [x, 1.65, z], [x, 1.94, z], 0.024);
      if (i % 2 === 0) f.orb(gem, x, 1.97, z, 0.05, 0.074, 0.05);
    }
  });
  if (!war)
    f.add(new T.TorusGeometry(1.04, 0.026, 5, 32), brass, 0, 1.94, 0, pi / 2);
  const spires = (n: number, r: number, h: number, color: number) => {
    circle(n, r, (x, z, a) => {
      f.plate(color, x, 1.63 + h / 2, z, 0.135, 0.18, h, 1, 0, 0, 8);
      f.box(
        gem,
        x + 0.15 * Math.sin(a),
        1.69 + h * 0.58,
        z + 0.15 * Math.cos(a),
        0.045,
        h * 0.43,
        0.02,
        0,
        a,
      );
      cone(x, z, 1.63 + h, 0.213, 0.59, roof);
    });
  };
  switch (house) {
    case "human":
      disc(2.01, 0.72, 0.72, ivory, 12);
      circle(12, 0.716, (x, z, a) => {
        f.box(slate, x, 2.12, z, 0.17, 0.4, 0.06, 0, a);
        f.box(gem, x * 1.05, 2.12, z * 1.05, 0.08, 0.29, 0.047, 0, a);
      });
      cone(0, 0, 2.36, 0.86, war ? 1.06 : 0.45, roof, 12);
      if (war) {
        spires(4, 0.86, 0.98, ivory);
        spinner.position.y = 3.48;
        wheel.add(new T.TorusGeometry(0.23, 0.04, 6, 24), brass, 0, 0, 0);
        for (let i = 0; i < 8; i++)
          wheel.box(brass, 0, 0, 0, 0.03, 0.77, 0.038, 0, 0, (i * pi) / 8);
      } else {
        spinner.position.y = 3.0;
        wheel.box(brass, 0, 0, 0, 1.1, 0.055, 0.05);
        for (const d of [-1, 1]) {
          wheel.rod(brass, [d * 0.45, 0, 0], [d * 0.45, -0.28, 0], 0.018);
          wheel.plate(gem, d * 0.45, -0.31, 0, 0.17, 0.065, 0.09);
        }
      }
      break;
    case "elf":
      disc(1.75, 0.65, 0.16, brass);
      f.plate(wood, 0, 2.28, 0, 0.15, 0.28, 1.07);
      // Layer flattened clusters and small gold-edged leaves on spreading boughs.
      circle(11, 0.89, (x, z, a, i) => {
        const y = 2.27 + (i % 3) * 0.26;
        const start = [0, 1.9, 0],
          elbow = [x * 0.43, y - 0.36, z * 0.43],
          tip = [x, y, z];
        f.rod(wood, start, elbow, 0.092, 0.063);
        f.rod(wood, elbow, tip, 0.065, 0.028);
        if (war) {
          f.rod(brass, tip, [x * 1.14, y + 0.46, z * 1.14], 0.053, 0.002);
          f.add(
            new T.OctahedronGeometry(0.15).scale(0.32, 1.1, 0.52),
            roof,
            x,
            y + 0.12,
            z,
            0,
            a,
            0.36,
          );
        } else {
          for (let j = 0; j < 13; j++) {
            const phi = j * 2.399 + i * 0.54,
              r = Math.sqrt(j / 12) * 0.39;
            const px = x * 0.86 + Math.cos(phi) * r,
              pz = z * 0.86 + Math.sin(phi) * r;
            f.add(
              new T.IcosahedronGeometry(0.27).scale(1, 0.43, 0.69),
              [0x155f49, 0x537a39, 0x2a8869, 0x8eaa4f][(i + j) % 4],
              px,
              y + 0.16 - r * 0.41,
              pz,
              0.19,
              phi,
              0.25,
            );
            f.add(
              new T.OctahedronGeometry(0.13).scale(0.5, 0.4, 1.3),
              j % 3 === 0 ? 0xc2b964 : 0x79ac52,
              px,
              y + 0.29 - r * 0.43,
              pz,
              0.13,
              phi,
              -0.2,
            );
          }
          f.rod(brass, tip, [x, y - 0.27, z], 0.012);
          f.add(
            new T.OctahedronGeometry(0.083).scale(0.86, 1.6, 0.86),
            gem,
            x,
            y - 0.3,
            z,
          );
        }
      });
      if (war) {
        spires(3, 0.72, 0.83, wood);
        cone(0, 0, 2.7, 0.45, 0.8, roof);
        disc(2.51, 0.37, 0.38, wood);
        circle(8, 0.35, (x, z, a) =>
          f.box(gem, x, 2.57, z, 0.066, 0.19, 0.042, 0, a),
        );
      } else {
        f.rod(wood, [0, 2.64, 0], [0, 3.2, 0], 0.17, 0.071);
        for (let i = 0; i < 36; i++) {
          const a = i * 2.399,
            r = Math.sqrt(i / 36) * 0.63;
          f.add(
            new T.IcosahedronGeometry(0.32).scale(0.94, 0.44, 0.69),
            [0x2d8461, 0x539357, 0x849f48, 0xb7bd65][i % 4],
            r * Math.cos(a),
            3.22 - r * 0.6,
            r * Math.sin(a),
            0.3,
            a,
            -0.26,
          );
        }
      }
      spinner.position.y = 3.52;
      wheel.add(
        new T.TorusGeometry(0.22, 0.045, 7, 25, pi * 1.5),
        ivory,
        0,
        0,
        0,
        0,
        0,
        pi * 0.76,
      );
      break;
    case "dwarf":
      disc(1.98, 0.8, 0.71, slate, 8);
      disc(2.35, 0.88, 0.14, trim, 8);
      circle(8, 0.74, (x, z, a) => {
        f.box(roof, x, 2.04, z, 0.53, 0.49, 0.15, 0, a);
        f.box(gem, x * 1.11, 2, z * 1.11, 0.16, 0.29, 0.043, 0, a);
      });
      if (war) {
        f.box(brass, 0, 2.73, 0, 0.19, 0.82, 0.22);
        wheel.box(slate, 0, 0, 0, 1.38, 0.47, 0.54);
        for (const d of [-1, 1]) {
          wheel.box(brass, d * 0.43, 0, 0, 0.13, 0.52, 0.57);
          wheel.box(steel, d * 0.68, 0, 0, 0.21, 0.58, 0.7);
        }
        spinner.position.y = 3.05;
      } else {
        for (const d of [-1, 1]) {
          f.plate(steel, d * 0.56, 2.75, -0.26, 0.19, 0.31, 0.98, 1, 0, 0, 8);
          f.plate(brass, d * 0.56, 3.2, -0.26, 0.23, 0.23, 0.11);
        }
        spinner.position.set(0, 2.55, 0.59);
        cog(wheel, 0.55, 18);
      }
      break;
    case "goblin":
      disc(1.94, 0.76, 0.55, wood, 10);
      cone(0, 0, 2.22, 0.93, 0.58, roof);
      if (war) {
        for (const d of [-1, 1]) {
          f.orb(gem, d * 0.65, 2.33, 0.16, 0.41, 0.53, 0.41);
          f.plate(steel, d * 0.65, 2.86, 0.16, 0.13, 0.16, 0.4);
          f.plate(brass, d * 0.65, 3.06, 0.16, 0.21, 0.18, 0.11);
        }
        spinner.position.y = 3.11;
        wheel.add(new T.OctahedronGeometry(0.21), gem, 0, 0, 0);
      } else {
        spinner.position.set(0, 2.45, 0.8);
        cog(wheel, 0.67, 21);
        f.plate(brass, -0.59, 2.76, -0.22, 0.18, 0.3, 1.29);
      }
      break;
    case "hobgoblin":
      for (let i = 0; i < (war ? 1 : 2); i++) {
        const y = 1.69 + i * 0.68,
          s = 1 - i * 0.25;
        f.box(wood, 0, y + 0.23, 0, 1.31 * s, 0.46, 1.26 * s);
        for (const d of [-1, 1])
          for (const x of [-1, 1])
            f.box(
              brass,
              d * 0.61 * s,
              y + 0.23,
              x * 0.62 * s,
              0.09,
              0.46,
              0.095,
            );
        f.add(
          new T.CylinderGeometry(0.46 * s, 1.28 * s, 0.38, 4).rotateY(pi / 4),
          roof,
          0,
          y + 0.56,
          0,
        );
        for (const d of [-1, 1])
          for (const x of [-1, 1])
            f.rod(
              brass,
              [d * 0.51 * s, y + 0.54, x * 0.51 * s],
              [d * 1.07 * s, y + 0.71, x * 1.07 * s],
              0.078,
              0.005,
            );
      }
      if (war) {
        spinner.position.set(0, 2.7, 0);
        wheel.box(wood, 0, 0, 0, 0.15, 0.14, 1.7);
        for (const d of [-1, 1]) {
          wheel.rod(steel, [0, 0, 0.47], [d * 1.07, 0, -0.17], 0.09, 0.035);
          wheel.rod(ivory, [0, 0, -0.65], [d * 1.07, 0, -0.17], 0.016);
        }
        wheel.plate(brass, 0, 0, 0.92, 0, 0.14, 0.4, 1, pi / 2);
        f.plate(steel, 0, 2.46, 0, 0.1, 0.24, 0.45);
      } else {
        spinner.position.y = 3.17;
        wheel.add(new T.OctahedronGeometry(0.23), brass, 0, 0, 0);
      }
      break;
    case "undead":
      disc(1.88, 0.75, 0.44, slate);
      spires(war ? 6 : 4, 0.74, war ? 1.17 : 0.63, slate);
      if (!war) cone(0, 0, 2.09, 0.74, 0.97, roof);
      spinner.position.y = war ? 2.77 : 3.26;
      wheel.add(new T.OctahedronGeometry(0.29).scale(1, 1.7, 1), gem, 0, 0, 0);
      wheel.add(
        new T.TorusGeometry(0.4, 0.046, 6, 30),
        brass,
        0,
        0,
        0,
        pi * 0.33,
      );
      break;
    case "elemental":
      disc(1.83, 0.81, 0.31, trim, 8);
      circle(war ? 4 : 7, 0.65, (x, z, a, i) => {
        f.add(
          new T.OctahedronGeometry(0.24).scale(
            1,
            war ? 3.7 : 1.75 + (i % 2),
            1,
          ),
          i % 2 ? roof : gem,
          x,
          war ? 2.45 : 2.2,
          z,
          0,
          a,
          war ? 0.23 : -0.32,
        );
      });
      spinner.position.y = war ? 3.18 : 2.72;
      wheel.add(new T.OctahedronGeometry(0.42).scale(1, 1.6, 1), gem, 0, 0, 0);
      for (const d of [-1, 1])
        wheel.add(
          new T.TorusGeometry(0.63, 0.027, 6, 36),
          brass,
          0,
          0,
          0,
          pi / 2 + d * 0.62,
        );
  }
  const mesh = wheel.mesh(
    spinner,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.48,
      roughness: 0.36,
      emissive: gem,
      emissiveIntensity: 0.13,
    }),
  );
  if (!war && (house === "goblin" || house === "dwarf")) {
    spinner.rotation.order = "YXZ";
    spinner.rotation.y = -0.23;
    spinner.position.x = -0.19;
  }
  const y = spinner.position.y;
  animate.push((t) => {
    if ((house === "dwarf" || house === "goblin") && !war)
      spinner.rotation.z = t * 0.62;
    else if (house === "hobgoblin" && war)
      spinner.rotation.y = 0.6 * Math.sin(t * 0.8);
    else if (house === "dwarf" && war)
      spinner.position.y = y + 0.2 * Math.abs(Math.sin(t * 1.8));
    else if (house === "human" && !war) spinner.rotation.z = 0.16 * Math.sin(t);
    else {
      spinner.rotation.y = t * 0.66;
      spinner.position.y = y + 0.065 * Math.sin(t * 2);
    }
    mesh.material.emissiveIntensity = 0.1 + 0.09 * Math.sin(t * 2);
  });
}
