import * as T from "three";
import { texture } from "./effects";
import { Forge, pi } from "./forge";

// Bake a contact footprint for each resting pose once
// in model space, including the tip of a planted weapon and the dragon's tail.
function contact(root: T.Object3D, radius: number) {
  const size = 256;
  const scale = size / (2 * radius);
  const reach = 0.28;
  const heights = new Float32Array(size * size).fill(reach);
  const p = new T.Vector3(),
    bounds = new T.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.castShadow) return;
    const geo = o.geometry as T.BufferGeometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (bounds.copy(geo.boundingBox!).applyMatrix4(o.matrixWorld).min.y > reach)
      return;
    const positions = geo.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(o.matrixWorld);
      if (p.y > reach) continue;
      const x = Math.floor(p.x * scale + size / 2),
        y = Math.floor(p.z * scale + size / 2);
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const index = y * size + x;
      heights[index] = Math.min(heights[index], Math.max(0, p.y));
    }
  });
  const map = texture(size, (c) => {
    c.fillStyle = "black";
    const shadow = document.createElement("canvas");
    shadow.width = shadow.height = size;
    const brush = shadow.getContext("2d")!;
    // Broader, softer shadows for objects further from the floor.
    for (const [h, padding, blur, opacity] of [
      [0.28, 0.11, 0.086, 0.42],
      [0.12, 0.041, 0.045, 0.63],
      [0.043, 0.017, 0.014, 0.91],
    ]) {
      brush.clearRect(0, 0, size, size);
      brush.beginPath();
      for (let i = 0; i < heights.length; i++) {
        if (heights[i] >= h) continue;
        const x = i % size,
          y = Math.floor(i / size);
        brush.moveTo(x + padding * scale, y);
        brush.arc(x, y, padding * scale, 0, 2 * pi);
      }
      brush.fill();
      c.filter = "blur(" + blur * scale + "px)";
      c.globalAlpha = opacity;
      c.drawImage(shadow, 0, 0);
    }
  });
  const shade = new T.Mesh(
    new T.CircleGeometry(radius, 96),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map,
      toneMapped: false,
    }),
  );
  shade.rotation.x = -pi / 2;
  shade.position.y = 0.002;
  root.add(shade);
  return shade;
}

function stone() {
  const map = texture(512, (c) => {
    let seed = 8735;
    const random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    // Layer differently sized flecks, veins and worn chisel marks in slate.
    c.fillStyle = "#33353c";
    c.fillRect(0, 0, 512, 512);
    for (const step of [64, 16, 4, 1]) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 512 / step;
      const a = tile.getContext("2d")!;
      const pixels = a.createImageData(tile.width, tile.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const value = random() * 128;
        pixels.data.set([value * 0.94, value * 0.97, value, 255], i);
      }
      a.putImageData(pixels, 0, 0);
      c.globalAlpha = step === 1 ? 0.34 : 0.22;
      c.drawImage(tile, 0, 0, 512, 512);
    }
    c.globalAlpha = 1;
    c.translate(256, 256);
    for (let i = 0; i < 65; i++) {
      c.rotate(random() * pi);
      const x = random() * 420 - 210;
      c.beginPath();
      c.moveTo(x, -250);
      let offset = x;
      for (let y = -240; y < 260; y += 7) {
        offset += random() * 10 - 5;
        c.lineTo(offset, y);
      }
      c.strokeStyle = i % 3 ? "#1b191637" : "#dfd6b026";
      c.lineWidth = random() * 1.25;
      c.stroke();
    }
    for (let i = 0; i < 48; i++) {
      c.rotate(pi / 24);
      c.beginPath();
      c.moveTo(208, 0);
      c.lineTo(219, i % 4 ? 4 : 9);
      c.lineTo(231, 0);
      c.lineTo(219, i % 4 ? -4 : -9);
      c.closePath();
      c.strokeStyle = "#c59a62";
      c.lineWidth = 1.65;
      c.stroke();
      if (!(i % 4)) {
        c.fillStyle = "#b68e57";
        c.fillRect(216, -2, 6, 4);
      }
    }
  });
  map.anisotropy = 4;
  return map;
}

export function plinth(scene: T.Scene, root: T.Object3D, dragon: boolean) {
  const stand = new Forge();
  stand.plate(0x282731, 0, -0.076, 0, 0.83, 0.85, 0.032, 1, 0, 0, 96);
  stand.plate(0x997142, 0, -0.059, 0, 0.826, 0.837, 0.009, 1, 0, 0, 96);
  stand.plate(0x201e21, 0, -0.04, 0, 0.807, 0.815, 0.03, 1, 0, 0, 96);
  stand.plate(0x53463c, 0, -0.015, 0, 0.782, 0.819, 0.026, 1, 0, 0, 96);
  for (const r of [0.613, 0.623, 0.728, 0.746, 0.782]) {
    stand.add(
      new T.TorusGeometry(r, r === 0.782 ? 0.006 : 0.0026, 6, 96),
      0xad8454,
      0,
      0,
      0,
      pi / 2,
    );
  }
  const base = stand.mesh(
    scene,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.55,
      roughness: 0.53,
    }),
  );
  const map = stone();
  const top = new T.Mesh(
    new T.CircleGeometry(0.782, 96),
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.0025,
      roughness: 0.82,
    }),
  );
  top.receiveShadow = true;
  top.rotation.x = -pi / 2;
  base.add(top);
  const scale = dragon ? 1.72 : 1;
  base.scale.set(scale, 1, scale);
  const idle = contact(root, 0.78 * scale);
  let guard: typeof idle | undefined;
  return (ready: boolean) => {
    if (ready && !guard) {
      // Contact is baked in the neutral root orientation, then follows
      // the turntable. The user can change pose at any rotation.
      const angle = root.rotation.y;
      root.rotation.y = 0;
      guard = contact(root, 0.78 * scale);
      root.rotation.y = angle;
    }
    idle.visible = !ready;
    if (guard) guard.visible = ready;
  };
}
