import { createServer } from "vite";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
const { startWorld, navigation } = await v.ssrLoadModule(
  "/src/kingdom/world.ts",
);
const { rescue } = await v.ssrLoadModule("/src/kingdom/tavern.ts");
const { roles } = await v.ssrLoadModule("/src/game.ts");
try {
  for (let i = 0; i < 6; i++) {
    let misses = 0,
      days = 0,
      notDiverse = 0;
    for (let j = 0; j < 100; j++) {
      const w = startWorld(
        i,
        false,
        false,
        undefined,
        j ? "fort" + j : "",
        2,
        true,
      );
      const site = w.hall.rescueAt;
      const b = navigation(w, 0).board;
      const flood = (skip) => {
        const f = new Set([b.points[18]]);
        for (const n of f)
          for (const e of b.exits[n])
            if (!skip || b.surface[e.cell] !== "bridge") f.add(e.cell);
        return f;
      };
      if (flood(true).has(b.points[26])) throw Error("leak " + i + "-" + j);
      const n = navigation(w, 0);
      const openings = w.map[18].links.filter(
        (k) => n.plan(k) && n.plan(k).days <= 1,
      );
      if (openings.length < 3)
        throw Error("Fewer than three openings · " + i + "-" + j);
      const f = flood(false);
      if (
        ![...b.points, ...Array.from(b.extras.keys(), b.at)].every((k) =>
          f.has(k),
        )
      )
        throw Error("isolated " + i + "-" + j);
      if (site === undefined) misses++;
      else days = Math.max(days, navigation(w, 0).plan(site).days);
      if (new Set(rescue(w).map((id) => roles[id])).size < 3) notDiverse++;
      if (!j)
        console.log(
          i,
          site,
          w.map[site]?.name,
          rescue(w).map((id) => roles[id]),
        );
    }
    console.log({ misses, days, notDiverse });
    if (misses || days > 1 || notDiverse) throw Error("Rescue check failed");
  }
} finally {
  await v.close();
}
