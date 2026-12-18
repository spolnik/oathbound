import * as T from "three";
import { Forge, pi } from "./forge";
import { texture, sparks, flame, glow } from "./effects";

function tiles() {
  return texture(1536, (c) => {
    c.fillStyle = "#25242a";
    c.fillRect(0, 0, 1536, 1536);
    let seed = 873;
    const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 20; i++)
      for (let j = -1; j < 16; j++) {
        const x = (j + (i % 2) * 0.5) * 96,
          y = i * 77,
          v = 31 + roll() * 13;
        c.fillStyle = "hsl(216,8%," + v + "%)";
        c.beginPath();
        c.roundRect(x + 1, y + 1, 94, 75, roll() * 7);
        c.fill();
        c.strokeStyle = "#e3d5a12b";
        c.stroke();
        c.fillStyle = "#17182244";
        c.fillRect(x + 3, y + 72, 88, 4);
      }
    for (let i = 0; i < 80000; i++) {
      c.fillStyle = i % 2 ? "#0c14251a" : "#ffe6b514";
      c.fillRect(roll() * 1536, roll() * 1536, roll() * 8, roll() * 5);
    }
    c.translate(768, 768);
    for (const r of [77, 105, 248, 255, 488, 505, 538]) {
      c.beginPath();
      c.arc(0, 0, r, 0, pi * 2);
      c.strokeStyle = "#b5945d";
      c.lineWidth = r === 505 ? 9 : 3;
      c.stroke();
    }
    c.fillStyle = "#bf9d61";
    for (let i = 0; i < 32; i++) {
      c.rotate(pi / 16);
      c.beginPath();
      c.moveTo(0, 496);
      c.lineTo(13, 520);
      c.lineTo(0, 534);
      c.lineTo(-13, 520);
      c.fill();
      if (i % 2 === 0) {
        c.beginPath();
        c.moveTo(-14, 110);
        c.lineTo(0, i % 4 ? 174 : 242);
        c.lineTo(14, 110);
        c.fill();
      }
    }
    c.fillRect(-10, -62, 20, 124);
    c.fillRect(-48, -34, 96, 19);
  });
}

export function court(scene: T.Scene, map: T.Texture, chapter: number) {
  const ground = new T.Mesh(
    new T.CircleGeometry(9.24, 96),
    new T.MeshStandardMaterial({
      map: tiles(),
      roughness: 0.72,
      color: [0x8c939f, 0x6a8681, 0xabbad0][chapter],
    }),
  );
  ground.rotation.x = -pi / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const f = new Forge(),
    stone = 0x5e5960,
    trim = 0x948677;
  const torches: {
    flameMesh: ReturnType<typeof flame>;
    halo: ReturnType<typeof glow>;
  }[] = [];
  for (let j = 0; j < 36; j++) {
    const a = (j * pi) / 18;
    const x = 9 * Math.sin(a),
      z = 9 * Math.cos(a);
    if (z > 6) continue;
    f.box(stone, x, -1.62, z, 1.7, 4.54, 0.68, 0, a);
    f.box(trim, x, 0.695, z, 1.59, 0.11, 0.84, 0, a);
    f.box(stone, x, 0.934, z, 0.76, 0.44, 0.61, 0, a);
    if (j % 4 === 2 || (j % 4 === 0 && Math.abs(x) > 8)) {
      const h = 1.6 + (j % 3) * 0.44;
      f.plate(stone, x, h / 2, z, 0.49, 0.59, h, 1, 0, 0, 8);
      for (const y of [0.29, h - 0.33, h + 0.06])
        f.plate(trim, x, y, z, 0.61, 0.63, 0.18, 1, 0, 0, 8);
      f.plate(0x39291c, x, h + 0.3, z, 0.52, 0.24, 0.39);
      const flameMesh = flame(scene, 1.32, 2.1);
      flameMesh.position.set(x, h + 1.23, z);
      const halo = glow(scene, map, 0xff6816, 4);
      halo.position.set(x, h + 0.78, z);
      torches.push({ flameMesh, halo });
      if (z < 0) {
        const banner = x > 0 ? 0x972325 : 0x184575;
        f.box(banner, x * 0.925, h - 0.68, z * 0.925, 0.77, 1.95, 0.067, 0, a);
        f.box(0xc2914e, x * 0.92, h - 0.68, z * 0.92, 0.082, 1.5, 0.072, 0, a);
        f.box(0xc2914e, x * 0.92, h - 0.4, z * 0.92, 0.52, 0.071, 0.072, 0, a);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = s * (2 + j * 2.6),
        z = -13 - (j % 3),
        h = 4 + Math.sin(j * 23) * 2;
      f.plate(0x4c505a, x, h / 2, z, 1.17, 1.65, h, 1, 0, 0, 8);
      f.plate(0x323846, x, h + 1.45, z, 0.05, 1.48, 3, 1, 0, 0, 8);
    }
    const fire = new T.PointLight(0xff7222, 55, 7, 2);
    fire.position.set(s * 6, 2.4, -5.7);
    scene.add(fire);
  }
  f.mesh(
    scene,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 }),
  ).castShadow = false;
  const dust = sparks(scene, 210, chapter === 2 ? 0xa9d9ff : 0xffbb60, 2.5);
  return (t: number) => {
    torches.forEach(({ flameMesh, halo }, i) => {
      flameMesh.material.uniforms.time.value = t + 0.86 * i;
      halo.material.opacity = 0.52 + 0.14 * Math.sin(i + t * 13);
    });
    for (let i = 0; i < dust.positions.count; i++) {
      const y = (i * 0.47 + t * (0.19 + (i % 5) * 0.082)) % 6;
      dust.positions.setXYZ(
        i,
        Math.sin(i * 12) * 9 + Math.sin(t + i) * 0.37,
        chapter === 2 ? 6 - y : y,
        Math.cos(i * 19) * 8,
      );
    }
    dust.positions.needsUpdate = true;
  };
}
