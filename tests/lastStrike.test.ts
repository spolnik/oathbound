import { test, expect } from "vitest";
import { groundContact, impact, synth } from "../src/battleAudio";
import { fallProgress } from "../src/arena/lastStrike";
import { mount, mountedUnits } from "../src/arena/mount";
import { Scene, Mesh, Box3 } from "three";
import { disposeScene } from "../src/arena/forge";

test("the first ground contact matches the landing sound and the pose settles", () => {
  expect(fallProgress(impact)).toBe(0);
  expect(fallProgress(groundContact)).toBe(1);
  expect(fallProgress(1)).toBe(1);
  for (let i = 0; i < 100; i++) {
    const amt = fallProgress((groundContact * i) / 100);
    expect(amt).toBeGreaterThanOrEqual(0);
    expect(amt).toBeLessThan(1);
  }
  const audio = synth("landing");
  expect(audio.every((x) => Number.isFinite(x) && Math.abs(x) <= 1)).toBe(true);
  expect(audio.reduce((a, x) => a + x * x, 0) / audio.length).toBeGreaterThan(
    0.001,
  );
});

test("mounted companies stay on the ground through a stride with finite geometry", () => {
  for (const rival of [true, false]) {
    const scene = new Scene(),
      model = mount(scene, rival, rival);
    for (const gait of [0, 0.62, 1]) {
      for (let j = 0; j < 12; j++) {
        model.pose(j / 12, gait, (j * Math.PI) / 6, 0);
        const box = new Box3().setFromObject(model.root, true);
        expect(box.min.y).toBeGreaterThan(-0.06);
        expect(box.min.y).toBeLessThan(0.05);
        expect(box.max.y).toBeGreaterThan(3.1);
        expect(box.max.y).toBeLessThan(3.93);
      }
    }
    let draws = 0;
    scene.traverse((m) => {
      if (m instanceof Mesh) draws++;
    });
    expect(draws).toBeLessThan(22);
    disposeScene(scene);
  }
});

test("Escorts share rigid meshes within a scene and pose their own joints and cloth", () => {
  const scene = new Scene();
  const create = mountedUnits(true);
  const leader = create(scene, false),
    wing = create(scene, false),
    enemy = create(scene, true);
  function meshes(unit: typeof wing) {
    const parts: Mesh[] = [];
    unit.root.traverse((n) => {
      if (n instanceof Mesh) parts.push(n);
    });
    return parts;
  }
  const first = meshes(leader),
    second = meshes(wing);
  const fabric = first.filter((m, i) => m.geometry !== second[i].geometry);
  expect(fabric).toHaveLength(2);
  expect(first[0].material).toBe(second[0].material);
  expect(first[0].geometry).not.toBe(meshes(enemy)[0].geometry);
  const pose = [0.2, 1, 1.4, 0.15] as const;
  leader.pose(...pose);
  wing.pose(...pose);
  function snapshot(unit: typeof wing) {
    unit.root.updateMatrixWorld(true);
    return meshes(unit).map((m) => [
      m.matrixWorld.toArray(),
      ...(m.geometry.type === "PlaneGeometry"
        ? [...m.geometry.attributes.position.array]
        : []),
    ]);
  }
  const still = snapshot(leader);
  expect(snapshot(wing)).toEqual(still);
  wing.pose(0.7, 0.5, 2.4, -0.14);
  expect(snapshot(wing)).not.toEqual(still);
  expect(snapshot(leader)).toEqual(still);
  let disposed = 0;
  first[0].geometry.addEventListener("dispose", () => disposed++);
  disposeScene(scene);
  expect(disposed).toBe(1);
});
