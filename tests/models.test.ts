import { readFile } from "node:fs/promises";
import { expect, test, vi } from "vitest";
import {
  Bone,
  Box3,
  Mesh,
  SkinnedMesh,
  Texture,
  Raycaster,
  Vector3,
  type Object3D,
} from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { boardDetail, readBoardDetail } from "../src/arena/boardDetail";
import { furnace } from "../src/arena/furnace";
import { mountBlade } from "../src/arena/coalheart";
import { heroes, weaponFor } from "../src/game";
import { drakeRig, flyover } from "../src/arena/drake";
import { animateFoci } from "../src/arena/elementalFocus";
import { footwork, receiveBlow, stridePhase } from "../src/arena/footwork";
import { landing } from "../src/arena/landing";
import { battleStance } from "../src/arena/stance";
import { kit } from "../src/abilities";
import { impact, release } from "../src/battleAudio";
import { archery } from "../src/arena/archery";
import { staffSource, staffFlight } from "../src/arena/spells";
import { perform, motions, contactPhase, castPhase } from "../src/arena/motion";
import { clone as copySkeleton } from "three/addons/utils/SkeletonUtils.js";
import {
  animateRecruit,
  cloneCompanyModel,
  twoHandedAxe,
  posture,
  shieldMotion,
  staffJewel,
  rangerMotion,
  axeMotion,
  maulMotion,
  mageMotion,
  clericMotion,
  mantleMotion,
} from "../src/arena/company";
import {
  names,
  mages,
  sovereigns,
  roles,
  proportions,
  realmUnit,
  realmUnits,
} from "../src/game";

// Run OATHBOUND_BUILT=1 after vite build to exercise the exact published files.
const built = process.env.OATHBOUND_BUILT === "1";
const modelRoot = built ? "../dist/" : "../public/";
async function scene(path: string, board = false) {
  const bytes = await readFile(
    new URL(modelRoot + path + ".glb", import.meta.url),
  );
  // Node has no image decoder. Check the packed PNG here and exercise
  // Three's real image decoding in the gallery browser test.
  const id = Number(path.split("/")[1]);
  const loader = new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .register((parser) => ({
      name: "CheckEmbeddedFace",
      async loadTexture(index) {
        const image = parser.json.images[parser.json.textures[index].source];
        expect(image.mimeType).toBe("image/png");
        const data = new DataView(
          image.uri
            ? Uint8Array.from(
                await readFile(
                  new URL(modelRoot + "knights/" + image.uri, import.meta.url),
                ),
              ).buffer
            : await parser.getDependency("bufferView", image.bufferView),
        );
        expect(data.getUint32(0)).toBe(0x89504e47);
        expect([data.getUint32(16), data.getUint32(20)]).toEqual(
          image.name?.startsWith("Brocade") ||
            image.name === "WyrmWing" ||
            image.name === "VenomWing"
            ? [512, 768]
            : /^Complexion(Rowan|Isolde)/.test(image.name)
              ? [1024, 1024]
              : image.name?.startsWith("Complexion") &&
                  (id <= 18 || realmUnit(id))
                ? [768, 768]
                : [320, 320],
        );
        const texture = new Texture();
        if (image.name?.startsWith("Iris"))
          texture.userData.png = Buffer.from(data.buffer);
        return texture;
      },
    }));
  const gltf = await loader.parseAsync(Uint8Array.from(bytes).buffer, "");
  if (board) await readBoardDetail(gltf);
  gltf.scene.animations = gltf.animations;
  return gltf.scene;
}

test("overhead detail reuses vertex data, keeps skins and restores full geometry on every zoom", async () => {
  for (const id of names.keys()) {
    const original = await scene("knights/" + id, true);
    // Every actor must load an authored movement set in both deliveries.
    expect(original.animations.length, names[id]).toBeGreaterThanOrEqual(5);
    expect(
      original.animations.some(
        (clip) => clip.tracks.length > 0 && clip.duration > 0,
      ),
      names[id],
    ).toBe(true);
    const a = copySkeleton(original),
      b = copySkeleton(original);
    const meshes = (root: Object3D) => {
      const list: Mesh[] = [];
      root.traverse((n) => {
        if (n instanceof Mesh) list.push(n);
      });
      return list;
    };
    const full = meshes(original).map((m) => m.geometry);
    const first = meshes(a),
      second = meshes(b);
    expect(
      first.some(
        (m) => m instanceof SkinnedMesh && m.skeleton.bones.length > 4,
      ),
      names[id],
    ).toBe(true);
    const elf = realmUnit(id)?.race === "Elf";
    if (elf) {
      for (const trim of ["Laurel", "Crystal"]) {
        const ornament = first.find(
          (m) => m.name.replaceAll("_", " ") === "Mantle" + trim + names[id],
        );
        expect(ornament).toBeInstanceOf(SkinnedMesh);
        expect((ornament as SkinnedMesh).skeleton.bones).toHaveLength(4);
      }
    }
    if (id === 56)
      for (const key of [
        "MantleIron",
        "MantleBrass",
        "MantleBrocadeBog_Skulker",
      ]) {
        const panel = first.find(
          (m) => m.name.replaceAll("_", "") === key.replaceAll("_", ""),
        );
        expect(panel, key).toBeInstanceOf(SkinnedMesh);
        expect((panel as SkinnedMesh).skeleton.bones).toHaveLength(4);
      }
    const control = boardDetail([a, b]);
    expect(control.update(88, 0, 0)).toBe("board");
    let saved = 0,
      capeTriangles = 0,
      capeSavings = 0;
    for (const [i, m] of first.entries()) {
      const g = m.geometry;
      expect(g).toBe(second[i].geometry);
      if (full[i] === g) continue;
      expect(g.attributes.position).toBe(full[i].attributes.position);
      expect(g.attributes.uv).toBe(full[i].attributes.uv);
      expect(g.attributes.skinIndex).toBe(full[i].attributes.skinIndex);
      expect(g.attributes.skinWeight).toBe(full[i].attributes.skinWeight);
      if (m instanceof SkinnedMesh) {
        expect(m.skeleton.bones).toHaveLength(4);
        expect(m.skeleton).not.toBe((second[i] as SkinnedMesh).skeleton);
        capeTriangles += full[i].index!.count / 3;
        capeSavings += (full[i].index!.count - g.index!.count) / 3;
      }
      expect(Object.keys(full[i].morphAttributes)).toHaveLength(0);
      expect(g.index!.array.every((v) => v < g.attributes.position.count)).toBe(
        true,
      );
      saved += full[i].index!.count - g.index!.count;
    }
    expect(saved).toBeGreaterThan(30000);
    // The Raider's short mantle starts at 20,464 triangles.
    if (elf || [4, 9, 17].includes(id)) {
      expect(capeTriangles).toBeGreaterThan(elf ? 24000 : 25000);
      expect(capeSavings / capeTriangles).toBeGreaterThan(0.54);
    } else if (id === 67) {
      // The Titan has a pair of short waist panels instead of a long cape.
      expect(capeTriangles).toBe(4096);
      expect(capeSavings).toBeGreaterThan(1800);
    } else if (id !== 16 && id !== 64)
      expect(capeSavings).toBeGreaterThan(
        id === 13 || id === 15 ? 11000 : 14000,
      );
    expect(control.update(115, 0, 0)).toBe("board");
    expect(control.update(130, 0, 0)).toBe("full");
    expect(control.update(115, 0, 0)).toBe("full");
    expect(control.update(70, 0, 0)).toBe("board");
    expect(control.update(70, 3, 0)).toBe("full");
    expect(control.update(70, 0, 0)).toBe("board");
    expect(control.update(70, 0, 0.6)).toBe("full");
    for (const [i, m] of first.entries()) expect(m.geometry).toBe(full[i]);
    control.update(70, 0, 0);
    for (const [i, m] of meshes(original).entries())
      expect(m.geometry).toBe(full[i]);
    control.dispose();
    for (const [i, m] of second.entries()) expect(m.geometry).toBe(full[i]);
  }
}, 30000);
test("all combatants have finite rest poses at game scale", async () => {
  for (const id of names.keys()) {
    const model = await scene("knights/" + id);
    // Animated wing bounds include every morph delta. Measure the actual rest vertices.
    const box = new Box3().setFromObject(model, id === 16 || id === 64);
    expect(Math.abs(box.min.y)).toBeLessThan(0.05);
    expect(box.max.y).toBeGreaterThan(1.95 * proportions(id).body);
    expect(box.max.y).toBeLessThan(2.4);
    const joints = new Set<string>();
    const embedded = new Set<string>();
    model.traverse((o) => {
      if (o instanceof Mesh && o.material.map) {
        embedded.add(o.material.name);
        if (/^(Tresses|Pelt)/.test(o.material.name)) {
          expect(o.material.transparent, o.material.name).toBe(true);
        }
      }
      if (o.userData.rigJoint) joints.add(o.userData.rigJoint);
      if (
        o instanceof Mesh &&
        (o.material.map ||
          o.material.name.startsWith("Wyrm") ||
          ["Plate", "Portrait", "Cloth", "Visage", "Hair", "Mantling"].includes(
            o.material.name,
          ))
      ) {
        expect(o.geometry.attributes.uv.count).toBe(
          o.geometry.attributes.position.count,
        );
      }
    });
    expect(joints.size).toBe(id === 16 ? 26 : id === 64 ? 24 : 15);
    if (id === 16 || id === 64) {
      expect(embedded.has("DrakeFace")).toBe(true);
      expect(embedded.has("DrakeIvory")).toBe(true);
      for (const name of ["DrakeRuby", "DrakeScute", "DrakeEmbers", "WyrmWing"])
        expect(embedded.has(name), name).toBe(true);
    } else {
      const expected = [
        "Gorget",
        "Brocade",
        "Harness",
        "Cuirass",
        [4, 30, 39, 43, 56].includes(id) ? "Chainmail" : "Spaulder",
      ];
      // Fur on these raised arms obscures the face during an axe swing.
      if (id === 38 || id === 54)
        expect([...embedded].some((name) => name.startsWith("Pelt"))).toBe(
          false,
        );
      if (id === 12) expected.push("Homespun", "Neckerchief");
      if (id === 15 || id === 18) expected.push("Cowl");
      if (id === 15) expected.push("BoneDread", "EnamelDread");
      if (id === 57) expected.push("BoneSkrit", "EnamelSkrit");
      if (id === 46) expected.push("EnamelGrib");
      if (realmUnit(id)) expected.push("Complexion", "Iris");
      if (![7, 14, 15, 18, 39, 44, 56, 60, 61, 62, 63, 65, 66, 67].includes(id))
        expected.push("Tresses");
      if ([2, 5, 10, 13, 35, 55].includes(id)) expected.push("Pelt");
      if ([0, 2, 7, 13, 14].includes(id)) expected.push("Chainmail");
      if ([0, 7, 11, 14, 15].includes(id)) expected.push("Honed");
      for (const prefix of expected)
        expect(
          [...embedded].some((name) => name.startsWith(prefix)),
          names[id] + " " + prefix,
        ).toBe(true);
    }
  }
});

test("open faces keep the original head height and evenly map both cheeks", async () => {
  const realmEyes: Buffer[] = [];
  for (const id of [
    1,
    2,
    3,
    4,
    5,
    6,
    8,
    9,
    10,
    12,
    13,
    17,
    18,
    ...realmUnits.map((u) => u.id),
  ]) {
    const scale = proportions(id);
    const model = await scene("knights/" + id);
    let head!: Object3D;
    model.traverse((o) => {
      if (o.userData.rigJoint === "Head") head = o;
    });
    // Match the original spine and head pivots in Blender's portrait grid.
    expect(head.position.y).toBeCloseTo((352 - 164) * 0.00265 * scale.body, 6);
    const face = head.children.find(
      (o): o is Mesh =>
        o instanceof Mesh && o.material.name.startsWith("Complexion"),
    );
    expect(face?.material.map).toBeInstanceOf(Texture);
    const eyes = head.children.find(
      (o): o is Mesh => o instanceof Mesh && o.material.name.startsWith("Iris"),
    );
    expect(eyes?.material.map).toBeInstanceOf(Texture);
    const unit = realmUnit(id);
    const fitted = !!unit;
    const broad = fitted && unit.race !== "Elf";
    if (fitted) {
      // The old exporter copied a single pair of eyes onto entire factions.
      const eyesPng = eyes!.material.map.userData.png;
      expect(Buffer.isBuffer(eyesPng), names[id]).toBe(true);
      expect(
        realmEyes.some((png) => png.equals(eyesPng)),
        names[id],
      ).toBe(false);
      realmEyes.push(eyesPng);
    }
    // Both corneas must be on the front hemisphere. Interpolating the
    // negative X eye from the rear UV seam puts it behind the skull.
    const sockets = new Box3().setFromBufferAttribute(
      eyes!.geometry.attributes.position,
    );
    expect(sockets.min.z).toBeGreaterThan(0.06);
    expect(sockets.min.x).toBeLessThan(-0.04);
    expect(sockets.max.x).toBeCloseTo(-sockets.min.x, 5);
    const { position, uv } = face!.geometry.attributes;
    expect(uv.count).toBe(position.count);
    if (unit?.race === "Goblin" || unit?.race === "Hobgoblin") {
      // The old ears read just one color. UVs must span the concha
      // shadow and the rim highlight on both sides of the skull.
      for (const sign of [-1, 1]) {
        const shades: number[] = [];
        for (let i = 0; i < position.count; i++)
          if (uv.getY(i) > 0.965 && sign * position.getX(i) > 0.12)
            shades.push(uv.getX(i));
        expect(shades.length, names[id]).toBeGreaterThan(400);
        expect(
          Math.max(...shades) - Math.min(...shades),
          names[id],
        ).toBeGreaterThan(0.38);
      }
    }
    // Eyebrow and lip adjustments must not fold the skin over itself.
    // Follow every front-facing column from the forehead into the chin.
    const columns = new Map<number, number[]>();
    for (let i = 0; i < position.count; i++) {
      const t = 164 - position.getY(i) / (0.00265 * scale.head);
      if (t < 72 || t > 149 || position.getZ(i) <= 0 || uv.getY(i) >= 0.95)
        continue;
      const u = uv.getX(i);
      if (!columns.has(u)) columns.set(u, []);
      columns.get(u)!.push(i);
    }
    expect(columns.size).toBeGreaterThan(50);
    for (const column of columns.values()) {
      column.sort((a, b) => uv.getY(a) - uv.getY(b));
      const ordered = column.every(
        (i, j) => !j || position.getY(i) < position.getY(column[j - 1]),
      );
      expect(ordered, names[id] + " folded face").toBe(true);
    }
    // Outer cheek columns must continue to advance even where the skull
    // curves away. A pinched far edge used to stretch one eye to the ear.
    const eyeRow = Array.from({ length: position.count }, (_, i) => i)
      .filter(
        // Ears share the embedded map but occupy a separate UV strip.
        (i) =>
          uv.getY(i) < 0.95 &&
          Math.abs(position.getY(i) / (0.00265 * scale.head) - (164 - 103.5)) <
            0.01,
      )
      .sort((a, b) => uv.getX(a) - uv.getX(b));
    // The full ring now wraps past both ears, meeting at the nape.
    expect(position.getZ(eyeRow[0])).toBeLessThan(-0.1);
    expect(position.getZ(eyeRow.at(-1)!)).toBeCloseTo(
      position.getZ(eyeRow[0]),
      5,
    );
    const front = eyeRow.filter((i) => position.getZ(i) > 0);
    for (let i = 1; i < front.length; i++)
      expect(position.getX(front[i])).toBeGreaterThan(
        position.getX(front[i - 1]),
      );
    expect(front.length, names[id]).toBeGreaterThan(110);
    expect(eyeRow.length).toBeGreaterThan(30);
    if ([1, 3, 6, 9].includes(id) || (fitted && unit.stance === "seraph")) {
      // These portraits have tapered jaws. Check the exported geometry
      // at a common height, regardless of vertex ordering or camera framing.
      const jaw = Array.from({ length: position.count }, (_, i) => i).filter(
        (i) =>
          Math.abs(164 - position.getY(i) / (0.00265 * scale.head) - 131) <
            0.6 &&
          position.getZ(i) > 0 &&
          uv.getY(i) < 0.95,
      );
      const halfWidth = (indices: number[]) =>
        Math.max(...indices.map((i) => Math.abs(position.getX(i)))) /
        (0.00265 * scale.head);
      expect(halfWidth(eyeRow)).toBeLessThan(
        unit?.race === "Dwarf" ? 37 : broad ? 37.5 : 34,
      );
      expect(halfWidth(eyeRow)).toBeGreaterThan(broad ? 34 : 31);
      expect(halfWidth(jaw) / halfWidth(eyeRow)).toBeLessThan(
        broad ? 0.9 : 0.86,
      );
      expect(halfWidth(jaw) / halfWidth(eyeRow)).toBeGreaterThan(0.7);
    }
    // Both cheeks get equal texel density. The middle of the face
    // receives more horizontal samples than the back of the head.
    const spacing = eyeRow
      .slice(1)
      .map((vertex, i) => uv.getX(vertex) - uv.getX(eyeRow[i]));
    expect(Math.min(...spacing)).toBeGreaterThan(0);
    expect(spacing[spacing.length / 2]).toBeGreaterThan(2 * spacing[0]);
    for (let i = 0; i < spacing.length / 2; i++)
      expect(spacing[i]).toBeCloseTo(spacing[spacing.length - 1 - i], 6);
  }
});

test.each([0, 7, 14])(
  "the vents in helmet %i open onto a recessed lining",
  async (id) => {
    const root = await scene("knights/" + id);
    const visor: Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof Mesh && /^HelmShell(Honed|Shadow)/.test(o.name))
        visor.push(o);
    });
    const head = visor[0].parent!;
    root.updateMatrixWorld(true);
    for (const sign of [-1, 1]) {
      const probe = (column: number, y: number) => {
        // Take a ray through the elliptical shell at the cheek. The dark
        // lining must be visibly deeper than the adjacent uncut metal.
        const angle = (sign * column * Math.PI) / 32;
        const axis = new Vector3(
          0.885 * Math.sin(angle),
          0,
          Math.cos(angle),
        ).normalize();
        const p = new Vector3(
          0,
          (164 - y - 6 * Math.cos(angle) ** 5) * 0.00265,
          0,
        );
        const origin = head.localToWorld(p.addScaledVector(axis, 0.23));
        const [hit] = new Raycaster(origin, axis.negate()).intersectObjects(
          visor,
          false,
        );
        expect(hit, [column, y].join(",")).toBeDefined();
        return hit;
      };
      for (const column of [1.75, 4.75, 7.75, 10.75]) {
        for (const y of id === 0
          ? [104, 113.5, 124.5, 135.5]
          : [109, 120, 131]) {
          const vent = probe(column, y);
          const plate = probe(column - 1.25, y);
          expect(
            vent.object.name,
            JSON.stringify({ sign, column, y, id }),
          ).toMatch(/^HelmShellShadow/);
          expect(plate.object.name).toMatch(/^HelmShellHoned/);
          expect(vent.distance - plate.distance).toBeGreaterThan(0.003);
        }
      }
    }
  },
);

test.each([10, 15, 38, 54])(
  "both hands stay on the axe for fighter %i",
  async (id) => {
    const root = await scene("knights/" + id);
    const joints = new Map<string, Object3D>();
    root.traverse((o) => joints.set(o.userData.rigJoint, o));
    const joint = (name: string) => joints.get(name)!;
    const hips = joint("Hips"),
      body = joint("Spine");
    const arms = ["R", "L"].map((s) => ({
      arm: joint("Arm" + s),
      elbow: joint("Elbow" + s),
      hand: joint("Grip" + s),
    }));
    const rig = {
      root,
      hips,
      body,
      arms,
      legs: [],
      role: roles[id],
      head: joint("Head"),
      cape: joint("Mantle"),
      rest: { id, hip: hips.position.y, spine: body.position.y },
    };
    const [upper, lower] = arms.map((a) => a.hand);
    const offset = () =>
      upper.worldToLocal(lower.getWorldPosition(lower.position.clone()));
    const initial = offset();
    if (id === 10) {
      // Edric's blade hangs below his hands. A displaced blade can still
      // pass the grip test if only the hand pivots are checked.
      const axe = new Box3().setFromObject(upper);
      expect(axe.max.y).toBeLessThan(
        upper.getWorldPosition(new Vector3()).y + 0.24,
      );
      expect(axe.min.y).toBeLessThan(0.16);
    }
    expect(Math.hypot(initial.x, initial.z)).toBeLessThan(1e-6);
    for (const [move, swing, recoil] of [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0.5, 0],
      [0, 1, 0],
      [0, 0, 1],
      [0, 0, 0],
    ]) {
      animateRecruit(rig, 1, move, swing, recoil, 0);
      perform(rig, id, 0.33);
      expect(offset().distanceTo(initial)).toBeLessThan(1e-6);
    }
    for (let frame = 0; frame <= 100; frame++) {
      const p = frame / 100;
      animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
      perform(rig, id, p, 1, kit(id).at(-1));
      battleStance(rig, id, p);
      expect(offset().distanceTo(initial), "grip at " + p).toBeLessThan(1e-6);
    }
  },
);

test.each([16, 64])(
  "breath follows the articulated lower jaw on rig %i",
  async (id) => {
    const dragon = await scene("knights/" + id);
    const mouth = dragon.getObjectByName("GripR")!;
    expect(mouth.parent?.userData.rigJoint).toBe("GripL");
    expect(mouth.parent?.parent?.userData.rigJoint).toBe("Head");
    const tail = dragon.getObjectByName("Mantle")!;
    expect(tail).toBeInstanceOf(Bone);
    const skins: SkinnedMesh[] = [];
    dragon.traverse((o) => {
      if (o instanceof SkinnedMesh) skins.push(o);
    });
    const tailParts = skins.filter((o) => o.name.startsWith("Caudal"));
    expect(tailParts.length).toBeGreaterThanOrEqual(4);
    dragon.updateMatrixWorld(true);
    for (const piece of tailParts) {
      const bounds = new Box3().setFromObject(piece, true);
      expect(bounds.min.y).toBeGreaterThanOrEqual(-1e-6);
      expect(bounds.isEmpty()).toBe(false);
    }
    // A glow attached only to the skull separates from the tongue on attack.
    for (const parent of [mouth.parent!, mouth.parent!.parent!]) {
      expect(
        parent.children.some(
          (part) =>
            part instanceof Mesh && part.material.name === "DrakeEmbers",
        ),
      ).toBe(true);
    }
    for (const side of ["L", "R"]) {
      const wrist = dragon.getObjectByName("Elbow" + side)!;
      for (const layer of ["DrakeRuby", "WyrmWing"]) {
        const skin = skins.find(
          (part) =>
            part.name.startsWith(wrist.name) &&
            !Array.isArray(part.material) &&
            part.material.name === layer,
        )!;
        expect(skin, layer).toBeDefined();
        const { skinIndex, skinWeight } = skin.geometry.attributes;
        const weighted = new Set<Object3D>();
        for (let i = 0; i < skinIndex.count; i++)
          for (let j = 0; j < 4; j++)
            if (skinWeight.getComponent(i, j) > 0)
              weighted.add(skin.skeleton.bones[skinIndex.getComponent(i, j)]);
        expect(weighted.has(wrist)).toBe(true);
        for (let i = 0; i < 7; i++)
          expect(weighted.has(wrist.getObjectByName("Ray" + side + i)!)).toBe(
            true,
          );
      }
    }
    const start = mouth.getWorldPosition(mouth.position.clone());
    mouth.parent!.rotation.x = 0.26;
    expect(mouth.getWorldPosition(start.clone()).y).toBeLessThan(
      start.y - 0.08,
    );
  },
);

test("Korr and Nix have a narrow crest down the nape with cropped sides", async () => {
  for (const id of [42, 43]) {
    const root = await scene("knights/" + id);
    const scale = 0.00265 * proportions(id).head;
    let nape = 0,
      sides = 0,
      plaits = 0;
    root.traverse((part) => {
      if (
        !(part instanceof Mesh) ||
        part.parent?.userData.rigJoint !== "Head" ||
        !part.material.name.startsWith("Tresses")
      )
        return;
      const p = part.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        // Convert from the head joint to the Blender sculpt's guide coordinates.
        const x = Math.abs(p.getX(i) / scale),
          y = 164 - p.getY(i) / scale,
          z = p.getZ(i) / scale;
        if (y > 111 && y < 145 && z < -30 && x < 16) nape++;
        if (y > 90 && y < 128 && z < -27 && x > 27) sides++;
        if (y > 117 && y < 159 && z > 13 && x > 31) plaits++;
      }
    });
    expect(nape).toBeGreaterThan(1000);
    expect(sides).toBe(0);
    if (id === 43) expect(plaits).toBeGreaterThan(100);
    else expect(plaits).toBe(0);
  }
});

test("Karth beard volume spans both cheeks and the chin with metalwork on the lower braids", async () => {
  for (const id of [29, 31, 34, 36, 38, 52, 54, 55]) {
    const root = await scene("knights/" + id);
    const scale = 0.00265 * proportions(id).head;
    const jaw = new Set<number>(),
      cuffs = new Set<number>();
    let chin = false,
      rearCrown = false;
    root.traverse((part) => {
      if (!(part instanceof Mesh) || part.parent?.userData.rigJoint !== "Head")
        return;
      const name = part.material.name;
      const hair = name.startsWith("Tresses");
      const p = part.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / scale,
          y = 164 - p.getY(i) / scale,
          z = p.getZ(i) / scale;
        if (hair) {
          if (y > 130 && y < 152 && z > 8 && z < 32 && Math.abs(x) > 39)
            jaw.add(Math.sign(x));
          if (y > 152 && y < 164 && z > 74 && Math.abs(x) < 8) chin = true;
        } else if (
          /^(Gold|Iron|Brass)/.test(name) &&
          y > 178 &&
          z > 75 &&
          Math.abs(x) > 18
        ) {
          cuffs.add(Math.sign(x));
        }
        if (id === 55 && name.startsWith("Crystal") && z < -45 && y < 68)
          rearCrown = true;
      }
    });
    expect(jaw.size, names[id]).toBe(2);
    expect(chin, names[id]).toBe(true);
    expect(cuffs.size, names[id]).toBe(2);
    if (id === 55) expect(rearCrown).toBe(true);
  }
});

test("Lethwyn leaves stay attached to the mantle, shoulder plates and shield", async () => {
  for (const id of [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 49, 50, 51]) {
    const root = await scene("knights/" + id);
    const joints = new Set<string>();
    const stones = new Box3();
    root.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      if (part.material.name.startsWith("Laurel"))
        joints.add(part.parent!.userData.rigJoint);
      if (
        part.parent?.userData.rigJoint === "Head" &&
        part.material.name.startsWith("Crystal")
      )
        stones.expandByObject(part);
    });
    const expected = ["ArmR", "ArmL", "Mantle"];
    if (![21, 22, 23, 26].includes(id)) expected.push("Spine");
    if (id === 51) expected.push("GripL");
    expect(joints, names[id]).toEqual(new Set(expected));
    if (id === 50) expect(stones.isEmpty()).toBe(true);
    if (id === 51) {
      expect(stones.min.z).toBeLessThan(-0.06);
      expect(stones.max.z).toBeGreaterThan(0.1);
    }
  }
});

test("Edric's loose hair stays inside the rolled edge of the crown", async () => {
  const root = await scene("knights/10");
  let samples = 0;
  let worst = 0;
  root.traverse((part) => {
    if (!(part instanceof Mesh) || !part.material.name.startsWith("Tresses"))
      return;
    if (part.parent?.userData.rigJoint !== "Head") return;
    const p = part.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const height = 164 - p.getY(i) / 0.00265;
      if (height < 63 || height > 83) continue;
      const r = Math.hypot(p.getX(i) / 48, p.getZ(i) / 52) / 0.00265;
      worst = Math.max(worst, r);
      samples++;
    }
  });
  expect(samples).toBeGreaterThan(50);
  expect(worst).toBeLessThan(0.94);
});

test("Seraph's split skirts follow the hips and the locks follow her head", async () => {
  const root = await scene("knights/11");
  const skirt = new Box3(),
    hair = new Box3();
  root.updateMatrixWorld(true);
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const joint = part.parent?.userData.rigJoint;
    if (joint === "Hips" && part.material.name.startsWith("Brocade"))
      skirt.expandByObject(part);
    if (joint === "Head" && part.material.name.startsWith("Tresses"))
      hair.expandByObject(part);
  });
  expect(skirt.min.y).toBeGreaterThan(0);
  expect(skirt.min.y).toBeLessThan(0.23);
  expect(skirt.max.y).toBeGreaterThan(1.2);
  expect(hair.max.z).toBeGreaterThan(0.18);
  expect(hair.min.z).toBeLessThan(-0.22);
  expect(hair.min.y).toBeLessThan(1.46);
});

function parts(root: Object3D) {
  const meshes = new Map<string, Mesh>();
  root.traverse((o) => {
    if (o instanceof Mesh && o.name.startsWith("Helm")) meshes.set(o.name, o);
  });
  return meshes;
}

test("the summoning relic uses the same fragments as Seraph's helmet", async () => {
  const seraph = parts(await scene("knights/11"));
  const relic = parts(await scene("helm"));
  expect(seraph.size).toBeGreaterThan(20);
  expect([...relic.keys()].sort()).toEqual([...seraph.keys()].sort());
  for (const [name, mesh] of relic) {
    const original = seraph.get(name)!;
    expect(mesh.material.name).toEqual(original.material.name);
    const positions = (m: Mesh) =>
      Buffer.from(
        m.geometry.attributes.position.array.buffer,
        m.geometry.attributes.position.array.byteOffset,
        m.geometry.attributes.position.array.byteLength,
      );
    expect(positions(mesh).equals(positions(original)), name).toBe(true);
  }
});

test("the Seraph cut keeps the shoulders tucked and both knees under the hips", async () => {
  const women = [
    1,
    3,
    6,
    9,
    ...realmUnits.filter((u) => u.stance === "seraph").map((u) => u.id),
  ];
  expect(women).toHaveLength(22);
  const rig = async (id: number) => {
    const model = await scene("knights/" + id);
    const p = new Map<string, Vector3>();
    model.traverse((o) => {
      if (o.userData.rigJoint)
        p.set(o.userData.rigJoint, o.getWorldPosition(new Vector3()));
    });
    return (joint: string) => p.get(joint)!;
  };
  const original = await rig(11);
  const span = original("ArmL").x - original("ArmR").x;
  for (const id of women) {
    const point = await rig(id);
    const width = point("ArmL").x - point("ArmR").x;
    expect(width, names[id]).toBeLessThan(span * 1.25);
    expect(width, names[id]).toBeGreaterThan(span * 0.8);
    expect(point("Hips").x).toBeGreaterThan(point("Head").x);
    expect(point("KneeR").z).toBeGreaterThan(point("KneeL").z);
    for (const side of ["L", "R"]) {
      expect(point("Knee" + side).y).toBeLessThan(point("Hips").y);
      expect(Math.abs(point("Knee" + side).x)).toBeLessThan(width / 2);
    }
  }
});

function motionRig(root: Object3D, id: number) {
  const joints = new Map<string, Object3D>();
  root.traverse((o) => joints.set(o.userData.rigJoint, o));
  const bone = (key: string) => joints.get(key)!;
  const hips = bone("Hips"),
    body = bone("Spine");
  const rig = {
    ...(id === 16 || id === 64 ? { drake: drakeRig(root) } : {}),
    root,
    hips,
    body,
    role: roles[id],
    head: bone("Head"),
    cape: bone("Mantle"),
    arms: ["R", "L"].map((s) => ({
      arm: bone("Arm" + s),
      elbow: bone("Elbow" + s),
      hand: bone("Grip" + s),
    })),
    legs: ["R", "L"].map((s) => ({
      thigh: bone("Thigh" + s),
      knee: bone("Knee" + s),
    })),
    rest: { id, hip: hips.position.y, spine: body.position.y },
  };
  return { joints, bone, rig };
}

test("every summon lands on the dais and keeps its two-handed grip", async () => {
  for (const id of heroes) {
    const root = await scene("knights/" + id);
    const { rig } = motionRig(root, id);
    if (twoHandedAxe(id)) Object.assign(rig, axeMotion(root, root.animations));
    const settle = landing(rig, id);
    for (const since of [-0.56, -0.21, 0, 0.14, 0.45, 0.93, 2.52]) {
      const air = settle(2.94 + since, since);
      expect(air > 0).toBe(since < 0);
      root.updateMatrixWorld(true);
      const box = new Box3();
      for (const { knee } of rig.legs) box.expandByObject(knee, true);
      if (since >= 0)
        for (const { knee } of rig.legs)
          expect(
            Math.abs(new Box3().setFromObject(knee, true).min.y),
            names[id] + " " + since,
          ).toBeLessThan(0.028);
      expect(Math.abs(box.min.y), names[id] + " " + since).toBeLessThan(0.028);
      if (twoHandedAxe(id)) {
        const [a, b] = rig.arms.map(({ hand }) =>
          hand.getWorldPosition(new Vector3()),
        );
        expect(a.distanceTo(b), names[id]).toBeCloseTo(
          53 * 0.00265 * proportions(id).body,
          4,
        );
      }
    }
  }
});

function checkBand(grip: Object3D, ring: Object3D, label: string) {
  const glove = grip.children.find(
    (o) => o instanceof Mesh && o.material.name.startsWith("Harness"),
  ) as Mesh;
  // The bore radius is 0.704. Probe inward from just inside the metal,
  // clear of adjacent digits, across three slices of the ring finger.
  for (const y of [-0.2, 0, 0.2]) {
    const center = ring.localToWorld(new Vector3(0, y, 0));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const edge = ring.localToWorld(
        new Vector3(0.74 * Math.sin(a), y, 0.74 * Math.cos(a)),
      );
      const ray = new Raycaster(
        edge,
        center.clone().sub(edge).normalize(),
        0,
        center.distanceTo(edge),
      );
      const hit = ray.intersectObject(glove, false)[0];
      expect(hit, label).toBeDefined();
      const p = ring.worldToLocal(hit.point);
      expect(Math.hypot(p.x, p.z), label).toBeGreaterThan(0.62);
    }
  }
}

test("Twin Adders fits around Rhaz’s third finger with Sunderspark equipped", async () => {
  const { mountJewelry } = await import("../src/arena/jewelry");
  const { mountRelic } = await import("../src/arena/relicArms");
  const { makeJewel } = await import("../src/gems");
  const root = await scene("knights/48");
  const { bone } = motionRig(root, 48);
  root.traverse((o) => {
    if (o.userData.rigJoint) o.name = o.userData.rigJoint;
  });
  const source = await scene("hoard/adder");
  mountRelic(root, 48, "sunderspark", await scene("hoard/sunderspark"));
  mountJewelry(root, 48, [makeJewel("adder", 4)], () => source);
  root.updateMatrixWorld(true);
  const grip = bone("GripR");
  const ring = root.getObjectByName("Jewel7")!;
  const center = ring.getWorldPosition(new Vector3());
  const unit = 0.00265 * proportions(48).body;
  expect(grip.worldToLocal(center.clone()).y / unit).toBeCloseTo(6);
  checkBand(grip, ring, names[48]);
});

test("both Signets encircle a real glove and the pendant stays attached through combat", async () => {
  const { mountJewelry } = await import("../src/arena/jewelry");
  const { makeTreasure, makeGear } = await import("../src/game");
  const ring = await scene("hoard/signet"),
    pendant = await scene("hoard/reliquary");
  const items = [
    makeTreasure("signet", 4),
    { ...makeTreasure("signet", 4), slot: 8 },
    makeTreasure("reliquary", 4),
  ];
  for (const id of heroes) {
    const root = await scene("knights/" + id);
    const { rig, bone } = motionRig(root, id);
    root.traverse((o) => {
      if (o.userData.rigJoint) o.name = o.userData.rigJoint;
    });
    mountJewelry(root, id, items, (k) => (k === "signet" ? ring : pendant));
    root.updateMatrixWorld(true);
    const jewels = [7, 8, 9].map((n) => root.getObjectByName("Jewel" + n)!);
    const chest = jewels[2].parent!;
    expect([bone("Head"), bone("Spine")]).toContain(chest);
    const mounts = [bone("GripR"), bone("GripL"), chest];
    const relative = () =>
      jewels.map((j, n) =>
        mounts[n].worldToLocal(j.getWorldPosition(new Vector3())),
      );
    const offsets = relative();
    for (const n of [0, 1]) {
      const slot = jewels[n];
      const surface = slot.localToWorld(new Vector3(0, 0, 1.3));
      const center = slot.getWorldPosition(new Vector3());
      const axis = center.clone().sub(surface);
      const ray = new Raycaster(
        surface,
        axis.clone().normalize(),
        0,
        axis.length(),
      );
      const plates = mounts[n].children.filter(
        (o) => o instanceof Mesh && o.material.name.startsWith("Harness"),
      );
      const hit = ray.intersectObjects(plates, false)[0];
      const label = names[id] + " ring " + (n + 1);
      checkBand(mounts[n], slot, label);
      expect(hit, label).toBeDefined();
      const depth = slot.worldToLocal(hit.point.clone()).z;
      expect(depth, label).toBeGreaterThan(0.52);
      expect(depth, label).toBeLessThan(1.02);
    }
    // A folded wrist can pass through the stone even when the ring stays
    // rigidly attached. Probe both edges as well as the center at release.
    function checkClearance(n: number, obstacles: Object3D[]) {
      for (const x of [-0.35, 0, 0.35]) {
        const start = jewels[n].localToWorld(new Vector3(x, 0, 2.4));
        const end = jewels[n].localToWorld(new Vector3(x, 0, 0.62));
        const ray = new Raycaster(
          start,
          end.clone().sub(start).normalize(),
          0,
          start.distanceTo(end),
        );
        expect(
          ray.intersectObjects(obstacles, false).length,
          names[id] + " ring " + (n + 1),
        ).toBe(0);
      }
    }
    const cuffs = [bone("ElbowR").children, bone("ElbowL").children];
    for (const p of [0, 0.2, 0.28, 0.4, 0.45, 0.5, 0.53, 0.6, 0.7, 0.8, 1]) {
      animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
      perform(rig, id, p, 1, kit(id).at(-1));
      battleStance(rig, id, p);
      root.updateMatrixWorld(true);
      relative().forEach((v, n) =>
        expect(v.distanceTo(offsets[n]), names[id]).toBeLessThan(1e-6),
      );
      cuffs.forEach((cuff, n) => checkClearance(n, cuff));
    }
    if (weaponFor(id) === "sword") {
      const pelt = rig.body.children.filter(
        (o) => o instanceof Mesh && o.material.name.startsWith("Pelt"),
      );
      for (const t of [0, 1.5, 4.2]) {
        animateRecruit(rig, t, 0, 0, 0, 0);
        battleStance(rig, id, 0, 0, 0, t);
        root.updateMatrixWorld(true);
        checkClearance(0, [...cuffs[0], ...pelt]);
      }
    }
    if (chest === bone("Head")) {
      jewels[2].removeFromParent();
      mountJewelry(root, id, [items[2], makeGear(0, 1, 4, 3)]);
      expect(root.getObjectByName("Jewel9")?.parent).toBe(bone("Spine"));
    }
  }
  expect(ring.parent).toBeNull();
  expect(pendant.parent).toBeNull();
});

test("all four dungeon weapons fit every eligible grip without replacing fingers or leaving a second weapon", async () => {
  const { mountRelic } = await import("../src/arena/relicArms");
  const { vaults, relicArms } = await import("../src/game");
  const covered = new Set<number>();
  for (const key of vaults.flat()) {
    const source = await scene("hoard/" + key);
    const kind = relicArms[key]!.weapon;
    const box = new Box3().setFromObject(source, true);
    expect(box.containsPoint(new Vector3())).toBe(true);
    for (const id of heroes.filter((i) => weaponFor(i) === kind)) {
      covered.add(id);
      const root = await scene("knights/" + id);
      root.traverse((o) => {
        if (o.userData.rigJoint) o.name = o.userData.rigJoint;
      });
      const { rig, bone } = motionRig(root, id);
      if (kind === "axe") Object.assign(rig, axeMotion(root, root.animations));
      const joint =
        kind === "bow" || kind === "clericStaff" ? "GripL" : "GripR";
      const grip = bone(joint);
      const glove = grip.children.find((o) =>
        o.name.startsWith(joint + "Harness"),
      ) as Mesh;
      const original = glove.geometry;
      const weapon = mountRelic(root, id, key, source)!;
      if (kind === "clericStaff")
        checkStaffCast(copySkeleton(root), root.animations, 0.55, id);
      expect(weapon.parent, names[id]).toBe(grip);
      expect(glove.visible).toBe(true);
      expect(glove.geometry).toBe(original);
      for (const m of grip.children)
        if (m instanceof Mesh && m.visible && m !== glove) {
          const index = m.geometry.index!,
            p = m.geometry.attributes.position;
          let radius = 0;
          for (let i = 0; i < index.count; i++) {
            const v = index.getX(i);
            radius = Math.max(
              radius,
              Math.hypot(p.getX(v), p.getY(v), p.getZ(v)),
            );
          }
          expect(radius, names[id] + " " + m.name).toBeLessThan(0.095);
        }
      root.updateMatrixWorld(true);
      expect(
        new Box3().setFromObject(weapon, true).min.y,
        names[id] + " at rest",
      ).toBeGreaterThan(-0.035);
      for (const p of [0, 0.28, 0.53, 0.8, 1]) {
        animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
        perform(rig, id, p);
        battleStance(rig, id, p);
        root.updateMatrixWorld(true);
        const center = grip.getWorldPosition(new Vector3());
        expect(
          weapon.getWorldPosition(new Vector3()).distanceTo(center),
        ).toBeLessThan(1e-5);
        if (kind === "axe" && p === 0.53) {
          const axis = (v: Vector3) =>
            weapon.localToWorld(v).sub(center).normalize();
          expect(axis(new Vector3(1, 0, 0)).y, names[id]).toBeLessThan(-0.94);
          expect(axis(new Vector3(0, 1, 0)).z, names[id]).toBeGreaterThan(0.94);
        }
        if (twoHandedAxe(id)) {
          const lower = weapon.worldToLocal(
            bone("GripL").getWorldPosition(new Vector3()),
          );
          expect(Math.hypot(lower.x, lower.z)).toBeLessThan(0.001);
          // The supporting hand is between the pommel grip and the axe head.
          expect(lower.y).toBeCloseTo((53 * 0.00265) / 1.07, 4);
        }
      }
    }
    expect(source.parent).toBeNull();
  }
  expect([...covered].sort((a, b) => a - b)).toEqual(
    heroes.filter((i) => weaponFor(i) !== "sword"),
  );
});

test("Coalheart follows the hand through stance and attacks for every sword user", async () => {
  const source = await scene("hoard/coalheart");
  for (const id of heroes.filter((id) => weaponFor(id) === "sword")) {
    const root = await scene("knights/" + id);
    const { rig, bone } = motionRig(root, id);
    root.traverse((o) => {
      if (o.userData.rigJoint) o.name = o.userData.rigJoint;
    });
    const heat = mountBlade(root, id, source);
    expect(heat, names[id]).toBeDefined();
    const blade = root.getObjectByName("Coalheart")!;
    heat!(1);
    let heated = false;
    blade.traverse((o) => {
      if (o instanceof Mesh && o.material.emissiveIntensity === 2.7)
        heated = true;
    });
    expect(heated).toBe(true);
    heat!(0);
    for (const p of [0, 0.28, 0.53, 0.8, 1]) {
      animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
      perform(rig, id, p);
      battleStance(rig, id, p);
      root.updateMatrixWorld(true);
      const grip = bone("GripR").getWorldPosition(new Vector3());
      expect(
        blade.getWorldPosition(new Vector3()).distanceTo(grip),
      ).toBeLessThan(0.001);
      const tip = blade.localToWorld(new Vector3(0, 1, 0));
      expect(tip.distanceTo(grip), names[id]).toBeCloseTo(
        proportions(id).body * 1.1,
        3,
      );
      expect(tip.y, names[id] + " at " + p).toBeGreaterThan(-0.025);
    }
  }
});

test("single axe gloves wrap the haft and cover the free fingertips", async () => {
  for (const id of [2, 7, 13, 22, 25, 31, 33, 40, 44, 48, 55]) {
    const { rig } = motionRig(await scene("knights/" + id), id);
    const [grip, free] = rig.arms.map(({ hand }) => {
      const plates = hand.children.find(
        (o) => o instanceof Mesh && o.material.name.startsWith("Harness"),
      ) as Mesh;
      return plates.geometry.attributes.position;
    });
    const unit = 0.00265 * proportions(id).body;
    const reach = new Box3().setFromBufferAttribute(free);
    expect(reach.min.y / unit, names[id]).toBeLessThan(-57);
    expect(reach.max.y / unit, names[id]).toBeGreaterThan(10);
    // Inspect four cross-sections along the handle. Each needs plates
    // on both sides, including the fingers facing the viewer in guard.
    const cant =
      id === 2 || id === 44
        ? Math.atan2(0.93, 0.36)
        : id === 13
          ? Math.atan2(0.32, 0.94)
          : 0;
    // Normalize to the opposite glove. Both are tapered on slim rigs,
    // while dwarf hands are wider relative to their length.
    // Undo the wider horizontal scale before projecting Ghor's diagonal haft.
    const widthRatio = id === 44 ? 1.07 / proportions(id).body : 1;
    const length = -reach.min.y / 64;
    const depth = reach.max.z;
    for (const level of [-15, -5, 5, 15]) {
      let near = 0,
        far = 0;
      for (let i = 0; i < grip.count; i++) {
        const along =
          (grip.getX(i) / widthRatio) * Math.sin(cant) -
          grip.getY(i) * Math.cos(cant);
        if (Math.abs(along / length - level) > 2) continue;
        near = Math.min(near, grip.getZ(i));
        far = Math.max(far, grip.getZ(i));
      }
      expect(near / depth, names[id]).toBeLessThan(-0.65);
      expect(far / depth, names[id]).toBeGreaterThan(0.58);
    }
  }
});

test("each fighter has a distinct repeatable motion on the exported rig", async () => {
  const motionsSeen = new Set<string>();
  expect(motions).toHaveLength(names.length);
  for (const id of names.keys()) {
    const root = await scene("knights/" + id);
    const { rig, joints } = motionRig(root, id);
    if (id === 67) Object.assign(rig, maulMotion(root, root.animations));
    const { body } = rig;
    const sample = (p: number) => {
      animateRecruit(rig, 1, 0, 0.5, 0, 0);
      perform(rig, id, p);
      const values = [...joints.values()].flatMap((j) => [
        ...j.quaternion.toArray(),
        ...j.position.toArray(),
      ]);
      expect(values.every(Number.isFinite), names[id]).toBe(true);
      return [
        body.rotation.y,
        body.rotation.x,
        rig.head.rotation.z,
        rig.head.rotation.x,
        ...values.slice(-3),
      ];
    };
    const ready = (p: number) => {
      animateRecruit(rig, 1, 0, 0, 0, 0);
      perform(rig, id, p, 1, kit(id).at(-1));
      battleStance(rig, id, p);
      return [...joints.values()].flatMap((j) => [
        ...j.quaternion.toArray(),
        ...j.position.toArray(),
      ]);
    };
    if ([1, 9, 15, 55].includes(id)) {
      for (const [move, recoil, down] of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 0.5],
        [0, 0, 1],
      ]) {
        animateRecruit(rig, 1, move, 0, recoil, down);
        root.updateMatrixWorld(true);
        for (const joint of joints.values()) {
          expect(
            joint.matrixWorld.elements.every(Number.isFinite),
            names[id],
          ).toBe(true);
        }
      }
    }
    // The exported boots are rigid parts of the shin. Verify contact on
    // real vertices, independent of the sensors used by the solver.
    const plant = footwork(rig, id);
    if (plant) {
      for (const [distance, weight, progress] of [
        [0, 0, 0],
        [0.85, 1, 0.29],
        [1.29, 0.72, 0.34],
        [0, 0, 0.53],
      ]) {
        animateRecruit(rig, 1, weight, 0, 0, 0);
        battleStance(rig, id, 0, weight);
        if (progress === 0.53) receiveBlow(rig, id, progress, true, 0.6, 1, 0);
        plant(distance, weight, 0, 0);
        root.updateMatrixWorld(true);
        const box = new Box3();
        for (const { knee } of rig.legs) box.expandByObject(knee, true);
        expect(
          Math.abs(box.min.y),
          names[id] + " · " + distance + "m",
        ).toBeLessThan(0.028);
      }
    }
    // Real-time guard animation moves the upper body without skating, even
    // during an indefinitely long targeting decision. Check both boot pivots.
    if (!rig.drake) {
      const idle = (t: number) => {
        animateRecruit(rig, t, 0, 0, 0, 0);
        battleStance(rig, id, 0, 0, 0, t);
        root.updateMatrixWorld(true);
        const hands = rig.arms.map((a) =>
          a.hand.getWorldPosition(new Vector3()),
        );
        if ([10, 15, 38, 54].includes(id)) {
          expect(hands[1].distanceTo(hands[0]), names[id]).toBeCloseTo(
            53 * 0.00265 * proportions(id).body,
            4,
          );
        }
        return {
          chest: body.position.y,
          hands,
          boots: rig.legs.map((l) => l.knee.matrixWorld.toArray()),
        };
      };
      const start = idle(0);
      let low = start.chest,
        high = start.chest,
        movement = 0;
      for (let j = 1; j <= 18; j++) {
        const frame = idle(j * 0.3);
        expect(frame.boots, names[id]).toEqual(start.boots);
        low = Math.min(low, frame.chest);
        high = Math.max(high, frame.chest);
        frame.hands.forEach((v, i) => {
          movement = Math.max(movement, v.distanceTo(start.hands[i]));
        });
      }
      expect(high - low, names[id]).toBeGreaterThan(0.011);
      expect(movement, names[id]).toBeGreaterThan(0.015);
      expect(idle(0), names[id]).toEqual(start);
    }
    const guard = ready(0);
    expect(guard.every(Number.isFinite), names[id]).toBe(true);
    if (id === 67) {
      // The Titan's upright maul is on GripL. Check the shaft and hammer
      // face in the same world axes used by the right-handed axes below.
      const grip = rig.arms[1].hand;
      const axis = (v: Vector3) =>
        grip
          .localToWorld(v)
          .sub(grip.getWorldPosition(new Vector3()))
          .normalize();
      expect(axis(new Vector3(0, 1, 0)).y).toBeGreaterThan(0.67);
      ready(0.53);
      expect(axis(new Vector3(0, 1, 0)).z).toBeGreaterThan(0.94);
      expect(axis(new Vector3(0, 0, 1)).y).toBeLessThan(-0.94);
    } else if (roles[id] === "Reaver") {
      const cant =
        id === 2 || id === 44
          ? Math.atan2(0.93, 0.36)
          : id === 13
            ? Math.atan2(0.32, 0.94)
            : 0;
      const direction = (x: number, y: number) => {
        const grip = rig.arms[0].hand;
        const tip = grip.localToWorld(new Vector3(x, y, 0));
        return tip.sub(grip.getWorldPosition(new Vector3())).normalize();
      };
      expect(
        direction(Math.sin(cant), -Math.cos(cant)).y,
        names[id],
      ).toBeGreaterThan(0.67);
      // The broad face shows at rest, then the edge rolls down for impact.
      expect(
        Math.abs(direction(-Math.cos(cant), -Math.sin(cant)).x),
        names[id],
      ).toBeGreaterThan(0.45);
      ready(0.53);
      expect(
        direction(Math.sin(cant), -Math.cos(cant)).z,
        names[id],
      ).toBeGreaterThan(0.94);
      expect(
        direction(-Math.cos(cant), -Math.sin(cant)).y,
        names[id],
      ).toBeLessThan(-0.94);
      if (!twoHandedAxe(id)) {
        const { hand, elbow } = rig.arms[0];
        for (const progress of [0, 0.3, 0.45, 0.53, 0.6, 0.65, 0.75]) {
          ready(progress);
          const forearm = elbow
            .getWorldPosition(new Vector3())
            .sub(hand.getWorldPosition(new Vector3()))
            .normalize();
          const shaft = direction(Math.sin(cant), -Math.cos(cant));
          expect(Math.abs(forearm.dot(shaft)), names[id]).toBeLessThan(0.82);
        }
      }
    }
    ready(0.42);
    expect(ready(0), names[id]).toEqual(guard);
    const base = sample(0);
    const pose = sample(0.28);
    expect(sample(0.28)).toEqual(pose);
    expect(pose).not.toEqual(base);
    motionsSeen.add(JSON.stringify(pose.slice(0, 4)));
    sample(0.53);
    expect(sample(1)).toEqual(base);
  }
  expect(motionsSeen.size).toBe(names.length);
});
test("the Titan’s fire follows the forged head throughout his swing", async () => {
  const root = await scene("knights/67");
  const { rig: base, bone } = motionRig(root, 67);
  const rig = {
    ...base,
    ...maulMotion(root, root.animations),
    cloth: mantleMotion(root, root.animations),
  };
  expect(
    rig.guardClip && rig.maulClip && rig.marchClip && rig.cloth,
  ).toBeTypeOf("function");
  expect(root.animations).toHaveLength(9);
  const panels = rig.hips.children.find((node) =>
    node.name.startsWith("HipsBrocade"),
  ) as SkinnedMesh;
  expect(panels).toBeInstanceOf(SkinnedMesh);
  expect(panels.skeleton.bones).toHaveLength(4);
  const feet = footwork(rig, 67)!;
  const grip = bone("GripL");
  grip.name = "GripL";
  const heat = furnace(root, () => new Texture())!;
  const fire = grip.getObjectByName("Furnace")!;
  const metal = (name: string) =>
    grip.children.find((m) => m instanceof Mesh && m.material.name === name)!;
  const steel = metal("FurnaceSteel");
  const blade = new Box3().setFromObject(metal("FurnaceEdge"), true);
  expect(blade.getSize(new Vector3()).x).toBeGreaterThan(0.7);
  expect(blade.max.y).toBeGreaterThan(
    new Box3().setFromObject(steel, true).max.y + 0.05,
  );
  const windups = new Set<string>();
  for (const move of kit(67)) {
    let worst = 0,
      phase = 0;
    const obstacles = [
      "Head",
      "Spine",
      "Hips",
      "KneeL",
      "KneeR",
      "ThighR",
      "ThighL",
      "ArmL",
      "GripR",
    ].flatMap((key) => bone(key).children.filter((o) => o instanceof Mesh));
    const hits = new Set<string>();
    for (let i = 0; i <= 100; i++) {
      const p = i / 100;
      animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
      perform(rig, 67, p, 1, move);
      battleStance(rig, 67, p, 0, 0, 1);
      feet(0, 0, p, 0);
      root.updateMatrixWorld(true);
      heat(2, p);
      const center = new Box3().setFromObject(steel).getCenter(new Vector3());
      expect(
        center.distanceTo(fire.getWorldPosition(new Vector3())),
      ).toBeLessThan(0.001);
      expect(fire.visible).toBe(true);
      const hand = grip.getWorldPosition(new Vector3());
      const shaft = grip
        .localToWorld(new Vector3(0, 1, 0))
        .sub(hand)
        .normalize();
      const forearm = bone("ElbowL")
        .getWorldPosition(new Vector3())
        .sub(hand)
        .normalize();
      const dot = Math.abs(forearm.dot(shaft));
      for (const x of [-0.034, 0, 0.034]) {
        const ray = new Raycaster(
          hand
            .clone()
            .addScaledVector(shaft, -0.79)
            .add(new Vector3(x, 0, 0)),
          shaft,
          0,
          1.3,
        );
        const contact = ray.intersectObjects(obstacles, false)[0];
        if (contact) hits.add(contact.object.name + ":" + i);
      }
      if (dot > worst) {
        worst = dot;
        phase = p;
      }
      const soles = rig.legs.map(
        (l) => new Box3().setFromObject(l.knee, true).min.y,
      );
      for (const y of soles) expect(Math.abs(y)).toBeLessThan(0.012);
      if (i === 26)
        windups.add(
          center
            .toArray()
            .map((x) => x.toFixed(2))
            .join(),
        );
      if (p === impact) {
        expect(shaft.z).toBeGreaterThan(0.94);
        expect(
          grip
            .localToWorld(new Vector3(0, 0, 1))
            .sub(hand)
            .normalize().y,
        ).toBeLessThan(-0.94);
        expect(center.z).toBeGreaterThan(0.85);
      }
    }
    expect(hits, move.name).toEqual(new Set());
    expect(worst, move.name + " at " + phase).toBeLessThan(0.78);
  }
  expect(windups.size).toBe(4);
  heat(3, 0, 1);
  expect(fire.visible).toBe(false);
});

test("each fighter carries a distinct weapon profile on the intended grip", async () => {
  // Read only exported vertices outside the glove. Exclude materials, color
  // and scene positions so a texture swap cannot pass as a new silhouette.
  const owner = new Map<string, string>();
  for (const id of names.keys()) {
    const kind = weaponFor(id);
    if (!kind || kind === "shield" || id === 67) continue;
    const root = await scene("knights/" + id);
    const { bone } = motionRig(root, id);
    const hand = bone(kind === "sword" || kind === "axe" ? "GripR" : "GripL");
    const sections = Array.from({ length: 16 }, () => new Box3());
    const pos = new Vector3();
    const body = proportions(id).body;
    const string = new Box3();
    for (const node of hand.children) {
      if (!(node instanceof Mesh) || node.material.name.startsWith("Harness"))
        continue;
      const coords = node.geometry.attributes.position;
      for (let j = 0; j < coords.count; j++) {
        pos.fromBufferAttribute(coords, j).applyMatrix4(node.matrix);
        if (node.material.name === "Ivory") string.expandByPoint(pos);
        if (Math.abs(pos.y) < 0.105 * body) continue;
        const slice = Math.max(
          0,
          Math.min(15, Math.floor((pos.y / body) * 6) + 8),
        );
        sections[slice].expandByPoint(pos);
      }
    }
    const bounds = sections.reduce(
      (box, slice) => box.union(slice),
      new Box3(),
    );
    if (kind === "bow") {
      const span = string.getSize(new Vector3());
      expect(span.y, names[id]).toBeGreaterThan(1.16 * body);
      expect(Math.hypot(span.x, span.z), names[id]).toBeLessThan(0.012);
      expect(bounds.max.x, names[id]).toBeGreaterThan(string.max.x + 0.05);
    }
    if (kind === "sword") {
      expect(bounds.min.y, names[id]).toBeLessThan(-0.94 * body);
      expect(bounds.min.y, names[id]).toBeGreaterThan(-1.19 * body);
    }
    if (kind === "clericStaff" || kind === "mageStaff") {
      // Elara carries a short sun mace with a low crown in her portrait.
      expect(bounds.max.y, names[id]).toBeGreaterThan(
        (id === 3 ? 0.53 : 0.61) * body,
      );
      expect(bounds.min.y, names[id]).toBeLessThan(-0.98 * body);
    }
    const key =
      kind +
      sections
        .map((s) =>
          s.isEmpty()
            ? "-"
            : [s.min.x, s.max.x, s.min.y, s.max.y]
                .map((n) => Math.round((n / body) * 200))
                .join(","),
        )
        .join("/");
    expect(owner.get(key), names[id]).toBeUndefined();
    owner.set(key, names[id]);
  }
});

test("shield profiles stay distinct, strapped to the fist and clear of the face on a block", async () => {
  const outlines = new Set<string>();
  for (const id of [
    0, 5, 8, 14, 20, 23, 28, 29, 35, 37, 42, 45, 51, 52, 58, 59,
  ]) {
    const root = await scene("knights/" + id);
    const { rig, bone } = motionRig(root, id);
    const grip = bone(id === 5 ? "GripR" : "GripL");
    const mesh = (name: string) =>
      grip.children.find(
        (m) => m instanceof Mesh && m.material.name === name,
      ) as Mesh;
    const plate = mesh("Plate");
    const leather = mesh("Leather");
    const dims = new Box3().setFromObject(plate, true).getSize(new Vector3());
    outlines.add([dims.x, dims.y].map((n) => n.toFixed(3)).join("/"));
    for (const p of [0, 0.4, 0.53, 0.65, 0.82, 1]) {
      animateRecruit(rig, 1, 0, 0, 0, 0);
      battleStance(rig, id, 0);
      receiveBlow(rig, id, p, true, 0.7, 1, 0);
      root.updateMatrixWorld(true);
      const palm = grip.getWorldPosition(new Vector3());
      expect(
        new Box3().setFromObject(leather, true).distanceToPoint(palm),
        names[id],
      ).toBeLessThan(0.01);
      const face = rig.head.localToWorld(new Vector3(0, 0.14, 0.08));
      const box = new Box3().setFromObject(plate, true);
      expect(box.min.y, names[id]).toBeGreaterThan(0.05);
      expect(box.distanceToPoint(face), names[id]).toBeGreaterThan(0.04);
    }
  }
  expect(outlines.size).toBe(16);
});

test("Blackguard's gloves are modeled at the two weapon pivots", async () => {
  const root = await scene("knights/14");
  for (const side of ["L", "R"]) {
    const grip = root.getObjectByProperty(
      "name",
      "Grip" + side + "HarnessBlackguard",
    )!;
    const bounds = new Box3().setFromObject(grip);
    const pivot = grip.parent!.getWorldPosition(new Vector3());
    expect(bounds.distanceToPoint(pivot)).toBeLessThan(0.012);
    expect(bounds.getCenter(new Vector3()).distanceTo(pivot)).toBeLessThan(
      0.045,
    );
  }
});

test.each([...mages, ...sovereigns])(
  "mask %i has two open sight lines, a centred collar and a painted rear",
  async (id) => {
    const root = await scene("knights/" + id);
    const { bone } = motionRig(root, id);
    const head = bone("Head");
    root.updateMatrixWorld(true);
    const lens = head.children.find(
      (o) => o instanceof Mesh && o.material.name.startsWith("Glint"),
    ) as Mesh;
    const mask = head.children.find(
      (o) => o instanceof Mesh && o.material.name === "Visage",
    ) as Mesh;
    expect(lens).toBeDefined();
    const positions = lens.geometry.attributes.position;
    const ray = new Raycaster();
    for (const sign of [-1, 1]) {
      const center = new Vector3();
      let count = 0;
      for (let i = 0; i < positions.count; i++) {
        const point = new Vector3().fromBufferAttribute(positions, i);
        if (point.x * sign <= 0) continue;
        count++;
        center.add(point);
      }
      expect(count).toBeGreaterThan(10);
      head.localToWorld(center.divideScalar(count));
      const look = (dy: number) => {
        ray.set(
          center.clone().add(new Vector3(0, dy, 0.45)),
          new Vector3(0, 0, -1),
        );
        return ray.intersectObjects([mask, lens])[0]?.object;
      };
      expect(look(0) === lens, names[id]).toBe(true);
      expect(look(0.038) === mask, names[id]).toBe(true);
      expect(look(-0.038) === mask, names[id]).toBe(true);
    }
    for (const node of head.children)
      if (node instanceof Mesh && node.material.name.startsWith("Enamel")) {
        const pos = node.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++)
          if (Math.abs(pos.getX(i)) > 0.45)
            throw Error("Detached helmet fitting on " + names[id]);
      }
    const back = bone(id === 67 ? "Hips" : "Mantle");
    expect(
      back.children.some(
        (o) =>
          o instanceof Mesh &&
          o.material.name.startsWith("Brocade") &&
          o.material.map,
      ),
    ).toBe(true);
  },
);

test.each([...mages, 65, 66])(
  "caster %i keeps the active orb, ferrule and boots aligned through all four casts",
  async (id) => {
    const root = await scene("knights/" + id);
    const { bone, rig: base } = motionRig(root, id);
    const rig = { ...base, ...mageMotion(root, root.animations) };
    expect(rig.guardClip && rig.marchClip && rig.mageClip).toBeTypeOf(
      "function",
    );
    expect(root.animations).toHaveLength(9);
    for (const mesh of rig.cape.children) {
      if (mesh instanceof Mesh) expect(mesh).toBeInstanceOf(SkinnedMesh);
    }
    const feet = footwork(rig, id)!;
    const source = staffSource(rig)!;
    const staff = bone("GripL");
    const palm = bone("GripR");
    const tip = Math.min(
      ...staff.children.map((node) => {
        if (!(node instanceof Mesh)) return Infinity;
        node.geometry.computeBoundingBox();
        return node.geometry.boundingBox!.min.y;
      }),
    );
    expect(tip).toBeLessThan(-1.25);
    const center = (hand: Object3D) => {
      const mesh = hand.children.find((n) => n.name.includes("Focus")) as Mesh;
      mesh.geometry.computeBoundingSphere();
      return mesh.geometry.boundingSphere!.center.clone();
    };
    const palmCenter = center(palm),
      staffCenter = center(staff);
    const obstacles: Mesh[] = [];
    for (const name of [
      "Head",
      "Spine",
      "Hips",
      "KneeL",
      "KneeR",
      "ThighR",
      "ThighL",
    ]) {
      for (const node of bone(name).children)
        if (node instanceof Mesh) obstacles.push(node);
    }
    // Detailed cloth is expensive to raycast. Also sample the skinned mantle at
    // launch and contact, when the lower end of the shaft travels behind the hand.
    const withCloth = [
      ...obstacles,
      ...rig.cape.children.filter((n) => n instanceof SkinnedMesh),
    ];
    const casts = new Set<string>();
    const check = (p: number, index: number, move = 0) => {
      const skill = kit(id)[index];
      animateRecruit(rig, 2, move, Math.sin(p * Math.PI) ** 2, 0, 0);
      perform(rig, id, p, 1, skill);
      battleStance(rig, id, p, move, 0, 2);
      feet(0.21, move, p, 0);
      root.updateMatrixWorld(true);
      const fromPalm =
        index === 0 || (index === 3 && (id === 61 || id === 62 || id === 66));
      const a = palm.localToWorld(palmCenter.clone()),
        b = staff.localToWorld(staffCenter.clone());
      expect(source(skill).distanceTo(fromPalm ? a : b)).toBeLessThan(0.0001);
      expect(a.y - palm.getWorldPosition(new Vector3()).y).toBeGreaterThan(0.1);
      const bottom = staff.localToWorld(new Vector3(0, tip, 0));
      expect(
        bottom.y,
        names[id] + " floor " + p + " " + index + " walk " + move,
      ).toBeGreaterThan(0);
      const axis = b.clone().sub(bottom);
      for (const x of [-0.027, 0, 0.027]) {
        const ray = new Raycaster(
          bottom.clone().add(new Vector3(x, 0, 0)),
          axis.clone().normalize(),
          0,
          axis.length(),
        );
        const hit = ray.intersectObjects(
          p === release || p === impact ? withCloth : obstacles,
          false,
        )[0];
        if (hit)
          throw Error(
            names[id] +
              " staff hits " +
              hit.object.name +
              " " +
              p +
              " " +
              index,
          );
      }
      if (move) return;
      const t = Math.max(0, Math.min(1, (p - 0.1) / (id === 60 ? 0.8 : 0.68)));
      const lift =
        (id === 60 ? 0.47 : id === 63 ? 0.32 : 0) * Math.sin(Math.PI * t) ** 2;
      for (const { knee } of rig.legs) {
        const sole = new Box3().setFromObject(knee, true).min.y;
        expect(
          Math.abs(sole - lift),
          names[id] + " boot " + p + " " + index,
        ).toBeLessThan(0.012);
      }
      if (p === release)
        casts.add(
          [...a.toArray(), ...b.toArray()].map((v) => v.toFixed(2)).join(),
        );
      return [...a.toArray(), ...b.toArray()];
    };
    for (const [i] of kit(id).entries()) {
      const rest = check(0, i);
      const launch = check(release, i);
      for (let j = 0; j <= 60; j++) check(j / 60, i);
      check(impact, i);
      check(release, i)!.forEach((value, j) =>
        expect(value).toBeCloseTo(launch![j], 6),
      );
      check(1, i)!.forEach((value, j) =>
        expect(value).toBeCloseTo(rest![j], 6),
      );
    }
    expect(casts.size).toBe(4);
    check(0, 0, 1);
  },
);

test.each([...mages, 65, 66])(
  "caster %i keeps two animated sources on the exported orbs",
  async (id) => {
    const root = await scene("knights/" + id);
    const joints = new Map<string, Object3D>();
    root.traverse((o) => joints.set(o.userData.rigJoint, o));
    const arms = ["R", "L"].map((s) => ({ hand: joints.get("Grip" + s)! }));
    const animate = animateFoci(id, arms, new Texture());
    for (const [index, { hand }] of arms.entries()) {
      const source = hand.children.find((o) =>
        o.name.startsWith("Grip" + (index ? "L" : "R") + "Focus"),
      ) as Mesh;
      const group = hand.children.find((o) => o.type === "Group")!;
      const mesh = group.children.find((o) => o instanceof Mesh) as Mesh;
      source.geometry.computeBoundingSphere();
      const bounds = source.geometry.boundingSphere!;
      expect(group.position.distanceTo(bounds.center)).toBeLessThan(0.0001);
      if (!index) {
        const glove = hand.children.find((o) =>
          o.name.startsWith("GripREnamel"),
        ) as Mesh;
        glove.geometry.computeBoundingBox();
        expect(bounds.center.y - bounds.radius).toBeGreaterThan(
          glove.geometry.boundingBox!.max.y,
        );
        expect(bounds.center.y).toBeLessThan(0.16);
      }
      animate(0.12, 0, 0);
      const first = mesh.geometry.attributes.position.array.slice();
      animate(0.62, 0, 0);
      expect(
        mesh.geometry.attributes.position.array.some(
          (v: number, i: number) => v !== first[i],
        ),
      ).toBe(true);
      hand.rotation.set(-1.3, 1, 0.7);
      animate(0.9, 1, 0);
      expect(
        group
          .getWorldPosition(new Vector3())
          .distanceTo(source.localToWorld(bounds.center.clone())),
      ).toBeLessThan(0.0001);
      animate(1, 0, 1);
      expect(group.visible).toBe(false);
      animate(2, 0, 0);
      expect(group.visible).toBe(true);
    }
  },
);

test("Blender plate families fit mixed armor, animate with their joints and restore all 43 originals", async () => {
  const { styles } = await import("../src/armor");
  const { makeGear, sets } = await import("../src/game");
  const { previewEquipment } = await import("../src/arena/equipment");
  const resources = await import("../src/arena/wearables");
  const suits = new Map<string, Awaited<ReturnType<typeof scene>>>();
  const profiles = new Map<string, Set<string>>();
  expect(styles).toHaveLength(sets.length);
  for (const key of new Set(styles)) {
    const kit = await scene("hoard/" + key);
    suits.set(key, kit);
    expect(kit.children).toHaveLength(3);
    for (const part of ["Helm", "Shoulder", "Dorsal"]) {
      const piece = kit.children.find((o) => o.name.startsWith(part)) as Mesh;
      const { uv, position } = piece.geometry.attributes;
      expect(uv.count).toBe(position.count);
      expect(position.count).toBeLessThan(18000);
      const inks = new Set<number>();
      for (let i = 0; i < uv.count; i++) {
        const code = uv.getX(i);
        if (
          !Number.isInteger(code) ||
          code < 0 ||
          code > 8 ||
          !Number.isFinite(uv.getY(i))
        )
          throw Error("Invalid metal index " + key);
        inks.add(code);
      }
      expect(inks.size).toBeGreaterThanOrEqual(5);
      const bounds = new Box3().setFromObject(piece, true);
      const forms = profiles.get(part) ?? new Set();
      forms.add(
        [...bounds.min.toArray(), ...bounds.max.toArray()]
          .map(Math.round)
          .join("/"),
      );
      profiles.set(part, forms);
      if (part === "Helm") {
        expect(bounds.min.y).toBeLessThan(-90);
        expect(bounds.max.y).toBeGreaterThan(350);
        expect(bounds.max.z).toBeGreaterThan(170);
        expect(bounds.min.z).toBeLessThan(-147);
      }
    }
  }
  for (const [part, forms] of profiles) expect(forms.size, part).toBe(6);
  const mock = vi
    .spyOn(resources, "wearable")
    .mockImplementation((key) => suits.get(key));
  try {
    for (const [index, id] of heroes.entries()) {
      const root = await scene("knights/" + id);
      root.traverse((o) => {
        if (o.userData.rigJoint) o.name = o.userData.rigJoint;
      });
      const { rig, bone } = motionRig(root, id);
      const snapshot = () => {
        const visible: string[] = [];
        root.traverseVisible((o) => {
          if (o instanceof Mesh)
            visible.push([o.uuid, o.geometry.uuid, o.material.uuid].join("/"));
        });
        return visible;
      };
      const original = snapshot();
      const gear = [0, 1, 2].map((slot) =>
        makeGear(slot, (index + slot * 5) % sets.length, 4, 4),
      );
      const wear = previewEquipment(root, id, [...gear].reverse());
      const fitted = snapshot();
      const [helm, left, right, back] = ["Head", "ArmL", "ArmR", "Mantle"].map(
        (joint, i) => {
          const part = bone(joint).children.find(
            (o) => o.userData.panoply,
          ) as Mesh;
          const slot = [0, 1, 1, 2][i];
          expect(part.userData.panoply, names[id]).toBe(styles[gear[slot].set]);
          const attr = part.geometry.attributes.color;
          expect(attr.array.every(Number.isFinite)).toBe(true);
          return part;
        },
      );
      expect(helm.scale.y).toBeCloseTo(0.001 * proportions(id).head, 7);
      expect(left.scale.x).toBeCloseTo(-right.scale.x, 4);
      expect(left.scale.x).toBeGreaterThan(0.00043);
      expect(left.scale.x).toBeLessThan(0.0013);
      expect(back.position.z, names[id]).toBeLessThan(-0.06);
      expect(back.position.z, names[id]).toBeGreaterThan(-0.23);
      for (const side of ["L", "R"]) {
        expect(
          bone("Arm" + side).children.some(
            (o) =>
              o instanceof Mesh &&
              o.visible &&
              o.material.name.includes("Harness"),
          ),
        ).toBe(true);
      }
      // A pin reaches through the folds while the center jewel stays visible.
      root.updateMatrixWorld(true);
      const cloth = bone("Mantle").children.find(
        (o) => o instanceof Mesh && o.material.name.startsWith("Brocade"),
      )!;
      const front = back.localToWorld(new Vector3(0, -202, 88));
      const base = back.localToWorld(new Vector3(0, -202, 0));
      const hit = new Raycaster(
        front,
        base.clone().sub(front).normalize(),
      ).intersectObject(cloth, false)[0];
      expect(hit?.distance, names[id]).toBeGreaterThan(0.02);
      // Verify all four anchor axes against the actual post-gather folds.
      for (const sign of [-1, 1])
        for (const y of [-83, -360]) {
          const x = sign * (y === -83 ? 76 : 54);
          const start = back.localToWorld(new Vector3(x, y, 100));
          const dir = base.clone().sub(front).normalize();
          const depth = new Raycaster(start, dir).intersectObject(
            cloth,
            false,
          )[0]?.distance;
          const intersections = new Raycaster(start, dir).intersectObject(
            back,
            false,
          );
          expect(depth, names[id]).toBeGreaterThan(intersections[0].distance);
          expect(depth, names[id]).toBeLessThan(intersections.at(-1)!.distance);
        }
      for (const p of [0, 0.5, 1]) {
        animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
        perform(rig, id, p);
        battleStance(rig, id, p);
        root.updateMatrixWorld(true);
        for (const part of [helm, left, right]) {
          expect(
            part
              .getWorldPosition(new Vector3())
              .distanceTo(part.parent!.getWorldPosition(new Vector3())),
          ).toBeLessThan(0.00001);
        }
      }
      wear(false);
      expect(snapshot()).toEqual(original);
      wear(true);
      expect(snapshot()).toEqual(fitted);
    }
  } finally {
    mock.mockRestore();
  }
}, 30000);

test("equipping a closed helmet covers the crown and nape without changing another recruit", async () => {
  const { dress } = await import("../src/arena/equipment");
  const { makeGear, sets } = await import("../src/game");
  for (const id of [
    1, 11, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31, 34, 36, 38, 40,
    42, 43, 45,
  ]) {
    const original = await scene("knights/" + id);
    original.traverse((node) => {
      if (node.userData.rigJoint) node.name = node.userData.rigJoint;
    });
    const copy = original.clone();
    const head = copy.getObjectByName("Head")!;
    dress(copy, id, [makeGear(0, 1, 4, 3)]);
    expect(
      original.getObjectByName("Head")!.children.every((n) => n.visible),
    ).toBe(true);
    if (id === 11) {
      expect(
        head.children.some(
          (o) =>
            o instanceof Mesh && o.material.name.startsWith(sets[1] + " helm"),
        ),
      ).toBe(true);
      continue;
    }
    const helmet = head.getObjectByName(sets[1] + " helm") as Mesh;
    expect(helmet).toBeTruthy();
    const bounds = new Box3().setFromBufferAttribute(
      helmet.geometry.attributes.position as import("three").BufferAttribute,
    );
    expect(bounds.min.y).toBeLessThan(0);
    expect(bounds.max.y).toBeGreaterThan(350);
    expect(bounds.min.z).toBeLessThan(-150);
    expect(bounds.max.z).toBeGreaterThan(170);
    expect(head.children.filter((o) => o.visible)).toEqual([helmet]);
  }
});

test("Gallery can restore every original mesh and reapply all ten gear slots without stacking fittings", async () => {
  const { previewEquipment } = await import("../src/arena/equipment");
  const { makeGear, weaponFor, makeTreasure } = await import("../src/game");
  for (const id of [1, 11, 29, 42]) {
    const root = await scene("knights/" + id);
    root.traverse((n) => {
      if (n.userData.rigJoint) n.name = n.userData.rigJoint;
    });
    const visible = () => {
      const result: string[] = [];
      root.traverseVisible((o) => {
        if (o instanceof Mesh)
          result.push([o.uuid, o.material.uuid, o.geometry.uuid].join("/"));
      });
      return result;
    };
    const gear = Array.from({ length: 7 }, (_, i) => ({
      ...makeGear(i, 1, 5, 4, weaponFor(id)),
      owner: id,
    }));
    gear.push(
      ...[
        makeTreasure("signet", 4),
        { ...makeTreasure("signet", 4), slot: 8 },
        makeTreasure("reliquary", 4),
      ].map((item) => ({ ...item, owner: id })),
    );
    const original = visible(),
      items = structuredClone(gear);
    const wear = previewEquipment(root, id, gear),
      equipped = visible();
    expect(equipped).not.toEqual(original);
    for (let i = 0; i < 3; i++) {
      wear(false);
      expect(visible()).toEqual(original);
      wear(true);
      expect(visible()).toEqual(equipped);
    }
    expect(gear).toEqual(items);
  }
});

test.each([16, 64])(
  "drake %i reuses one bone palette per instance through a rewound wingbeat",
  async (id) => {
    const original = await scene("knights/" + id);
    const skins = (model: Object3D) => {
      const palettes = new Set();
      model.traverse((p) => {
        if (p instanceof SkinnedMesh) palettes.add(p.skeleton);
      });
      expect(palettes.size).toBe(1);
      return [...palettes][0];
    };
    const a = cloneCompanyModel(original),
      b = cloneCompanyModel(original);
    expect(skins(a)).not.toBe(skins(b));
    expect(skins(a)).not.toBe(skins(original));
    const { rig } = motionRig(a, id);
    const drake = rig.drake!;
    expect(drake.rays).toHaveLength(14);
    for (const name of ["idle", "flap", "brake", "tuck", "roar"] as const)
      expect(drake[name]).toBeTypeOf("function");
    const sample = (p: number) => {
      const height = Math.sin(Math.PI * p) ** 2;
      animateRecruit(rig, 0, 0, height, 0, 0);
      perform(rig, id, p, 1, kit(id).at(-1));
      if (id === 16) flyover(rig, p, height);
      a.updateMatrixWorld(true);
      return drake.rays.map((n) => n.quaternion.clone());
    };
    const before = sample(0),
      stroke = sample(0.46);
    expect(stroke.every((q, i) => q.angleTo(before[i]) > 0.005)).toBe(true);
    sample(0.91);
    expect(sample(0.46)).toEqual(stroke);
    expect(sample(0)).toEqual(before);
    for (const ray of drake.rays)
      expect(b.getObjectByName(ray.name)!.quaternion.toArray()).toEqual(
        original.getObjectByName(ray.name)!.quaternion.toArray(),
      );
  },
);

test.each([16, 64])(
  "drake %i trails a gently bending tail in flight and curls it at rest",
  async (id) => {
    const root = await scene("knights/" + id);
    const { rig, bone } = motionRig(root, id);
    if (!rig.drake) throw Error("Missing articulated wing rig");
    const { links, claws, sails } = rig.drake;
    expect(links).toHaveLength(10);
    expect(claws).toHaveLength(id === 16 ? 2 : 0);
    expect(sails.length).toBeGreaterThanOrEqual(8);
    const second = drakeRig(copySkeleton(root));
    for (let i = 0; i < links.length; i++) {
      expect(links[i].name).toBe(i === 0 ? "Mantle" : "Caudal" + i);
      if (i > 0) expect(links[i].parent).toBe(links[i - 1]);
    }
    const world = (node: Object3D) => node.getWorldPosition(new Vector3());
    const sample = (p: number) => {
      const height = Math.sin(Math.PI * p) ** 2;
      animateRecruit(rig, 0, 0, height, 0, 0);
      perform(rig, id, p, 1, kit(id).at(-1));
      if (id === 16) flyover(rig, p, height);
      battleStance(rig, id, p);
      root.updateMatrixWorld(true);
      const widths = sails.map(({ weights, index }) => weights[index]);
      expect(widths.every((n) => n >= 0 && n <= 1)).toBe(true);
      expect(
        second.sails.every(({ weights, index }) => weights[index] === 0),
      ).toBe(true);
      expect(world(bone("ElbowL")).x).toBeGreaterThan(0.52);
      expect(world(bone("ElbowR")).x).toBeLessThan(-0.52);
      return {
        tip: world(links[9]),
        open: widths[0],
        feet: world(bone("KneeL")),
      };
    };
    const rest = sample(0);
    expect(rest.tip.z).toBeGreaterThan(1);
    expect(new Box3().setFromObject(root, true).min.y).toBeGreaterThan(-0.002);
    const tipHeights: number[] = [];
    for (let i = 1; i <= 99; i++) {
      const { tip, open } = sample(i / 100);
      expect(tip.toArray().every(Number.isFinite)).toBe(true);
      // Check the whole chain during sustained flight, in both axes.
      if (i >= 17 && i <= 83) {
        const base = world(links[0]);
        let previous = base;
        let length = 0;
        let bow = 0;
        for (const node of links.slice(1)) {
          const joint = world(node);
          length += joint.distanceTo(previous);
          expect(joint.z).toBeLessThan(previous.z - 0.1);
          const line = base
            .clone()
            .lerp(tip, (joint.z - base.z) / (tip.z - base.z));
          bow = Math.max(bow, line.distanceTo(joint));
          previous = joint;
        }
        expect((base.z - tip.z) / length).toBeGreaterThan(0.93);
        expect(bow).toBeGreaterThan(0.06);
        expect(bow).toBeLessThan(0.57);
        tipHeights.push(tip.y);
        expect(tip.z).toBeLessThan(-3);
      }
      if (i === 50) {
        expect(open).toBeGreaterThan(rest.open + 0.19);
        if (id === 16) {
          expect(tip.z).toBeLessThan(-3);
          expect(claws.every((part) => part.rotation.x > 0.9)).toBe(true);
        } else expect(tip.y).toBeGreaterThan(rest.tip.y + 0.24);
      }
    }
    expect(Math.max(...tipHeights) - Math.min(...tipHeights)).toBeGreaterThan(
      0.18,
    );
    const landed = sample(0);
    expect(landed.tip.distanceTo(rest.tip)).toBeLessThan(1e-6);
    expect(landed.feet.distanceTo(rest.feet)).toBeLessThan(1e-6);
    expect(landed.open).toBe(rest.open);
    expect(claws.every((part) => part.rotation.x === 0)).toBe(true);
  },
);

test("rare castings leave room for the armored finger and meet the two chain anchors", async () => {
  const { designs, castings } = await import("../src/gems");
  for (const key of designs) {
    const root = await scene("hoard/" + key);
    const ring = castings[key].slot === 7;
    let bore = Infinity,
      left = Infinity,
      right = Infinity;
    root.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const v = node.geometry.getAttribute("position");
      for (let i = 0; i < v.count; i++) {
        const x = v.getX(i),
          y = v.getY(i),
          z = v.getZ(i);
        bore = Math.min(bore, Math.hypot(x, z));
        left = Math.min(left, Math.hypot(x + 0.842, y - 1.378, z));
        right = Math.min(right, Math.hypot(x - 0.842, y - 1.378, z));
      }
    });
    if (ring) {
      expect(bore, key).toBeGreaterThan(0.67);
      expect(bore, key).toBeLessThan(0.71);
    } else expect(Math.max(left, right), key).toBeLessThan(0.065);
  }
});

function checkRangerDraw(
  root: Object3D,
  clips: Object3D["animations"],
  id = 1,
) {
  const { rig: base, bone } = motionRig(root, id);
  const rig = { ...base, ...rangerMotion(root, clips) };
  const scale = proportions(id).body;
  const shot = archery(rig, true)!;
  expect(shot).toBeDefined();
  const feet = footwork(rig, id)!;
  const target = new Vector3(3.5, 0, -1);
  root.position.set(-1.5, 0, -1);
  root.rotation.y = Math.PI / 2;
  const shortDraw = scale < 1;
  const fittedDraw = [19, 24, 27, 30, 34, 39, 43, 47, 50].includes(id);
  const sample = (
    p: number,
    fire = true,
    skill?: ReturnType<typeof kit>[number],
  ) => {
    animateRecruit(rig, 2, 0, 0, 0, 0);
    perform(
      rig,
      id,
      p,
      skill && !skill.effect ? (skill.cooldown ? 0.64 : 0.42) : 1,
      skill,
    );
    battleStance(rig, id, p, 0, 0, 2);
    feet(0, 0, p, 0);
    shot.pose(p, fire ? target : undefined);
    root.updateMatrixWorld(true);
    const soles = rig.legs.map(
      ({ knee }) => new Box3().setFromObject(knee, true).min.y,
    );
    if (fittedDraw && fire && p === release) {
      // The torso should stay over the feet even when a skill adds a sidestep.
      const lean = rig.head
        .getWorldPosition(new Vector3())
        .sub(rig.body.getWorldPosition(new Vector3()))
        .normalize();
      expect(lean.y, skill?.name).toBeGreaterThan(Math.cos(Math.PI / 8));
      for (const { knee } of rig.legs)
        expect(
          Math.abs(knee.getWorldDirection(new Vector3()).y),
          skill?.name,
        ).toBeLessThan(Math.sin(Math.PI / 12));
      const nock = shot.arrow.getWorldPosition(new Vector3());
      expect(
        nock.distanceTo(bone("Head").getWorldPosition(new Vector3())),
      ).toBeLessThan(shortDraw ? 0.21 * proportions(id).head : 0.23 * scale);
      expect(
        nock.distanceTo(bone("GripR").getWorldPosition(new Vector3())),
      ).toBeLessThan(0.06 * scale);
    }
    // Vaults leave the ground after release and land by 72%.
    for (const y of soles) {
      if ((id === 4 || id === 17 || id === 39) && p > 0.267 && p < 0.717) {
        expect(y).toBeGreaterThan(-0.008);
        expect(y).toBeLessThan((id === 4 ? 0.15 : 0.32) * scale);
        if (p === 0.47)
          expect(y).toBeGreaterThan((id === 4 ? 0.12 : 0.29) * scale);
      } else expect(Math.abs(y)).toBeLessThan(0.008);
    }
  };
  if (fittedDraw)
    for (const skill of kit(id)) {
      sample(release, true, skill);
      sample(impact, true, skill);
      sample(0.73, true, skill);
    }
  for (const p of [0, 0.28, 0.47, 0.55, 0.72, 1]) sample(p);
  const top = root.getObjectByName("UpperString")!;
  const rest = top.position.clone();
  const lengths = ["LowerString", "UpperString"].map(
    (n) => root.getObjectByName(n)!.scale.y,
  );
  // Check the whole draw past the braids, including the last frame before release.
  const points =
    shortDraw && fittedDraw
      ? [
          ...Array.from(
            { length: Math.round(release * 100) - 10 },
            (_, i) => (10 + i) / 100,
          ),
          release,
        ]
      : [0.1, 0.16, release];
  for (const p of points) {
    sample(p);
    // A boot can touch the floor yet balance on its toe. Keep the lead
    // foot near level when the bowstring is under full tension.
    if (p === release)
      expect(
        Math.abs(bone("KneeL").getWorldDirection(new Vector3()).y),
      ).toBeLessThan(Math.sin(Math.PI / 12));
    const nock = shot.arrow.getWorldPosition(new Vector3());
    for (const name of ["LowerString", "UpperString"]) {
      const string = root.getObjectByName(name)!;
      expect(string.scale.y).toBeCloseTo(
        lengths[name === "LowerString" ? 0 : 1],
        5,
      );
      expect(
        string.localToWorld(new Vector3(0, -0.5, 0)).distanceTo(nock),
      ).toBeLessThan(0.0001);
    }
    const grip = bone("GripR").getWorldPosition(new Vector3());
    expect(grip.distanceTo(nock), names[id] + " draw " + p).toBeLessThan(
      0.06 * scale,
    );
    const bow = bone("GripL").getWorldPosition(new Vector3());
    if ([4, 9, 17, 19, 24, 27, 30, 34, 39, 43, 47, 50, 56].includes(id))
      for (const name of ["LowerString", "UpperString"]) {
        const string = root.getObjectByName(name)!;
        const toTip = string.localToWorld(new Vector3(0, 0.5, 0)).sub(nock);
        const ray = new Raycaster(
          nock,
          toTip.clone().normalize(),
          0,
          toTip.length(),
        );
        expect(
          ray.intersectObject(bone("Head"), true).map((hit) => hit.object.name),
          names[id] + " " + name + " " + p,
        ).toEqual([]);
      }
    expect(nock.y - bow.y).toBeCloseTo(0.098 * scale, 3);
    expect(nock.z - bow.z).toBeCloseTo(0.044 * scale, 3);
    const line = new Raycaster(
      nock,
      shot.arrowTip.clone().sub(nock).normalize(),
      0.05 * scale,
      0.82 * scale,
    );
    const hits = line
      .intersectObject(bone("GripL"), true)
      .filter(
        (hit) => hit.object.visible && !hit.object.name.endsWith("String"),
      );
    expect(hits.map((hit) => hit.object.name)).toEqual([]);
    expect(shot.arrowTip.x).toBeGreaterThan(bow.x);
    expect(shot.arrowTip.distanceTo(nock)).toBeCloseTo(0.828 * scale, 4);
    if (p === release) expect(bow.x - nock.x).toBeCloseTo(0.484 * scale, 3);
  }
  expect(top.position.distanceTo(rest)).toBeGreaterThan(0.14 * scale);
  const full = shot.arrowTip.clone();
  sample(release + 0.08);
  expect(shot.arrowTip.x).toBeGreaterThan(full.x);
  sample(impact - 1e-6);
  expect(shot.arrowTip.distanceTo(target.clone().setY(1.32))).toBeLessThan(
    0.001,
  );
  sample(impact);
  expect(shot.arrow.visible).toBe(false);
  sample(release);
  expect(shot.arrowTip.distanceTo(full)).toBeLessThan(0.00001);
  const targets = [0, 1, 2, 1, 0];
  const homes = [target, new Vector3(3.2, 0, 1), new Vector3(2.6, 0, -1.7)];
  sample(impact - 1e-6);
  shot.pose(impact - 1e-6, target, targets, homes);
  const shafts = root.children.filter((c) => c.name === "RowanArrow");
  expect(shafts).toHaveLength(5);
  for (const [i, s] of shafts.entries()) {
    expect(s.visible).toBe(true);
    const point = s.localToWorld(new Vector3(0, 0, 0.828));
    expect(point.distanceTo(homes[targets[i]].clone().setY(1.32))).toBeLessThan(
      0.001,
    );
  }
  sample(0.17, false);
  expect(shafts.every((s) => !s.visible)).toBe(true);
  expect(shot.arrow.visible).toBe(false);
  expect(top.position.distanceTo(rest)).toBeLessThan(0.00001);
  return shot;
}

for (const id of [1, 4, 9, 12, 17, 19, 24, 27, 30, 34, 39, 43, 47, 50, 56])
  test(
    names[id] +
      " releases from the nock and resets without deforming another bow",
    async () => {
      const model = await scene("knights/" + id);
      const copy = copySkeleton(model);
      const other = copySkeleton(model);
      expect(model.animations.map((c) => c.name)).toEqual(
        expect.arrayContaining([
          "RangerDraw",
          "RangerRelease",
          "RangerMarch",
          "RangerGuard",
        ]),
      );
      expect(
        (copy.getObjectByName("MailSleeves") as SkinnedMesh).skeleton.bones,
      ).toHaveLength(14);
      const bow = checkRangerDraw(copy, model.animations, id);
      expect(other.getObjectByName("UpperString")).toBeUndefined();
      expect(other.getObjectByName("GripLIvory")!.visible).toBe(true);
      expect((copy.getObjectByName("GripLLeather") as Mesh).geometry).not.toBe(
        (other.getObjectByName("GripLLeather") as Mesh).geometry,
      );
      bow.detach();
      expect(copy.getObjectByName("UpperString")).toBeUndefined();
      expect(copy.getObjectByName("RowanArrow")).toBeUndefined();
      expect((copy.getObjectByName("GripLLeather") as Mesh).geometry).toBe(
        (other.getObjectByName("GripLLeather") as Mesh).geometry,
      );
    },
  );

test("all 30 heirlooms load distinct meshes and follow their wearer's sockets", async () => {
  const { makeTreasure } = await import("../src/game");
  const { heirlooms, heirloomFor, modelFor } =
    await import("../src/kingdom/heirlooms");
  const { prepareWearables, wearable } = await import("../src/arena/wearables");
  const { dress, previewEquipment } = await import("../src/arena/equipment");
  // Exercise the real glTF decoder, substituting a local file for the HTTP request.
  const loader = vi
    .spyOn(GLTFLoader.prototype, "loadAsync")
    .mockImplementation(async (path) => {
      const bytes = await readFile(
        new URL("../public" + path, import.meta.url),
      );
      return new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "");
    });
  const signatures = new Set<string>();
  const bodies = new Map<number, Awaited<ReturnType<typeof scene>>>();
  try {
    for (const [i, [regalia, base]] of heirlooms.entries()) {
      const gear = makeTreasure(base, 4);
      expect(heirloomFor(gear)).toBeUndefined();
      gear.regalia = regalia;
      const key = modelFor(i);
      expect(heirloomFor(gear)).toBe(key);
      await prepareWearables([gear, gear]);
      const source = wearable(key)!;
      expect(source, regalia).toBeDefined();
      const bounds = new Box3()
        .setFromObject(source, true)
        .getSize(new Vector3());
      expect(Math.min(...bounds.toArray()), regalia).toBeGreaterThan(0.03);
      signatures.add(
        bounds
          .toArray()
          .map((n) => n.toFixed(5))
          .join("/"),
      );
      const holders = gear.weapon
        ? heroes.filter((id) => weaponFor(id) === gear.weapon)
        : [1, 11, 29, 42, 48];
      expect(holders.length).toBeGreaterThan(0);
      for (const id of holders) {
        if (!bodies.has(id)) bodies.set(id, await scene("knights/" + id));
        const root = copySkeleton(bodies.get(id)!);
        root.traverse((o) => {
          if (o.userData.rigJoint) o.name = o.userData.rigJoint;
        });
        const { rig, bone } = motionRig(root, id);
        if (gear.weapon === "axe")
          Object.assign(rig, axeMotion(root, bodies.get(id)!.animations));
        if (gear.weapon === "clericStaff") {
          const preview = copySkeleton(root);
          const glow = new Bone();
          glow.name = "StaffGlow";
          glow.position.set(...staffJewel(id));
          preview.getObjectByName("GripL")!.add(glow);
          const show = previewEquipment(preview, id, [gear]);
          const mount = preview.getObjectByName(regalia)!;
          for (const equipped of [true, false, true]) {
            show(equipped);
            const expected = equipped
              ? new Vector3(0, mount.userData.staffFocus, 0).applyMatrix4(
                  mount.matrix,
                )
              : new Vector3(...staffJewel(id));
            expect(glow.position.distanceTo(expected)).toBeLessThan(1e-6);
          }
        }
        if (
          gear.weapon === "bow" &&
          [9, 19, 24, 27, 30, 34, 39, 43, 47].includes(id)
        ) {
          const preview = copySkeleton(root);
          const show = previewEquipment(preview, id, [gear]);
          for (const equipped of [true, false, true]) {
            show(equipped);
            const shot = checkRangerDraw(
              preview,
              bodies.get(id)!.animations,
              id,
            );
            shot.pose(release, new Vector3(3.5, 0, -1));
            expect(shot.arrow.visible).toBe(true);
            shot.detach();
            expect(preview.getObjectByName("LowerString")).toBeUndefined();
            expect(preview.getObjectByName("RowanArrow")).toBeUndefined();
          }
        }
        dress(
          root,
          id,
          gear.slot === 7 ? [gear, { ...gear, slot: 8 }] : [gear],
        );
        if (gear.weapon === "clericStaff")
          checkStaffCast(
            copySkeleton(root),
            bodies.get(id)!.animations,
            regalia === "The First Spring" ? 0.615 : 0.55,
            id,
          );
        if (
          gear.weapon === "bow" &&
          [1, 4, 9, 17, 19, 24, 27, 30, 34, 39, 43, 47].includes(id)
        )
          checkRangerDraw(copySkeleton(root), bodies.get(id)!.animations, id);
        const label = regalia + " on " + names[id];
        const node = root.getObjectByName(
          gear.weapon ? regalia : "Jewel" + gear.slot,
        )!;
        expect(node, label).toBeDefined();
        if (!gear.weapon) {
          expect(node.userData.model).toBe(key);
          if (gear.slot === 7) {
            const left = root.getObjectByName("Jewel8")!;
            expect(left.userData.model).toBe(key);
            expect(bone("GripL").getObjectByName("Jewel8")?.uuid).toBe(
              left.uuid,
            );
            expect(bone("GripR").getObjectByName("Jewel7")?.uuid).toBe(
              node.uuid,
            );
          }
        }
        const grip = bone(
          gear.weapon === "bow" || gear.weapon === "clericStaff"
            ? "GripL"
            : "GripR",
        );
        if (gear.weapon) expect(node.parent?.uuid, label).toBe(grip.uuid);
        root.updateMatrixWorld(true);
        expect(
          new Box3().setFromObject(node, true).min.y,
          label,
        ).toBeGreaterThan(-0.035);
        for (const p of [0, 0.53, 1]) {
          animateRecruit(rig, 1, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
          perform(rig, id, p);
          battleStance(rig, id, p);
          root.updateMatrixWorld(true);
          const origin = node.getWorldPosition(new Vector3());
          expect(origin.toArray().every(Number.isFinite), label).toBe(true);
          if (gear.weapon) {
            expect(
              origin.distanceTo(grip.getWorldPosition(new Vector3())),
              label,
            ).toBeLessThan(1e-5);
            if (gear.weapon === "axe" && p === 0.53) {
              const edge = node
                .localToWorld(new Vector3(1, 0, 0))
                .sub(origin)
                .normalize();
              expect(edge.y, label).toBeLessThan(-0.94);
            }
          }
        }
        expect(source.parent).toBeNull();
      }
    }
    expect(signatures.size).toBe(30);
    expect(loader).toHaveBeenCalledTimes(30);
  } finally {
    loader.mockRestore();
  }
}, 20000);

test("Ashes uses its own enamel mask, heartfire and chain on the wearer", async () => {
  const { mountJewelry } = await import("../src/arena/jewelry");
  const { makeTreasure } = await import("../src/game");
  const relic = await scene("hoard/ashes");
  const size = new Box3().setFromObject(relic).getSize(new Vector3());
  expect(size.x).toBeGreaterThan(1.5);
  expect(size.y).toBeGreaterThan(2.2);
  expect(size.z).toBeLessThan(0.8);
  for (const id of [0, 1, 17, 36, 48]) {
    const root = await scene("knights/" + id);
    root.traverse((o) => {
      if (o.userData.rigJoint) o.name = o.userData.rigJoint;
    });
    mountJewelry(root, id, [makeTreasure("ashes", 4)], (key) =>
      key === "ashes" ? relic : undefined,
    );
    const jewel = root.getObjectByName("Jewel9")!;
    expect(jewel.userData.model).toBe("ashes");
    expect(["Head", "Spine"]).toContain(jewel.parent?.name);
    const materials = new Set<string>();
    jewel.traverse((o) => {
      if (o instanceof Mesh) materials.add(o.material.name);
    });
    expect(materials.has("Blue-black enamel")).toBe(true);
    expect(materials.has("Heartfire 2")).toBe(true);
    expect(materials.has("Honey gold")).toBe(true);
  }
});

test("Aldric's tailoring follows his body and cape bones independently per recruit", async () => {
  const source = await scene("knights/0");
  const model = copySkeleton(source);
  const a = model.getObjectByName("HipsCloth") as SkinnedMesh;
  expect(a).toBeInstanceOf(SkinnedMesh);
  expect(a.skeleton.bones).toHaveLength(14);
  for (const bone of a.skeleton.bones) {
    expect(bone).toBeInstanceOf(Bone);
    expect(bone.userData.rigJoint).toBe(bone.name);
    expect(bone).toBe(model.getObjectByName(bone.name));
    expect(bone).not.toBe(source.getObjectByName(bone.name));
  }
  for (const [name, anchor] of [
    ["HipsCloth", "ThighL"],
    ["HipsBrass", "ThighL"],
    ["ThighRCloth", "KneeR"],
    ["MailSleeves", "ElbowL"],
    ["MantleBrocadeAldric", "BrocadeLink3"],
    ["MantleBrass", "BrocadeLink3"],
  ]) {
    const panel = model.getObjectByName(name) as SkinnedMesh;
    const joint = model.getObjectByName(anchor)!;
    expect(panel).toBeInstanceOf(SkinnedMesh);
    const rest = joint.quaternion.clone();
    const sample = () => {
      model.updateMatrixWorld(true);
      const positions = panel.geometry.attributes.position;
      return Array.from({ length: positions.count }, (_, i) =>
        panel.getVertexPosition(i, new Vector3()),
      );
    };
    const before = sample();
    joint.rotateX(0.5);
    const after = sample();
    const shifts = after.map((v, i) => v.distanceTo(before[i]));
    expect(Math.max(...shifts), name).toBeGreaterThan(0.001);
    expect(Math.min(...shifts), name).toBeLessThan(0.0001);
    joint.quaternion.copy(rest);
  }
});

for (const id of [0, 8, 14, 20, 23, 28, 29, 35, 37, 42, 45, 51, 52, 58, 59])
  test(
    names[id] +
      " reaches the same grounded contact from a normal or accelerated swing",
    async () => {
      const model = await scene("knights/" + id);
      const { rig: base, bone } = motionRig(model, id);
      const rig = { ...base, ...shieldMotion(model, model.animations) };
      const feet = footwork(rig, id)!;
      expect(model.animations).toHaveLength(8);
      expect(contactPhase(impact)).toBeCloseTo(0.5);
      for (const clip of [
        rig.guardClip,
        rig.braceClip,
        rig.recoverClip,
        rig.marchClip,
        rig.strikeClip,
      ])
        expect(clip).toBeTypeOf("function");
      const sample = (
        p: number,
        run: number,
        distance: number,
        block = false,
        skill?: ReturnType<typeof kit>[number],
      ) => {
        animateRecruit(
          rig,
          2,
          run,
          p === impact && !block ? 1 : 0,
          0,
          0,
          stridePhase(rig, id, distance),
        );
        if (!block) {
          perform(
            rig,
            id,
            p,
            !skill || skill.effect ? 1 : skill.cooldown ? 0.64 : 0.42,
            skill,
          );
          if (skill?.taunt && p === impact) {
            rig.arms[1].arm.rotation.x -= 0.83;
            rig.arms[1].hand.rotation.x += 0.83;
          }
        }
        if (!block && p === impact) rig.body.rotation.y -= 0.81;
        battleStance(rig, id, block ? 0 : p, run, 0, 2);
        if (block) receiveBlow(rig, id, p, true, 0.8, 1, 0);
        feet(distance, run, p, 0);
        model.updateMatrixWorld(true);
        const box = new Box3();
        for (const leg of rig.legs) box.expandByObject(leg.knee, true);
        expect(Math.abs(box.min.y)).toBeLessThan(0.012);
        const blade = bone("GripR");
        const hand = blade.getWorldPosition(new Vector3());
        const reach = blade.localToWorld(new Vector3(0, -1.15, 0)).sub(hand);
        if ([14, 42, 45, 58, 59].includes(id) && p === impact) {
          const shield = bone("GripL").children.find(
            (m) => m instanceof Mesh && m.material.name === "Plate",
          )!;
          if (block) {
            // Incoming strikes from the throat to the lower ribs must hit the shield first.
            const neck = rig.head.getWorldPosition(new Vector3());
            const offsets = [42, 45, 59].includes(id) ? [-0.08, 0, 0.08] : [0];
            for (const dx of offsets)
              for (const drop of [0, 0.12, 0.24, 0.36, 0.48]) {
                const ray = new Raycaster(
                  new Vector3(neck.x + dx, neck.y - drop, 3),
                  new Vector3(0, 0, -1),
                  0,
                  3 - neck.z,
                );
                expect(ray.intersectObject(shield).length).toBeGreaterThan(0);
              }
          } else {
            const ray = new Raycaster(
              hand,
              reach.clone().normalize(),
              0,
              reach.length(),
            );
            expect(ray.intersectObject(shield)).toHaveLength(0);
          }
        }
        return reach;
      };
      sample(0, 1, 0.29);
      sample(0.25, 0, 0);
      const strike = sample(impact, 0, 0);
      expect(strike.z).toBeGreaterThan(0.86);
      if (id === 8 || realmUnit(id))
        for (const skill of kit(id)) {
          const reach = sample(impact, 0, 0, false, skill);
          expect(reach.z, skill.name).toBeGreaterThan(0.86);
        }
      sample(0.76, 0, 0);
      sample(impact, 0, 0, true);
      sample(0, 0, 0);
      // Skip the intervening poses as a fast replay can do.
      expect(sample(impact, 0, 0).distanceTo(strike)).toBeLessThan(1e-6);
    },
  );

test("Osric drives the face of his right-hand shield forward on contact", async () => {
  const model = await scene("knights/5");
  const { rig: base, bone } = motionRig(model, 5);
  const rig = { ...base, ...shieldMotion(model, model.animations) };
  expect(model.animations).toHaveLength(8);
  const feet = footwork(rig, 5)!;
  const grip = bone("GripR");
  const sample = (p: number, skill: ReturnType<typeof kit>[number]) => {
    animateRecruit(rig, 2, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
    perform(rig, 5, p, 1, skill);
    battleStance(rig, 5, p, 0, 0, 2);
    feet(0, 0, p, 0);
    model.updateMatrixWorld(true);
    for (const { knee } of rig.legs)
      expect(Math.abs(new Box3().setFromObject(knee, true).min.y)).toBeLessThan(
        0.012,
      );
    const center = grip.getWorldPosition(new Vector3());
    if (p === impact) {
      expect(grip.getWorldDirection(new Vector3()).z).toBeGreaterThan(0.85);
      expect(center.z).toBeGreaterThan(
        bone("GripL").getWorldPosition(new Vector3()).z,
      );
    }
    return center;
  };
  for (const skill of kit(5)) {
    const load = sample(0.26, skill);
    const bash = sample(impact, skill);
    expect(bash.z - load.z).toBeGreaterThan(0.35);
    sample(0.76, skill);
    sample(0.1, skill);
    expect(sample(impact, skill).distanceTo(bash)).toBeLessThan(1e-6);
  }
});

test("Aldric blends cloth and combat poses without moving a duplicate or its grips", async () => {
  const source = await scene("knights/0");
  const a = copySkeleton(source),
    b = copySkeleton(source);
  const bone = "BrocadeLink3",
    hand = a.getObjectByName("GripR")!;
  const tip = a.getObjectByName(bone)!,
    other = b.getObjectByName(bone)!;
  const rest = other.quaternion.clone(),
    grip = hand.position.clone();
  const cloth = mantleMotion(a, source.animations)!;
  cloth(0.3, 1, 0, 0);
  expect(tip.quaternion.angleTo(rest)).toBeGreaterThan(0.01);
  const run = tip.quaternion.clone();
  cloth(0.3, 0, 1, 0);
  expect(tip.quaternion.angleTo(run)).toBeGreaterThan(0.01);
  cloth(0.3, 1, 0, 0);
  expect(tip.quaternion.angleTo(run)).toBeLessThan(0.001);
  cloth(0.3, 0, 0, 1);
  expect(tip.quaternion.angleTo(rest)).toBeLessThan(0.001);
  expect(other.quaternion.angleTo(rest)).toBeLessThan(0.001);
  for (const name of ["ShieldMarch", "ShieldStrike"]) {
    const elbow = a.getObjectByName("ElbowR")!,
      pose = posture(a, source.animations, name)!;
    elbow.quaternion.identity();
    pose(0.25, 1);
    expect(elbow.quaternion.angleTo(rest)).toBeGreaterThan(0.08);
    const full = elbow.quaternion.angleTo(rest);
    elbow.quaternion.identity();
    pose(0.25, 0.5);
    expect(elbow.quaternion.angleTo(rest)).toBeCloseTo(full / 2, 3);
    expect(hand.position.equals(grip)).toBe(true);
  }
});

for (const id of [2, 7, 13, 22, 25, 31, 33, 40, 44, 48, 55])
  test(
    names[id] + " plants both boots and clears the wrist through the axe swing",
    async () => {
      const model = await scene("knights/" + id);
      const { rig: base, bone } = motionRig(model, id);
      const rig = { ...base, ...axeMotion(model, model.animations) };
      const feet = footwork(rig, id)!;
      expect(model.animations).toHaveLength(7);
      for (const clip of [
        rig.marchClip,
        rig.guardClip,
        rig.chopClip,
        rig.recoverClip,
      ])
        expect(clip).toBeTypeOf("function");
      const grip = bone("GripR");
      const sample = (p: number, skill?: ReturnType<typeof kit>[number]) => {
        animateRecruit(rig, id, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
        perform(
          rig,
          id,
          p,
          skill?.effect ? 1 : skill?.cooldown ? 0.64 : 0.42,
          skill,
        );
        battleStance(rig, id, p, 0, 0, 2);
        feet(0, 0, p, 0);
        model.updateMatrixWorld(true);
        const center = grip.getWorldPosition(new Vector3());
        const shaft = grip
          .localToWorld(
            id === 13
              ? new Vector3(0.32, -0.94, 0)
              : id === 44
                ? new Vector3(0.93 * 1.07, -0.36 * proportions(id).body, 0)
                : id !== 2
                  ? new Vector3(0, -1, 0)
                  : new Vector3(0.93, -0.36, 0),
          )
          .sub(center)
          .normalize();
        const forearm = center
          .clone()
          .sub(bone("ElbowR").getWorldPosition(new Vector3()));
        const boots = rig.legs.map(
          (leg) => new Box3().setFromObject(leg.knee, true).min.y,
        );
        const angle = shaft.angleTo(forearm);
        const dwarf = realmUnit(id)?.race === "Dwarf";
        const length = dwarf ? 68 * 0.00265 * proportions(id).body : 0.19;
        const pommel = center.clone().addScaledVector(shaft, -length);
        expect(
          pommel.distanceTo(bone("Head").getWorldPosition(new Vector3())),
          skill?.name + " pommel " + p,
        ).toBeGreaterThan(0.27);
        expect(angle, skill?.name + " at " + p).toBeGreaterThan(0.84);
        for (const sole of boots) expect(Math.abs(sole)).toBeLessThan(0.012);
        return { center, shaft };
      };
      const hit = sample(impact);
      expect(hit.shaft.z).toBeGreaterThan(0.94);
      const height = proportions(id).body;
      expect(hit.center.z).toBeGreaterThan(0.65 * height);
      const windup = sample(0.32).center;
      // The Raider draws out around the fur collar. Gareth chops overhead.
      if (id === 13) {
        expect(hit.center.x - windup.x).toBeGreaterThan(0.45);
        expect(windup.y).toBeGreaterThan(hit.center.y + 0.17);
      } else expect(windup.y).toBeGreaterThan(hit.center.y + 0.26 * height);
      expect(sample(0.67).center.y).toBeLessThan(hit.center.y - 0.4 * height);
      for (const skill of kit(id)) {
        let last: Vector3 | undefined;
        for (let i = 0; i <= 100; i++) {
          const { shaft } = sample(i / 100, skill);
          if (last && realmUnit(id))
            expect(shaft.angleTo(last), skill.name + " " + i).toBeLessThan(
              0.27,
            );
          last = shaft;
        }
      }
      sample(0.11);
      sample(0.37);
      expect(sample(impact).center.distanceTo(hit.center)).toBeLessThan(1e-5);
    },
  );

function checkStaffCast(
  root: Object3D,
  clips: Object3D["animations"],
  focus?: number,
  id = 3,
) {
  const height = proportions(id).body;
  const cuts = new Map([
    [21, 41],
    [26, 50],
    [32, 47],
    [36, 55],
    [41, 40],
    [46, 31],
    [57, 48],
    [49, 55],
    [53, 44],
  ]);
  const { rig: base, bone } = motionRig(root, id);
  const rig = { ...base, ...clericMotion(root, clips) };
  const feet = footwork(rig, id)!;
  const grip = bone("GripL");
  const source = staffSource(rig)!;
  expect(source).toBeTypeOf("function");
  const cast = (p: number, index: number, move = 0) => {
    animateRecruit(rig, 2, move, Math.sin(p * Math.PI) ** 2, 0, 0);
    perform(rig, id, p, 1, kit(id)[index]);
    battleStance(rig, id, p, move, 0, 2);
    feet(0.24, move, p, 0);
    root.updateMatrixWorld(true);
    const jewel = source().clone();
    const center = grip.getWorldPosition(new Vector3());
    const bottom = grip.localToWorld(
      new Vector3(
        0,
        id === 18
          ? -1.31704
          : id >= 19
            ? (([26, 36, 46, 57].includes(id) ? 329 : 334) - 836) *
              0.00265 *
              height
            : -1.30379,
        0,
      ),
    );
    const sole = rig.legs.map(
      (l) => new Box3().setFromObject(l.knee, true).min.y,
    );
    expect(bottom.y, names[id] + " floor " + p + " " + index).toBeGreaterThan(
      0,
    );
    if (!move) {
      const rise =
        id === 11 && p > 0.08 && p < 0.92
          ? 0.46 * Math.sin((Math.PI * (p - 0.08)) / 0.84) ** 2
          : 0;
      for (const height of sole)
        expect(Math.abs(height - rise)).toBeLessThan(0.012);
    }
    if (focus) {
      const mount = grip.children.find((n) => n.userData.staffFocus)!;
      expect(mount.worldToLocal(jewel.clone()).y).toBeCloseTo(focus);
    } else if (id >= 19) {
      // The highest crystal vertex sits one half-length above the spell origin.
      const crystal = grip.getObjectByName("GripLCrystal" + names[id]) as Mesh;
      const geometry = crystal.geometry;
      geometry.computeBoundingBox();
      const cut = cuts.get(id)!;
      expect(
        grip
          .worldToLocal(jewel.clone())
          .distanceTo(
            new Vector3(
              0,
              geometry.boundingBox!.max.y - cut * 0.00265 * height,
              0,
            ),
          ),
      ).toBeLessThan(1e-5);
    } else
      expect(
        grip
          .worldToLocal(jewel.clone())
          .distanceTo(
            id === 6
              ? new Vector3(0, 0.61215, 0.00795)
              : id === 11
                ? new Vector3(0, 0.61215, 0.02385)
                : id === 18
                  ? new Vector3(0, 0.5989, 0)
                  : new Vector3(0, 0.4134, 0.08745),
          ),
      ).toBeLessThan(1e-5);
    return {
      jewel,
      center,
      free: bone("GripR").getWorldPosition(new Vector3()),
    };
  };
  for (let i = 0; i < kit(id).length; i++) {
    for (let j = 0; j <= 100; j += focus ? 10 : 1) cast(j / 100, i);
    cast(release, i);
  }
  const shot = cast(release, 0);
  const heal = cast(release, 1);

  expect(shot.jewel.z).toBeGreaterThan(0.9 * height);
  expect(heal.jewel.y).toBeGreaterThan(shot.jewel.y + 0.55 * height);
  for (const [i, skill] of kit(id).entries()) {
    if (!skill.healing) continue;
    const gesture = cast(impact, i);
    const spread = gesture.free.distanceTo(gesture.center);
    if (skill.group) expect(spread).toBeGreaterThan(1.15 * height);
    else expect(spread).toBeGreaterThan(0.45);
  }
  cast(0, 0, 1);
  expect(cast(release, 0).jewel.distanceTo(shot.jewel)).toBeLessThan(1e-5);
}

for (const id of [6, 11, 18, 21, 26, 32, 36, 41, 46, 49, 53, 57]) {
  test(
    names[id] + " keeps the release on the staff and lands on both feet",
    async () => {
      const model = await scene("knights/" + id);
      expect(model.animations).toHaveLength(8);
      checkStaffCast(model, model.animations, undefined, id);
    },
  );
}

test("Elara raises the staff for healing and points it at the enemy for Light bolt", async () => {
  const model = await scene("knights/3");
  expect(model.animations).toHaveLength(8);
  expect(castPhase(release)).toBeCloseTo(0.25);
  expect(castPhase(impact)).toBeCloseTo(0.5);
  expect(staffFlight(release)).toBe(0);
  expect(staffFlight(impact)).toBe(1);
  checkStaffCast(model, model.animations);
});

for (const id of [10, 15, 38, 54])
  test(
    names[id] + " keeps both hands on the axe and strikes edge down",
    async () => {
      const model = await scene("knights/" + id);
      const { rig: base, bone } = motionRig(model, id);
      const rig = {
        ...base,
        ...axeMotion(model, model.animations),
        cloth: mantleMotion(model, model.animations),
      };
      const plant = footwork(rig, id)!;
      expect(model.animations).toHaveLength(8);
      for (const clip of [
        rig.guardClip,
        rig.marchClip,
        rig.chopClip,
        rig.cleaveClip,
        rig.recoverClip,
        rig.cloth,
      ])
        expect(clip).toBeTypeOf("function");
      const grip = bone("GripR");
      const sample = (p: number, skill: ReturnType<typeof kit>[number]) => {
        animateRecruit(rig, 2, 0, Math.sin(p * Math.PI) ** 2, 0, 0);
        perform(
          rig,
          id,
          p,
          skill.effect ? 1 : skill.cooldown ? 0.64 : 0.42,
          skill,
        );
        battleStance(rig, id, p, 0, 0, 2);
        plant(0, 0, p, 0);
        model.updateMatrixWorld(true);
        const right = grip.getWorldPosition(new Vector3());
        const axis = grip
          .localToWorld(new Vector3(0, -1, 0))
          .sub(right)
          .normalize();
        const left = bone("GripL").getWorldPosition(new Vector3());
        const expected = right
          .clone()
          .addScaledVector(axis, 53 * 0.00265 * proportions(id).body);
        expect(left.distanceTo(expected), skill.name + " at " + p).toBeLessThan(
          0.0001,
        );
        if (p === impact) {
          expect(axis.z).toBeGreaterThan(0.94);
          expect(
            grip
              .localToWorld(new Vector3(-1, 0, 0))
              .sub(right)
              .normalize().y,
          ).toBeLessThan(-0.94);
        }
        for (const { knee } of rig.legs)
          expect(
            Math.abs(new Box3().setFromObject(knee, true).min.y),
          ).toBeLessThan(0.012);
        expect(new Box3().setFromObject(grip, true).min.y).toBeGreaterThan(0);
        return axis;
      };
      const [basic, heavy] = kit(id);
      const start = sample(0.31, basic);
      for (const skill of kit(id))
        for (const p of [
          0.03,
          0.18,
          0.27,
          0.31,
          0.38,
          0.45,
          impact,
          0.58,
          0.62,
          0.65,
          0.67,
          0.75,
          0.86,
          0.98,
        ])
          sample(p, skill);
      expect(sample(0.31, heavy).z).toBeLessThan(start.z - 0.03);
      expect(sample(0.31, basic).distanceTo(start)).toBeLessThan(0.00001);
    },
  );
