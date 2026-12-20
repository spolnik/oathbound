// Play two weeks (eight with --long) with every alliance in each campaign.
// Use --rival for the eastern starts. Exercise the real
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
    approach,
    govern,
    ready,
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
  const { pact, heraldry, otherCourt, flag, negotiate } =
    await load("diplomacy");
  const route = process.argv.includes("--accord")
    ? "accord"
    : process.argv.includes("--assault")
      ? "force"
      : undefined;
  const rival = !!route || process.argv.includes("--rival");
  // A single late war can be replayed beyond the normal cutoff.
  const only = process.argv.find((arg) => arg.startsWith("--case="))?.slice(7);
  if (only !== undefined) assert.match(only, /^(?:[0-9]|[12][0-9]|3[0-5])$/);
  const extended = process.argv.includes("--long");
  const days = route ? (extended ? 150 : 90) : extended ? 56 : 14;
  const { chooseClaim, pledged, supportsAccord } = await load("counterclaim");
  const { campaign, home } = await load("realms");
  // The baseline stays a load test. Only the governed player seeks victory.
  const governed = !!route || process.argv.includes("--governed");
  const totals = {
    wars: 0,
    turns: 0,
    battles: 0,
    borders: 0,
    orders: 0,
    fallen: 0,
    restores: 0,
    assaults: 0,
    rivalAssaults: 0,
    warsUnderSiege: 0,
    beaconCalls: 0,
    firstSieges: 0,
    firstSiegeWins: [0, 0],
    firstSiegeGuards: 0,
    wins: 0,
    losses: 0,
    accords: 0,
    frontier: 0,
    interruptions: 0,
    noSeals: 0,
    alliances: 0,
    scouts: 0,
  };
  for (let chapter = 0; chapter < 6; chapter++) {
    for (let ally = 0; ally < 6; ally++) {
      const n = chapter * 6 + ally;
      if (only !== undefined && String(n) !== only) continue;
      Math.random = randomFor(991 + n * 317);
      const rules = {
        ally,
        ...(rival ? { rival: true } : { ruler: rulers[n % 4] }),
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
      let besieged = false,
        marched = false;
      const resolve = () => {
        let guard = 0;
        while (w.pending) {
          assert.ok(++guard < 24, tag + " battle loop");
          totals.battles++;
          if (w.pending.type === "gate") {
            if (w.pending.attacker === 1) {
              totals.rivalAssaults++;
              if (!besieged) totals.warsUnderSiege++;
              besieged = true;
            } else {
              totals.assaults++;
              if (!marched) {
                totals.firstSieges++;
                for (const i of [0, 1])
                  totals.firstSiegeWins[i] += w.sides[i].wins;
                if (w.sides[1].garrison?.length) totals.firstSiegeGuards++;
                marched = true;
              }
            }
          }
          if (w.pending.type === "border") totals.borders++;
          const f = makeBattle(w, w.pending);
          while (f.turn) f.advance();
          finishBattle(w, f);
        }
      };
      for (let day = 1; day <= days && w.winner === undefined; day++) {
        assert.equal(w.day, day, tag);
        const p = w.sides[0];
        if (governed) govern(w, 0);
        else if (!p.work)
          for (const id of [1, 0, 2, 3, 7])
            if (!p.built.includes(id) && build(w, 0, id)) break;
        for (let turn = 0; turn < 3 && w.winner === undefined; turn++) {
          if (
            rival
              ? chooseClaim(w, route ?? (n % 2 ? "accord" : "force"))
              : issueEdict(w)
          )
            totals.orders++;
          const nav = navigation(w, 0);
          const c = campaign[chapter],
            siege = governed && route !== "accord" && ready(w, 0),
            talks = governed && w.mandate?.path === "accord";
          // Follow a visible objective to the first blocking army. Once talks
          // start, defend the seats rather than leave them to seek fresh fights.
          const goals =
            route && p.wins >= 6
              ? [
                  ...(siege ? [home[1]] : []),
                  ...(talks && pledged(w) < 2
                    ? w.mandate.sites.filter((id) => !supportsAccord(w, id))
                    : []),
                  ...(p.seals.length < c.target
                    ? [...nav.sites].flatMap(([at, v]) =>
                        v.kind === c.aim &&
                        v.next <= w.day &&
                        !p.seals.includes(at)
                          ? [at]
                          : [],
                      )
                    : []),
                ]
              : [];
          const priority = new Set();
          const scouts = new Set();
          let signed = false;
          for (const id of goals) {
            if (nav.plan(id)) {
              priority.add(id);
              continue;
            }
            const next = approach(w, nav, id);
            if (!next) continue;
            if (next.kind === "border") {
              const court = flag(w, next.at);
              if (court !== undefined && negotiate(w, court, "Alliance")) {
                totals.alliances++;
                signed = true;
                break;
              }
            } else if (next.kind === "scout") scouts.add(next.at);
            else priority.add(next.at);
          }
          if (signed) continue;
          if (route === "accord" && w.mandate.dawns > 0 && pledged(w) >= 2)
            break;
          const targets = [...nav.sites]
            .flatMap(([at, site]) => {
              const assault = siege && at === home[1];
              if (
                site.owner === 0 ||
                (site.kind === "C" && !assault) ||
                site.next > w.day
              )
                return [];
              const path = nav.plan(at);
              return path?.today.length
                ? [
                    {
                      to: path.today.at(-1),
                      score:
                        path.cost +
                        site.level * 28 -
                        (priority.has(at) ? 1200 : 0) -
                        (assault ? 2400 : 0) -
                        (governed &&
                        site.kind === c.aim &&
                        p.seals.length < c.target &&
                        !p.seals.includes(at)
                          ? 420
                          : 0) -
                        (talks && pledged(w) < 2 && w.mandate.sites.includes(at)
                          ? 600
                          : 0) -
                        (governed && w.marches?.sites.includes(at) ? 180 : 0),
                    },
                  ]
                : [];
            })
            .concat(
              [
                ...scouts,
                ...[...priority].filter((at) => !nav.sites.has(at)),
              ].flatMap((at) => {
                const path = nav.plan(at);
                return path?.today.length
                  ? [{ to: path.today.at(-1), score: path.cost - 1000 }]
                  : [];
              }),
            )
            .sort((a, b) => a.score - b.score);
          if (!targets.length || !march(w, 0, targets[0].to)) break;
          if (scouts.has(targets[0].to)) totals.scouts++;
          resolve();
        }
        const streak = w.mandate?.dawns;
        if (w.winner === undefined) {
          const beacon = w.sides[1].recalledWeek;
          endDay(w);
          resolve();
          if (beacon !== w.sides[1].recalledWeek) totals.beaconCalls++;
        }
        if (streak && !w.mandate?.dawns) totals.interruptions++;
        totals.turns++;
        if (day % 7 === 0 || w.winner !== undefined) {
          const saved = await encodeBookmark(snapshot(w, tag));
          const restored = await readBookmark(saved);
          assert.deepEqual(
            restored.world.reign,
            JSON.parse(JSON.stringify(w.reign)),
            tag,
          );
          if (rival) assert.deepEqual(restored.world.mandate, w.mandate, tag);
          w = restored.world;
          totals.restores++;
        }
        assert.ok(!w.pending && !w.council.queue, tag);
        if (rules.trials.includes("lone"))
          assert.ok(!w.sides[0].companies?.length, tag);
      }
      totals.fallen += w.sides.slice(2).filter((s) => s.court.fallen).length;
      if (route && w.winner === undefined) {
        const p = w.sides[0];
        if (p.seals.length < campaign[chapter].target) totals.noSeals++;
        console.log(
          "Unfinished",
          tag,
          p.wins,
          "wins",
          p.seals.length,
          "seals",
          pledged(w),
          "seats",
        );
      }
      totals.wars++;
      if (w.winner === 0) totals.wins++;
      if (w.winner === 1) totals.losses++;
      if (w.mandate?.peace) totals.accords++;
      if (w.marches?.winner !== undefined) totals.frontier++;
    }
    console.log("Realm", chapter + 1, JSON.stringify(totals));
  }
} finally {
  Math.random = original;
  await v.close();
}
