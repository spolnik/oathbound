// Run from the repository root. Actual encounter, equipment and three-wave battle rules.
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const {
    fresh,
    awardHoard,
    makeTreasure,
    equip,
    xpPerLevel,
    makeGear,
    maxLevel,
    weaponFor,
    drop,
    relicTier,
  } = await server.ssrLoadModule("/src/game.ts");
  const { randomFor } = await server.ssrLoadModule("/src/kingdom/land.ts");
  const { simulate } = await server.ssrLoadModule("/src/adventureTactics.ts");
  const { encounter, dungeons, victory } =
    await server.ssrLoadModule("/src/modes.ts");
  for (const hard of [false, true]) {
    const runs = [];
    for (let i = 1; i <= 10000; i++) {
      const s = fresh(),
        random = randomFor(i * 4201);
      // One of each, using automatic missing-piece selection at the Cathedral.
      for (const h of [1, 2, 0]) awardHoard(s, hard, random, h);
      while (s.gear.length < 4) awardHoard(s, hard, random, 0);
      runs.push(2 + s.vaults[0].wins);
    }
    runs.sort((a, b) => a - b);
    console.log(
      hard ? "Deep" : "Intro",
      "all four wins p50/p90/max",
      runs[4999],
      runs[8999],
      runs.at(-1),
    );
  }
  const samples = Number(process.argv[2] ?? 100);
  for (const depth of [0, 4, 8, 9]) {
    const save = fresh(),
      rng = Math.random;
    let first = 0,
      actual = 0,
      original = 0,
      named = 0;
    try {
      for (let i = 1; i <= 2000; i++) {
        // Replay the same initial roll through both reward paths.
        const hard = depth >= 7;
        Math.random = randomFor(i * 1907);
        const item = drop(hard ? (depth - 7) * 7 : depth * 2, hard);
        original += Number(item.slot === 6);
        const h = i % 3;
        save.depths = [10, 10, 10];
        save.gear = [];
        Math.random = randomFor(i * 1907);
        victory(save, dungeons[h], depth);
        const ordinary = save.gear[0];
        actual += Number(ordinary.slot === 6);
        if (
          ordinary.treasure ||
          ordinary.slot !== item.slot ||
          ordinary.rank !== item.rank ||
          ordinary.tier !== item.tier ||
          ordinary.weapon !== item.weapon
        )
          throw Error("Changed ordinary loot");
        first += Number(save.gear.some((g) => g.treasure) && i <= 3);
        named += Number(save.gear.some((g) => g.treasure));
      }
    } finally {
      Math.random = rng;
    }
    console.log("Depth", depth + 1, { original, actual, named, first });
    for (const mode of dungeons) {
      const level = Math.min(maxLevel, encounter(fresh(), mode, depth).lv);
      const runs = [];
      for (const team of [
        [0, 1, 2, 3],
        [5, 1, 2, 3],
      ]) {
        for (const signatures of [false, true]) {
          let wins = 0,
            actions = 0,
            triggers = 0;
          for (let i = 1; i <= samples; i++) {
            const s = fresh(),
              rolls = randomFor(i * 9001);
            s.team = team;
            s.roster = [...team];
            s.xp.fill((level - 1) * xpPerLevel);
            for (const id of team) {
              if (depth >= 8) {
                for (let slot = 0; slot < 6; slot++) {
                  const g = makeGear(slot, [2, 2, 1, 1, 3, 3][slot], 5, 3);
                  Object.assign(g, {
                    main: slot % 3,
                    plus: 12,
                    owner: id,
                    subs: [],
                  });
                  s.gear.push(g);
                }
              }
              const key = {
                sword: "coalheart",
                shield: "rimewall",
                bow: "thornwake",
                axe: "sunderspark",
                clericStaff: "vesper",
              }[weaponFor(id)];
              const item = makeTreasure(
                key,
                key === "coalheart" ? (depth >= 7 ? 4 : 3) : relicTier(depth),
                rolls,
              );
              if (!signatures) item.roll = 0;
              s.gear.push(item);
              equip(s, item, id);
            }
            const b = simulate(s, depth, randomFor(i * 1447), mode);
            wins += Number(b.won);
            for (const f of b.frames) {
              actions += Number(!!f.skill && !f.counter);
              triggers += Number(
                /Vesper|Thornwake|Rimewall|Sunderspark/.test(f.log),
              );
            }
          }
          runs.push(
            wins +
              "/" +
              (actions / samples).toFixed(1) +
              "/" +
              (triggers / samples).toFixed(1),
          );
        }
      }
      console.log(mode, ...runs);
    }
  }
} finally {
  await server.close();
}
