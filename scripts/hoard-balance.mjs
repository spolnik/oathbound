// Run from the project root with node scripts/hoard-balance.mjs.
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { fresh, awardHoard, makeTreasure, equip, xpPerLevel, flamus } =
    await server.ssrLoadModule("/src/game.ts");
  const { randomFor } = await server.ssrLoadModule("/src/kingdom/land.ts");
  const { simulate } = await server.ssrLoadModule("/src/adventureTactics.ts");
  const { encounter } = await server.ssrLoadModule("/src/modes.ts");
  for (const hard of [false, true]) {
    const rolls = randomFor(309);
    const runs = Array.from({ length: 10000 }, () => {
      const s = fresh();
      do awardHoard(s, hard, rolls);
      while (s.gear.length < 3);
      return s.hoard.wins;
    }).sort((a, b) => a - b);
    console.log(hard ? "Hard / Kingdoms" : "Normal", "wins for all three", {
      median: runs[4999],
      p90: runs[8999],
      max: runs.at(-1),
    });
  }

  // With the same items and stats, change the signatures alone, or
  // move the ring between the sword user and the archer.
  const trials = 200;
  for (const extra of [false, true]) {
    for (const build of ["stats only", "all on Aldric", "distributed"]) {
      let wins = 0,
        spends = 0,
        heals = 0,
        turns = 0;
      for (let seed = 1; seed <= trials; seed++) {
        const s = fresh(),
          rolls = randomFor(seed * 9001);
        if (extra) {
          s.roster.push(flamus);
          s.team[2] = flamus;
        }
        const stage = 5;
        s.xp.fill((encounter(s, "Dragon", stage).lv - 1) * xpPerLevel);
        for (const [key, owner] of [
          ["coalheart", 0],
          ["signet", 1],
          ["reliquary", 3],
        ]) {
          const item = makeTreasure(key, 3, rolls);
          s.gear.push(item);
          if (build === "stats only") item.roll = 0;
          equip(s, item, build === "distributed" ? owner : 0);
        }
        const fight = simulate(s, stage, randomFor(seed * 1447), "Dragon");
        wins += Number(fight.won);
        for (const frame of fight.frames) {
          spends += Number(!!frame.spentBurn);
          heals += Number(frame.log.includes("Reliquary of Ash"));
          turns += Number(!!frame.skill && !frame.counter);
        }
      }
      console.log(extra ? "Flamus" : "Gareth", build, {
        wins,
        trials,
        spends,
        heals,
        actions: turns / trials,
      });
    }
  }
} finally {
  await server.close();
}
