import * as T from "three";
import { Forge, pi } from "../arena/forge";
import { randomFor, noise } from "./land";
import { campaign } from "./realms";
import { groveBelt } from "./capitalGrove";
import { plots } from "./capital";
import { roadside, sealRoad, verge } from "./capitalApproach";
import { masonry } from "./architecture";

export function grounds(
  scene: T.Scene,
  chapter: number,
  court: T.Texture,
  turf: T.Texture,
  wilds: T.Texture,
) {
  const colors = campaign[chapter].land,
    rand = randomFor(7108 + chapter);
  const snow = chapter === 2,
    ash = chapter === 5;
  function slope(x: number, z: number) {
    const radius = Math.hypot(x * 0.94, z * 1.08);
    return (
      Math.max(0, radius - 8.3) *
        (0.118 + 0.055 * noise(x * 1.5, z * 1.1, chapter)) +
      0.03 * Math.sin(x * 5) * Math.cos(z * 4) -
      0.046
    );
  }
  groveBelt(scene, chapter, slope, wilds);
  const earth = new T.PlaneGeometry(72, 72, 224, 224).rotateX(-pi / 2);
  const pos = earth.attributes.position;
  const hues = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setY(i, slope(x, z));
    const a = new T.Color(colors[0]).lerp(
      new T.Color(colors[1]),
      0.5 + noise(x * 2, z * 2, chapter) * 0.13,
    );
    a.lerp(new T.Color(0xfaf0dc), 0.53).multiplyScalar(
      (0.79 + rand() * 0.29) * (Math.hypot(x, z) < 7.3 ? 1 : 0.62),
    );
    a.toArray(hues, i * 3);
  }
  earth.setAttribute("color", new T.BufferAttribute(hues, 3));
  earth.computeVertexNormals();
  turf.repeat.set(12, 12);
  turf.colorSpace = T.NoColorSpace;
  const grass = new T.MeshStandardMaterial({
    map: turf,
    vertexColors: true,
    roughness: 1,
  });
  grass.onBeforeCompile = (shader) => {
    const channel = snow
      ? "vec3(dot(sampledDiffuseColor.rgb,vec3(.3,.55,.15)) * .78 + .48)"
      : ash
        ? "sampledDiffuseColor.rrr * vec3(1.,.51,.37)"
        : "pow(sampledDiffuseColor.rgb,vec3(1.48)) * vec3(1.22, 1.18, 1.02)";
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
     vec4 sampledDiffuseColor=texture2D(map,vMapUv);
     diffuseColor.rgb *= ${channel};
   `,
    );
  };
  const ground = new T.Mesh(earth, grass);
  ground.receiveShadow = true;
  scene.add(ground);
  const showSeals = streets(scene, chapter, court);
  // Broken hills, fir belts and low bushes beyond the streets.
  const rock = new T.InstancedMesh(
    new T.DodecahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ flatShading: true }),
    170,
  );
  const tree = new Forge();
  tree.plate(0x51331f, 0, 0.49, 0, 0.055, 0.098, 0.98, 1, 0, 0, 6);
  for (let k = 0; k < 7; k++) {
    const r = 0.63 - k * 0.066;
    const branch = new T.ConeGeometry(r, 0.83, 18);
    const p = branch.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        z = p.getZ(j);
      const phase = Math.round((Math.atan2(x, z) * 9) / pi);
      const s = phase % 2 ? 0.62 : 1;
      p.setXYZ(
        j,
        x * s,
        p.getY(j) + (phase % 2 ? 0.14 : 0.015 * Math.cos(phase)),
        z * s,
      );
    }
    branch.computeVertexNormals();
    tree.add(
      branch,
      snow
        ? k % 2
          ? 0xcbd6d9
          : 0xe8f7ff
        : k > 4
          ? 0xf9fbb2
          : k > 2
            ? 0xd4e39c
            : 0x9dae98,
      0,
      0.82 + k * 0.252,
      0,
      0,
      k * 1.82,
    );
  }
  const prototype = tree.mesh(
    new T.Group(),
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  const grove = new T.InstancedMesh(
    prototype.geometry,
    prototype.material,
    320,
  );
  const temp = new T.Object3D();
  for (const group of [rock, grove]) {
    group.castShadow = group.receiveShadow = true;
    scene.add(group);
    for (let j = 0; j < group.count; j++) {
      const a = rand() * 2 * pi,
        r =
          group === rock
            ? 8.21 + rand() ** 0.68 * 14
            : 7.7 + rand() ** 1.4 * 10;
      const x = Math.sin(a) * r * 1.07,
        z = Math.cos(a) * r;
      const scale = (0.43 + rand() * 0.73) * (z > 5 ? 0.62 : 1);
      if (group === rock) {
        const h = Math.min(4, Math.max(0, r - 10)) * (0.32 + rand() * 0.55);
        temp.scale.set(0.54 + rand() * 1.32, 0.19 + h, 0.61 + rand() * 0.82);
        group.setColorAt(
          j,
          new T.Color(
            snow ? 0xbcc9dd : ash ? 0x67423b : 0x736d65,
          ).multiplyScalar(0.59 + rand() * 0.62),
        );
      } else {
        temp.scale.set(scale, scale * (0.89 + rand() * 0.5), scale);
        group.setColorAt(
          j,
          snow
            ? new T.Color(0xcedfe9)
            : new T.Color(colors[2])
                .lerp(new T.Color(colors[3]), rand())
                .multiplyScalar(0.8 + rand() * 0.9),
        );
      }
      if (Math.abs(x) < 1.55 && z > 0) temp.scale.setScalar(0.001);
      temp.rotation.set(0.05 * rand(), rand() * pi * 2, 0);
      temp.position.set(x, slope(x, z), z);
      temp.updateMatrix();
      group.setMatrixAt(j, temp.matrix);
    }
  }
  // Broadleaf canopies break up the tree line.
  const crowns = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ flatShading: true }),
    480,
  );
  for (let j = 0; j < 60; j++) {
    const a = rand() * 2 * pi,
      r = 8.25 + rand() * 5,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    const tint = snow
      ? 0xc2d7ea
      : ash
        ? 0x813831
        : j % 4 === 0
          ? 0xc38734
          : colors[3];
    const k = Math.abs(x) < 1.9 && z > 0 ? 0.001 : 0.4 + rand() * 0.72;
    for (let i = 0; i < 8; i++) {
      temp.position.set(
        x + (rand() - 0.5) * k,
        slope(x, z) + k * (0.66 + rand() * 0.63),
        z + (rand() - 0.5) * k,
      );
      temp.scale.setScalar(k * (0.31 + rand() * 0.25));
      temp.updateMatrix();
      crowns.setMatrixAt(j * 8 + i, temp.matrix);
      crowns.setColorAt(
        j * 8 + i,
        new T.Color(tint).multiplyScalar(0.7 + rand() * 0.74),
      );
    }
  }
  crowns.castShadow = crowns.receiveShadow = true;
  scene.add(crowns);
  const bushes = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true }),
    650,
  );
  bushes.castShadow = bushes.receiveShadow = true;
  for (let j = 0; j < bushes.count; j++) {
    const a = rand() * 2 * pi,
      r = 6.9 + rand() * 2.2,
      x = Math.sin(a) * r * 1.06,
      z = Math.cos(a) * r;
    const size = Math.abs(x) < 1.23 && z > 0 ? 0.001 : 0.08 + rand() * 0.37;
    temp.position.set(x, slope(x, z), z);
    temp.scale.set(size, size * 0.81, size);
    temp.updateMatrix();
    bushes.setMatrixAt(j, temp.matrix);
    bushes.setColorAt(
      j,
      new T.Color(
        j % 8 ? colors[3] : snow ? 0xfefeff : 0xd88b44,
      ).multiplyScalar(0.72 + rand() * 0.64),
    );
  }
  scene.add(bushes);
  return showSeals;
}

export function streets(
  scene: T.Object3D,
  chapter: number,
  court: T.Texture,
  approach = 11.44,
) {
  const colors = campaign[chapter].land,
    snow = chapter === 2;
  const paths = new Forge(),
    garden = new Forge();
  const showSeals = sealRoad(scene, garden, chapter);
  const pavingTint = [
    0xdac6a0, 0xacc3a0, 0xc0d9e8, 0xe2dfb6, 0xc9976b, 0xb1847c,
  ][chapter];
  paths.box(
    pavingTint,
    0,
    -0.045,
    0.31 + approach * 0.5,
    1.66,
    0.102,
    approach,
  );
  for (const side of [-1, 1]) {
    const x = side * 2.99;
    paths.box(0xd5c8b7, x, -0.052, -1.47, 0.74, 0.1, 8.48);
    for (const z of [0.99, 2.7])
      paths.box(0xe4cfa8, side * 1.88, -0.055, z, 2.49, 0.102, 0.64);
    for (const z of [-2.46, 0.46, 3.04])
      paths.box(0xc9bea5, side * 4.68, -0.06, z, 3.47, 0.095, 0.46);
    for (
      let j = 0;
      j < Math.min(20, Math.floor((approach - 0.83) / 0.43));
      j++
    ) {
      garden.box(
        0xa1977d,
        0.875 * side,
        0.034,
        1.14 + j * 0.43,
        0.112,
        0.105,
        0.411,
      );
    }
  }
  // The paths stay put even on an empty parcel.
  for (const [x, z] of plots) {
    if (!x) continue;
    for (const s of [-1, 1])
      for (const dx of [-1, 1]) {
        garden.box(
          0x91856a,
          x + dx * 1.17,
          0.029,
          z + s * 0.865,
          0.31,
          0.095,
          0.14,
        );
        garden.box(
          0x91856a,
          x + dx * 1.26,
          0.029,
          z + s * 0.755,
          0.139,
          0.093,
          0.26,
        );
      }
  }
  // The valley has a flat street bed. Lift its shallow side lanes above the terrain.
  const paving = masonry(paths, scene, court);
  if (approach < 10) paving.position.y = 0.019;
  for (const s of [-1, 1]) {
    // Ironhold's paired oak standards bracket the highway outside
    // the building plots. Leave the gate and the central path open.
    if (chapter === 0) {
      const x = s * 4.76,
        z = 4.02,
        gold = 0xe6a348,
        wood = 0x66371c;
      garden.box(0x706455, x, 0.16, z, 0.62, 0.38, 0.63);
      garden.box(0xb4986c, x, 0.41, z, 0.72, 0.125, 0.72);
      garden.box(wood, x, 1.52, z, 0.194, 2.18, 0.21);
      garden.box(wood, x, 2.26, z, 1.51, 0.124, 0.14);
      garden.plate(gold, x, 2.79, z, 0.012, 0.157, 0.41, 1, 0, 0, 6);
      for (const a of [-1, 1]) {
        garden.rod(wood, [x, 1.69, z], [x + a * 0.54, 2.24, z], 0.05);
        garden.box(gold, x + a * 0.71, 2.26, z, 0.08, 0.17, 0.18);
      }
      for (const h of [0.59, 1.65, 2.446])
        garden.box(gold, x, h, z, 0.239, 0.083, 0.237);
      garden.box(0x153768, x, 1.54, z + 0.147, 1.095, 1.38, 0.05);
      for (const a of [-1, 1])
        garden.box(gold, x + a * 0.492, 1.54, z + 0.15, 0.046, 1.38, 0.063);
      garden.box(gold, x, 1.54, z + 0.15, 0.086, 0.847, 0.085);
      garden.box(gold, x, 1.757, z + 0.15, 0.51, 0.077, 0.089);
      garden.box(gold, x, 1.034, z + 0.15, 0.205, 0.205, 0.085, 0, 0, pi / 4);
    } else roadside(garden, chapter, s);
    for (const z of [1.32, 2.34, 4.76]) {
      const x = s * 1.08;
      garden.plate(0x645542, x, 0.28, z, 0.092, 0.147, 0.56);
      garden.plate(0x362622, x, 0.62, z, 0.174, 0.071, 0.19);
      garden.plate(0xff9a32, x, 0.81, z, 0.013, 0.124, 0.27);
    }
    for (const [x, z] of [
      [2.24, 1.81],
      [6.58, -2.61],
      [6.56, 0.54],
      [6.4, 2.72],
    ]) {
      if (chapter > 0) {
        verge(garden, chapter, s * x, z);
        continue;
      }
      // Terracotta planters and layered, uneven branches share the garden batch.
      const trunk = s * x;
      garden.plate(0x65574b, trunk, 0.04, z, 0.405, 0.429, 0.083);
      garden.plate(0x917561, trunk, 0.16, z, 0.387, 0.343, 0.215);
      garden.plate(0xc3a77f, trunk, 0.269, z, 0.415, 0.418, 0.061);
      garden.plate(0x40362e, trunk, 0.306, z, 0.378, 0.378, 0.019);
      garden.rod(0x594133, [trunk, 0.27, z], [trunk, 1.32, z], 0.085, 0.019);
      for (let j = 0; j < 5; j++) {
        const hue = new T.Color(colors[j < 2 ? 2 : 3]).lerp(
          new T.Color(snow ? 0xf0fbff : 0x96a654),
          snow ? 0.14 + j * 0.18 : 0.082 * j,
        );
        const y = 0.475 + j * 0.207,
          radius = 0.343 - 0.043 * j;
        for (let k = 0; k < 6; k++) {
          const a = (k * pi) / 3 + j * 1.72;
          const tip = radius * (0.89 + 0.14 * Math.sin(k * 6.92 + j * 11.7));
          garden.rod(
            hue
              .clone()
              .multiplyScalar(0.79 + 0.14 * Math.cos(a))
              .getHex(),
            [
              trunk + Math.sin(a) * tip * 0.68,
              y - 0.063 * Math.sin(k * 2.7 + j),
              z + Math.cos(a) * tip * 0.68,
            ],
            [trunk, y + 0.431, z],
            tip * 0.54,
            0.008,
          );
        }
      }
    }
  }
  garden.mesh(scene, new T.MeshStandardMaterial({ vertexColors: true }));
  return showSeals;
}
