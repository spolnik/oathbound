import * as T from "three";
import { elementalColors } from "./elementalFocus";
import { mages } from "../game";
import { smooth, texture } from "./effects";

// Backlight chosen to match each painting, in roster order.
const accents = [
  0xff8054, 0x7ed2ae, 0x94caff, 0xffda8c, 0xe9aa6b, 0xf3b171, 0x55ddd2,
  0xb391ff, 0xff9659, 0xff5340, 0xffbe61, 0xffe6ae, 0xdd9467, 0xff9267,
  0xff4433, 0xff6627, 0xff6422, 0xff6515, 0x82ea54,
];

// Layer smooth noise at successively smaller scales. Make a single static
// plate when a model opens so even a phone only draws one extra quad.
export function galleryLight(
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  id: number,
) {
  const accent = new T.Color(
    elementalColors[mages.indexOf(id)] ?? accents[id] ?? 0xffbf75,
  );
  const rim = new T.DirectionalLight(accent, id >= 14 ? 3.8 : 1.65);
  rim.position.set(1.7, 0.6, -2.6);
  scene.add(rim, camera);
  let seed = 49 + id;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const size = 512;
  const map = texture(size, (c) => {
    const grain = document.createElement("canvas");
    for (let n = 5; n < 300; n *= 2) {
      grain.width = grain.height = n;
      const brush = grain.getContext("2d")!;
      const field = brush.createImageData(n, n);
      for (let j = 0; j < field.data.length; j += 4) {
        field.data.fill(random() * 255, j, j + 3);
        field.data[j + 3] = 255;
      }
      brush.putImageData(field, 0, 0);
      c.globalAlpha = n === 5 ? 1 : 0.42 * Math.pow(10 / n, 0.65);
      c.drawImage(grain, 0, 0, size, size);
    }
    const clouds = c.getImageData(0, 0, size, size);
    const tint = accent.clone().convertLinearToSRGB();
    for (let i = 0; i < size * size; i++) {
      const x = (i % size) / size - 0.5;
      const y = Math.floor(i / size) / size - 0.41;
      const r = 4 * x * x + 3.4 * y * y;
      const mask = smooth((0.25 - x * x) * 9) * smooth((0.1681 - y * y) * 12);
      const light = (0.52 + clouds.data[4 * i] / 166) * Math.exp(-2.7 * r);
      clouds.data[4 * i] = 9 + light * (17 + 108 * tint.r);
      clouds.data[4 * i + 1] = 12 + light * (15 + 108 * tint.g);
      clouds.data[4 * i + 2] = 20 + light * (14 + 108 * tint.b);
      clouds.data[4 * i + 3] = 245 * mask;
    }
    c.putImageData(clouds, 0, 0);
    c.fillStyle = accent.clone().lerp(new T.Color(0xffffff), 0.38).getStyle();
    c.shadowColor = accent.getStyle();
    c.shadowBlur = 6;
    for (let i = 0; i < (id >= 14 ? 95 : 45); i++) {
      const x = random() * 0.88 + 0.06,
        y = random() * 0.74 + 0.05;
      c.globalAlpha = (0.25 + 0.65 * random()) * Math.sin(y * 3.7);
      const radius = 0.35 + random() ** 3 * 1.25;
      c.beginPath();
      c.ellipse(
        x * size,
        y * size,
        radius,
        radius * (id >= 14 ? 1.9 : 1),
        0.56,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  });
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      map,
    }),
  );
  backdrop.renderOrder = -10;
  camera.add(backdrop);
  const distance = 24;
  backdrop.position.z = -distance;
  const height =
    2 * distance * Math.tan(0.5 * T.MathUtils.degToRad(camera.fov));
  return () => backdrop.scale.set(height * camera.aspect, height, 1);
}
