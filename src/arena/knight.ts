import * as T from "three";
import { recruit, animateRecruit } from "./company";
import { realmUnit, roles, isHero } from "../game";
import { Forge, pi, joint } from "./forge";

const colors = [
  0xb81b24, 0x208351, 0x275895, 0xf2e5cf, 0x93542b, 0x453747, 0x17a799,
  0x703299, 0x813134, 0x97162c, 0x982e1c, 0xe9dcba, 0x7d3920, 0x9a1d1b,
  0x611927, 0x7c1024, 0x821b12, 0xd5350d, 0x44156b,
];
const plates = [
  0x92a0b0, 0x69767a, 0x557191, 0xdedacc, 0x70695c, 0x4c5865, 0xa27b47,
  0x373247, 0xb4bdc9, 0x8c2935, 0xcb9345, 0xddd8cf, 0x50342b, 0x643532,
  0x303443, 0x463744, 0x821b12, 0xce7d2a, 0x352b3c,
];
const leather = 0x39211b,
  dark = 0x171a25,
  black = 0x06070b,
  bright = 0xffe6a5;
export type Knight = ReturnType<typeof knight>;

// The local forward direction is +Z. All hinge offsets are in model units.
export function knight(parent: T.Object3D, id: number, compressed = false) {
  const detailed = recruit(parent, id, compressed);
  if (detailed) return detailed;
  const role = roles[id],
    enemy = !isHero(id),
    hood = role === "Ranger",
    priest = role === "Cleric" || role === "Mage";
  const race = realmUnit(id)?.race;
  const cloth =
      [0x1b3562, 0x195039, 0x6b1814][id - 65] ??
      colors[id] ??
      (race === "Elf" ? 0x225d4b : race === "Dwarf" ? 0x84292c : 0x5b3432),
    steel =
      [0xbdd9ec, 0x846e49, 0x49332b][id - 65] ??
      plates[id] ??
      (race === "Elf" ? 0xd4c597 : race === "Dwarf" ? 0xab8152 : 0x6a5752),
    edge = enemy ? 0x9b7361 : id === 4 ? 0xbb9774 : 0xe9b257;
  const silver = enemy ? 0x8a8180 : 0xc2d7e5;
  const light = enemy ? 0xff4422 : priest ? 0x79ffeb : 0xffe49c;
  const root = joint(parent),
    hips = joint(root, 0, 1.01),
    body = joint(hips);
  const head = joint(body, 0, 0.737),
    cape = joint(body, 0, 0.58, -0.16);
  const armor = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.48,
    roughness: 0.36,
    flatShading: false,
  });
  const fabric = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    side: T.DoubleSide,
  });
  const glint = new T.MeshBasicMaterial({ vertexColors: true });
  const f = new Forge();
  // Fluted breastplate, gorget, belt and articulated tassets.
  f.plate(dark, 0, 0.32, 0, 0.31, 0.205, 0.65, 0.72);
  f.plate(steel, 0, 0.44, 0.012, 0.345, 0.245, 0.37, 0.76);
  f.plate(steel, 0, 0.585, 0.012, 0.26, 0.35, 0.15, 0.76);
  f.rod(edge, [0, 0.64, 0.22], [0, 0.24, 0.207], 0.018, 0.006);
  for (const s of [-1, 1]) {
    f.rod(edge, [s * 0.25, 0.56, 0.165], [0, 0.43, 0.239], 0.018, 0.015);
    f.rod(silver, [s * 0.24, 0.44, 0.153], [0, 0.32, 0.222], 0.012, 0.011);
    f.orb(edge, 0.21 * s, 0.6, 0.18, 0.05, 0.05, 0.024);
    for (let i = 0; i < 3; i++)
      f.box(
        steel,
        s * (0.184 + i * 0.022),
        -0.02 - i * 0.085,
        0.113,
        0.182,
        0.13,
        0.14,
        -0.12,
        0,
        s * 0.17,
      );
  }
  for (let i = 0; i < 3; i++)
    f.plate(
      steel,
      0,
      0.235 - i * 0.067,
      0,
      0.244 - i * 0.009,
      0.268 - i * 0.009,
      0.076,
      0.78,
    );
  f.plate(leather, 0, 0.045, 0, 0.26, 0.264, 0.098, 0.84);
  f.box(edge, 0, 0.05, 0.222, 0.14, 0.098, 0.04);
  f.box(leather, 0, 0.05, 0.246, 0.084, 0.057, 0.015);
  f.plate(dark, 0, 0.69, 0, 0.154, 0.14, 0.23);
  f.plate(edge, 0, 0.653, 0, 0.212, 0.26, 0.042, 0.86);
  f.plate(steel, 0, 0.692, 0, 0.199, 0.219, 0.058, 0.86);
  f.mesh(body, armor);
  f.box(cloth, 0, -0.17, 0.205, 0.215, 0.34, 0.036, -0.1);
  f.box(edge, 0, -0.307, 0.224, 0.215, 0.024, 0.044, -0.1);
  f.mesh(hips, fabric);
  // Tailored cloak made of folded, tapered panels.
  for (let i = 0; i < 10; i++) {
    const strip = new T.PlaneGeometry(1, 1, 1, 6);
    const pos = strip.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const k = i + (v % 2),
        t = Math.floor(v / 2) / 6;
      pos.setXYZ(
        v,
        (k / 10 - 0.5) * (0.55 + 0.55 * t),
        -t * (hood ? 1.02 : 1.4) + 0.045 * Math.sin(k * 2) * t,
        -0.13 -
          t * 0.24 -
          t * t * 0.18 +
          (k % 2) * (0.04 + 0.055 * t) +
          Math.pow(k / 10 - 0.5, 2) * 0.36,
      );
    }
    strip.computeVertexNormals();
    f.add(strip, cloth, 0, 0, 0);
  }
  f.mesh(cape, fabric);
  // Helm and visor. Every class has a distinct silhouette.
  f.orb(dark, 0, 0.16, 0, 0.192, 0.22, 0.187);
  if (hood) {
    f.orb(cloth, 0, 0.195, -0.04, 0.231, 0.267, 0.23);
    f.plate(cloth, 0, 0.086, -0.041, 0.219, 0.28, 0.268, 0.85);
    f.orb(black, 0, 0.179, 0.153, 0.171, 0.171, 0.081);
    f.orb(leather, 0, 0.093, 0.203, 0.156, 0.085, 0.064);
    for (const s of [-1, 1])
      f.rod(edge, [0, 0.375, 0.145], [s * 0.165, 0.224, 0.195], 0.014);
  } else {
    f.plate(steel, 0, 0.28, 0, 0.195, 0.213, 0.16, 0.99);
    f.plate(steel, 0, 0.388, 0, 0.122, 0.195, 0.062);
    f.plate(steel, 0, 0.431, 0, 0.012, 0.125, 0.032);
    f.plate(steel, 0, 0.088, 0.024, 0.21, 0.157, 0.18, 1.06);
    f.plate(edge, 0, 0.208, 0, 0.218, 0.221, 0.028, 1.01);
    f.plate(edge, 0, 0.016, 0.018, 0.175, 0.154, 0.029);
    f.box(black, 0, 0.19, 0.175, 0.314, 0.048, 0.061);
    f.box(edge, 0, 0.155, 0.238, 0.035, 0.231, 0.026, 0.13);
    f.rod(edge, [0, 0.204, 0.221], [0, 0.4, 0.15], 0.018);
    for (const s of [-1, 1]) {
      for (let i = 1; i <= 3; i++)
        f.box(
          black,
          s * i * 0.042,
          0.097,
          0.242 - i * i * 0.004,
          0.015,
          0.079,
          0.014,
          0.28,
        );
      f.orb(edge, s * 0.213, 0.211, 0, 0.024, 0.046, 0.046);
      if (priest || id === 7 || id === 14) {
        for (let j = 0; j < 3; j++)
          f.rod(
            priest ? bright : steel,
            [s * 0.18, 0.22, -0.04],
            [s * (0.29 + j * 0.036), 0.563 - j * 0.071, -0.125 - j * 0.045],
            0.051,
            0.004,
          );
      }
      if (id === 2 || id === 5 || id === 13) {
        f.rod(edge, [s * 0.18, 0.28, 0], [s * 0.308, 0.343, 0], 0.07, 0.049);
        f.rod(
          bright,
          [s * 0.308, 0.343, 0],
          [s * 0.34, 0.488, -0.053],
          0.05,
          0.001,
        );
      }
    }
    if (id === 10 || id === 15 || id === 9) {
      f.plate(edge, 0, 0.32, 0, 0.237, 0.207, 0.102);
      for (let i = 0; i < 9; i++) {
        const x = Math.sin((2 * pi * i) / 9),
          z = Math.cos((2 * pi * i) / 9);
        f.rod(
          edge,
          [x * 0.21, 0.34, z * 0.21],
          [x * 0.265, i === 0 ? 0.563 : 0.498, z * 0.265],
          0.052,
          0.001,
        );
      }
    }
    if ([0, 8, 9, 10].includes(id)) {
      f.plate(edge, 0, 0.443, 0, 0.057, 0.056, 0.073);
      for (let i = -2; i <= 2; i++) {
        f.rod(
          cloth,
          [i * 0.015, 0.48, 0],
          [i * 0.032, 0.58 - i * i * 0.011, -0.1],
          0.039,
          0.061,
        );
        f.rod(
          cloth,
          [i * 0.032, 0.58 - i * i * 0.011, -0.1],
          [i * 0.02, 0.536 - i * i * 0.011, -0.255],
          0.061,
          0.05,
        );
        f.rod(
          cloth,
          [i * 0.02, 0.536 - i * i * 0.011, -0.255],
          [i * 0.036, 0.28, -0.43 - i * 0.02],
          0.05,
          0.004,
        );
      }
    }
  }
  f.mesh(head, armor);
  for (const s of [-1, 1])
    f.box(
      light,
      s * 0.077,
      0.191,
      hood ? 0.233 : 0.209,
      0.087,
      0.014,
      0.011,
      0,
      0,
      s * 0.12,
    );
  f.mesh(head, glint);
  const arms = [-1, 1].map((s) => {
    const arm = joint(body, s * 0.366, 0.528, 0);
    const elbow = joint(arm, 0, -0.326);
    const hand = joint(elbow, 0, -0.323);
    f.plate(dark, 0, -0.182, 0, 0.115, 0.092, 0.331);
    f.orb(steel, 0, 0.032, 0, 0.191, 0.167, 0.194);
    for (let i = 0; i < 2; i++) {
      f.plate(
        steel,
        0,
        0.013 - i * 0.086,
        0,
        0.155 - i * 0.01,
        0.193 - i * 0.01,
        0.092,
      );
      f.plate(
        edge,
        0,
        -0.037 - i * 0.086,
        0,
        0.193 - i * 0.01,
        0.193 - i * 0.01,
        0.018,
      );
    }
    f.mesh(arm, armor);
    f.orb(dark, 0, 0, 0, 0.113, 0.12, 0.102);
    f.plate(steel, 0, -0.172, 0, 0.13, 0.087, 0.263);
    f.plate(edge, 0, -0.27, 0, 0.102, 0.107, 0.041);
    f.orb(leather, 0, -0.342, 0, 0.09, 0.102, 0.1);
    f.mesh(elbow, armor);
    return { arm, elbow, hand };
  });
  const legs = [-1, 1].map((s) => {
    const thigh = joint(hips, s * 0.164, -0.035);
    const knee = joint(thigh, 0, -0.432);
    f.plate(dark, 0, -0.177, 0, 0.152, 0.108, 0.41);
    f.plate(steel, 0, -0.279, 0, 0.143, 0.12, 0.181);
    f.mesh(thigh, armor);
    f.orb(steel, 0, 0, 0.063, 0.133, 0.146, 0.114);
    f.plate(edge, 0, -0.085, 0, 0.131, 0.135, 0.039);
    f.plate(steel, 0, -0.252, 0, 0.13, 0.082, 0.304, 1.12);
    f.box(leather, 0, -0.437, 0.048, 0.207, 0.147, 0.31);
    f.orb(steel, 0, -0.427, 0.126, 0.118, 0.089, 0.161);
    f.box(dark, 0, -0.516, 0.08, 0.23, 0.043, 0.388);
    f.mesh(knee, armor);
    return { thigh, knee };
  });
  const right = arms[0].hand,
    left = arms[1].hand;
  if (role === "Guardian") {
    // Kite shield in left hand, longsword in right.
    for (const s of [-1, 1]) {
      f.rod(edge, [s * 0.32, 0.34, 0.175], [0, -0.49, 0.175], 0.025);
      f.rod(edge, [s * 0.32, 0.34, 0.175], [0, 0.46, 0.175], 0.025);
    }
    const shape = new T.Shape();
    shape.moveTo(0, 0.46);
    shape.lineTo(-0.32, 0.34);
    shape.lineTo(0, -0.49);
    shape.lineTo(0.32, 0.34);
    shape.closePath();
    f.add(
      new T.ExtrudeGeometry(shape, { depth: 0.052, bevelEnabled: false }),
      cloth,
      0,
      0,
      0.115,
    );
    f.box(edge, 0, 0.037, 0.184, 0.053, 0.653, 0.03);
    f.box(edge, 0, 0.176, 0.184, 0.434, 0.049, 0.03);
    f.orb(bright, 0, 0.176, 0.211, 0.061, 0.061, 0.028);
    f.mesh(left, armor);
    f.rod(leather, [0, 0, -0.235], [0, 0, 0.17], 0.038);
    f.orb(edge, 0, 0, -0.245, 0.06, 0.06, 0.06);
    f.box(edge, 0, 0, 0.144, 0.082, 0.39, 0.066);
    // A diamond-section blade with a tapered point and central ridge.
    for (const side of [-1, 1]) {
      const blade = new T.BufferGeometry();
      const half = [
        0, 0, 0.165, 0, 0.086, 0.165, 0, 0.048, 1.05, 0, 0, 0.165, 0, 0.048,
        1.05, 0, 0, 1.22,
      ];
      for (let i = 0; i < half.length; i += 3) {
        if (half[i + 1] === 0 && half[i + 2] < 1.2) half[i] = 0.023;
        half[i + 1] *= side;
      }
      const both = [...half, ...half.map((v, i) => (i % 3 === 0 ? -v : v))];
      blade.setAttribute("position", new T.Float32BufferAttribute(both, 3));
      blade.setIndex(
        side === 1
          ? [0, 1, 2, 3, 4, 5, 8, 7, 6, 11, 10, 9]
          : [2, 1, 0, 5, 4, 3, 6, 7, 8, 9, 10, 11],
      );
      blade.computeVertexNormals();
      f.add(blade, silver, 0, 0, 0);
    }
  } else if (hood) {
    for (const s of [-1, 1]) {
      f.rod(edge, [0, 0, 0], [0, s * 0.4, 0.031], 0.034, 0.029);
      f.rod(edge, [0, s * 0.4, 0.031], [0, s * 0.775, -0.207], 0.029, 0.014);
      f.rod(bright, [0, s * 0.775, -0.207], [0, 0, -0.36], 0.007);
    }
    f.mesh(left, armor);
  } else if (priest) {
    f.rod(edge, [0, -0.81, 0], [0, 1.05, 0], 0.034);
    f.add(new T.TorusGeometry(0.165, 0.033, 6, 16), edge, 0, 1.16, 0);
    for (let j = 0; j < 8; j++) {
      const x = Math.cos((j * pi) / 4),
        y = Math.sin((j * pi) / 4);
      f.rod(
        edge,
        [x * 0.17, 1.16 + y * 0.17, 0],
        [x * 0.27, 1.16 + y * 0.27, 0],
        0.037,
        0.001,
      );
    }
    f.mesh(right, armor);
    f.orb(light, 0, 1.16, 0, 0.088, 0.126, 0.088);
    f.mesh(right, glint);
  } else {
    f.rod(leather, [0, 0, -0.34], [0, 0, 0.91], 0.044);
    f.rod(edge, [0, 0, 0.64], [0, 0, 0.94], 0.059);
    for (const s of [-1, 1]) {
      f.rod(steel, [0, 0, 0.78], [0, s * 0.225, 0.78], 0.069, 0.169);
      f.rod(silver, [0, s * 0.22, 0.59], [0, s * 0.22, 0.962], 0.034);
    }
  }
  if (role === "Guardian" || role === "Reaver") f.mesh(right, armor);
  root.scale.setScalar(id === 15 ? 1.25 : hood ? 0.93 : 1);
  return { root, body, hips, head, cape, legs, arms, role };
}

export function pose(
  k: Knight,
  t: number,
  move = 0,
  swing = 0,
  recoil = 0,
  down = 0,
  stridePhase?: number,
) {
  if ("rest" in k)
    return animateRecruit(k, t, move, swing, recoil, down, stridePhase);
  const breath = Math.sin(t * 2.7) * 0.016;
  k.body.position.y = breath;
  k.body.rotation.set(
    0.05 + move * 0.2 - recoil * 0.34,
    -0.12 + swing * 0.54,
    0,
  );
  k.hips.position.y = 1.01 - 0.075 * move - 0.47 * down;
  k.hips.rotation.set(down * 1.21, 0, 0);
  k.head.rotation.set(
    -0.06 - breath + recoil * 0.35,
    0.105 + Math.cos(t * 1.6) * 0.055,
    0,
  );
  k.cape.rotation.x = move * 0.48 + 0.045 * Math.sin(t * 3);
  k.legs.forEach(({ thigh, knee }, i) => {
    const s = i ? 1 : -1;
    const gait = move * Math.sin(t * 21) * s;
    thigh.rotation.set(
      -0.195 + s * 0.13 + gait * 0.64 - down * 0.95,
      0,
      s * 0.12,
    );
    knee.rotation.x = 0.355 + Math.max(0, -gait) * 0.68 + down * 1.14;
  });
  k.arms.forEach(({ arm, elbow, hand }, i) => {
    const s = i ? 1 : -1;
    arm.rotation.set(-0.08 + s * 0.085 + breath, 0, s * (0.19 + recoil * 0.48));
    elbow.rotation.set(-0.76, 0, 0);
    hand.rotation.set(0.41, 0, 0);
    if (k.role === "Ranger") {
      arm.rotation.x = i ? -1.03 - swing * 0.45 : -0.45 - swing * 0.34;
      arm.rotation.y = i ? -0.22 : 0.38;
      elbow.rotation.x = i ? -0.32 : -1.22;
      hand.rotation.x = -arm.rotation.x - elbow.rotation.x;
    } else if (!i) {
      arm.rotation.x -= swing * 1.53;
      elbow.rotation.x += swing * 0.28;
      hand.rotation.x =
        k.role === "Cleric" ? 0.82 + swing * 0.82 : 0.69 - swing * 0.39;
    } else {
      arm.rotation.x -= 0.22;
      hand.rotation.x = 1.15;
    }
  });
}
