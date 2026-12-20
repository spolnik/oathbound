// Compare every captain and road combination with identical battle seeds.
import { createServer } from "vite";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
const load = (name) => v.ssrLoadModule("/src/kingdom/" + name + ".ts");
const S = await load("sorties");
const { adventures } = await load("adventures");
const samples = Number(process.argv[2] ?? 20);
try {
  for (const tale of adventures)
    for (const iron of [false, true]) {
      const totals = [0, 0, 0, 0],
        routes = [];
      for (const captain of tale.captains)
        for (const first of [0, 1])
          for (const second of [0, 1]) {
            let wins = 0;
            for (let seed = 0; seed < samples; seed++) {
              let run = S.embark(tale, captain, iron, seed * 2779731 + 313716);
              run.formation = process.argv[3] ?? run.formation;
              for (const b of [first, second, 0]) {
                if (
                  (run.route.length === 2 && run.hp.some((h) => h < 0.9)) ||
                  run.hp.some((h) => h < 0.45)
                )
                  run = S.makeCamp(run);
                run = S.challenge(run, b);
                const fight = S.sortieBattle(run);
                while (fight.turn) fight.advance();
                run = S.settleSortie(run, fight);
                if (fight.won) totals[run.route.length - 1]++;
                if (run.result) break;
              }
              if (run.result === "won") wins++;
              if (S.seals(run) === 3) totals[3]++;
            }
            routes.push(wins);
          }
      console.log(
        tale.key,
        iron ? "iron" : "story",
        "survival % by act, perfect %",
        totals.map((n) => Math.round((100 * n) / samples / 8)).join(" "),
        "wins by route",
        routes.join(" "),
      );
    }
} finally {
  await v.close();
}
