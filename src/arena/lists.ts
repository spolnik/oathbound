import * as T from "three";
import { Forge } from "./forge";
import { flame } from "./effects";
import { stonework } from "./court";
import { randomFor } from "../kingdom/land";

// Leave the camera-facing arc open. Bank the galleries above both deployments.
export function royalLists(scene: T.Scene, wall: T.Texture) {
  const stone = new Forge(),
    trim = new Forge(),
    crowd = [new Forge(), new Forge(), new Forge()];
  const rand = randomFor(71029);
  const clothes = [
    0x772531, 0x353c51, 0xd1ad75, 0x513139, 0x344653, 0x76706a, 0x5c2531,
  ];
  const skin = [0xb4835c, 0x6a483d, 0xcd9e81, 0x93664d];
  const group = new T.Group();
  scene.add(group);
  const brass = 0xcb9652;
  const fires: ReturnType<typeof flame>[] = [];
  for (const x of [-5.9, -2.5, 2.5, 5.9]) {
    const z = x * x > 10 ? -3.87 : -6.53;
    stone.plate(0x706151, x, 0.76, z, 0.15, 0.25, 1.52);
    trim.plate(0x5e4430, x, 1.55, z, 0.38, 0.16, 0.37);
    trim.plate(brass, x, 1.75, z, 0.39, 0.39, 0.055);
    const fire = flame(group, 1.2, 1.72);
    fire.position.set(x, 2.02, z);
    fire.rotation.x = -0.57;
    fires.push(fire);
    const light = new T.PointLight(0xff841e, 4, 4);
    light.position.set(x, 2.24, z + 0.15);
    group.add(light);
  }
  for (let j = -12; j <= 12; j++) {
    const a = j * 0.115,
      x = Math.sin(a),
      z = -Math.cos(a);
    for (let n = 0; n < 4; n++) {
      const radius = 7.6 + n * 0.71,
        h = 1.05 + n * 0.57;
      stone.box(
        n % 2 ? 0xa69783 : 0x92816d,
        x * radius,
        h / 2,
        z * radius,
        radius * 0.119,
        h,
        0.8,
        0,
        -a,
      );
      trim.box(
        n ? 0x50342b : brass,
        x * radius,
        h,
        z * radius,
        radius * 0.118,
        0.09,
        0.83,
        0,
        -a,
      );
      if (!n) continue;
      for (const side of [-1, 1]) {
        const theta = a + side * 0.029,
          dx = Math.sin(theta) * radius,
          dz = -Math.cos(theta) * radius;
        const batch = crowd[Math.floor(rand() * 3)];
        const cloth = clothes[Math.floor(rand() * clothes.length)],
          face = skin[Math.floor(rand() * skin.length)],
          y = h + 0.41 + rand() * 0.1;
        batch.plate(cloth, dx, y - 0.19, dz, 0.193, 0.24, 0.51, 0.84, 0, 0, 6);
        batch.plate(face, dx, y + 0.18, dz, 0.1, 0.118, 0.24, 1, 0, 0, 7);
        batch.plate(
          rand() > 0.74 ? 0x666260 : 0x2d201a,
          dx,
          y + 0.3,
          dz,
          0.066,
          0.132,
          0.125,
          1,
          0,
          0,
          7,
        );
        for (const arm of [-1, 1]) {
          const high = rand() > 0.52 ? 0.37 : -0.18;
          batch.rod(
            cloth,
            [dx + arm * 0.14, y, dz],
            [dx + arm * 0.24, y + high, dz + 0.13],
            0.083,
            0.058,
          );
          batch.plate(
            face,
            dx + arm * 0.24,
            y + high,
            dz + 0.13,
            0.054,
            0.06,
            0.12,
            1,
            0,
            0,
            5,
          );
        }
      }
    }
    if (j % 4 === 0) {
      const x0 = x * 7.08,
        z0 = z * 7.08;
      stone.plate(0xb9ab93, x0, 0.83, z0, 0.22, 0.29, 1.66);
      trim.plate(brass, x0, 1.73, z0, 0.28, 0.24, 0.17);
      trim.rod(brass, [x0, 1.72, z0], [x0, 4.2, z0], 0.035);
      trim.plate(brass, x0, 4.3, z0, 0.005, 0.12, 0.34);
      trim.box(
        j < 0 ? 0x123859 : 0x8c1f24,
        x0 + 0.37 * Math.cos(a),
        3.38,
        z0 + 0.37 * x,
        0.74,
        1.2,
        0.044,
        0,
        -a,
      );
      trim.box(
        brass,
        x0 + 0.37 * Math.cos(a),
        3.35,
        z0 + 0.37 * x,
        0.27,
        0.39,
        0.065,
        0,
        -a,
        0.78,
      );
    }
  }
  stonework(stone, group, wall);
  trim.mesh(
    group,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.4,
      roughness: 0.5,
    }),
  );
  const stands = crowd.map((f) =>
    f.mesh(
      group,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
    ),
  );
  for (const radius of [5.82, 5.94, 1.2]) {
    const band = new T.Mesh(
      new T.RingGeometry(radius, radius + 0.035, 96),
      new T.MeshBasicMaterial({
        color: 0xf2bc73,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
    );
    band.position.y = 0.019;
    band.rotation.x = -Math.PI / 2;
    group.add(band);
  }
  return (time: number, portrait: boolean) => {
    group.rotation.y = portrait ? -0.78 : 0;
    fires.forEach((f, i) => (f.material.uniforms.time.value = time + i * 1.6));
    stands.forEach(
      (batch, j) =>
        (batch.position.y = 0.058 * Math.sin(time * (4 + j * 0.43) + j * 2)),
    );
  };
}
