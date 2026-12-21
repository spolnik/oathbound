import { ascend } from "./awakened";
import { awakenedId } from "../awakening";
import { heirloomFor } from "../kingdom/heirlooms";
import * as T from "three";
import { isRing, proportions, realmUnit, weaponFor, type Gear } from "../game";
import { twoHandedAxe } from "./company";
import { wearable } from "./wearables";

const gold = () =>
  new T.MeshStandardMaterial({
    color: 0xf7ba56,
    metalness: 0.66,
    roughness: 0.29,
    emissive: 0x492206,
  });

// Keep a small setting even if the detailed model can't be downloaded.
function substitute(ring: boolean) {
  const group = new T.Group();
  const band = new T.Mesh(
    new T.TorusGeometry(ring ? 0.79 : 0.46, 0.09, 8, 32),
    gold(),
  );
  if (ring) band.rotation.x = Math.PI / 2;
  else band.scale.y = 1.6;
  const stone = new T.Mesh(
    new T.OctahedronGeometry(0.48, 1),
    new T.MeshStandardMaterial({ color: 0xbe210a, emissive: 0x961009 }),
  );
  stone.scale.set(1, ring ? 0.78 : 1.55, 0.62);
  stone.position.z = ring ? 1 : 0;
  group.add(band, stone);
  return group;
}

function setting(source: T.Group | undefined, slot: number) {
  const piece = source?.clone() ?? substitute(isRing(slot));
  piece.name = "Jewel" + slot;
  if (source)
    piece.traverse((node) => {
      if (!(node instanceof T.Mesh)) return;
      const metal = (node.material =
        node.material.clone() as T.MeshStandardMaterial);
      metal.side = T.DoubleSide;
      if (metal.name.startsWith("Garnet")) {
        metal.emissive.copy(metal.color);
        metal.emissiveIntensity = 0.82;
      } else {
        metal.metalness = Math.min(0.65, metal.metalness);
        if (metal.emissive.getHex() === 0) {
          metal.emissive.copy(metal.color);
          metal.emissiveIntensity = 0.2;
        }
      }
    });
  return piece;
}

// art/knights.py::gauntlet builds the ring finger as the third of four
// paths. Match the grip rotation before applying baked race proportions.
function finger(
  grip: T.Object3D,
  id: number,
  slot: number,
  width: number,
  body: number,
  piece: T.Group,
) {
  const s = slot === 7 ? -1 : 1,
    weapon = weaponFor(id);
  const axe = weapon === "axe" && !twoHandedAxe(id);
  const open =
    s < 0
      ? weapon === "bow" || weapon === "clericStaff"
      : axe || weapon === "shield";
  const slim =
    [1, 3, 6, 9, 11].includes(id) || realmUnit(id)?.stance === "seraph";
  const glove = new T.Group();
  glove.scale
    .set(
      width * (slim ? 0.82 : 1),
      body * (slim ? 0.91 : 1),
      width * (slim ? 0.86 : 1),
    )
    .multiplyScalar(0.00265);
  grip.add(glove);
  const socket = new T.Group();
  glove.add(socket);
  if (axe && !open) {
    socket.rotation.set(
      Math.PI,
      0,
      id === 2 || id === 44 ? Math.atan2(0.93, 0.36) : 0,
      "ZXY",
    );
  }
  socket.add(piece);
  const axis = new T.Vector3(),
    face = new T.Vector3();
  // The straight span of each third finger in art/knights.py::gauntlet,
  // expressed in grip coordinates before body and armor scaling.
  const radius = open ? 5.85 : axe ? 5.82 : 5.62;
  if (open) {
    piece.position.set(5.5 * s, -32.25, -5.6);
    axis.set(3 * s, 14, -1);
    face.set(s, 0, 0);
  } else if (axe) {
    piece.position.set(-18.5, -6, -0.5);
    axis.set(-1, 0, 15);
    face.set(-15, 0, -1);
  } else {
    piece.position.set(s * 5, -4.9, 17);
    axis.set(-16 * s, -2, 2);
    face.set(0, 0, 1);
  }
  axis.normalize();
  const across = new T.Vector3().crossVectors(axis, face).normalize();
  face.crossVectors(across, axis);
  piece.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(across, axis, face),
  );
  piece.scale.setScalar(radius / 0.704);
}

// Continue the seven interlocking links baked into each side of the bail.
// Curve toward the shoulder seams behind the collar, in pendant space.
function chain(
  piece: T.Group,
  width: number,
  detailed: boolean,
  braid: boolean,
) {
  const links = new T.InstancedMesh(
    new T.TorusGeometry(0.074, 0.016, 6, 12),
    gold(),
    80,
  );
  const link = new T.Object3D();
  let n = 0;
  for (const s of [-1, 1]) {
    const curve = new T.CubicBezierCurve3(
      detailed
        ? new T.Vector3(s * 0.842, 1.378, 0)
        : new T.Vector3(s * 0.18, 0.68, 0),
      new T.Vector3(s * 1.35, 1.66, 0),
      new T.Vector3(s * (braid ? 1.35 : 2.15 * width), 2.4, -0.65 * width),
      new T.Vector3(s * (braid ? 0.98 : 2.36 * width), 2.55, -2.16 * width),
    );
    const count = Math.min(40, Math.ceil(curve.getLength() / 0.146));
    for (let i = 1; i <= count; i++) {
      const tangent = curve.getTangentAt(i / count);
      const side = new T.Vector3(-tangent.y, tangent.x, 0).normalize();
      link.quaternion.setFromRotationMatrix(
        new T.Matrix4().makeBasis(
          tangent,
          side,
          new T.Vector3().crossVectors(tangent, side),
        ),
      );
      link.rotateX(i % 2 ? 0.19 : 1.19);
      link.position.copy(curve.getPointAt(i / count));
      link.scale.set(1.33, 0.73, 1);
      link.updateMatrix();
      links.setMatrixAt(n++, link.matrix);
    }
  }
  links.count = n;
  piece.add(links);
}

const plait: Record<number, number> = {
  29: 0.326,
  31: 0.317,
  34: 0.316,
  36: 0.342,
  38: 0.352,
  46: 0.265,
};

export function mountJewelry(
  root: T.Object3D,
  id: number,
  gear: Gear[],
  get = wearable,
) {
  const { body } = proportions(id);
  const race = realmUnit(id)?.race;
  const width =
    race === "Elf"
      ? 0.94
      : race === "Dwarf"
        ? 1.08
        : race === "Goblin"
          ? 0.78
          : race === "Hobgoblin"
            ? 1.07
            : 1;
  const helmet = gear.some((g) => g.slot === 0);
  for (const g of gear) {
    const { slot, treasure, jewel } = g;
    const key = heirloomFor(g) ?? treasure ?? jewel;
    if (!key || (!isRing(slot) && slot !== 9)) continue;
    // Long plaits cover the entire cuirass. Fasten the bail around the
    // braid on these six knights so a head turn carries the jewel with it.
    const depth = slot === 9 && !helmet ? plait[id] : undefined;
    const parent = root.getObjectByName(
      depth ? "Head" : slot === 9 ? "Spine" : slot === 7 ? "GripR" : "GripL",
    );
    if (!parent) continue;
    const source = get(key);
    const piece = setting(source, slot);
    if (source) piece.userData.model = key;
    if (source && awakenedId(g) >= 0) ascend(piece, awakenedId(g));
    if (isRing(slot)) finger(parent, id, slot, width, body, piece);
    else {
      const scale = 0.073 * body;
      piece.scale.setScalar(scale);
      piece.position.set(
        -parent.position.x * 0.48,
        0.218 * body,
        0.202 * width + scale * 0.37,
      );
      if (depth) piece.position.set(0, -0.294 * body, depth + scale * 0.36);
      chain(piece, width / body, !!source, !!depth);
      parent.add(piece);
    }
  }
}
