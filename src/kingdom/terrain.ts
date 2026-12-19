import * as T from "three";
import { Forge, disposeScene } from "../arena/forge";
import { campaign, home, river, type Kind } from "./realms";
import type { World } from "./world";

const stone = 0xc9b290,
  slate = 0x5d5653,
  wood = 0x71442d,
  bronze = 0xebad50;
const reds = [0x942e21, 0x972d4b, 0x713854, 0x8c2638, 0x9e4729, 0xa72813];
const blues = [0x205389, 0x296679, 0x315d8b, 0x0d8273, 0x284772, 0x244562];
function castle(f: Forge, roof: number, built: number[], c: number) {
  const keep =
    c === 3 ? 0xffebc3 : c === 5 ? 0x655457 : c === 4 ? 0xb7a090 : stone;
  const wall = built.includes(6) ? 0.29 : 0.19;
  function turret(x: number, z: number, r: number, h: number) {
    f.plate(keep, x, h / 2, z, r, r * 1.12, h);
    f.plate(slate, x, h * 0.15, z, r * 1.12, r * 1.18, 0.025);
    f.plate(keep, x, h, z, r * 1.16, r * 1.1, 0.07);
    f.plate(roof, x, h + r, z, 0, r * 1.4, r * 2.35);
    f.plate(bronze, x, h + r * 2.16, z, 0.006, 0.014, 0.06);
    for (const a of [-1, 0, 1])
      f.box(
        0x39251d,
        x + Math.sin(a) * r,
        h * 0.8,
        z + Math.cos(a) * r,
        0.015,
        0.048,
        0.012,
        0,
        a,
      );
  }
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) turret(s * 0.27, j * 0.21, 0.066, wall + 0.11);
    f.box(keep, 0.18 * s, wall / 2, 0.21, 0.21, wall, 0.055);
    f.box(keep, s * 0.27, wall / 2, 0, 0.045, wall, 0.41);
    f.box(keep, s * 0.073, wall * 0.59, 0.213, 0.045, wall * 1.18, 0.074);
    f.plate(roof, s * 0.073, wall * 1.18 + 0.04, 0.213, 0, 0.048, 0.09);
    for (let i = 0; i < 6; i++)
      f.box(keep, s * 0.27, wall + 0.02, -0.16 + i * 0.06, 0.047, 0.045, 0.033);
  }
  f.box(keep, 0, wall / 2, -0.21, 0.51, wall, 0.045);
  f.box(wood, 0, 0.064, 0.21, 0.11, 0.128, 0.03);
  f.box(keep, 0, 0.14, 0.21, 0.13, 0.04, 0.05);
  for (let i = -2; i <= 2; i++)
    f.box(bronze, i * 0.021, 0.07, 0.23, 0.004, 0.12, 0.005);
  f.box(keep, 0, 0.16, 0, 0.31, 0.32, 0.2);
  f.plate(roof, 0, 0.38, 0, 0, 0.229, 0.16, 0.75, 0, 0, 4);
  turret(-0.05, -0.08, 0.089, 0.42 + (built.includes(0) ? 0.13 : 0));
  turret(0.11, -0.06, 0.06, 0.36);
  f.rod(wood, [-0.05, 0.44, -0.08], [-0.05, 0.79, -0.08], 0.006);
  f.box(roof, 0.035, 0.747, -0.08, 0.17, 0.085, 0.009);
  f.box(bronze, 0.02, 0.747, -0.074, 0.042, 0.042, 0.007, 0, 0, 0.785);
  for (const id of built) {
    const phi = (id / 9) * Math.PI * 2;
    const x = Math.sin(phi) * 0.44,
      z = Math.cos(phi) * 0.43;
    if (id === 7 || id === 4 || id === 1)
      turret(x, z, 0.064, id === 7 ? 0.44 : 0.26);
    else cottage(f, x, z, roof, 0.75);
  }
}
function cottage(f: Forge, x: number, z: number, roof: number, s = 1) {
  f.box(stone, x, 0.07 * s, z, 0.165 * s, 0.145 * s, 0.15 * s);
  f.box(wood, x, 0.045 * s, z + 0.077 * s, 0.042 * s, 0.09 * s, 0.01);
  for (const sign of [-1, 1]) {
    f.box(
      roof,
      x + sign * 0.055 * s,
      0.177 * s,
      z,
      0.148 * s,
      0.028 * s,
      0.2 * s,
      0,
      0,
      -sign * 0.72,
    );
    f.box(
      bronze,
      x + sign * 0.052 * s,
      0.081 * s,
      z + 0.077 * s,
      0.027 * s,
      0.032 * s,
      0.01,
    );
  }
  f.box(
    slate,
    x + 0.047 * s,
    0.2 * s,
    z - 0.03 * s,
    0.03 * s,
    0.15 * s,
    0.033 * s,
  );
}
function landmark(kind: Kind, c: number, enemy: boolean, built: number[]) {
  const f = new Forge(),
    roof = enemy ? reds[c] : blues[c];
  if (kind === "C") castle(f, roof, built, c);
  else if (kind === "V") {
    for (const [x, z] of [
      [-0.12, -0.08],
      [0.09, -0.135],
      [0.08, 0.07],
    ])
      cottage(f, x, z, 0x9e422d);
  } else if (kind === "T" || kind === "H") {
    const shade = kind === "T" ? 0x8252a9 : 0x148484;
    for (let j = 0; j < 3; j++)
      f.plate(
        stone,
        0,
        0.03 + j * 0.04,
        0,
        0.19 - j * 0.028,
        0.21 - j * 0.028,
        0.05,
      );
    const h = kind === "T" ? 0.34 : 0.17;
    f.plate(stone, 0, h / 2 + 0.1, 0, 0.084, 0.124, h);
    f.plate(bronze, 0, h + 0.1, 0, 0.12, 0.13, 0.05);
    f.plate(shade, 0, h + 0.23, 0, 0, 0.16, 0.24);
    f.add(new T.OctahedronGeometry(0.04), 0xffec8b, 0, h + 0.38, 0);
  } else if (kind === "W") {
    cottage(f, 0, -0.045, wood, 1.3);
    for (let i = 0; i < 4; i++)
      f.rod(
        0x99572b,
        [-0.18, 0.04, 0.11 + i * 0.045],
        [0.1, 0.04, 0.11 + i * 0.045],
        0.024,
      );
    f.box(0xb78a58, 0.18, 0.12, 0, 0.07, 0.24, 0.08);
    for (const a of [0.72, -0.85])
      f.box(0xffebc7, 0.18, 0.24, 0.05, 0.034, 0.34, 0.02, 0, 0, a);
  } else if (kind === "B") {
    for (const x of [-0.11, 0.1]) {
      f.plate(0xb44832, x, 0.104, x * 0.45, 0, 0.168, 0.218, 1, 0, 0, 5);
      f.rod(wood, [x, 0.04, 0], [x, 0.29, 0], 0.011);
    }
  } else if (kind === "R") {
    for (let i = 0; i < 4; i++) {
      f.plate(
        stone,
        (i - 1.5) * 0.1,
        0.12,
        0,
        0.034,
        0.045,
        i === 0 ? 0.12 : 0.275,
      );
    }
    f.box(stone, 0.05, 0.285, 0, 0.32, 0.055, 0.107);
    f.box(stone, -0.14, 0.033, 0.1, 0.24, 0.062, 0.1, 0, 0.32);
  } else {
    const high = kind === "D" || kind === "F";
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28;
      f.add(
        new T.DodecahedronGeometry(0.15).scale(1, high ? 1.95 : 1.04, 1),
        i % 2 ? 0x685d54 : slate,
        0.14 * Math.cos(a),
        0.04,
        0.12 * Math.sin(a) - 0.09,
        0,
        i,
        0.3,
      );
    }
    f.box(0x171519, 0, 0.08, 0.148, 0.17, 0.16, 0.07);
    for (const side of [-1, 1])
      f.box(wood, side * 0.09, 0.093, 0.162, 0.029, 0.185, 0.07);
    f.box(wood, 0, 0.18, 0.16, 0.24, 0.04, 0.08);
    for (const j of [-1, 0, 1])
      f.add(
        new T.OctahedronGeometry(0.05).scale(1, 1.68, 1),
        kind === "G"
          ? 0xffc239
          : kind === "S"
            ? 0xf2eed9
            : high
              ? 0xff5824
              : 0x8cabb5,
        j * 0.1,
        0.16 + (high ? 0.12 : 0),
        0.09,
        0,
        0,
        -j * 0.45,
      );
  }
  return f;
}

// Orthographic projection matches the SVG road overlay in Atlas.
export function landscape(canvas: HTMLCanvasElement, w: World, town: boolean) {
  const c = w.chapter,
    palette = campaign[c].land;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4.95, 4.95, 2.574, -2.574, 0.01, 55);
  scene.background = new T.Color(palette[4]);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.88,
  });
  const light = new T.DirectionalLight(palette[5], 3.05);
  const origin = w.map[18];
  const cx = town ? origin.x : 4,
    cz = town ? origin.z : 2;
  scene.add(
    new T.HemisphereLight(0xfff8ea, 0x8894af, 1.68),
    light,
    light.target,
  );
  light.target.position.set(cx, 0, cz);
  light.position.set(cx - 6, 9, cz + 4);
  light.castShadow = true;
  const radius = town ? 2 : 6.4;
  Object.assign(light.shadow.camera, {
    left: -radius,
    right: radius,
    top: radius,
    bottom: -radius,
    near: 0.1,
    far: 30,
  });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.002;
  light.shadow.bias = -0.0002;
  let seed = 8123 + c * 739;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function ground(x: number, z: number) {
    const bank = Math.abs(x - river(c, z));
    const hill = Math.min(
      1,
      Math.max(0, Math.abs(z - 2) - 2.36, Math.abs(x - 4) - 4.42),
    );
    return (
      (bank < 0.155 ? -0.09 : 0) + hill * (0.1 + 0.23 * Math.sin(x * 3) ** 2)
    );
  }
  const mesh = new T.PlaneGeometry(12, 9, 150, 108)
    .rotateX(-Math.PI / 2)
    .translate(4, 0, 2);
  const pos = mesh.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, ground(x, z) - 0.014 + rand() * 0.015);
    const tint =
      0.42 +
      Math.sin(x * 4.4 + Math.cos(z * 4)) * 0.17 +
      Math.sin(z * 3 + x) * 0.17 +
      rand() * 0.18;
    const color = new T.Color(palette[0]).lerp(new T.Color(palette[1]), tint);
    if (Math.abs(x - river(c, z)) < 0.24)
      color.lerp(new T.Color(0xe4c886), 0.48);
    colors.push(...color.toArray());
  }
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  const earth = new T.Mesh(mesh, material);
  earth.receiveShadow = true;
  scene.add(earth);
  const water = new T.Mesh(
    new T.PlaneGeometry(13, 10),
    new T.MeshStandardMaterial({ color: palette[4], roughness: 0.3 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(4, -0.038, 2);
  water.receiveShadow = true;
  scene.add(water);
  const road = new Forge(),
    routes: number[][] = [];
  for (const [i, a] of w.map.entries())
    for (const j of a.links) {
      if (j < i) continue;
      const b = w.map[j],
        dx = b.x - a.x,
        dz = b.z - a.z;
      const span = Math.hypot(dx, dz),
        angle = -Math.atan2(dz, dx);
      routes.push([a.x, a.z, dx, dz]);
      road.box(
        0xa1865b,
        a.x + dx / 2,
        0.002,
        a.z + dz / 2,
        span,
        0.012,
        0.075,
        0,
        angle,
      );
      if (i % 9 === 4 && j === i + 1) {
        const x = river(c, a.z),
          z = a.z + (dz * (x - a.x)) / dx;
        for (let k = -6; k <= 6; k++)
          road.box(
            k % 2 ? 0x915c35 : 0xaf8758,
            x + k * 0.044,
            0.014,
            z + (k * 0.044 * dz) / dx,
            0.042,
            0.03,
            0.19,
            0,
            angle,
          );
        for (const side of [-1, 1])
          road.box(
            wood,
            x,
            0.058,
            z + side * 0.09,
            0.55,
            0.033,
            0.016,
            0,
            angle,
          );
      }
    }
  road.mesh(scene, material);
  const nature = new Forge();
  for (let n = 0; n < 3500; n++) {
    const x = -1.24 + rand() * 10.48,
      z = -1.95 + rand() * 7.8;
    if (Math.abs(x - river(c, z)) < 0.235) continue;
    if (
      w.map.some(
        (v) =>
          (v.x - x) ** 2 + (v.z - z) ** 2 < (v.kind === "C" ? 0.27 : 0.074),
      )
    )
      continue;
    if (
      routes.some(([a, b, dx, dz]) => {
        const k = Math.max(
          0,
          Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)),
        );
        return (x - a - k * dx) ** 2 + (z - b - k * dz) ** 2 < 0.014;
      })
    )
      continue;
    const y = ground(x, z),
      r = 0.053 + rand() * 0.102;
    if (
      y > 0.01 ||
      (Math.sin(x * 3 + z * 2) > 0.84 && rand() < (c === 4 ? 0.84 : 0.28))
    ) {
      const h = r * (y > 0.01 ? 5.7 : 2.4);
      nature.plate(
        c === 5 ? 0x43333a : 0x716c62,
        x,
        y + h * 0.33,
        z,
        0,
        r * 1.53,
        h,
        1,
        0,
        0.15,
        6,
      );
      if (c === 2 || h > 0.58)
        nature.plate(
          c === 5 ? 0xe45118 : 0xe9ebdb,
          x - 0.05 * h,
          y + h * 0.69,
          z,
          0,
          r * 0.5,
          h * 0.31,
          1,
          0,
          0.15,
          6,
        );
    } else if (
      Math.sin(x * 4 + z * 4.5) + Math.cos(z * 5) + rand() >
      (c === 1 ? -0.7 : 0.45)
    ) {
      const tone = rand() < 0.48 ? palette[2] : palette[3];
      if (c === 3) {
        // The Court grows under rounded crowns of pale gold and jade.
        nature.plate(wood, x, y + r * 0.6, z, r * 0.12, r * 0.21, r * 1.3);
        nature.add(
          new T.DodecahedronGeometry(r * 0.89),
          n % 6 === 0 ? 0xffce84 : tone,
          x,
          y + r * 1.65,
          z,
        );
        nature.add(
          new T.DodecahedronGeometry(r * 0.61),
          n % 6 === 0 ? 0xffeda0 : 0x9aca64,
          x + r * 0.23,
          y + r * 2.06,
          z,
        );
      } else if (c === 4 || c === 5) {
        // Mineral pillars follow the deep roads and the volcanic river.
        const basalt = c === 4 ? 0x685555 : 0x413338;
        nature.plate(
          basalt,
          x,
          y + r * 0.65,
          z,
          r * 0.5,
          r * 0.7,
          r * 1.4,
          1,
          0,
          0,
          5,
        );
        nature.plate(
          basalt,
          x + r * 0.48,
          y + r * 0.45,
          z + r * 0.23,
          r * 0.31,
          r * 0.37,
          r,
          1,
          0,
          0,
          5,
        );
        if (n % 4 === 0)
          nature.plate(
            c === 4 ? 0x66ccca : 0xff6a26,
            x,
            y + r * 1.54,
            z,
            0,
            r * 0.37,
            r * 0.76,
            1,
            0,
            0.12,
            5,
          );
      } else {
        nature.plate(tone, x, y + r * 0.76, z, 0, r * 0.7, r * 2.1, 1, 0, 0, 6);
        nature.plate(
          c === 2 ? 0xd4e7e5 : tone,
          x,
          y + r * 1.42,
          z,
          0,
          r * 0.54,
          r * 1.8,
          1,
          0,
          0,
          6,
        );
      }
    } else if (n % 4 === 0)
      nature.add(new T.DodecahedronGeometry(r * 0.24), palette[3], x, y, z);
  }
  nature.mesh(scene, material);
  const pieces = w.map.map((p, i) => {
    const model = landmark(
      p.kind,
      c,
      i === 26,
      w.sides[i === 26 ? 1 : 0].built,
    ).mesh(scene, material);
    model.position.set(p.x, 0.01, p.z);
    return model;
  });
  let buildings = w.sides.map((s) => s.built.length);
  function draw() {
    renderer.render(scene, camera);
  }
  function update(next: World) {
    for (const [i, id] of home.entries()) {
      if (buildings[i] === next.sides[i].built.length) continue;
      pieces[id].geometry.dispose();
      scene.remove(pieces[id]);
      pieces[id] = landmark("C", c, id === 26, next.sides[i].built).mesh(
        scene,
        material,
      );
      pieces[id].position.set(w.map[id].x, 0.01, w.map[id].z);
      buildings[i] = next.sides[i].built.length;
    }
    pieces.forEach((v, i) => {
      v.visible = next.sides[0].seen.includes(i);
    });
    draw();
  }
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(Math.min(width, 2400), Math.min(height, 1500), false);
    if (town) {
      const a = width / height;
      camera.top = 0.68;
      camera.bottom = -0.68;
      camera.left = -a * 0.68;
      camera.right = a * 0.68;
      camera.position.set(cx + 1.6, 1.6, cz + 2.3);
      camera.lookAt(cx, 0.2, cz);
      camera.setViewOffset(width, height, -0.14 * width, 0, width, height);
    } else {
      const dy = 5.148 / 6.4;
      camera.position.set(4, dy * 12, 2 + Math.sqrt(1 - dy * dy) * 12);
      camera.lookAt(4, 0, 2);
    }
    camera.updateProjectionMatrix();
    draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  update(w);
  canvas.dataset.terrain = "ready";
  return {
    update,
    dispose() {
      observer.disconnect();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      delete canvas.dataset.terrain;
    },
  };
}
