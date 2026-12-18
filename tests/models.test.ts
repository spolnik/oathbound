import { readFile } from "node:fs/promises";
import { expect, test } from "vitest";
import { Box3, Mesh, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { names } from "../src/game";

async function scene(path: string) {
  const bytes = await readFile(
    new URL("../public/" + path + ".glb", import.meta.url),
  );
  return (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, ""))
    .scene;
}

test("all combatants have finite rest poses at game scale", async () => {
  for (const id of names.keys()) {
    const model = await scene("knights/" + id);
    const box = new Box3().setFromObject(model);
    expect(Math.abs(box.min.y)).toBeLessThan(0.05);
    expect(box.max.y).toBeGreaterThan(1.95);
    expect(box.max.y).toBeLessThan(2.4);
    const joints = new Set<string>();
    model.traverse((o) => {
      if (o.userData.rigJoint) joints.add(o.userData.rigJoint);
      if (
        o instanceof Mesh &&
        (o.material.name.startsWith("Wyrm") ||
          ["Plate", "Portrait", "Cloth", "Visage", "Hair", "Mantling"].includes(
            o.material.name,
          ))
      ) {
        expect(o.geometry.attributes.uv.count).toBe(
          o.geometry.attributes.position.count,
        );
      }
    });
    expect(joints.size).toBe(15);
  }
});

test("Ashwing's breath follows the articulated lower jaw", async () => {
  const dragon = await scene("knights/16");
  const mouth = dragon.getObjectByName("GripR")!;
  expect(mouth.parent?.userData.rigJoint).toBe("GripL");
  expect(mouth.parent?.parent?.userData.rigJoint).toBe("Head");
  const start = mouth.getWorldPosition(mouth.position.clone());
  mouth.parent!.rotation.x = 0.26;
  expect(mouth.getWorldPosition(start.clone()).y).toBeLessThan(start.y - 0.08);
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
