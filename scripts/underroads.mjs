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
  const { startWorld, navigation } = await load("world");
  const { passages, descend, railRoute } = await load("depths");
  const { crossings, chooseRoadwork, mouths, tunnelFare } =
    await load("underroads");
  let maps = 0,
    quotes = 0,
    recoveries = 0;
  for (const chapter of [0, 1, 2, 3, 5]) {
    for (let i = 0; i < 100; i++) {
      const seed = "river" + i;
      const w = startWorld(chapter, false, false, undefined, seed, 2, true);
      const rooms = passages(w),
        exits = rooms.filter((c) => c.kind === "exit");
      const tag = chapter + " / " + seed;
      assert.equal(exits.length, 7, tag);
      assert.equal(new Set(exits.map((s) => s.surface)).size, 7, tag);
      // Lose every estate at once after exploring. The capital must still
      // reach each shaft on foot, in one day, without a public trade road.
      for (const { surface, id } of exits)
        if (id !== 5) w.map[surface].owner = 1;
      const all = rooms.map((c) => c.id);
      w.depths = { cleared: all, seen: all };
      assert(descend(w), tag);
      for (const c of exits)
        if (c.id !== 5) {
          assert(railRoute(w, c.id)?.spent <= 250, tag);
          recoveries++;
        }
      for (const line of crossings) {
        const [west] = mouths(w, line);
        w.depths.party.node = exits.find((c) => c.surface === west).id;
        assert(chooseRoadwork(w, line, "trade"), tag);
      }
      delete w.depths.party;
      for (const line of crossings) {
        const ends = mouths(w, line);
        for (const side of [0, 1]) {
          w.sides[side].position = ends[side];
          const route = navigation(w, side).plan(ends[1 - side]);
          assert.equal(route?.cost, tunnelFare, tag);
          assert.deepEqual(route.steps, [ends[1 - side]], tag);
          quotes++;
        }
      }
      maps++;
    }
    console.log({ chapter, maps, quotes, recoveries });
  }
} finally {
  await v.close();
}
