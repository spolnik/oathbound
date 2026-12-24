// A rehearsal on the real map. Campaign state stays in memory, separate
// from the player's chronicle. Reload to try the other defence.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/cinzel/latin-600.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "../src/style.css";
import { Realm } from "../src/kingdom/Kingdoms";
import { startWorld, sight, navigation } from "../src/kingdom/world";
import { home } from "../src/kingdom/realms";
import { recordFieldPlan } from "../src/kingdom/countermarch";
import { chooseClaim } from "../src/kingdom/counterclaim";
import { earnBond, swear, recordRematch } from "../src/kingdom/oaths";
import { callKnight, orders } from "../src/kingdom/orders";
import { banners, type House } from "../src/kingdom/economy";
import { xpAtLevel, makeGear, weaponFor, weaponSlot } from "../src/game";
import { injure } from "../src/kingdom/injuries";
import { recordRetreat } from "../src/kingdom/rally";

function frontier(mode: string) {
  const defending = mode === "defend" || mode === "shift";
  const w = startWorld(
    0,
    false,
    false,
    undefined,
    "Ash",
    2,
    true,
    "downs",
    true,
  );
  const c = w.marches!,
    [p, r] = w.sides,
    b = navigation(w, 0).board;
  const [west, , , , , east] = c.sites;
  w.day = 24;
  w.seenScenes = [0, 1];
  c.leader = defending ? 0 : 1;
  c.dawns = 2;
  for (const id of c.sites.slice(0, 4)) w.map[id].owner = c.leader;
  w.map[east].owner = defending ? 1 : 0;
  if (mode === "shift") {
    delete c.leader;
    c.dawns = 0;
    c.repulsed = 23;
    c.campaignUntil = 37;
    for (const id of c.sites.slice(2, 4)) w.map[id].owner = 1;
    p.position = b.ids[b.points[east] - 1];
    w.log.unshift(
      "Day 23 · Your watch held Ironhold for a second time. Riders report fresh banners in the marches.",
    );
  }
  r.position = b.ids[b.points[defending ? west : east] - 1];
  p.save.roster.push(4, 5, 6, 7);
  p.companies = [
    {
      id: 1,
      position: b.ids[b.points[west] + 1],
      team: [5, 4, 6, 7],
      moves: 2,
    },
  ];
  for (const s of [p, r]) {
    s.wins = 10;
    s.built = [0, 1, 2, 3];
    for (const id of s.save.roster)
      s.save.xp[id] = xpAtLevel(s.save, s === p ? 17 : 13);
  }
  p.seen = [...new Set([...p.seen, ...sight(w, 0)])];
  r.seen = [...new Set([...r.seen, ...sight(w, 1)])];
  return w;
}

function highcastle(sappers: boolean) {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const [p, r] = w.sides;
  const b = navigation(w, 0).board;
  const c = w.road!;
  w.day = 38;
  w.seenScenes = [0, 1];
  p.wins = 18;
  p.built = [0, 1, 2, 3, 6, 7];
  p.wood = 30;
  p.save.ore = 24;
  p.stone = 18;
  p.save.gold = 1600;
  w.map.find((v) => v.kind === "O")!.owner = 0;
  p.position = b.ids[b.points[home[1]] - 4];
  p.destination = home[1];
  p.fieldHealth = { [p.save.team[0]]: 0.65 };
  if (sappers) {
    c.repulses = [0, 2];
    Object.assign(w.map[c.supply[1][0]], { owner: 0, fortified: true });
  }
  for (const lord of [p, r])
    for (const id of lord.save.roster)
      lord.save.xp[id] = xpAtLevel(lord.save, lord === p ? 22 : 14);
  p.seen = [...new Set([...p.seen, ...sight(w, 0)])];
  return w;
}

function middleBank(ours: boolean) {
  const w = startWorld(0, true, false, undefined, "Highroad4", 2, true);
  const [p, r] = w.sides;
  const at = 20;
  const b = navigation(w, 0).board;
  w.day = 36;
  w.seenScenes = [0, 1];
  r.position = at;
  p.position = b.ids[b.points[at] - 4];
  p.destination = at;
  w.map[at].owner = 1;
  for (const [s, lord] of [p, r].entries()) {
    lord.wins = 14;
    lord.built = [0, 1, 2, 3];
    for (const id of lord.save.roster)
      lord.save.xp[id] = xpAtLevel(lord.save, 16);
    lord.seen = [...new Set([...lord.seen, ...sight(w, s ? 1 : 0)])];
  }
  recordFieldPlan(w, ours ? 1 : 0, at);
  w.day += 2;
  return w;
}

function recovery(standing: boolean) {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const [p, r] = w.sides;
  w.day = 24;
  w.seenScenes = [0, 1];
  for (const lord of [p, r]) {
    lord.built = [0, 1, 2, 3, 6, 7];
    lord.wins = 14;
    for (const id of lord.save.team)
      lord.save.xp[id] = xpAtLevel(lord.save, lord === p ? 13 : 14);
  }
  p.save.gold = 950;
  p.save.ore = 60;
  p.save.gear = [];
  p.moves = 0;
  for (const id of p.save.team) injure(p, id, w.day, true, false);
  recordRetreat(w, 0);
  if (standing) {
    w.pending = {
      type: "last",
      at: home[0],
      attacker: 1,
      breach: { health: [0.82, 0.7, 0.4, 0.6] },
    };
    w.log.unshift(
      "Day 24 · Darius has breached Ironhold. The last defenders fall back to the keep.",
    );
  }
  return w;
}

function scenario() {
  const house = new URLSearchParams(location.search).get("vow") as House;
  if (banners.includes(house)) {
    const w = startWorld(0, false, false, house, "River", 2, true);
    const p = w.sides[0],
      s = p.save;
    w.day = 18;
    w.seenScenes = [0, 1];
    p.castleTier = 3;
    p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    p.upgrades = { 1: 3 };
    p.society!.charge = 24;
    const id = callKnight(w, 0, 3, orders[house].company[2][1])!;
    s.team[3] = id;
    if (!new URLSearchParams(location.search).has("pair"))
      earnBond(w, 0, s.team);
    p.firstClears = w.map.flatMap((v, i) =>
      v.kind === "D" || v.kind === "F" ? [i] : [],
    );
    s.xp.fill(2900);
    s.gear = s.team.flatMap((owner) =>
      [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
        ...makeGear(slot, set, 6, 5, weaponFor(owner)),
        owner,
        plus: 16,
      })),
    );
    s.goldsmith = { wins: 3, target: "vigil" };
    const rematch = new URLSearchParams(location.search).get("rematch");
    if (rematch === "lost" || rematch === "won") {
      swear(w, 0, "road");
      w.day++;
      recordRematch(w, 0, s.team, w.sides[1].save.team, false);
      if (rematch === "won") {
        w.day += 4;
        recordRematch(w, 0, s.team, w.sides[1].save.team, true);
      }
    }
    const mode = new URLSearchParams(location.search).get("hunt");
    if (mode === "trade" || mode === "refit") {
      const knight = s.team[1];
      s.gear = s.gear.filter(
        (g) => g.owner !== knight || g.slot !== weaponSlot,
      );
      s.gear.find((g) => g.owner === knight)!.inscription = {
        key: "cinder",
        value: 18,
        source: "Ironhold",
      };
      if (mode === "trade") {
        s.goldsmith.wins = 1;
        s.hoard = { wins: 6, misses: 5, target: "signet" };
      }
    }
    return w;
  }
  const drill = new URLSearchParams(location.search).get("recovery");
  if (drill === "cover" || drill === "withdraw") {
    const w = startWorld(0, false, false, undefined, "River", 2, true);
    const [company, rival] = w.sides;
    w.seenScenes = [0, 1];
    rival.position = 9802;
    rival.save.xp.fill(2000);
    if (drill === "withdraw") {
      company.position = 72;
      w.map[72].next = 8;
    } else company.destination = 72;
    return w;
  }
  if (drill !== null) return recovery(drill === "keep");
  const field = new URLSearchParams(location.search).get("counter");
  if (field !== null) return middleBank(field === "ours");
  const signals = new URLSearchParams(location.search).get("signals");
  if (signals !== null) return highcastle(signals === "sappers");
  const mode = new URLSearchParams(location.search).get("frontier");
  if (mode !== null) return frontier(mode);
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "River",
    2,
    true,
    undefined,
    false,
    { rival: true, trials: [] },
  );
  w.day = 22;
  w.seenScenes = [0, 1];
  const [darius, aldric] = w.sides;
  aldric.wins = 20;
  aldric.seals = [10, 15];
  darius.seals = [28];
  darius.wins = 15;
  chooseClaim(w, "force");
  for (const id of [1, 2, 10, 15, 92]) w.map[id].owner = 1;
  for (const id of [28, 17, 36, 41]) w.map[id].owner = 0;
  darius.save.roster.push(5, 9, 10);
  for (const p of [darius, aldric]) {
    p.built = [0, 1, 2, 3, 6, 7];
    p.save.gold = 1600;
    p.save.shards = 400;
    for (const id of p.save.roster)
      p.save.xp[id] = xpAtLevel(
        p.save,
        p.save.team.includes(id)
          ? p === darius
            ? 14
            : 16
          : id === 11
            ? 7
            : 10,
      );
  }
  aldric.position = 107;
  aldric.seen = [...new Set([...aldric.seen, ...sight(w, 1)])];
  darius.seen = [...new Set([...darius.seen, ...sight(w, 0)])];
  return w;
}
function Rehearsal() {
  const [w, set] = useState(scenario);
  const leave = () => location.assign("/");
  return <Realm w={w} commit={set} back={leave} openDynasty={leave} />;
}
createRoot(document.getElementById("root")!).render(<Rehearsal />);
