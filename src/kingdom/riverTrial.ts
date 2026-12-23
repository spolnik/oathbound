import { xpAtLevel, equip, makeTreasure } from "../game";
import { moves } from "./armies";
import { found, type House } from "./economy";
import { newCampaign } from "./grandKingdoms";
import { boardFor } from "./land";
import { production, type Side } from "./realms";
import { supplyRoute } from "./supply";
import {
  courtBid,
  courtCost,
  courtPlan,
  raiseWonder,
  wonderPlan,
} from "./wonders";

// A late-game Ironhold position. Both companies use the same river crossing
// with ordinary march, battle and construction rules. No archive is written.
export type TrialBuilder = Side | 2;
export function riverTrial(house: House, builder: TrialBuilder) {
  // Defenders face repeated assaults and the rival's daily recruits.
  const playerLevel = builder === 1 ? 14 : 20;
  const rivalLevel = builder === 0 ? 10 : 12;
  const w = newCampaign(0, "grand", false, "Fairwater");
  w.day = builder === 2 ? courtCost.day : 36 - builder;
  delete w.opening;
  w.log = [];
  const board = boardFor(w);
  const gates = [...board.extras]
    .filter(([, v]) => v.kind === "P")
    .map(([id]) => id);
  w.clearedSites = Object.fromEntries(gates.map((id) => [id, 1]));
  for (const [i, v] of w.map.entries()) {
    if (production[v.kind] && v.owner === null) v.owner = v.x < 8 ? 0 : 1;
    if (v.kind !== "C" && v.kind !== "D" && v.kind !== "F")
      v.next = builder === 2 ? w.day + 12 : 48;
    if (w.road!.seats.includes(i)) v.owner = null;
  }
  for (const s of [0, 1] as const) {
    const p = w.sides[s],
      r = w.renown![s];
    p.society = found(
      s === builder ? house : house === "human" ? "elf" : "human",
    );
    p.society.charge = 16;
    p.society.tradition = {
      path: s === builder ? "civic" : "martial",
      rank: 2,
    };
    p.castleTier = 3;
    p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    p.upgrades = Object.fromEntries(p.built.map((i) => [i, 2]));
    p.save.gold = 1600;
    p.wins = 20;
    p.seen = w.map.map((_, i) => i);
    for (const id of p.save.team)
      p.save.xp[id] = xpAtLevel(p.save, s === 0 ? playerLevel : rivalLevel);
    r.opened = [1, 6, 15, 23, 32];
    r.announced = 5;
    p.moves = moves(p);
  }
  const party = w.sides[0].save;
  for (const hero of [4, 7, 9, 11]) {
    party.roster.push(hero);
    party.xp[hero] = xpAtLevel(party, playerLevel);
  }
  if (!builder) {
    party.team = [0, 1, 11, 3];
    for (const id of party.team) {
      const ring = makeTreasure("signet", 4, () => 0.5);
      ring.plus = 6;
      party.gear.push(ring);
      equip(party, ring, id);
    }
  }
  for (const [id, key] of [
    [0, "coalheart"],
    [1, "thornwake"],
    [3, "vesper"],
  ] as const) {
    const relic = makeTreasure(key, 3, () => 0.5);
    if (!builder) relic.plus = 8;
    party.gear.push(relic);
    equip(party, relic, id);
  }
  const bank = (s: Side) =>
    w.map.findIndex((v) => v.x === (s ? 10 : 7) && v.z === 2);
  if (builder === 2) {
    // The Golden Hart controls the north bank. The player can strike
    // either the river works or the capital while Darius marches west.
    const p = w.sides[builder];
    p.society = found(house);
    p.wins = courtCost.wins;
    p.save.gold = courtCost.gold;
    for (const id of p.save.team) p.save.xp[id] = xpAtLevel(p.save, 23);
    for (const v of w.map) {
      if (v.owner === 1 && production[v.kind] && v.z <= 3 && v.x <= 12)
        v.owner = builder;
    }
    w.patrols = [];
    w.sides[0].position = bank(0);
    w.sides[1].position = 26;
    // The rehearsal starts with the captain guarding the nearest supplied
    // river estate. Keep the two opening routes stable as campaign AI evolves.
    const plan = courtPlan(w, builder)!;
    const distance = (at: number) => supplyRoute(plan.lines!, at).length;
    const outpost = plan.plots.sort((a, b) => distance(a) - distance(b))[0];
    if (outpost === undefined) throw Error("The court needs a river estate");
    p.position = outpost;
    w.map[outpost].fortified = true;
    if (!courtBid(w, builder))
      throw Error("The court needs an open river road");
    if (w.wonder!.at !== outpost) throw Error("The court left its trial fort");
    return w;
  }
  const plans = wonderPlan(w, builder);
  const cost = (id: number) =>
    Math.abs(w.map[id].z - 2) * 3 + Math.abs(w.map[id].x - (builder ? 8 : 7));
  const at = plans.plots.sort((a, b) => cost(a) - cost(b))[0];
  if (!raiseWonder(w, builder, at))
    throw Error("Ironhold river trial requires a supplied estate");
  w.map[at].fortified = true;
  w.sides[builder].position = at;
  const attacker = builder ? 0 : 1;
  w.sides[attacker].position = bank(attacker);
  w.day = 36;
  return w;
}
