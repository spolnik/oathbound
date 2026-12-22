import * as T from "three";
import { Forge, joint } from "../arena/forge";
import { glow, haze } from "../arena/effects";
import { randomFor } from "./land";
import { plots } from "./capital";
import { keepId } from "./town";

type Street = [number, number];
export function delivery(id: number): Street[] {
  const gate: Street[] = [
    [0.14, 7.8],
    [0.14, 5.08],
  ];
  if (id === 6) return [...gate, [0.74, 5.08]];
  if (id === keepId) return [...gate, [0.14, 0.91], [-1.42, 0.91]];
  const [x, z] = plots[id],
    side = Math.sign(x);
  if (id >= 7) return [...gate, [0.14, 3.98], [side * 1.57, 3.98]];
  return [
    ...gate,
    [0.14, 2.7],
    [side * 2.99, 2.7],
    [side * 2.99, z],
    [side * 3.35, z],
  ];
}

function route(points: Street[]) {
  const curve = new T.CurvePath<T.Vector3>();
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [a, b] = points[i];
    curve.add(new T.LineCurve3(new T.Vector3(x, 0, z), new T.Vector3(a, 0, b)));
  }
  return curve;
}

// The crowd lives outside the building pick list. A building preview cannot
// dispatch a porter until its job actually enters the construction queue.
export function castleLife(scene: T.Object3D, chapter: number) {
  const crowd = joint(scene);
  crowd.name = "Gate watch and quartermasters";
  const f = new Forge(),
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const plume = haze();

  const rand = randomFor(91 + chapter);
  const frost = chapter === 2,
    ash = chapter === 5;
  const air = new T.BufferGeometry();
  const motes = new T.BufferAttribute(
    new Float32Array((frost ? 350 : 144) * 3),
    3,
  );
  air.setAttribute("position", motes);
  const seeds = Array.from({ length: motes.count }, () => [
    rand() * 16 - 8,
    rand() * 13 - 6,
    rand(),
    rand(),
  ]);
  const flecks = new T.Points(
    air,
    new T.PointsMaterial({
      map: plume,
      color: frost ? 0xd4ecff : ash ? 0xff8621 : 0xffe6a3,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      sizeAttenuation: false,
      size: frost ? 5 : 3.3,
      opacity: frost ? 0.89 : 0.61,
    }),
  );
  flecks.frustumCulled = false;
  crowd.add(flecks);
  const hearths = [-1, 1].map((side) => {
    const f = new Forge();
    f.box(0x705048, side * 1.14, 3.56, -2.61, 0.3, 1.43, 0.34);
    for (const y of [4.06, 4.27])
      f.box(0xb19c85, side * 1.14, y, -2.61, 0.41, 0.09, 0.43);
    f.box(0x251d1f, side * 1.14, 4.322, -2.61, 0.25, 0.02, 0.28);
    f.mesh(crowd, mat);
    const puffs = Array.from({ length: 9 }, () => {
      const smoke = new T.Sprite(
        new T.SpriteMaterial({
          map: plume,
          transparent: true,
          depthWrite: false,
          color: frost ? 0xd5e1ed : 0xc9bdac,
        }),
      );
      crowd.add(smoke);
      return smoke;
    });
    return (t: number) =>
      puffs.forEach((smoke, k) => {
        const a = (k / 9 + t * 0.17 + 0.21 * side + 1) % 1;
        smoke.position.set(
          side * 1.14 + a * a * 1.92 + 0.19 * a * Math.sin(t * 1.7 + a * 12),
          4.31 + 2.67 * a,
          -2.61 - 0.75 * a + 0.21 * a * Math.cos(a * 11 + t),
        );
        smoke.scale.set(0.42 + 1.73 * a, 0.72 + 1.69 * a, 1);
        smoke.material.opacity = 0.55 * (1 - a) ** 1.5;
      });
  });
  const gates = [-1, 1].map((s) => {
    const lamp = glow(crowd, plume, 0xff842d, 1.39);
    lamp.position.set(s * 0.57, 1.13, -0.25);
    return lamp;
  });
  const torches = [-1, 1].flatMap((side) =>
    [1.32, 4.76].flatMap((z, i) =>
      Array.from({ length: 5 }, (_, k) => {
        const smoke = new T.Sprite(
          new T.SpriteMaterial({
            map: plume,
            transparent: true,
            depthWrite: false,
            color: 0xd9c8b9,
          }),
        );
        crowd.add(smoke);
        return (t: number) => {
          const a = (t * 0.61 + k * 0.2 + 0.22 * i + 0.4 * side + 1) % 1;
          smoke.position.set(
            1.08 * side + 0.49 * a * a + 0.036 * Math.sin(t * 4 + k),
            0.87 + a * 1.39,
            z + 0.079 * Math.cos(t * 2 + a * 3),
          );
          smoke.scale.setScalar(0.23 + 0.82 * a);
          smoke.material.opacity = (1 - a) * 0.33;
        };
      }),
    ),
  );
  const patrols: Street[][] = [
    [
      [-0.35, 6.34],
      [-0.35, 1.08],
    ],
    [
      [-2.95, 2.81],
      [-2.95, -3.69],
    ],
    [
      [3.06, -3.87],
      [3.06, 2.65],
    ],
    [
      [0.4, 0.74],
      [0.4, 6.34],
    ],
    [
      [-2.8, 2.58],
      [-0.66, 2.58],
    ],
    [
      [2.88, 0.97],
      [0.75, 0.97],
    ],
  ];
  let task = -1;
  const people = Array.from({ length: 8 }, (_, i) => {
    const porter = i >= 6,
      guard = i === 0 || i === 3;
    const root = joint(crowd);
    const shirt = porter
      ? 0xad612a
      : guard
        ? 0x395284
        : [0x873141, 0x356f56, 0xa98353][i % 3];
    const body = joint(root);
    const iron = 0x65768b,
      brass = 0xc89952,
      boot = 0x39251d,
      skin = 0xc49068;
    f.plate(shirt, 0, 0.255, 0, 0.064, 0.091, 0.143, 0.8);
    f.plate(guard ? iron : shirt, 0, 0.368, 0, 0.11, 0.071, 0.137, 0.67);
    f.plate(boot, 0, 0.301, 0, 0.083, 0.086, 0.038, 0.8);
    f.box(brass, 0, 0.3, 0.065, 0.044, 0.03, 0.01);
    f.orb(skin, 0, 0.492, 0.014, 0.064, 0.076, 0.065);
    f.orb(guard ? iron : boot, 0, 0.528, -0.006, 0.074, 0.068, 0.075);
    f.plate(guard ? brass : shirt, 0, 0.532, 0, 0.073, 0.092, 0.032);
    if (guard) {
      f.rod(boot, [0.122, 0.016, 0.082], [0.122, 0.84, 0.082], 0.011);
      f.rod(iron, [0.122, 0.84, 0.082], [0.122, 0.94, 0.082], 0.029, 0.001);
      f.box(shirt, 0, 0.34, -0.077, 0.185, 0.239, 0.01, 0.17);
      f.orb(brass, -0.133, 0.31, 0.05, 0.024, 0.13, 0.11);
      f.orb(shirt, -0.138, 0.31, 0.05, 0.026, 0.114, 0.091);
    }
    const legs: T.Group[] = [];
    for (const s of [-1, 1]) {
      f.rod(
        shirt,
        [s * 0.093, 0.414, 0],
        [s * 0.128, 0.286, 0.066],
        0.038,
        0.029,
      );
      f.rod(
        skin,
        [s * 0.128, 0.286, 0.066],
        [s * 0.118, 0.343, 0.138],
        0.032,
        0.024,
      );
    }
    f.mesh(body, mat);
    for (const s of [-1, 1]) {
      const leg = joint(root, s * 0.046, 0.225, 0);
      f.rod(boot, [0, 0, 0], [0, -0.196, 0], 0.038, 0.028);
      f.orb(boot, 0, -0.2, 0.018, 0.034, 0.032, 0.057);
      f.mesh(leg, mat);
      legs.push(leg);
    }
    const load = joint(body, 0, 0.368, 0.166);
    if (porter) {
      if (i === 6) {
        f.box(0x87522b, 0, 0, 0, 0.216, 0.16, 0.17);
        for (const s of [-1, 1])
          f.box(brass, s * 0.068, 0, 0, 0.02, 0.168, 0.182);
      } else {
        for (let l = 0; l < 3; l++)
          f.box(0xb38a5c, 0, l * 0.043, 0, 0.45, 0.04, 0.13);
      }
      f.mesh(load, mat);
    }
    // Moving silhouettes use contact shadows, so the static city shadow
    // map can stay cached between construction changes.
    root.traverse((node) => {
      node.castShadow = false;
    });
    const shadow = new T.Mesh(
      new T.PlaneGeometry(0.56, 0.42),
      new T.MeshBasicMaterial({
        map: plume,
        color: 0x160f16,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.018;
    root.add(shadow);
    let path = route(patrols[i] ?? delivery(keepId));
    return {
      assign(built: number, job: number) {
        root.visible = porter
          ? job >= 0
          : i < Math.min(6, 2 + Math.floor(built / 2));
        if (porter && job !== task && job >= 0) path = route(delivery(job));
      },
      move(time: number) {
        if (!root.visible) return;
        const length = path.getLength();
        const u =
          ((time * (0.54 + 0.068 * (i % 3))) / (length + 1) +
            (porter ? (i - 6) * 0.95 : i * 0.353)) %
          2;
        const inbound = u < 1;
        const d = Math.min(length, (inbound ? u : u - 1) * (length + 1));
        const v = inbound ? d / length : 1 - d / length;
        const p = path.getPoint(v)!,
          dir = path.getTangent(v);
        root.position.copy(p);
        root.rotation.y = Math.atan2(dir.x, dir.z) + (inbound ? 0 : Math.PI);
        root.translateX(0.084);
        const swing = Math.sin(d * 17) * Math.min(1, d * 6, (length - d) * 6);
        body.position.y = 0.019 * Math.abs(swing);
        body.rotation.z = 0.057 * swing;
        legs[0].rotation.x = -swing * 0.52;
        legs[1].rotation.x = swing * 0.52;
        load.visible = inbound && d < length;
      },
    };
  });
  return {
    assign(built: number, job: number) {
      people.forEach((p) => p.assign(built, job));
      task = job;
    },
    draw(time: number) {
      for (let i = 0; i < seeds.length; i++) {
        const [x, z, start, speed] = seeds[i],
          phase = time * (0.045 + speed * 0.048);
        const y = (start + phase) % 1;
        motes.setXYZ(
          i,
          x + Math.sin(phase * 7 + i) * 0.75,
          (frost ? 1 - y : y) * 5.91,
          z + 0.59 * Math.cos(phase * 9 + i),
        );
      }
      motes.needsUpdate = true;
      hearths.forEach((fn) => fn(time));
      gates.forEach(
        (lamp, i) =>
          (lamp.material.opacity = 0.61 + 0.12 * Math.sin(time * 5 + i * 7)),
      );
      people.forEach((p) => p.move(time));
      torches.forEach((fn) => fn(time));
    },
  };
}
