// Race both strategies from an unmodified starting army against the same rival.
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
const { keepTier } = await load("town");
const { knightLevel, ranks } = await v.ssrLoadModule("/src/game.ts");
const rail = await load("karth");
const depths = await load("depths");
const original = Math.random;
function trial(seed, veteran, peace) {
  Math.random = randomFor(272392 + seed * 9299);
  const w = world.startWorld(
    4,
    veteran,
    false,
    undefined,
    seed ? "Seam" + seed : "",
    2,
    true,
  );
  const p = w.sides[0],
    b = w.karth;
  const initial = new Set(p.save.roster);
  const deployed = new Set();
  const stats = {
    ...recoveryTrace(),
    travelOnly: 0,
    multipleCompanies: 0,
    fieldDefeats: 0,
    seed,
    veteran,
    route: peace ? "Strike" : "Breach",
    battles: 0,
    defeats: 0,
    idle: 0,
    bossAttempts: 0,
    sorties: 0,
    switches: 0,
    guardLoss: 0,
  };
  const failed = new Map();
  function resolve() {
    while (w.pending) {
      const q = w.pending;
      if (q.type === "gate" && q.attacker === 0) stats.bossAttempts++;
      if (q.type === "field") stats.contact ??= w.day;
      const f = world.makeBattle(w, q);
      if (q.attacker === 0 || q.type === "field" || q.type === "last")
        for (const id of f.ids.slice(0, 4))
          if (!initial.has(id)) deployed.add(id);
      while (f.turn) f.advance();
      if (!f.won) {
        stats.defeats++;
        if (q.type === "field") stats.fieldDefeats++;
        if (process.env.TRACE)
          console.error(
            w.day,
            q.at,
            q.type,
            q.attacker,
            p.position,
            p.save.team.map((id) => knightLevel(p.save, id)),
            p.save.gear.length,
          );
        if (q.underground !== undefined) stats.guardLoss++;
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
    rail.divert(w, peace ? "chains" : "bronze");
    for (const t of b.traffic)
      if (t.troops && t.node % 7 > 2) rail.brace(w, rail.junctions[t.line]);
    if (peace) {
      if (rail.strike(w)) stats.assembly = w.day;
    } else if (rail.castCannon(w)) stats.cannon = w.day;
    const pick = rail.guildOffers(w)[0];
    if (pick !== undefined) rail.enlistSmith(w, pick);
  }
  function goals() {
    const have = (i) => rail.held(w, i);
    return [
      ...rail.junctions.filter(
        (i) => !have(i) && (peace || rail.secured(w) < 2),
      ),
      ...(peace
        ? rail.halls.filter((i) => !have(i))
        : [...rail.forges, rail.foundry].filter((i) => !have(i))),
    ];
  }
  function underground() {
    if (!goals().length || !depths.entrance(w) || left(p) < 40) return;
    const level =
      p.save.team.reduce((n, id) => n + knightLevel(p.save, id), 0) / 4;
    if (level < 5 || p.save.team.some((id) => p.defeatedOn?.[id])) return;
    if (!depths.descend(w)) return;
    const list = depths.passages(w);
    const dist = (i, j) =>
      Math.abs((i % 7) - (j % 7)) +
      Math.abs(Math.floor(i / 7) - Math.floor(j / 7));
    for (let i = 0; i < 8 && w.depths?.party && goals().length; i++) {
      const target = list
        .filter((t) => !rail.held(w, t.id) && t.kind === "guard")
        .map((t) => ({ id: t.id, r: depths.railRoute(w, t.id) }))
        .filter(
          (t) =>
            t.r && t.r.spent <= left(p) && rail.railLevel(w, t.id) <= level + 1,
        )
        .sort(
          (a, b) =>
            a.r.spent -
            b.r.spent +
            80 *
              (Math.min(...goals().map((id) => dist(a.id, id))) -
                Math.min(...goals().map((id) => dist(b.id, id)))),
        )[0];
      if (!target || !depths.rideRail(w, target.id)) break;
      stats.sorties++;
      resolve();
      act();
    }
    if (!w.depths?.party) return;
    if (
      peace &&
      !rail.eastLift(w) &&
      rail.halls.every((id) => rail.held(w, id))
    ) {
      for (const id of rail.liftNodes.slice(3)) {
        if (depths.rideRail(w, id) && world.emerge(w)) {
          resolve();
          act();
          return;
        }
      }
    }
    if (!world.emerge(w, true)) throw Error("trapped");
  }
  function ride() {
    underground();
    if (!left(p) || w.winner !== undefined) return false;
    const nav = world.navigation(w, 0),
      board = nav.board,
      targets = world.paths(w, 0, nav);
    let score = -Infinity,
      target;
    const level =
      p.save.team.reduce((t, id) => t + knightLevel(p.save, id), 0) /
      p.save.team.length;
    if (b.strike && b.lifts.slice(3).includes(p.position)) return false;
    if (p.save.team.some((id) => p.defeatedOn?.[id]) && world.recallToCastle(w))
      return false;
    const objectives = [];
    const worthwhile = goals().some((id) => rail.railLevel(w, id) <= level + 1);
    if (worthwhile && left(p) >= 40) {
      objectives.push(
        ...b.lifts.filter(
          (at) =>
            at !== p.position && (w.map[at].owner === 0 || p.seals.length < 3),
        ),
      );
    }
    if (peace && !rail.eastLift(w) && level > 11 && !worthwhile)
      objectives.push(...b.lifts.slice(3));
    if (!objectives.length) objectives.push(home[1]);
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
        (type === "gate" && (peace || (failed.get(id) ?? -10) + 4 > w.day)) ||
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
      const seal = kind === "O" && !p.seals.includes(id) && p.seals.length < 3;
      const value =
        (objectives.includes(id) ? 115 : 0) +
        (nav.trappedBy === id ? 500 : 0) +
        (type === "gate" ? 500 : 0) +
        (seal ? 71 : kind === "O" && !p.seals.includes(id) ? 34 : 0) +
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
  const limit = process.argv.includes("--extended") ? 180 : 100;
  for (let turn = 0; turn < limit && w.winner === undefined; turn++) {
    if (w.hall.freed || w.day >= 7) enlist(w, "rescue", rescue(w)[0]);
    for (const id of w.hall.oaths ?? []) enlist(w, "oath", id);
    act();
    world.govern(w, 0);
    const before = stats.battles;
    let active = 0,
      moved = false;
    for (const a of armies(p)) {
      if (w.winner !== undefined) break;
      if (activeId(p) !== a.id && !selectArmy(w, 0, a.id)) continue;
      act();
      if (p.save.team.some((id) => p.defeatedOn?.[id])) {
        if (p.position !== home[0]) world.recallToCastle(w);
        continue;
      }
      const start = p.position;
      for (
        let step = 0;
        step < 4 && w.winner === undefined && left(p);
        step++
      ) {
        if (!ride()) break;
        moved = true;
      }
      if (p.position !== start) active++;
    }
    if (active > 1) stats.multipleCompanies++;
    if (moved && before === stats.battles) stats.travelOnly++;
    const recruits = p.save.roster.filter((id) => !initial.has(id));
    if (recruits.some((id) => ranks[id] >= 3)) stats.epic ??= w.day;
    if (recruits.some((id) => ranks[id] >= 4)) stats.legendary ??= w.day;
    if (keepTier(p) === 3) stats.citadel ??= w.day;
    if (!moved) stats.idle++;
    if (w.winner === undefined) {
      selectArmy(w, 0, 0);
      stats.switches = rail.secured(w);
      world.endDay(w);
      resolve();
    }
  }
  return {
    ...stats,
    deployed: [...deployed],
    day: w.day,
    winner: w.winner ?? "timeout",
    ending: b.ending ?? (w.winner === 1 ? "Defeat" : "Unresolved"),
    seals: p.seals.length,
    chains: rail.progress(w, "chains"),
    bronze: rail.progress(w, "bronze"),
    royal: rail.royalForge(w),
    intercepted: b.intercepted,
    delivered: b.delivered,
    guilds: rail.unionsReady(w),
    east: rail.eastLift(w),
    cleared: w.depths?.cleared,
  };
}
try {
  const count = Number(process.argv[2] ?? 4),
    first = Number(
      process.argv[3]?.startsWith("--") ? 0 : (process.argv[3] ?? 0),
    );
  for (let seed = first; seed < first + count; seed++)
    for (const veteran of [false, true])
      for (const peace of [true, false])
        console.log(JSON.stringify(trial(seed, veteran, peace)));
} finally {
  Math.random = original;
  await v.close();
}
