import type { pieces } from "./valleyArt";
import type { House } from "./economy";

type Place = ReturnType<typeof pieces>["place"];
const gilded = 0xf5c05c,
  walnut = 0x77411e,
  charcoal = 0x241d29,
  shale = 0x444555,
  ivory = 0xd9c8ac,
  red = 0x9c2430,
  copper = 0xbf6732,
  aqua = 0x79f6fc;

// Coordinates are local to the estate's gate. Reuse the valley instance
// batches, including their masonry and shingles, instead of per-site meshes.
export function wonderArt(
  part: Place,
  house: House,
  stage: number,
  fort: boolean,
) {
  const sides = [-1, 1];
  const ring = (
    n: number,
    r: number,
    f: (a: number, b: number, t: number, i: number) => void,
  ) => {
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n;
      f(r * Math.sin(t), r * Math.cos(t), t, i);
    }
  };
  const tower = (
    x: number,
    z: number,
    y: number,
    d: number,
    h: number,
    c: number,
  ) => part("tower", x, y, z, d, h, d, c);
  const cap = (
    x: number,
    z: number,
    y: number,
    d: number,
    h: number,
    c: number,
  ) => {
    part("spire", x, y + h / 2, z, d, h, d, c);
    part("spire", x, y + h, z, 0.069, 0.17, 0.069, gilded);
  };
  const arch = (x: number, z: number, h: number, d: number, c: number) => {
    part("masonry", x, 0.2 + h / 2, z, d, h, d, c);
    tower(x, z, 0.24, d * 1.14, 0.095, shale);
    tower(x, z, 0.18 + h, d * 1.15, 0.095, gilded);
    ring(6, d * 0.49, (a, b, t) =>
      part(
        "block",
        x + a,
        0.16 + h * 0.66,
        z + b,
        d * 0.18,
        h * 0.28,
        0.035,
        charcoal,
        t,
      ),
    );
  };
  for (let i = 0; i < 3; i++)
    tower(0, 0, i * 0.09, 1.98 - i * 0.17, 0.14, i === 1 ? gilded : shale);
  for (let i = 0; i < 4; i++)
    part(
      "block",
      0,
      0.025 + i * 0.052,
      1.02 - i * 0.105,
      0.51,
      0.07 + i * 0.04,
      0.14,
      ivory,
    );
  ring(16, 0.88, (x, z, t, i) => {
    if (i === 0) return;
    if (fort) part("hall", x, 0.26, z, 0.31, 0.36, 0.13, shale, t);
    if (i % 2 !== 0) tower(x, z, fort ? 0.47 : 0.21, 0.106, 0.13, gilded);
  });
  // Scaffolds climb one platform at a time, then come down for the coronation.
  if (stage < 6)
    for (const side of sides) {
      const x = 0.74 * side,
        levels = 1 + Math.ceil(stage / 2);
      for (const d of sides)
        tower(
          x,
          d * 0.32,
          0.2 + levels * 0.21,
          0.043,
          levels * 0.42 + 0.21,
          walnut,
        );
      for (let j = 0; j < levels; j++) {
        const h = 0.34 + j * 0.42;
        part("block", x, h, 0.0, 0.22, 0.044, 0.74, 0xc79150);
        part(
          "block",
          x,
          h + 0.2,
          0,
          0.03,
          0.75,
          0.03,
          walnut,
          Math.PI / 2,
          1.0 * (j % 2 ? 1 : -1),
        );
      }
    }
  const high = stage >= 4,
    last = stage >= 6;
  if (house === "elf") {
    const h = 0.6 + 0.19 * stage;
    tower(0, 0, 0.2 + h / 2, 0.32, h, walnut);
    ring(9, 0.41, (x, z, t, i) => {
      part(
        "block",
        x * 0.5,
        0.34,
        z * 0.5,
        0.089,
        0.51,
        0.081,
        walnut,
        t + Math.PI / 2,
        1.16,
      );
      const top = h + 0.16 + (i % 3) * 0.14;
      part(
        "block",
        x * 0.58,
        top - 0.24,
        z * 0.58,
        0.088,
        0.7,
        0.082,
        walnut,
        t + Math.PI / 2,
        0.81,
      );
      part(
        "stone",
        x * 1.21,
        top,
        z * 1.21,
        0.78,
        0.62,
        0.75,
        [0x347457, 0x68a13c, 0xa7b544][i % 3],
        t,
      );
      if (high)
        part(
          "stone",
          x * 1.36,
          top - 0.25,
          z * 1.36,
          0.1,
          0.23,
          0.09,
          last ? gilded : 0x99de87,
        );
    });
    part("stone", 0, h + 0.64, 0, 1.1, 0.86, 0.97, last ? 0xf9bd50 : 0x649b39);
  } else if (house === "goblin") {
    for (const side of sides) {
      const a = side * 0.29;
      part("block", a, 0.38, 0, 0.4, 0.32, 0.6, charcoal);
      tower(a, 0, 0.7, 0.29, 0.45, copper);
      tower(a, 0, 0.86, 0.33, 0.15, gilded);
      if (stage >= 2) {
        part("block", a, 1.07, 0, 0.26, 0.38, 0.32, shale);
        part("stone", side * 0.55, 1.6, 0, 0.5, 0.5, 0.56, copper);
        if (high) {
          tower(side * 0.68, 0.03, 1.29, 0.28, 0.52, shale);
          tower(side * 0.68, 0.03, 1.1, 0.32, 0.1, gilded);
          part("block", side * 0.68, 0.95, 0.1, 0.34, 0.3, 0.38, charcoal);
        }
      }
    }
    if (stage >= 2) {
      part("block", 0, 1.43, 0, 0.83, 0.62, 0.5, 0x665144);
      tower(0, 0, 1.72, 0.87, 0.14, copper);
      ring(10, 0.2, (x, z, t) =>
        part("block", x, 1.46 + z, 0.29, 0.096, 0.15, 0.085, gilded, 0, -t),
      );
      part("stone", 0, 1.46, 0.31, 0.26, 0.26, 0.14, 0xff6821);
    }
    if (high) {
      part("block", 0, 1.99, 0, 0.47, 0.42, 0.42, charcoal);
      part("block", 0, 2.01, 0.22, 0.36, 0.053, 0.04, last ? aqua : 0xfa8525);
      cap(0, 0, 2.19, 0.58, 0.21, copper);
      for (const side of sides)
        part(
          "spire",
          side * 0.28,
          2.21,
          0,
          0.12,
          0.43,
          0.12,
          gilded,
          0,
          -side * 0.41,
        );
    }
  } else if (house === "dwarf") {
    const h = 0.34 + Math.min(stage, 3) * 0.22;
    part("hall", 0, h / 2 + 0.18, 0, 1.16, h, 1, shale);
    part("block", 0, 0.5, 0.51, 0.66, 0.55, 0.06, charcoal);
    for (let j = -2; j <= 2; j++) {
      part(
        "spire",
        j * 0.097,
        0.47,
        0.55,
        0.12,
        0.36 - 0.042 * Math.abs(j),
        0.13,
        last ? 0xffde55 : 0xeb6326,
      );
    }
    part("block", 0, 0.18 + h, 0, 1.32, 0.11, 1.11, copper);
    for (const side of sides) {
      const x = side * 0.43;
      arch(x, -0.25, h * 1.48, 0.29, shale);
      if (high) {
        tower(x, -0.25, 1.77, 0.41, 0.13, copper);
        cap(x, -0.25, 1.83, 0.24, 0.63, 0xff8826);
      }
    }
    if (high) {
      part("block", 0, 1.64, 0.29, 0.087, 1.04, 0.12, walnut, 0, -0.52);
      part("block", 0.22, 2.03, 0.29, 0.8, 0.33, 0.33, gilded, 0, -0.52);
    }
  } else if (house === "elemental") {
    arch(0, 0, 0.36 + stage * 0.11, 0.48, shale);
    for (const side of sides) {
      part(
        "spire",
        0,
        1.0 + stage * 0.18 + side * 0.24,
        0,
        0.57,
        0.53,
        0.57,
        aqua,
        0,
        side > 0 ? 0 : Math.PI,
      );
    }
    ring(6, 0.59, (x, z, t, i) => {
      const h = i % 2 ? 0.54 : 1.04;
      arch(x, z, h, 0.18, 0x69769c);
      if (high) cap(x, z, h + 0.2, 0.21, 0.56, aqua);
    });
    if (last)
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 9;
        part(
          "block",
          0.68 * Math.cos(a),
          2.05 + 0.68 * Math.sin(a),
          0,
          0.05,
          0.255,
          0.05,
          gilded,
          0,
          a,
        );
      }
  } else {
    const blood = house === "hobgoblin",
      night = house === "undead";
    const wall = night ? 0x49405b : blood ? 0x6a3434 : ivory,
      tile = night ? 0x5d3080 : blood ? red : 0x38568b;
    const h = 0.39 + Math.min(3, stage) * 0.25;
    arch(0, -0.18, h + 0.26, 0.85, wall);
    if (high) cap(0, -0.18, h + 0.48, 0.99, night ? 0.68 : 1.02, tile);
    for (const side of sides) {
      const x = side * 0.44;
      arch(x, 0.26, h * 0.76, 0.37, wall);
      if (stage >= 2)
        cap(x, 0.26, h * 0.76 + 0.22, 0.47, blood ? 0.71 : 0.55, tile);
      if (last) {
        arch(x, -0.59, 0.66, 0.25, wall);
        cap(x, -0.59, 0.86, 0.32, 0.62, tile);
      }
    }
    part("hall", 0, 0.47, 0.38, 0.57, 0.54, 0.32, wall);
    part("block", 0, 0.432, 0.56, 0.27, 0.39, 0.04, charcoal);
    part("roof", 0, 0.9, 0.38, 0.69, 0.36, 0.58, tile);
    const light = night ? 0xbd84ff : 0xffcb70;
    if (stage >= 2) {
      part("stone", 0, 0.72, 0.687, 0.176, 0.175, 0.064, light);
      part("block", 0, 0.665, 0.591, 0.36, 0.039, 0.056, gilded);
      for (const side of sides) {
        part("block", side * 0.169, 0.45, 0.578, 0.038, 0.412, 0.08, ivory);
        part("block", side * 0.44, 0.65, 0.453, 0.035, 0.23, 0.025, light);
        part("block", side * 0.44, 0.42, 0.465, 0.104, 0.18, 0.025, tile);
        part("block", side * 0.44, 0.49, 0.468, 0.127, 0.018, 0.03, gilded);
      }
    }
    if (high)
      ring(8, 0.412, (x, z, t) =>
        part("block", x, 1.08, z - 0.18, 0.062, 0.28, 0.05, light, t),
      );
    if (blood && high) {
      ring(10, 0.47, (x, z, t) =>
        part("spire", x, 1.78, z - 0.18, 0.131, 0.34, 0.137, gilded, t, -0.2),
      );
    }
    if (blood)
      for (const i of [-1, 0, 1]) {
        const top = h + (i ? 0.52 : 0.83);
        tower(i * 0.21, 0.34, top - 0.17, 0.04, 0.68, gilded);
        part("spire", i * 0.21, top + 0.24, 0.34, 0.125, 0.25, 0.125, gilded);
      }
    if (night && high) {
      for (const side of sides) {
        const x = side * 0.45;
        part("stone", x, 1.31, 0.434, 0.28, 0.25, 0.15, ivory);
        for (const eye of sides)
          part(
            "stone",
            x + eye * 0.05,
            1.32,
            0.497,
            0.06,
            0.062,
            0.036,
            0x520160,
          );
        part("block", x, 1.22, 0.47, 0.121, 0.07, 0.07, ivory);
      }
    }
    if (night)
      ring(8, 0.74, (x, z, t, i) => {
        if (i !== 0)
          part("spire", x, 0.59, z, 0.175, 0.84, 0.18, 0xc4baca, t, -0.2);
      });
    if (high && house === "human") {
      tower(0, -0.18, 2.638, 0.105, 0.17, gilded);
      part("block", 0, 2.72, -0.18, 0.06, 0.41, 0.06, gilded);
      part("block", 0, 2.79, -0.18, 0.24, 0.048, 0.048, gilded);
    }
  }
}
