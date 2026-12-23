import { ascend } from "./awakened";
import { awakenedId } from "../awakening";
import { heirloomFor } from "../kingdom/heirlooms";
import { wearable } from "./wearables";
import { mountJewelry } from "./jewelry";
import { mountRelic } from "./relicArms";
import { mountBlade } from "./coalheart";
import { fitPlate } from "./plate";
import { fitHelm } from "./helm";
import * as T from "three";
import { proportions, sets, type Gear } from "../game";

import { enamel, finishTone } from "../enamel";
const rim = [0x9e9c97, 0x78b681, 0x69beff, 0xbd82fa, 0xffc660, 0xff6540];
const trim = (g: Gear) =>
  g.ancient ? 0xf6c670 : (finishTone(g) ?? rim[g.rank]);
const tint = (g: Gear) =>
  new T.Color(enamel[g.set]).lerp(
    new T.Color(finishTone(g) ?? rim[g.rank]),
    g.corruption ? 0.82 : g.ancient ? 0.58 : 0.22,
  );
// Locate an actual chisel point on the fitted mesh rather than assuming
// human limb lengths. A dwarf's boot and a goblin's bow use different pivots.
function fittings(root: T.Object3D, gear: Gear[]) {
  const worn = (slot: number) => gear.find((g) => g.slot === slot);
  function socket(mesh: T.Mesh, slot: number, center: number, size: number) {
    const item = worn(slot);
    if (!item) return;
    const p = mesh.geometry.attributes.position;
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox!;
    const target = bounds.getCenter(new T.Vector3());
    target.y = T.MathUtils.lerp(bounds.min.y, bounds.max.y, center);
    let best = -Infinity,
      point = new T.Vector3();
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j);
      const score =
        slot === 6
          ? z * 0.22 - Math.abs(Math.hypot(x, y, z) - 0.29)
          : z - 1.6 * Math.abs(target.x - x) - 1.4 * Math.abs(target.y - y);
      if (score > best) {
        best = score;
        point.set(x, y, z);
      }
    }
    const badge = new T.Group();
    badge.name = sets[item.set] + " inlay";
    badge.position.copy(point);
    const rays = 4 + (item.set % 4);
    const setting = new T.Mesh(
      new T.CylinderGeometry(size * 0.76, size, size * 0.46, rays),
      new T.MeshStandardMaterial({
        color: trim(item),
        metalness: 0.78,
        roughness: 0.27,
      }),
    );
    setting.rotation.x = Math.PI / 2;
    setting.scale.z = 1.28;
    badge.add(setting);
    const gem = new T.Mesh(
      new T.OctahedronGeometry(size * 0.55),
      new T.MeshStandardMaterial({
        color: tint(item),
        emissive: tint(item),
        emissiveIntensity: finishTone(item) ? 1.2 : 0.055 + item.rank * 0.027,
        roughness: 0.25,
      }),
    );
    gem.scale.y = 1.45;
    gem.position.z = size * 0.22;
    badge.add(gem);
    mesh.add(badge);
  }
  let longest = 0.35,
    weapon: T.Mesh | undefined;
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.parent) return;
    const joint = o.parent.name,
      name = o.material.name;
    if (joint === "Spine" && name.startsWith("Cuirass"))
      socket(o, 2, worn(9) ? 0.32 : 0.66, 0.037);
    if (/^Arm/.test(joint) && /^(Spaulder|Chainmail)/.test(name))
      socket(o, 1, 0.62, 0.042);
    if (/^Elbow/.test(joint) && name.startsWith("Harness"))
      socket(o, 3, 0.44, 0.022);
    if (/^Knee/.test(joint) && name.startsWith("Harness")) {
      socket(o, 4, 0.72, 0.026);
      socket(o, 5, 0.11, 0.018);
    }
    if (/^Grip/.test(joint) && !name.startsWith("Ivory")) {
      o.geometry.computeBoundingBox();
      const dim = o.geometry.boundingBox!.getSize(new T.Vector3());
      const span = Math.max(dim.x, dim.y, dim.z);
      if (span > longest) {
        longest = span;
        weapon = o;
      }
    }
  });
  if (weapon) socket(weapon, 6, 0.5, 0.036);
}
// Refinish the knight's own weapon and fitted armor. A shared mesh can span
// the knee and the boot, so split the coating in joint space. Never write
// colors or equipment back into the cached, unequipped Blender template.
export function dress(root: T.Object3D, id: number, gear: Gear[]) {
  if (!gear.length) return;
  const worn = (slot: number) => gear.find((g) => g.slot === slot);
  const { body } = proportions(id);
  const hand = worn(6),
    blade = hand?.treasure;
  const key = hand && heirloomFor(hand);
  const source = key ? wearable(key) : undefined;
  // Gather the cloak before measuring it, irrespective of inventory order.
  const fitted = new Set<number>();
  for (const slot of [0, 1, 2]) {
    const piece = worn(slot);
    if (piece && fitPlate(root, id, piece)) fitted.add(slot);
  }
  fittings(
    root,
    gear.filter(
      (g) => !(blade && g.slot === 6) && !(fitted.has(1) && g.slot === 1),
    ),
  );
  const head = root.getObjectByName("Head");
  if (worn(0) && head && !fitted.has(0))
    fitHelm(head, id, worn(0)!, tint(worn(0)!), trim(worn(0)!));
  root.traverse((obj) => {
    if (
      !(obj instanceof T.Mesh) ||
      !(obj.material instanceof T.MeshStandardMaterial)
    )
      return;
    if (!obj.visible || obj.userData.panoply) return;
    const joint = obj.parent?.name ?? "",
      m = obj.material;
    const grip = joint.startsWith("Grip"),
      leg = joint.startsWith("Knee");
    // Leather can span both the palm and an entire haft. Keep the wrap intact.
    const weapon = grip && !/^(Harness|Leather|Shadow|Ivory)/.test(m.name);
    const slot = weapon
      ? 6
      : grip || joint.startsWith("Elbow")
        ? 3
        : joint.startsWith("Arm")
          ? 1
          : joint === "Spine"
            ? 2
            : joint.startsWith("Thigh") || leg
              ? 4
              : -1;
    const g = worn(slot) ?? (leg ? worn(5) : undefined);
    if (
      !g ||
      /^(Leather|Ivory|Skin|Hair|Flesh|Complexion|Shadow|Brocade|Tresses|Pelt|Portrait)/.test(
        m.name,
      )
    )
      return;
    const material = m.clone();
    material.onBeforeCompile = m.onBeforeCompile;
    obj.material = material;
    material.name = sets[g.set] + " " + m.name;
    material.roughness = 0.38 - (g.quality ?? 0) * 0.005;
    material.metalness = 0.54;
    if (leg) {
      const geo = obj.geometry.clone(),
        p = geo.attributes.position;
      const colors = new T.Float32BufferAttribute(
        new Float32Array(p.count * 3),
        3,
      );
      for (let j = 0; j < p.count; j++) {
        const part = worn(p.getY(j) < -0.46 * body ? 5 : 4);
        const c = part ? tint(part).multiplyScalar(1.7) : new T.Color(1, 1, 1);
        colors.setXYZ(j, c.r, c.g, c.b);
      }
      geo.setAttribute("color", colors);
      obj.geometry = geo;
      material.vertexColors = true;
    } else {
      const color =
        /^(Brass|Gold)/.test(m.name) && !weapon
          ? new T.Color(trim(g))
          : tint(g);
      material.color
        .lerp(color, weapon ? 0.68 : 0.74)
        .multiplyScalar(m.map ? 1.35 : 1.08);
      material.emissive.copy(color);
      material.emissiveIntensity =
        g.corruption && weapon ? 0.63 : weapon ? 0.09 + g.rank * 0.05 : 0.16;
    }
  });
  const awake = hand && source ? awakenedId(hand) : -1;
  if (blade && blade !== "coalheart") {
    const mounted = mountRelic(
      root,
      id,
      blade,
      source,
      source ? hand?.regalia : undefined,
    );
    if (mounted && awake >= 0) ascend(mounted, awake);
  }
  mountJewelry(root, id, gear);
  if (blade === "coalheart")
    return mountBlade(
      root,
      id,
      source,
      source ? hand?.regalia : undefined,
      awake,
    );
}

// Keep the same rig and camera while switching looks. Dressing replaces
// materials and leg geometry, hides the head and adds fittings. Record only
// those differences so animation still controls the rest of the model.
export function previewEquipment(root: T.Object3D, id: number, gear: Gear[]) {
  const appearance = ({ material, geometry, visible }: T.Mesh) => ({
    material,
    geometry,
    visible,
  });
  const base = new Map<T.Mesh, ReturnType<typeof appearance>>();
  root.traverse((node) => {
    if (node instanceof T.Mesh) base.set(node, appearance(node));
  });
  const glow = root.getObjectByName("StaffGlow");
  const original = glow?.position.clone();
  dress(root, id, gear);
  const changes: ((show: boolean) => void)[] = [];
  if (glow && original && !glow.position.equals(original)) {
    const fitted = glow.position.clone();
    changes.push((show) => glow.position.copy(show ? fitted : original));
  }
  root.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const before = base.get(node);
    const after = appearance(node);
    if (!before) {
      changes.push((show) => {
        node.visible = show && after.visible;
      });
    } else if (
      before.visible !== after.visible ||
      before.material !== after.material ||
      before.geometry !== after.geometry
    ) {
      changes.push((show) => {
        Object.assign(node, show ? after : before);
      });
    }
  });
  return (show: boolean) => {
    for (const update of changes) update(show);
  };
}
