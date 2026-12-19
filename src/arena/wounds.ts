import * as T from "three";
import { clamp, smooth, texture } from "./effects";
import { span } from "./procession";
import { maxRounds, type Fight } from "../combat";

// Build the stain history from the combat frames, so changing view or
// pausing cannot duplicate a hit. Everything stays local to this battle.
export function wounds(
  scene: T.Scene,
  fight: Fight,
  homes: T.Vector3[],
  motion: number,
) {
  const speck = (i: number) => (((Math.sin(i * 133.17) * 9371.34) % 1) + 1) % 1;
  const stain = texture(256, (c) => {
    c.fillStyle = "#ffffff";
    for (let j = 0; j < 175; j++) {
      const a = j * 2.4,
        radius = 105 * speck(j + 5);
      const size = j < 60 ? 0.9 + speck(j) * 3 : 6 + speck(j) * 17;
      const r = j < 60 ? radius : radius * 0.51;
      c.beginPath();
      c.ellipse(
        128 + Math.cos(a) * r,
        128 + Math.sin(a) * r,
        size,
        size * 0.66,
        a,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  });
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshStandardMaterial({ color: 0x740412, roughness: 0.76 }),
    4 * 30,
  );
  const patches = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0x560710,
      map: stain,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    }),
    maxRounds * fight.ids.length * 4 + fight.ids.length,
  );
  for (const mesh of [drops, patches]) {
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
  }
  let processed = 0;
  const stamps: {
    i: number;
    step: number;
    loss: number;
    dead: boolean;
    tick?: boolean;
  }[] = [];
  const obj = new T.Object3D();
  return (step: number, after: number, distance = 0, portrait = false) => {
    while (processed <= step) {
      const index = processed++;
      const f = fight.frames[index];
      f.change.forEach((v, i) => {
        if (v >= 0 || (!!f.tick && f.hp[i])) return;
        stamps.push({
          i,
          step: index,
          loss: -v / fight.frames[0].hp[i],
          dead: !f.hp[i],
          tick: !!f.tick,
        });
      });
    }
    patches.count = drops.count = 0;
    for (const hit of stamps) {
      if (hit.step > step || (hit.step === step && after < 0)) break;
      const t = hit.step === step ? clamp(after) : 1;
      const { i, loss, dead } = hit;
      const origin = homes[i],
        seed = hit.step * 29 + i;
      const strength = Math.sqrt(loss);
      const size =
        (0.24 + 1.12 * strength + (dead ? 1.18 : 0)) *
        smooth((t - 0.18) / 0.82);
      obj.position.copy(origin);
      const offset = ((fight.frames[hit.step].wave ?? 1) - 1) * span - distance;
      if (Math.abs(offset) > 13) continue;
      if (portrait) obj.position.z -= offset;
      else obj.position.x += offset;
      obj.position.y = 0.012;
      obj.position.x += (speck(seed) - 0.5) * 0.63;
      obj.position.z += (speck(seed + 1) - 0.5) * 0.72;
      obj.rotation.set(-Math.PI / 2, 0, speck(seed) * 6.28);
      obj.scale.set(size * 1.25, size, 1);
      obj.updateMatrix();
      patches.setMatrixAt(patches.count++, obj.matrix);
      if (t >= 1 || !motion || hit.tick) continue;
      for (let j = 0; j < Math.ceil(4 + 26 * strength); j++) {
        const a = 2.4 * j + seed;
        const r = (0.3 + 1.7 * strength) * t * (0.6 + speck(seed + j));
        const y = 1.1 + (speck(j + seed + 8) * 2.1 - 0.45) * t - 3.2 * t * t;
        if (y < 0.03) continue;
        obj.position.copy(origin);
        const offset =
          ((fight.frames[hit.step].wave ?? 1) - 1) * span - distance;
        if (Math.abs(offset) > 13) continue;
        if (portrait) obj.position.z -= offset;
        else obj.position.x += offset;
        obj.position.x += Math.cos(a) * r;
        obj.position.z += Math.sin(a) * r;
        obj.position.y = y;
        const width = (0.012 + strength * 0.03) * (0.65 + speck(j));
        obj.rotation.set(0, -a, Math.atan2(1 - 5 * t, 1));
        obj.scale.set(width * 2.7, width, width);
        obj.updateMatrix();
        drops.setMatrixAt(drops.count++, obj.matrix);
      }
    }
    drops.instanceMatrix.needsUpdate =
      patches.instanceMatrix.needsUpdate = true;
  };
}
