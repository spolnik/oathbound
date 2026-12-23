import * as T from "three";
import {
  proportions,
  relicArms,
  treasureNames,
  weaponFor,
  type TreasureKey,
} from "../game";
import { wearable } from "./wearables";
import { twoHandedAxe } from "./company";

// Blender joins the weapon and glove by material. Keep the glove plates,
// fingertips and studs near the hand, but remove every distant triangle,
// including the long, straight bowstring that crosses wrist height.
export function mountRelic(
  root: T.Object3D,
  id: number,
  key: TreasureKey,
  source = wearable(key),
  title: string = treasureNames[key],
) {
  const weapon = relicArms[key]?.weapon;
  if (!weapon || !source || weaponFor(id) !== weapon || weapon === "sword")
    return;
  const joint = weapon === "axe" || weapon === "shield" ? "GripR" : "GripL";
  const grip = root.getObjectByName(joint);
  if (!grip) return;
  for (const part of grip.children) {
    if (
      !(part instanceof T.Mesh) ||
      !part.name.startsWith(joint) ||
      part.name.startsWith(joint + "Harness")
    )
      continue;
    const geo = part.geometry as T.BufferGeometry;
    const p = geo.attributes.position;
    const kept: number[] = [];
    for (let i = 0; i < (geo.index?.count ?? p.count); i += 3) {
      const ids = [i, i + 1, i + 2].map((n) => geo.index?.getX(n) ?? n);
      if (ids.every((n) => Math.hypot(p.getX(n), p.getY(n), p.getZ(n)) < 0.094))
        kept.push(...ids);
    }
    if (!kept.length) part.visible = false;
    else if (kept.length !== geo.index?.count) {
      part.geometry = geo.clone();
      part.geometry.setIndex(kept);
    }
  }
  const model = source.clone();
  const { body } = proportions(id);
  model.name = title;
  model.scale.setScalar(body);
  if (weapon === "axe") {
    // The cutting edge is local +X and the haft points down, as in readyAxe.
    const diagonal = id === 2 || id === 44;
    model.rotation.z = Math.PI + (diagonal ? Math.atan2(0.93, 0.36) : 0);
    model.scale.multiplyScalar(
      twoHandedAxe(id) ? 1.07 : diagonal ? 0.63 : 0.855,
    );
  }
  if (weapon === "bow") {
    model.rotation.y = -0.72;
    model.userData.bow = true;
  }
  if (weapon === "clericStaff") {
    // Centre of the flame, bell, winged crystal or suspended opal, in model space.
    model.userData.staffFocus = title === "The First Spring" ? 0.615 : 0.55;
    const glow = grip.getObjectByName("StaffGlow");
    if (glow) {
      model.updateMatrix();
      glow.position
        .set(0, model.userData.staffFocus, 0)
        .applyMatrix4(model.matrix);
    }
  }
  if (weapon === "shield") model.rotation.y = -0.16;
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.castShadow = true;
    const m = (o.material = o.material.clone() as T.MeshStandardMaterial);
    m.side = T.DoubleSide;
    if (m.metalness > 0.7) {
      m.metalness = 0.64;
      m.emissive.copy(m.color);
      m.emissiveIntensity = 0.14;
    }
  });
  grip.add(model);
  return model;
}
