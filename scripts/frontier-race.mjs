// Repeatable eight-kingdom diagnostic. Isolate independent growth, or use
// --full to let the primary rival march while the player defends at home.
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
const random = Math.random;
try {
  const { startWorld, endDay, makeBattle, finishBattle } =
    await server.ssrLoadModule("/src/kingdom/world.ts");
  const { courtTurns } = await server.ssrLoadModule("/src/kingdom/frontier.ts");
  const { randomFor } = await server.ssrLoadModule("/src/kingdom/land.ts");
  const { frontierDawn, keepCount, validContest } = await server.ssrLoadModule(
    "/src/kingdom/epic.ts",
  );
  const full = process.argv.includes("--full"),
    rows = [];
  for (let trial = 0; trial < 18; trial++) {
    Math.random = randomFor(8112 + trial);
    const w = startWorld(
      trial % 6,
      false,
      false,
      undefined,
      "Front" + trial,
      8,
      true,
      "downs",
      true,
    );
    let peak = 0;
    for (let turn = 0; turn < 105 && w.winner === undefined; turn++) {
      if (full) endDay(w);
      else {
        frontierDawn(w, () => {});
        if (w.winner !== undefined) break;
        courtTurns(w, () => {});
      }
      for (let guard = 0; w.pending; guard++) {
        if (guard > 20) throw Error("Pending loop");
        const f = makeBattle(w, w.pending);
        while (f.turn) f.advance();
        finishBattle(w, f);
      }
      peak = Math.max(
        peak,
        ...w.sides.slice(2).map((_, i) => keepCount(w, i + 2)),
      );
      if (!full) w.day++;
    }
    if (!validContest(w)) throw Error("Invalid ending on " + w.seed);
    rows.push({
      trial,
      day: w.day,
      peak,
      winner: w.winner ?? "-",
      court: w.sides[w.winner]?.court?.name ?? "-",
    });
  }
  console.table(rows);
  console.log(
    full ? "Home defense" : "Isolated courts",
    rows.filter((r) => r.winner >= 2).length,
    "independent victories,",
    rows.filter((r) => r.winner === "-").length,
    "unfinished",
  );
} finally {
  Math.random = random;
  await server.close();
}
