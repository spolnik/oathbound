import { Mesh, Quaternion, Vector3 } from "three";
import { impact, release, stringRecoil } from "../battleAudio";
import { drake, proportions } from "../game";
import type { Frame } from "../combat";
import { shieldHP } from "../status";
import type { Knight } from "./knight";
import { smooth, clamp } from "./effects";
import { contactPhase, motions } from "./motion";

// Walk in metres. During the support half of a cycle the boot moves back
// exactly as far as the hips move forward. The bent knee then clears the
// ground to bring the foot ahead again. Reversing distance backs out of a hit.
export function footfall(distance: number, step: number, left: boolean) {
  const phase = (distance / (2 * step) + (left ? 0.5 : 0)) % 1;
  const time = phase * 2;
  if (time <= 1) return { reach: (0.5 - time) * step, lift: 0 };
  const t = time - 1;
  return {
    reach: step * (2 * smooth(t) - 0.5 - t),
    lift: Math.sin(Math.PI * t) ** 2,
  };
}

// A rigid boot is part of each shin on the Blender rigs. Cache the lowest
// silhouettes for different foot angles, including raised toes and heels.
function sole(knee: Knight["legs"][number]["knee"]) {
  const points: Vector3[] = [];
  const v = new Vector3();
  let bottom = 0;
  for (const child of knee.children) {
    if (!(child instanceof Mesh)) continue;
    child.updateMatrix();
    const attr = child.geometry.getAttribute("position");
    for (let n = 0; n < attr.count; n++) {
      v.fromBufferAttribute(attr, n).applyMatrix4(child.matrix);
      if (v.y < -0.31) {
        points.push(v.clone());
        bottom = Math.min(bottom, v.y);
      }
    }
  }
  if (!points.length) return [];
  const samples = new Set<Vector3>();
  for (let i = 0; i < 16; i++) {
    const heading = (i * Math.PI) / 8;
    const direction = new Vector3(Math.cos(heading), -1, Math.sin(heading));
    const edge = points.reduce((best, p) =>
      p.dot(direction) > best.dot(direction) ? p : best,
    );
    samples.add(edge);
  }
  samples.add(points.find((p) => p.y === bottom)!);
  return [...samples];
}

// In the attack pose, body yaw, grip and cloth remain character specific.
// Work in the hip frame so a change of camera can never change a footfall.
function strideLength(rig: Knight, id: number) {
  return (rig.role === "Mage" ? 0.59 : 0.92) * proportions(id).body;
}

// The right foot starts at full reach, with the right arm swept back.
export function stridePhase(rig: Knight, id: number, metres: number) {
  return (metres / (2 * strideLength(rig, id) * rig.root.scale.x)) % 1;
}

export function footwork(rig: Knight, id: number) {
  if (!("rest" in rig) || drake(id)) return;
  const scale = proportions(id).body;
  const boots = rig.legs.map((leg) => sole(leg.knee));
  const point = new Vector3();
  const step = strideLength(rig, id);
  const march = rig.marchClip;
  const planted =
    rig.drawClip ||
    rig.chopClip ||
    rig.maulClip ||
    rig.mageClip ||
    rig.boltClip ||
    (id === 5 && rig.strikeClip)
      ? boots.map(() => new Vector3())
      : undefined;
  const axis = new Vector3(),
    rotation = new Quaternion(),
    chest = new Quaternion();
  function contacts(down: number) {
    let floor = Infinity;
    for (const [j, { thigh, knee }] of rig.legs.entries()) {
      const support = planted?.[j];
      if (support) support.y = Infinity;
      for (const sensor of boots[j]) {
        point
          .copy(sensor)
          .applyQuaternion(knee.quaternion)
          .add(knee.position)
          .applyQuaternion(thigh.quaternion)
          .add(thigh.position);
        if (march && !down) point.applyQuaternion(rig.hips.quaternion);
        if (support && point.y < support.y) support.copy(point);
        floor = Math.min(floor, point.y);
      }
    }
    return floor;
  }
  return (metres: number, weight: number, progress: number, down: number) => {
    if (down >= 1) return;
    for (const [j, { thigh, knee }] of rig.legs.entries()) {
      if (weight > 0) {
        const gait = footfall(metres / rig.root.scale.x, step, !!j);
        const upper = -knee.position.y,
          lower = 0.642 * scale;
        const rise = 0.155 * gait.lift * scale;
        const height = upper + lower - 0.138 * scale - rise;
        const reach = gait.reach - knee.position.z;
        const d = Math.min(upper + lower - 0.001, Math.hypot(reach, height));
        const a = Math.acos(
          clamp((upper ** 2 + d ** 2 - lower ** 2) / (2 * d * upper)),
        );
        const b = Math.acos(
          clamp((lower ** 2 + d ** 2 - upper ** 2) / (2 * d * lower)),
        );
        const angle = Math.atan2(reach, height);
        thigh.rotation.x += (-angle - a - thigh.rotation.x) * weight;
        knee.rotation.x += (a + b - knee.rotation.x) * weight;
      }
    }
    let floor = contacts(down);
    if (!Number.isFinite(floor)) return;
    // A staggered stance can leave the forward boot suspended. Level
    // the line between sole contacts while preserving the upper-body aim.
    if (planted && weight < 1 && !down) {
      // Recheck the sole after banking since the lowest edge can switch.
      for (let pass = 0; pass < (weight ? 1 : 2); pass++) {
        const [a, b] = planted;
        const dx = b.x - a.x,
          dz = b.z - a.z,
          span = Math.hypot(dx, dz);
        if (
          span <= 0.1 ||
          !Number.isFinite(a.y + b.y) ||
          Math.abs(b.y - a.y) < 0.0001
        )
          break;
        const angle = Math.atan2(b.y - a.y, span) * (1 - weight);
        rotation.setFromAxisAngle(axis.set(dz / span, 0, -dx / span), angle);
        chest.copy(rig.hips.quaternion).multiply(rig.body.quaternion);
        rig.hips.quaternion.premultiply(rotation);
        rig.body.quaternion.copy(rig.hips.quaternion).invert().multiply(chest);
        floor = contacts(down);
      }
    }
    // The two airborne wardens use different arcs. Keep both heels on
    // the measured floor at the boundaries, including after a replay seek.
    if (rig.mageClip && (id === 60 || id === 63)) {
      const t = clamp((progress - 0.1) / (id === 60 ? 0.8 : 0.68));
      const height = (id === 60 ? 0.47 : 0.32) * Math.sin(Math.PI * t) ** 2;
      rig.hips.position.y +=
        (height - floor - rig.hips.position.y) * (1 - smooth(down * 4));
      return;
    }
    // Seraph rises from the measured floor, even when a fast replay skips
    // directly to the top of the arc. The old ascend gesture is bypassed.
    if (rig.boltClip && motions[id][0] === "ascend") {
      const t = clamp((progress - 0.08) / 0.84);
      const height = 0.46 * Math.sin(Math.PI * t) ** 2;
      rig.hips.position.y +=
        (height - floor - rig.hips.position.y) * (1 - smooth(down * 4));
      return;
    }
    // A fitted bow needs a stable launch through string recoil. Apply the
    // jump *above* the measured ground so the landing cannot bury a boot.
    if (rig.drawClip && motions[id][0] === "vault") {
      const t = clamp(
        (progress - release - stringRecoil) / (id === 4 ? 0.34 : 0.45),
      );
      const height = 4 * t * (1 - t) * (id === 4 ? 0.14 : 0.31) * scale;
      rig.hips.position.y +=
        (height - floor - rig.hips.position.y) * (1 - smooth(down * 4));
      return;
    }
    // Preserve intentional airtime on jumping attacks, not accidental drift
    // from combining a deep wind-up with the staggered ready pose.
    const air = motions[id][0] === "vault" || motions[id][0] === "ascend";
    const lift = air
      ? smooth((progress - 0.2) / 0.14) * smooth((0.78 - progress) / 0.17)
      : 0;
    rig.hips.position.y +=
      (-floor - rig.hips.position.y) * (1 - lift) * (1 - smooth(down * 4));
  };
}

// Keep the direction of the lethal blow until a revival, even as the next
// attacker turns. A poison or burn death has no physical launch direction.
export function finalBlow(frames: Frame[], step: number, i: number) {
  if (frames[step].hp[i]) return;
  while (step > 0 && !frames[step - 1].hp[i]) step--;
  const fatal = frames[step];
  if (!fatal.tick && fatal.actor >= 0 && fatal.change[i] < 0)
    return fatal.actor;
}

export function absorbed(previous: Frame, frame: Frame, i: number) {
  return (
    !frame.tick &&
    frame.affected.includes(i) &&
    shieldHP(previous.statuses[i]) > shieldHP(frame.statuses[i])
  );
}

// A shield bearer anticipates the strike. Other units brace behind a
// magical barrier only when the simulation actually spends shield HP.
export function receiveBlow(
  k: Knight,
  id: number,
  p: number,
  shield: boolean,
  force: number,
  side: number,
  down: number,
) {
  if (drake(id) || p >= 1 || !p) return;
  const absorb = shield || k.role === "Guardian";
  const brace =
    smooth((p - 0.27) / 0.22) * (1 - smooth((p - 0.57) / 0.26)) * (1 - down);
  const hit =
    smooth((p - impact) / 0.075) *
    (1 - smooth((p - 0.635) / 0.285)) *
    (1 - down);
  if ("braceClip" in k && absorb)
    k.braceClip?.(contactPhase(p), brace * Math.min(1, 0.5 + force));
  const pressure = brace * (absorb ? 0.16 : 0.054);
  k.body.rotation.x += pressure;
  k.head.rotation.x -= 0.4 * pressure;
  k.body.rotation.z += side * hit * force * 0.26;
  k.body.rotation.y += side * hit * force * 0.31;
  k.head.rotation.y -= side * hit * 0.17;
  k.cape.rotation.x += 0.23 * hit;
  for (const { thigh, knee } of k.legs) {
    thigh.rotation.x -= pressure;
    knee.rotation.x += 2 * pressure;
  }
  if (k.role === "Guardian") {
    const guard = k.arms[id === 5 ? 0 : 1];
    guard.arm.rotation.x -= brace * 0.72;
    guard.arm.rotation.z += (id === 5 ? -1 : 1) * 0.18 * brace;
    guard.elbow.rotation.x -= brace * 0.26;
    guard.hand.rotation.x += brace * 0.92;
    k.body.rotation.y -= (id === 5 ? -1 : 1) * 0.25 * brace;
  }
}
