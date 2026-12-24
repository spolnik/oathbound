// Compare four opening strategies on identical maps and random streams.
// Use normal game rules, including losses, fog, available funds and rival turns.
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
const { countermarch } = await load("countermarch");
const traceHunts = process.argv.includes("--trace-hunts");
const useCover = process.argv.includes("--cover");
const { scoutReach, exposedApproach, marchRisk, checkedStop } =
  await load("exposure");
const careful = process.argv.includes("--cautious");
const reinforced = process.argv.includes("--reinforced");
const traceSieges = process.argv.includes("--trace-sieges");
const normalOnly = process.argv.includes("--normal");
const traceFields = process.argv.includes("--trace-fields");
const traceOaths = process.argv.includes("--oaths");
const { banners } = await load("economy");
const strategies = ["Builder", "Raider", "Diplomat", "Blockader"];
const traceRecruits = process.argv.includes("--trace-recruits");
const { musterRoll } = await load("roll");
const only = process.argv.find((arg) => arg.startsWith("--case="))?.slice(7);
const mail = process.argv.includes("--letters");
const regional = mail || process.argv.includes("--stories");
const { royalPost, interceptLetter, takeLetter, deliverLetter, knownLetters } =
  await load("letters");
const limit = process.argv.includes("--extended") ? 180 : 90;
const {
  stories,
  destination: storyGoal,
  optionsFor,
  resolveStory,
} = await load("valleys");
const { armies, selectArmy, left, activeId } = await load("armies");
const { production, home } = await load("realms");
const { randomFor, range, land } = await load("land");
const { ranks, knightLevel } = await v.ssrLoadModule("/src/game.ts");
const { enlist, rescue } = await load("tavern");
const { chooseRoad } = await load("ironhold");
const {
  appeal,
  appealOptions,
  charterTargets,
  grantCharter,
  refusesVote,
  promiseSeat,
  proclaim,
  delegates,
  secureMajority,
  carryingVote,
} = await load("crown");
const { atBlockade, imported } = await load("relief");
const { fortify, hidden, support } = await load("warfare");
const { keepTier, buildingLevel } = await load("buildingLevel");
const { fastestInterception } = await load("interception");
const { rallyOrder } = await load("rally");
const original = Math.random;

function trial(seed, veteran, strategy) {
  Math.random = randomFor(9862 + seed * 7129);
  // For each strategy every seven seeds put each house in each seat
  // once. Every block rotates the rival without changing the map RNG.
  const west = (seed + strategies.indexOf(strategy)) % banners.length;
  const east =
    (west +
      1 +
      strategies.indexOf(strategy) +
      Math.floor(seed / banners.length)) %
    banners.length;
  const w = world.startWorld(
    0,
    veteran,
    false,
    traceOaths ? banners[west] : undefined,
    seed ? "Highroad" + seed : "",
    2,
    true,
    undefined,
    false,
    undefined,
    traceOaths ? banners[east] : undefined,
  );
  const [p, r] = w.sides,
    c = w.road,
    o = w.opening;
  const stats = {
    ...recoveryTrace(),
    seed,
    strategy,
    veteran,
    contact: null,
    invasion: null,
    epic: null,
    legend: null,
    fieldedEpic: null,
    fieldedLegend: null,
    dragonTries: 0,
    peakVotes: [0, 0],
    peakPledges: [0, 0],
    firstSiege: null,
    firstBlockade: null,
    sieges: 0,
    defended: 0,
    firstBreach: null,
    relief: 0,
    fieldDefeats: 0,
    repeatWithinThreeDays: 0,
    rallied: [0, 0],
    ralliesWon: [0, 0],
    firstField: null,
    firstFieldLoss: null,
    fieldRecovery: null,
    lossesAfterRout: 0,
    avoided: 0,
    shortStops: 0,
    withdrawals: 0,
    veteranParty: null,
    ownBlockade: null,
    firstTierTwo: null,
    againstGate: null,
    escortDays: 0,
    firstRecovery: null,
    previousSite: null,
    repeatLosses: 0,
    second: null,
    third: null,
    stone: null,
    firstLoss: null,
    losses: 0,
    dragon: null,
    dragonWon: null,
    idle: 0,
    travel: 0,
  };
  const buildCamp = strategy === "Builder",
    raid = strategy === "Raider",
    diplomat = strategy === "Diplomat",
    blockade = strategy === "Blockader";
  function visitDistricts() {
    if (!regional) return;
    const post = mail && royalPost(w);
    if (post && !post.next) {
      const preferred = raid ? "range" : diplomat ? "hart" : "pie";
      interceptLetter(
        w,
        post.available.find((e) => e.id === preferred)?.id ??
          post.available[0].id,
      );
    }
    if (mail)
      for (const e of knownLetters(w)) {
        if (e.from === p.position) takeLetter(w, e.id);
        if (!w.letters?.[e.id] || w.letters[e.id].choice !== undefined)
          continue;
        for (const [i, r] of e.paths.entries()) {
          if (r.at !== p.position) continue;
          if (r.needs === "fort") fortify(w, 0, r.at);
          if (r.needs === "pledge") promiseSeat(w, 0, r.at);
          deliverLetter(w, e.id, i);
        }
      }
    for (const e of stories(w)) {
      const opt = optionsFor(w, e).filter((c) => !c.reason);
      if (!opt.length) continue;
      // Use spare funds for heirlooms. Keep construction and emergency
      // money available, and send a separate company to fetch letters.
      const support = !raid && p.save.gold >= 500;
      const preferService =
        (!raid && ["abbey", "mill", "city", "river"].includes(e.key)) ||
        (blockade && e.key === "estates") ||
        (raid && e.key === "gate");
      const priorities = [
        support ? "invest" : "collect",
        support ? "help" : "salvage",
        preferService ? "service" : "gear",
        "visit",
      ];
      const pick = opt.find((c) => priorities.includes(c.order)) ?? opt.at(-1);
      resolveStory(w, e.key, pick.order);
    }
  }
  function decisions() {
    if (w.winner !== undefined || w.pending) return;
    if (p.position === o.mill && !o.millChoice)
      chooseRoad(w, diplomat ? "repair" : "lumber");
    if (p.position === o.payroll && !o.purse)
      chooseRoad(w, diplomat ? "escort" : "seize");
    if (w.hall.freed || w.day >= 7) enlist(w, "rescue", rescue(w)[0]);
    for (const id of w.hall.oaths ?? []) enlist(w, "oath", id);
    // Each opening can defend against a hostile coronation without seeking
    // the crown itself. Only fund the first available seat needed for a hearing.
    if (c.ceremony?.side === 1 && !c.appeals?.[0]) {
      if (!delegates(w, 0).length) {
        for (const at of c.seats)
          if (promiseSeat(w, 0, at) && delegates(w, 0).length) break;
      }
      const opt = appealOptions(w, 0);
      if (opt?.from.length && opt.targets.length)
        appeal(w, 0, opt.from[0], opt.targets[0]);
    }
    if (c.ceremony?.side === 1) {
      const [at] = charterTargets(w, 0);
      if (at !== undefined) grantCharter(w, 0, at);
    }
    visitDistricts();
    if (blockade) {
      // Hold the grain villages with militia while the main company hunts
      // the relief force. Do not call a council during this experiment.
      for (const id of c.supply[1])
        if (w.map[id].owner === 0) fortify(w, 0, id);
      return;
    }
    for (const id of c.seats)
      if (diplomat || w.day >= 21) promiseSeat(w, 0, id);
    if (diplomat) secureMajority(w, 0);
    proclaim(w, 0);
  }
  let marchOrder;
  function resolve() {
    while (w.pending) {
      const q = w.pending,
        day = w.day;
      const dragon =
        q.type === "neutral" && world.siteAt(w, q.at)?.kind === "D";
      if (dragon) stats.dragonTries++;
      if (q.type === "gate") {
        stats.firstSiege ??= day;
        if (!q.attacker)
          stats.againstGate ??= {
            tier: keepTier(p),
            villages: c.supply[1].filter((id) => w.map[id].owner === 0).length,
            cover: !!c.mantlets?.[0],
          };
        stats.sieges++;
        if (q.attacker) stats.defended++;
      }
      if (q.type === "last") {
        stats.firstBreach ??= day;
        if (q.breach?.camp !== undefined) stats.camp ??= day;
        if (q.breach?.health.includes(0)) stats.outnumbered ??= day;
      }
      if (q.type === "field" && c.supply.flat().includes(q.at)) stats.relief++;
      if (q.type === "last" && q.attacker === 1) world.hireRelief(w, 0);
      const f = world.makeBattle(w, q);
      while (f.turn) f.advance();
      if (traceSieges && (q.type === "gate" || q.type === "last")) {
        const d = 1 - q.attacker;
        const militia = q.type === "gate" && !w.sides[d].garrison?.length;
        const won = militia ? f.won : f.won === (q.attacker === 0);
        const snapshot = (side, offset) => {
          const team = f.ids.slice(offset, offset + 4);
          const lord = w.sides[side];
          return {
            team,
            tier: keepTier(lord),
            level: team.map((id) =>
              militia && side === d
                ? world.difficulty(w, q.at)
                : knightLevel(lord.save, id),
            ),
            gear:
              militia && side === d
                ? 0
                : lord.save.gear.filter((g) => team.includes(g.owner)).length,
            hurt:
              militia && side === d
                ? 0
                : team.filter((id) => world.wounded(w, side, id)).length,
            hp: f.frames
              .at(-1)
              .hp.slice(offset, offset + 4)
              .map((v, i) => Math.round((v * 100) / f.units[i + offset].hp)),
          };
        };
        const first = militia ? 0 : q.attacker * 4;
        (stats.siegeTrace ??= []).push({
          day,
          type: q.type,
          attacker: q.attacker,
          won,
          militia,
          relief: world.keepRelief(w, d),
          emergency: !!q.breach?.emergency,
          recall: w.sides[d].recalledWeek,
          support: support(w, d, q.at).length,
          repulses: c.repulses?.[d] ?? 0,
          roads: c.supply[d].filter((id) => w.map[id].owner !== q.attacker)
            .length,
          camp: q.breach?.camp,
          cover: !!c.mantlets?.[q.attacker],
          start: q.breach?.health.map((h) => Math.round(h * 100)),
          assault: snapshot(q.attacker, first),
          defense: snapshot(d, 4 - first),
        });
      }
      for (const id of f.ids.slice(0, 4)) {
        if (initial.includes(id) || !p.save.roster.includes(id)) continue;
        if (ranks[id] >= 3) stats.fieldedEpic ??= day;
        if (ranks[id] >= 4) stats.fieldedLegend ??= day;
      }
      if (q.type === "field") {
        const previous = p.retreats?.[activeId(p)]?.lost;
        if (!f.won && previous && w.day - previous.day <= 3)
          stats.repeatWithinThreeDays++;
        if (traceFields) {
          const b = land(w.chapter, w.seed, w.grand);
          const rows = [p, r].map((lord, s) => {
            const team = lord.save.team;
            const prev = lord.retreats?.[activeId(lord)];
            return {
              id: activeId(lord),
              team,
              lv: team.map((id) => knightLevel(lord.save, id)),
              hurt: team.filter((id) => world.wounded(w, s, id)).length,
              gear: lord.save.gear.filter((g) => team.includes(g.owner)).length,
              recovery: prev?.lost ? w.day - prev.lost.day : null,
              refuge: prev?.at,
              pos: lord.position,
              fromHome: range(b.at(q.at), b.at(home[s]), b.cols),
              rally: rallyOrder(w, s)?.order,
            };
          });
          (stats.fields ??= []).push({
            day,
            at: q.at,
            attacker: q.attacker,
            won: f.won,
            counter: countermarch(w, q.at),
            ...(q.attacker === 0 && marchOrder ? { marchOrder } : {}),
            hp: f.frames
              .at(-1)
              .hp.map((v, i) =>
                v > 0 ? Math.max(1, Math.round((100 * v) / f.units[i].hp)) : 0,
              ),
            rows,
          });
        }
        stats.firstField ??= f.won ? "won" : "lost";
        if (!f.won) stats.firstFieldLoss ??= day;
        if (f.won && stats.firstFieldLoss) stats.fieldRecovery ??= day;
        for (const s of [0, 1]) {
          if (!rallyOrder(w, s)) continue;
          stats.rallied[s]++;
          if (f.won === (s === 0)) stats.ralliesWon[s]++;
        }
      }
      if (!f.won && stats.previousSite === q.at) stats.repeatLosses++;
      stats.previousSite = f.won ? null : q.at;
      if (f.won && stats.fieldDefeats) stats.firstRecovery ??= day;
      if (!f.won && stats.fieldDefeats) stats.lossesAfterRout++;
      if (!f.won && q.type === "field") stats.fieldDefeats++;
      if (!f.won) {
        stats.losses++;
        stats.firstLoss ??= day;
      }
      if (dragon) {
        stats.dragon ??= day;
        if (f.won) stats.dragonWon ??= day;
      }
      if (q.type === "field") stats.contact ??= day;
      if (q.attacker === 1) stats.invasion ??= day;
      recordClash(stats, w, q, f);
      recordEstateChanges(stats, w, production);
      world.finishBattle(w, f);
    }
    recordEstateChanges(stats, w, production);
    decisions();
  }
  function record() {
    for (const s of [0, 1]) {
      stats.peakVotes[s] = Math.max(stats.peakVotes[s], delegates(w, s).length);
      stats.peakPledges[s] = Math.max(
        stats.peakPledges[s],
        c.pledges[s].length,
      );
    }
    if (keepTier(p) >= 2) stats.firstTierTwo ??= w.day;
    if (c.supply[1].every((id) => w.map[id].owner === 0))
      stats.ownBlockade ??= w.day;
    if (
      armies(r).some(
        (a) => !hidden(r, a.id) && world.observed(w, 0, a.position),
      )
    )
      stats.contact ??= w.day;
    if (p.save.roster.some((i) => ranks[i] >= 3 && !initial.includes(i)))
      stats.epic ??= w.day;
    if (p.save.roster.some((i) => ranks[i] >= 4 && !initial.includes(i)))
      stats.legend ??= w.day;
    if (p.save.team.every((id) => knightLevel(p.save, id) >= 25))
      stats.veteranParty ??= w.day;
    if (armies(p).length >= 2) stats.second ??= w.day;
    if (armies(p).length >= 3) stats.third ??= w.day;
    if (keepTier(p) === 3) stats.stone ??= w.day;
    if (c.supply.some((ids, s) => ids.every((id) => w.map[id].owner === 1 - s)))
      stats.firstBlockade ??= w.day;
  }
  function ride() {
    const n = world.navigation(w, 0),
      b = n.board;
    const targets = world.paths(w, 0, n);
    const risks =
      (careful || useCover) && !c.ceremony ? scoutReach(w, 0, n) : [];
    // The council recommends one company. Leave the others on their fronts.
    const petition =
      c.ceremony?.side === 1 || c.appeals?.[0]?.until > w.day
        ? fastestInterception(w)
        : undefined;
    const calls = new Set(
      regional
        ? stories(w)
            .filter(
              (e) =>
                w.regions?.[e.key] && w.regions[e.key].second === undefined,
            )
            .map((e) => storyGoal(w, e))
        : [],
    );
    const letterStops = new Map();
    if (mail)
      for (const e of knownLetters(w)) {
        const a = w.letters?.[e.id];
        if (!a)
          letterStops.set(e.from, Math.max(28, letterStops.get(e.from) ?? 0));
        else if (a.choice === undefined)
          for (const r of e.paths) {
            const prefer = raid
              ? r.reward.kind === "gear"
              : diplomat
                ? r.needs === "pledge"
                : blockade
                  ? r.reward.kind === "orders"
                  : r.reward.kind === "stores";
            letterStops.set(
              r.at,
              Math.max(prefer ? 76 : 49, letterStops.get(r.at) ?? 0),
            );
          }
      }
    const barns =
      regional && blockade
        ? stories(w).find((e) => e.key === "estates")
        : undefined;
    const intercept =
      barns && !w.regions?.estates?.close ? storyGoal(w, barns) : undefined;
    const level =
      p.save.team.reduce((t, id) => t + knightLevel(p.save, id), 0) / 4;
    const royal = c.seats.filter(
      (id) => w.map[id].owner !== 0 && !refusesVote(w, 0, id),
    );
    const missing = c.supply[1].filter((id) => w.map[id].owner !== 0);
    // A Builder invests in a forward camp. After a failed assault any
    // opening can adapt by targeting a supply village before retrying.
    const prepareSiege =
      !blockade && (buildCamp || stats.againstGate) && missing.length === 2;
    const destination =
      blockade || prepareSiege
        ? missing.length
          ? missing
          : c.supply[1]
        : diplomat && royal.length
          ? royal
          : [home[1]];
    let best = 0,
      target,
      patrol,
      lowest = Infinity;
    for (const [id, path] of targets) {
      if (!path.length || !n.plan(id)?.today.length) continue;
      const site = world.siteAt(w, id);
      const kind = site?.kind,
        type = world.encounterAt(w, 0, id, true);
      // A diplomat protects the vote rather than entering a siege mid-ceremony.
      if (
        type === "gate" &&
        (blockade ||
          (prepareSiege && missing.some((i) => n.plan(i))) ||
          (diplomat && c.ceremony?.side === 0))
      )
        continue;
      if (
        blockade &&
        !missing.length &&
        c.supply[1].includes(p.position) &&
        !(activeId(p) !== 0 && intercept === id) &&
        !(type === "field" && atBlockade(w, 1, id))
      )
        continue;
      if (type === "field" && world.avoidClash(w, 0, id)) {
        stats.avoided++;
        continue;
      }
      const econ = production[kind] && site.owner !== 0;
      const front =
        id < w.map.length
          ? [...world.reach(w.map, [id], 2)].filter((x) => !p.seen.includes(x))
              .length
          : 0;
      const close = Math.min(
        ...destination.map((x) => range(b.at(id), b.at(x), b.cols)),
      );
      const from = Math.min(
        ...destination.map((x) => range(b.at(p.position), b.at(x), b.cols)),
      );
      const forward = from - close;
      const tough = type && world.difficulty(w, id) > level + 1;
      const turn1 = raid ? o.payroll : diplomat ? o.abbey : o.mill;
      // A returning patrol can strand a company between two sites.
      const value =
        (id === n.trappedBy ? 500 : 0) +
        (id === petition?.step && petition.company === activeId(p) ? 620 : 0) +
        (prepareSiege && missing.includes(id) ? 250 : 0) +
        (id === intercept &&
        !tough &&
        (activeId(p) !== 0 || missing.length === 1)
          ? 255
          : 0) +
        // Post a reserve on the empty road while Company I holds the other.
        (blockade &&
        !missing.length &&
        activeId(p) !== 0 &&
        c.supply[1].includes(id)
          ? 265
          : 0) +
        (blockade && missing.includes(id) ? 230 : 0) +
        (blockade && imported(w, 1)?.at === id ? 95 : 0) +
        (blockade && type === "field" && atBlockade(w, 1, id) ? 330 : 0) +
        (type === "gate"
          ? 470
          : type === "field"
            ? p.wins >= 6
              ? 140
              : 4
            : 0) +
        (calls.has(id) && !tough ? 96 : 0) +
        (!tough && w.day > 3 ? (letterStops.get(id) ?? 0) : 0) +
        (w.day === 1 && turn1 === id ? 420 : 0) +
        (w.hall.rescueAt === id && !w.hall.freed && w.hall.rescued === undefined
          ? 125
          : 0) +
        (id === o.payroll && !o.purse && w.day <= 7 ? 116 : 0) +
        (id === o.mill && !o.millChoice && w.day <= 6 ? 92 : 0) +
        (id === c.seats[0] && o.purse === "escort" ? 110 : 0) +
        (royal.includes(id) ? (diplomat ? 82 : 36) : 0) +
        (c.pledges[1].includes(id) && c.ceremony?.side === 1 ? 150 : 0) +
        (c.supply[1].includes(id) && site.owner !== 0 ? 45 : 0) +
        (econ ? (raid || diplomat ? 14 : 33) : 0) +
        (kind === "O" && econ && !world.ready(w, 0) ? 46 : 0) +
        (type ? 14 : 0) +
        (kind === "P" && type && p.wins >= 7 ? 16 : 0) +
        (kind === "D" && type && level >= 6 ? 35 : 0) +
        front * 1.6 +
        (p.wins > 5
          ? Math.max(-8, forward) * (raid || blockade ? 1.35 : 0.8)
          : 0) -
        (tough ? 24 : 0) -
        n.dist[b.at(id)] / 38;
      // The expedition can find itself surrounded by slightly tougher
      // camps after following a letter. Try the weakest instead of idling.
      if (
        mail &&
        type === "neutral" &&
        left(p) >= 250 &&
        ["B", "R", "H"].includes(kind)
      ) {
        const danger = world.difficulty(w, id);
        if (danger <= level + 3 && danger < lowest) {
          lowest = danger;
          patrol = id;
        }
      }
      const score =
        value - (careful && exposedApproach(n, risks, 0, id) ? 85 : 0);
      if (score > best) {
        best = score;
        target = id;
      }
    }
    target ??= patrol;
    if (target === undefined) return false;
    const route = n.plan(target);
    // Take the optional stop offered by the map. Only yield the rest of
    // this company’s turn. Do not change target scoring or siege priorities.
    if (useCover && !w.wonder && risks.length) {
      const warning = marchRisk(w, n, risks, route);
      if (warning?.cover && warning.threat.report.exposed) {
        const stop = checkedStop(w, n, target, warning.cover);
        if (stop !== undefined && world.march(w, 0, stop)) {
          if (warning.cover.withdraw) stats.withdrawals++;
          else stats.shortStops++;
          if (!warning.cover.withdraw && !w.pending) p.destination = target;
          else delete p.destination;
          marchOrder = { target, dest: stop, cover: true };
          resolve();
          return "cover";
        }
      }
    }
    const dest = route.today.at(-1);
    if (traceFields) {
      const report = world.scoutClash(w, 0, dest);
      marchOrder = {
        target,
        dest,
        risk: report?.risk,
        ratio:
          report &&
          Math.round((100 * report.ours.strength) / report.theirs.strength),
        guard: report?.guard,
        rematch: report?.rematch,
        aid: support(w, 0, dest).map((a) => a.id),
      };
    }
    if (!world.march(w, 0, dest)) return false;
    if (useCover) {
      if (dest !== target && !w.pending) p.destination = target;
      else delete p.destination;
    }
    resolve();
    return true;
  }
  const reach = [{}, {}];
  function observeOrders() {
    for (const [side, lord] of [p, r].entries()) {
      const e = lord.society,
        t = reach[side];
      if (!buildingLevel(lord, 1)) continue;
      t.hall ??= w.day;
      const signed = Object.values(e.calls ?? {});
      if (!signed.length) {
        t.peak = Math.max(t.peak ?? 0, e.charge);
        continue;
      }
      t.recruit ??= w.day;
      if (armies(lord).some((a) => a.team.some((id) => signed.includes(id))))
        t.deployed ??= w.day;
    }
  }
  stats.drills = [0, 0];
  const initial = [...p.save.roster];
  if (diplomat) chooseRoad(w, "trail");
  for (let day = 1; day <= limit && w.winner === undefined; day++) {
    decisions();
    if (!raid && day === 1) world.build(w, 0, diplomat ? 1 : 0);
    world.govern(
      w,
      0,
      reinforced ? 2 : 3,
      traceHunts
        ? (order, won) => {
            (stats.hunts ??= []).push({
              day,
              order: order?.mark ?? order?.kind ?? "ordinary",
              won,
            });
          }
        : undefined,
    );
    if (p.drillDay === day) stats.drills[0]++;
    let moved = false;
    const before = p.wins + world.holdings(w, 0) + p.save.roster.length;
    for (const a of armies(p)) {
      if (w.winner !== undefined) break;
      if (activeId(p) !== a.id && !selectArmy(w, 0, a.id)) continue;
      visitDistricts();
      for (let i = 0; i < 4 && left(p) > 0 && w.winner === undefined; i++) {
        if (carryingVote(w, 0)) break;
        const action = ride();
        if (!action) break;
        moved = true;
        if (action === "cover") break;
      }
    }
    if (
      !moved &&
      (c.ceremony?.side === 0 ||
        (blockade && c.supply[1].every((id) => w.map[id].owner === 0)))
    )
      stats.escortDays++;
    else if (!moved) stats.idle++;
    else if (before === p.wins + world.holdings(w, 0) + p.save.roster.length)
      stats.travel++;
    record();
    if (w.winner === undefined) {
      selectArmy(w, 0, 0);
      world.endDay(w);
      if (r.drillDay === day) stats.drills[1]++;
      resolve();
    }
    if (traceOaths) observeOrders();
    record();
  }
  delete stats.previousSite;
  return {
    ...stats,
    ...(traceOaths
      ? {
          oaths: [p, r].map(({ society: e }, side) => ({
            ...reach[side],
            house: e.house,
            called: Object.keys(e.calls ?? {}).length,
            earned: e.bond?.day,
            choice: e.bond?.choice,
            rematch: e.bond?.rematch,
          })),
        }
      : {}),
    ...(traceRecruits
      ? {
          recruits: musterRoll(w).entries.map((e) => ({
            ...e,
            rank: ranks[e.id],
          })),
        }
      : {}),
    tier: keepTier(p),
    won: w.winner ?? "timeout",
    day: w.day,
    ending:
      c.ending ??
      (w.wonder?.complete
        ? "Wonder"
        : w.marches?.winner !== undefined
          ? "Frontier"
          : "unresolved"),
    ...(regional
      ? {
          districts: Object.fromEntries(
            Object.entries(w.regions ?? {}).map(([k, a]) => [
              k,
              {
                choice: a.close ?? "open",
                lost: a.second === "lost",
                used: a.used,
              },
            ]),
          ),
        }
      : {}),
    ...(mail ? { letters: w.letters ?? {} } : {}),
    charters: c.charters,
    appeals: [!!c.appeals?.[0], !!c.appeals?.[1]],
    escorts: Object.keys(c.escorts ?? {}).length,
    payroll: o.purse,
    mill: o.millChoice,
    stoneDays: stats.stone ? w.day - stats.stone : 0,
  };
}
try {
  const trials = Number(process.argv[2] ?? 4);
  for (let seed = 0; seed < trials; seed++)
    for (const veteran of normalOnly ? [false] : [false, true])
      for (const strategy of reinforced ? ["Raider"] : strategies)
        if (
          !only ||
          only === [seed, veteran ? "Veteran" : "Normal", strategy].join("-")
        )
          console.log(JSON.stringify(trial(seed, veteran, strategy)));
} finally {
  Math.random = original;
  await v.close();
}
