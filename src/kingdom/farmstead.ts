import type { pieces } from "./valleyArt";
type Place = ReturnType<typeof pieces>["place"];

// Each province favours a local craft. Smaller workshops and houses
// share the terrain's existing instance batches, including their roofs.
const districts = [
  ["croft", "barn", "granary", "market", "dovecote"],
  ["granary", "croft", "kiln", "press", "dovecote"],
  ["lodge", "barn", "granary", "press", "market"],
  ["loft", "granary", "croft", "dovecote", "market"],
  ["kiln", "lodge", "barn", "market", "press"],
  ["barn", "kiln", "loft", "press", "market"],
] as const;
const plaster = [0xe8c692, 0xa39b81, 0xae7249, 0xc0c895, 0xbd9671, 0xc37948];
const accents = [0x365985, 0x563453, 0x384657, 0x25736c, 0x994629, 0x8d2521];

export function farmstead(
  place: Place,
  chapter: number,
  lot: number,
  roof: number,
  snow: boolean,
) {
  const district = districts[chapter];
  const type = district[lot % district.length];
  const wood = 0x5d331c,
    slate = 0x68594d,
    lime = plaster[chapter],
    shade = 0x321f19,
    trim = accents[chapter],
    straw = snow ? 0xbccad4 : 0xd19b49,
    lamp = 0xffc15c;
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: number,
    tilt = 0,
  ) => place("block", x, y, z, w, h, l, c, 0, tilt);
  const chimney = (x: number, z: number, top: number, w: number) => {
    block(x, top * 0.5, z, w, top, w, slate);
    block(x, top, z, w * 1.25, 0.056, w * 1.25, wood);
    block(x, top + 0.033, z, w * 0.73, 0.015, w * 0.73, shade);
  };
  if (type === "market") {
    // Open sides, coloured canvas running over the ridge and a produce stall.
    const linen = snow ? 0xf2f2ed : 0xfce6b6;
    block(0, 0.016, 0, 0.684, 0.137, 0.493, slate);
    for (const s of [-1, 1]) {
      block(0.27 * s, 0.305, 0, 0.034, 0.446, 0.046, wood);
      for (const side of [-1, 1])
        block(0.27 * s, 0.206, side * 0.21, 0.036, 0.376, 0.036, wood);
      for (let i = -2; i <= 2; i++) {
        const fabric = i % 2 ? linen : trim;
        place(
          "block",
          i * 0.145,
          0.44,
          0.154 * s,
          0.366,
          0.032,
          0.145,
          fabric,
          Math.PI / 2,
          0.55 * s,
        );
        block(i * 0.145, 0.31, 0.307 * s, 0.145, 0.081, 0.024, fabric);
      }
    }
    block(0, 0.544, 0, 0.824, 0.04, 0.043, wood);
    block(0, 0.132, 0.182, 0.524, 0.122, 0.138, wood);
    for (let i = 0; i < 3; i++)
      block(
        (i - 1) * 0.162,
        0.198,
        0.177,
        0.143,
        0.056,
        0.105,
        [0xca5527, 0xf6b33a, 0x93af41][i],
      );
    return;
  }
  if (type === "dovecote") {
    // Limewashed square tower, projecting landing boards and a steep tiled cap.
    block(0, 0.055, 0, 0.473, 0.216, 0.473, slate);
    block(0, 0.382, 0, 0.405, 0.517, 0.405, 0xe3c691);
    block(0, 0.396, 0, 0.527, 0.049, 0.527, wood);
    block(0, 0.643, 0, 0.49, 0.061, 0.49, wood);
    for (const s of [-1, 1]) {
      block(0, 0.221, 0.201 * s, 0.128, 0.263, 0.021, wood);
      for (const i of [-1, 0, 1]) {
        block(0.204 * s, 0.496, i * 0.11, 0.02, 0.092, 0.057, shade);
        block(i * 0.11, 0.496, 0.204 * s, 0.057, 0.092, 0.02, shade);
      }
    }
    place("spire", 0, 0.878, 0, 0.749, 0.436, 0.749, roof);
    place("tower", 0, 1.083, 0, 0.055, 0.174, 0.055, wood);
    block(0.071, 1.135, 0, 0.157, 0.074, 0.02, trim);
    return;
  }
  if (type === "press") {
    // Wine press under a timber lean-to. Round vats stand clear of the doorway.
    block(0, 0.038, 0, 0.677, 0.171, 0.457, slate);
    block(-0.219, 0.28, 0, 0.205, 0.5, 0.428, wood);
    for (const side of [-1, 1]) {
      block(0.272, 0.225, side * 0.193, 0.052, 0.42, 0.05, wood);
      block(0, 0.485, side * 0.193, 0.67, 0.06, 0.049, wood, -0.34);
    }
    block(0, 0.536, 0, 0.814, 0.064, 0.61, roof, -0.34);
    block(-0.32, 0.662, 0, 0.051, 0.056, 0.623, trim);
    block(0.088, 0.376, 0.105, 0.043, 0.188, 0.043, shade);
    block(0.088, 0.336, 0.105, 0.24, 0.036, 0.036, wood);
    for (const x of [-0.203, 0.088]) {
      const z = x < 0 ? 0.332 : 0.105;
      place("tower", x, 0.152, z, 0.218, 0.287, 0.218, 0xb36a33);
      for (const h of [0.11, 0.251])
        place("tower", x, h, z, 0.23, 0.034, 0.23, shade);
      place("tower", x, 0.301, z, 0.179, 0.012, 0.179, 0x5d1b32);
    }
    return;
  }
  if (type === "granary" || type === "loft") {
    const tall = type === "loft",
      h = tall ? 0.63 : 0.45;
    // Raised grain store or tiered leaf roofs, with a far-side drying shed.
    place("tower", 0, h * 0.45, 0, 0.53, h * 1.16, 0.53, lime);
    place("tower", 0, 0.088, 0, 0.555, 0.077, 0.555, slate);
    place("tower", 0, h - 0.039, 0, 0.56, 0.082, 0.56, wood);
    place("spire", 0, h + 0.147, 0, 0.76, 0.327, 0.76, tall ? roof : straw);
    for (const s of [-1, 1]) {
      block(0.264 * s, h * 0.61, 0, 0.023, 0.124, 0.068, shade);
      block(0, h * 0.56, -s * 0.261, 0.092, 0.13, 0.025, trim);
    }
    block(0, 0.141, 0.266, 0.143, 0.286, 0.037, wood);
    block(0, 0.297, 0.31, 0.217, 0.04, 0.16, trim);
    if (tall) {
      place("tower", 0, h + 0.244, 0, 0.29, 0.221, 0.29, lime);
      place("spire", 0, h + 0.47, 0, 0.466, 0.406, 0.466, roof);
      place("spire", 0, h + 0.658, 0, 0.092, 0.203, 0.092, 0xecc471);
      place("tower", 0, h + 0.315, 0, 0.32, 0.053, 0.32, trim);
    } else {
      place("tower", 0, h + 0.293, 0, 0.16, 0.152, 0.16, shade);
      place("spire", 0, h + 0.399, 0, 0.28, 0.15, 0.28, roof);
    }
    block(0.243, 0.096, -0.164, 0.266, 0.301, 0.277, wood);
    block(0.255, 0.285, -0.168, 0.363, 0.063, 0.366, roof, -0.36);
    return;
  }
  if (type === "kiln") {
    // Battered stone stack with copper bands, a bank of coals and a low smithy.
    block(-0.063, 0.118, 0, 0.548, 0.366, 0.46, slate);
    block(-0.126, 0.367, 0, 0.546, 0.111, 0.584, roof, 0.32);
    block(-0.28, 0.302, 0, 0.097, 0.097, 0.592, wood);
    block(-0.086, 0.125, 0.23, 0.157, 0.257, 0.034, shade);
    for (const s of [-1, 1]) {
      block(-0.135, 0.19, 0.228 * s, 0.327, 0.068, 0.036, wood);
      block(-0.258, 0.19, 0.249 * s, 0.057, 0.046, 0.026, lamp);
    }
    place("tower", 0.227, 0.25, 0, 0.334, 0.617, 0.334, 0x846551);
    place("spire", 0.227, 0.737, 0, 0.39, 0.538, 0.39, 0x745244);
    place("tower", 0.227, 0.69, 0, 0.226, 0.399, 0.226, slate);
    for (const y of [0.404, 0.565, 0.85]) {
      const w = y === 0.404 ? 0.362 : y === 0.565 ? 0.305 : 0.265;
      place("tower", 0.227, y, 0, w, 0.06, w, 0xc38442);
    }
    place("tower", 0.227, 0.895, 0, 0.155, 0.019, 0.155, shade);
    block(0.227, 0.115, 0.156, 0.186, 0.208, 0.032, shade);
    block(0.227, 0.082, 0.175, 0.133, 0.085, 0.029, 0xfb7118);
    return;
  }
  const lodge = type === "lodge",
    barn = type === "barn";
  const height = barn ? 0.438 : lodge ? 0.198 : 0.337;
  const pitch = lodge ? 1.008 : barn ? 0.57 : 0.766;
  const rise = Math.tan(pitch) * 0.27,
    ridge = height + rise;
  // The roof extends across the lane-facing wall. The diagonal infill
  // square closes the end gables without a separate mesh or material.
  block(
    0,
    height * 0.5 - 0.045,
    0,
    0.632,
    height + 0.09,
    0.454,
    barn ? 0x9a5029 : lime,
  );
  block(0, 0.042, 0, 0.65, 0.107, 0.476, slate);
  const infill = Math.min(0.31, rise * Math.SQRT2);
  place(
    "block",
    0,
    height,
    0,
    infill,
    infill,
    0.613,
    lodge ? wood : lime,
    Math.PI / 2,
    Math.PI / 4,
  );
  if (lodge) {
    block(0, height + 0.156, 0, 0.616, 0.192, 0.232, wood);
    block(0, height + 0.288, 0, 0.614, 0.098, 0.127, wood);
  }
  const covering = barn && lot % 2 === 1 ? straw : roof;
  for (const s of [-1, 1]) {
    place(
      "block",
      0,
      height + rise * 0.5,
      0.135 * s,
      0.29 / Math.cos(pitch),
      0.06,
      0.762,
      covering,
      Math.PI / 2,
      pitch * s,
    );
    block(0.314 * s, height * 0.53, 0, 0.039, 0.135, 0.112, shade);
    block(0.328 * s, height * 0.53, 0, 0.022, 0.089, 0.073, lamp);
    block(0, height - 0.023, 0.234 * s, 0.66, 0.051, 0.035, wood);
    for (const k of [-1, 1])
      block(s * 0.278, height * 0.5, 0.23 * k, 0.045, height, 0.042, wood);
    if (lodge) {
      // Projecting crossed rafters at each end.
      for (const k of [-1, 1])
        place(
          "block",
          k * 0.323,
          height + rise * 0.56,
          0.116 * s,
          0.68,
          0.054,
          0.045,
          wood,
          Math.PI / 2,
          pitch * s,
        );
    } else {
      block(0.169 * s, height * 0.54, -0.234, 0.102, 0.127, 0.029, trim);
      block(0.169 * s, height * 0.54, -0.25, 0.046, 0.079, 0.016, lamp);
    }
  }
  block(0, ridge + 0.013, 0, 0.815, 0.052, 0.061, wood);
  block(0, 0.131, 0.236, barn ? 0.335 : 0.14, 0.268, 0.035, shade);
  if (barn) {
    block(0, 0.298, 0.276, 0.418, 0.049, 0.166, straw);
    block(0, 0.136, 0.256, 0.023, 0.27, 0.03, wood);
    for (const s of [-1, 1])
      block(s * 0.088, 0.132, 0.264, 0.028, 0.282, 0.025, 0xb47c48, -s * 0.54);
    place("tower", -0.162, ridge + 0.048, 0, 0.155, 0.166, 0.155, shade);
    place("spire", -0.162, ridge + 0.185, 0, 0.268, 0.157, 0.268, trim);
  } else {
    chimney(0.221, -0.093, ridge + 0.145, lodge ? 0.118 : 0.09);
    block(-0.175, 0.166, 0.233, 0.084, 0.093, 0.027, lamp);
    if (!lodge) {
      block(-0.099, ridge - 0.112, 0.115, 0.157, 0.166, 0.21, lime);
      block(-0.099, ridge - 0.018, 0.121, 0.215, 0.043, 0.249, trim);
      block(-0.099, ridge - 0.104, 0.225, 0.083, 0.086, 0.016, shade);
    }
  }
}
