import * as T from "three";
import { expect, test } from "vitest";
import { landmarkVisibility } from "../src/kingdom/valleyVisibility";

test("Landmark batches keep offscreen casters, restore colors and upload only on visibility changes", () => {
  const group = new T.Group();
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    96,
  );
  group.add(mesh);
  for (let i = 0; i < 96; i++) {
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation((i % 3) * 20, 0, 0));
    mesh.setColorAt(
      i,
      new T.Color(i % 3 === 0 ? 0xff0000 : i % 3 === 1 ? 0x00ff00 : 0x0000ff),
    );
  }
  const camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 20);
  const sun = new T.DirectionalLight();
  sun.position.set(20, 10, 0);
  sun.target.position.set(20, 0, 0);
  const show = landmarkVisibility(group);
  const visit = (x: number) => {
    camera.position.set(x, 0, 8);
    camera.updateMatrixWorld();
    show(camera, sun);
  };
  const colors = () => {
    const result = new Set<number>(),
      c = new T.Color();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getColorAt(i, c);
      result.add(c.getHex());
    }
    return [...result].sort();
  };
  visit(0);
  expect(mesh.count).toBe(32);
  expect(colors()).toEqual([0xff0000]);
  const before = mesh.instanceMatrix.version;
  visit(1);
  expect(mesh.instanceMatrix.version).toBe(before);
  sun.castShadow = true;
  visit(0);
  expect(mesh.count).toBe(64);
  expect(colors()).toEqual([0xff0000, 0x00ff00].sort());
  sun.castShadow = false;
  visit(40);
  expect(colors()).toEqual([0x0000ff]);
  visit(80);
  expect(mesh.count).toBe(0);
  visit(0);
  expect(colors()).toEqual([0xff0000]);
});
