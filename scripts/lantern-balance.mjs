// Pair the Ice Queen fights by reusing each party's exact health, road gifts
// and random roll. Swap two starting positions to isolate the escort effect.
import { createServer } from "vite";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
try {
  const load = (name) => v.ssrLoadModule("/src/kingdom/" + name + ".ts");
  const S = await load("sorties");
  const { deploy, layouts } = await load("tactics");
  const { adventures } = await load("adventures");
  const { names } = await v.ssrLoadModule("/src/game.ts");
  const tale = adventures.find((a) => a.key === "ember");
  const formations = Object.keys(layouts);
  const samples = Number(process.argv[2] ?? 40);
  const start = Number(process.argv[3] ?? 0);
  if (
    !Number.isSafeInteger(samples) ||
    samples < 1 ||
    !Number.isSafeInteger(start) ||
    start < 0
  )
    throw Error("Supply a sample count and optional starting seed index");
  function record(final, swap) {
    return {
      final,
      swap,
      fights: 0,
      won: 0,
      protectedWins: 0,
      wardSurvives: 0,
      whiteouts: 0,
      whiteoutHits: 0,
      chainHits: 0,
      earlyHits: 0,
      earlyWardLoss: 0,
    };
  }
  for (const early of formations) {
    const rows = formations.map((f) => record(f));
    if (early === "Spearhead")
      for (const slot of [0, 1, 2]) rows.push(record("Spearhead", slot));
    for (const captain of tale.captains)
      for (const first of [0, 1])
        for (const second of [0, 1])
          for (let n = start; n < start + samples; n++) {
            let run = S.embark(tale, captain, true, n * 2779731 + 313716);
            run.formation = early;
            for (const stop of [first, second]) {
              run = S.challenge(run, stop);
              const fight = S.sortieBattle(run);
              while (fight.turn) fight.advance();
              run = S.settleSortie(run, fight);
              if (run.result) break;
            }
            if (run.result) continue;
            const team = S.party(run),
              ward = team.indexOf(tale.ward);
            for (const r of rows) {
              const slots = deploy(team, layouts[r.final]);
              if (r.swap !== undefined)
                [slots[ward], slots[r.swap]] = [slots[r.swap], slots[ward]];
              const battle = S.challenge(
                { ...run, formation: r.final, slots },
                0,
              );
              const fight = S.sortieBattle(battle);
              while (fight.turn) fight.advance();
              const end = fight.frames.at(-1);
              r.fights++;
              if (fight.won) r.won++;
              if (end.hp[ward] > 0) {
                r.wardSurvives++;
                if (run.protected && fight.won) r.protectedWins++;
              }
              let hurt = false;
              for (const f of fight.frames) {
                if (f.hazard?.kind === "Whiteout") {
                  r.whiteouts++;
                  r.whiteoutHits += f.affected.filter((i) => i < 4).length;
                }
                if (f.actor !== 4) continue;
                for (const e of f.reactions ?? [])
                  if (e.kind === "storm")
                    r.chainHits += e.hits.filter((h) => h.unit < 4).length;
                if (f.round <= 3 && f.change[ward] < 0) hurt = true;
              }
              if (hurt) r.earlyHits++;
              if (fight.frames.some((f) => f.round <= 3 && !f.hp[ward]))
                r.earlyWardLoss++;
            }
          }
    for (const { swap, ...r } of rows)
      console.log(
        JSON.stringify({
          early,
          ...r,
          swap:
            swap === undefined
              ? undefined
              : swap === 0
                ? "Captain"
                : names[tale.companions[swap - 1]],
        }),
      );
  }
} finally {
  await v.close();
}
