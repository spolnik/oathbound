import * as T from "three";
import { proportions } from "../game";
import { impact, release, stringRecoil } from "../battleAudio";
import { smooth, clamp } from "./effects";
import type { Knight } from "./knight";
import { reach } from "./stance";

const up = new T.Vector3(0, 1, 0);
const forward = new T.Vector3(0, 0, 1);

// A replacement bow may join the string and inlay in one mesh. Only the
// string has faces spanning more than half a metre at human scale.
function bowFrame(grip: T.Object3D, scale: number, drawLength: number) {
  const shelf = 0.098 * scale;
  const relic = grip.children.find((c) => c.userData.bow);
  const parts: T.Mesh[] = [];
  // A gallery fitting hides the meshes of a relic while its socket stays.
  if (relic)
    relic.traverseVisible((c) => {
      if (c instanceof T.Mesh) parts.push(c);
    });
  if (!parts.length)
    for (const child of grip.children)
      if (
        child instanceof T.Mesh &&
        child.visible &&
        child.name.startsWith("GripL")
      )
        parts.push(child);

  grip.updateWorldMatrix(true, true);
  const inverse = grip.matrixWorld.clone().invert();
  const originals = parts.map((m) => m.geometry);
  const anchors = new T.Box3();
  const v = new T.Vector3();
  for (const part of parts) {
    const g: T.BufferGeometry = part.geometry;
    const pos = g.attributes.position;
    let keep: number[] | undefined;
    const count = g.index?.count ?? pos.count;
    const toGrip = new T.Matrix4().multiplyMatrices(inverse, part.matrixWorld);
    for (let i = 0; i < count; i += 3) {
      const a = g.index?.getX(i) ?? i,
        b = g.index?.getX(i + 1) ?? i + 1,
        c = g.index?.getX(i + 2) ?? i + 2;
      if (
        Math.max(pos.getY(a), pos.getY(b), pos.getY(c)) -
          Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) <
        0.5 * scale
      ) {
        keep?.push(a, b, c);
        continue;
      }
      // Most pieces contain no cord. Allocate a replacement index only
      // after finding the first triangle we actually need to strip.
      if (!keep) {
        keep = [];
        for (let j = 0; j < i; j++) keep.push(g.index?.getX(j) ?? j);
      }
      for (const index of [a, b, c])
        anchors.expandByPoint(
          v.fromBufferAttribute(pos, index).applyMatrix4(toGrip),
        );
    }
    if (!keep) continue;
    if (!keep.length) part.visible = false;
    else {
      part.geometry = g.clone();
      part.geometry.setIndex(keep);
    }
  }
  if (anchors.isEmpty()) return;
  const centre = anchors.getCenter(new T.Vector3());
  const span = (anchors.max.y - anchors.min.y) * 0.5;
  const depth = Math.hypot(centre.x, centre.z);
  const axis = centre.clone().setY(0).normalize();
  const yaw = Math.atan2(axis.x, -axis.z);
  // Bend just the outer limbs, preserving the glove and grip. Every archer
  // has private position buffers so a second Rowan can fire independently.
  const limbs = parts.flatMap((m, index) => {
    if (!m.visible) return [];
    const g: T.BufferGeometry = originals[index];
    const rest = g.attributes.position;
    const toGrip = new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld);
    const back = toGrip.clone().invert();
    const local = axis
      .clone()
      .applyMatrix3(new T.Matrix3().setFromMatrix4(back));
    const weights = new Float32Array(rest.count);
    let count = 0;
    for (let i = 0; i < rest.count; i++) {
      const y = v.fromBufferAttribute(rest, i).applyMatrix4(toGrip).y;
      const t = clamp((Math.abs(y) - 0.13 * scale) / (span - 0.13 * scale));
      weights[i] = Math.sign(y) * t * t;
      if (t > 0) count++;
    }
    if (!count) return [];
    // A mixed bow and string already received its private copy above.
    if (m.geometry === g) m.geometry = g.clone();
    const out = m.geometry.attributes.position as T.BufferAttribute;
    out.setUsage(T.DynamicDrawUsage);
    return [
      (bend: number, upper: number, lower: number) => {
        for (let i = 0; i < rest.count; i++) {
          const w = weights[i];
          if (!w) continue;
          v.fromBufferAttribute(rest, i).addScaledVector(
            local,
            Math.abs(w) * bend,
          );
          v.y -= w * (w > 0 ? upper : lower);
          out.setXYZ(i, v.x, v.y, v.z);
        }
        out.needsUpdate = true;
      },
    ];
  });
  const material = new T.MeshBasicMaterial({ color: 0xe9d5a5 });
  const cord = new T.CylinderGeometry(0.0025, 0.0025, 1, 5);
  const strings = [-1, 1].map((side) => {
    const segment = new T.Mesh(cord, material);
    segment.name = side < 0 ? "LowerString" : "UpperString";
    grip.add(segment);
    return { side, segment };
  });
  const tip = new T.Vector3(),
    delta = new T.Vector3(),
    nock = new T.Vector3();
  let last = -1;
  function flex(t: number) {
    if (last === t) return nock;
    last = t;
    const pull = (drawLength - depth) * t;
    const bend = pull * 0.32;
    // The shelf sits above the grip. Each half retains its own rest length.
    const shrink = (length: number) =>
      length - Math.sqrt(length ** 2 - (pull - bend) ** 2);
    const upper = shrink(span - shelf),
      lower = shrink(span + shelf);
    for (const deform of limbs) deform(bend, upper, lower);
    nock
      .copy(axis)
      .multiplyScalar(depth + pull)
      .setY(shelf);
    for (const { side, segment } of strings) {
      tip
        .copy(axis)
        .multiplyScalar(depth + bend)
        .setY(side * (span - (side > 0 ? upper : lower)));
      delta.subVectors(tip, nock);
      segment.scale.y = delta.length();
      segment.position.copy(nock).lerp(tip, 0.5);
      segment.quaternion.setFromUnitVectors(up, delta.normalize());
    }
    return nock;
  }
  flex(0);
  function restore() {
    for (const { segment } of strings) segment.removeFromParent();
    material.dispose();
    cord.dispose();
    parts.forEach((m, i) => {
      m.visible = true;
      if (m.geometry !== originals[i]) {
        m.geometry.dispose();
        m.geometry = originals[i];
      }
    });
  }
  return { flex, yaw, depth, restore };
}

// The elbow guides keep each full draw distinct when hand IK takes over.
// Keep the nock, string lengths and point of impact in the same units.
const drawStyles: Partial<
  Record<
    number,
    {
      shelf: number;
      bowElbow: number;
      drawElbow: number;
      tilt: number;
      feather: number;
      tip: number;
    }
  >
> = {
  19: {
    shelf: 0.335,
    bowElbow: -1,
    drawElbow: 0.05,
    tilt: -0.07,
    feather: 0x9eca50,
    tip: 0xbbce91,
  },
  24: {
    shelf: 0.374,
    bowElbow: -0.5,
    drawElbow: 0.69,
    tilt: 0.04,
    feather: 0xffbb39,
    tip: 0xe7bd65,
  },
  27: {
    shelf: 0.404,
    bowElbow: -0.68,
    drawElbow: 0.27,
    tilt: 0.08,
    feather: 0x9fe5ff,
    tip: 0xc3eeff,
  },
  30: {
    shelf: 0.368,
    bowElbow: -0.91,
    drawElbow: 0.15,
    tilt: -0.08,
    feather: 0x7ad4ed,
    tip: 0xd7e9f2,
  },
  34: {
    shelf: 0.401,
    bowElbow: -0.48,
    drawElbow: 0.78,
    tilt: 0.06,
    feather: 0xe7a444,
    tip: 0xffc781,
  },
  50: {
    shelf: 0.354,
    bowElbow: -0.36,
    drawElbow: 0.87,
    tilt: -0.1,
    feather: 0xd83926,
    tip: 0xffcb76,
  },
};

function fletchedArrow(id: number) {
  const style = drawStyles[id];
  const arrow = new T.Group();
  arrow.name = "RowanArrow";
  const shaft = new T.Mesh(
    new T.CylinderGeometry(0.008, 0.009, 0.74, 7),
    new T.MeshStandardMaterial({ color: 0xb17439 }),
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = 0.37;
  const point = new T.Mesh(
    new T.ConeGeometry(0.029, 0.092, 4),
    new T.MeshStandardMaterial({
      color: style?.tip ?? 0xe4dec2,
      metalness: 0.65,
      roughness: 0.27,
    }),
  );
  point.rotation.x = Math.PI / 2;
  point.position.z = 0.782;
  arrow.add(shaft, point);
  const feather = new T.Mesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({ color: style?.feather ?? 0xece7c9 }),
  );
  feather.scale.set(0.026, 0.005, 0.079);
  feather.position.z = 0.112;
  arrow.add(feather);
  const cross = feather.clone();
  cross.rotation.z = Math.PI / 2;
  arrow.add(cross);
  arrow.visible = false;
  return arrow;
}

// Sample by normalized action time. No simulation state or previous frame
// is needed to reconstruct the launch point after a seek or a speed change.
export function archery(k: Knight, volley = false) {
  if (!("drawClip" in k) || !k.drawClip) return;
  const [right, left] = k.arms;
  // Match the fitted arm and bow, independently of head size and scene zoom.
  const scale = proportions(k.rest.id).body;
  const drawLength = 0.486 * scale;
  const clearance = 0.044 * scale;
  const arrowLength = 0.828 * scale;
  const bow = bowFrame(left.hand, scale, drawLength);
  if (!bow) return;
  const style = drawStyles[k.rest.id];
  const shortDraw = scale < 1 && !!style;
  const arrow = fletchedArrow(k.rest.id);
  arrow.scale.setScalar(scale);
  const arrows = [arrow];
  if (volley) for (let i = 1; i < 5; i++) arrows.push(arrow.clone());
  k.root.add(...arrows);
  const wrist = new T.Quaternion(),
    inverse = new T.Quaternion(),
    q = new T.Quaternion();
  const original = Array.from({ length: 3 }, () => new T.Quaternion());
  const goal = new T.Vector3(),
    pole = new T.Vector3(),
    nock = new T.Vector3(),
    destination = new T.Vector3(),
    target = new T.Vector3(),
    direction = new T.Vector3();
  function solve(which: typeof right, weight: number) {
    const chain = [which.arm, which.elbow, which.hand];
    for (let i = 0; i < 3; i++) original[i].copy(chain[i].quaternion);
    reach(which, goal, pole, wrist);
    for (let i = 0; i < 3; i++)
      chain[i].quaternion.slerp(original[i], 1 - weight);
  }
  const arrowTip = new T.Vector3();
  const pose = (
    p: number,
    dest?: T.Vector3,
    targets?: readonly number[],
    homes?: readonly T.Vector3[],
  ) => {
    for (const shaft of arrows) shaft.visible = false;
    if (!dest || p <= 0 || p >= 0.84) {
      bow.flex(0);
      return;
    }
    const lift = smooth(p / 0.1);
    const tension = smooth((p - 0.087) / 0.122);
    const relax = smooth((p - release) / stringRecoil);
    const hold = 1 - smooth((p - 0.3) / 0.45);
    const aim = lift * hold;
    // Stand side-on to put the left shoulder behind the bow, sight along +Z.
    // Short arms lift from outside the braid, then turn side-on as
    // tension builds. Starting side-on strands the string hand.
    const turn = shortDraw ? -0.38 - 0.68 * tension : -1.06;
    k.body.rotation.y += (turn - k.hips.rotation.y - k.body.rotation.y) * aim;
    k.body.rotation.x += (0.032 - k.body.rotation.x) * aim;
    k.head.rotation.y += (-turn - 0.02 - k.head.rotation.y) * aim;
    k.head.rotation.x += (-0.03 - k.head.rotation.x) * aim;
    k.head.rotation.z += ((style?.tilt ?? 0.025) - k.head.rotation.z) * aim;
    inverse.copy(k.hips.quaternion).multiply(k.body.quaternion).invert();
    goal
      .set(
        shortDraw ? -0.365 : -0.028,
        style?.shelf ?? 0.371,
        (shortDraw ? 0.58 : 0.52) + 0.219 * tension,
      )
      .multiplyScalar(scale)
      .applyQuaternion(inverse);
    if (style) {
      // Work from the cheek in spine space. Otherwise a heavy lean or
      // tilted stance can leave the drawing hand well in front of the jaw.
      const anchor = direction
        .set(
          shortDraw ? -0.233 : -0.066,
          style.shelf - 0.47,
          shortDraw ? 0.648 : 0.662,
        )
        .multiplyScalar(scale)
        .applyQuaternion(inverse)
        .add(k.head.position);
      goal.lerp(anchor, tension);
    }
    pole.set(1, style?.bowElbow ?? -0.8, -0.25).applyQuaternion(inverse);
    // Cant the riser just enough to pass the shaft beside the leather grip.
    const depth = bow.depth + (drawLength - bow.depth) * tension * (1 - relax);
    wrist
      .copy(inverse)
      .multiply(q.setFromAxisAngle(up, bow.yaw + Math.asin(clearance / depth)));
    solve(left, aim);
    const pull = bow.flex(tension * (1 - relax));
    // Work in the spine frame to keep the drawing fingers on the real nock.
    nock
      .copy(pull)
      .applyQuaternion(left.hand.quaternion)
      .add(left.hand.position)
      .applyQuaternion(left.elbow.quaternion)
      .add(left.elbow.position)
      .applyQuaternion(left.arm.quaternion)
      .add(left.arm.position);
    goal
      .copy(nock)
      .add(
        direction
          .set(
            -0.042 * scale,
            0.002 * scale,
            -(drawLength - bow.depth + 0.095 * scale) * relax,
          )
          .applyQuaternion(inverse),
      );
    pole.set(-1, style?.drawElbow ?? 0.35, -1).applyQuaternion(inverse);
    wrist.copy(inverse).multiply(q.setFromAxisAngle(forward, 1.26));
    solve(right, aim * (1 - smooth((p - 0.256) / 0.28)));
    if (p < 0.098 || p >= impact) return;
    nock
      .applyQuaternion(k.body.quaternion)
      .add(k.body.position)
      .applyQuaternion(k.hips.quaternion)
      .add(k.hips.position);
    // Stay on the string until it straightens. The tip reaches the target
    // at impact. An awakened volley fans out from this same launch point.
    const f = clamp(
      (p - release - stringRecoil) / (impact - release - stringRecoil),
    );
    const spread = targets && homes && f > 0;
    const count = spread ? Math.min(arrows.length, targets.length) : 1;
    const arc = Math.sin(Math.PI * f);
    for (let i = 0; i < count; i++) {
      const shaft = arrows[i];
      shaft.visible = true;
      shaft.position.copy(nock);
      direction.copy(forward);
      if (f > 0) {
        destination.copy(spread ? homes[targets[i]] : dest);
        destination.y += 1.32;
        k.root.worldToLocal(destination);
        const rise =
          Math.min(0.38, 0.057 * destination.length()) +
          (spread ? i * 0.12 : 0);
        const fan = spread ? (i - 2) * 0.24 : 0;
        target.copy(destination).sub(nock);
        target.z -= arrowLength;
        const slope = Math.PI * Math.cos(Math.PI * f);
        target.y += rise * slope;
        target.x += fan * slope;
        direction.lerp(target.normalize(), smooth(f * 5)).normalize();
        shaft.position.lerp(
          destination.addScaledVector(direction, -arrowLength),
          f,
        );
        shaft.position.x += fan * arc;
        shaft.position.y += rise * arc;
      }
      shaft.quaternion.setFromUnitVectors(forward, direction);
      if (!i) {
        arrowTip.copy(shaft.position).addScaledVector(direction, arrowLength);
        k.root.localToWorld(arrowTip);
      }
    }
  };
  // A fitting may switch bows in the middle of a shot. The copies in a
  // volley share geometry and material, so release the prototype only once.
  function detach() {
    bow!.restore();
    for (const shaft of arrows) shaft.removeFromParent();
    const resources = new Set<T.BufferGeometry | T.Material>();
    arrow.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      resources.add(part.geometry);
      resources.add(part.material);
    });
    resources.forEach((item) => item.dispose());
  }
  return { pose, arrowTip, arrow, detach };
}
