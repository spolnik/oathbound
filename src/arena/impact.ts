import * as T from "three";
import { impact } from "../battleAudio";
import { motif, timbres } from "../motifs";
import type { Fight, Frame } from "../combat";
import { smooth, clamp, texture } from "./effects";
import { span } from "./procession";

export function searing(id: number, frame: Frame) {
  if (frame.tick || frame.skill?.healing || frame.actor < 0) return false;
  const kind = motif(id, frame.skill)?.kind;
  return (
    !!frame.skill?.burn ||
    frame.skill?.effect === "burn" ||
    kind === "fire" ||
    kind === "storm" ||
    id === 16
  );
}

// Marks are sampled from the combat record, never emitted as a draw side effect.
// Limit a long battle to the last few blows on each patch of ground.
export function scorchHistory(fight: Fight, step: number, after: number) {
  const events: { slot: number; index: number; wave: number }[] = [];
  const seen = new Set<number>();
  for (let i = after < 0 ? step - 1 : step; i > Math.max(0, step - 24); i--) {
    const f = fight.frames[i];
    if (!searing(fight.ids[f.actor], f)) continue;
    for (const slot of f.affected) {
      if (f.change[slot] >= 0 || seen.has(slot)) continue;
      seen.add(slot);
      events.push({ slot, index: i, wave: f.wave ?? 1 });
    }
  }
  return events;
}

function ashMap() {
  return texture(256, (c) => {
    c.translate(128, 128);
    const a = c.createRadialGradient(0, 0, 9, 0, 0, 121);
    a.addColorStop(0, "#261c1b");
    a.addColorStop(0.58, "#160d08d9");
    a.addColorStop(1, "#20181300");
    c.fillStyle = a;
    c.fillRect(-128, -128, 256, 256);
    for (let i = 0; i < 200; i++) {
      c.rotate(2.4);
      const length = 23 + 94 * Math.abs(Math.sin(i * 17));
      c.beginPath();
      c.moveTo(6, 0);
      c.lineTo(length * 0.65, Math.cos(i) * 8);
      c.lineTo(length, 0);
      c.lineWidth = 0.5 + (i % 7) * 0.8;
      c.strokeStyle = i % 6 ? "#110b0a72" : "#633a226e";
      c.stroke();
    }
  });
}
export function groundImpacts(
  scene: T.Scene,
  fight: Fight,
  homes: T.Vector3[],
  halo: T.Texture,
) {
  const patches = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: ashMap(),
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
    homes.length,
  );
  patches.frustumCulled = false;
  patches.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const flash = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: halo,
      blending: T.AdditiveBlending,
    }),
    homes.length,
  );
  // Establish the colour attribute before the renderer caches the pipeline.
  flash.setColorAt(0, new T.Color());
  flash.frustumCulled = false;
  const obj = new T.Object3D(),
    tint = new T.Color();
  scene.add(patches, flash);
  let key = -1,
    stamps: ReturnType<typeof scorchHistory> = [];
  return (step: number, p: number, distance: number, portrait: boolean) => {
    const after = (p - impact) / (1 - impact);
    const next = step * 2 + Number(after >= 0);
    if (next !== key) {
      key = next;
      stamps = scorchHistory(fight, step, after);
    }
    patches.count = flash.count = 0;
    for (const { slot, index, wave } of stamps) {
      const offset = (wave - 1) * span - distance;
      if (Math.abs(offset) > 13) continue;
      obj.position.copy(homes[slot]);
      obj.position.y = 0.008;
      if (portrait) obj.position.z -= offset;
      else obj.position.x += offset;
      obj.rotation.set(-Math.PI / 2, 0, index * 2.39 + slot);
      obj.scale.setScalar(1.92 * (step === index ? smooth(after * 4) : 1));
      obj.updateMatrix();
      patches.setMatrixAt(patches.count++, obj.matrix);
    }
    patches.instanceMatrix.needsUpdate = true;
    const frame = fight.frames[step];
    const actor = fight.ids[frame.actor];
    const cast = motif(actor, frame.skill);
    const fire = searing(actor, frame);
    if (!frame.tick && (fire || cast) && p > 0.28 && p < 1) {
      const light = smooth((p - 0.28) / 0.24) * (1 - smooth((p - 0.55) / 0.45));
      const color = cast ? timbres[cast.kind][0] : 0xff620a;
      tint.setHex(color).multiplyScalar(light * 1.45);
      for (const i of frame.affected) {
        if (frame.resisted.includes(i)) continue;
        obj.position.copy(homes[i]).setY(0.017);
        obj.rotation.set(-Math.PI / 2, 0, 0);
        obj.scale.setScalar(2.2 + light * 1.6);
        obj.updateMatrix();
        flash.setMatrixAt(flash.count, obj.matrix);
        flash.setColorAt(flash.count++, tint);
      }
      flash.instanceMatrix.needsUpdate = true;
      if (flash.instanceColor) flash.instanceColor.needsUpdate = true;
    }
    return patches.count;
  };
}

// A tapered ribbon follows the front of the strike. Rotating in the local
// attack plane keeps the cutting edge between the bearer and the victim.
export function bladeTrail(scene: T.Scene) {
  const geometry = new T.PlaneGeometry(1, 1, 30, 1);
  const pos = geometry.attributes.position;
  const colors = new T.Float32BufferAttribute(
    new Float32Array(pos.count * 4),
    4,
  );
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i) + 0.5;
    const a = t * 1.98 - 1.6;
    const r = 1 + pos.getY(i) * Math.sin(t * Math.PI) * 0.085;
    pos.setXYZ(i, Math.sin(a) * r, 0, Math.cos(a) * r);
    colors.setXYZW(i, 1, 0.76 + 0.24 * t, 0.46 + 0.5 * t, t * t);
  }
  geometry.setAttribute("color", colors);
  const trail = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  trail.name = "blade-trail";
  scene.add(trail);
  return (
    p: number,
    origin: T.Vector3,
    dir: T.Vector3,
    multi: boolean,
    axe: boolean,
  ) => {
    trail.visible = p > 0.34 && p < 0.72;
    if (!trail.visible) return;
    const advance = clamp((p - 0.34) / 0.38);
    trail.position.copy(origin).setY(1.29);
    trail.rotation.set(0, Math.atan2(dir.x, dir.z), axe ? -1.2 : -0.47, "YZX");
    trail.rotateY((advance - 0.5) * (multi ? 4 : 2.55) - 0.22);
    trail.scale.setScalar(multi ? 1.95 : 1.41);
    trail.material.opacity = Math.sin(advance * Math.PI) ** 2 * 0.94;
  };
}

// World-space metal sparks. The visible segment is the last few milliseconds
// of a ballistic trajectory, so its slope turns down as the spark cools.
export function ricochet(scene: T.Scene) {
  const g = new T.BufferGeometry();
  const count = 32;
  const pos = new T.Float32BufferAttribute(new Float32Array(count * 6), 3);
  const color = new T.Float32BufferAttribute(new Float32Array(count * 6), 3);
  for (let j = 0; j < count; j++) {
    color.setXYZ(j * 2, 0.03, 0.006, 0);
    color.setXYZ(j * 2 + 1, 1, 0.55 + (0.44 * (j % 3)) / 2, 0.4);
  }
  g.setAttribute("position", pos);
  g.setAttribute("color", color);
  const lines = new T.LineSegments(
    g,
    new T.LineBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  lines.frustumCulled = false;
  scene.add(lines);
  return (
    after: number,
    source: T.Vector3,
    dest: T.Vector3,
    shield: boolean,
  ) => {
    lines.visible = after >= 0 && after < 0.8;
    if (!lines.visible) return;
    const dir = Math.atan2(source.x - dest.x, source.z - dest.z);
    const time = 0.49 * after + 0.014;
    lines.position.set(
      dest.x + 0.34 * Math.sin(dir),
      1.18,
      dest.z + 0.34 * Math.cos(dir),
    );
    lines.material.color.setHex(shield ? 0x72ddff : 0xffbb60);
    lines.material.opacity = 1 - smooth(after / 0.8);
    for (let j = 0; j < count; j++) {
      const yaw = dir + 2.55 * Math.cos(23.4 * j);
      const speed = 1.13 + (3.74 * ((j * 13) % 31)) / 31;
      const lift = 2.84 * Math.sin(j * 19.5) + 0.6;
      for (let end = 0; end < 2; end++) {
        const t = Math.max(0, time - (end ? 0 : 0.062));
        pos.setXYZ(
          j * 2 + end,
          Math.sin(yaw) * speed * t,
          Math.max(-1.16, lift * t - 4.9 * t * t),
          Math.cos(yaw) * speed * t,
        );
      }
    }
    pos.needsUpdate = true;
  };
}
