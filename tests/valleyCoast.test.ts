import * as T from "three";
import { expect, test } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { navigation } from "../src/kingdom/world";
import { valleyGround } from "../src/kingdom/valleyGround";
import { coastline, outerSea, joinEdge } from "../src/kingdom/valleyCoast";
import { terrain } from "../src/kingdom/valleyArt";

function edge(g: T.PlaneGeometry, last: boolean) {
  const { widthSegments: n, heightSegments: m } = g.parameters;
  const line = [];
  for (let j = 0; j <= m; j++) {
    const i = j * (n + 1) + (last ? n : 0);
    line.push(
      new T.Vector3().fromBufferAttribute(g.attributes.position, i).toArray(),
    );
  }
  return line;
}

for (const size of ["classic", "grand", "epic"] as const) {
  test(
    "Coastal panels and corner diagonals meet on the " + size + " grid",
    () => {
      const w = newCampaign(0, size, false, "Gatehouse"),
        nav = navigation(w, 0),
        v = valleyGround(w, nav);
      const a = coastline(v, "west", 0),
        b = coastline(v, "west", 24),
        c = coastline(v, "north", 0);
      expect(edge(a, true)).toEqual(edge(b, false));
      expect(edge(a, false)).toEqual(edge(c, false));
      const { cols, rows } = nav.board;
      const east = coastline(v, "east", Math.floor((rows - 1) / 24) * 24),
        south = coastline(v, "south", Math.floor((cols - 1) / 24) * 24);
      expect(edge(east, true)).toEqual(edge(south, true));
      const first = edge(east, true)[0];
      expect(first[0]).toBe(cols - 0.5);
      expect(first[2]).toBe(rows - 0.5);
      for (const g of [a, b, c, east, south]) {
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
        g.dispose();
      }
    },
  );
}
test("a scouted river meets the sea at the river height in every campaign", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = newCampaign(chapter, "grand", false, "Gatehouse"),
      nav = navigation(w, 0);
    nav.allowed.fill(1);
    const v = valleyGround(w, nav);
    for (const side of ["north", "south"] as const) {
      const row = side === "north" ? 0 : v.b.rows - 1;
      const k = v.b.surface.findIndex(
        (kind, i) => kind === "water" && Math.floor(i / v.b.cols) === row,
      );
      expect(k).toBeGreaterThanOrEqual(0);
      const x = k % v.b.cols,
        start = Math.floor(x / 24) * 24;
      const g = coastline(v, side, start);
      const i = (x + 0.5 - start) * 4;
      const pos = g.attributes.position;
      expect(pos.getX(i)).toBe(x);
      expect(pos.getY(i)).toBeCloseTo(v.river(x, pos.getZ(i)) - 0.035, 5);
      expect(g.attributes.outlet.getX(i)).toBeGreaterThan(0.98);
      g.dispose();
    }
  }
});
test("seam anchors span half a cell at both detail levels", () => {
  const profile = (steps: number) => {
    const p = new T.Float32BufferAttribute(
      new Float32Array((steps + 1) * 3),
      3,
    );
    for (let i = 0; i <= steps; i++) p.setY(i, (i / steps) ** 2);
    joinEdge(p, 0, 1, steps, steps / 2);
    return Array.from({ length: steps + 1 }, (_, i) => p.getY(i));
  };
  expect(profile(4)).toEqual([0, 0.125, 0.25, 0.625, 1]);
  expect(profile(8).filter((_, i) => !(i % 2))).toEqual(profile(4));
});
test("dark border geometry ignores hidden land and releases streamed panels", () => {
  const w = newCampaign(4, "grand", false, "Copper"),
    nav = navigation(w, 0);
  nav.allowed.fill(0);
  const v = valleyGround(w, nav),
    scene = new T.Scene(),
    grain = new T.Texture();
  const sea = outerSea(scene, v, grain, { value: 0 }, 0.8);
  sea.view(2, 2, 12);
  const panels = scene.children.slice() as T.Mesh[];
  expect(panels.length).toBeGreaterThan(1);
  const first = panels[0].geometry.attributes.position.array.slice();
  const otherGround = valleyGround(w, {
    ...nav,
    board: {
      ...nav.board,
      surface: nav.board.surface.map(() => "water" as const),
    },
  });
  const unknown = coastline(otherGround, "west", 0);
  expect(unknown.attributes.position.array).toEqual(first);
  unknown.dispose();
  let released = 0;
  panels.forEach((m) =>
    m.geometry.addEventListener("dispose", () => released++),
  );
  sea.view(2, 2, 12);
  expect(scene.children[0]).toBe(panels[0]);
  sea.view(93, 58, 8);
  expect(released).toBe(panels.length);
  expect(scene.children).toHaveLength(0);
  sea.view(2, 2, 12);
  expect(
    (scene.children[0] as T.Mesh).geometry.attributes.position.array,
  ).toEqual(first);
  sea.dispose();
  expect(scene.children).toHaveLength(0);
  grain.dispose();
});
test("the ocean and blank fog never become pick targets and movement stays unchanged", () => {
  const w = newCampaign(0, "grand", false, "Gatehouse"),
    nav = navigation(w, 0);
  // This opening has remembered sites even in the top left. Explicitly
  // leave the northern tiles unexplored while keeping Ironhold visible.
  nav.allowed.fill(0, 0, 24 * nav.board.cols);
  const roads = nav.roads.slice(),
    allowed = nav.allowed.slice(),
    v = valleyGround(w, nav),
    scene = new T.Scene();
  const land = terrain(scene, v);
  land.view(9, 65, 16);
  const targets = new Set<T.Object3D>(land.targets());
  expect(targets.size).toBeGreaterThan(0);
  const sea = scene.children.filter((m) => m.name.startsWith("Outer sea"));
  expect(sea.length).toBeGreaterThan(0);
  expect(sea.some((m) => targets.has(m))).toBe(false);
  for (const target of land.targets()) {
    target.geometry.computeBoundingBox();
    expect(target.geometry.boundingBox!.min.x).toBeGreaterThanOrEqual(-0.5);
  }
  land.view(0, 0, 6);
  expect(land.targets()).toHaveLength(0);
  land.dispose();
  expect(scene.children).toHaveLength(0);
  expect(nav.roads).toEqual(roads);
  expect(nav.allowed).toEqual(allowed);
});
