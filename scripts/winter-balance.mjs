// Race both strategies from an unmodified starting army under identical weather.
import {
  recordClash,
  recoveryTrace,
  recordEstateChanges,
} from "./field-recovery.mjs";
import { createServer } from "vite";
const v = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  appType: "custom",
});
const load = (name) => v.ssrLoadModule("/src/kingdom/" + name + ".ts");
const world = await load("world");
const { armies, activeId, selectArmy, left } = await load("armies");
const { randomFor, range } = await load("land");
const { production, home } = await load("realms");
const { rescue, enlist } = await load("tavern");
const { knightLevel } = await v.ssrLoadModule("/src/game.ts");
const snow = await load("winter");
const original = Math.random;
function trial(seed, veteran, evacuate) {
  Math.random = randomFor(272392 + seed * 9299);
  const w = world.startWorld(
    2,
    veteran,
    false,
    undefined,
    seed ? "Flurry" + seed : "",
    2,
    true,
  );
  const p = w.sides[0],
    b = w.winter;
  const stats = {
    ...recoveryTrace(),
    seed,
    veteran,
    route: evacuate ? "Exodus" : "Thaw",
    battles: 0,
    defeats: 0,
    idle: 0,
    bossAttempts: 0,
    breaches: 0,
    queenBreaches: 0,
    chances: 0,
    fieldDefeats: 0,
    fieldWins: 0,
    recalls: 0,
    rallies: 0,
    relief: 0,
    sabotage: 0,
    braced: 0,
    delays: 0,
  };
  const failed = new Map();
  function resolve() {
    while (w.pending) {
      const q = w.pending;
      if (q.type === "gate" && q.attacker === 0) stats.bossAttempts++;
      if (q.type === "last" && q.attacker === 0) stats.breaches++;
      if (q.type === "last" && q.attacker === 1) stats.queenBreaches++;
      const f = world.makeBattle(w, q);
      while (f.turn) f.advance();
      if (q.type === "field") {
        stats.contact ??= w.day;
        if (f.won) stats.fieldWins++;
        else stats.fieldDefeats++;
      }
      if (process.env.TRACE && ["field", "gate", "last"].includes(q.type))
        console.error(
          seed,
          veteran,
          stats.route,
          w.day,
          q.type,
          q.attacker,
          q.at,
          activeId(p),
          f.won,
          q.breach?.health.map((x) => Math.round(x * 100)).join(",") ?? "",
        );
      if (!f.won) {
        stats.defeats++;
        failed.set(q.at, w.day);
      }
      stats.battles++;
      recordClash(stats, w, q, f);
      recordEstateChanges(stats, w, production);
      world.finishBattle(w, f);
    }
    recordEstateChanges(stats, w, production);
  }
  function act() {
    if (w.pending || w.winner !== undefined) return;
    const camp = snow
      .occupiedValleys(w)
      .find((i) => snow.campDay(w, i) <= w.day);
    const siegePrep =
      p.wins >= world.siegeWins(w, 0) &&
      world.holdings(w, 0) >= 5 &&
      w.day >= snow.watchEnd(w.day) - 3;
    if (!evacuate && siegePrep && snow.signalWatch(w)) stats.relief++;
    else if (
      camp !== undefined &&
      !snow.thaw(w.day) &&
      snow.signalWatch(w, camp)
    )
      stats.sabotage++;
    for (const [i, lane] of b.lanes.entries()) {
      if (!evacuate || lane.stage >= 2) continue;
      if (
        snow.waitingOn(w, lane)?.startsWith("Snowbound") &&
        snow.brace(w, lane.bridge)
      )
        stats.braced++;
      snow.sendSleds(w, i);
    }
    const guides = snow.recruits(w);
    if (guides.length && snow.enlistGuide(w, guides[0]))
      stats.recruited = w.day;
  }
  function ride() {
    const nav = world.navigation(w, 0),
      board = nav.board,
      targets = world.paths(w, 0, nav);
    let score = -Infinity,
      target;
    const level =
      p.save.team.reduce((t, id) => t + knightLevel(p.save, id), 0) /
      p.save.team.length;
    const objectives = evacuate
      ? b.lanes.flatMap((l) =>
          l.stage >= 2
            ? []
            : [
                ...l.beacons.filter((i) => !p.seals.includes(i)),
                ...(w.map[l.village].owner !== 0 ? [l.village] : []),
                ...(!w.clearedSites?.[l.bridge] ? [l.bridge] : []),
              ],
        )
      : [];
    if (!evacuate && p.seals.length < 2)
      objectives.push(
        ...b.lanes.flatMap((l) =>
          l.beacons.filter((i) => !p.seals.includes(i)),
        ),
      );
    if (!objectives.length) objectives.push(evacuate ? home[0] : home[1]);
    const distance = (id) =>
      Math.min(
        ...objectives.map((i) => range(board.at(id), board.at(i), board.cols)),
      );
    for (const [id, path] of targets) {
      if (!path.length || !nav.plan(id)?.today.length) continue;
      const site = world.siteAt(w, id);
      if (!site) continue;
      const type = world.encounterAt(w, 0, id, true);
      if (
        (type === "gate" && evacuate) ||
        (type === "field" && world.avoidClash(w, 0, id))
      )
        continue;
      const kind = site.kind;
      const front =
        id < w.map.length
          ? [...world.reach(w.map, [id], 2)].filter((x) => !p.seen.includes(x))
              .length
          : 0;
      const danger = type
        ? world.difficulty(w, id) + (["D", "F", "T"].includes(kind) ? 3 : 0)
        : 0;
      const seal = kind === "T" && !p.seals.includes(id) && p.seals.length < 2;
      const value =
        (objectives.includes(id) && evacuate ? 115 : 0) +
        (nav.trappedBy === id ? 500 : 0) +
        (type === "gate" ? 500 : 0) +
        (seal ? 71 : 0) +
        (production[kind] && site.owner !== 0 ? 29 : 0) +
        (type ? 12 : 0) +
        Math.min(16, front) * 3 +
        (distance(p.position) - distance(id)) * 1.6 +
        (site.kind === "P" && type ? 30 : 0) -
        nav.dist[board.at(id)] / 24 -
        Math.max(0, danger - level - 1) * 25 -
        ((failed.get(id) ?? -10) + 4 > w.day ? 190 : 0);
      if (value > score) {
        score = value;
        target = id;
      }
    }
    if (target === undefined) return false;
    const to = nav.plan(target).today.at(-1);
    if (!world.march(w, 0, to)) return false;
    resolve();
    act();
    return true;
  }
  for (let turn = 0; turn < 100 && w.winner === undefined; turn++) {
    if (w.hall.freed || w.day >= 7) enlist(w, "rescue", rescue(w)[0]);
    for (const id of w.hall.oaths ?? []) enlist(w, "oath", id);
    selectArmy(w, 0, 0);
    act();
    const last = p.nextRally;
    world.govern(w, 0);
    if (p.nextRally !== last) stats.rallies++;
    if (world.ready(w, 0)) stats.chances++;
    if (process.env.TRACE && !evacuate && veteran && w.day % 4 === 3)
      console.error(
        "day",
        w.day,
        ...w.sides
          .slice(0, 2)
          .map((s, side) =>
            [
              s.position,
              s.wins,
              s.seals.length,
              world.holdings(w, side),
              s.save.team.map((id) => knightLevel(s.save, id)).join("-"),
              s.save.gear.length,
            ].join("/"),
          ),
      );
    let moved = false;
    for (const a of armies(p)) {
      if (w.winner !== undefined) break;
      if (activeId(p) !== a.id && !selectArmy(w, 0, a.id)) continue;
      act();
      if (p.save.team.some((id) => p.defeatedOn?.[id])) {
        if (world.recallToCastle(w)) stats.recalls++;
        continue;
      }
      for (
        let step = 0;
        step < 4 && w.winner === undefined && left(p);
        step++
      ) {
        if (!ride()) break;
        moved = true;
      }
    }
    if (!moved) stats.idle++;
    if (w.winner === undefined) {
      selectArmy(w, 0, 0);
      if (b.lanes.some((l) => l.stage === 1 && snow.waitingOn(w, l)))
        stats.delays++;
      world.endDay(w);
      resolve();
    }
  }
  return {
    ...stats,
    day: w.day,
    winner: w.winner ?? "timeout",
    ending: b.ending ?? (w.winner === 1 ? "Defeat" : "Unresolved"),
    seals: p.seals.length,
    lights: b.lanes.map((l) => snow.lit(w, l)),
    stages: b.lanes.map((l) => l.stage),
  };
}
try {
  const count = Number(process.argv[2] ?? 4),
    first = Number(
      process.argv[3]?.startsWith("--") ? 0 : (process.argv[3] ?? 0),
    );
  for (let seed = first; seed < first + count; seed++)
    for (const veteran of [false, true])
      for (const evacuate of [true, false])
        console.log(JSON.stringify(trial(seed, veteran, evacuate)));
} finally {
  Math.random = original;
  await v.close();
}
