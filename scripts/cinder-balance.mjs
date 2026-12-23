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
const ash = await load("cinder");
// Preserve the original wandering policy for comparisons with older trials.
const skipHeld = process.argv.includes("--skip-held");
const trace = process.argv.includes("--trace-recovery");
const waitForGear = process.argv.includes("--wait-for-gear");
const guardBell = process.argv.includes("--guard-bell");
const original = Math.random;
function trial(seed, veteran, peace) {
  Math.random = randomFor(272392 + seed * 9299);
  const w = world.startWorld(
    5,
    veteran,
    false,
    undefined,
    seed ? "Ember" + seed : "",
    2,
    true,
  );
  const p = w.sides[0],
    b = w.cinder;
  const initial = new Set(p.save.roster);
  const deployed = new Set();
  const stats = {
    ...recoveryTrace(),
    ...(skipHeld && { skipHeld }),
    ...(waitForGear && { held: 0 }),
    ...(guardBell && peace && { bellOrders: 0 }),
    travelOnly: 0,
    multipleCompanies: 0,
    fieldDefeats: 0,
    seed,
    veteran,
    route: peace ? "Chorus" : "Ashes",
    battles: 0,
    defeats: 0,
    idle: 0,
    bossAttempts: 0,
    hunts: 0,
    rallies: 0,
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
    for (const i of [0, 1, 2]) ash.swear(w, i);
    const offer = ash.ashOffers(w)[0];
    if (offer !== undefined) ash.acceptClan(w, offer);
    if (peace && ash.rally(w)) stats.rally = w.day;
    if (p.save.team.some((id) => p.defeatedOn?.[id])) return;
    const here = ash.activeClans(w).find((i) => ash.clans[i].at === p.position);
    for (const i of [0, 1]) {
      if (b.bonds[i].fate) continue;
      if (peace) {
        if (b.voices < (ash.broken(w) ? 84 : 40)) continue;
        if (here !== undefined && ash.sky(w, i).at !== p.position)
          ash.lure(w, i, here);
        ash.free(w, i);
      } else if (able(i)) {
        if (here !== undefined) ash.lure(w, i, here);
        if (ash.hunt(w, i)) {
          stats.hunts++;
          resolve();
          break;
        }
      }
    }
  }
  function able(i) {
    const lv =
      p.save.team.reduce((t, id) => t + knightLevel(p.save, id), 0) / 4;
    return lv >= ash.huntLevel(w, i) - 1;
  }
  function ride() {
    if (!left(p) || w.winner !== undefined) return false;
    const nav = world.navigation(w, 0),
      board = nav.board,
      targets = world.paths(w, 0, nav);
    let score = -Infinity,
      target;
    const level =
      p.save.team.reduce((t, id) => t + knightLevel(p.save, id), 0) /
      p.save.team.length;
    // Test committing the first company before ringing. Preserve all
    // normal scouting, forced battles and post-defeat restrictions.
    const defend =
      guardBell &&
      peace &&
      activeId(p) === 0 &&
      (b.rally ||
        (b.voices >= 145 &&
          ash.freed(w) === 2 &&
          ash.activeClans(w).length >= 2));
    if ((defend || b.rally) && p.position === ash.belfry) return false;
    if (p.save.team.some((id) => p.defeatedOn?.[id]) && world.recallToCastle(w))
      return false;
    const pledged = ash.activeClans(w);
    const objectives = ash.clans.flatMap(({ at }, i) =>
      w.map[at].owner !== 0 && (peace || pledged.length < 2) ? [at] : [],
    );
    if (peace && w.map[ash.belfry].owner !== 0) objectives.push(ash.belfry);
    for (const i of [0, 1]) {
      if (b.bonds[i].fate) continue;
      if (
        peace
          ? pledged.length >= 2 && b.voices >= (ash.broken(w) ? 84 : 40)
          : able(i)
      ) {
        objectives.push(ash.sky(w, i).at);
        if (!b.bonds[i].lure && p.wood >= 6)
          objectives.push(...pledged.map((i) => ash.clans[i].at));
      }
    }
    if (defend) {
      objectives.splice(0, objectives.length, ash.belfry);
      stats.bellOrders++;
    }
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
      // A partly scouted frontier can make a friendly village score higher
      // than finishing a multi-day march. Cross it freely, but don't turn
      // back for it unless there's a fight, drake, lure or forced move.
      if (
        skipHeld &&
        !type &&
        site.owner === 0 &&
        !objectives.includes(id) &&
        nav.trappedBy !== id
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

      const value =
        (objectives.includes(id) ? 115 : 0) +
        (nav.trappedBy === id ? 500 : 0) +
        (type === "gate" ? 500 : 0) +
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
  for (let turn = 0; turn < 120 && w.winner === undefined; turn++) {
    if (w.hall.freed || w.day >= 7) enlist(w, "rescue", rescue(w)[0]);
    for (const id of w.hall.oaths ?? []) enlist(w, "oath", id);
    act();
    const last = p.nextRally;
    world.govern(w, 0);
    if (p.nextRally !== last) stats.rallies++;
    if (trace && !stats.contact)
      (stats.opening ??= []).push({
        day: w.day,
        estates: [world.holdings(w, 0), world.holdings(w, 1)],
        positions: armies(p).map((a) => [a.id, a.position]),
      });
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
      // After losing a field battle, delay the next sortie while the
      // company has fewer than six pieces per knight. Never stay home
      // beyond the week, or sit out a final rally at the bell.
      const lastLoss = p.retreats?.[a.id]?.lost ?? p.fieldLosses?.[a.id];
      if (
        waitForGear &&
        lastLoss &&
        w.day < lastLoss.day + 7 &&
        !b.rally &&
        p.save.gear.filter((g) => p.save.team.includes(g.owner)).length <
          p.save.team.length * 6
      ) {
        stats.held++;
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
    voices: b.voices,
    crown: b.crown,
    bonds: b.bonds,
    sworn: b.sworn,
    clans: ash.activeClans(w),
    bell: w.map[ash.belfry].owner,
  };
}
try {
  const count = Number(process.argv[2] ?? 4),
    first = Number(
      process.argv[3]?.startsWith("--") ? 0 : (process.argv[3] ?? 0),
    );
  const focused = process.argv.includes("--veteran-chorus");
  for (let seed = first; seed < first + count; seed++)
    for (const veteran of focused ? [true] : [false, true])
      for (const peace of focused ? [true] : [true, false])
        console.log(JSON.stringify(trial(seed, veteran, peace)));
} finally {
  Math.random = original;
  await v.close();
}
