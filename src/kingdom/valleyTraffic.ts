import * as T from "three";
import { Forge, joint } from "../arena/forge";
import type { mountedUnits } from "../arena/mount";
import { activeId } from "./armies";
import {
  clamp,
  coordinate,
  mix,
  smooth,
  type ValleyGround,
} from "./valleyGround";
import type { World } from "./world";
import { convoyPace } from "./warfare";

const tau = Math.PI * 2;
type Point = { x: number; z: number };
const oak = 0x66371c,
  gold = 0xc99041,
  iron = 0x312c29;
function material() {
  return new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
}
// The wagon faces local +Z. One shared axle angle per side keeps the
// spokes on both wheels in phase as the horse walks.
function cart(scene: T.Scene, canvas: number) {
  const root = joint(scene),
    body = joint(root),
    f = new Forge(),
    mat = material();
  const horse = joint(root, 0, 0, 0.54);
  f.box(oak, 0, 0.26, -0.39, 0.6, 0.096, 0.93);
  for (const side of [-1, 1]) {
    f.box(oak, side * 0.239, 0.27, 0.25, 0.033, 0.036, 1.08, -0.13);
    for (let i = 0; i < 3; i++)
      f.box(
        i % 2 ? 0xa16435 : 0x884a23,
        side * 0.287,
        0.3 + 0.052 * i,
        -0.39,
        0.032,
        0.048,
        0.9,
      );
    for (const z of [-0.79, -0.08])
      f.box(iron, side * 0.302, 0.357, z, 0.021, 0.195, 0.04);
  }
  for (let i = 0; i < 3; i++)
    f.box(0x935729, 0, 0.3 + 0.052 * i, -0.829, 0.56, 0.05, 0.024);
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * Math.PI) / 10;
    f.box(
      canvas,
      Math.cos(a) * 0.292,
      0.44 + Math.sin(a) * 0.292,
      -0.4,
      0.1,
      0.036,
      0.87,
      0,
      0,
      a - Math.PI / 2,
    );
    for (const z of [-0.824, -0.559, -0.236, 0.015])
      f.box(
        oak,
        Math.cos(a) * 0.311,
        0.44 + Math.sin(a) * 0.311,
        z,
        0.105,
        0.023,
        0.024,
        0,
        0,
        a - Math.PI / 2,
      );
  }
  f.box(0x322319, 0, 0.45, -0.76, 0.49, 0.15, 0.035);
  f.box(gold, 0, 0.36, -0.858, 0.072, 0.104, 0.028);
  f.mesh(body, mat);
  const wheels = [-0.68, -0.11].map((z) => {
    const axle = joint(root, 0, 0.177, z);
    for (const s of [-1, 1]) {
      const x = 0.344 * s;
      f.add(
        new T.TorusGeometry(0.164, 0.019, 5, 14),
        iron,
        x,
        0,
        0,
        0,
        Math.PI / 2,
      );
      f.rod(gold, [x - s * 0.06, 0, 0], [x + s * 0.045, 0, 0], 0.035);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4,
          y = 0.155 * Math.cos(a),
          r = 0.155 * Math.sin(a);
        f.rod(0xb67836, [x, y, r], [x, -y, -r], 0.012);
      }
    }
    f.mesh(axle, mat);
    return axle;
  });
  const hide = 0x8c4c28;
  f.orb(hide, 0, 0.395, 0, 0.142, 0.135, 0.305);
  f.rod(hide, [0, 0.4, 0.177], [0, 0.66, 0.29], 0.108, 0.066);
  f.orb(hide, 0, 0.633, 0.356, 0.072, 0.086, 0.142, 0.54);
  f.orb(0x33231a, 0, 0.576, 0.449, 0.057, 0.061, 0.061);
  f.rod(iron, [0, 0.52, 0.163], [0, 0.721, 0.255], 0.047, 0.031);
  f.rod(iron, [0, 0.427, -0.25], [0, 0.163, -0.365], 0.033, 0.056);
  f.rod(gold, [0, 0.409, 0.093], [0, 0.409, 0.132], 0.152);
  for (const s of [-1, 1]) {
    f.rod(hide, [s * 0.04, 0.69, 0.299], [s * 0.066, 0.78, 0.28], 0.036, 0.003);
    f.rod(oak, [s * 0.073, 0.645, 0.362], [s * 0.21, 0.33, -0.25], 0.012);
    f.orb(iron, s * 0.066, 0.661, 0.357, 0.012, 0.014, 0.016);
  }
  f.mesh(horse, mat);
  const legs = [-1, 1].flatMap((a) =>
    [-1, 1].map((s) => {
      const thigh = joint(horse, 0.075 * s, 0.353, 0.179 * a),
        shin = joint(thigh, 0, -0.17, 0);
      f.rod(hide, [0, 0, 0], [0, -0.17, 0], 0.052, 0.028);
      f.mesh(thigh, mat);
      f.rod(hide, [0, 0, 0], [0, -0.155, 0], 0.025, 0.018);
      f.box(iron, 0, -0.163, 0.006, 0.054, 0.047, 0.07);
      f.mesh(shin, mat);
      return { thigh, shin, phase: s * a };
    }),
  );
  return {
    root,
    pose(distance: number, speed: number) {
      const t = distance * 7.8;
      for (const axle of wheels) axle.rotation.x = distance / 0.177;
      for (const { thigh, shin, phase } of legs) {
        thigh.rotation.x = speed * 0.46 * Math.cos(t) * phase;
        shin.rotation.x = speed * 0.43 * Math.max(0, phase * Math.sin(t));
      }
      horse.position.y = Math.abs(Math.sin(t)) * speed * 0.012;
      body.rotation.z = Math.sin(distance * 9) * 0.018 * speed;
    },
  };
}

function hart(scene: T.Scene) {
  const root = joint(scene),
    neck = joint(root, 0, 0.42, 0.18),
    f = new Forge(),
    mat = material();
  const hide = 0xaa6531,
    bib = 0xeed9a2;
  f.orb(hide, 0, 0.37, 0, 0.118, 0.123, 0.27);
  f.orb(bib, 0, 0.397, -0.226, 0.06, 0.076, 0.056);
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      const knee = [s * 0.056, 0.164, a * 0.162];
      f.rod(hide, [s * 0.061, 0.37, a * 0.178], knee, 0.051, 0.021);
      f.rod(iron, knee, [s * 0.06, 0.014, a * 0.21], 0.021, 0.013);
    }
  f.mesh(root, mat);
  f.rod(hide, [0, -0.065, 0], [0, 0.218, 0.088], 0.081, 0.047);
  f.orb(hide, 0, 0.225, 0.13, 0.06, 0.069, 0.096, 0.34);
  f.orb(iron, 0, 0.202, 0.215, 0.033, 0.032, 0.026);
  for (const s of [-1, 1]) {
    f.rod(
      hide,
      [s * 0.03, 0.25, 0.115],
      [s * 0.115, 0.318, 0.08],
      0.032,
      0.006,
    );
    const horn = [s * 0.11, 0.373, 0.065];
    f.rod(bib, [s * 0.03, 0.26, 0.124], horn, 0.016, 0.009);
    for (let i = 0; i < 3; i++)
      f.rod(
        bib,
        horn,
        [s * (0.12 + i * 0.031), 0.466 + i * 0.02, 0.14 - i * 0.075],
        0.009,
        0.003,
      );
  }
  f.mesh(neck, mat);
  return { root, neck };
}

export type CargoSnapshot = { day: number; caravans: ValleyGround["caravans"] };
export function convoyArrival(
  v: ValleyGround,
  previous: CargoSnapshot | undefined,
  day: number,
  c: ValleyGround["caravans"][number],
) {
  const old =
    previous?.day === day - 1 &&
    previous.caravans.find((p) => p.source === c.source && p.side === c.side);
  if (!old) return [c.position];
  const end = old.preview.indexOf(c.position);
  if (end <= 0 || end > convoyPace) return [c.position];
  const route = old.preview.slice(0, end + 1);
  if (c.side && route.some((id) => !v.lit[v.b.at(id)])) return [c.position];
  return route;
}

export function valleyTraffic(
  scene: T.Scene,
  w: World,
  v: ValleyGround,
  previous: CargoSnapshot | undefined,
  mount: ReturnType<typeof mountedUnits>,
) {
  const { b } = v;
  const freight = v.traffic.map((route) => {
    const line = b.tracks[route.index];
    const points =
      b.trackEnds[route.index][0] === route.from ? line : [...line].reverse();
    return { ...route, points };
  });
  const wagons: ReturnType<typeof cart>[] = [];
  const deer: ReturnType<typeof hart>[] = [];
  const guards = [
    ...(w.sides[0].companies ?? []).map((a) => ({ ...a, rival: false })),
    ...v.enemies
      .filter((a) => a.id !== activeId(w.sides[1]))
      .map((a) => ({ ...a, rival: true })),
  ].map((a, i) => {
    const model = mount(scene, a.rival);
    const p = coordinate(b, a.position),
      d = (i % 2 ? 1 : -1) * 0.52;
    const offset = a.position === w.sides[Number(a.rival)].position ? d : 0;
    model.root.position.set(p.x + offset, v.deck(p.x + offset, p.z), p.z);
    model.root.rotation.y = a.rival ? -1.03 : 1.04;
    return model;
  });
  const convoys = (v.delivery ? [...v.caravans, v.delivery] : v.caravans).map(
    (c) => {
      const wagon = cart(scene, c.side ? 0xba3723 : 0x3886ba);
      const track = convoyArrival(v, previous, w.day, c).map((id) =>
        coordinate(b, id),
      );
      const hint = coordinate(b, c.preview[1] ?? c.position);
      if (c === v.delivery) {
        // Pull off the approach road to unload beside the gate, clear of the rider.
        track.at(-1)!.x += 0.87;
        hint.x += 0.98;
        hint.z -= 0.74;
        return { wagon, track, hint, c };
      }
      const colour = c.side ? 0xf98152 : 0x94ecff;
      const line = new T.BufferGeometry().setFromPoints(
        c.preview.map((id) => {
          const { x, z } = coordinate(b, id);
          return new T.Vector3(x, v.deck(x, z) + 0.082, z);
        }),
      );
      const mark = new T.Line(
        line,
        new T.LineDashedMaterial({
          color: colour,
          dashSize: 0.14,
          gapSize: 0.1,
        }),
      );
      mark.computeLineDistances();
      scene.add(mark);
      return { wagon, track, hint, c };
    },
  );
  const clearings = v.glades.map((id) => coordinate(b, id));
  let born: number | undefined;
  function draw(t: number, center: Point, zoom: number, playing: boolean) {
    const radius = zoom * 0.89 + 2;
    const near = (x: number, z: number) =>
      Math.hypot(center.x - x, center.z - z) < radius;
    let loaded = 0,
      herd = 0;
    for (const route of freight) {
      if (loaded >= 8) break;
      const { points, seconds } = route;
      const f = (t / seconds + 0.3 + ((route.from * 13) % 36) / 100) % 1;
      const n = (points.length - 1) * f,
        idx = Math.floor(n),
        a = points[idx],
        z = points[Math.min(idx + 1, points.length - 1)];
      const x = mix(a.x, z.x, n - idx),
        y = mix(a.y, z.y, n - idx);
      if (
        !near(x, y) ||
        v.light(x, y) < 0.4 ||
        b.surface[v.cell(x, y)] === "wall"
      )
        continue;
      const wagon = (wagons[loaded] ??= cart(scene, 0xf2daac));
      loaded++;
      wagon.root.visible = true;
      wagon.root.position.set(x, v.deck(x, y), y);
      wagon.root.scale.setScalar(
        clamp(zoom * 0.04, 0.46, 0.91) * smooth(clamp(Math.min(f, 1 - f) * 18)),
      );
      wagon.root.rotation.y = Math.atan2(z.x - a.x, z.y - a.y);
      wagon.pose(t * 1.35, 1);
    }
    for (let i = loaded; i < wagons.length; i++) wagons[i].root.visible = false;
    for (const { x, z } of clearings) {
      if (herd >= 6) break;
      if (!near(x, z) || zoom > 30) continue;
      const animal = (deer[herd] ??= hart(scene));
      herd++;
      animal.root.position.set(x, v.deck(x, z), z);
      animal.root.visible = true;
      animal.root.scale.setScalar(0.78);
      animal.root.rotation.y = 3 * Math.sin(x * 217 + z * 99);
      animal.neck.rotation.x = 0.45 + 0.98 * Math.sin(t * 1.4 + x + z);
      animal.neck.rotation.y = 0.27 * Math.cos(2 * t + x);
    }
    for (let i = herd; i < deer.length; i++) deer[i].root.visible = false;
    born ??= t;
    if (!playing) born = t - convoyPace * 0.18;
    for (const { wagon, track, hint, c } of convoys) {
      const steps = track.length - 1;
      const n =
        playing && steps
          ? smooth(clamp((t - born) / (steps * 0.18))) * steps
          : steps;
      const k = Math.floor(n),
        a = track[k],
        d = track[k + 1] ?? hint;
      const x = mix(a.x, d.x, n - k),
        z = mix(a.z, d.z, n - k);
      wagon.root.visible = near(x, z) && (!c.side || v.light(x, z) > 0.5);
      wagon.root.scale.setScalar(clamp(zoom * 0.046, 0.55, 1.07));
      wagon.root.position.set(x, v.deck(x, z), z);
      wagon.root.rotation.y = Math.atan2(d.x - a.x, d.z - a.z);
      wagon.pose(n * 1.5, n < steps ? 1 : 0);
    }
    guards.forEach((g) => {
      g.root.scale.setScalar(clamp(zoom * 0.021, 0.24, 0.68));
      g.pose(t, 0, 0, 0);
    });
    return { loaded, herd };
  }
  return draw;
}
