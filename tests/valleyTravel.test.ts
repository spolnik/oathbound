import * as T from "three";
import { expect, test } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { valleyGround } from "../src/kingdom/valleyGround";
import { terrain } from "../src/kingdom/valleyArt";

function valley() {
  const w = newCampaign(3, "epic", false, "Briarleaf");
  const nav = navigation(w, 0);
  nav.allowed.fill(1);
  return { w, nav };
}

test("a fast crossing keeps every pick target and restores the exact nearest ground first", () => {
  const { w, nav } = valley();
  const v = valleyGround(w, nav);
  const scene = new T.Scene();
  const travel = terrain(scene, v);
  const stop = terrain(new T.Scene(), v);
  const x = 269,
    z = 98;
  travel.view(x, z, 17, true);
  stop.view(x, z, 17);
  const targets = travel.targets();
  const final = stop.targets();
  const drafts = targets.map((m) => m.geometry);
  expect(travel.pending()).toBeGreaterThan(5);
  expect(stop.pending()).toBe(0);
  expect(targets.length).toBe(final.length);
  const retired = new Set<T.BufferGeometry>();
  for (const draft of drafts)
    draft.addEventListener("dispose", () => retired.add(draft));
  const nearest = targets.findIndex(({ geometry }) => {
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    return box.min.x <= x && box.max.x > x && box.min.z <= z && box.max.z > z;
  });
  expect(nearest).toBeGreaterThanOrEqual(0);
  travel.refine(x, z);
  expect(retired.size).toBe(1);
  expect(retired.has(drafts[nearest])).toBe(true);
  for (let i = 1; i < targets.length && travel.pending(); i++) {
    const before = retired.size;
    travel.refine(x, z);
    expect(retired.size - before).toBeGreaterThan(0);
    expect(retired.size - before).toBeLessThanOrEqual(4);
  }
  expect(retired.size).toBe(targets.length);
  expect(travel.pending()).toBe(0);
  const restored = travel.targets();
  for (const [i, mesh] of restored.entries()) {
    expect(mesh === targets[i]).toBe(true);
    for (const attr of ["position", "normal", "uv", "color", "countryData"]) {
      const expected = final[i].geometry.getAttribute(attr).array;
      const actual = mesh.geometry.getAttribute(attr).array;
      expect(actual.length).toBe(expected.length);
      expect(actual.every((n, k) => n === expected[k])).toBe(true);
    }
  }
  travel.dispose();
  stop.dispose();
  expect(scene.children).toHaveLength(0);
});

test("reversing into unexplored land retires drafts without revealing or rebuilding them", () => {
  const { w, nav } = valley();
  nav.allowed.fill(0, 0, 36 * nav.board.cols);
  const scene = new T.Scene();
  const map = terrain(scene, valleyGround(w, nav));
  map.view(44, 98, 15, true);
  map.refine(44, 98);
  expect(map.pending()).toBeGreaterThan(0);
  const previous = map.targets();
  const retired = new Set<T.BufferGeometry>();
  for (const { geometry } of previous)
    geometry.addEventListener("dispose", () => retired.add(geometry));
  map.view(2, 1, 8, true);
  expect(retired.size).toBe(previous.length);
  expect(map.pending()).toBe(0);
  map.refine(2, 1);
  expect(map.targets()).toHaveLength(0);
  map.view(44, 98, 15, true);
  expect(map.pending()).toBeGreaterThan(0);
  map.dispose();
  expect(map.pending()).toBe(0);
  expect(scene.children).toHaveLength(0);
});

test("a wide flight restores four distant grids per draw and retires the last partial batch", () => {
  const { w, nav } = valley();
  const scene = new T.Scene();
  const map = terrain(scene, valleyGround(w, nav));
  map.view(44, 98, 52, true);
  const count = map.pending();
  expect(count).toBeGreaterThan(50);
  for (let left = count; left > 0; left -= 4) {
    map.refine(44, 98);
    expect(map.pending()).toBe(Math.max(0, left - 4));
  }
  expect(
    map.targets().every(({ geometry }) => {
      const { width, widthSegments } = geometry.parameters;
      return widthSegments === 4 * width;
    }),
  ).toBe(true);
  map.dispose();
  expect(scene.children).toHaveLength(0);
});
