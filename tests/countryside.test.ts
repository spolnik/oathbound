import * as T from "three";
import { expect, test } from "vitest";
import { countryside } from "../src/kingdom/countryside";
import { farmstead } from "../src/kingdom/farmstead";
import { valleyBatches } from "../src/kingdom/valleyBatches";
import { valleyGround, coordinate } from "../src/kingdom/valleyGround";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";

test("Settlement scenery stays off roads and unopened chests across detail changes", () => {
  const w = newCampaign(0, "epic", false, "Irongate", "story");
  const nav = navigation(w, 0),
    ground = valleyGround(w, nav);
  const { x, z } = coordinate(ground.b, home[0]);
  const snapshot = (detail: boolean) => {
    const features: string[] = [];
    const paint = countryside(
      ground,
      (kind, a, _, d) => {
        if (kind === "oak") return;
        features.push([kind, a, d].join("/"));
      },
      detail,
      false,
      false,
    );
    for (let j = z - 10; j < z + 10; j++)
      for (let i = x - 10; i < x + 10; i++) {
        const k = ground.cell(i, j);
        if (!ground.known(k)) continue;
        const count = features.length;
        paint(k, i, j, 1);
        if (
          ground.b.surface[k] === "road" ||
          ground.b.finds.has(ground.b.ids[k]) ||
          ground.places.has(ground.b.ids[k])
        )
          expect(features.length).toBe(count);
      }
    return features;
  };
  const before = snapshot(true);
  expect(before.length).toBeGreaterThan(20);
  expect(snapshot(false)).toEqual(before);
  expect(snapshot(true)).toEqual(before);
});

test("An undiscovered village leaves no crop border in explored ground", () => {
  const w = newCampaign(0, "epic", false, "Irongate", "story");
  const nav = navigation(w, 0);
  const [village] = [...nav.sites].find(([, s]) => s.kind === "V")!;
  const { x, z } = coordinate(nav.board, village);
  nav.allowed.fill(0);
  for (let j = z - 4; j <= z + 4; j++)
    for (let i = x - 4; i <= x + 4; i++)
      if (i !== x || j !== z) nav.allowed[i + j * nav.board.cols] = 1;
  const measure = () => {
    const g = valleyGround(w, nav);
    let count = 0;
    for (let j = z - 4; j <= z + 4; j++)
      for (let i = x - 4; i <= x + 4; i++) count += g.harvest(i, j);
    return count;
  };
  expect(measure()).toBe(0);
  nav.allowed[nav.board.at(village)] = 1;
  expect(measure()).toBeGreaterThan(1);
});

test("Shared valley draws release old tiles, preserve sail phase and reuse capacity on return", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.1, 15),
    sun = new T.DirectionalLight();
  const batch = valleyBatches(scene);
  const tile = new T.Group(),
    other = new T.Group();
  const obj = (x: number) => ({
    m: new T.Matrix4().makeTranslation(x, 0, -6),
    c: new T.Color(x === 0 ? 0xff0000 : 0x00ff00),
  });
  let made = 0;
  const model = () => {
    made++;
    return new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  };
  batch.add("sails", tile, [obj(0)], model);
  batch.add("sails", other, [obj(30)], model);
  const show = (x: number) => {
    camera.position.x = x;
    camera.updateMatrixWorld();
    batch.project(camera, sun);
    batch.turn(1.3);
    return scene.children[0] as T.InstancedMesh;
  };
  const mesh = show(0);
  expect(mesh.count).toBe(1);
  const first = new T.Matrix4(),
    next = new T.Matrix4();
  mesh.getMatrixAt(0, first);
  batch.turn(2);
  mesh.getMatrixAt(0, next);
  expect(next.equals(first)).toBe(false);
  expect(show(30)).toBe(mesh);
  mesh.getMatrixAt(0, next);
  expect(next.elements[12]).toBe(30);
  expect(show(15).visible).toBe(false);
  batch.drop(other);
  expect(show(30).count).toBe(0);
  show(0).getMatrixAt(0, next);
  expect(next.equals(first)).toBe(true);
  batch.drop(tile);
  expect(show(0).visible).toBe(false);
  batch.add("sails", tile, [obj(0)], model);
  expect(show(0)).toBe(mesh);
  expect(made).toBe(1);
  let disposed = 0;
  mesh.geometry.addEventListener("dispose", () => disposed++);
  batch.dispose();
  expect(disposed).toBe(1);
  expect(scene.children).toHaveLength(0);
});

test("Each province mixes distinct farm roofs in both directions along a lane", () => {
  const layouts = new Set<string>();
  for (let chapter = 0; chapter < 6; chapter++) {
    const parcel = (lot: number, snow: boolean) => {
      const parts: string[] = [];
      farmstead(
        (shape, x, y, z, w, h, d, _tint, yaw = 0, tilt = 0) => {
          expect([x, y, z, w, h, d, yaw, tilt].every(Number.isFinite)).toBe(
            true,
          );
          expect(Math.min(w, h, d)).toBeGreaterThan(0);
          parts.push([shape, x, y, z, w, h, d, yaw, tilt].join("/"));
        },
        chapter,
        lot,
        0x714523,
        snow,
      );
      return parts.join("|");
    };
    const lots = [0, 1, 2, 3, 4];
    const district = lots.map((n) => parcel(n, false));
    expect(new Set(district).size).toBe(5);
    expect(lots.map((n) => parcel(n, true))).toEqual(district);
    expect(lots.map((n) => parcel(n + 5, false))).toEqual(district);
    district.forEach((d) => layouts.add(d));
  }
  expect(layouts.size).toBe(9);
});
