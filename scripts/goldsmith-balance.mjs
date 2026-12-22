// Compare a partial weapon collection with the same party's final jewelry slot varied.
import { createServer } from "vite";
const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
});
try {
  const { fresh, makeTreasure, makeGear, maxLevel, xpAtLevel, weaponFor } =
    await vite.ssrLoadModule("/src/game.ts");
  const { makeJewel } = await vite.ssrLoadModule("/src/gems.ts");
  const { randomFor } = await vite.ssrLoadModule("/src/kingdom/land.ts");
  const { simulate } = await vite.ssrLoadModule("/src/adventureTactics.ts");
  const { dungeons } = await vite.ssrLoadModule("/src/modes.ts");
  const samples = Number(process.argv[2] ?? 100);
  for (const mode of dungeons) {
    for (const count of [2, 4]) {
      for (const cut of ["empty", "signet", "found", "perfect"]) {
        let wins = 0,
          actions = 0;
        for (let i = 1; i <= samples; i++) {
          const s = fresh(),
            rolls = randomFor(i * 9001);
          s.xp.fill(xpAtLevel(s, maxLevel));
          for (const owner of s.team) {
            for (let slot = 0; slot < 6; slot++) {
              const g = makeGear(slot, [2, 2, 1, 1, 3, 3][slot], 5, 3);
              s.gear.push({ ...g, main: slot % 3, plus: 12, owner, subs: [] });
            }
            const key = ["coalheart", "thornwake", "sunderspark", "vesper"][
              owner
            ];
            const arm = makeTreasure(key, 4, rolls);
            // Keep stars, family and ordinary stats matched across the controls.
            if (owner >= count) {
              delete arm.treasure;
              delete arm.roll;
            }
            s.gear.push({ ...arm, owner, weapon: weaponFor(owner) });
          }
          if (cut !== "empty") {
            const random = randomFor(3151 * i);
            const ring =
              cut === "signet"
                ? makeTreasure("signet", 4, random)
                : makeJewel("polaris", 4, random);
            if (cut === "perfect")
              ring.subs = [
                [1, 9],
                [3, 5],
              ];
            ring.owner = 1;
            s.gear.push(ring);
          }
          const b = simulate(s, 9, randomFor(i * 1447), mode);
          wins += Number(b.won);
          actions += b.frames.filter((f) => !!f.skill && !f.counter).length;
        }
        console.log(
          mode,
          count,
          cut,
          wins + "/" + samples,
          (actions / samples).toFixed(1),
        );
      }
    }
  }
} finally {
  await vite.close();
}
