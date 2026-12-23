// Compare the cost of committing two companions to the lantern road.
// The fixtures supply the friendship and starting levels. All travel, rivals,
// ambushes, fights, injuries and arrivals after the writ use campaign rules.
import { createServer } from "vite";
import assert from "node:assert/strict";
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true },
  appType: "custom",
});
const original = Math.random;
try {
  const load = (name) => vite.ssrLoadModule("/src/kingdom/" + name + ".ts");
  const { newCampaign } = await load("grandKingdoms");
  const { decideOak, watchCompany, returnDay } = await load("rowan");
  const { shareVictory } = await load("legacy");
  const { endDay, makeBattle, finishBattle, navigation, approach, march } =
    await load("world");
  const { equip, makeTreasure, xpAtLevel } =
    await vite.ssrLoadModule("/src/game.ts");
  const { randomFor } = await load("land");
  const kits = [
    [0, "coalheart"],
    [1, "thornwake"],
    [3, "vesper"],
  ];
  function trial(scale, index, veteran, level, geared) {
    const seed = index ? "Lamp" + index : "Greenwax";
    Math.random = randomFor(7560 + 7 * index);
    const w = newCampaign(0, scale, veteran, seed);
    w.day = 2;
    const p = w.sides[0],
      s = p.save;
    for (let n = 0; n < 3; n++) shareVictory(p, s.team);
    for (const id of s.team) s.xp[id] = xpAtLevel(s, level);
    if (geared)
      for (const [id, key] of kits) {
        const g = makeTreasure(key, 3, () => 0.5);
        s.gear.push(g);
        equip(s, g, id);
      }
    const goal = w.road.seats[0];
    let losses = 0;
    function resolve() {
      while (w.pending) {
        const f = makeBattle(w, w.pending);
        while (f.turn) f.advance();
        if (!f.won) losses++;
        finishBattle(w, f);
      }
    }
    assert.ok(decideOak(w, "writ"));
    assert.ok(decideOak(w, "march"));
    endDay(w);
    resolve();
    assert.ok(decideOak(w, "lantern"));
    // Follow only the same waypoints a western player sees in the map panel.
    for (
      let turn = 0;
      turn < 8 && w.oak.state === "march" && w.day < returnDay(w);
      turn++
    ) {
      for (let j = 0; j < 4 && p.position !== goal && p.moves; j++) {
        const nav = navigation(w, 0);
        const dest = nav.plan(goal) ? goal : approach(w, nav, goal)?.at;
        const to =
          dest === undefined ? undefined : nav.plan(dest)?.today.at(-1);
        if (to === undefined || !march(w, 0, to)) break;
        resolve();
      }
      if (watchCompany(w)) assert.ok(decideOak(w, "watch"));
      endDay(w);
      resolve();
    }
    assert.ok(["hospital", "return"].includes(w.oak.state));
    assert.equal(s.away, undefined);
    return {
      seed,
      scale,
      veteran,
      level,
      geared,
      day: w.day,
      ending: w.oak.state,
      losses,
    };
  }
  const count = Number(process.argv[2] ?? 12);
  for (const geared of [false, true])
    for (const veteran of geared ? [false] : [false, true])
      for (const level of geared ? [1, 4, 7] : [1, 4])
        for (const scale of ["grand", "epic"])
          for (let index = 0; index < count; index++)
            console.log(
              JSON.stringify(trial(scale, index, veteran, level, geared)),
            );
} finally {
  Math.random = original;
  await vite.close();
}
