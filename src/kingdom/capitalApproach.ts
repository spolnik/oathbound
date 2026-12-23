import * as T from "three";
import { Forge, pi } from "../arena/forge";
import { campaign } from "./realms";

const brass = 0xe6a348,
  bronze = 0x9b542b,
  ash = 0x30292b,
  oak = 0x68351d,
  ivory = 0xffe6b3;
const sides = [-1, 1];
const stone = [0x887667, 0x676758, 0x5e7184, 0xe6ddbd, 0x534743, 0x493637];
const light = [0xffcf6a, 0xffcb65, 0x9eeaff, 0x75ffe1, 0xffaf40, 0xff5933];

// The gate spans the whole plot at z=5.55. Set these inside the wall
// between the workshops and outer towers, clear of the porters' route.
export function roadside(g: Forge, chapter: number, s: number) {
  const x = s * 4.76,
    z = 4.02;
  const rock = stone[chapter];
  function plinth() {
    g.plate(rock, x, 0.135, z, 0.56, 0.63, 0.31, 1, 0, 0, 8);
    g.plate(bronze, x, 0.327, z, 0.54, 0.56, 0.09, 1, 0, 0, 8);
  }
  if (chapter === 1) {
    // Blackwood. A bronze chapel bell beneath a pair of flared eaves.
    plinth();
    for (const dir of sides) {
      const post = x + dir * 0.494;
      g.box(oak, post, 1.31, z, 0.134, 2.14, 0.224);
      for (const h of [0.46, 1.82])
        g.box(bronze, post, h, z, 0.175, 0.156, 0.25);
      g.rod(oak, [post, 1.61, z], [x + dir * 0.156, 2.04, z], 0.058);
    }
    g.box(oak, x, 2.043, z, 1.42, 0.155, 0.31);
    g.rod(ash, [x, 1.56, z], [x, 2.04, z], 0.046);
    g.plate(bronze, x, 1.4, z, 0.18, 0.289, 0.54);
    g.plate(brass, x, 1.113, z, 0.29, 0.395, 0.15);
    g.plate(ash, x, 1.018, z, 0.37, 0.352, 0.053);
    g.plate(brass, x, 0.954, z, 0.082, 0.071, 0.156);
    for (const [h, r] of [
      [2.306, 0.91],
      [2.65, 0.647],
    ]) {
      g.add(
        new T.ConeGeometry(r, 0.66, 4, 1, false, pi / 4),
        0x195352,
        x,
        h,
        z,
      );
      g.box(brass, x, h - 0.32, z, r * 1.437, 0.048, r * 1.437);
    }
    g.plate(brass, x, 3.012, z, 0.008, 0.102, 0.41, 1, 0, 0, 6);
    // Briars grow up the outer post.
    for (let i = 0; i < 5; i++) {
      const y = 0.42 + i * 0.292;
      g.rod(
        0x466433,
        [x + s * 0.49, y, z + 0.145],
        [x + s * (0.73 + 0.06 * Math.sin(i)), y + 0.24, z + 0.184],
        0.083,
        0.004,
      );
    }
  } else if (chapter === 2) {
    // Frosthaven. Splayed ice fins surround a signal brazier.
    plinth();
    for (let i = 0; i < 5; i++) {
      const a = (i * pi) / 4,
        dx = s * Math.cos(a),
        dz = -Math.sin(a),
        h = [2.19, 3.38, 2.66, 1.94, 1.26][i];
      const b = x + dx * 0.366,
        d = z + dz * 0.365;
      g.add(
        new T.ConeGeometry(0.255, h, 5),
        [0x76acd1, 0xdbfbff, 0xa6cde1, 0x77cce9, 0xc3eeff][i],
        b + dx * 0.13,
        h * 0.5 + 0.29,
        d + dz * 0.106,
        dz * 0.116,
        0,
        -dx * 0.124,
      );
    }
    g.plate(0x405463, x, 0.76, z + 0.12, 0.18, 0.26, 0.95);
    g.plate(bronze, x, 1.247, z + 0.12, 0.449, 0.22, 0.337);
    g.plate(brass, x, 1.425, z + 0.12, 0.46, 0.442, 0.075);
    for (let i = -1; i <= 1; i++)
      g.plate(
        i ? 0xff731c : 0xffdc86,
        x + i * 0.171,
        1.689,
        z + 0.198,
        0.009,
        0.143,
        i ? 0.527 : 0.909,
        1,
        0,
        -i * 0.23,
        6,
      );
    g.plate(0xe4f0f3, x, 0.35, z, 0.625, 0.573, 0.1, 1, 0, 0, 8);
  } else if (chapter === 3) {
    // Starfall. Crescent arms frame a suspended spring crystal.
    plinth();
    g.plate(0x76acc0, x, 0.405, z, 0.5, 0.5, 0.092);
    for (const dir of sides) {
      const curve = [
        [0.04, 0.43],
        [0.37, 0.78],
        [0.622, 1.29],
        [0.658, 1.872],
        [0.47, 2.45],
        [0.117, 2.871],
      ];
      for (let j = 1; j < curve.length; j++) {
        const [u, h] = curve[j - 1],
          [v, t] = curve[j];
        const radius = [0.192, 0.143, 0.1, 0.086, 0.062, 0.007];
        g.rod(
          ivory,
          [x + dir * u, h, z],
          [x + dir * v, t, z],
          radius[j - 1],
          radius[j],
        );
        g.rod(
          brass,
          [x + dir * u, h, z + radius[j - 1]],
          [x + dir * v, t, z + radius[j]],
          0.032,
          0.024,
        );
      }
    }
    g.add(
      new T.OctahedronGeometry(1).scale(0.351, 0.822, 0.351),
      0x27ccb2,
      x,
      1.64,
      z,
    );
    g.add(
      new T.TorusGeometry(0.426, 0.041, 5, 16),
      brass,
      x,
      1.63,
      z,
      pi * 0.405,
      0,
      0.3 * s,
    );
    for (let i = 0; i < 7; i++) {
      const a = (pi * 2 * i) / 7;
      g.rod(
        0x2a8676,
        [x, 0.4, z],
        [x + 0.626 * Math.cos(a), 0.761, z + 0.56 * Math.sin(a)],
        0.099,
        0.007,
      );
    }
  } else if (chapter === 4) {
    // Copperhall. A winding drum and chain between stepped basalt piers.
    g.box(rock, x, 0.264, z, 1.599, 0.558, 1.04);
    g.box(bronze, x, 0.588, z, 1.66, 0.114, 1.09);
    for (const dir of sides) {
      const a = x + dir * 0.58;
      g.box(rock, a, 1.422, z, 0.322, 1.744, 0.57);
      for (const h of [0.798, 1.711, 2.23])
        g.box(bronze, a, h, z, 0.394, 0.153, 0.618);
      g.rod(
        ash,
        [a, 0.68, z + 0.418],
        [x + dir * 0.288, 2.121, z + 0.155],
        0.084,
      );
    }
    g.box(rock, x, 2.39, z, 1.58, 0.309, 0.624);
    g.box(brass, x, 2.565, z, 1.698, 0.088, 0.683);
    g.box(bronze, x, 2.701, z, 1.03, 0.22, 0.636);
    g.add(new T.TorusGeometry(0.518, 0.102, 5, 16), bronze, x, 1.496, z + 0.36);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      g.box(
        brass,
        x + 0.623 * Math.cos(a),
        1.496 + 0.623 * Math.sin(a),
        z + 0.36,
        0.167,
        0.136,
        0.14,
        0,
        0,
        a,
      );
      if (j < 4)
        g.box(
          0xd4843e,
          x,
          1.496,
          z + 0.36,
          0.082,
          1.008,
          0.1,
          0,
          0,
          (j * pi) / 4,
        );
    }
    g.plate(ash, x, 1.496, z + 0.395, 0.155, 0.157, 0.29, 1, pi / 2, 0, 8);
    g.plate(brass, x, 1.496, z + 0.544, 0.089, 0.089, 0.036, 1, pi / 2, 0, 6);
  } else if (chapter === 5) {
    // Emberfen. Two curved tusks, scorched stakes and a split war pennant.
    plinth();
    for (const dir of sides) {
      const a = x + dir * 0.38;
      g.rod(ash, [a, 0.35, z], [x + dir * 0.64, 2.78, z], 0.138, 0.061);
      g.rod(
        0xb76731,
        [x + dir * 0.64, 2.78, z],
        [x + dir * 0.694, 3.115, z],
        0.103,
        0.004,
      );
      g.rod(
        ivory,
        [a, 0.369, z + 0.205],
        [x + dir * 0.686, 1.142, z + 0.25],
        0.187,
        0.129,
      );
      g.rod(
        ivory,
        [x + dir * 0.686, 1.142, z + 0.25],
        [x + dir * 0.742, 1.74, z + 0.25],
        0.129,
        0.066,
      );
      g.rod(
        ivory,
        [x + dir * 0.742, 1.74, z + 0.25],
        [x + dir * 0.619, 2.12, z + 0.228],
        0.066,
        0.006,
      );
      g.box(0xb52c1a, x + dir * 0.234, 1.661, z + 0.01, 0.435, 1.493, 0.062);
      g.box(
        0xff9f3f,
        x + dir * 0.234,
        1.743,
        z + 0.058,
        0.104,
        0.633,
        0.041,
        0,
        0,
        -dir * 0.722,
      );
    }
    g.box(ash, x, 2.462, z, 1.589, 0.142, 0.144);
    g.add(new T.OctahedronGeometry(0.283), 0xff912e, x, 2.545, z + 0.066);
  }
}

// Distort each tuft radially, so corners shared by neighbouring faces
// stay welded. The high tips catch light above the dark undersides.
function crown(phase: number) {
  const geo = new T.IcosahedronGeometry(1, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const wobble =
      Math.sin(9 * x + phase + z * 2) * Math.cos(8 * z + phase - y * 6);
    const r = 0.99 + 0.21 * wobble;
    p.setXYZ(
      i,
      x * r * 0.427,
      (y * r - 0.12 * Math.abs(x * z) + 0.115 * wobble) * 0.293,
      z * r * 0.394,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

// Keep the outer lamps and trees clear of the occupied plots. Change
// height and branching with position so the two verges aren't clones.
export function verge(g: Forge, chapter: number, x: number, z: number) {
  const turn = x * 5 + z * 2.7;
  const height = 1.64 + 0.32 * Math.sin(turn);
  const frost = chapter === 2;
  const base = stone[chapter];
  g.plate(base, x, 0.107, z, 0.353, 0.437, 0.224, 1, 0, 0, 8);
  g.plate(
    frost ? 0xe0f3ff : bronze,
    x,
    0.218,
    z,
    0.397,
    0.38,
    0.061,
    1,
    0,
    0,
    8,
  );
  if (chapter === 1 || chapter === 3) {
    const grove = chapter === 3;
    const wood = grove ? 0xae7944 : 0x432722;
    const shades = grove
      ? [0xe78498, 0xffccb9, 0xffe6c6, 0xe68caa]
      : [0x285634, 0x46724c, 0x9cad44, 0x719044];
    const bend = 0.107 * Math.sin(turn);
    g.rod(wood, [x, 0.21, z], [x + bend, height * 0.77, z], 0.112, 0.052);
    for (let i = 0; i < 5; i++) {
      const a = turn + i * 2.4,
        r = i === 4 ? 0.07 : 0.351;
      const dx = Math.cos(a) * r,
        dz = Math.sin(a) * r;
      const h = height * (0.678 + i * 0.092);
      g.rod(
        wood,
        [x + bend * 0.69, h * 0.665, z],
        [x + dx, h, z + dz],
        0.066,
        0.022,
      );
      g.add(crown(a), shades[i % 4], x + dx, h, z + dz, 0, a, 0.19);
      // Sparse leaves or petals break up the canopy at close range.
      for (let j = 0; j < 4; j++) {
        const angle = a + j * 1.6;
        g.add(
          new T.OctahedronGeometry(1).scale(0.117, 0.087, 0.134),
          shades[(i + j + 1) % 4],
          x + dx + Math.cos(angle) * 0.322,
          h + 0.19 * Math.sin(angle * 3.1),
          z + dz + Math.sin(angle) * 0.31,
          0,
          angle,
          0.51,
        );
      }
      if (!grove) {
        g.rod(
          wood,
          [x + dx, h - 0.05, z + dz],
          [x + dx * 1.52, h + 0.284, z + dz * 1.44],
          0.052,
          0.005,
        );
        g.plate(
          0xf39e46,
          x + dx,
          h - 0.32,
          z + dz,
          0.083,
          0.061,
          0.161,
          1,
          0,
          0,
          5,
        );
      }
    }
  } else if (frost) {
    g.rod(ash, [x, 0.22, z], [x, height, z], 0.111, 0.036);
    for (let i = 0; i < 4; i++) {
      const y = height * (0.41 + i * 0.192),
        r = 0.513 - i * 0.072;
      g.plate(0x244651, x, y, z, 0.033, r, height * 0.475, 1, 0, 0, 8);
      g.plate(
        0xd0edf7,
        x,
        y + 0.107,
        z,
        0.015,
        r * 0.903,
        height * 0.465,
        1,
        0,
        0,
        8,
      );
    }
  } else if (chapter === 4) {
    for (let i = 0; i < 3; i++) {
      const h = i === 0 ? height : height * 0.63;
      const a = turn + i * pi,
        r = i === 0 ? 0 : 0.301;
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a);
      g.plate(base, u, 0.19 + h / 2, v, 0.153, 0.191, h, 1, 0, 0, 6);
      g.plate(bronze, u, h + 0.13, v, 0.212, 0.211, 0.132, 1, 0, 0, 6);
      g.plate(brass, u, h + 0.238, v, 0.046, 0.16, 0.133, 1, 0, 0, 6);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = turn + (i * 2 * pi) / 5;
      g.rod(
        ash,
        [x, 0.173, z],
        [
          x + 0.362 * Math.cos(a),
          height * (0.86 + 0.15 * Math.sin(a)),
          z + 0.362 * Math.sin(a),
        ],
        0.108,
        0.019,
      );
    }
    g.plate(bronze, x, 0.69, z, 0.334, 0.302, 0.183, 1, 0, 0, 7);
    g.plate(
      0xf15018,
      x,
      height * 0.642,
      z,
      0.132,
      0.231,
      height * 0.514,
      1,
      0,
      0,
      6,
    );
    g.add(new T.OctahedronGeometry(0.273), 0xffbc40, x, height * 0.87, z);
  }
}

// A single row of inlays matches the objective count in the campaign
// panel. The separate luminous faces use one draw even when fully lit.
export function sealRoad(parent: T.Object3D, g: Forge, chapter: number) {
  if (chapter === 0) return;
  const total = campaign[chapter].target;
  const lit = new Forge();
  for (let i = 0; i < total; i++) {
    const z = 2.76 + (i - (total - 1) / 2) * 1.03;
    g.box(brass, 0, 0.034, z, 0.593, 0.018, 0.593, 0, pi / 4);
    g.box(ash, 0, 0.045, z, 0.482, 0.014, 0.482, 0, pi / 4);
    g.box(bronze, 0, 0.053, z, 0.19, 0.006, 0.19, 0, pi / 4);
    lit.box(light[chapter], 0, 0.061, z, 0.358, 0.012, 0.358, 0, pi / 4);
  }
  const band = lit.mesh(
    parent,
    new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  );
  band.name = "Campaign seals";
  band.receiveShadow = band.castShadow = false;
  const perSeal = band.geometry.attributes.position.count / total;
  function show(count: number) {
    band.visible = count > 0;
    band.geometry.setDrawRange(0, Math.min(total, count) * perSeal);
  }
  show(0);
  return show;
}
