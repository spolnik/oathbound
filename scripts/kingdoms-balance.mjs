// A deliberately simple objective-first player for reproducible pacing comparisons.
// It uses the same economy, combat and routes as the game. It never opens a save.
import { createServer } from "vite";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  appType: "custom",
});
const original = Math.random;
try {
  const world = await server.ssrLoadModule("/src/kingdom/world.ts");
  const { campaign } = await server.ssrLoadModule("/src/kingdom/realms.ts");
  const { negotiate } = await server.ssrLoadModule("/src/kingdom/diplomacy.ts");
  const { randomFor } = await server.ssrLoadModule("/src/kingdom/land.ts");
  const { scoutReach, exposedApproach } = await server.ssrLoadModule(
    "/src/kingdom/exposure.ts",
  );
  const option = (key) =>
    process.argv
      .find((arg) => arg.startsWith("--" + key + "="))
      ?.slice(key.length + 3);
  const seed = option("map-seed") ?? "";
  const rolls = Number(option("roll-seed") ?? 8112);
  if (!Number.isSafeInteger(rolls)) throw Error("Use an integer --roll-seed");
  const cautious = process.argv.includes("--cautious");
  const huntOpening = process.argv.includes("--hunt-opening");
  const { huntRoads } = await server.ssrLoadModule("/src/kingdom/huntRoads.ts");
  const meetings = new WeakMap();
  function fight(w, finals) {
    while (w.pending) {
      if (w.pending.type === "last") finals[w.pending.attacker]++;
      const f = world.makeBattle(w, w.pending);
      while (f.turn) f.advance();
      // In field battles the western company occupies the friendly slots
      // whichever side initiated. Record gear before the spoils transfer.
      if (w.pending.type === "field" && !meetings.has(w)) {
        const [west, east] = w.sides.map(
          ({ save }) =>
            save.gear.filter(
              (g) => g.owner !== null && save.team.includes(g.owner),
            ).length,
        );
        meetings.set(w, { day: w.day, won: f.won ? 0 : 1, west, east });
      }
      world.finishBattle(w, f);
    }
  }
  function advance(w, finals) {
    const p = w.sides[0];
    const routes = world.navigation(w, 0);
    const reach = cautious || huntOpening ? scoutReach(w, 0, routes) : [];
    const hunt =
      huntOpening && !world.gearSites(w).length && !world.ready(w, 0)
        ? huntRoads(w, routes, reach).find((road) => road.ready)?.at
        : undefined;
    let best = -Infinity,
      target;
    for (const [at, path] of world.paths(w, 0, routes)) {
      if (!path.length) continue;
      const v = w.map[at],
        kind = world.encounterAt(w, 0, at, cautious);
      const goal =
        v?.kind === campaign[w.chapter].aim &&
        v.next <= w.day &&
        !p.seals.includes(at);
      const unsafe =
        cautious &&
        kind !== "gate" &&
        (world.scoutClash(w, 0, at)?.risk === "Outmatched" ||
          exposedApproach(routes, reach, 0, at));
      const priority =
        (at === hunt ? 45 : 0) +
        (unsafe ? -100 : 0) +
        (kind === "gate" ? 500 : 0) +
        (world.ready(w, 0) ? (at % 9) * 13 : 0) +
        (goal ? 33 : 0) +
        (kind ? 12 : 0) +
        (v?.owner === null ? 4 : 0) +
        (v?.owner === 1 ? 10 : 0) -
        path.length * 0.2 -
        (kind && world.difficulty(w, at) > p.wins + 3 ? 22 : 0) +
        Math.random();
      if (priority > best) {
        best = priority;
        target = at;
      }
    }
    if (w.wonder) {
      if (w.wonder.at === p.position) return false;
      const at = w.wonder.at;
      const step = world.approach(w, routes, at);
      target = routes.plan(at) ? at : (step?.at ?? target);
    }
    if (target === undefined) return false;
    const dest = routes.plan(target)?.today.at(-1);
    if (dest === undefined || !world.march(w, 0, dest)) return false;
    fight(w, finals);
    return true;
  }
  const actions = process.argv.includes("--single-move") ? 1 : 3;
  function run(chapter, count, trial, house, rivalHouse) {
    const w = world.startWorld(
      chapter,
      false,
      false,
      house,
      seed || (count > 2 ? "Forest" + trial : ""),
      count,
      false,
      undefined,
      false,
      undefined,
      rivalHouse,
    );
    const finals = [0, 0];
    const ready = [0, 0];
    let tenth;
    if (w.council) negotiate(w, 2, "Alliance");
    for (let day = 1; day <= 90 && w.winner === undefined; day++) {
      world.govern(w, 0);
      if (w.council && day >= 8)
        for (let k = 3; k < count; k++) negotiate(w, k, "War");
      for (
        let move = 0;
        move < actions && w.sides[0].moves && w.winner === undefined;
        move++
      )
        if (!advance(w, finals)) break;
      if (w.winner === undefined) world.endDay(w);
      fight(w, finals);
      for (const s of [0, 1])
        if (!ready[s] && world.ready(w, s)) ready[s] = day;
      if (day === 10) tenth = w.sides.slice(0, 2).map((p) => p.wins);
    }
    return {
      first: meetings.get(w),
      ready,
      finals,
      tenth,
      wonder: !!w.wonder?.complete,
      day: w.day,
      won: w.winner,
      player: w.sides[0].castleTier ?? 1,
      rival: w.sides[1].castleTier ?? 1,
      paths: w.sides.slice(0, 2).map((p) => p.society.tradition?.path),
      districts: w.sides.slice(0, 2).map((p) => p.society.district),
      recruits: w.sides
        .slice(0, 2)
        .map((p) => Object.keys(p.society.calls ?? {})),
      ranks: w.sides.slice(0, 2).map((p) => p.society.tradition?.rank ?? 0),
    };
  }
  const rows = [];
  if (process.argv.includes("--factions")) {
    const { banners } = await server.ssrLoadModule("/src/kingdom/economy.ts");
    const full = process.argv.includes("--all-maps");
    // Rotate maps across all ordered pairs. Both seats use the regular economic AI.
    for (const [i, house] of banners.entries()) {
      for (const [j, other] of banners.entries()) {
        for (const chapter of full
          ? campaign.keys()
          : [(i + j) % campaign.length]) {
          Math.random = randomFor(
            rolls + chapter * 61 + Math.min(i, j) * 7 + Math.max(i, j),
          );
          const game = run(chapter, 2, 0, house, other);
          rows.push({ house, other, chapter, ...game });
        }
      }
      console.log(house, "complete");
    }
    const report = banners.map((h) => {
      const asFirst = rows.filter((g) => g.house === h),
        asSecond = rows.filter((g) => g.other === h);
      const wars = [...asFirst, ...asSecond];
      const paths = [
        ...asFirst.map((g) => g.paths[0]),
        ...asSecond.map((g) => g.paths[1]),
      ];
      return {
        house: h,
        playerWins: asFirst.filter((g) => g.won === 0).length,
        rivalWins: asSecond.filter((g) => g.won === 1).length,
        unresolved: wars.filter((g) => g.won === undefined).length,
        civic: paths.filter((x) => x === "civic").length,
        martial: paths.filter((x) => x === "martial").length,
        undecided: paths.filter((x) => !x).length,
        districts: ["civic", "martial"]
          .map(
            (path) =>
              asFirst.filter((g) => g.districts[0] === path).length +
              asSecond.filter((g) => g.districts[1] === path).length,
          )
          .join("/"),
        orders: [1, 2, 3]
          .map(
            (t) =>
              asFirst.filter((g) => g.recruits[0].includes(String(t))).length +
              asSecond.filter((g) => g.recruits[1].includes(String(t))).length,
          )
          .join("/"),
        topTier:
          asFirst.filter((g) => g.ranks[0] === 3).length +
          asSecond.filter((g) => g.ranks[1] === 3).length,
      };
    });
    console.log("Classic Normal · 90 days maximum · " + rows.length + " wars");
    console.log("Player marches per day:", actions);
    console.log({ map: seed || "default", rolls, cautious, huntOpening });
    console.table(report);
    console.log(
      "Player victories",
      rows.filter((g) => g.won === 0).length,
      "rival victories",
      rows.filter((g) => g.won === 1).length,
      "unfinished",
      rows.filter((g) => g.won === undefined).length,
      "won by wonder",
      rows.filter((g) => g.wonder).length,
    );
    console.table(
      campaign.map(({ homeland }, chapter) => {
        const sample = rows.filter((g) => g.chapter === chapter);
        const days = sample
          .filter((g) => g.won !== undefined)
          .map((g) => g.day)
          .sort((a, b) => a - b);
        return {
          homeland,
          player: sample.filter((g) => g.won === 0).length,
          rival: sample.filter((g) => g.won === 1).length,
          unfinished: sample.length - days.length,
          byWonder: sample.filter((g) => g.wonder).length,
          earliest: days[0],
          median: days[Math.floor(days.length / 2)],
          latest: days.at(-1),
        };
      }),
    );
    console.table(
      campaign.flatMap(({ homeland }, chapter) => {
        const sample = rows.filter((g) => g.chapter === chapter && g.first);
        if (!sample.length) return [];
        const mean = (key) =>
          Number(
            (
              sample.reduce((n, g) => n + g.first[key], 0) / sample.length
            ).toFixed(1),
          );
        return [
          {
            homeland,
            firstClashes: sample.length,
            westWonFirst: sample.filter((g) => g.first.won === 0).length,
            sameWinner: sample.filter((g) => g.first.won === g.won).length,
            meanDay: mean("day"),
            westGear: mean("west"),
            eastGear: mean("east"),
          },
        ];
      }),
    );
    if (process.argv.includes("--wars")) {
      console.table(
        rows.map(
          ({
            house,
            other,
            chapter,
            day,
            won,
            tenth,
            ready,
            wonder,
            finals,
          }) => ({
            house,
            other,
            chapter,
            day,
            won,
            tenth: tenth?.join("/"),
            ready: ready.join("/"),
            wonder,
            finals: finals.join("/"),
          }),
        ),
      );
    }
  } else {
    for (const crowns of [2, 8]) {
      for (const [chapter, c] of campaign.entries()) {
        const games = Array.from({ length: 4 }, (_, trial) => {
          // Each scenario gets its own random stream. A longer game cannot skew the next one.
          Math.random = randomFor(
            782 + chapter * 31 + trial * 7 + crowns * 1000,
          );
          return run(chapter, crowns, trial);
        });
        const finished = games.filter((g) => g.won !== undefined);
        rows.push({
          crowns,
          capital: c.homeland,
          wins: games.filter((g) => g.won === 0).length,
          losses: games.filter((g) => g.won === 1).length,
          unresolved: games.length - finished.length,
          days: finished.map((g) => g.day).join(", "),
          tiers: finished.map((g) => g.player + "/" + g.rival).join(", "),
        });
      }
    }
    console.log(
      "Normal • four trials per row • 90 days maximum • final tiers shown as player / story rival for completed wars",
    );
    console.table(rows);
  }
} finally {
  Math.random = original;
  await server.close();
}
