import * as T from "three";
import { joint, Forge } from "./forge";
import { gait } from "../kingdom/canter";

// The standard on the map and its mounted escort in battle share the
// stirrups, cloth and two-link leg rig. The mount faces local +Z.
function forgeMount(rival: boolean, lancer: boolean) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.18,
    roughness: 0.48,
    side: T.DoubleSide,
  });
  const root = new T.Group(),
    body = joint(root, 0, 0, 0);
  const hide = rival ? 0x412c2a : 0xb8a491,
    dark = rival ? 0x140f17 : 0x42312c,
    leather = 0x472017;
  const cloth = rival ? 0xa61821 : 0x174895,
    bright = rival ? 0xee3721 : 0x2d83dc;
  const steel = rival ? 0x514b58 : 0x657481,
    silver = rival ? 0xa99e95 : 0xc5cbd2,
    gold = 0xe7ae52,
    shadow = 0x211920;
  const f = new Forge();

  // A chain of elliptical cross-sections along the spine of each volume.
  // Each row gives height, forward distance, half-width and sagittal radius.
  function loft(
    color: number,
    rows: [number, number, number, number][],
    x = 0,
    segments = 12,
  ) {
    const positions: number[] = [],
      indices: number[] = [];
    rows.forEach(([y, z, w, h], j) => {
      const prev = rows[Math.max(0, j - 1)],
        next = rows[Math.min(rows.length - 1, j + 1)];
      const a = Math.atan2(next[0] - prev[0], next[1] - prev[1]);
      for (let i = 0; i < segments; i++) {
        const angle = (i * 2 * Math.PI) / segments,
          r = Math.sin(angle) * h;
        positions.push(
          x + w * Math.cos(angle),
          y + r * Math.cos(a),
          z - r * Math.sin(a),
        );
        const l = j * segments + i,
          m = j * segments + ((i + 1) % segments);
        if (j) indices.push(l - segments, m - segments, l, l, m - segments, m);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    f.add(g, color, 0, 0, 0);
  }
  function piping(c: number, r: number, ...path: number[][]) {
    for (let i = 1; i < path.length; i++) f.rod(c, path[i - 1], path[i], r);
  }
  loft(hide, [
    [1.11, -1, 0.002, 0.001],
    [1.08, -0.94, 0.18, 0.19],
    [1.08, -0.8, 0.31, 0.33],
    [1.08, -0.62, 0.354, 0.39],
    [1.1, -0.38, 0.312, 0.324],
    [1.06, -0.12, 0.331, 0.35],
    [1.06, 0.22, 0.346, 0.393],
    [1.08, 0.46, 0.34, 0.422],
    [1.11, 0.65, 0.288, 0.339],
    [1.13, 0.8, 0.16, 0.22],
    [1.15, 0.84, 0.005, 0.005],
  ]);
  // The cantle and saddle blanket sit above the steel-edged flanchards.
  f.orb(leather, 0, 1.39, -0.08, 0.364, 0.13, 0.43);
  f.plate(leather, 0, 1.48, -0.369, 0.26, 0.282, 0.15, 0.38, -0.34);
  f.plate(gold, 0, 1.55, -0.39, 0.26, 0.26, 0.022, 0.38, -0.34);
  for (const s of [-1, 1]) {
    loft(
      cloth,
      [
        [1.409, -0.53, 0.014, 0.14],
        [1.28, -0.512, 0.062, 0.36],
        [1.08, -0.495, 0.07, 0.421],
        [0.89, -0.486, 0.065, 0.388],
        [0.67, -0.485, 0.045, 0.29],
        [0.59, -0.518, 0.033, 0.071],
        [0.575, -0.52, 0.001, 0.001],
      ],
      s * 0.3,
    );
    const edging = [
      [0.356, 1.27, -0.78],
      [0.362, 1, -0.883],
      [0.35, 0.692, -0.765],
      [0.346, 0.593, -0.519],
      [0.353, 0.707, -0.246],
      [0.377, 1.1, -0.118],
    ];
    piping(gold, 0.016, ...edging.map(([x, y, z]) => [s * x, y, z]));
    piping(
      bright,
      0.023,
      ...edging.map(([x, y, z]) => [s * (x + 0.004), y + 0.043, z * 0.956]),
    );
    f.rod(
      leather,
      [s * 0.318, 1.369, -0.34],
      [s * 0.373, 0.819, -0.299],
      0.037,
    );
    f.rod(gold, [s * 0.371, 1.02, -0.318], [s * 0.382, 0.962, -0.312], 0.044);
    // A brass sunburst for the royal household, a forked brand for its rival.
    function device(x: number, y: number, z: number) {
      for (const sign of [-1, 1]) {
        f.rod(
          gold,
          [x, y - 0.025, z],
          [x, y + 0.09, z + sign * 0.116],
          0.036,
          0.003,
        );
        f.rod(
          gold,
          [x, y - 0.023, z],
          [x, y - 0.095, z + sign * 0.083],
          0.023,
          0.003,
        );
      }
      f.rod(gold, [x, y, z], [x, y - 0.175, z], 0.05, 0.001);
      f.rod(gold, [x, y, z], [x, y + (rival ? 0.079 : 0.193), z], 0.049, 0.003);
      f.orb(bright, x + s * 0.026, y, z, 0.023, 0.04, 0.034);
    }
    device(s * 0.37, 0.981, -0.566);
    // Overlapping shoulder plates and a breast strap.
    for (let j = 0; j < 3; j++) {
      const y = 1.285 - j * 0.129;
      loft(
        j === 0 ? silver : steel,
        [
          [y + 0.082, 0.514, 0.01, 0.123],
          [y + 0.028, 0.526, 0.086, 0.22],
          [y - 0.122, 0.52, 0.094, 0.267],
          [y - 0.144, 0.524, 0.048, 0.221],
        ],
        s * (0.248 + j * 0.02),
      );
      piping(
        gold,
        0.014,
        [s * 0.327, y - 0.086, 0.299],
        [s * (0.346 + j * 0.02), y - 0.12, 0.516],
        [s * 0.311, y - 0.096, 0.721],
      );
    }
    piping(
      leather,
      0.046,
      [s * 0.341, 1.19, 0.309],
      [s * 0.318, 1.074, 0.678],
      [0, 0.983, 0.84],
    );
    f.orb(gold, s * 0.304, 1.075, 0.697, 0.048, 0.058, 0.043);
  }
  f.orb(gold, 0, 0.996, 0.848, 0.094, 0.111, 0.036);
  f.orb(cloth, 0, 0.996, 0.878, 0.065, 0.076, 0.025);
  f.mesh(body, mat);

  const neck = joint(body, 0, 1.173, 0.413);
  loft(hide, [
    [1.11, 0.477, 0.27, 0.325],
    [1.335, 0.55, 0.278, 0.348],
    [1.59, 0.66, 0.239, 0.278],
    [1.806, 0.76, 0.182, 0.215],
    [1.94, 0.922, 0.156, 0.136],
    [1.931, 1.042, 0.114, 0.091],
  ]);
  // Arched crest, swept locks and a separate jaw tapering into the muzzle.
  loft(dark, [
    [1.38, 0.251, 0.075, 0.031],
    [1.569, 0.343, 0.103, 0.069],
    [1.858, 0.489, 0.115, 0.098],
    [2.034, 0.715, 0.094, 0.089],
    [2.071, 0.91, 0.068, 0.052],
    [1.959, 1.08, 0.002, 0.001],
  ]);
  loft(hide, [
    [1.942, 0.878, 0.09, 0.093],
    [1.91, 0.956, 0.175, 0.161],
    [1.813, 1.034, 0.183, 0.196],
    [1.718, 1.133, 0.128, 0.145],
    [1.573, 1.205, 0.108, 0.118],
    [1.493, 1.259, 0.092, 0.097],
  ]);
  loft(dark, [
    [1.573, 1.207, 0.105, 0.106],
    [1.506, 1.247, 0.127, 0.123],
    [1.442, 1.268, 0.117, 0.099],
    [1.416, 1.282, 0.001, 0.001],
  ]);
  for (const s of [-1, 1]) {
    f.orb(hide, s * 0.121, 1.765, 0.989, 0.081, 0.153, 0.143, -0.36);
    f.rod(
      hide,
      [s * 0.104, 1.969, 0.871],
      [s * 0.148, 2.218, 0.812],
      0.067,
      0.006,
    );
    f.rod(
      dark,
      [s * 0.107, 2.015, 0.919],
      [s * 0.147, 2.185, 0.84],
      0.035,
      0.001,
    );
    for (let j = 0; j < 6; j++) {
      const y = 2.073 - 0.091 * j,
        z = 0.719 - 0.076 * j;
      f.rod(
        j % 2 ? dark : shadow,
        [s * 0.068, y, z],
        [s * (0.149 + 0.009 * j), y - 0.276, z - 0.067],
        0.066,
        0.002,
      );
    }
    f.orb(shadow, s * 0.176, 1.847, 1.109, 0.033, 0.034, 0.045);
    f.orb(0xffecc0, s * 0.199, 1.858, 1.117, 0.009, 0.009, 0.014);
    f.orb(shadow, s * 0.105, 1.505, 1.306, 0.021, 0.028, 0.039, 0.41);
    piping(
      leather,
      0.022,
      [s * 0.094, 2.021, 0.858],
      [s * 0.202, 1.815, 0.989],
      [s * 0.153, 1.652, 1.127],
      [s * 0.133, 1.545, 1.211],
    );
    f.add(
      new T.TorusGeometry(0.046, 0.012, 5, 10),
      gold,
      s * 0.14,
      1.541,
      1.181,
      0,
      Math.PI / 2,
    );
    piping(
      leather,
      0.015,
      [s * 0.142, 1.546, 1.186],
      [s * 0.232, 1.505, 0.82],
      [s * 0.318, 1.58, 0.51],
      [s * 0.266, 1.746, 0.298],
    );
    f.orb(gold, s * 0.207, 1.797, 0.992, 0.026, 0.033, 0.033);
  }
  f.rod(leather, [0, 1.562, 1.221], [0, 1.604, 1.202], 0.137, 0.14);
  f.rod(gold, [0, 1.58, 1.218], [0, 1.591, 1.213], 0.141, 0.141);
  loft(steel, [
    [2.044, 0.98, 0.014, 0.015],
    [2.008, 1.047, 0.157, 0.056],
    [1.923, 1.15, 0.136, 0.052],
    [1.825, 1.206, 0.071, 0.047],
    [1.647, 1.303, 0.042, 0.032],
    [1.6, 1.33, 0.001, 0.001],
  ]);
  piping(
    gold,
    0.012,
    [0, 2.063, 1.003],
    [0, 1.95, 1.199],
    [0, 1.846, 1.253],
    [0, 1.614, 1.343],
  );
  f.mesh(neck, mat).geometry.translate(0, -1.173, -0.413);
  const tail = joint(body, 0, 1.267, -0.885);
  loft(dark, [
    [0.025, 0.027, 0.063, 0.071],
    [-0.057, -0.159, 0.088, 0.084],
    [-0.305, -0.253, 0.134, 0.119],
    [-0.682, -0.236, 0.115, 0.101],
    [-0.867, -0.322, 0.065, 0.074],
    [-0.934, -0.417, 0.003, 0.001],
  ]);
  for (const s of [-1, 1])
    f.rod(
      shadow,
      [s * 0.079, -0.26, -0.26],
      [s * 0.122, -0.86, -0.25],
      0.053,
      0.001,
    );
  f.mesh(tail, mat);
  const limbs = [-1, 1].flatMap((front) =>
    [-1, 1].map((side) => {
      const thigh = joint(body, side * 0.195, 1, front * 0.554),
        shin = joint(thigh, 0, -0.495, 0);
      loft(hide, [
        [0.349, -front * 0.057, 0.01, 0.025],
        [0.164, -front * 0.045, 0.158, 0.226],
        [-0.046, 0, 0.15, 0.166],
        [-0.245, front * 0.044, 0.112, 0.129],
        [-0.428, 0, 0.068, 0.074],
        [-0.508, 0, 0.065, 0.073],
      ]);
      f.orb(hide, 0, -0.49, 0, 0.081, 0.087, 0.081);
      f.mesh(thigh, mat);
      loft(hide, [
        [0, 0, 0.065, 0.067],
        [-0.183, -0.01, 0.047, 0.05],
        [-0.357, -0.016, 0.053, 0.051],
        [-0.398, -0.006, 0.066, 0.059],
        [-0.459, 0.034, 0.052, 0.059],
      ]);
      f.rod(steel, [0, -0.059, 0], [0, -0.263, -0.015], 0.074, 0.058);
      for (const y of [-0.08, -0.243])
        f.plate(
          gold,
          0,
          y,
          y * 0.05,
          y < -0.2 ? 0.063 : 0.078,
          y < -0.2 ? 0.063 : 0.078,
          0.022,
        );
      f.mesh(shin, mat);
      const foot = joint(shin, 0, -0.452, 0.029);
      f.plate(shadow, 0, -0.023, 0.014, 0.067, 0.088, 0.089, 1.29, -0.18);
      f.plate(steel, 0, -0.062, 0.023, 0.088, 0.093, 0.019, 1.29);
      f.mesh(foot, mat);
      return { thigh, shin, foot, front, phase: front * side };
    }),
  );
  const rider = joint(body, 0, 1.418, -0.095);
  loft(steel, [
    [0.013, 0, 0.223, 0.158],
    [0.139, 0, 0.195, 0.143],
    [0.28, 0.001, 0.198, 0.157],
    [0.467, 0.024, 0.274, 0.197],
    [0.587, 0.017, 0.23, 0.153],
    [0.646, 0.015, 0.115, 0.117],
  ]);
  for (let i = 0; i < 3; i++) {
    f.plate(
      i === 1 ? silver : steel,
      0,
      0.102 + i * 0.07,
      0.214 - i * 0.01,
      0.24 - i * 0.012,
      0.082,
      0.79,
    );
    f.plate(
      gold,
      0,
      0.069 + i * 0.07,
      0.24 - i * 0.012,
      0.24 - i * 0.012,
      0.016,
      0.79,
    );
  }
  f.plate(leather, 0, 0.27, 0, 0.217, 0.218, 0.048, 0.8);
  f.box(gold, 0, 0.27, 0.174, 0.078, 0.052, 0.018);
  f.plate(gold, 0, 0.611, 0.013, 0.157, 0.198, 0.033, 0.96);
  const helm = joint(rider, 0, 0.641, 0.037);
  f.mesh(rider, mat);
  loft(silver, [
    [-0.032, 0, 0.145, 0.143],
    [0.055, 0.019, 0.162, 0.178],
    [0.211, 0.002, 0.171, 0.171],
    [0.28, -0.022, 0.135, 0.146],
    [0.323, -0.032, 0.085, 0.106],
    [0.341, -0.036, 0.003, 0.004],
  ]);
  // Vented, ridged visor with a continuous eye slit under a brass brow.
  f.plate(shadow, 0, 0.155, 0.026, 0.173, 0.169, 0.049, 1.139);
  f.plate(gold, 0, 0.188, 0.014, 0.176, 0.177, 0.019, 1.134);
  loft(steel, [
    [0.009, 0.12, 0.099, 0.063],
    [0.067, 0.103, 0.155, 0.142],
    [0.125, 0.105, 0.164, 0.151],
    [0.128, 0.104, 0.121, 0.092],
  ]);
  piping(
    gold,
    0.012,
    [0, 0.012, 0.181],
    [0, 0.128, 0.258],
    [0, 0.189, 0.214],
    [0, 0.335, 0.043],
    [0, 0.334, -0.099],
  );
  for (const s of [-1, 1]) {
    f.orb(gold, s * 0.165, 0.119, 0.024, 0.024, 0.045, 0.045);
    for (let i = 0; i < 4; i++) {
      const x = s * (0.038 + i * 0.028),
        z = 0.25 - 0.008 * i - 0.004 * i * i;
      f.rod(shadow, [x, 0.054, z - 0.023], [x, 0.104, z], 0.007);
    }
  }
  f.plate(gold, 0, 0.344, -0.061, 0.056, 0.042, 0.087);
  for (let j = 0; j < 3; j++)
    loft(
      j === 1 ? bright : cloth,
      [
        [0.346, -0.063, 0.021, 0.022],
        [0.453, -0.129, 0.071, 0.056],
        [0.485 - j * 0.035, -0.273, 0.062, 0.073],
        [0.434 - j * 0.049, -0.437, 0.053, 0.071],
        [0.261 - j * 0.035, -0.558, 0.042, 0.041],
        [0.199, -0.684, 0.001, 0.001],
      ],
      (j - 1) * 0.025,
      8,
    );
  f.mesh(helm, mat);
  for (const s of [-1, 1]) {
    f.rod(
      steel,
      [s * 0.255, 0.538, 0.036],
      [s * 0.322, 0.292, 0.164],
      0.103,
      0.073,
    );
    f.rod(
      silver,
      [s * 0.322, 0.292, 0.164],
      [s * 0.284, 0.384, 0.395],
      0.093,
      0.055,
    );
    f.rod(gold, [s * 0.303, 0.361, 0.327], [s * 0.299, 0.366, 0.346], 0.079);
    f.orb(dark, s * 0.286, 0.395, 0.417, 0.068, 0.084, 0.085);
    for (let i = 0; i < 3; i++) {
      f.plate(
        i === 2 ? silver : steel,
        s * (0.314 - i * 0.03),
        0.442 + i * 0.074,
        0.029,
        0.108,
        0.122,
        0.103,
        1.25,
        0,
        s * 0.31,
      );
      f.plate(
        gold,
        s * (0.314 - i * 0.03),
        0.396 + i * 0.074,
        0.029,
        0.125,
        0.129,
        0.019,
        1.24,
        0,
        s * 0.31,
      );
    }
    f.orb(silver, s * 0.255, 0.623, 0.035, 0.115, 0.061, 0.137);
    f.rod(
      steel,
      [s * 0.146, 0.065, 0],
      [s * 0.374, -0.215, 0.214],
      0.131,
      0.097,
    );
    f.orb(gold, s * 0.369, -0.226, 0.229, 0.099, 0.109, 0.114);
    f.orb(silver, s * 0.383, -0.222, 0.247, 0.096, 0.097, 0.113);
    f.rod(
      dark,
      [s * 0.377, -0.241, 0.214],
      [s * 0.374, -0.561, 0.052],
      0.092,
      0.064,
    );
    f.rod(
      steel,
      [s * 0.391, -0.258, 0.211],
      [s * 0.391, -0.492, 0.108],
      0.088,
      0.071,
    );
    f.orb(shadow, s * 0.391, -0.567, 0.141, 0.083, 0.073, 0.159);
    piping(
      gold,
      0.015,
      [s * 0.426, -0.291, 0.169],
      [s * 0.46, -0.612, 0.16],
      [s * 0.318, -0.612, 0.16],
      [s * 0.353, -0.291, 0.169],
    );
  }
  // Pointed heater shield with a gilt chevron and raised central boss.
  for (const [x, c, k] of [
    [0.45, gold, 1],
    [0.471, cloth, 0.89],
  ]) {
    loft(
      c,
      [
        [0.666, 0.251, 0.015, 0.277 * k],
        [0.649, 0.251, 0.04, 0.282 * k],
        [0.356, 0.251, 0.049, 0.252 * k],
        [0.167, 0.251, 0.036, 0.164 * k],
        [0.034, 0.251, 0.009, 0.006],
      ],
      x,
      10,
    );
  }
  for (const s of [-1, 1]) {
    piping(
      gold,
      0.026,
      [0.509, 0.321, 0.251 + 0.185 * s],
      [0.521, 0.482, 0.251],
    );
    piping(
      bright,
      0.018,
      [0.508, 0.277, 0.251 + 0.17 * s],
      [0.519, 0.418, 0.251],
    );
  }
  f.orb(gold, 0.519, 0.489, 0.251, 0.054, 0.072, 0.072);
  f.orb(steel, 0.555, 0.489, 0.251, 0.031, 0.05, 0.05);
  f.rod(leather, [-0.3, -0.17, 0.392], [-0.3, 1.99, 0.541], 0.027);
  f.rod(gold, [-0.3, 1.95, 0.54], [-0.3, 2.025, 0.544], 0.053);
  f.rod(silver, [-0.3, 2.025, 0.544], [-0.3, 2.21, 0.555], 0.061, 0.001);
  if (lancer) {
    // A couched ash lance, metal vamplate and triangular pennon.
    f.rod(leather, [-0.3, 0.28, -0.85], [-0.3, 0.52, 2.1], 0.035);
    f.rod(gold, [-0.3, 0.39, 0.45], [-0.3, 0.41, 0.69], 0.05, 0.145);
    f.rod(silver, [-0.3, 0.52, 2.1], [-0.3, 0.542, 2.38], 0.082, 0.002);
    f.add(
      new T.ConeGeometry(0.123, 0.55, 3),
      cloth,
      -0.3,
      0.43,
      1.66,
      -Math.PI / 2,
    );
  }
  f.mesh(rider, mat);

  function fabric(flag: boolean) {
    const geometry = new T.PlaneGeometry(1, 1, 16, 8);
    const colors = [];
    for (let i = 0; i < geometry.attributes.position.count; i++) {
      const u = (i % 17) / 16,
        v = Math.floor(i / 17) / 8;
      const trim = flag ? u === 0.25 || u === 0 : v === 1 || u === 0 || u === 1;
      colors.push(
        ...new T.Color(trim ? gold : flag ? bright : cloth).toArray(),
      );
    }
    geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(geometry, mat);
    rider.add(mesh);
    if (flag) mesh.position.set(-0.3, 1.95, 0.54);
    else mesh.position.set(0, 0.607, -0.096);
    return mesh;
  }
  return {
    root,
    body,
    neck,
    helm,
    tail,
    rider,
    limbs,
    pennant: fabric(true),
    cloak: fabric(false),
  };
}

type Rig = ReturnType<typeof forgeMount>;
function drape(geometry: T.BufferGeometry, flag: boolean) {
  return (t: number, walk: number, lean: number) => {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 17) / 16,
        v = Math.floor(i / 17) / 8;
      if (flag) {
        const wave = Math.sin(t * (5.2 + walk * 3) - u * 7.4);
        pos.setXYZ(
          i,
          u * (0.19 * wave + lean * 0.17),
          -0.46 * v * (1 - u * 0.64) - 0.16 * u + 0.065 * wave * u,
          -u * (1.04 + walk * 0.16),
        );
      } else {
        const fold = Math.sin(u * 19 + 0.65 * Math.sin(t * 5 - v * 4));
        pos.setXYZ(
          i,
          (u - 0.5) * (0.46 + 0.31 * v) + v * v * lean * 0.21,
          -v * (0.93 - 0.29 * walk) + 0.042 * fold * v,
          -0.04 -
            v * (1.01 + 0.26 * walk) +
            0.054 * fold +
            0.064 * v * Math.sin(t * 6 - v * 5),
        );
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
function animate(scene: T.Object3D, rig: Rig) {
  const { root, body, neck, helm, tail, rider, limbs } = rig;
  scene.add(root);
  const pennant = drape(rig.pennant.geometry, true),
    cloak = drape(rig.cloak.geometry, false);
  function pose(t: number, walk: number, beat: number, lean: number) {
    const bounce =
      walk * 0.053 * Math.sin(beat) ** 2 + 0.008 * Math.sin(t * 2.7);
    body.position.y = bounce;
    body.rotation.z = -lean * 0.063;
    const breathing = Math.sin(t * 2.7);
    neck.rotation.x =
      0.021 * breathing + walk * 0.057 * Math.sin(beat * 2 + 0.24);
    neck.rotation.y = 0.041 * Math.sin(t * 1.6) + lean * 0.12;
    helm.rotation.x = -walk * 0.12 + 0.028 * Math.sin(t * 2.1);
    helm.rotation.y = 0.15 * Math.sin(t * 1.26) * (1 - walk) + lean * 0.18;
    rider.position.y = 1.418 + walk * 0.036 * Math.sin(2 * beat - 0.5);
    rider.rotation.x =
      0.023 + 0.009 * breathing + walk * (0.117 - 0.036 * Math.cos(2 * beat));
    rider.rotation.z = -lean * 0.18;
    pennant(t, walk, lean);
    cloak(t, walk, lean);
    tail.rotation.x = 0.11 * Math.sin(t * 3) + walk * 0.45;
    tail.rotation.y = 0.18 * Math.sin(t * 3.2) + lean * 0.49;
    for (const limb of limbs) {
      const pose = gait(beat, walk, limb.front, limb.phase, bounce);
      limb.thigh.rotation.x = pose.thigh;
      limb.shin.rotation.x = pose.shin;
      limb.foot.rotation.x = -(pose.thigh + pose.shin) * (0.95 - 0.32 * walk);
    }
  }
  return { root, pose };
}

export function mount(scene: T.Object3D, rival: boolean, lancer = false) {
  return animate(scene, forgeMount(rival, lancer));
}

// One builder per scene. Every saddle has its own joints and deforming
// fabric. The rigid meshes and material share the scene's lifetime.
export function mountedUnits(lancer = false) {
  const templates = new Map<boolean, Rig>();
  return (parent: T.Object3D, rival: boolean) => {
    let base = templates.get(rival);
    if (!base) {
      base = forgeMount(rival, lancer);
      templates.set(rival, base);
    }
    const parts = new Map<T.Object3D, T.Object3D>();
    function duplicate(node: T.Object3D): T.Object3D {
      const instance = node.clone(false);
      parts.set(node, instance);
      for (const child of node.children) instance.add(duplicate(child));
      return instance;
    }
    duplicate(base.root);
    const copy = <TNode extends T.Object3D>(node: TNode) =>
      parts.get(node)! as TNode;
    function textile(mesh: Rig["cloak"]) {
      const other = copy(mesh);
      other.geometry = mesh.geometry.clone();
      return other;
    }
    return animate(parent, {
      root: copy(base.root),
      body: copy(base.body),
      neck: copy(base.neck),
      helm: copy(base.helm),
      tail: copy(base.tail),
      rider: copy(base.rider),
      pennant: textile(base.pennant),
      cloak: textile(base.cloak),
      limbs: base.limbs.map(({ thigh, shin, foot, front, phase }) => ({
        thigh: copy(thigh),
        shin: copy(shin),
        foot: copy(foot),
        front,
        phase,
      })),
    });
  };
}
