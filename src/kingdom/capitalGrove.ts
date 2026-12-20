import * as T from "three";
import { randomFor } from "./land";

// A belt of painted crowns over solid, shadow-casting firs. Keep each stand
// rooted on its hillside and facing the viewer as the camera orbits.
export function groveBelt(
  scene: T.Scene,
  chapter: number,
  slope: (x: number, z: number) => number,
  map: T.Texture,
) {
  const rand = randomFor(3947 + chapter);
  const geometry = new T.PlaneGeometry(1, 1);
  const material = new T.MeshBasicMaterial({ map, alphaTest: 0.47 });
  const grove = new T.InstancedMesh(geometry, material, 252);
  const variants = new T.InstancedBufferAttribute(
    new Float32Array(grove.count * 4),
    4,
  );
  geometry.setAttribute("groveRegion", variants);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec4 groveRegion;\n" +
      shader.vertexShader
        .replace(
          "#include <uv_vertex>",
          "#include <uv_vertex>\n vMapUv=groveRegion.xy+vMapUv*groveRegion.zw;",
        )
        .replace(
          "#include <project_vertex>",
          `
      vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
      float size = length(instanceMatrix[0].xyz);
      mvPosition.xy += vec2(position.x,position.y+.37)*size;
      gl_Position=projectionMatrix*mvPosition;
    `,
        );
  };
  const instance = new T.Object3D();
  const xs = [0, 415, 831, 1254],
    ys = [0, 412, 814, 1254];
  for (let i = 0; i < grove.count; i++) {
    const a = rand() * Math.PI * 2;
    const distant = i < 65;
    const r = distant ? 13 + rand() * 5 : 8.28 + rand() ** 1.58 * 5;
    const x = r * Math.sin(a) * 1.05,
      z = r * Math.cos(a);
    const v = rand();
    const tile = distant
      ? chapter === 5
        ? 8
        : chapter === 2
          ? 7
          : 6
      : [
          v < 0.55 ? 0 : v < 0.84 ? 1 : 2,
          v < 0.6 ? 4 : 0,
          3,
          v < 0.49 ? 5 : 1,
          v < 0.4 ? 2 : 0,
          4,
        ][chapter];
    const row = Math.floor(tile / 3),
      col = tile % 3;
    const mirrored = rand() < 0.5;
    variants.setXYZW(
      i,
      (xs[col + (mirrored ? 1 : 0)] + (mirrored ? -4 : 4)) / 1254,
      1 - (ys[row + 1] - 4) / 1254,
      ((xs[col + 1] - xs[col] - 8) / 1254) * (mirrored ? -1 : 1),
      (ys[row + 1] - ys[row] - 8) / 1254,
    );
    instance.position.set(x, slope(x, z), z);
    const size = distant ? 4 + rand() * 3 : 1.55 + rand() * 1.64;
    instance.scale.setScalar(
      z > 0 && Math.abs(x) < 2 ? 0.001 : size * (z > 4 ? 0.6 : 1),
    );
    instance.updateMatrix();
    grove.setMatrixAt(i, instance.matrix);
    grove.setColorAt(
      i,
      new T.Color(chapter === 2 ? 0xd4e4ff : 0xffe6cc).multiplyScalar(
        (distant ? 0.49 : 0.65) + rand() * 0.31,
      ),
    );
  }
  scene.add(grove);
}

// Soften the foot of a building in all weather, including the unlit side.
export function foundation(parent: T.Object3D, id: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const g = canvas.getContext("2d")!;
  const gradient = g.createRadialGradient(48, 48, 1, 48, 48, 48);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.58, "#fffe");
  gradient.addColorStop(1, "#fff0");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 96, 96);
  const shade = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      color: 0x140e0b,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    }),
  );
  shade.scale.set(
    id === 6 ? 15 : id === 9 ? 8.7 : 4,
    id === 6 ? 1.66 : id === 9 ? 7.34 : 3,
    1,
  );
  shade.position.set(0, 0.018, id === 9 ? -2.39 : 0);
  shade.rotation.x = -Math.PI / 2;
  parent.add(shade);
}
