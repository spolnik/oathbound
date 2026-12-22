import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { simulate } = await server.ssrLoadModule("/src/adventureTactics.ts");
  const { fresh, difficulties, maxLevel, xpPerLevel } =
    await server.ssrLoadModule("/src/game.ts");
  const { encounter, limit } = await server.ssrLoadModule("/src/modes.ts");
  const trials = Number(process.argv[2] ?? 300);
  if (!Number.isInteger(trials) || trials < 1)
    throw Error("Choose a positive whole number of trials.");
  console.log(
    "Starter party win rates · " +
      trials +
      " fights per cell. Equipped uses matching 5-star sets at +12.",
  );
  for (const [mode, d] of [
    ...difficulties.map((_, i) => ["Campaign", i]),
    ["Cathedral", 0],
    ["Necropolis", 0],
    ["Forge", 0],
    ["Tower", 0],
    ["Dragon", 0],
    ["Tower", 1],
    ["Dragon", 1],
  ]) {
    const steps = Array.from({ length: limit(mode) }, (_, s) => s).filter(
      (s) => mode !== "Tower" || s === 0 || s % 10 === 9,
    );
    const save = fresh();
    if (mode === "Campaign") save.difficulty = d;
    else if (d)
      Object.assign(save, {
        tower: 100,
        dragon: 15,
        towerHard: true,
        dragonHard: true,
      });
    function wins(s, lv, gear) {
      save.xp.fill((Math.min(maxLevel, lv) - 1) * xpPerLevel);
      save.gear =
        gear !== false
          ? save.team.flatMap((owner) =>
              [2, 0, 1, 1, 2, 3].map((main, slot) => ({
                owner,
                slot,
                set: [2, 2, 1, 1, 0, 0][slot],
                plus: gear,
                main,
                tier: 5,
                subs: [],
              })),
            )
          : [];
      let seed = 127 + s;
      function roll() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      }
      let won = 0;
      for (let i = 0; i < trials; i++)
        if (simulate(save, s, roll, mode).won) won++;
      return Math.round((100 * won) / trials);
    }
    console.log(
      mode === "Campaign" ? difficulties[d] : (d ? "Hard " : "") + mode,
    );
    console.log(
      "Stage     ",
      steps.map((s) => String(s + 1).padStart(3)).join(" "),
    );
    for (const [label, extra, gear] of [
      ["At level  ", 0, false],
      ["Max level ", 30, false],
      ["Unenhanced", 0, 0],
      ["Equipped  ", 0, 12],
    ]) {
      console.log(
        label,
        steps
          .map((s) =>
            String(wins(s, encounter(save, mode, s).lv + extra, gear)).padStart(
              3,
            ),
          )
          .join(" "),
      );
    }
  }
} finally {
  await server.close();
}
