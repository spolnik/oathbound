import * as T from "three";
import { Forge, pi } from "./forge";
import { texture, sparks, flame, glow } from "./effects";

export async function stoneMaps() {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(
    ["court", "masonry"].map((name) => loader.loadAsync("/" + name + ".webp")),
  );
  for (const image of maps) {
    image.wrapS = image.wrapT = T.MirroredRepeatWrapping;
    image.anisotropy = 4;
    image.colorSpace = T.SRGBColorSpace;
  }
  return maps;
}

// Project stone by world dimensions so arch blocks, stairs and walls
// share the same masonry scale even after they are batched together.
export function stonework(f: Forge, scene: T.Object3D, map: T.Texture) {
  const mesh = f.mesh(
    scene,
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: 0.035,
      vertexColors: true,
      roughness: 0.9,
    }),
  );
  const geo = mesh.geometry;
  const { position: p, normal: n } = geo.attributes;
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.6;
    uv.setXY(
      i,
      (side ? p.getZ(i) : p.getX(i)) / 5.4,
      (Math.abs(n.getY(i)) > 0.6 ? p.getZ(i) : p.getY(i)) / 3.6,
    );
  }
  geo.setAttribute("uv", uv);
  return mesh;
}

function standard(scene: T.Object3D, x: number, z: number) {
  const map = texture(256, (c) => {
    c.fillStyle = "#751728";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#d7a85b";
    c.lineWidth = 4;
    c.strokeRect(12, 6, 232, 241);
    c.fillStyle = "#e2be77";
    c.translate(128, 115);
    for (let i = 0; i < 8; i++) {
      c.rotate(pi / 4);
      c.beginPath();
      c.moveTo(-14, 0);
      c.lineTo(0, i % 2 ? 54 : 79);
      c.lineTo(14, 0);
      c.fill();
    }
    c.fillStyle = "#682124";
    c.beginPath();
    c.arc(0, 0, 10, 0, 2 * pi);
    c.fill();
    for (let x = -128; x <= 128; x++) {
      c.fillStyle = "rgba(13,5,8," + (0.22 + 0.18 * Math.cos(x * 0.095)) + ")";
      c.fillRect(x, -120, 1, 256);
    }
  });
  const geo = new T.PlaneGeometry(1.02, 2.4, 32, 12);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      v = p.getY(i);
    p.setXYZ(
      i,
      u,
      v - (0.65 * (0.51 - Math.abs(u)) * (1.2 - v)) / 2.4,
      0.06 * Math.sin(22 * u) + 0.04 * Math.sin(v * 3),
    );
  }
  geo.computeVertexNormals();
  const cloth = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map, side: T.DoubleSide }),
  );
  cloth.position.set(x, 2.31, z);
  scene.add(cloth);
}

export function court(
  scene: T.Scene,
  map: T.Texture,
  chapter: number,
  [paving, wall]: T.Texture[],
) {
  const ground = new T.Mesh(
    new T.PlaneGeometry(36, 36),
    new T.MeshStandardMaterial({
      map: paving,
      bumpMap: paving,
      bumpScale: 0.019,
      roughness: 0.83,
      color: [0xb8bdc7, 0xa5adbc, 0xa7bdd7, 0x96bfac, 0x818497, 0xad7060][
        chapter
      ],
    }),
  );
  paving.repeat.setScalar(2.4);
  paving.offset.setScalar(-0.7);
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const fortress = new T.Group();
  scene.add(fortress);
  const rear = new Forge(),
    side = new Forge(),
    iron = new Forge();
  const ash = [0xbbc5d0, 0xbbc5d0, 0xbbc5d0, 0xdad7b5, 0x6d7080, 0x4b3935][
      chapter
    ],
    trim = [0xf5ebd2, 0xf5ebd2, 0xf5ebd2, 0xffdc81, 0xd48a48, 0xb85b34][
      chapter
    ],
    black = 0x17141a,
    brass = 0xb08950;
  // Gatehouse, recessed arch and raised portcullis.
  rear.box(ash, 0, 3, -7.42, 32, 6.2, 1.08);
  rear.box(0x171921, 0, 1.6, -6.84, 3.8, 3.2, 0.14);
  rear.add(new T.CircleGeometry(1.9, 36, 0, pi), 0x11151c, 0, 3.18, -6.75);
  for (let j = 0; j < 21; j++) {
    const a = (pi * (j + 0.5)) / 21;
    rear.box(
      j === 10 ? 0xffefc9 : trim,
      2.14 * Math.cos(a),
      3.18 + 2.14 * Math.sin(a),
      -6.64,
      0.55,
      0.33,
      0.58,
      0,
      0,
      a,
    );
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.284,
      top = 3.15 + Math.sqrt(3.61 - x * x);
    iron.box(black, x, top / 2, -6.65, 0.08, top, 0.12);
    for (const y of [1.32, 2.18, 3.04])
      iron.orb(brass, x, y, -6.49, 0.047, 0.047, 0.035);
  }
  for (const y of [1.32, 2.18, 3.04])
    iron.box(0x3a3431, 0, y, -6.57, 3.8, 0.12, 0.1);
  for (let i = 0; i < 6; i++) {
    const z = -4.15 - i * 0.42;
    rear.box(0xccc6bc, 0, 0.083 * i, z, 5.25, 0.17 * (1 + i), 0.45);
    rear.box(trim, 0, 0.17 * i + 0.078, z + 0.2, 5.28, 0.045, 0.07);
  }
  for (const s of [-1, 1]) {
    for (const x of [2.16, 4.1, 6.76, 9.3, 12]) {
      rear.box(ash, s * x, 2.8, -6.43, 0.65, 5.65, 0.86);
      for (const y of [0.26, 0.54, 3.13, 3.32, 5.35]) {
        rear.box(trim, s * x, y, -6.41, 0.86, 0.16, 1.08);
      }
    }
    for (const x of [3.15, 5.48, 8.05]) {
      standard(fortress, s * x, -5.95);
      iron.rod(
        brass,
        [s * x - 0.64, 3.5, -5.91],
        [s * x + 0.64, 3.5, -5.91],
        0.041,
      );
    }
    for (const y of [0.39, 0.6, 4.36, 5.91])
      rear.box(trim, s * 8.6, y, -6.85, 12.2, 0.15, 0.53);
    // Flanking parapets and paired round bastions.
    side.box(ash, s * 8.58, 0.65, 0, 2.35, 1.52, 18);
    for (const y of [0.15, 0.33, 1.39])
      side.box(trim, s * 8.56, y, 0, 2.65, 0.16, 18);
    for (let j = -7; j <= 7; j++) {
      side.box(ash, s * 7.63, 1.78, j * 1.18, 0.57, 0.68, 0.71);
      side.box(trim, s * 7.63, 2.13, j * 1.18, 0.66, 0.1, 0.82);
    }
    for (const z of [-4.6, 4.65]) {
      const x = s * 8.15;
      side.plate(ash, x, 1.45, z, 1.46, 1.55, 3, 1, 0, 0, 24);
      for (const y of [0.15, 0.41, 2.48, 2.72, 2.92])
        side.plate(trim, x, y, z, 1.62, 1.59, 0.15, 1, 0, 0, 24);
      for (let j = 0; j < 10; j++) {
        const a = (j * pi) / 5;
        side.box(
          ash,
          x + 1.32 * Math.sin(a),
          3.23,
          z + 1.32 * Math.cos(a),
          0.48,
          0.53,
          0.51,
          0,
          a,
        );
      }
    }
    side.box(0x687686, s * 13, 0.18, 0, 7.4, 0.38, 24);
    for (let i = -6; i <= 6; i++) {
      side.box(trim, s * 9.67, 1.58, i * 1.22, 0.38, 0.31, 1.18);
      side.box(0x82766b, s * 10.4, 0.45, i * 1.22, 1.04, 0.15, 1.16);
    }
  }
  if (chapter >= 3) {
    for (const sign of [-1, 1])
      for (const x of [3.7, 6, 8.5]) {
        const px = sign * x;
        if (chapter === 3) {
          // Tapered ivory spires and gilded, leafy buttresses.
          rear.plate(ash, px, 5.6, -6.8, 0.12, 1.08, 6, 1, 0, 0, 12);
          for (let i = 0; i < 5; i++) {
            const dx = 0.48 * Math.sin(i * 1.3);
            iron.box(
              trim,
              px + dx,
              4 + i * 0.68,
              -5.93,
              0.12,
              1.52,
              0.15,
              0,
              0,
              0.35 * Math.cos(i),
            );
            side.orb(0x488553, px + dx, 4 + i * 0.67, -5.86, 0.35, 0.18, 0.28);
          }
        } else if (chapter === 4) {
          for (let j = 0; j < 7; j++)
            rear.box(
              j % 2 ? ash : trim,
              px,
              5 + j * 0.41,
              -6.54,
              2.1 - 0.21 * j,
              0.45,
              1.9 - 0.16 * j,
            );
          for (const y of [2.4, 3.8])
            iron.box(trim, px, y, -5.81, 0.9, 0.9, 0.2, 0, 0, pi / 4);
        } else {
          rear.box(0x761b11, px, 3.8, -5.85, 1.25, 4, 0.09);
          for (const s of [-1, 0, 1])
            iron.plate(
              black,
              px + 0.46 * s,
              6.35,
              -6.44,
              0.015,
              0.4,
              s ? 2.36 : 3.88,
              1,
              0,
              -0.23 * s,
              6,
            );
        }
      }
  }
  const torches: {
    fire: ReturnType<typeof flame>;
    halo: ReturnType<typeof glow>;
    light: T.PointLight;
  }[] = [];
  for (const x of [-5.62, -2.87, 2.87, 5.62]) {
    const z = Math.abs(x) > 4 ? -4.3 : -4.85;
    rear.box(ash, x, 0.58, z, 0.73, 1.16, 0.73);
    for (const y of [0.12, 0.29, 1.1])
      rear.box(trim, x, y, z, 0.89, 0.12, 0.89);
    iron.plate(black, x, 1.35, z, 0.52, 0.22, 0.38);
    for (const y of [1.32, 1.55])
      iron.plate(
        brass,
        x,
        y,
        z,
        y === 1.55 ? 0.53 : 0.39,
        y === 1.55 ? 0.53 : 0.39,
        0.054,
      );
    for (let j = 0; j < 9; j++) {
      const a = (j * pi * 2) / 9;
      iron.rod(
        black,
        [x, 1.42, z],
        [x + Math.cos(a) * 0.46, 1.77, z + Math.sin(a) * 0.46],
        0.048,
        0.021,
      );
    }
    const fire = flame(fortress, 1.21, 1.86);
    fire.position.set(x, 2.05, z - 0.31);
    fire.rotation.x = -0.68;
    const halo = glow(fortress, map, 0xff6419, 3.8);
    halo.position.set(x, 1.89, z);
    const light = new T.PointLight(0xff7629, 19, 5, 2);
    light.position.set(x, 2.27, z + 0.15);
    fortress.add(light);
    torches.push({ fire, halo, light });
  }
  stonework(rear, fortress, wall);
  stonework(side, scene, wall);
  iron.mesh(
    fortress,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.6,
      roughness: 0.53,
    }),
  );
  const dust = sparks(scene, 140, chapter === 2 ? 0xa9d9ff : 0xffbb60, 1.65);
  return (time: number, portrait: boolean) => {
    fortress.position.z = portrait ? -2.25 : 0;
    torches.forEach(({ fire, halo, light }, i) => {
      fire.material.uniforms.time.value = time + 0.86 * i;
      halo.material.opacity = 0.46 + 0.09 * Math.sin(i + time * 13);
      light.intensity = 12 + 2 * Math.sin(time * 8 + i);
    });
    for (let i = 0; i < dust.positions.count; i++) {
      const y = (i * 0.47 + time * (0.19 + (i % 5) * 0.082)) % 6;
      dust.positions.setXYZ(
        i,
        Math.sin(i * 12) * 9 + Math.sin(time + i) * 0.37,
        chapter === 2 ? 6 - y : y,
        Math.cos(i * 19) * 8,
      );
    }
    dust.positions.needsUpdate = true;
  };
}
