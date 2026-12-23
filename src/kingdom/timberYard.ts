import type { pieces } from "./valleyArt";
import type { Sight } from "./valleySites";

type Place = ReturnType<typeof pieces>["place"];

// Gate space. Keep the west bay free for the estate's freight house and
// scaffolding. The hoist, saw shed and cut ends read from either road.
export function timberYard(
  put: Place,
  estate: Sight["estate"],
  chapter: number,
  snow: boolean,
) {
  const oak = 0x69381e,
    sap = 0xe7ad64,
    iron = 0x392f2a,
    strap = 0xab7844;
  const tile = [0x345478, 0x854331, 0x475562, 0x307065, 0x783424, 0x624047][
    chapter
  ];
  const half = Math.PI / 2;
  const sides = [-1, 1];
  function log(x: number, y: number, z: number, length: number) {
    put("tower", x, y, z, 0.144, length, 0.144, oak, half, half);
    for (const dir of sides)
      put(
        "tower",
        x,
        y,
        z + dir * length * 0.5,
        0.123,
        0.012,
        0.123,
        sap,
        half,
        half,
      );
  }
  put("block", 0.33, -0.127, -0.04, 1.05, 0.368, 1.4, 0x997045);
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++)
      log(
        0.23 + i * 0.15 + j * 0.075,
        0.13 + j * 0.129,
        0.38,
        0.59 - i * 0.046,
      );
  if (estate?.stage === "ruins") {
    put("block", 0.34, 0.145, -0.31, 0.82, 0.16, 0.41, iron);
    put("block", 0.16, 0.33, -0.29, 0.085, 0.73, 0.11, iron, 0, -0.52);
    return;
  }
  // An open timber frame with a copper ridge. Leave the rafters bare
  // while the work crew is rebuilding.
  for (const z of [-0.54, -0.055]) {
    for (const dir of sides) {
      const x = 0.29 + dir * 0.386;
      put("block", x, 0.418, z, 0.069, 0.82, 0.072, oak);
      put("block", x, 0.21, z, 0.092, 0.062, 0.091, iron);
      put(
        "block",
        x - dir * 0.099,
        0.65,
        z,
        0.046,
        0.33,
        0.047,
        strap,
        0,
        dir * 0.73,
      );
      put(
        "block",
        0.29 + dir * 0.224,
        0.922,
        z,
        0.053,
        0.567,
        0.064,
        oak,
        0,
        dir * 1.011,
      );
    }
    put("block", 0.29, 0.77, z, 0.936, 0.078, 0.082, oak);
  }
  if (estate?.stage === "framing") return;
  for (const dir of sides) {
    put(
      "block",
      0.29 + dir * 0.26,
      0.947,
      -0.3,
      0.646,
      0.077,
      0.788,
      snow ? 0xd4dbdd : tile,
      0,
      -dir * 0.56,
    );
    put("block", 0.29 + dir * 0.52, 0.783, -0.3, 0.056, 0.075, 0.798, strap);
  }
  put("block", 0.29, 1.128, -0.3, 0.086, 0.084, 0.815, 0xcc8742);
  for (const z of [-0.665, 0.065]) {
    put("block", 0.29, 0.774, z, 0.99, 0.039, 0.037, strap);
    put("block", 0.29, 0.94, z, 0.045, 0.346, 0.037, oak);
  }
  // A treadwheel winch under the rafters, with the log slung from the jib.
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    put(
      "block",
      0.29 + 0.283 * Math.cos(t),
      0.425 + 0.283 * Math.sin(t),
      0.012,
      0.05,
      0.164,
      0.115,
      i % 2 ? strap : sap,
      0,
      t,
    );
    if (i < 4)
      put("block", 0.29, 0.425, 0.012, 0.033, 0.534, 0.037, oak, 0, t * 1.5);
  }
  put("block", 0.29, 0.425, -0.24, 0.099, 0.098, 0.718, iron);
  put("block", 0.735, 0.723, 0.082, 0.084, 1.423, 0.105, oak);
  put("block", 0.82, 1.213, 0.082, 0.067, 1.053, 0.091, oak, 0, -1.03);
  put("block", 0.952, 1.144, 0.082, 0.047, 0.613, 0.049, strap, 0, -0.8);
  for (const y of [0.365, 1.02, 1.389])
    put("block", 0.735, y, 0.082, 0.11, 0.056, 0.125, iron);
  put("block", 1.24, 1.033, 0.082, 0.026, 0.829, 0.026, iron);
  for (const sign of sides) {
    put(
      "block",
      1.24,
      0.51,
      0.082 + sign * 0.106,
      0.018,
      0.28,
      0.018,
      iron,
      half,
      sign * 0.91,
    );
  }
  log(1.24, 0.41, 0.082, 0.811);
}
