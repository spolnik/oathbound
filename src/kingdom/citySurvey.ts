import * as T from "three";
import { Forge } from "../arena/forge";
import type { Plot } from "./capital";
import { keepId } from "./town";
import type { CityPlan } from "./cityPlan";
import type { capitalDistrict } from "./capitalDistrict";
import { clamp } from "./valleyGround";

// The city has its own camera target. The valley retains the player's view,
// including a zoomed-in itinerary, while visiting the builders.
export function citySurvey(
  city: T.Group,
  lots: Plot[],
  district: ReturnType<typeof capitalDistrict>,
  canvas: HTMLCanvasElement,
) {
  const marks = new T.Group();
  city.add(marks);
  marks.visible = false;
  const f = new Forge();
  for (const lot of lots) {
    if (lot.complete || lot.active) continue;
    const dx = lot.id === 6 ? 4.95 : 1.04,
      dz = lot.id === 6 ? 0.29 : 0.77;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const x = lot.x + a * dx,
          z = lot.z + b * dz;
        f.box(0x916137, x, 0.139, z, 0.09, 0.278, 0.09);
        f.box(0xffcd6c, x, 0.293, z, 0.106, 0.045, 0.106);
        f.box(0xf4ca86, x - a * 0.21, 0.086, z, 0.46, 0.037, 0.046);
        f.box(0xf4ca86, x, 0.086, z - b * 0.15, 0.046, 0.037, 0.34);
      }
  }
  if (lots.some((p) => !p.complete && !p.active))
    f.mesh(marks, new T.MeshStandardMaterial({ vertexColors: true }));
  const rim = new T.Mesh(
    new T.RingGeometry(0.956, 1, 80),
    new T.MeshBasicMaterial({
      color: 0xffcb71,
      transparent: true,
      opacity: 0.91,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  rim.rotation.x = -Math.PI / 2;
  marks.add(rim);
  const point = new T.Vector3(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -city.position.y);
  let plan: CityPlan | undefined;
  let yaw = 0,
    tilt = 0,
    magnify = 1;
  const aim = { x: 0, z: 0, yaw: 0, zoom: 0, pitch: 0, height: 0 };
  function set(next: CityPlan | undefined) {
    if (next === plan) return;
    marks.visible = !!next;
    if (next?.id !== plan?.id || !!next?.close !== !!plan?.close)
      ((yaw = tilt = 0), (magnify = 1));
    plan = next;
    const show = next?.preview ? next.id : -1;
    district.update(lots, show);
    if (!plan) {
      delete canvas.dataset.cityPlot;
      delete canvas.dataset.blueprint;
      return;
    }
    const lot = lots[plan.id];
    canvas.dataset.cityPlot = String(lot.id);
    if (show >= 0 && lot.available && !lot.active)
      canvas.dataset.blueprint = String(show);
    else delete canvas.dataset.blueprint;
    const gate = lot.id === 6,
      keep = lot.id === keepId;
    rim.scale.set(
      gate ? 5.86 : keep ? 3.13 : 1.45,
      gate ? 0.61 : keep ? 2.54 : 1.21,
      1,
    );
    rim.position.set(lot.x, 0.096, lot.z - (keep ? 1.87 : 0));
    rim.material.color.setHex(
      lot.active ? 0xff9632 : plan.preview ? 0x75eeff : 0xffd769,
    );
  }
  function target(aspect: number) {
    if (!plan) return;
    const p = lots[plan.id],
      close = plan.close,
      keep = p.id === keepId,
      gate = p.id === 6;
    const scale = city.scale.x;
    const x = close ? p.x : 0,
      z = close ? p.z - (keep ? 1.96 : 0) : 0;
    aim.x = city.position.x + x * scale;
    aim.z = city.position.z + z * scale;
    aim.height =
      city.position.y +
      (close
        ? keep
          ? 0.75
          : p.complete || p.active || plan.preview
            ? 0.42
            : 0.18
        : 0.14);
    const oblique = p.id === 4 ? -0.69 : Math.sign(x) * (z < -2 ? 1.09 : 0.39);
    aim.yaw = yaw + (close ? oblique : 0.105);
    aim.pitch = clamp(
      tilt + (close ? (gate ? 0.88 : 0.535) : 0.945),
      0.34,
      1.39,
    );
    const fit = close ? (keep ? 5.05 : gate ? 5.68 : 2.63) : 7.76;
    aim.zoom =
      fit * magnify * Math.max(1, (close && !gate ? 0.76 : 0.95) / aspect);
    return aim;
  }
  function pick(ray: T.Raycaster) {
    const hit = district.hit(ray);
    if (hit !== undefined) return hit;
    if (!ray.ray.intersectPlane(plane, point)) return;
    city.worldToLocal(point);
    return lots.find(
      (p) =>
        p.id !== keepId &&
        Math.abs(point.x - p.x) < (p.id === 6 ? 6.6 : 1.42) &&
        Math.abs(point.z - p.z) < (p.id === 6 ? 0.64 : 1.13),
    )?.id;
  }
  function labels(camera: T.Camera, width: number, height: number) {
    if (!plan || plan.close) return;
    for (const pin of canvas.parentElement!.querySelectorAll<HTMLElement>(
      "[data-city-lot]",
    )) {
      const p = lots[Number(pin.dataset.cityLot)];
      point
        .set(
          p.x,
          0.16,
          p.z + (p.id === keepId ? -1.35 : p.complete || p.active ? 0.73 : 0),
        )
        .applyMatrix4(city.matrixWorld)
        .project(camera);
      pin.hidden =
        point.z > 1 ||
        point.z < 0 ||
        Math.abs(point.x) > 0.99 ||
        Math.abs(point.y) > 0.97;
      if (!pin.hidden) {
        const x = Math.round(((1 + point.x) * width) / 2),
          y = Math.round(((1 - point.y) * height) / 2);
        const transform =
          "translate(-50%,-50%) translate(" + x + "px," + y + "px)";
        if (pin.style.transform !== transform) pin.style.transform = transform;
      }
    }
  }
  return {
    set,
    target,
    pick,
    labels,
    enabled: () => !!plan,
    zoom(factor: number) {
      magnify = clamp(magnify * factor, 0.6, 1.43);
    },
    rotate(dx: number, dy = 0) {
      yaw += dx;
      tilt = clamp(tilt + dy, -0.45, 0.64);
    },
  };
}
