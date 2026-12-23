import type { pieces } from "./valleyArt";
import type { Sight } from "./valleySites";
import type { Kind } from "./realms";

type Place = ReturnType<typeof pieces>["place"];
const timber = 0x784226,
  fresh = 0xc98e51,
  char = 0x322424,
  steel = 0x454451;

export function yardOffset(s: Sight, kind: Kind) {
  // Leave the road and the entrance to a shared adventure or mine accessible.
  if (s.town?.hall) return { a: -0.78, d: 0.62, scale: 0.76 };
  if (!s.building && kind === "W") return { a: -0.55, d: 0.18, scale: 1.12 };
  return s.building || (kind !== "V" && kind !== "W")
    ? { a: -0.75, d: 0.54, scale: 0.81 }
    : { a: -0.29, d: 0.18, scale: 1.12 };
}

// A freight house shares the estate with its regional landmark. Only the
// freight house changes during repairs. The player can still enter the site.
export function estateYard(
  place: Place,
  s: Sight,
  kind: Kind,
  x: number,
  y: number,
  z: number,
  roof: number,
) {
  const estate = s.estate;
  if (!estate) return;
  const { stage, supply, scorchedOn, fortified } = estate;
  const { a, d, scale: k } = yardOffset(s, kind);
  const piece: Place = (shape, x0, y0, z0, w, h, l, ...rest) =>
    place(
      shape,
      x + a + x0 * k,
      y + y0 * k,
      z + d + z0 * k,
      w * k,
      h * k,
      l * k,
      ...rest,
    );
  const sides = [-1, 1];
  if (fortified) {
    for (let i = 0; i < 32; i++) {
      const angle = (Math.PI * i) / 16,
        u = Math.sin(angle),
        v = Math.cos(angle);
      if (v > 0.86) continue;
      const h = i % 4 === 0 ? 0.45 : 0.31;
      place(
        "masonry",
        x + 1.16 * u,
        y + h * 0.39,
        z + v,
        0.19,
        h * 1.22,
        0.19,
        i % 2 ? 0x937557 : 0x9e886e,
      );
      place("tower", x + 1.16 * u, y + h, z + v, 0.21, 0.052, 0.21, 0x514638);
    }
  }
  if (scorchedOn) {
    // A fan of blackened earth and a gold memorial by the road survive the fire.
    for (let i = 0; i < 9; i++) {
      const t = i * 0.48 - 1.92;
      piece(
        "stone",
        Math.sin(t) * 0.43,
        0.016,
        Math.cos(t) * 0.4,
        0.26,
        0.049,
        0.45,
        i % 2 ? 0x403332 : 0x503b30,
        t,
      );
    }
    piece("masonry", -0.43, 0.074, 0.25, 0.156, 0.18, 0.156, steel);
    piece("spire", -0.43, 0.199, 0.25, 0.18, 0.125, 0.18, 0xf6bd55);
  }
  if (
    stage !== "intact" ||
    supply !== "foreign" ||
    (!s.building && (kind === "V" || kind === "W"))
  ) {
    piece(
      "block",
      0,
      -0.012,
      0,
      0.737,
      0.134,
      0.61,
      stage === "ruins" ? char : 0x7d6953,
    );
    if (stage === "ruins") {
      for (let j = 0; j < 20; j++) {
        const t = 2.4 * j,
          r = 0.09 + 0.013 * j;
        piece(
          "stone",
          r * Math.cos(t),
          0.14 - r * 0.17,
          r * Math.sin(t),
          0.147,
          0.14,
          0.123,
          [char, 0x815f4c, 0xa59278, 0x704734][j % 4],
          t,
          t,
        );
      }
      for (const side of sides) {
        piece("hall", side * 0.306, 0.14, 0, 0.071, 0.19, 0.54, 0x715b4b);
        piece(
          "block",
          side * 0.218,
          0.254,
          -0.187,
          0.073,
          0.46,
          0.067,
          char,
          0,
          side * 0.35,
        );
        piece(
          "block",
          side * 0.064,
          0.218,
          side * 0.13,
          0.048,
          0.55,
          0.079,
          char,
          0,
          side * 1.22,
        );
        piece(
          "block",
          side * 0.064,
          0.239,
          side * 0.13,
          0.028,
          0.515,
          0.029,
          0xe85216,
          0,
          side * 1.22,
        );
      }
    } else {
      const completed = stage !== "framing";
      if (completed) {
        piece("hall", 0, 0.25, 0, 0.596, 0.414, 0.478, 0xe0bd8a);
        piece("roof", 0, 0.635, 0, 0.743, 0.39, 0.638, roof);
        piece("block", 0.185, 0.6, -0.092, 0.077, 0.33, 0.084, 0x604536);
        piece("block", 0, 0.177, 0.244, 0.127, 0.253, 0.037, 0x33231b);
        for (const side of sides)
          piece(
            "block",
            side * 0.175,
            0.268,
            0.243,
            0.079,
            0.096,
            0.033,
            0xffcb74,
          );
      } else {
        for (let i = 0; i < 4; i++) {
          const z0 = 0.23 - i * 0.154;
          for (const side of sides) {
            piece(
              "block",
              0.157 * side,
              0.598,
              z0,
              0.04,
              0.464,
              0.044,
              fresh,
              0,
              side * 0.81,
            );
          }
          piece("block", 0, 0.438, z0, 0.73, 0.04, 0.05, timber);
        }
        for (let i = 0; i < 5; i++)
          piece(
            "block",
            0,
            0.082 + i * 0.05,
            -0.222,
            0.58,
            0.043,
            0.037,
            fresh,
          );
        for (let i = 0; i < 3; i++)
          piece("block", 0, 0.355, 0.295 + i * 0.05, 0.84, 0.026, 0.046, fresh);
        for (const side of sides)
          piece(
            "block",
            side * 0.363,
            0.177,
            0.366,
            0.041,
            0.393,
            0.04,
            timber,
          );
      }
      for (const side of sides) {
        piece("block", 0, 0.431, side * 0.244, 0.686, 0.057, 0.049, timber);
        for (const j of sides)
          piece(
            "block",
            side * 0.283,
            0.247,
            j * 0.236,
            0.045,
            0.432,
            0.052,
            timber,
          );
      }
    }
  }
  if (supply === "cut") {
    // Unshipped cargo stacks up behind a crossed red barrier.
    for (const side of sides) {
      place(
        "block",
        x,
        y + 0.175,
        z + 0.827,
        0.052,
        0.72,
        0.053,
        0xb44129,
        0,
        1.19 * side,
      );
      place(
        "block",
        x + side * 0.244,
        y + 0.155,
        z + 0.86,
        0.045,
        0.34,
        0.05,
        timber,
      );
      place(
        "tower",
        x + side * 0.4,
        y + 0.128,
        z + 0.69,
        0.18,
        0.25,
        0.18,
        0xba7a38,
      );
      for (const h of [0.048, 0.202])
        place(
          "tower",
          x + side * 0.4,
          y + h,
          z + 0.69,
          0.19,
          0.031,
          0.19,
          steel,
        );
    }
  }
}

// Mines and quarries have separate skyline and ground details at riding height.
export function extractionSite(
  place: Place,
  kind: "G" | "O" | "S",
  x: number,
  y: number,
  z: number,
) {
  const p: Place = (shape, a, h, d, ...args) =>
    place(shape, x + a, y + h, z + d, ...args);
  const quarry = kind === "S",
    gold = kind === "G";
  const ore = gold ? 0xe4ac42 : 0xad5940;
  const facade = quarry ? 0xb7aa8a : gold ? 0x796353 : 0x5b5860;
  p("tower", 0, -0.05, 0, 1.96, 0.12, 1.82, 0x64503b);
  for (let i = 0; i < 13; i++) {
    const a = 0.67 + i * 0.41;
    const h =
      0.29 + 0.69 * Math.sin((i * Math.PI) / 12) + 0.13 * Math.sin(i * 3.54);
    const u = 0.59 * Math.sin(a),
      v = 0.52 * Math.cos(a);
    if (quarry) {
      for (let j = 0; j < h * 4; j++)
        p(
          "hall",
          u,
          0.094 + j * 0.193,
          v,
          0.4 - j * 0.034,
          0.19,
          0.34,
          facade,
          Math.round(a * 2) / 2,
        );
    } else {
      p(
        "stone",
        u,
        h * 0.32,
        v,
        0.59,
        h * 1.12,
        0.62,
        facade,
        a,
        Math.sin(i * 1.72) * 0.43,
      );
      p(
        "stone",
        u * 1.29,
        h * 0.14,
        v * 1.32,
        0.328,
        h * 0.56,
        0.44,
        i % 2 ? 0x685846 : 0x695f57,
        a,
        0.3,
      );
      if (i % 2)
        p(
          "stone",
          u * 0.9,
          h * 0.728,
          v * 0.71,
          0.199,
          0.14,
          0.091,
          ore,
          a,
          -0.8,
        );
    }
  }
  if (!quarry) {
    p("block", 0, 0.21, 0.38, 0.536, 0.452, 0.143, 0x190f0c);
    for (const side of [-1, 1]) {
      for (const depth of [0.48, 0.637]) {
        p(
          "block",
          side * 0.268,
          0.226,
          depth,
          0.076,
          0.476,
          0.082,
          timber,
          0,
          side * 0.059,
        );
        p(
          "block",
          side * 0.19,
          0.347,
          depth,
          0.049,
          0.237,
          0.056,
          fresh,
          0,
          side * 0.8,
        );
        for (const h of [0.095, 0.368])
          p("block", side * 0.268, h, depth, 0.086, 0.04, 0.093, steel);
      }
      p("tower", side * 0.34, 0.334, 0.61, 0.075, 0.118, 0.075, 0xffbc41);
      p("spire", side * 0.34, 0.424, 0.61, 0.122, 0.079, 0.122, steel);
      p("block", side * 0.088, 0.057, 0.777, 0.017, 0.022, 0.716, steel);
    }
    for (let j = 0; j < 7; j++) {
      p("block", 0, 0.036, 0.542 + j * 0.089, 0.329, 0.022, 0.044, 0x5a3926);
      p(
        "block",
        0,
        0.494,
        0.254 + j * 0.07,
        0.754,
        0.066,
        0.065,
        j % 2 ? 0x8c5832 : timber,
      );
    }
    p("block", 0, 0.455, 0.642, 0.801, 0.083, 0.088, 0x9b683c);
    p("block", 0, 0.475, 0.694, 0.115, 0.121, 0.018, steel, 0, Math.PI / 4);
    p("stone", 0, 0.478, 0.721, 0.082, 0.075, 0.062, ore);
    // Loaded wagon at the mouth, with the rails visible underneath.
    p("block", 0, 0.153, 0.802, 0.218, 0.111, 0.228, timber);
    for (const side of [-1, 1]) {
      p("block", side * 0.113, 0.17, 0.802, 0.022, 0.12, 0.245, steel);
      for (const j of [-1, 1])
        p(
          "tower",
          side * 0.106,
          0.089,
          0.802 + j * 0.071,
          0.071,
          0.037,
          0.071,
          steel,
          0,
          Math.PI / 2,
        );
    }
    for (let i = 0; i < 8; i++)
      p(
        "stone",
        0.072 * Math.sin(i * 2.39),
        0.229 + 0.02 * Math.sin(i),
        0.802 + 0.068 * Math.cos(i * 2.39),
        0.087,
        0.073,
        0.089,
        ore,
        i,
      );
  } else {
    for (let i = 0; i < 6; i++)
      p(
        "hall",
        0.26 + (i % 2) * 0.26,
        0.069 + Math.floor(i / 2) * 0.128,
        0.54,
        0.251,
        0.124,
        0.245,
        0xd4c29f,
      );
  }
  // Counterweighted lifting arm with a hanging chain and cradle.
  const dx = quarry ? 0.31 : 0.47,
    top = gold ? 1.27 : 1.04;
  p("block", dx, top / 2, -0.126, 0.078, top, 0.082, timber);
  p("block", dx - 0.321, top, -0.126, 1.084, 0.062, 0.066, 0x955933);
  p(
    "block",
    dx - 0.159,
    top - 0.177,
    -0.126,
    0.042,
    0.475,
    0.057,
    fresh,
    0,
    0.79,
  );
  p("hall", dx + 0.153, top - 0.092, -0.126, 0.132, 0.154, 0.134, 0x81796a);
  p(
    "tower",
    dx - 0.739,
    top,
    -0.126,
    0.133,
    0.074,
    0.133,
    steel,
    Math.PI / 2,
    Math.PI / 2,
  );
  p("tower", dx - 0.803, top - 0.194, -0.126, 0.016, 0.388, 0.016, steel);
  p(
    "hall",
    dx - 0.803,
    top - 0.432,
    -0.126,
    0.174,
    0.114,
    0.124,
    quarry ? 0xcebc9c : timber,
  );
}
