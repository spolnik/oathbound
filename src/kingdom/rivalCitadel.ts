import type { pieces } from "./valleyArt";

type Place = ReturnType<typeof pieces>["place"];
type Shape = Parameters<Place>[0];
const iron = 0x241e24,
  wood = 0x552c1d;
const sides = [-1, 1];

// The outer wall belongs to the siege, so keep its damaged corner
// separate from the palace and its approach. No private rival state is
// used for the skyline of a remembered capital.
const palettes = [
  {
    stone: 0xc2aa89,
    roof: 0x79222a,
    trim: 0xffc15c,
    foot: 0x594541,
    light: 0xffb042,
  },
  {
    stone: 0x574e60,
    roof: 0x211c33,
    trim: 0xb39c86,
    foot: 0x302635,
    light: 0x65efad,
  },
  {
    stone: 0xb5cddd,
    roof: 0x315c95,
    trim: 0xedfaff,
    foot: 0x3c516f,
    light: 0x63eaff,
  },
  {
    stone: 0xe9d9a8,
    roof: 0x06746b,
    trim: 0xffc958,
    foot: 0x5c4336,
    light: 0xffd268,
  },
  {
    stone: 0x856149,
    roof: 0x254751,
    trim: 0xffad39,
    foot: 0x392d2c,
    light: 0xff7c18,
  },
  {
    stone: 0x514344,
    roof: 0x972918,
    trim: 0xce7742,
    foot: 0x291e23,
    light: 0xff5014,
  },
];

export function rivalCitadel(
  place: Place,
  chapter: number,
  x: number,
  y: number,
  z: number,
  banner: number,
  breach: boolean,
) {
  const { stone, roof, trim, foot, light } = palettes[chapter] ?? palettes[0];
  const ice = chapter === 2,
    elven = chapter === 3,
    forge = chapter === 4,
    ash = chapter === 5;
  function put(
    shape: Shape,
    a: number,
    h: number,
    b: number,
    w: number,
    t: number,
    d: number,
    tint: number,
    yaw = 0,
    tilt = 0,
  ) {
    place(shape, x + a, y + h, z + b, w, t, d, tint, yaw, tilt);
  }

  // Set a recessed light inside each stone jamb. Rotate the jamb with
  // the window even on the unseen side of a round tower.
  function lancet(
    a: number,
    h: number,
    b: number,
    w: number,
    t: number,
    yaw = 0,
  ) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    put("block", a, h, b, w * 1.52, t * 1.23, 0.038, iron, yaw);
    put("pane", a + 0.021 * dx, h, b + 0.021 * dz, w, t, 0.014, light, yaw);
    put("block", a, h - t * 0.63, b, w * 1.95, 0.023, 0.058, trim, yaw);
  }
  function pinnacle(a: number, b: number, h: number, w: number, rise: number) {
    put("masonry", a, h * 0.5, b, w, h, w, stone);
    for (const k of [0.19, h * 0.61, h - 0.055, h + 0.05])
      put(
        "tower",
        a,
        k,
        b,
        w * 1.15,
        0.064,
        w * 1.15,
        k === h + 0.05 ? trim : foot,
      );
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      lancet(
        a + Math.sin(angle) * w * 0.51,
        h * 0.79,
        b + Math.cos(angle) * w * 0.51,
        w * 0.155,
        h * 0.18,
        angle,
      );
    }
    put("spire", a, h + 0.075 + rise * 0.5, b, w * 1.52, rise, w * 1.52, roof);
    if (elven || ice) {
      put(
        "spire",
        a,
        h + 0.085 + rise * 0.21,
        b,
        w * 1.72,
        rise * 0.46,
        w * 1.72,
        elven ? 0x064439 : 0x234576,
      );
      put("tower", a, h + 0.09, b, w * 1.74, 0.026, w * 1.74, trim);
      put("tower", a, h + rise * 0.36, b, w * 1.14, 0.033, w * 1.14, trim);
    }
    put("stone", a, h + 0.062 + rise, b, 0.078, 0.099, 0.078, trim);
    put("spire", a, h + 0.125 + rise, b, 0.038, 0.19, 0.038, trim);
  }
  function hall(a: number, b: number, w: number, d: number, h: number) {
    put("hall", a, h * 0.5, b, w, h, d, stone);
    for (const k of [0.2, h - 0.12, h])
      put("block", a, k, b, w + 0.11, 0.099, d + 0.11, foot);
    put("block", a, h - 0.06, b, w + 0.13, 0.023, d + 0.13, trim);
    for (const s of sides) {
      for (const i of [-1, 0, 1]) {
        lancet(
          a + s * w * 0.5,
          h - 0.36,
          b + i * d * 0.26,
          0.069,
          0.235,
          Math.PI * 0.5 * s,
        );
        lancet(
          a + i * w * 0.26,
          h - 0.36,
          b + s * d * 0.5,
          0.069,
          0.235,
          s < 0 ? Math.PI : 0,
        );
      }
    }
  }
  // An inset portcullis and a drawbridge connect to the actual road.
  put("hall", 0, 0.016, 0, 2.7, 0.26, 2.58, foot);
  put("hall", 0, 0.154, 0, 2.48, 0.028, 2.36, stone);
  put("hall", 0, 0.185, 0, 1.98, 0.14, 1.8, foot);
  for (let i = 0; i < 9; i++)
    put(
      "block",
      0,
      0.245 - 0.024 * i,
      0.91 + 0.144 * i,
      0.63,
      0.094,
      0.145,
      i < 4 ? stone : wood,
    );
  for (const s of sides) {
    put("hall", s * 0.344, 0.392, 1.23, 0.213, 0.77, 0.39, stone);
    put("block", s * 0.344, 0.755, 1.23, 0.25, 0.072, 0.428, trim);
    put(
      "block",
      s * 0.315,
      0.159,
      1.795,
      0.771,
      0.061,
      0.053,
      iron,
      Math.PI * 0.5,
      0.165,
    );
    put("tower", s * 0.326, 0.472, 1.493, 0.043, 0.245, 0.043, iron);
    put("spire", s * 0.326, 0.645, 1.493, 0.097, 0.18, 0.097, trim);
    put("pane", s * 0.326, 0.606, 1.52, 0.055, 0.119, 0.052, light);
  }
  // A rear guardhouse closes the gap between the two stretches of wall.
  put("hall", 0, 0.471, -1.209, 0.8, 0.766, 0.409, stone);
  put("block", 0, 0.863, -1.209, 0.87, 0.061, 0.485, trim);
  put("roof", 0, 1.064, -1.209, 1.056, 0.377, 0.622, roof);
  for (const k of [-1, 0, 1])
    lancet(k * 0.192, 0.595, -1.416, 0.081, 0.217, Math.PI);
  put("block", 0, 0.373, 1.19, 0.48, 0.54, 0.11, iron);
  for (let i = -3; i <= 3; i++)
    put("block", i * 0.06, 0.378, 1.258, 0.043, 0.491, 0.032, wood);
  for (const h of [0.26, 0.48])
    put("block", 0, h, 1.279, 0.455, 0.032, 0.036, trim);
  for (let i = 0; i <= 8; i++) {
    const angle = ((i - 4) * Math.PI) / 9;
    put(
      "block",
      Math.sin(angle) * 0.248,
      0.537 + Math.cos(angle) * 0.215,
      1.324,
      0.092,
      0.102,
      0.19,
      stone,
      0,
      -angle,
    );
  }
  put("hall", 0, 0.825, 1.23, 0.975, 0.123, 0.425, foot);
  put("roof", 0, 1.06, 1.23, 1.084, 0.34, 0.54, roof);
  put("block", 0, 0.816, 1.462, 0.151, 0.151, 0.043, trim, 0, Math.PI / 4);
  put("pane", 0, 0.816, 1.488, 0.08, 0.08, 0.012, light, 0, Math.PI / 4);

  for (const s of sides) {
    for (const t of sides) {
      if (s > 0 && t > 0 && breach) continue;
      const a = s * 1.27,
        b = t * 1.23;
      put("hall", s * 0.825, 0.4, b, 0.903, 0.46, 0.184, stone);
      put("hall", a, 0.392, t * 0.56, 0.19, 0.47, 1.255, stone);
      put("block", s * 0.825, 0.632, b, 0.91, 0.055, 0.225, foot);
      put("block", a, 0.627, t * 0.553, 0.222, 0.056, 1.23, foot);
      for (let i = 0; i < 5; i++) {
        put(
          "block",
          s * (0.437 + 0.18 * i),
          0.706,
          b,
          0.098,
          0.128,
          0.203,
          stone,
        );
        put(
          "block",
          a,
          0.703,
          t * (0.075 + 0.24 * i),
          0.197,
          0.132,
          0.122,
          stone,
        );
      }
      if (forge || ash) {
        put("hall", a, 0.405, b, 0.432, 0.87, 0.432, foot);
        put("block", a, 0.84, b, 0.49, 0.136, 0.49, trim);
        put("roof", a, 1.04, b, 0.502, 0.336, 0.502, roof);
        lancet(a, 0.52, b + t * 0.216, 0.095, 0.257, t < 0 ? Math.PI : 0);
        lancet(a + s * 0.216, 0.52, b, 0.095, 0.257, (s * Math.PI) / 2);
        if (ash)
          put("spire", a, 1.32, b, 0.145, 0.49, 0.145, 0xe6c498, 0, -s * 0.28);
      } else pinnacle(a, b, 0.72, 0.35, ice ? 0.622 : 0.347);
    }
    if (s > 0 && breach) continue;
    put("block", s * 0.704, 0.435, 1.35, 0.163, 0.35, 0.035, banner);
    put(
      "block",
      s * 0.704,
      0.484,
      1.376,
      0.064,
      0.064,
      0.022,
      trim,
      0,
      Math.PI / 4,
    );
  }

  if (chapter === 0) {
    // Highcastle, four pepperpots around a royal banner.
    hall(0, -0.17, 1.23, 1.07, 1.92);
    put("roof", 0, 2.23, -0.17, 1.46, 0.653, 1.28, roof);
    for (const s of sides)
      for (const t of sides)
        pinnacle(
          s * 0.59,
          t * 0.5 - 0.17,
          t < 0 ? 2.16 : 1.75,
          0.373,
          t < 0 ? 0.69 : 0.52,
        );
    put("block", 0, 1.007, 0.404, 0.37, 1.04, 0.042, banner);
    put("block", 0, 1.046, 0.431, 0.071, 0.552, 0.027, trim);
    put("block", 0, 1.134, 0.431, 0.29, 0.066, 0.029, trim);
    put("tower", 0, 2.69, -0.17, 0.029, 0.54, 0.029, trim);
    put("block", 0.223, 2.84, -0.17, 0.459, 0.209, 0.029, banner);
  } else if (chapter === 1) {
    // Briar Hold, a ring of crooked thorns around the bell tower.
    pinnacle(0, -0.31, 1.95, 0.84, 1.04);
    for (const s of sides) {
      pinnacle(0.672 * s, -0.57, 1.42, 0.37, 0.871);
      for (let i = 0; i < 3; i++) {
        const a = s * (0.57 + i * 0.184);
        put(
          "spire",
          a,
          0.93,
          0.35 - i * 0.2,
          0.361,
          1.688 + i * 0.292,
          0.53,
          foot,
          0,
          -s * 0.17,
        );
        put(
          "spire",
          a + s * 0.093,
          1.646 + i * 0.163,
          0.35 - i * 0.2,
          0.139,
          0.649,
          0.231,
          trim,
          0,
          s * 0.47,
        );
      }
    }
    hall(0, 0.307, 0.779, 0.599, 1.41);
    put("roof", 0, 1.686, 0.307, 0.989, 0.536, 0.833, roof);
  } else if (ice) {
    // Winter Throne, ice needles and snow ledges above the pass.
    pinnacle(0, -0.41, 1.78, 0.759, 1.201);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        put(
          "spire",
          s * (0.33 + 0.271 * i),
          1.147,
          -0.74 + 0.117 * i,
          0.425,
          2.879 - i * 0.32,
          0.448,
          0x68bbd8,
          0,
          -s * (0.11 + i * 0.079),
        );
        put(
          "spire",
          s * (0.33 + 0.271 * i),
          1.253,
          -0.7 + 0.117 * i,
          0.198,
          2.512 - i * 0.31,
          0.273,
          trim,
          0,
          -s * (0.11 + i * 0.079),
        );
      }
      pinnacle(s * 0.598, 0.279, 1.259, 0.436, 0.901);
    }
    hall(0, 0.112, 0.87, 0.59, 1.38);
    put("roof", 0, 1.683, 0.112, 1.006, 0.537, 0.846, trim);
  } else if (elven) {
    // Lethwyn, a gold solar arch linking two green-roofed galleries.
    put("masonry", 0, 0.28, 0.285, 0.655, 0.079, 0.655, stone);
    put("tower", 0, 0.336, 0.285, 0.54, 0.07, 0.54, trim);
    put("tower", 0, 0.378, 0.285, 0.46, 0.046, 0.46, 0x088e82);
    put("stone", 0, 0.555, 0.285, 0.162, 0.363, 0.162, trim);
    pinnacle(0, -0.52, 1.826, 0.592, 1.06);
    for (const s of sides) {
      pinnacle(0.809 * s, -0.317, 1.601, 0.373, 0.799);
      pinnacle(0.611 * s, 0.459, 1.077, 0.341, 0.607);
      put("hall", s * 0.639, 0.572, 0.045, 0.303, 0.813, 0.974, stone);
      put("roof", s * 0.639, 1.095, 0.045, 0.453, 0.374, 1.073, roof);
    }
    for (let i = -9; i <= 9; i++) {
      const a = (i * Math.PI) / 19;
      put(
        "block",
        Math.sin(a) * 0.663,
        1.057 + Math.cos(a) * 0.854,
        0.183,
        0.141,
        0.082,
        0.14,
        trim,
        0,
        -Math.atan2(0.854 * Math.sin(a), 0.663 * Math.cos(a)),
      );
      if (i % 3 === 0)
        put(
          "spire",
          Math.sin(a) * 0.663,
          1.194 + Math.cos(a) * 0.854,
          0.183,
          0.069,
          0.336,
          0.069,
          trim,
        );
    }
  } else if (forge) {
    // Durgrim's stepped copper roofs and twin furnace stacks.
    for (let i = 0; i < 3; i++) {
      const h = 1.08 + i * 0.54,
        w = 1.682 - i * 0.395;
      hall(0, -0.188, w, w * 0.79, h);
      put("roof", 0, h + 0.205, -0.188, w + 0.22, 0.395, w * 0.79 + 0.21, roof);
    }
    for (const s of sides) {
      for (const t of sides) {
        put("hall", s * 0.878, 0.891, t * 0.59, 0.25, 1.78, 0.29, foot);
        for (const h of [0.973, 1.448, 1.784])
          put("block", s * 0.878, h, t * 0.59, 0.331, 0.068, 0.376, trim);
        put("pane", s * 0.878, 1.628, t * 0.59, 0.184, 0.259, 0.313, light);
      }
    }
    put(
      "block",
      0,
      2.512,
      -0.188,
      0.388,
      0.369,
      0.288,
      trim,
      0,
      Math.PI * 0.25,
    );
    put(
      "block",
      0,
      2.514,
      -0.035,
      0.199,
      0.193,
      0.037,
      foot,
      0,
      Math.PI * 0.25,
    );
  } else {
    // The Basalt Citadel, iron teeth and the two tusks of the war hall.
    hall(0, -0.27, 1.172, 1.02, 1.334);
    put("roof", 0, 1.635, -0.27, 1.586, 0.694, 1.383, roof);
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const h = 1.169 + i * 0.221;
        put(
          "spire",
          s * (0.492 + i * 0.142),
          h * 0.621,
          -0.344,
          0.413,
          h * 1.675,
          0.638,
          foot,
          0,
          -s * 0.241,
        );
        put(
          "spire",
          s * (0.492 + i * 0.142),
          h * 0.721,
          -0.29,
          0.21,
          h * 1.417,
          0.63,
          roof,
          0,
          -s * 0.241,
        );
      }
      put(
        "spire",
        s * 0.598,
        1.107,
        0.546,
        0.394,
        1.74,
        0.472,
        0xf2cda1,
        0,
        s * 0.355,
      );
      put(
        "spire",
        s * 0.872,
        1.486,
        0.37,
        0.174,
        1.92,
        0.221,
        iron,
        0,
        -s * 0.12,
      );
    }
    put("tower", 0, 2.147, -0.27, 0.064, 1.085, 0.064, iron);
    put("block", 0.353, 2.417, -0.27, 0.694, 0.377, 0.059, banner);
    put(
      "block",
      0.329,
      2.417,
      -0.231,
      0.149,
      0.153,
      0.025,
      trim,
      0,
      Math.PI / 4,
    );
  }
}
