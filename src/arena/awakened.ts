import * as T from "three";
import { heirlooms } from "../kingdom/heirlooms";
// Measurements are in the original GLB's grip / setting coordinates.
// Keep the extra metal behind the focal stone and clear of hands and bowstrings.
const sockets = {
  coalheart: [0, 0.12, -0.015, 0.145],
  sunderspark: [0, 0.83, -0.025, 0.23],
  thornwake: [-0.07, 0.42, 0.015, 0.11],
  vesper: [0, 0.565, -0.01, 0.185],
  rimewall: [0, 0.01, 0.177, 0.269],
  signet: [0, 0, 1.08, 0.61],
  reliquary: [0, 0, -0.045, 0.89],
};
export const heirloomLight = [
  0x86eeff, 0xffa335, 0x93d9aa, 0x86ccff, 0xff5e29, 0xd18dff, 0xff4930,
  0xc780ff, 0xeeeeff, 0xf2b962, 0x99deff, 0xf2fcff, 0x5cffff, 0xc9a3ff,
  0x82e0ff, 0x8bfaba, 0xb0f2c0, 0xffcc48, 0xffe491, 0x50ffa6, 0xffae55,
  0xffd485, 0xe9f7ff, 0xff5e25, 0xffc479, 0x8bea54, 0x81d8ff, 0xff5b28,
  0xffc469, 0x93ff4f,
];
export function ascend(model: T.Object3D, index: number) {
  const kind = heirlooms[index][1],
    [x, y, z, r] = sockets[kind];
  const color = new T.Color(heirloomLight[index]);
  const crown = new T.Mesh(
    new T.TorusGeometry(1, 0.026, 6, 56),
    new T.MeshStandardMaterial({
      color: 0xffcc79,
      emissive: color,
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.27,
    }),
  );
  crown.name = "Awakened " + heirlooms[index][0];
  crown.position.set(x, y, z);
  crown.scale.setScalar(r);
  model.add(crown);
  // Two engraved bands carry a distinct constellation for every artifact.
  const count = 6 + (index % 7);
  const line: number[] = [];
  const point = (a: number, r: number) => [
    r * Math.cos(a),
    r * Math.sin(a),
    0.018,
  ];
  for (let j = 0; j < count * 4; j++) {
    const a = (j * Math.PI) / (count * 2),
      delta = 0.42 / count;
    line.push(...point(a - delta, 0.92), ...point(a + delta, 0.92));
    if (j % 2 === 0)
      line.push(
        ...point(a - delta, 1.04),
        ...point(a, 1.12),
        ...point(a, 1.12),
        ...point(a + delta, 1.04),
      );
    else line.push(...point(a, 0.79), ...point(a, 0.88));
  }
  const etch = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(line, 3),
    ),
    new T.LineBasicMaterial({
      color: color.clone().multiplyScalar(2),
      transparent: true,
      opacity: 0.88,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  crown.add(etch);
  const facets = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.85,
      metalness: 0.48,
      roughness: 0.14,
    }),
    count,
  );
  const jig = new T.Object3D();
  for (let n = 0; n < count; n++) {
    const a = (2 * Math.PI * n) / count + Math.PI / 2;
    jig.position.set(Math.cos(a) * 1.13, Math.sin(a) * 1.13, 0);
    jig.scale.set(0.18 + ((index >> (n % 5)) & 1) * 0.14, 0.062, 0.1);
    jig.rotation.z = a;
    jig.updateMatrix();
    facets.setMatrixAt(n, jig.matrix);
  }
  crown.add(facets);
  const sparks = Array.from({ length: 44 }, (_, j) => [
    j * 2.39996,
    1.08 + 0.6 * Math.sin(j * 3.1),
    Math.sin(j) * 0.25,
  ]);
  const pos = new T.Float32BufferAttribute(
    new Float32Array(sparks.length * 3),
    3,
  );
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute("position", pos),
    new T.PointsMaterial({
      color: color.clone().multiplyScalar(2),
      size: 2.1,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.76,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const still =
    typeof matchMedia !== "undefined" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  dust.frustumCulled = false;
  function flow(t: number) {
    sparks.forEach(([a, d, z], j) => {
      const f = (t * 0.24 + j * 0.237) % 1,
        theta = a + t * (0.12 + z);
      pos.setXYZ(
        j,
        Math.cos(theta) * d,
        Math.sin(theta) * d + f * 0.85,
        z + 0.16 * Math.sin(theta),
      );
    });
    pos.needsUpdate = true;
    etch.material.opacity = 0.7 + 0.26 * Math.sin(t * 2.5);
  }
  flow(0);
  if (!still) dust.onBeforeRender = () => flow(performance.now() * 0.001);
  crown.add(dust);
  return crown;
}
