import { test, expect } from "vitest";
import * as T from "three";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { coordinate, valleyGround } from "../src/kingdom/valleyGround";
import { navigation } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { landmarks, terrain } from "../src/kingdom/valleyArt";
import { timberYard } from "../src/kingdom/timberYard";
import type { Sight } from "../src/kingdom/valleySites";
import { dragonGate } from "../src/kingdom/dragonGate";
import { landmarkVisibility } from "../src/kingdom/valleyVisibility";

for (const size of ["classic", "grand", "epic"] as const) {
  test(
    size + " highways follow real road cells and reveal only scouted gates",
    () => {
      let lairs = 0;
      for (let chapter = 0; chapter < 6; chapter++) {
        const w = newCampaign(chapter, size, false, "Gatehouse");
        const nav = navigation(w, 0),
          b = nav.board;
        const hidden = valleyGround(w, nav).terrainSampler();
        const closed = b.ids.filter((_, k) => !nav.allowed[k]);
        expect(closed.length).toBeGreaterThan(0);
        expect(
          closed.every((id) => {
            const { x, z } = coordinate(b, id);
            return hidden(x, z).approach === 0;
          }),
        ).toBe(true);
        w.sides[0].seen = w.map.map((_, i) => i);
        const explored = navigation(w, 0);
        explored.allowed.fill(1);
        const full = valleyGround(w, explored),
          read = full.terrainSampler();
        const gate = (id: number) => {
          const { x, z } = coordinate(b, id);
          return read(x, z).approach;
        };
        expect(gate(home[0])).toBe(1);
        for (const [id, site] of full.places) {
          if (site.building === "lair") {
            expect(gate(id), "lair " + chapter + " " + id).toBe(
              b.trackEnds.some((ends) => ends.includes(id)) ? -1 : 0,
            );
            lairs++;
          }
        }
        let invalid = 0;
        for (let k = 0; k < b.ids.length; k++) {
          const s = read(k % b.cols, Math.floor(k / b.cols));
          if (
            !Number.isFinite(s.approach) ||
            Math.abs(s.approach) > 1 ||
            (s.approach !== 0 && b.surface[k] !== "road")
          )
            invalid++;
        }
        expect(invalid).toBe(0);
      }
      expect(lairs).toBeGreaterThan(0);
    },
    30000,
  );
}

test("a hidden lair leaves no scorched road on the known side of the border", () => {
  const w = newCampaign(0, "grand", false, "Gatehouse");
  const nav = navigation(w, 0);
  nav.allowed.fill(1);
  const v = valleyGround(w, nav),
    b = nav.board;
  const id = [...v.places.values()].find((s) => s.building === "lair")!.id;
  const read = v.terrainSampler();
  const burnt = b.ids.filter(
    (_, k) => read(k % b.cols, Math.floor(k / b.cols)).approach < 0,
  );
  nav.allowed[b.at(id)] = 0;
  const partial = valleyGround(w, nav);
  expect(partial.places.has(id)).toBe(false);
  const hidden = partial.terrainSampler();
  const near = burnt.filter((k) => {
    const a = coordinate(b, k),
      c = coordinate(b, id);
    return k !== id && Math.hypot(a.x - c.x, a.z - c.z) < 3;
  });
  expect(near.length).toBeGreaterThan(0);
  for (const q of near) {
    const { x, z } = coordinate(b, q);
    expect(hidden(x, z).approach).toBeGreaterThanOrEqual(0);
  }
});

test("distant dragon skulls leave the draw list and return on a reverse journey", () => {
  const geo = dragonGate();
  const heat = geo.getAttribute("heat");
  expect(heat.count).toBe(geo.attributes.position.count);
  expect(geo.index!.count / 3).toBeLessThan(4000);
  for (const attr of Object.values(geo.attributes))
    expect(attr.array.every(Number.isFinite)).toBe(true);
  expect(heat.array.some((n) => n > 1)).toBe(true);
  const group = new T.Group();
  const mesh = new T.InstancedMesh(geo, new T.MeshStandardMaterial(), 2);
  mesh.name = "dragonGate";
  for (let i = 0; i < 2; i++) {
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i * 70, 0, 0));
    mesh.setColorAt(i, new T.Color(0xffffff));
  }
  group.add(mesh);
  const show = landmarkVisibility(group),
    sun = new T.DirectionalLight();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 30);
  for (const x of [70, 0, 35, 70]) {
    camera.position.set(x, 1, 7);
    camera.updateMatrixWorld();
    show(camera, sun);
    expect(mesh.count).toBe(x === 35 ? 0 : 1);
    if (mesh.count) expect(mesh.instanceMatrix.array[12]).toBe(x);
  }
  geo.dispose();
  mesh.material.dispose();
  mesh.dispose();
});

test("eight-byte terrain data preserves roads, height, fog and fields at both detail levels", () => {
  const w = newCampaign(0, "grand", false, "Gatehouse");
  const v = valleyGround(w, navigation(w, 0)),
    scene = new T.Scene();
  const map = terrain(scene, v),
    read = v.terrainSampler();
  const { x, z } = coordinate(v.b, home[0]);
  map.view(x, z, 17);
  let flags = 0,
    tracks = 0,
    fields = 0,
    cover = 0,
    worst = 0;
  const steps = new Set<number>();
  for (const { geometry } of map.targets()) {
    const data = geometry.getAttribute("countryData");
    const pos = geometry.getAttribute("position");
    expect(data.array.byteLength).toBe(pos.count * 8);
    steps.add(Math.round(1 / (pos.getX(1) - pos.getX(0))));
    for (let i = 0; i < pos.count; i++) {
      const expected = read(pos.getX(i), pos.getZ(i));
      worst = Math.max(
        worst,
        Math.abs(expected.track - 2 * data.getZ(i)),
        Math.abs(expected.approach - data.getW(i)),
      );
      if (expected.light >= 0.45)
        worst = Math.max(worst, Math.abs(expected.ground - 8 * data.getY(i)));
      if (data.getZ(i) > 0.25) tracks++;
      if (data.getW(i) > 0.5) flags++;
      if (data.getX(i) > 0.5) fields++;
      if (data.getX(i) < -0.5) cover++;
    }
  }
  expect(worst).toBeLessThan(0.00025);
  expect(steps).toEqual(new Set([4, 8]));
  expect(Math.min(flags, tracks, fields, cover)).toBeGreaterThan(0);
  map.dispose();
  expect(scene.children).toHaveLength(0);
});

test("clicking the dragon crags resolves to the current lair after culling without claiming open road", () => {
  const w = newCampaign(0, "grand", false, "Gatehouse");
  w.sides[0].seen = w.map.map((_, i) => i);
  const nav = navigation(w, 0);
  nav.allowed.fill(1);
  const v = valleyGround(w, nav);
  const g = new T.Group();
  const buildings = landmarks(g, v, nav);
  const show = landmarkVisibility(g),
    sun = new T.DirectionalLight();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 15);
  const gates = [...v.places.values()].filter((s) => s.building === "lair");
  expect(gates.length).toBeGreaterThan(1);
  for (const gate of [...gates, ...gates.reverse()]) {
    const { x, z } = coordinate(v.b, gate.id);
    camera.position.set(x, 1, z + 6);
    camera.updateMatrixWorld();
    show(camera, sun);
    const down = (dx: number) =>
      new T.Raycaster(
        new T.Vector3(x + dx, 8, z - 1.04),
        new T.Vector3(0, -1, 0),
      );
    expect(buildings.gateAt(down(1.02))?.id).toBe(gate.id);
    expect(buildings.gateAt(down(1.85))).toBeUndefined();
  }
});

test("sawmills regain their hoist after the scaffold and retain road clearance", () => {
  function build(stage: NonNullable<Sight["estate"]>["stage"]) {
    const parts: number[][] = [];
    timberYard(
      (_shape, x, y, z, w, h, d, color, ...angle) => {
        expect(z + Math.max(w, h, d) / 2).toBeLessThan(1.04);
        parts.push([x, y, z, w, h, d, Number(color), ...angle.map(Number)]);
      },
      { stage, supply: "linked", fortified: false },
      0,
      false,
    );
    return parts;
  }
  const ruins = build("ruins"),
    frame = build("framing"),
    full = build("intact");
  expect(ruins.length).toBeLessThan(frame.length);
  expect(frame.length).toBeLessThan(full.length);
  expect(frame.some(([x]) => x > 1)).toBe(false);
  expect(full.some(([x]) => x > 1)).toBe(true);
  expect(full).toEqual(build("restored"));
  expect(full.length).toBeLessThan(90);
});

test("compact valleys shed cliff shoulders without moving peaks or trees on resize", () => {
  const w = newCampaign(0, "classic", false, "Briarleaf");
  const nav = navigation(w, 0);
  nav.allowed.fill(1);
  const v = valleyGround(w, nav),
    scene = new T.Scene(),
    map = terrain(scene, v);
  const { x, z } = coordinate(v.b, home[0]);
  const camera = new T.OrthographicCamera(-16, 16, 16, -16, 0.01, 80);
  camera.position.set(x, 35, z);
  camera.lookAt(x, 0, z);
  camera.updateMatrixWorld();
  function sample(compact: boolean) {
    map.view(x, z, 17, false, compact);
    map.project(camera, new T.DirectionalLight());
    const transforms = (kind: string) => {
      const mesh = scene.getObjectByName("Valley " + kind) as T.InstancedMesh;
      const items = Array.from({ length: mesh.count }, (_, i) =>
        mesh.instanceMatrix.array.slice(i * 16, (i + 1) * 16).join(","),
      );
      return items.sort();
    };
    return { cliffs: transforms("cliff"), trees: transforms("pine") };
  }
  const wide = sample(false),
    narrow = sample(true);
  expect(narrow.cliffs.length).toBeGreaterThan(0);
  expect(narrow.cliffs.length).toBeLessThan(wide.cliffs.length);
  const mountains = new Set(wide.cliffs);
  expect(narrow.cliffs.every((k) => mountains.has(k))).toBe(true);
  expect(narrow.trees).toEqual(wide.trees);
  expect(sample(false)).toEqual(wide);
  map.dispose();
});
