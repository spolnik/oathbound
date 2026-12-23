import { Matrix4, Quaternion, Vector3 } from "three";
import { proportions, drake } from "../game";
import { drawStyles } from "./drawStyles";
import { impact } from "../battleAudio";
import { twoHandedAxe } from "./company";
import { smooth } from "./effects";
import type { Knight } from "./knight";
import { motions } from "./motion";

// Solve the elbow triangle in spine space. The grip is a child of the
// forearm, so both gauntlets follow the haft without stretching either arm.
export function reach(
  { arm, elbow, hand }: Knight["arms"][number],
  target: Vector3,
  pole: Vector3,
  orientation: Quaternion,
) {
  const a = elbow.position.length(),
    b = hand.position.length();
  const axis = target.clone().sub(arm.position);
  const d = axis.length();
  axis.normalize();
  const along = (d * d + a * a - b * b) / (2 * d);
  pole.projectOnPlane(axis).normalize();
  const joint = pole
    .multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along)))
    .addScaledVector(axis, along);
  const fore = target.sub(arm.position).sub(joint);
  arm.quaternion.setFromUnitVectors(
    elbow.position.clone().normalize(),
    joint.normalize(),
  );
  const inv = arm.quaternion.clone().invert();
  elbow.quaternion.setFromUnitVectors(
    hand.position.clone().normalize(),
    fore.normalize().applyQuaternion(inv),
  );
  hand.quaternion
    .copy(elbow.quaternion)
    .invert()
    .multiply(inv)
    .multiply(orientation);
}

const zAxis = new Vector3(0, 0, 1);
// One-handed realm axes need extra clearance at the top of the swing.
const outsideSwing = new Set([22, 25, 31, 33, 40, 44, 48, 55]);
function readyAxe(k: Knight, id: number, p: number, down: number) {
  const two = twoHandedAxe(id);
  const [right, left] = k.arms;
  const scale = proportions(id).body;
  const load = smooth((p - 0.04) / 0.28) * (1 - smooth((p - 0.32) / 0.2));
  const strike =
    smooth((p - 0.32) / (impact - 0.32)) * (1 - smooth((p - 0.59) / 0.35));
  const follow = smooth((p - impact) / 0.13) * (1 - smooth((p - 0.66) / 0.29));
  // +Z is the attack direction. Turn the cutting edge from forward
  // to downward as the haft swings through the impact plane.
  const authored = "chopClip" in k && k.chopClip;
  // Read the two shoulder keys before solving the wrists. Their average
  // raises and banks the haft. Square the cutting edge on the damage frame.
  const guided = two && authored && !down;
  const lift = guided ? -(right.arm.rotation.x + left.arm.rotation.x) * 0.5 : 0;
  const bank = guided ? (right.arm.rotation.z + left.arm.rotation.z) * 0.5 : 0;
  const longHaft = authored && outsideSwing.has(id);
  const angle =
    0.49 -
    (longHaft ? 0.55 * load : 0) -
    0.88 * load +
    1.01 * strike +
    (guided && scale < 1 ? 0.44 : 0.6) * follow +
    1.24 * down -
    lift * 0.37 * (1 - strike);
  const shaft = new Vector3(
    two
      ? (0.59 + bank * 1.35) * (1 - strike)
      : authored
        ? -0.24 - 0.36 * load
        : -0.24 * (1 - strike),
    Math.cos(angle),
    Math.sin(angle),
  ).normalize();
  const edge = new Vector3(0, -Math.sin(angle), Math.cos(angle));
  // Cant the resting axe away from the face. Roll around the shaft so
  // both fists stay on it, then square the edge before the downswing.
  const roll =
    (two ? 0.72 : -0.81) *
    (1 - smooth((p - 0.035) / 0.29) + smooth((p - 0.65) / 0.34)) *
    (1 - down);
  edge.applyAxisAngle(shaft, roll);
  const toSpine = k.body.quaternion.clone();
  if (authored) toSpine.premultiply(k.hips.quaternion);
  toSpine.invert();
  const q = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(
      edge.clone().negate(),
      shaft.clone().negate(),
      edge.cross(shaft),
    ),
  );
  // Gareth, Ghor and the Raider have a diagonal grip in the painting.
  const cant =
    id === 44
      ? Math.atan2(0.93 * 1.07, 0.36 * scale)
      : id === 2
        ? Math.atan2(0.93, 0.36)
        : id === 13
          ? Math.atan2(0.32, 0.94)
          : 0;
  q.multiply(new Quaternion().setFromAxisAngle(zAxis, -cant));
  q.premultiply(toSpine);
  if (two) {
    const gap = 53 * 0.00265 * scale;
    // Restore the left forearm's length before solving a new swing.
    left.hand.position.y = right.hand.position.y - gap;
    left.hand.position.z = right.hand.position.z;
    const mid = new Vector3(
      -0.052 * load + 0.4 * bank * (1 - strike),
      (0.07 + 0.33 * load + 0.06 * strike - 0.16 * follow + lift * 0.13) *
        scale,
      0.54 + 0.13 * strike - 0.05 * load + lift * 0.04,
    );
    const delta = shaft.applyQuaternion(toSpine).multiplyScalar(gap * 0.5);
    // Pull the shared midpoint in when the leading wrist reaches full
    // extension. Clamping either hand alone would break contact.
    for (const [i, { arm, elbow, hand }] of k.arms.entries()) {
      const offset = mid
        .clone()
        .sub(arm.position)
        .addScaledVector(delta, i ? 1 : -1);
      const length = elbow.position.length() + hand.position.length() - 0.002;
      const forward = Math.sqrt(
        Math.max(0, length ** 2 - offset.x ** 2 - offset.y ** 2),
      );
      mid.z -= Math.max(0, offset.z - forward);
    }
    // Keep the rear elbow low so its cuff clears the knuckles at impact.
    // The wider dwarf shoulders need less outward flare.
    const rear =
      scale < 1 ? new Vector3(-0.1, -1, -1.1) : new Vector3(-0.5, -1, -0.75);
    reach(right, mid.clone().sub(delta), rear, q);
    reach(left, mid.add(delta), new Vector3(1, -1, -0.38), q);
  } else {
    // Bring the fist down in front of the elbow. Keeping the forearm
    // collinear with the haft drives the pommel into the wrist at impact.
    if (authored && !down) {
      // Base guard offsets under the authored wind-up and recovery.
      right.arm.rotation.x -= 0.19;
      right.arm.rotation.z -= 0.19;
      right.elbow.rotation.x -= 0.54;
      if (longHaft) {
        const extend =
          smooth((p - 0.3) / 0.115) * (1 - smooth((p - 0.415) / 0.105));
        right.elbow.rotation.x += 0.24 * extend;
        right.arm.rotation.y -= 0.15 * extend;
        if (scale < 1) {
          // Carry the rising pommel outside the beard and wide shoulder plates.
          right.arm.rotation.y -= 0.12 * load;
          right.arm.rotation.z -= 0.17 * (load + strike);
        }
      }
    } else {
      right.arm.rotation.x =
        -0.19 - 0.71 * load - 0.39 * strike + 0.54 * follow;
      right.arm.rotation.z = -0.19 - 0.27 * load - 0.28 * down;
      // A shorter, stockier forearm already points forward in its rest pose.
      const pitch = Math.atan2(right.hand.position.z, -right.hand.position.y);
      right.elbow.rotation.x = -0.54 - 0.37 * load + (0.24 + pitch) * strike;
    }
    right.hand.quaternion
      .copy(right.arm.quaternion)
      .multiply(right.elbow.quaternion)
      .invert()
      .multiply(q);
    if (longHaft && !down) {
      // Solve inside the elbow's local frame. Keep the pommel clear of
      // the forearm when a skill twists the shoulders across the cut.
      const forearm = right.hand.position.clone().normalize();
      const direction = new Vector3(
        Math.sin(cant),
        -Math.cos(cant),
        0,
      ).applyQuaternion(right.hand.quaternion);
      const bend = forearm.angleTo(direction);
      if (bend < 0.91) {
        const axis = forearm.cross(direction).normalize();
        right.hand.quaternion.premultiply(
          new Quaternion().setFromAxisAngle(axis, 0.91 - bend),
        );
      }
    }
  }
}

// Time is in real seconds, separate from the speed of the combat replay.
// Bias a breath toward a short inhale and a slower release. Vary how often
// each fighter checks their guard independently of the breathing cycle.
function holdGuard(k: Knight, id: number, t: number, weight: number) {
  const [, flex, coil, lean] = motions[id];
  const phase = t * (1.64 + flex * 0.019) + id * 2.399;
  const lift = weight * (Math.sin(phase) + 0.15 * Math.sin(phase * 2));
  const settle = weight * Math.sin(phase - 0.74);
  const shift =
    weight * Math.sin(t * (0.72 + Math.abs(lean) * 0.014) + id * 1.471);
  const check =
    weight *
    (0.5 + 0.5 * Math.cos(t * (0.91 + Math.abs(coil) * 0.005) + id * 1.87)) **
      9;
  const caster = k.role === "Mage" || k.role === "Cleric";
  // Roll around the spine above the belt. Nothing below the hips moves.
  k.body.position.y += lift * 0.015 * proportions(id).body;
  k.body.rotation.x -= lift * 0.037 + check * 0.027;
  k.body.rotation.y += shift * 0.062 + check * coil * 0.002;
  k.body.rotation.z += shift * (caster ? 0.021 : 0.033);
  k.head.rotation.x += 0.027 * settle + 0.056 * check;
  k.head.rotation.y -= 0.053 * shift + check * lean * 0.007;
  k.head.rotation.z -= 0.026 * shift;
  k.cape.rotation.x += 0.044 * settle;
  // Leave the two-hand solver in charge of both grips.
  if (twoHandedAxe(id) || id === 67) return;
  const [right, left] = k.arms;
  if (k.role === "Guardian") {
    const shield = id === 5 ? right : left;
    shield.arm.rotation.x -= 0.056 * settle + 0.15 * check;
    shield.hand.rotation.x += 0.048 * settle + 0.09 * check;
    const blade = id === 5 ? left : right;
    blade.elbow.rotation.x -= 0.04 * lift + 0.094 * check;
  } else if (k.role === "Ranger") {
    // Lift the bow and bring the drawing arm closer to the cheek.
    left.arm.rotation.x -= 0.048 * settle + 0.122 * check;
    left.hand.rotation.x += 0.034 * settle + 0.08 * check;
    right.elbow.rotation.x -= 0.055 * lift + 0.133 * check;
  } else if (caster) {
    // Raise the palm while keeping the staff upright and the orb seated.
    const raise = 0.071 * settle + 0.15 * check;
    right.elbow.rotation.x -= raise;
    right.hand.rotation.x += raise;
    left.arm.rotation.x -= 0.04 * lift;
    left.hand.rotation.x += 0.04 * lift;
  } else {
    left.elbow.rotation.x -= 0.055 * settle + 0.12 * check;
  }
}

// Sample only after the neutral pose and the fighter's individual gesture.
// Stand with a staggered base, flexed knees and eyes on the opponent.
export function battleStance(
  k: Knight,
  id: number,
  p = 0,
  run = 0,
  down = 0,
  seconds?: number,
  squareLanding = false,
) {
  const action = p > 0 && p < 1 ? Math.sin(Math.PI * p) ** 2 : 0;
  const ready = (1 - down) * (1 - 0.84 * action);
  if (drake(id)) {
    // Flex the spine while the planted claws and curled tail stay grounded.
    k.body.rotation.x += 0.047 * ready;
    k.head.rotation.y -= 0.14 * ready;
    k.arms[1].hand.rotation.x += 0.076 * ready;
    k.arms.forEach(({ arm, elbow }, i) => {
      arm.rotation.z += (i ? 1 : -1) * -0.066 * ready;
      elbow.rotation.y += (i ? 1 : -1) * 0.085 * ready;
    });
    return;
  }
  const ranger = k.role === "Ranger",
    caster = k.role === "Cleric" || k.role === "Mage",
    reaver = k.role === "Reaver";
  const wideDraw =
    ranger && "drawClip" in k && k.drawClip && drawStyles[id] !== undefined;
  const weight = (1 - run) * (1 - down) * (1 - 0.47 * action);
  const flex =
    k.role === "Mage"
      ? 0.102
      : (caster ? 0.15 : reaver ? 0.28 : 0.22) + motions[id][1] * 0.002;
  const twist = ranger ? -0.52 : caster ? -0.19 : reaver ? 0.19 : -0.34;
  const lean = (caster ? 0.095 : reaver ? 0.265 : 0.195) * ready;
  k.hips.position.y -=
    weight *
    proportions(id).body *
    ((k.role === "Mage" ? 0.018 : 0.051) + flex * flex * 0.5);
  k.body.rotation.x += lean;
  k.body.rotation.y += twist * ready;
  k.head.rotation.x -= lean * 0.78;
  k.head.rotation.y -= twist * ready * 0.88;
  k.cape.rotation.x += 0.14 * ready;
  k.legs.forEach(({ thigh, knee }, i) => {
    const lead = i ? 1 : -1;
    // A long robe limits the forward stride. Keep both knees inside
    // the fabric while still setting the left foot ahead of the right.
    // Spread the feet sideways for long bows and short dwarf legs
    // and soften the back knee so the rear heel stays down through release.
    if (wideDraw && !squareLanding) {
      thigh.rotation.x -= (flex + 0.14 * lead) * weight;
      thigh.rotation.z += lead * 0.24 * weight;
      knee.rotation.x += (i ? 1.68 : 1.16) * flex * weight;
      return;
    }
    const stride = squareLanding ? 0.045 : k.role === "Mage" ? 0.095 : 0.29;
    thigh.rotation.x -= (flex + stride * lead) * weight;
    thigh.rotation.z += lead * (k.role === "Mage" ? 0.11 : 0.16) * weight;
    knee.rotation.x += 2 * flex * weight;
  });
  if (seconds !== undefined) {
    const guard = (1 - run) * (1 - down) * (1 - action) ** 2;
    holdGuard(k, id, seconds, guard);
    if ("guardClip" in k) k.guardClip?.((seconds / 4.8) % 1, guard);
  }
  if (!("rest" in k)) return;
  const [right, left] = k.arms;
  if (k.maulClip && !down) {
    // The wrist track specifies the angle of the hammer in facing space.
    // Keep that angle through the weight shift and the turn of the hips.
    left.arm.rotation.x -= 0.4 * ready;
    left.elbow.rotation.x -= 0.32 * ready;
    left.arm.rotation.z += 0.25 * ready;
    right.elbow.rotation.x -= 0.72 * ready;
    right.arm.rotation.z -= 0.32 * ready;
    left.hand.rotation.x += 0.23 * ready;
    const chain = k.hips.quaternion
      .clone()
      .multiply(k.body.quaternion)
      .multiply(left.arm.quaternion)
      .multiply(left.elbow.quaternion);
    // Carry the long pommel outside the body. Turn about the elbow so
    // the forearm follows the edge without sliding the grip.
    const tuck = smooth(p / 0.24) * (1 - smooth((p - 0.77) / 0.23));
    if (tuck) {
      const along = left.hand.position.clone().normalize();
      const target = new Vector3(0.52, 0.6, 0.68)
        .normalize()
        .applyQuaternion(left.hand.quaternion)
        .applyQuaternion(chain.clone().invert());
      const correction = new Quaternion().setFromUnitVectors(along, target);
      correction.slerp(new Quaternion(), 1 - tuck);
      left.elbow.quaternion.multiply(correction);
      chain.multiply(correction);
    }
    left.hand.quaternion.premultiply(chain.invert());
    return;
  }
  if (id === 67) {
    // Unlike the hanging axes, the titan holds an upright, left-handed maul.
    const wind = smooth((p - 0.04) / 0.28) * (1 - smooth((p - 0.32) / 0.21));
    const slam =
      smooth((p - 0.33) / (impact - 0.33)) * (1 - smooth((p - 0.62) / 0.33));
    left.arm.rotation.x -= 0.4 * ready + 0.95 * wind + 0.52 * slam;
    left.elbow.rotation.x -= 0.32 * ready + 0.22 * wind;
    left.arm.rotation.z += 0.25 * ready;
    right.elbow.rotation.x -= 0.72 * ready;
    right.arm.rotation.z -= 0.32 * ready;
    k.body.rotation.x += 0.22 * slam;
    const pitch =
      0.25 - 0.91 * wind + (Math.PI / 2 - 0.25) * slam + 1.25 * down;
    left.hand.quaternion
      .copy(k.body.quaternion)
      .multiply(left.arm.quaternion)
      .multiply(left.elbow.quaternion)
      .invert()
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch));
    return;
  }
  if (reaver) {
    readyAxe(k, id, p, down);
    if (twoHandedAxe(id)) return;
  }
  if (k.mageClip && !down) {
    // The open glove is already cupped around its focus in the rest mesh.
    // Keep both wrists steady even when a spell banks the whole torso.
    left.arm.rotation.x -= 0.24 * ready;
    left.arm.rotation.z += 0.1 * ready;
    // Swing the staff around the outside of the split skirt before pitching
    // it forward. The lower shaft passes behind the hand on a lance cast.
    left.arm.rotation.y += 0.18 + 0.34 * (1 - ready);
    left.hand.rotation.z += 0.12;
    left.elbow.rotation.x -= 0.14 * ready;
    right.arm.rotation.x -= 0.12 * ready;
    right.elbow.rotation.y += 0.22 * ready;
    const chain = new Quaternion();
    for (const { arm, elbow, hand } of k.arms) {
      chain
        .copy(k.hips.quaternion)
        .multiply(k.body.quaternion)
        .multiply(arm.quaternion)
        .multiply(elbow.quaternion);
      hand.quaternion.premultiply(chain.invert());
    }
    return;
  }
  if (k.boltClip && !down) {
    left.arm.rotation.x -= 0.22 * ready;
    left.arm.rotation.z += 0.14 * ready;
    left.elbow.rotation.x -= 0.16 * ready;
    right.arm.rotation.x -= 0.24 * ready;
    right.elbow.rotation.x -= 0.53 * ready;
    right.elbow.rotation.y += 0.44 * ready;
    const chain = k.hips.quaternion
      .clone()
      .multiply(k.body.quaternion)
      .multiply(left.arm.quaternion)
      .multiply(left.elbow.quaternion);
    left.hand.rotation.x += 0.13 * ready;
    left.hand.rotation.z = 0.08;
    left.hand.quaternion.premultiply(chain.invert());
    return;
  }
  if (ranger || caster) {
    left.arm.rotation.x -= (ranger ? 0.51 : 0.23) * ready;
    left.elbow.rotation.x -= 0.19 * ready;
    left.hand.rotation.x += (ranger ? 0.72 : 0.42) * ready;
    left.hand.rotation.z -= (ranger ? 0.46 : 0.1) * ready;
    if (ranger) {
      left.hand.rotation.y += 0.38 * ready;
      // Let the string hand follow the drawing forearm through release.
      right.hand.rotation.x *= 0.48;
    }
    if (k.role === "Mage") {
      right.elbow.rotation.y += 0.28 * ready;
      return;
    }
    right.arm.rotation.x -= (ranger ? 0.23 : 0.34) * ready;
    right.elbow.rotation.x -= (ranger ? 1.32 : 0.67) * ready;
    right.elbow.rotation.y += 0.61 * ready;
  } else if (reaver || id === 5) {
    left.arm.rotation.z += 0.28 * ready;
    left.elbow.rotation.x -= 0.94 * ready;
    left.elbow.rotation.y -= 0.46 * ready;
    if (reaver) left.hand.rotation.y -= 0.94 * ready;
  } else {
    right.arm.rotation.z -= 0.44 * ready;
    right.arm.rotation.y -= 0.24 * ready;
    // Raise the guard from the elbow. Keeping the same total pitch at the
    // sword avoids folding the vambrace over the knuckles and signet.
    // Magna's heavy fur mantle needs extra clearance above the fist.
    const lift = id === 35 ? 0.86 : 1.06;
    right.elbow.rotation.x -= lift * ready;
    right.hand.rotation.x -= (2.34 - lift) * ready;
    right.hand.rotation.y += 0.19 * ready;
  }
  if (k.role === "Guardian") {
    const shield = id === 5 ? right : left;
    shield.arm.rotation.x -= 0.49 * ready;
    shield.hand.rotation.x += 0.42 * ready;
    shield.hand.rotation.y += 0.25 * ready;
  }
}
