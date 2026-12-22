import { test, expect } from "vitest";
import {
  fresh,
  makeGear,
  makeTreasure,
  equip,
  xpAtLevel,
  weaponFor,
  attributes,
} from "../src/game";
import { readBuild, choose, socket, combatKit } from "../src/builds";
import {
  applyOutfit,
  freeOrders,
  outfit,
  runeOffer,
} from "../src/kingdom/outfit";
import { activeOn } from "../src/runework";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";

test("Preview and cancellation leave every save value alone including legacy starter sockets", () => {
  const s = fresh();
  s.gear = [makeGear(0, 0, 3, 2)];
  const before = structuredClone(s),
    { next, members } = outfit(s);
  expect(s).toEqual(before);
  expect(next.gear[0].owner).not.toBeNull();
  expect(members.flatMap((m) => m.gems)).toHaveLength(3);
  expect(members.every((m) => m.path?.fork === undefined)).toBe(true);
  expect(next.gold).toBe(s.gold);
  expect(next.ore).toBe(s.ore);
  expect(applyOutfit(s, freeOrders)).toBe(true);
  expect(s).toEqual(next);
  expect(applyOutfit(s, freeOrders)).toBe(false);
});
test("Empty slots respect weapon types, locks, both rings and previously worn pieces", () => {
  const s = fresh();
  s.team = [1];
  const chest = makeGear(2, 2, 1, 1),
    rare = makeGear(2, 2, 4, 4),
    locked = { ...makeGear(0, 1, 3, 1), locked: true },
    wrong = makeGear(6, 0, 5, 4, "sword"),
    bow = makeGear(6, 0, 2, 1, "bow"),
    old = { ...makeGear(6, 1, 5, 4), weapon: undefined },
    spare = makeTreasure("signet", 2),
    ring = makeTreasure("signet", 3),
    other = makeGear(1, 1, 3, 2);
  s.gear = [chest, rare, locked, wrong, old, bow, ring, spare, other];
  equip(s, chest, 1);
  equip(s, ring, 1);
  equip(s, other, 2);
  const { next } = outfit(s);
  const byId = (id: string) => next.gear.find((g) => g.id === id)!;
  expect(byId(chest.id)).toEqual(chest);
  expect(byId(other.id)).toEqual(other);
  expect(byId(ring.id)).toEqual(ring);
  for (const g of [rare, locked, wrong, old]) expect(byId(g.id)).toEqual(g);
  expect(byId(bow.id).owner).toBe(1);
  expect(byId(spare.id)).toMatchObject({ owner: 1, slot: 8 });
});
test("A veteran keeps a chosen path and gem. Empty sockets go to the rest of the company first", () => {
  const s = fresh();
  s.team = [0, 1, 2];
  s.xp.fill(xpAtLevel(s, 13));
  choose(s, 0, 1);
  choose(s, 0, 1, 0);
  choose(s, 1, 0);
  expect(socket(s, 0, 1, "starter1")).toBe(true);
  const current = structuredClone(readBuild(s));
  const { next } = outfit(s);
  const b = readBuild(next);
  expect(b.paths[0]).toEqual(current.paths[0]);
  expect(b.stones.find((g) => g.key === "starter1")).toEqual(current.stones[1]);
  expect(b.paths[1]).toEqual({ root: 0, fork: 0 });
  expect(new Set(b.stones.map((g) => g.owner))).toEqual(new Set(s.team));
  expect(combatKit(next, 1)[0].burn).toBeGreaterThan(0);
});
test("Excluded knights and absent companions keep their builds and cannot be billed", () => {
  const s = fresh();
  s.away = [3];
  s.team = [0, 3, 1];
  s.gear = [makeGear(6, 2, 4, 1, "sword"), makeGear(6, 1, 4, 1, "clericStaff")];
  const { next, members } = outfit(s, { ...freeOrders, exclude: [0] });
  expect(members.map((m) => m.id)).toEqual([1]);
  expect(next.gear).toEqual(s.gear);
  expect(Object.keys(next.builds!.paths)).toEqual(["1"]);
  expect(
    next
      .builds!.stones.filter((g) => g.owner !== undefined)
      .map((g) => g.owner),
  ).toEqual([1]);
  expect(applyOutfit(s, { equipment: false, paths: false, gems: false })).toBe(
    false,
  );
});
test("A link is opt-in. Insufficient resources or an invalid order cancel the entire draft", () => {
  const s = fresh();
  s.team = [0];
  s.runeBook = ["wind"];
  s.gear = [makeGear(2, 1, 3, 2), makeGear(4, 1, 3, 2)];
  s.ore = 5;
  const order = { ...freeOrders, rune: { id: 0, pattern: "wind" as const } };
  const original = structuredClone(s);
  expect(applyOutfit(s, order)).toBe(false);
  expect(s).toEqual(original);
  expect(outfit(s).next.gear.every((g) => !g.rune)).toBe(true);
  s.ore = 6;
  s.gold = 180;
  expect(applyOutfit(s, { ...order, exclude: [0] })).toBe(false);
  expect(applyOutfit(s, order)).toBe(true);
  expect(activeOn(s, 0).has("wind")).toBe(true);
  expect(s.ore).toBe(0);
  expect(s.gold).toBe(0);
  expect(runeOffer(s, 0, "wind")).toBeUndefined();
  expect(applyOutfit(s, order)).toBe(false);
});
test("A recovered first half only needs one paid cut, preserving existing inscriptions", () => {
  const s = fresh();
  s.team = [0];
  s.ore = 3;
  s.gold = 90;
  s.runeBook = ["thorn"];
  s.gear = [makeGear(1, 1, 3, 1), makeGear(2, 1, 3, 1)];
  s.gear[0].rune = { pattern: "thorn", half: 0 };
  expect(runeOffer(outfit(s).next, 0, "thorn")).toMatchObject({
    ore: 3,
    gold: 90,
  });
  expect(
    applyOutfit(s, { ...freeOrders, rune: { id: 0, pattern: "thorn" } }),
  ).toBe(true);
  expect(activeOn(s, 0).has("thorn")).toBe(true);
});
test("Prepared builds round trip through all six campaign archives with unchanged movement", async () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = newCampaign(chapter, "grand", false, "Fairwater"),
      p = w.sides[0],
      s = p.save;
    const first = p.save.team[0],
      mp = p.moves;
    s.gear.push(makeGear(6, 1, 3, 2, weaponFor(first)));
    s.xp.fill(xpAtLevel(s, 12));
    expect(applyOutfit(s, freeOrders)).toBe(true);
    const saved = (
      await readBookmark(await encodeBookmark(snapshot(w, "Outfit")))
    ).world.sides[0];
    expect(saved.moves).toBe(mp);
    expect(saved.save.builds).toEqual(s.builds);
    expect(attributes(saved.save, first)).toEqual(attributes(s, first));
    expect(combatKit(saved.save, first)).toEqual(combatKit(s, first));
  }
});
