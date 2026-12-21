import * as T from "three";

// Curved strips with darker bases. Only the tips take the full wind.
// A single batch keeps the thousands of leaves off the draw-call budget.
export function verge(parent: T.Object3D, land: string, random: () => number) {
  const trail = land === "road",
    dead = land === "crypt" || land === "eternal",
    elf = land === "lethwyn";
  const geometry = new T.BufferGeometry();
  const coords: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const palette = (
    trail
      ? [0xbe963d, 0x948337, 0x617126, 0x85803b, 0xb98c42]
      : dead
        ? [0x463926, 0x776136, 0x54522e, 0x444632, 0x776342]
        : elf
          ? [0x154238, 0x377c48, 0x589f51, 0x336337, 0x8db85e]
          : [0x1e3324, 0x46562f, 0x5d7826, 0x2a4926, 0x7d913f]
  ).map((n) => new T.Color(n));
  const blossom = new T.Color(
    elf ? 0xffbace : dead ? 0xe4c9a0 : trail ? 0xffc345 : 0xe88e48,
  );
  function blade(
    x: number,
    z: number,
    y: number,
    angle: number,
    reach: number,
    rise: number,
    curl: number,
    width: number,
    color: T.Color,
    light: number,
  ) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const start = coords.length / 3;
    for (let j = 0; j <= 3; j++) {
      const u = j / 3;
      const radius = width * [0.36, 1, 0.77, 0.015][j];
      const along = reach * u * (0.48 + 0.52 * u);
      const value = light * (0.22 + 0.78 * u);
      for (const side of [-1, 1]) {
        coords.push(
          x + dx * along - dz * side * radius,
          y + rise * u + curl * u * (1 - u),
          z + dz * along + dx * side * radius,
        );
        colors.push(value * color.r, value * color.g, value * color.b);
      }
      if (j === 0) continue;
      const k = start + j * 2;
      indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
    }
  }
  const tau = Math.PI * 2;
  for (let i = 0; i < (trail ? 610 : 455); i++) {
    const a = tau * random(),
      r = 5.1 + random() * 2;
    const x = trail ? (random() - 0.5) * 17 : Math.cos(a) * r * 1.25;
    const z = trail
      ? (i % 2 ? 1 : -1) * (3.52 + random() * 2.9 + 0.3 * Math.sin(x * 2))
      : Math.sin(a) * r;
    if (land === "crypt" && Math.abs(z) < 4.9) continue;
    const spread = 0.45 + random() * 0.83;
    const height = spread * (trail ? 0.38 : 0.63);
    const color = palette[i % 5];
    const count = trail ? 13 : 9;
    for (let k = 0; k < count; k++) {
      const dir = 2.4 * k + a,
        len = 0.5 + random() * 0.62;
      blade(
        x + 0.14 * Math.sin(k),
        z + 0.14 * Math.cos(k),
        -0.03,
        dir,
        height * (trail ? 0.4 : 0.86) * len,
        height * (0.25 + random() * 0.75),
        height * (trail ? 0.45 : 1.04),
        spread * (trail ? 0.014 : 0.055) * len,
        color,
        0.52 + random() * 0.67,
      );
    }
    if (i % 6 === 0) {
      const y = height * 0.85,
        stem = 0.041;
      blade(x, z, -0.01, 0, stem, y, 0.015, 0.009, color, 0.82);
      for (let j = 0; j < 5; j++)
        blade(
          x + stem,
          z,
          y - 0.016,
          (tau * j) / 5,
          0.065,
          0.037,
          0.035,
          0.024,
          blossom,
          1.34,
        );
    }
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const seconds = { value: 0 };
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = seconds;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   float gust=sin(position.x*1.9+position.z+1.6*seconds)+.34*sin(3.43*seconds-position.z*2.);
   transformed.xz+=position.y*position.y*vec2(.09,.041)*gust;`,
      );
  };
  const mesh = new T.Mesh(geometry, mat);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return (time: number) => {
    seconds.value = time;
  };
}

// Each crown has several pitched, curved boughs around a single trunk.
// Alpha testing preserves the depth and shadows of the leaves.
export function canopy(
  parent: T.Group,
  trees: T.Vector3[],
  map: T.Texture,
  elf: boolean,
  random: () => number,
) {
  const branch = new T.PlaneGeometry(1, 1, 6, 6);
  const p = branch.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setXYZ(i, x, -0.62 * (x * x + y * y), -y);
  }
  branch.computeVertexNormals();
  const seconds = { value: 0 };
  const mat = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.47,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = seconds;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
   vec3 anchor=instanceMatrix[3].xyz;
   float t=seconds*1.35+anchor.x*.85+anchor.z*2.7;
   transformed.y+=dot(position.xz,position.xz)*(.046*sin(t)+.027*sin(t*2.7+position.z*7.));
   transformed.x+=.018*cos(t+position.x*2.);`,
      );
  };
  const count = 5;
  const mesh = new T.InstancedMesh(branch, mat, trees.length * count);
  const node = new T.Object3D();
  trees.forEach(({ x, y, z }, i) => {
    for (let j = 0; j < count; j++) {
      const a = i * 3.83 + j * 2.4,
        r = j === 0 ? 0 : 0.65;
      node.position.set(
        x + r * Math.sin(a),
        y + (j === 0 ? 0.34 : -0.25 + random() * 0.44),
        z + r * Math.cos(a),
      );
      node.rotation.set(0.38 * random(), a, 0.81 * (random() - 0.5), "YXZ");
      const d = (j === 0 ? 2.36 : 1.55) + random() * 0.62;
      node.scale.set(d, d, d * 0.97);
      node.updateMatrix();
      mesh.setMatrixAt(i * count + j, node.matrix);
      const color = new T.Color(elf ? 0x649faa : 0x888a72);
      mesh.setColorAt(
        i * count + j,
        color.multiplyScalar((j === 0 ? 0.94 : 0.43) + random() * 0.31),
      );
    }
  });
  mesh.receiveShadow = mesh.castShadow = true;
  parent.add(mesh);
  return (time: number) => {
    seconds.value = time;
  };
}
