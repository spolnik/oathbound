import { createServer } from "vite";
import assert from "node:assert/strict";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
const load = (name) => v.ssrLoadModule("/src/kingdom/" + name + ".ts");
try {
  const { startWorld, navigation, encounterAt } = await load("world");
  const { regionOf } = await load("chart");
  const { geographies } = await load("epic");
  const { home } = await load("realms");
  let maps = 0,
    detours = 0,
    bridges = 0;
  for (let chapter = 0; chapter < 6; chapter++) {
    for (let i = 0; i < 100; i++) {
      const geo = Object.keys(geographies)[(chapter + i) % 3];
      const seed = i ? "meridian" + i : "";
      const label = [chapter, geo, seed].join(" ");
      const w = startWorld(
        chapter,
        false,
        false,
        undefined,
        seed,
        8,
        true,
        geo,
        true,
      );
      const nav = navigation(w, 0),
        b = nav.board,
        { points, map } = b;
      assert.equal(w.sides.length, 8, label);
      assert.equal(w.map.length, 247, label);
      assert.equal(new Set(points).size, 247, label);
      assert.equal(new Set(map.map((_, j) => regionOf(b, j))).size, 14, label);
      assert.ok(
        map.filter((s, j) => s.owner === null && s.level <= 4 && nav.plan(j))
          .length >= 3,
        "early options " + label,
      );
      for (const id of w.marches.sites)
        assert.equal(encounterAt(w, 0, id, true), "neutral", label);
      const gates = [...b.extras].filter(([, v]) => v.kind === "P");
      if (chapter === 2) assert.equal(gates.length, 2, label);
      for (const [id] of gates) {
        assert.equal(encounterAt(w, 0, id, true), "neutral", label);
        bridges++;
      }
      function walk(open) {
        const queue = [points[home[0]]],
          seen = new Uint8Array(b.ids.length);
        seen[queue[0]] = 1;
        for (const at of queue) {
          for (const { cell } of b.exits[at]) {
            if (seen[cell] || (!open && b.surface[cell] === "bridge")) continue;
            seen[cell] = 1;
            queue.push(cell);
          }
        }
        return seen;
      }
      const clear = walk(true),
        blocked = walk(false);
      for (const [j, k] of points.entries()) {
        assert.ok(clear[k], "isolated " + label + " site " + j);
        if (map[j].x > 7) assert.ok(!blocked[k], "river bypass " + label);
      }
      // Remove each optional town in turn. The two capitals must still
      // connect through the permanent roads even with no ferries or tunnels.
      for (let lost = 0; lost < map.length; lost++) {
        if (home.includes(lost)) continue;
        const seen = new Uint8Array(map.length),
          q = [home[0]];
        seen[home[0]] = 1;
        for (const a of q) {
          if (seen[home[1]]) break;
          for (const n of map[a].links)
            if (n !== lost && !seen[n]) {
              seen[n] = 1;
              q.push(n);
            }
        }
        assert.ok(seen[home[1]], "no detour " + label + " site " + lost);
        detours++;
      }
      maps++;
    }
    console.log("Realm", chapter + 1, "passed", maps, "maps cumulative.");
  }
  console.log({ maps, bridges, detours });
} finally {
  await v.close();
}
