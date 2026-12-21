import * as T from "three";
import { Forge, pi } from "./forge";
import { texture } from "./effects";

// Stitch a cloth fly over the ridge pole. Pin both ends, let the centre sag.
export function pavilion(parent: T.Group, hardware: Forge, x: number) {
  const weave = texture(256, (c) => {
    c.fillStyle = x > 0 ? "#792222" : "#1c4066";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#c79b5a";
    for (const i of [7, 15, 239, 247]) c.fillRect(i, 0, 2, 256);
    for (let i = 0; i < 256; i++) {
      c.fillStyle = "rgba(13,5,8," + (0.2 + 0.15 * Math.cos(i * 0.23)) + ")";
      c.fillRect(i, 0, 1, 256);
      c.fillStyle = "rgba(246,219,179," + (i % 2 ? 0.052 : 0.01) + ")";
      c.fillRect(0, i, 256, 1);
    }
    for (const y of [62, 194]) {
      c.save();
      c.translate(128, y);
      c.scale(1.25, 1);
      c.rotate(pi / 4);
      c.strokeStyle = "#bd9364";
      c.lineWidth = 2;
      c.strokeRect(-27, -27, 54, 54);
      c.fillStyle = "#e0b46f";
      for (let j = 0; j < 8; j++) {
        c.rotate(pi / 4);
        c.beginPath();
        c.moveTo(-4, 0);
        c.lineTo(0, j % 2 ? 14 : 23);
        c.lineTo(4, 0);
        c.fill();
      }
      c.restore();
    }
  });
  const cloth = new T.PlaneGeometry(2.28, 5.6, 18, 40);
  const pos = cloth.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      drop = Math.abs(v) / 2.8;
    const wave = Math.sin(pi * drop);
    pos.setXYZ(
      i,
      x + v * 0.54,
      2.4 - 2.37 * drop + wave * (0.052 * Math.sin(13 * u) - 0.28),
      -4.91 + u,
    );
  }
  cloth.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    map: weave,
    bumpMap: weave,
    bumpScale: 0.047,
    side: T.DoubleSide,
  });
  const seconds = { value: 0 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.seconds = seconds;
    shader.vertexShader =
      "uniform float seconds;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
       transformed.y+=.029*sin(uv.y*6.283)*sin(uv.x*6.+seconds*3.1+position.x*2.);`,
      );
  };
  const canopy = new T.Mesh(cloth, mat);
  canopy.castShadow = canopy.receiveShadow = true;
  parent.add(canopy);
  hardware.orb(0xca9e58, x, 2.69, -3.71, 0.095, 0.15, 0.095);
  for (const d of [-1, 1]) {
    hardware.rod(0xbea377, [x, 2.53, -3.7], [x + 1.93 * d, 0.1, -3.3], 0.019);
    hardware.rod(
      0x714026,
      [x + 1.93 * d, 0, -3.3],
      [x + 2 * d, 0.34, -3.29],
      0.047,
    );
    hardware.rod(
      0xb69256,
      [x + 1.52 * d, 0.03, -3.77],
      [x + 1.52 * d, 0.03, -6.02],
      0.041,
    );
  }
  return (time: number) => {
    seconds.value = time;
  };
}

// Two linked wheels at the threshold. Alternate tooth counts make the axle
// speeds differ, and both wheels turn around local pivots.
export function winch(parent: T.Group, x: number, z: number) {
  const wheels = [18, 12].map((n, index) => {
    const rim = new Forge();
    const r = n * 0.044;
    for (const k of [1, 0.79, 0.25]) {
      rim.add(new T.TorusGeometry(r * k, 0.046, 6, n * 2), 0x92623a, 0, 0, 0);
    }
    rim.rod(0x664324, [0, 0, -0.25], [0, 0, 0.24], 0.146);
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * pi) / n + (pi * index) / n,
        b = Math.sin(a),
        c = Math.cos(a);
      rim.box(
        0x6a4834,
        b * (r + 0.062),
        c * (r + 0.062),
        0,
        0.113,
        0.173,
        0.132,
        0,
        0,
        -a,
      );
      if (j % 3 === 0) {
        rim.rod(0x805739, [b * 0.13, c * 0.13, 0], [b * r, c * r, 0], 0.07);
        rim.orb(0xd1a66b, b * r, c * r, 0.074, 0.042, 0.042, 0.042);
      }
    }
    const mesh = rim.mesh(
      parent,
      new T.MeshStandardMaterial({
        metalness: 0.49,
        roughness: 0.46,
        vertexColors: true,
      }),
    );
    mesh.position.set(x, 1.18 + index * 1.45, z);
    return mesh;
  });
  return (time: number) => {
    wheels[0].rotation.z = 0.182 * time;
    wheels[1].rotation.z = -0.273 * time;
  };
}

export function bones(forge: Forge, x: number, z: number) {
  const side = Math.sign(x);
  for (let j = 0; j < 7; j++) {
    const size = 0.41 + 0.28 * Math.sin(0.53 * j);
    const y = 0.07 + Math.sin(j * 0.5) * 0.11;
    const at = z + 0.28 * j;
    forge.rod(0xab8865, [x, y, at], [x, y, at + 0.255], 0.122, 0.096);
    for (const d of [-1, 1]) {
      const arc = (a: number) => [
        x + side * d * size * Math.sin(a),
        y + size * (1 - Math.cos(a)),
        at - 0.15 * a,
      ];
      for (let k = 0; k < 6; k++) {
        if ((j + 2 * d) % 4 === 0 && k > 2) continue;
        forge.rod(
          0xcbb389,
          arc(k * 0.39),
          arc((k + 1) * 0.39),
          0.063 - 0.008 * k,
          0.055 - 0.008 * k,
        );
      }
    }
  }
}
