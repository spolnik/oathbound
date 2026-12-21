import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { proportions, weaponFor, type Gear } from "../game";

let template: T.Group | undefined;
let loading: Promise<void> | undefined;
export function prepareBlade(items: Gear[]) {
  if (template || !items.some((g) => g.treasure === "coalheart")) return;
  return (loading ??= new GLTFLoader()
    .loadAsync("/hoard/coalheart.glb")
    .then(({ scene }) => {
      template = scene;
    })
    .catch(() => {
      loading = undefined;
    }));
}

// Sword fittings and hand armor share materials in the old Blender export.
// Keep the leather glove and any metal on its knuckles. Only this instance
// loses the old grip, blade, crossguard and pommel.
export function mountBlade(root: T.Object3D, id: number, source = template) {
  const grip = root.getObjectByName("GripR");
  if (!grip || !source || weaponFor(id) !== "sword") return;
  const { body } = proportions(id);
  for (const part of grip.children) {
    if (
      !(part instanceof T.Mesh) ||
      !part.name.startsWith("GripR") ||
      part.name.startsWith("GripRHarness")
    )
      continue;
    const geo = part.geometry as T.BufferGeometry;
    const points = geo.attributes.position;
    const kept: number[] = [];
    for (let i = 0; i < (geo.index?.count ?? points.count); i += 3) {
      const ids = [i, i + 1, i + 2].map((n) => geo.index?.getX(n) ?? n);
      if (ids.every((n) => Math.abs(points.getY(n)) < body * 0.082))
        kept.push(...ids);
    }
    if (!kept.length) part.visible = false;
    else {
      part.geometry = geo.clone();
      part.geometry.setIndex(kept);
    }
  }
  const blade = source.clone();
  blade.name = "Coalheart";
  blade.rotation.z = Math.PI;
  blade.scale.setScalar(body * 1.1);
  const hot: T.MeshStandardMaterial[] = [];
  blade.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    part.castShadow = true;
    const m = (part.material = part.material.clone() as T.MeshStandardMaterial);
    m.side = T.DoubleSide;
    if (m.metalness > 0.7) {
      m.metalness = 0.64;
      m.emissive.copy(m.color);
      m.emissiveIntensity = 0.1;
    }
    if (m.name.endsWith("steel")) {
      m.emissive.setHex(0xff4205);
      m.emissiveIntensity = 0;
      hot.push(m);
    }
  });
  grip.add(blade);
  return (heat: number) => {
    for (const m of hot) m.emissiveIntensity = heat * 2.7;
  };
}
