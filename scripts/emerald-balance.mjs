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
const { knightLevel } = await v.ssrLoadModule("/src/game.ts");
const court = await load("emerald");
const original = Math.random;
function trial(seed, veteran, peace) {
  Math.random = randomFor(272392 + seed * 9299);
  const w = world.startWorld(
    3,
    veteran,
    false,
    undefined,
    seed ? "Bough" + seed : "",
    2,
    true,
  );
  const p = w.sides[0],
    b = w.emerald;
  const stats = {
    ...recoveryTrace(),
    seed,
    veteran,
    route: peace ? "Concord" : "Conquest",
    battles: 0,
    defeats: 0,
    idle: 0,
    bossAttempts: 0,
    sealed: 0,
    delays: 0,
  };
  const failed = new Map();
  function resolve() {
    while (w.pending) {
      const q = w.pending;
      if (q.type === "gate" && q.attacker === 0) stats.bossAttempts++;
      const f = world.makeBattle(w, q);
      while (f.turn) f.advance();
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
    for (const [i, r] of b.roads.entries()) {
      if (peace) {
        court.sign(w, i);
        if (court.breakSeal(w, i)) stats.sealed++;
        if (r.until && !court.asylum(w, i) && r.until <= w.day + 1)
          court.buyTime(w, i);
      } else if (
        (i === 2 ||
          court.cuts(w) < 1 ||
          (court.cuts(w) < 2 && b.roads[2].oath === "Cut")) &&
        r.oath !== "Cut"
      )
        court.roadWorks(w, i);
    }
    const candidates = court.envoys(w);
    if (candidates.length && court.welcome(w, candidates[0]))
      stats.recruited = w.day;
    if (peace && court.assemble(w)) stats.assembly = w.day;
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
    if (b.gathering && p.position === b.tree) return false;
    if (p.save.team.some((id) => p.defeatedOn?.[id]) && world.recallToCastle(w))
      return false;
    const objectives = peace
      ? b.roads.flatMap((r, i) => {
          const seat = court.houses[i].seat;
          return [
            ...(p.seals.includes(r.spring) ? [] : [r.spring]),
            ...(w.map[seat].owner === 0 || b.asylum === i ? [] : [seat]),
          ];
        })
      : court.palaceAccess(w, 0)
        ? []
        : b.roads.flatMap((r, i) =>
            r.oath === "Cut" ||
            (i !== 2 && court.cuts(w) > 0 && b.roads[2].oath !== "Cut")
              ? []
              : [r.spring],
          );
    if (peace && (!p.seals.includes(b.tree) || !objectives.length))
      objectives.push(b.tree);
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
        (type === "gate" && peace) ||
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
      const seal = kind === "H" && !p.seals.includes(id) && p.seals.length < 3;
      const value =
        (objectives.includes(id) ? 115 : 0) +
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
    act();
    world.govern(w, 0);
    let moved = false;
    for (const a of armies(p)) {
      if (w.winner !== undefined) break;
      if (activeId(p) !== a.id && !selectArmy(w, 0, a.id)) continue;
      act();
      if (
        p.save.team.some((id) => p.defeatedOn?.[id]) &&
        p.position === home[0]
      )
        continue;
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
      if (b.roads.some((r) => r.until)) stats.delays++;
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
    roads: b.roads.map((r) => r.oath),
    springs: b.roads.map((r) => p.seals.includes(r.spring)),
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
