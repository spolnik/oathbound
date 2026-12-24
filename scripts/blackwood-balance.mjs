// Paired Blackwood campaigns. No prepared levels, equipment, map knowledge
// or free movement. One script attempts the bell and the other the siege.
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
const bell = await load("blackwood");
const original = Math.random;
function trial(seed, veteran, silence) {
  Math.random = randomFor(272392 + seed * 9299);
  const w = world.startWorld(
    1,
    veteran,
    false,
    undefined,
    seed ? "Bramble" + seed : "",
    2,
    true,
  );
  const p = w.sides[0],
    b = w.bells;
  const stats = {
    ...recoveryTrace(),
    seed,
    veteran,
    route: silence ? "Silence" : "Coalition",
    battles: 0,
    defeats: 0,
    fallen: 0,
    risen: 0,
    firstFire: null,
    firstRescue: null,
    pledge: null,
    bossAttempts: 0,
    idle: 0,
  };
  const failed = new Map();
  function resolve() {
    while (w.pending) {
      const q = w.pending;
      if (q.bell || (q.type === "gate" && q.attacker === 0))
        stats.bossAttempts++;
      if (q.type === "last" && q.attacker === 1) world.hireRelief(w, 0);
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
    if (
      bell.fireShrine(
        w,
        p.position,
        seed % 2 && bell.lights(b) === 0 ? "shadow" : "dawn",
      )
    )
      stats.firstFire ??= w.day;
    if (b.rescued.length < 2) bell.rescueVillage(w, p.position);
    if (b.rescued.length) stats.firstRescue ??= w.day;
    const offers = bell.champions(w);
    const recruit =
      offers.find((id) => id === (silence ? 11 : 10)) ?? offers[0];
    if (recruit !== undefined && bell.swearChampion(w, recruit))
      stats.pledge = w.day;
    if (silence && bell.challengeBell(w)) resolve();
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
    const escort = bell.escorting(w) !== undefined;
    const objectives = escort
      ? [home[0], ...b.shrines.filter((i) => b.fires[i])]
      : silence
        ? b.shrines.filter((i) => !b.fires[i])
        : [];
    const known = bell.learned(w);
    if (silence && !escort)
      objectives.push(
        ...b.verses.filter((i) => !known.has(bell.districtFire(w, i))),
      );
    if (!objectives.length) objectives.push(silence ? b.source : home[1]);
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
        (type === "gate" && silence) ||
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
      const fire = b.shrines.includes(id) && !b.fires[id];
      const seal =
        kind === "R" &&
        (silence
          ? !known.has(bell.districtFire(w, id))
          : !p.seals.includes(id) && p.seals.length < 3);
      const village =
        !escort &&
        kind === "V" &&
        !b.rescued.includes(id) &&
        b.rescued.length < 2;
      const final = silence
        ? id === b.source &&
          bell.lights(b) === 3 &&
          known.size >= 2 &&
          (known.size === 3 || seal)
        : type === "gate";
      const value =
        (escort && objectives.includes(id) ? 220 : 0) +
        (nav.trappedBy === id ? 500 : 0) +
        (final ? 420 : 0) +
        (fire ? (silence ? 118 : 52) : 0) +
        (village ? (silence ? 46 : 100) : 0) +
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
    world.govern(w, 0);
    let moved = false;
    for (const a of armies(p)) {
      if (w.winner !== undefined) break;
      if (activeId(p) !== a.id && !selectArmy(w, 0, a.id)) continue;
      act();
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
      const rising = b.risen.length;
      world.endDay(w);
      resolve();
      stats.risen += Math.max(0, b.risen.length - rising);
      stats.fallen = Math.max(stats.fallen, b.graves.length);
    }
  }
  return {
    ...stats,
    day: w.day,
    winner: w.winner ?? "timeout",
    ending: b.ending ?? (w.winner === 1 ? "Defeat" : "Unresolved"),
    seals: p.seals.length,
    verses: bell.learned(w).size,
    flames: bell.lights(b),
    debt: bell.debt(b),
    families: b.rescued.length,
  };
}
try {
  const count = Number(process.argv[2] ?? 4),
    first = Number(
      process.argv[3]?.startsWith("--") ? 0 : (process.argv[3] ?? 0),
    );
  for (let seed = first; seed < first + count; seed++)
    for (const veteran of [false, true])
      for (const silence of [true, false])
        console.log(JSON.stringify(trial(seed, veteran, silence)));
} finally {
  Math.random = original;
  await v.close();
}
