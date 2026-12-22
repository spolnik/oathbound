// Run from the repository root. No profile, browser storage or remote server.
import { createServer } from "vite";
import assert from "node:assert/strict";
const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const {
    fresh,
    makeGear,
    makeTreasure,
    weaponFor,
    enhance,
    drop,
    xpAtLevel,
    relicTier,
    maxLevel,
  } = await vite.ssrLoadModule("/src/game.ts");
  const { randomFor } = await vite.ssrLoadModule("/src/kingdom/land.ts");
  const { craft, recipes, powers } = await vite.ssrLoadModule("/src/forge.ts");
  const { simulate } = await vite.ssrLoadModule("/src/adventureTactics.ts");
  const { dungeons, victory, encounter } =
    await vite.ssrLoadModule("/src/modes.ts");
  const samples = Number(process.argv[2] ?? 100),
    hunts = Number(process.argv[3] ?? 2000);

  // The game uses Math.random for ordinary drops and enhancement. Restore it
  // synchronously before running the next profile. UUIDs never affect a roll.
  function seeded(seed, run) {
    const original = Math.random;
    try {
      Math.random = randomFor(seed);
      return run();
    } finally {
      Math.random = original;
    }
  }
  const percentiles = (xs) => {
    xs.sort((a, b) => a - b);
    return [0.5, 0.9].map((p) => xs[Math.ceil(p * xs.length) - 1]);
  };
  // Build Rowan's poison set. Thornwake occupies one Viper slot. A second
  // Viper piece must be armor. Track the first offensive upgrade separately.
  for (const [stage, minTier] of [
    [0, 1],
    [4, 2],
    [9, 4],
  ]) {
    const first = [],
      combo = [],
      planned = [];
    const recipe = recipes.findIndex((r) => r.tier >= minTier);
    let rolls = 0,
      weapons = 0,
      named = 0;
    for (let trial = 1; trial <= hunts; trial++) {
      const s = fresh();
      s.depths = [10, 10, 10];
      s.goldsmith = { wins: 0, target: "polaris" };
      const seeds = randomFor(trial * 7177);
      let useful = 0,
        viper = false;
      for (let n = 1; n <= 1000; n++) {
        const seed = Math.floor(seeds() * 2 ** 32);
        const old = seeded(seed, () =>
          drop(stage >= 7 ? (stage - 7) * 7 : stage * 2, stage >= 7),
        );
        const size = s.gear.length;
        seeded(seed, () => victory(s, "Necropolis", stage));
        const g = s.gear[0];
        for (const k of ["slot", "rank", "tier", "main", "weapon", "subs"])
          assert.deepEqual(g[k], old[k]);
        // Fixed window avoids bias from stopping a hunt on a successful armor roll.
        if (n <= 20) {
          rolls++;
          weapons += Number(g.slot === 6);
          named += Number(
            s.gear
              .slice(1, s.gear.length - size)
              .some((t) => t.treasure === "thornwake"),
          );
        }
        if (
          g.slot < 6 &&
          g.tier >= minTier &&
          g.rank >= 1 &&
          [1, 3, 4, 5].includes(g.main)
        ) {
          useful ||= n;
          if (g.set === 13) viper = true;
        }
        const bow = s.gear.find((t) => t.treasure === "thornwake");
        const ready = bow && s.gear.some((t) => t.jewel === "polaris");
        if (ready && planned.length < trial) {
          if (viper) planned.push(n);
          else if (s.ore >= recipes[recipe].ore) {
            const copy = { ...s, gear: [...s.gear] };
            const gloves = seeded(seed, () => craft(copy, 13, 3, recipe));
            assert.ok(
              gloves &&
                gloves.tier >= minTier &&
                [1, 4, 5].includes(gloves.main) &&
                powers([bow, gloves]).pairs[13],
            );
            planned.push(n);
          }
        }
        if (ready && first.length < trial && viper) {
          first.push(useful);
          combo.push(n);
        }
        if (n >= 20 && first.length === trial) break;
      }
      assert.equal(first.length, trial);
    }
    console.log(
      "Hunt",
      stage + 1,
      JSON.stringify({
        first: percentiles(first),
        combo: percentiles(combo),
        planned: percentiles(planned),
        rolls,
        weapons,
        named,
      }),
    );
  }
  // Natural legal rolls, no jewelry, mastery or rare recruits. The same seed
  // builds the same team in every hall. Only the weapon signatures vary.
  function roster(stage, slots, count, trial) {
    const save = fresh(),
      tier = stage < 6 ? (stage === 0 ? 1 : 2) : stage === 7 ? 4 : 5;
    save.gold = 1e6;
    save.xp.fill(
      xpAtLevel(
        save,
        Math.min(maxLevel, encounter(save, "Cathedral", stage).lv),
      ),
    );
    for (const owner of save.team) {
      seeded(trial * 617 + owner * 71, () => {
        for (const slot of [0, 2, 3, 5, 1, 4].slice(0, slots)) {
          const item = makeGear(
            slot,
            [2, 2, 1, 1, 3, 3][slot],
            tier,
            stage >= 7 ? 2 : 1,
          );
          item.owner = owner;
          save.gear.push(item);
          const plus = stage < 6 ? 0 : stage === 7 || slots === 4 ? 8 : 12;
          for (let j = 0; j < plus; j++) enhance(save, item);
        }
      });
      if (!slots) continue;
      const key = ["coalheart", "thornwake", "sunderspark", "vesper"][owner];
      const arm = makeTreasure(
        key,
        owner === 0 ? (stage < 7 ? 3 : 4) : relicTier(stage),
        randomFor(trial * 9001 + owner * 301),
      );
      assert.equal(weaponFor(owner), arm.weapon);
      if (owner >= count) {
        delete arm.treasure;
        delete arm.roll;
      }
      save.gear.push({ ...arm, owner });
    }
    return save;
  }
  for (const stage of [0, 4, 7, 8, 9]) {
    for (const [slots, count] of stage < 6
      ? [
          [0, 0],
          [2, 1],
        ]
      : [
          [4, 0],
          [4, 2],
          [6, 0],
          [6, 2],
          [6, 4],
        ]) {
      const summary = [];
      for (const mode of dungeons) {
        let wins = 0,
          turns = 0,
          reach = 0,
          casts = 0,
          vented = 0;
        for (let i = 1; i <= samples; i++) {
          const save = roster(stage, slots, count, i);
          const fight = simulate(save, stage, randomFor(i * 1447), mode);
          wins += Number(fight.won);
          reach += Number(fight.frames.at(-1).wave === 3);
          for (const frame of fight.frames) {
            if (frame.skill && !frame.counter) turns++;
            if (
              ["Furnace vented", "Crucible", "Whiteout", "Soul tithe"].includes(
                frame.skill?.name,
              )
            )
              casts++;
            if (frame.skill?.name === "Furnace vented") vented++;
          }
        }
        summary.push(
          [mode, wins, reach, (turns / samples).toFixed(1), casts, vented].join(
            "/",
          ),
        );
      }
      console.log(stage + 1, slots, count, ...summary);
    }
  }
} finally {
  await vite.close();
}
