import { it, expect } from "vitest";
import {
  startWorld,
  avoidClash,
  threatened,
  finishBattle,
  makeBattle,
  recordWin,
  emptyBook,
  govern,
  foes,
} from "../src/kingdom/world";
import { reconcile, endFieldWar } from "../src/kingdom/crown";
import {
  buyGrain,
  breakout,
  siegeStores,
  grainCost,
  reliefAtRisk,
  signTerms,
  inherit,
  merchants,
  imported,
} from "../src/kingdom/relief";
import { endingScript } from "../src/kingdom/Story";
import { home } from "../src/kingdom/realms";
import { makeGear, weaponFor } from "../src/game";

const sample = () => startWorld(0, false, false, undefined, "River", 2, true);
for (const s of [0, 1] as const) {
  const defender = s === 0 ? 1 : 0;
  it(
    "protects the " +
      defender +
      " road, then requires a defeat of its first company on the blockade",
    () => {
      const w = sample();
      const [a, b] = w.road!.supply[defender];
      expect(threatened(w, a, s)).toBe(true);
      expect(foes(w, { at: a, type: "neutral", attacker: s })).toHaveLength(4);
      w.map[a].owner = s;
      expect(endFieldWar(w, s, a)).toBe(false);
      w.map[b].owner = s;
      expect(endFieldWar(w, s, home[s])).toBe(false);
      expect(reliefAtRisk(w, defender, b, 1)).toBe(false);
      w.sides[defender].command = 1;
      expect(endFieldWar(w, s, b)).toBe(false);
      w.sides[defender].command = 0;
      expect(endFieldWar(w, s, b)).toBe(true);
      expect(w.winner).toBe(s);
    },
  );
  it("funds one emergency route, respects expiry and cuts it permanently after seizure", () => {
    const w = sample(),
      lord = w.sides[defender],
      [a, b] = w.road!.supply[defender];
    const source = merchants(w, defender)[0];
    expect(buyGrain(w, defender, source)).toBe(false);
    w.map[a].owner = s;
    w.map[b].owner = s;
    lord.save.gold = grainCost - 1;
    expect(buyGrain(w, defender, source)).toBe(false);
    lord.save.gold++;
    expect(buyGrain(w, defender, home[defender])).toBe(false);
    expect(buyGrain(w, defender, source)).toBe(true);
    expect(lord.save.gold).toBe(0);
    expect(endFieldWar(w, s, a)).toBe(false);
    const expired = structuredClone(w);
    expired.day += 4;
    expect(endFieldWar(expired, s, a)).toBe(true);
    w.map[source].owner = s;
    reconcile(w, () => {});
    w.map[source].owner = null;
    expect(imported(w, defender)).toBeUndefined();
    lord.save.gold = 5000;
    expect(buyGrain(w, defender, source)).toBe(false);
    expect(endFieldWar(w, s, a)).toBe(true);
  });
  it("lets a computer ruler fund a real shipment for side " + defender, () => {
    const w = sample();
    w.map[w.road!.supply[defender][0]].owner = s;
    w.sides[defender].save.gold = 2000;
    govern(w, defender);
    expect(imported(w, defender)).toBeDefined();
  });
}
it("cannot surrender on the same fight that cuts the second road", () => {
  const w = sample(),
    [a, b] = w.road!.supply[1],
    save = w.sides[0].save;
  w.map[a].owner = 0;
  w.sides[1].position = b;
  save.xp.fill(2900);
  save.gear = save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  w.pending = { type: "field", at: b, attacker: 0 };
  const f = makeBattle(w, w.pending, () => 0.4);
  while (f.turn) f.advance();
  finishBattle(w, f);
  expect(w.map[b].owner).toBe(0);
  expect(w.winner).toBeUndefined();
});
for (const choice of ["wardens", "freeTowns"] as const)
  it(
    "keeps the " +
      choice +
      " treaty across saves and grants its ally only to fresh Grand Blackwood",
    () => {
      const w = sample(),
        book = emptyBook();
      expect(signTerms(w, choice)).toBe(false);
      for (const id of w.road!.supply[1]) w.map[id].owner = 0;
      expect(endFieldWar(w, 0, w.road!.supply[1][0])).toBe(true);
      const restored = structuredClone(w);
      expect(signTerms(restored, choice)).toBe(true);
      expect(signTerms(restored, "freeTowns")).toBe(false);
      expect(endingScript(restored, 3)?.[1]).toContain("Blackwood");
      recordWin(book, restored);
      expect(book.records[0].wins).toBe(1);
      expect(inherit(w, choice)).toBe(false);
      expect(inherit(startWorld(1), choice)).toBe(false);
      const b = startWorld(1, false, false, undefined, "River", 2, true);
      const before = b.sides[0].seen.length;
      expect(inherit(b, choice)).toBe(true);
      expect(b.sides[0].save.roster).toContain(choice === "wardens" ? 8 : 1);
      expect(inherit(b, choice)).toBe(false);
      expect(b.sides[0].seen.length - before).toBe(
        choice === "wardens" ? 0 : 2,
      );
    },
  );

it("sends the royal banner against a stronger road guard only after five unbroken days", () => {
  const w = sample(),
    [p, r] = w.sides,
    [a, b] = w.road!.supply[1];
  p.position = a;
  r.position = a;
  p.save.xp.fill(5108);
  for (const id of [a, b]) w.map[id].owner = 0;
  const journal: string[] = [];
  reconcile(w, (t) => journal.push(t));
  expect(breakout(w)).toBe(w.day + siegeStores);
  expect(journal.join(" ")).toContain("day 6");
  expect(avoidClash(w, 1, a)).toBe(true);
  w.day += siegeStores;
  reconcile(w, () => {});
  expect(avoidClash(structuredClone(w), 1, a)).toBe(false);
  expect(w.winner).toBeUndefined();
  r.command = 1;
  expect(avoidClash(w, 1, a)).toBe(true);
  r.command = 0;
  w.map[b].owner = 1;
  reconcile(w, () => {});
  expect(breakout(w)).toBeUndefined();
  expect(avoidClash(w, 1, a)).toBe(true);
  w.map[b].owner = 0;
  reconcile(w, () => {});
  expect(breakout(w)).toBe(11);
  expect(avoidClash(w, 1, a)).toBe(true);
});
it("resets the countdown on imports and prevents stale breakout orders after a resupply", () => {
  const w = sample();
  for (const id of w.road!.supply[1]) w.map[id].owner = 0;
  reconcile(w, () => {});
  expect(breakout(w)).toBe(6);
  w.day++;
  expect(buyGrain(w, 1, merchants(w, 1)[0])).toBe(true);
  expect(breakout(w)).toBeUndefined();
  w.day = 6;
  reconcile(w, () => {});
  expect(breakout(w)).toBe(11);
});
