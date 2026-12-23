import { rebuildTown } from "./rebuildTown";
import { wonderArt } from "./wonderArt";
import type { pieces } from "./valleyArt";
import type { Sight } from "./valleySites";

type Place = ReturnType<typeof pieces>["place"];
const pi = Math.PI;
const wood = 0x66371c,
  ash = 0x35252a,
  iron = 0x343b47,
  brass = 0xcd8832,
  stone = 0xb6a28e,
  slate = 0x666477,
  snow = 0xdce9ee,
  dark = 0x181516;

// Coordinates in gate space. The worker batches the individual stones,
// timbers and roofs by shape across the whole board.
export function landmark(
  place: Place,
  s: Sight,
  x: number,
  y: number,
  z: number,
  roof: number,
  banner: number,
) {
  const kind = s.building;
  const accent = s.accent ?? banner,
    light = s.glowing ? (s.accent ?? 0x76f2ff) : 0x49332b;
  const part: Place = (shape, a, h, d, ...args) =>
    place(shape, x + a, y + h, z + d, ...args);
  const sides = [-1, 1];
  function beam(
    a: number,
    h: number,
    d: number,
    u: number,
    v: number,
    w: number,
    size: number,
    color = wood,
  ) {
    const dx = u - a,
      dy = v - h,
      dz = w - d;
    part(
      "block",
      (a + u) / 2,
      (h + v) / 2,
      (d + w) / 2,
      size,
      Math.hypot(dx, dy, dz),
      size,
      color,
      Math.atan2(dz, -dx),
      Math.atan2(Math.hypot(dx, dz), dy),
    );
  }
  function circle(
    n: number,
    rad: number,
    fn: (a: number, d: number, t: number, i: number) => void,
  ) {
    for (let i = 0; i < n; i++) {
      const t = (2 * pi * i) / n;
      fn(Math.sin(t) * rad, Math.cos(t) * rad, t, i);
    }
  }
  function stairs(width = 0.57) {
    for (let j = 0; j < 4; j++)
      part(
        "block",
        0,
        0.017 + j * 0.026,
        0.75 - j * 0.095,
        width,
        0.035 + j * 0.05,
        0.14,
        stone,
      );
  }
  function lantern(a: number, h: number, d: number, c: number) {
    part("tower", a, h, d, 0.18, 0.09, 0.18, brass);
    part("stone", a, h + 0.083, d, 0.129, 0.19, 0.129, c);
    part("spire", a + 0.02, h + 0.18, d, 0.094, 0.16, 0.1, c, 0, -0.18);
  }
  function drum(a: number, d: number, h: number, w: number, color = stone) {
    part("masonry", a, h * 0.44, d, w, h * 1.12, w, color);
    for (const at of [0.07, 0.83, 1])
      part("tower", a, h * at, d, w * 1.12, 0.07, w * 1.12, slate);
    part("block", a, h * 0.62, d + w * 0.49, 0.067, h * 0.24, 0.036, dark);
  }
  function hall(a: number, d: number, h: number, w: number, c = roof) {
    part("hall", a, h * 0.42, d, w, h * 1.12, w * 0.87, stone);
    part("roof", a, h * 1.32, d, w * 1.29, h * 0.87, w * 1.18, c);
    part("block", a, h * 0.29, d + w * 0.44, w * 0.26, h * 0.64, 0.045, dark);
    for (const side of sides) {
      part(
        "block",
        a + side * w * 0.33,
        h * 0.65,
        d + w * 0.44,
        0.114,
        h * 0.3,
        0.03,
        0xffbb4e,
      );
      part(
        "block",
        a + side * w * 0.48,
        h * 0.47,
        d + w * 0.44,
        0.04,
        h,
        0.045,
        wood,
      );
    }
  }
  if (s.wonder) {
    const { house, stage, fort } = s.wonder;
    wonderArt(part, house, stage, fort);
    return true;
  }
  if (s.town && s.estate && rebuildTown(part, s.town, s.estate.stage, banner))
    return true;
  if (!kind) return false;
  if (kind === "lair") {
    part("dragonGate", 0, 0, 0, 1, 1, 1, 0xffffff);
    for (let i = 0; i < 5; i++) {
      part(
        "block",
        0,
        0.02 + i * 0.026,
        1.08 - i * 0.157,
        0.57 + i * 0.018,
        0.047 + i * 0.052,
        0.18,
        i % 2 ? 0x68473f : 0x986552,
      );
    }
    return true;
  }
  if (kind === "pass") {
    // The bridge is the road itself. Keep the centre line unobstructed.
    for (const side of sides) {
      const a = side * 0.51;
      part("tower", a, 0.52, -0.43, 0.085, 0.93, 0.085, wood);
      lantern(a, 0.99, -0.43, s.glowing ? 0x67d9ff : 0xff4b27);
      if (!s.glowing)
        beam(-0.57, 0.58, side * 0.4, 0.57, 0.58, -side * 0.4, 0.109, 0x993523);
    }
    return true;
  }
  part(
    "tower",
    0,
    -0.078,
    0,
    1.78,
    0.175,
    1.6,
    kind === "oak" || kind === "spring" ? 0x556b40 : 0x736351,
  );
  if (kind === "tower") {
    // The four outer pinnacles frame the climb without obscuring the
    // spiral stair. Their bases sit on the same plinth as the inner drum.
    for (const side of sides)
      for (const rear of sides) {
        const a = side * 0.593,
          d = rear * 0.351,
          h = rear > 0 ? 0.81 : 1.42;
        drum(a, d, h, 0.194, 0xcac1a6);
        part("spire", a, h + 0.257, d, 0.306, 0.56, 0.306, 0x244e77);
        part("spire", a, h + 0.55, d, 0.084, 0.24, 0.084, brass);
        beam(a, h * 0.81, d, a * 0.52, h + 0.28, d * 0.51, 0.088, stone);
        beam(a, h * 0.91, d, a * 0.52, h + 0.38, d * 0.51, 0.035, brass);
      }
    stairs(0.38);
    part("block", 0, 0.27, 0.54, 0.212, 0.32, 0.053, dark);
    for (const side of sides) {
      part("block", side * 0.126, 0.27, 0.547, 0.048, 0.32, 0.071, stone);
      beam(side * 0.127, 0.41, 0.553, 0, 0.49, 0.553, 0.048, brass);
      part("block", side * 0.074, 0.28, 0.571, 0.024, 0.083, 0.012, 0xf6c959);
    }
    drum(0, 0, 1.98, 0.68, 0x92847d);
    part("masonry", 0, 0.125, 0, 1.01, 0.26, 1.01, stone);
    part("tower", 0, 0.267, 0, 1.07, 0.04, 1.07, slate);
    for (let i = 0; i < 4; i++)
      circle(6, 0.342, (a, d, t) => {
        const h = 0.465 + 0.42 * i;
        part("block", a, h, d, 0.069, 0.174, 0.022, dark, t);
        part(
          "block",
          a * 1.04,
          h - 0.011,
          d * 1.04,
          0.034,
          0.111,
          0.023,
          s.glowing ? 0xffbe48 : 0x233349,
          t,
        );
        part(
          "block",
          a * 1.04,
          h - 0.092,
          d * 1.04,
          0.1,
          0.025,
          0.052,
          stone,
          t,
        );
      });
    for (let j = 0; j < 34; j++) {
      const t = j * 0.36;
      const a = Math.sin(t) * 0.43,
        d = Math.cos(t) * 0.43;
      part("block", a, 0.08 + j * 0.055, d, 0.19, 0.071, 0.29, 0xbfb1a5, t);
      if (j > 0)
        beam(
          Math.sin(t - 0.36) * 0.54,
          0.195 + (j - 1) * 0.055,
          Math.cos(t - 0.36) * 0.54,
          Math.sin(t) * 0.54,
          0.195 + j * 0.055,
          Math.cos(t) * 0.54,
          0.023,
          brass,
        );
      if (j % 2 === 0)
        part(
          "tower",
          a * 1.25,
          0.17 + j * 0.055,
          d * 1.25,
          0.033,
          0.18,
          0.033,
          brass,
        );
    }
    for (let j = 0; j < 10; j++)
      part(
        "tower",
        0,
        0.14 + j * 0.18,
        0,
        0.7,
        0.038,
        0.7,
        j < (s.tower ?? 0) ? 0xffc45c : iron,
      );
    part("tower", 0, 2.01, 0, 0.97, 0.16, 0.97, brass);
    circle(6, 0.342, (a, d, t) => {
      part("tower", a, 2.28, d, 0.102, 0.41, 0.102, stone);
      part("tower", a, 2.428, d, 0.135, 0.057, 0.135, iron);
      part("tower", a, 2.125, d, 0.156, 0.08, 0.156, slate);
      part("spire", a, 2.6, d, 0.16, 0.27, 0.16, brass, t);
    });
    part("stone", 0, 2.31, 0, 0.39, 0.61, 0.39, light);
    part("tower", 0, 2.47, 0, 0.755, 0.062, 0.755, brass);
    part("spire", 0, 2.82, 0, 0.79, 0.74, 0.79, 0x34557a);
    part("spire", 0, 3.187, 0, 0.123, 0.36, 0.123, brass);
    circle(6, 0.344, (a, d, t) => {
      part("spire", a, 2.77, d, 0.168, 0.67, 0.168, 0x297291);
      part("spire", a, 3.126, d, 0.065, 0.195, 0.065, brass);
      beam(a, 2.55, d, 0, 3.166, 0, 0.026, brass);
    });
    part("stone", 0, 3.37, 0, 0.16, 0.27, 0.16, 0xaaf6ff);
  } else if (kind === "arena") {
    part("tower", 0, 0.054, 0, 1.24, 0.07, 1.24, 0xbc804d);
    for (let j = 0; j < 3; j++)
      circle(18, 0.52 + j * 0.133, (a, d, t, i) => {
        if (i === 0) return;
        part(
          "block",
          a,
          0.095 + j * 0.103,
          d,
          0.187 + j * 0.048,
          0.21 + j * 0.2,
          0.154,
          stone,
          t,
        );
        if (j !== 2) return;
        // Flank the arena with striped shade cloth over the two stands.
        if (Math.abs(Math.sin(t)) > 0.46) {
          part("block", a * 1.12, 0.968, d * 1.12, 0.035, 0.45, 0.035, wood, t);
          part(
            "block",
            a * 1.022,
            1.12,
            d * 1.022,
            0.398,
            0.052,
            0.319,
            i % 2 ? 0xe8c585 : a < 0 ? 0xc52c1a : 0x264f9b,
            t - pi / 2,
            0.345,
          );
          part(
            "block",
            a * 0.802,
            1.011,
            d * 0.802,
            0.23,
            0.105,
            0.034,
            i % 2 ? 0xefe1ba : a < 0 ? 0x94251a : 0x254375,
            t,
          );
        }
        part("block", a * 1.103, 0.302, d * 1.103, 0.112, 0.44, 0.03, dark, t);
        part("block", a, 0.56, d, 0.091, 0.33, 0.109, 0xd7c098, t);
        part("block", a, 0.738, d, 0.304, 0.083, 0.167, 0x9a6a4e, t);
        if (i % 3 === 0) {
          part("tower", a, 1.108, d, 0.031, 0.796, 0.031, wood);
          part(
            "block",
            a + 0.083,
            1.43,
            d,
            0.179,
            0.127,
            0.025,
            i % 2 ? 0xa22218 : 0x2872b4,
          );
        }
      });
    for (const side of sides) drum(side * 0.234, 0.69, 0.65, 0.16);
    part("block", 0, 0.7, 0.69, 0.55, 0.124, 0.181, brass);
    for (const side of sides) {
      const d = 0.79 + side * 0.037;
      beam(-side * 0.287, 0.68, d, side * 0.351, 1.445, d, 0.072, snow);
      beam(-side * 0.391, 0.551, d, -side * 0.19, 0.797, d, 0.061, wood);
      beam(-side * 0.31, 0.89, d, -side * 0.071, 0.69, d, 0.052, brass);
    }
    part("tower", 0, 1.027, 0.88, 0.25, 0.059, 0.25, brass, -pi / 2, pi / 2);
    part("stone", 0, 1.021, 0.891, 0.192, 0.192, 0.103, 0x902914);
  } else if (kind === "oak" || kind === "spring" || kind === "hall") {
    if (kind === "hall") {
      drum(0, 0, 0.64, 0.86, 0xd2c096);
      for (const a of sides) {
        drum(a * 0.422, 0.24, 0.95, 0.208);
        part("spire", a * 0.422, 1.4, 0.24, 0.3, 1, 0.3, 0x125552);
      }
      part("spire", 0, 1.14, 0, 1.22, 1.06, 1.22, 0x256f5a);
      part("spire", 0, 1.73, 0, 0.135, 0.35, 0.135, accent);
      stairs();
    } else if (kind === "oak") {
      beam(0, 0, 0, 0.075, 1.18, -0.087, 0.31, 0x52311e);
      circle(11, 0.64, (a, d, t, i) => {
        const h = 1.31 + Math.sin(i * 17) * 0.25;
        beam(0, 0.27, 0, a, 0.04, d, 0.092);
        beam(0.04, 0.62, 0, a * 0.68, h - 0.15, d * 0.68, 0.116);
        beam(a * 0.68, h - 0.15, d * 0.68, a, h + 0.22, d, 0.064);
        part(
          "stone",
          a,
          h + 0.3,
          d,
          0.75,
          0.73,
          0.68,
          [0x81a84a, 0x317656, 0xd3a53e][i % 3],
          t,
        );
        part("tower", a * 0.76, h - 0.22, d * 0.76, 0.019, 0.34, 0.019, brass);
        part(
          "stone",
          a * 0.76,
          h - 0.43,
          d * 0.76,
          0.093,
          0.132,
          0.093,
          0xffdc61,
        );
      });
      part("stone", 0, 1.96, 0, 1.19, 0.88, 1.06, 0x93a539);
    } else {
      part(
        "tower",
        0,
        0.06,
        0,
        1.36,
        0.1,
        1.32,
        s.glowing ? 0x41dad4 : 0x276f80,
      );
      circle(11, 0.67, (a, d, t) =>
        part("stone", a, 0.068, d, 0.293, 0.255, 0.29, slate, t),
      );
      for (const side of sides) {
        beam(side * 0.54, 0.06, 0, side * 0.31, 0.86, 0, 0.135, 0xa18b57);
        beam(side * 0.31, 0.86, 0, 0, 1.17, 0, 0.116, 0xd5bf86);
        part(
          "stone",
          side * 0.51,
          0.6,
          0,
          0.231,
          0.81,
          0.213,
          0x21583e,
          0,
          -side * 0.28,
        );
      }
      part("stone", 0, 0.62, 0, 0.3, 0.548, 0.31, accent);
    }
  } else if (kind === "lift" || kind === "mill") {
    const mine = kind === "lift";
    if (!mine) hall(-0.25, -0.11, 0.61, 0.85, 0xa64725);
    if (mine) {
      part("block", 0, 0.026, 0, 0.62, 0.053, 0.91, dark);
      for (const side of sides) {
        for (const d of sides)
          beam(0.52 * side, 0, 0.4 * d, 0.24 * side, 1.51, 0.02 * d, 0.082);
        beam(0.15 * side, 0.066, 0.18, 0.15 * side, 0.066, 0.87, 0.036, iron);
        part("block", side * 0.28, 0.58, 0.17, 0.027, 1.12, 0.027, iron);
      }
      part("block", 0, 0.36, 0.15, 0.55, 0.44, 0.44, 0x6a462a);
      for (const h of [0.19, 0.49])
        part("block", 0, h, 0.15, 0.59, 0.056, 0.47, brass);
      part("block", 0, 1.18, 0, 0.87, 0.105, 0.32, wood);
    }
    const a = mine ? 0 : 0.301,
      h = mine ? 1.46 : 0.58,
      d = mine ? 0.101 : 0.36;
    const r = mine ? 0.29 : 0.48;
    for (let j = 0; j < 16; j++) {
      const t = (pi * j) / 8,
        u = a + r * Math.cos(t),
        v = h + r * Math.sin(t);
      part(
        "block",
        u,
        v,
        d,
        0.09,
        0.4 * r + 0.012,
        0.216,
        mine ? brass : wood,
        0,
        t,
      );
      if (j % 2 === 0) beam(a, h, d, u, v, d, 0.038, 0xc79a61);
    }
    part("stone", a, h, d + 0.09, 0.15, 0.15, 0.21, iron);
  } else if (
    kind === "bell" ||
    kind === "belfry" ||
    kind === "beacon" ||
    kind === "shrine"
  ) {
    const beacon = kind === "beacon",
      h = beacon ? 1.62 : kind === "belfry" ? 1.98 : 1.32;
    drum(0, 0, h * 0.48, 0.86, beacon ? 0x9baec9 : slate);
    for (const side of sides)
      for (const d of sides)
        part(
          "tower",
          side * 0.305,
          h * 0.72,
          d * 0.305,
          0.12,
          h * 0.58,
          0.12,
          stone,
        );
    part("block", 0, h, 0, 0.99, 0.102, 0.99, wood);
    if (beacon) {
      part("tower", 0, h + 0.075, 0, 0.87, 0.13, 0.87, iron);
      circle(5, 0.25, (a, d) => lantern(a, h + 0.17, d, light));
      part("spire", 0, h + 0.45, 0, 0.4, 0.64, 0.4, light);
    } else {
      part(
        "roof",
        0,
        h + 0.26,
        0,
        1.19,
        0.58,
        1.19,
        kind === "belfry" ? 0x983722 : 0x2d455b,
      );
      if (kind === "shrine") lantern(0, h * 0.51, 0, light);
      else {
        part("stone", 0, h * 0.78, 0, 0.454, h * 0.36, 0.454, brass);
        part("tower", 0, h * 0.68, 0, 0.52, h * 0.08, 0.52, 0xe3aa42);
        part("stone", 0, h * 0.59, 0, 0.126, 0.143, 0.126, iron);
      }
    }
    stairs();
  } else if (kind === "forge") {
    // A long furnace hall with a hot channel beneath the casting floor.
    part("hall", 0, 0.32, 0, 1.38, 0.8, 0.86, 0x834333);
    part("roof", 0, 0.88, 0, 1.72, 0.59, 1.28, iron);
    part("block", 0, 0.29, 0.45, 0.68, 0.55, 0.055, dark);
    part("block", 0, 0.21, 0.492, 0.496, 0.39, 0.066, 0xe93106);
    part("block", 0, 0.12, 0.534, 0.43, 0.207, 0.04, 0xffbb33);
    for (const s of sides) {
      const a = s * 0.542;
      part("masonry", a, 0.76, -0.205, 0.327, 1.65, 0.327, 0xab5530);
      for (const h of [0.72, 1.31, 1.51])
        part("tower", a, h, -0.205, 0.389, 0.072, 0.389, iron);
      part("tower", a, 1.607, -0.205, 0.275, 0.066, 0.275, 0xff7807);
      lantern(a, 1.657, -0.205, 0xffab29);
      beam(s * 0.69, 0.037, 0.521, s * 0.44, 0.708, 0.521, 0.126, iron);
      part("block", s * 0.346, 0.079, 0.733, 0.219, 0.172, 0.603, slate);
      part("block", s * 0.359, 0.177, 0.727, 0.092, 0.03, 0.587, 0xff7511);
      part("block", s * 0.491, 0.407, 0.54, 0.138, 0.152, 0.087, brass);
    }
    for (let i = -2; i <= 2; i++) {
      part("block", i * 0.078, 0.283, 0.55, 0.027, 0.29, 0.037, iron);
      beam(i * 0.271, 0.593, 0.631, i * 0.16, 0.894, 0.307, 0.027, brass);
    }
    // A brass anvil on the ridge.
    part("block", 0, 1.115, 0.05, 0.61, 0.14, 0.26, brass);
    part("block", 0, 1.315, 0.05, 0.229, 0.27, 0.16, 0x996028);
    part("block", 0, 1.53, 0.05, 0.571, 0.16, 0.226, 0xf0af42);
    part("spire", -0.442, 1.541, 0.05, 0.175, 0.32, 0.158, 0xf5c556, 0, pi / 2);
  } else if (
    kind === "underkeep" ||
    kind === "crypt" ||
    kind === "shrineDragon"
  ) {
    const altar = kind === "shrineDragon";
    const c = altar ? 0xe6b54d : kind === "crypt" ? 0x61e6ab : 0x7ab8e9;
    circle(13, 0.55, (a, d, t, i) => {
      if (i === 0 || i === 1 || i === 12) return;
      const h = 0.68 + 0.71 * Math.sin(t * 0.5) + 0.19 * Math.sin(i * 18);
      part("stone", a, h * 0.38, d, 0.585, h, 0.5, slate, t, 0.193);
      if (i % 2 === 1)
        part("spire", a, h * 0.94, d, 0.24, 0.92, 0.28, c, t, -0.16);
    });
    part("block", 0, 0.4, 0.32, 0.78, 0.85, 0.39, dark);
    stairs();
    for (const side of sides) {
      beam(0.41 * side, 0.05, 0.48, 0.37 * side, 0.77, 0.48, 0.117, brass);
      beam(0.37 * side, 0.77, 0.48, 0, 1.03, 0.48, 0.123, brass);
      lantern(0.48 * side, 0.25, 0.61, c);
    }
    if (altar) part("stone", 0, 0.61, 0.54, 0.35, 0.7, 0.41, c);
  } else if (kind === "clan" || kind === "refuge" || kind === "ferry") {
    const ice = kind === "refuge";
    for (const side of sides) {
      if (ice || kind === "ferry")
        hall(side * 0.34, -side * 0.22, 0.44, 0.62, ice ? snow : roof);
      else {
        part("tower", side * 0.343, 0.19, side * 0.14, 0.63, 0.41, 0.63, wood);
        part(
          "spire",
          side * 0.343,
          0.73,
          side * 0.14,
          0.97,
          0.78,
          0.97,
          accent,
        );
        for (const j of sides)
          beam(
            side * 0.343 + j * 0.387,
            0,
            side * 0.14,
            side * 0.343 - j * 0.071,
            1.14,
            side * 0.14,
            0.039,
            wood,
          );
      }
    }
    if (kind === "ferry")
      for (let j = 0; j < 7; j++)
        part("block", 0, 0.06, 0.24 + 0.092 * j, 0.41, 0.1, 0.077, wood);
    else lantern(0, 0.08, 0.56, 0xff8a26);
  } else {
    const high = kind === "cathedral" || kind === "abbey";
    hall(
      0,
      -0.14,
      high ? 0.855 : 0.645,
      1.1,
      kind === "cathedral" ? 0x718fac : roof,
    );
    for (const side of sides) {
      if (kind === "granary") {
        drum(side * 0.474, 0.26, 0.68, 0.36, wood);
        part("spire", side * 0.474, 0.826, 0.26, 0.47, 0.29, 0.47, 0xd3974b);
      } else {
        const h = high ? 1.36 : kind === "fort" ? 1 : 0.61;
        drum(side * 0.417, 0.298, h, 0.26);
        part(
          "spire",
          side * 0.417,
          h * 1.337,
          0.298,
          0.408,
          h * 0.75,
          0.408,
          roof,
        );
        part("spire", side * 0.417, h * 1.75, 0.298, 0.054, 0.21, 0.054, brass);
      }
    }
    stairs();
  }
  return true;
}
