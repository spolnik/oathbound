// Play two weeks with every alliance on each campaign. Exercise the real
// court turn queue and battle resolver, then resume each war from a snapshot.
import assert from "node:assert/strict";
import { createServer } from "vite";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
const load = (name) => v.ssrLoadModule("/src/kingdom/" + name + ".ts");
const original = Math.random;
try {
  const {
    startWorld,
    navigation,
    march,
    makeBattle,
    finishBattle,
    endDay,
    build,
  } = await load("world");
  const { randomFor } = await load("land");
  const { issueEdict, rulers, trialKeys } = await load("reign");
  const { readBookmark, encodeBookmark, snapshot } = await load("archives");
  const { pact, heraldry, otherCourt } = await load("diplomacy");
  const totals = {
    wars: 0,
    turns: 0,
    battles: 0,
    borders: 0,
    orders: 0,
    fallen: 0,
    restores: 0,
  };
  for (let chapter = 0; chapter < 6; chapter++) {
    for (let ally = 0; ally < 6; ally++) {
      const n = chapter * 6 + ally;
      Math.random = randomFor(991 + n * 317);
      const rules = {
        ally,
        ruler: rulers[n % 4],
        trials: trialKeys.filter((_, i) => n & (1 << i)),
      };
      let w = startWorld(
        chapter,
        false,
        true,
        undefined,
        "Charter" + n,
        4 + (n % 5),
        ally % 3 !== 0,
        ally % 3 === 2 ? "downs" : undefined,
        true,
        rules,
      );
      const tag = chapter + "/" + ally;
      assert.equal(pact(w, 0, 2).status, "Alliance", tag);
      assert.equal(w.sides[3].court.name, heraldry[otherCourt(ally)][0], tag);
      const resolve = () => {
        let guard = 0;
        while (w.pending) {
          assert.ok(++guard < 24, tag + " battle loop");
          totals.battles++;
          if (w.pending.type === "border") totals.borders++;
          const f = makeBattle(w, w.pending);
          while (f.turn) f.advance();
          finishBattle(w, f);
        }
      };
      for (let day = 1; day <= 14 && w.winner === undefined; day++) {
        assert.equal(w.day, day, tag);
        const p = w.sides[0];
        if (!p.work)
          for (const id of [1, 0, 2, 3, 7])
            if (!p.built.includes(id) && build(w, 0, id)) break;
        for (let turn = 0; turn < 3 && w.winner === undefined; turn++) {
          if (issueEdict(w)) totals.orders++;
          const nav = navigation(w, 0);
          const targets = [...nav.sites]
            .flatMap(([at, site]) => {
              if (site.owner === 0 || site.kind === "C" || site.next > w.day)
                return [];
              const path = nav.plan(at);
              return path?.today.length
                ? [
                    {
                      to: path.today.at(-1),
                      score: path.cost + site.level * 28,
                    },
                  ]
                : [];
            })
            .sort((a, b) => a.score - b.score);
          if (!targets.length || !march(w, 0, targets[0].to)) break;
          resolve();
        }
        if (w.winner === undefined) {
          endDay(w);
          resolve();
        }
        totals.turns++;
        if (day === 7 || day === 14) {
          const saved = await encodeBookmark(snapshot(w, tag));
          const restored = await readBookmark(saved);
          assert.deepEqual(
            restored.world.reign,
            JSON.parse(JSON.stringify(w.reign)),
            tag,
          );
          w = restored.world;
          totals.restores++;
        }
        assert.ok(!w.pending && !w.council.queue, tag);
        if (rules.trials.includes("lone"))
          assert.ok(!w.sides[0].companies?.length, tag);
      }
      totals.fallen += w.sides.slice(2).filter((s) => s.court.fallen).length;
      totals.wars++;
    }
    console.log("Realm", chapter + 1, JSON.stringify(totals));
  }
} finally {
  Math.random = original;
  await v.close();
}
