import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { createBattle } = await server.ssrLoadModule("/src/combat.ts");
  const { fresh, xpAtLevel } = await server.ssrLoadModule("/src/game.ts");
  const { randomFor } = await server.ssrLoadModule("/src/kingdom/land.ts");
  const { terrains, deploy } = await server.ssrLoadModule(
    "/src/kingdom/tactics.ts",
  );
  const { fordTrial } = await server.ssrLoadModule("/src/trialParty.ts");
  const scenarios = [
    ["Opening", 1, [12, 13, 14], 1, false],
    ["Ford", 10, [14, 12, 13, 18], 9, false],
    ["Midwar", 18, [5, 4, 7, 6], 18, true],
    ["Veterans", 30, [9, 8, 10, 11], 30, true],
    ["Stormford trial", 10, [], 10, false],
  ];
  // Keep the teams, levels, terrain, equipment and seeds identical for each pair.
  const count = Number(process.argv[2] ?? 100),
    results = [];
  for (const [name, level, foes, lv, mirror] of scenarios) {
    const a = fresh(),
      b = fresh();
    b.team = foes;
    for (const save of [a, b]) {
      save.gear = [];
      for (const id of save.team)
        save.xp[id] = xpAtLevel(save, save === a ? level : lv);
    }
    for (const skirmish of foes.length ? [false, true] : [true]) {
      let wins = 0,
        rounds = 0,
        actions = 0,
        moves = 0,
        timeouts = 0,
        combos = 0;
      for (let i = 0; i < count; i++) {
        const terrain =
          name === "Ford" ? "River crossing" : Object.keys(terrains)[i % 5];
        const f = foes.length
          ? createBattle(a, 0, randomFor(i + 1), "Campaign", null, {
              skirmish,
              tactics: { terrain, slots: deploy(a.team) },
              foes,
              lv,
              boss: false,
              rival: mirror ? b : undefined,
              bonus: () => ({ health: 1, attack: 1 }),
            })
          : fordTrial(randomFor(i + 1));
        while (f.turn) f.advance();
        wins += Number(f.won);
        rounds += f.frames.at(-1).round;
        const last = f.frames.at(-1),
          held =
            !!last.held ||
            !!(
              last.hp.slice(0, 4).some(Boolean) &&
              last.hp.slice(4).some(Boolean)
            );
        if (skirmish && held)
          console.log(
            name,
            i + 1,
            terrain,
            last.hp,
            last.vault.positions,
            f.frames.slice(-8).map((x) => x.log),
          );
        timeouts += Number(held);
        for (const frame of f.frames) {
          if (frame.walk) moves++;
          if (frame.skill) actions++;
          if (frame.reactions) combos++;
        }
      }
      const avg = (x) => +(x / count).toFixed(2);
      results.push({
        name,
        skirmish,
        wins,
        count,
        rounds: avg(rounds),
        casts: avg(actions),
        moves: avg(moves),
        combos: avg(combos),
        timeouts,
      });
    }
  }
  console.table(results);
} finally {
  await server.close();
}
