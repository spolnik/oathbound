import { posture } from "./posture";
import { smooth } from "./effects";
import { Euler, Mesh, Quaternion, type Object3D, type Vector3 } from "three";
import type { Knight } from "./knight";

// Keep the shared GLB geometry immutable. Clones have their own joints and
// morph weights, even when two wyverns attack on successive turns.
export function drakeRig(root: Object3D, clips = root.animations) {
  const rays: Object3D[] = [];
  const wings: Object3D[] = [];
  const links: Object3D[] = [];
  const extended: Quaternion[] = [];
  const claws: Object3D[] = [];
  const sails: { weights: number[]; index: number }[] = [];
  root.traverse((part) => {
    if (/^Ray[RL]\d$/.test(part.name)) rays.push(part);
    if (/^(Arm|Elbow)[RL]$/.test(part.name)) wings.push(part);
    if (Array.isArray(part.userData.unwind)) {
      links.push(part);
      extended.push(
        new Quaternion().fromArray(part.userData.unwind).normalize(),
      );
    }
    if (part.name.startsWith("Forelimb") && part.userData.rigJoint)
      claws.push(part);
    if (!(part instanceof Mesh)) return;
    const index = part.morphTargetDictionary?.Downstroke;
    if (index !== undefined && part.morphTargetInfluences)
      sails.push({ weights: part.morphTargetInfluences, index });
  });
  // Exported joints have different local axes. Accumulate the uncurled
  // orientations once so each segment can be aimed in the hip frame.
  const straight = new Quaternion();
  const axes = extended.map((q) => straight.multiply(q).clone());
  const venom = claws.length === 0;
  return {
    links,
    axes,
    claws,
    sails,
    rays,
    wings: wings.concat(rays),
    idle: posture(root, clips, "Roost"),
    flap: posture(root, clips, "Wingbeat"),
    tuck: posture(root, clips, "Tuck"),
    brake: posture(root, clips, "Brake"),
    roar: posture(root, clips, venom ? "VenomSnap" : "FurnaceRoar"),
  };
}

// Sample secondary motion from the same clock as the strike. Each tail
// link starts from its authored curve and follows the one ahead of it.
export function breathe(
  rig: ReturnType<typeof drakeRig>,
  t: number,
  swing: number,
  down: number,
  venom: boolean,
) {
  const phase = t * (venom ? 2.8 : 1.94);
  const live = 1 - down;
  for (const ray of rig.rays) ray.quaternion.identity();
  if (rig.idle) {
    for (const link of rig.links) link.quaternion.identity();
    rig.idle((phase / (2 * Math.PI)) % 1, live);
  } else
    rig.links.forEach((link, i) => {
      const curl = (i / 9) ** 2;
      link.rotation.set(
        0,
        live *
          (0.008 + curl * (venom ? 0.079 : 0.052)) *
          Math.sin(phase - 0.61 * i),
        0,
      );
    });
  for (const claw of rig.claws) claw.quaternion.identity();
  const open = live * (0.065 + 0.045 * Math.sin(phase - 0.71) + swing * 0.23);
  for (const { weights, index } of rig.sails) weights[index] = open;
}

// Use the full length in the air, easing back to the grounded curl on landing.
export function extension(p: number) {
  return smooth(Math.min(p, 1 - p) / 0.165);
}

function streamTail(rig: ReturnType<typeof drakeRig>, p: number) {
  const align = extension(p);
  const light = rig.claws.length === 0;
  const parent = new Quaternion(),
    joint = new Quaternion(),
    curve = new Euler();
  rig.links.forEach((link, i) => {
    const u = i / (rig.links.length - 1);
    // The heavy base trails slightly below the hips. Lift the flexible tip,
    // with the wingbeat reaching it about half a beat after the shoulders.
    const beat = (light ? 8 : 10) * Math.PI * p - 3.6 * u;
    const pitch =
      -0.065 -
      0.143 * Math.sin(1.55 * Math.PI * u) +
      0.235 * u ** 4 +
      (0.035 + 0.087 * u) * Math.sin(beat);
    const bank = light ? 0 : turn(p) - turn(p - 0.065 * u);
    const yaw =
      (light ? -1 : 1) *
        (0.32 * u ** 3 +
          (0.04 + 0.14 * u) * Math.sin(4 * Math.PI * p - 4.1 * u)) -
      0.36 * bank;
    joint.setFromEuler(curve.set(pitch, yaw, 0, "YXZ")).multiply(rig.axes[i]);
    const local = parent.invert().multiply(joint);
    link.quaternion.slerp(local, align ** (1 + i * 0.086));
    parent.copy(joint);
  });
}

const neutral = new Quaternion();

// A downstroke starts at the shoulder and runs to the trailing fingers.
// In the dive, draw the feet up and uncoil the tail behind the torso.
export function flyover(unit: Knight, p: number, altitude: number) {
  if (!("rest" in unit) || !unit.drake) return;
  const { claws, sails } = unit.drake;
  const wyvern = claws.length === 0;
  const phase = (wyvern ? 8 : 10) * Math.PI * p;
  const beat = Math.sin(phase);
  const unfurl = 1 - (1 - altitude) ** 2;
  const { flap, tuck, brake, wings } = unit.drake;
  if (flap && tuck) {
    // Release the roost pose smoothly as the wing takes the load.
    for (const joint of wings) joint.quaternion.slerp(neutral, unfurl);
    flap((p * (wyvern ? 4 : 5)) % 1, unfurl);
    tuck(unfurl, 1);
    if (p > 0.69) brake?.((p - 0.69) / 0.31, Math.min(1, unfurl * 3));
  } else {
    for (const claw of claws) claw.rotation.x = unfurl * (1.17 + 0.06 * beat);
    for (const { thigh, knee } of unit.legs) {
      thigh.rotation.x = unfurl * (wyvern ? -0.24 : 0.53);
      knee.rotation.x = unfurl * 0.43;
    }
  }
  streamTail(unit.drake, p);
  for (const { weights, index } of sails) {
    const spread = 0.8 - 0.19 * Math.sin(phase - 0.74);
    weights[index] += (spread - weights[index]) * unfurl;
  }
  if (flap && tuck) return;
  unit.arms.forEach(({ arm, elbow }, i) => {
    const side = i ? 1 : -1;
    const sweep = side * ((wyvern ? -0.27 : -0.39) + 0.39 * beat);
    arm.rotation.z += unfurl * (sweep - arm.rotation.z);
    elbow.rotation.y +=
      unfurl * (side * 0.115 * Math.cos(phase) - elbow.rotation.y);
  });
}

function turn(p: number) {
  const phase = smooth(p);
  return (
    Math.PI * (smooth((phase - 0.286) / 0.52) + smooth((phase - 0.81) / 0.19))
  );
}

// Sample the oval at any emission time, including on a rewind or at 4x.
// Hold the inbound line until the leading edge of the flame reaches the party.
export function flightOffset(out: Vector3, p: number, portrait: boolean) {
  const phase = smooth(p);
  const across = Math.sin(Math.PI * phase) ** 2;
  const bank = -1.55 * Math.sin(2 * Math.PI * phase);
  const height =
    Math.sin(Math.PI * p) ** 2 * (2.84 + 0.13 * Math.sin(10 * Math.PI * p));
  out.set(
    portrait ? bank : -6.55 * across,
    height,
    portrait ? 6.65 * across : bank,
  );
  return turn(p);
}
