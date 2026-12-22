// Exercise real Kingdoms encounter construction, including seeded arena equipment.
// These are separate challenge previews at equal level, not a series of rewards.
import { createServer } from "vite";
import { strict as assert } from "node:assert";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
const load = (name) => server.ssrLoadModule("/src/" + name + ".ts");
try {
  const { newCampaign } = await load("kingdom/grandKingdoms"),
    { randomFor } = await load("kingdom/land"),
    { makeBattle } = await load("kingdom/world"),
    { landmarks } = await load("kingdom/renown"),
    { opposition } = await load("kingdom/trials"),
    { xpAtLevel } = await load("game");
  const results = {};
  for (const size of ["renown", "grand", "epic"])
    for (let i = 0; i < 6; i++) {
      const w = newCampaign(i, size, false, "Irongate");
      const save = w.sides[0].save;
      for (const venue of [0, 1])
        for (let step = 1; step <= 100; step++) {
          const trial = { venue, step };
          const { lv } = opposition(w, 0, trial);
          for (const id of save.team) save.xp[id] = xpAtLevel(save, lv);
          const at = landmarks(0)[venue],
            f = makeBattle(
              w,
              { type: "neutral", attacker: 0, at, trial },
              randomFor(10600 * i + 200 * venue + step),
            );
          const key =
            size + " " + (venue ? "Arena" : step % 10 ? "Tower" : "Mage");
          const r = (results[key] ??= {
            battles: 0,
            wins: 0,
            rounds: 0,
            held: 0,
            moves: 0,
            missing: 0,
          });
          if (!f.skirmish) {
            console.log("No tactical board", size, i, venue, step, f.ids);
            r.missing++;
            continue;
          }
          while (f.turn) f.advance();
          for (const x of f.frames) {
            const b = x.vault;
            assert.ok(b?.line);
            assert.equal(new Set(b.positions).size, f.ids.length);
            assert.ok(
              b.positions.every(
                (c) => c >= 0 && c < 45 && !b.basalt.includes(c),
              ),
            );
            if (x.walk) r.moves++;
          }
          r.battles++;
          r.wins += Number(f.won);
          r.rounds += f.frames.at(-1).round;
          if (f.frames.at(-1).held) r.held++;
        }
    }
  console.table(results);
  for (const r of Object.values(results)) {
    assert.equal(r.missing, 0);
    assert.equal(r.held, 0);
  }
} finally {
  await server.close();
}
