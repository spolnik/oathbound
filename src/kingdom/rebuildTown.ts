import type { pieces } from "./valleyArt";
import type { Sight } from "./valleySites";

type Part = ReturnType<typeof pieces>["place"];
type Town = NonNullable<Sight["town"]>;
const gold = 0xffc15a,
  iron = 0x363648,
  ash = 0x49332e,
  coal = 0x231e21,
  timber = 0x714224,
  oak = 0xd8954c,
  lamp = 0xffdf8d;
const sides = [-1, 1];

// Stone, tile and eave colours belong to the region. The new banner and
// freight house fly the colours of the current owner.
const materials = {
  "Crown of the Ford": [0xcbb293, 0x304964, 0xbd8744],
  "Vigil Bell": [0x948499, 0x48254e, 0xc48152],
  "Three Beacons": [0x9eaec8, 0xb9e8fe, 0x4c7698],
  "Evergreen Bough": [0xe3ccac, 0x196357, 0xefbd60],
  "Hammer of the Deep": [0x7d7776, 0x8c4128, 0xda9043],
  "Ember Chalice": [0x776667, 0x5c2222, 0xf77126],
} as const;

// A memorial occupies the rebuilt watchtower, or the roadside plinth at a
// shared landmark. Use the existing stone and timber batches for every detail.
function memorial(part: Part, name: Town["memorial"]) {
  part("tower", 0, 0, 0, 0.53, 0.08, 0.53, iron);
  part("tower", 0, 0.05, 0, 0.48, 0.035, 0.48, gold);
  switch (name) {
    case "Crown of the Ford":
      part("masonry", 0, 0.16, 0, 0.405, 0.19, 0.405, 0x9c2025);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        part(
          "spire",
          0.185 * Math.cos(a),
          0.254,
          0.185 * Math.sin(a),
          0.168,
          i % 2 ? 0.31 : 0.47,
          0.168,
          gold,
        );
      }
      part("tower", 0, 0.12, 0, 0.49, 0.108, 0.49, gold);
      part("stone", 0, 0.327, 0, 0.16, 0.26, 0.16, lamp);
      break;
    case "Vigil Bell":
      for (const side of sides)
        part("block", side * 0.215, 0.32, 0, 0.069, 0.58, 0.11, iron);
      part("roof", 0, 0.689, 0, 0.61, 0.24, 0.44, 0x453055);
      part("block", 0, 0.573, 0, 0.547, 0.054, 0.166, gold);
      part("tower", 0, 0.387, 0, 0.221, 0.344, 0.221, gold);
      part("tower", 0, 0.224, 0, 0.34, 0.073, 0.34, gold);
      part("stone", 0, 0.16, 0, 0.111, 0.133, 0.111, iron);
      break;
    case "Three Beacons":
      for (const i of [-1, 0, 1]) {
        const h = i === 0 ? 0.66 : 0.39;
        part("masonry", 0.185 * i, h / 2, 0, 0.146, h, 0.146, 0x6096bb);
        part("tower", 0.185 * i, h, 0, 0.197, 0.075, 0.197, gold);
        part("spire", 0.185 * i, h + 0.125, 0, 0.169, 0.236, 0.169, 0xb7faff);
      }
      break;
    case "Evergreen Bough":
      part("tower", 0, 0.348, 0, 0.084, 0.6, 0.084, gold);
      for (const side of sides) {
        part(
          "block",
          side * 0.129,
          0.355,
          0,
          0.056,
          0.413,
          0.056,
          gold,
          0,
          -side * 0.76,
        );
        part(
          "stone",
          side * 0.226,
          0.51,
          0,
          0.23,
          0.44,
          0.25,
          0x45c192,
          0,
          -side * 0.6,
        );
      }
      part("stone", 0, 0.685, 0, 0.262, 0.486, 0.253, 0x8cdf72);
      break;
    case "Hammer of the Deep":
      part("block", 0, 0.341, 0, 0.091, 0.604, 0.093, 0x9b4324);
      part("block", 0, 0.61, 0, 0.664, 0.235, 0.238, iron);
      for (const side of sides)
        part("block", side * 0.274, 0.61, 0, 0.092, 0.301, 0.311, gold);
      part("block", 0, 0.61, 0, 0.121, 0.121, 0.268, 0x5cf1df, 0, Math.PI / 4);
      break;
    case "Ember Chalice":
      part("masonry", 0, 0.179, 0, 0.18, 0.23, 0.18, iron);
      part("spire", 0, 0.299, 0, 0.56, 0.26, 0.56, gold, 0, Math.PI);
      part("tower", 0, 0.418, 0, 0.589, 0.056, 0.589, iron);
      for (const i of [-1, 0, 1])
        part(
          "spire",
          0.121 * i,
          i === 0 ? 0.68 : 0.592,
          0,
          0.237,
          i === 0 ? 0.54 : 0.37,
          0.255,
          i === 0 ? 0xffbe27 : 0xff4a12,
          0,
          -0.28,
        );
      break;
  }
}

// Return true only if this replaces the main landmark. The freight house
// and its animation are independent of the wider town's footprint.
export function rebuildTown(
  part: Part,
  town: Town,
  stage: NonNullable<Sight["estate"]>["stage"],
  banner: number,
) {
  const [stone, roof, trim] = materials[town.memorial];
  const x = town.hall ? 0.45 : 0.37,
    z = town.hall ? 0.23 : 0.79;
  const height = town.hall ? 1.12 : 0.35;
  if (stage === "restored") {
    const scale = town.hall ? 1 : 0.73;
    const crest: Part = (shape, a, h, d, w, b, l, ...rest) =>
      part(
        shape,
        x + a * scale,
        height + h * scale,
        z + d * scale,
        w * scale,
        b * scale,
        l * scale,
        ...rest,
      );
    memorial(crest, town.memorial);
    if (!town.hall) part("masonry", x, 0.15, z, 0.311, 0.415, 0.311, stone);
  }
  if (!town.hall) return false;
  const ruins = stage === "ruins",
    built = stage === "restored";
  part("tower", 0, -0.048, 0, 1.93, 0.157, 1.74, ruins ? ash : 0x938271);
  // Keep the western stair turret standing through all stages.
  part("masonry", -0.52, 0.338, -0.357, 0.453, 0.843, 0.453, stone);
  part("tower", -0.52, 0.765, -0.357, 0.51, 0.101, 0.51, iron);
  const turret = (h: number, r: number, t: number) => {
    part("tower", -0.52, h, -0.357, r, 0.043, r, trim);
    part("spire", -0.52, h + t / 2, -0.357, r, t, r, roof);
  };
  if (!built) turret(0.809, 0.605, 0.561);
  else
    switch (town.memorial) {
      case "Hammer of the Deep":
        // A flat battlement protects the foundry.
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          part(
            "block",
            -0.52 + 0.21 * Math.sin(a),
            0.925,
            -0.357 + 0.21 * Math.cos(a),
            0.114,
            0.267,
            0.103,
            stone,
            a,
          );
        }
        part("tower", -0.52, 0.819, -0.357, 0.575, 0.068, 0.575, trim);
        break;
      case "Evergreen Bough":
        turret(0.797, 0.689, 0.638);
        turret(1.122, 0.481, 0.657);
        break;
      case "Vigil Bell":
        turret(0.815, 0.596, 0.952);
        part("spire", -0.52, 1.738, -0.357, 0.114, 0.344, 0.114, gold);
        break;
      case "Three Beacons":
        turret(0.816, 0.662, 0.544);
        part("spire", -0.52, 1.452, -0.357, 0.161, 0.472, 0.161, 0x84bcea);
        break;
      case "Ember Chalice":
        turret(0.806, 0.632, 0.443);
        for (const side of sides)
          part(
            "spire",
            -0.52 + side * 0.215,
            1.227,
            -0.357,
            0.174,
            0.743,
            0.174,
            trim,
            0,
            -0.348 * side,
          );
        break;
      default:
        turret(0.802, 0.641, 0.641);
        part("tower", -0.52, 1.376, -0.357, 0.075, 0.459, 0.075, gold);
        part("block", -0.664, 1.525, -0.357, 0.29, 0.147, 0.045, banner);
    }
  part("block", -0.52, 0.55, -0.132, 0.069, 0.168, 0.038, ruins ? coal : lamp);

  const high = ruins ? 0.418 : built ? height : 0.824;
  part(
    "masonry",
    x,
    high / 2 - 0.055,
    z,
    0.464,
    high + 0.11,
    0.464,
    ruins ? ash : stone,
  );
  part("tower", x, high, z, 0.497, 0.072, 0.497, iron);
  for (const side of sides) {
    part(
      "hall",
      side * 0.4,
      ruins ? 0.117 : 0.303,
      -0.19,
      0.11,
      ruins ? 0.261 : 0.656,
      0.816,
      ruins ? ash : stone,
    );
    part("hall", side * 0.275, 0.115, 0.188, 0.291, 0.244, 0.112, stone);
  }
  if (ruins) {
    part("block", 0, 0.034, -0.17, 0.932, 0.046, 0.843, coal);
    for (let i = 0; i < 14; i++) {
      const a = i * 2.39;
      part(
        "stone",
        0.362 * Math.cos(a),
        0.107 + 0.042 * Math.cos(i),
        0.398 * Math.sin(a) - 0.07,
        0.272,
        0.204,
        0.207,
        i % 3 ? ash : stone,
        a,
        a,
      );
    }
    for (const side of sides) {
      part(
        "block",
        side * 0.294,
        0.358,
        -0.278,
        0.096,
        0.69,
        0.103,
        coal,
        0,
        side * 0.21,
      );
      part(
        "block",
        side * 0.178,
        0.307,
        -0.134 * side,
        0.091,
        0.896,
        0.108,
        ash,
        0,
        side * 1.092,
      );
      part(
        "block",
        side * 0.178,
        0.333,
        -0.134 * side,
        0.052,
        0.678,
        0.11,
        0xe7661e,
        0,
        side * 1.092,
      );
    }
    part(
      "spire",
      0.579,
      0.232,
      -0.512,
      0.498,
      0.757,
      0.498,
      0x5c3a30,
      0,
      -1.34,
    );
  } else if (!built) {
    for (const d of [-0.525, -0.194, 0.137]) {
      part("block", 0, 0.644, d, 1.051, 0.063, 0.064, timber);
      for (const side of sides)
        part(
          "block",
          side * 0.236,
          0.869,
          d,
          0.061,
          0.694,
          0.074,
          oak,
          0,
          side * 0.81,
        );
    }
    part("block", 0, 1.093, -0.2, 0.064, 0.062, 0.945, timber);
    for (const a of [-0.39, 0.209, 0.71]) {
      part("block", a, 0.541, 0.474, 0.051, 1.084, 0.055, timber);
      part("block", a, 0.461, 0.486, 0.046, 0.72, 0.045, oak, 0, 0.71);
    }
    for (const h of [0.254, 0.764])
      part("block", 0.168, h, 0.531, 1.314, 0.06, 0.214, oak);
    part("block", 0.749, 0.742, 0.126, 0.084, 1.48, 0.09, timber);
    part("block", 0.567, 1.452, 0.126, 0.724, 0.075, 0.093, oak);
    part("block", 0.286, 1.237, 0.126, 0.021, 0.42, 0.021, coal);
    part("block", 0.286, 1.019, 0.126, 0.204, 0.12, 0.157, stone);
  } else {
    part("hall", 0, 0.305, -0.18, 0.904, 0.675, 0.845, stone);
    part("block", 0, 0.236, 0.249, 0.232, 0.434, 0.058, coal);
    part("roof", 0, 0.94, -0.175, 1.217, 0.667, 1.137, roof);
    part("block", 0, 0.615, -0.175, 1.293, 0.051, 1.194, trim);
    part("tower", x, 0.931, z, 0.516, 0.055, 0.516, gold);
    part("block", 0, 0.486, 0.298, 0.354, 0.067, 0.158, trim);
    for (let i = 0; i < 3; i++)
      part(
        "block",
        0,
        0.047 + 0.028 * i,
        0.512 - 0.09 * i,
        0.416 - 0.036 * i,
        0.052 + 0.041 * i,
        0.124,
        stone,
      );
    for (const side of sides) {
      part("block", side * 0.142, 0.272, 0.268, 0.047, 0.411, 0.062, trim);
      part("block", side * 0.403, 0.326, -0.609, 0.088, 0.674, 0.065, iron);
      for (const offset of [-0.231, 0, 0.231])
        part(
          "block",
          side * 0.457,
          0.407,
          -0.188 + offset,
          0.045,
          0.222,
          0.103,
          lamp,
        );
    }
    for (const side of sides) {
      part("block", side * 0.248, 0.48, 0.25, 0.098, 0.206, 0.055, lamp);
      part(
        "block",
        x + side * 0.143,
        0.78,
        z + 0.168,
        0.05,
        0.211,
        0.052,
        iron,
      );
    }
    part("block", x, 0.611, z + 0.24, 0.167, 0.512, 0.033, banner);
    part("block", x, 0.58, z + 0.242, 0.046, 0.484, 0.038, gold);
    part("block", x, 0.881, z + 0.233, 0.299, 0.048, 0.05, gold);
  }
  return true;
}
