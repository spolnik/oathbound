import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const load = (name) => server.ssrLoadModule("/src/" + name + ".ts");
  const { adventureBattle } = await load("adventureTactics");
  const { createBattle } = await load("combat");
  const { fresh, xpAtLevel, weaponFor } = await load("game");
  const { randomFor } = await load("kingdom/land");
  const n = Number(process.argv[2] ?? 60);
  const results = [];
  for (const [mode, stage, level, hard, kit] of [
    ["Campaign", 0, 1],
    ["Campaign", 2, 3],
    ["Campaign", 4, 5],
    ["Campaign", 9, 10],
    ["Campaign", 14, 15],
    ["Campaign", 19, 20],
    ["Campaign", 24, 25],
    ["Campaign", 29, 30],
    ["Tower", 0, 1],
    ["Tower", 9, 7],
    ["Tower", 49, 25],
    ["Tower", 0, 30, true],
    ["Tower", 9, 30, true],
    ["Tower", 0, 30, true, 4],
    ["Tower", 9, 30, true, 4],
    ["Tower", 9, 30, true, 5],
    ["Tower", 49, 30, true, 5],
    ["Tower", 9, 30, true, 6],
    ["Tower", 49, 30, true, 6],
    ["Tower", 99, 30, true, 6],
    ["Dragon", 0, 5],
    ["Dragon", 4, 17],
    ["Cathedral", 0, 7],
    ["Necropolis", 0, 7],
    ["Forge", 0, 7],
  ]) {
    const s = fresh();
    s.xp.fill(xpAtLevel(s, level));
    if (hard) {
      s.tower = 100;
      s.towerHard = true;
    }
    if (kit)
      s.gear = s.team.flatMap((owner) =>
        [2, 0, 1, 1, 2, 3, 1].map((main, slot) => ({
          id: owner + "-" + slot,
          owner,
          slot,
          set: [2, 2, 1, 1, 3, 3, 1][slot],
          main,
          weapon: slot === 6 ? weaponFor(owner) : undefined,
          subs:
            kit >= 5
              ? [0, 1, 2, 3, 4, 5]
                  .filter((n) => n !== main)
                  .slice(0, 4)
                  .map((n) => [n, kit === 6 ? 6 : 3])
              : [],
          tier: kit,
          rank: 3,
          plus: kit === 6 ? 16 : 12,
        })),
      );
    const result = {
      gear: kit ?? 0,
      mode: (hard ? "Hard " : "") + mode + " " + (stage + 1),
      level,
    };
    for (const [name, battle] of [
      ["base", createBattle],
      ["hex", adventureBattle],
    ]) {
      let wins = 0,
        rounds = 0,
        stalls = 0;
      for (let i = 1; i <= n; i++) {
        const f = battle(s, stage, randomFor(i), mode);
        while (f.turn) f.advance();
        const end = f.frames.at(-1);
        rounds += end.round;
        wins += Number(f.won);
        const active = end.hp.filter(
          (_, idx) =>
            idx < 4 ||
            !end.wave ||
            Math.min(3, Math.floor(idx / 4)) === end.wave,
        );
        if (active.slice(0, 4).some(Boolean) && active.slice(4).some(Boolean))
          stalls++;
      }
      result[name + " wins"] = wins;
      result[name + " rounds"] = +(rounds / n).toFixed(2);
      result[name + " stalled"] = stalls;
    }
    results.push(result);
  }
  console.log("Auto, " + n + " paired seeds per row");
  console.table(results);
} finally {
  await server.close();
}
