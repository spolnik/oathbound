import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { startWorld } from "../src/kingdom/world";
import { randomFor } from "../src/kingdom/land";
import { production } from "../src/kingdom/realms";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import {
  courtObjective,
  courtSteps,
  resolveFrontier,
  frontierBattle,
} from "../src/kingdom/frontier";
import {
  hostile,
  negotiate,
  seekPeace,
  summit,
} from "../src/kingdom/diplomacy";
import {
  courtBid,
  courtCost,
  courtPlan,
  wonderDawn,
  wonderCut,
  validWonder,
} from "../src/kingdom/wonders";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { endingScript } from "../src/kingdom/Story";

beforeEach(() => {
  vi.spyOn(Math, "random").mockImplementation(randomFor(18382));
});
afterEach(() => vi.restoreAllMocks());

function strongCourt(side = 2, epic = false) {
  const w = startWorld(
    0,
    false,
    false,
    "hobgoblin",
    "Fairwater",
    epic ? 8 : 4,
    true,
    epic ? "wilds" : undefined,
    false,
  );
  const p = w.sides[side];
  w.day = courtCost.day;
  w.patrols = [];
  for (const v of w.map) {
    if (production[v.kind] && v.owner === null) v.owner = side;
    if (v.kind !== "C") v.next = 110;
  }
  p.wins = courtCost.wins;
  p.save.gold = courtCost.gold;
  return { w, p };
}
test("A bid requires victories, estates, full payment and a supplied river holding after week eight", () => {
  const { w, p } = strongCourt();
  w.day--;
  expect(courtBid(w, 2)).toBe(false);
  w.day++;
  p.wins--;
  expect(courtBid(w, 2)).toBe(false);
  p.wins++;
  p.save.gold--;
  expect(courtBid(w, 2)).toBe(false);
  p.save.gold++;
  const { plots } = courtPlan(w, 2)!;
  expect(plots.length).toBeGreaterThan(0);
  for (const at of plots) w.map[at].owner = 0;
  expect(courtBid(w, 2)).toBe(false);
  w.map[plots[0]].owner = 2;
  for (const [at, v] of w.map.entries())
    if (v.owner === 2 && at !== p.court!.seat && at !== plots[0])
      v.owner = null;
  expect(courtBid(w, 2)).toBe(false);
  expect(p.save.gold).toBe(courtCost.gold);
  expect(
    courtPlan(newCampaign(1, "epic", false, "Fairwater"), 2),
  ).toBeUndefined();
});
test("Alliances and truces protect either crown, but a live challenge cannot be bought off", () => {
  const { w, p } = strongCourt();
  for (const key of ["0-2", "1-2"]) {
    for (const status of ["Truce", "Alliance"] as const) {
      w.council!.pacts[key] = { status, since: 53 };
      expect(courtBid(w, 2)).toBe(false);
      expect(p.save.gold).toBe(courtCost.gold);
    }
    delete w.council!.pacts[key];
  }
  expect(courtBid(w, 2)).toBe(true);
  expect(p.save.gold).toBe(0);
  expect(courtBid(w, 2)).toBe(false);
  expect(w.wonder!.dawn).toBe(w.day + 7);
  expect(w.sides.every((l) => l.seen.includes(w.wonder!.at))).toBe(true);
  expect(negotiate(w, 2, "Truce")).toBe(false);
  w.sides[1].save.gold = 2000;
  for (let n = 0; n < 2; n++) seekPeace(w, 2, 1, () => {});
  summit(w, () => {});
  expect(hostile(w, 0, 2) && hostile(w, 1, 2)).toBe(true);
});
test("The court pays through its own dawn orders and holds the works instead of wandering away", () => {
  const { w, p } = strongCourt();
  w.day++;
  w.sides[3].court!.fallen = true;
  const gold = p.save.gold;
  const income = 45 + w.map.filter((v) => v.owner === 2).length * 30;
  const turns = [...courtSteps(w, () => {})];
  expect(turns[0].side).toBe(2);
  expect(w.wonder?.side).toBe(2);
  expect(p.save.gold).toBe(gold + income - courtCost.gold);
  const at = w.wonder!.at;
  p.position = at;
  expect(courtObjective(w, 2)).toBe(at);
  w.day += 2;
  expect([...courtSteps(w, () => {})][0].action).toContain("Defending");
  expect(p.position).toBe(at);
});
test("A blockade costs one dawn. Lifting it after reload lets the named court win and persist", async () => {
  const { w, p } = strongCourt();
  const archive = () => encodeBookmark(snapshot(w, "Court")).then(readBookmark);
  expect(courtBid(w, 2)).toBe(true);
  const { at, dawn } = w.wonder!;
  const home = w.sides[0].position;
  w.sides[0].position = at;
  w.day++;
  expect(wonderCut(w)).toBe(true);
  wonderDawn(w);
  expect(w.wonder!.dawn).toBe(dawn + 1);
  w.sides[0].position = home;
  expect((await archive()).world.wonder).toEqual(w.wonder);
  for (; w.day < dawn;) {
    w.day++;
    wonderDawn(w);
    expect(w.winner).toBeUndefined();
  }
  w.day++;
  wonderDawn(w);
  expect((await archive()).world.winner).toBe(2);
  expect(endingScript(w, 4)![0]).toContain(p.court!.name);
  p.court!.fallen = true;
  await expect(archive()).rejects.toThrow();
  w.wonder!.side = 99;
  expect(validWonder(w)).toBe(false);
});
test("All six independent seats can commission in an eight-kingdom story war", () => {
  for (let i = 2; i < 8; i++) {
    const { w } = strongCourt(i, true);
    expect(courtBid(w, i), "seat " + i).toBe(true);
    expect(validWonder(w)).toBe(true);
  }
});
for (const capital of [false, true])
  test(
    "A last day victory destroys the bid at the " +
      (capital ? "capital" : "works"),
    () => {
      const { w, p } = strongCourt();
      expect(courtBid(w, 2)).toBe(true);
      const at = capital ? p.court!.seat : w.wonder!.at;
      w.day = w.wonder!.dawn - 1;
      w.sides[0].save.xp.fill(100000);
      const f = frontierBattle(w, 0, 2, at, false);
      while (f.turn) f.advance();
      expect(f.won).toBe(true);
      resolveFrontier(
        w,
        { type: "border", attacker: 0, foreign: 2, at },
        f,
        () => {},
      );
      expect(!!p.court!.fallen).toBe(capital);
      expect(w.wonder).toBeUndefined();
      w.day++;
      wonderDawn(w);
      expect(w.winner).toBeUndefined();
    },
  );
