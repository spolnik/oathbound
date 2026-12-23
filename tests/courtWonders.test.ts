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
  frontierOrders,
} from "../src/kingdom/frontier";
import {
  hostile,
  negotiate,
  seekPeace,
  summit,
} from "../src/kingdom/diplomacy";
import {
  contestWonder,
  courtBid,
  courtCost,
  courtPlan,
  riverApproaches,
  wonderWar,
  wonderDawn,
  wonderCut,
  validWonder,
} from "../src/kingdom/wonders";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { mapCode, readCode } from "../src/kingdom/epic";
import { fortCost, fortPrice } from "../src/kingdom/warfare";
import { injure } from "../src/kingdom/injuries";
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
  expect(p.save.gold).toBe(gold + income - courtCost.gold - fortCost(w, 2));
  expect(w.map[w.wonder!.at].fortified).toBe(true);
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

test("Epic quick starts keep their chosen contest in every chapter, map code and archive", async () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const keeps = newCampaign(chapter, "epic", false, "Fairwater");
    const river = newCampaign(chapter, "epic", false, "Fairwater", "story");
    for (const w of [keeps, river]) {
      expect(w.sides).toHaveLength(6);
      expect(wonderWar(w)).toBe(w === river);
      expect(readCode(mapCode(w)!)?.contest).toBe(w === keeps);
      const restored = await readBookmark(
        await encodeBookmark(snapshot(w, "Epic")),
      );
      expect(wonderWar(restored.world)).toBe(w === river);
      expect(mapCode(restored.world)).toBe(mapCode(w));
    }
  }
});
test("A funded court can move off schedule, but respects treaties and wounds", () => {
  const { w, p } = strongCourt();
  // Side two would normally rest on odd days. Only preview its order.
  p.moves = 2;
  for (const id of courtPlan(w, 2)!.estates) w.map[id].owner = null;
  const preview = () => {
    w.council!.queue = [2];
    return courtSteps(w, () => {}).next().value?.action;
  };
  expect(courtPlan(w, 2)!.ready).toBe(true);
  expect(preview()).toBe("Securing a river estate");
  p.save.gold--;
  expect(preview()).toBe("Mustering troops");
  p.save.gold++;
  w.council!.pacts["1-2"] = { status: "Truce", since: 55 };
  expect(preview()).toBe("Mustering troops");
  delete w.council!.pacts["1-2"];
  injure(p, p.save.team[0], w.day, true, false);
  expect(preview()).toBe("Mustering troops");
  w.day++;
  expect(preview()).toBe("Securing a river estate");
});
test("Expeditions distinguish an estate on an existing supply road from a distant holding", () => {
  const { w } = strongCourt();
  const plan = courtPlan(w, 2)!;
  const near = plan.plots[0],
    far = plan.estates.find(
      (id) => id !== near && !w.map[id].links.includes(near),
    )!;
  expect(far).toBeDefined();
  w.map[near].owner = null;
  w.map[far].owner = null;
  const lines = { ...plan.lines!, linked: new Set([near]) };
  const { close, other } = riverApproaches(w, 2, lines);
  expect([...close]).toEqual([near]);
  expect([...other]).toEqual([far]);
  const neighbor = w.map[near].links.find(
    (id) => w.map[id].x > 7 === w.map[near].x > 7,
  )!;
  expect(neighbor).toBeDefined();
  lines.linked = new Set([neighbor]);
  expect(riverApproaches(w, 2, lines).close.has(near)).toBe(true);
});

test("A broken court holds its treasury and waits for recovery before declaring war", () => {
  const { w, p } = strongCourt();
  w.sides[3].court!.fallen = true;
  w.council!.queue = [2];
  const captain = p.save.team[0];
  injure(p, captain, w.day, true, false);
  const position = p.position;
  expect(courtSteps(w, () => {}).next().value?.action).toContain("Recovering");
  w.council!.queue = [2];
  expect(courtPlan(w, 2)?.regroup).toBe(true);
  expect(courtBid(w, 2)).toBe(false);
  expect(hostile(w, 0, 2)).toBe(false);
  const expected =
    p.save.gold + 45 + 30 * w.map.filter((v) => v.owner === 2).length;
  Array.from(courtSteps(w, () => {}));
  expect(p.position).toBe(position);
  expect(p.save.gold).toBe(expected);
  expect(w.wonder).toBeUndefined();
  w.day = p.hurt[captain];
  expect(courtBid(w, 2)).toBe(true);
});

test("The last failed river site is remembered across reloads, with other banks still open", async () => {
  const { w, p } = strongCourt();
  expect(courtBid(w, 2)).toBe(true);
  const { at } = w.wonder!;
  w.map[at].owner = 1;
  contestWonder(w);
  expect(p.court!.lostWorks).toEqual([{ at, day: w.day }]);
  w.map[at].owner = 2;
  p.save.gold = courtCost.gold;
  const archive = () => encodeBookmark(snapshot(w, "Banks")).then(readBookmark);
  const restored = (await archive()).world;
  expect(courtPlan(restored, 2)?.plots).toContain(at);
  expect(courtPlan(restored, 2)?.sites).not.toContain(at);
  expect(courtBid(restored, 2)).toBe(true);
  expect(restored.wonder!.at).not.toBe(at);
  const second = restored.wonder!.at;
  restored.day += 5;
  restored.map[second].owner = 1;
  contestWonder(restored);
  restored.map[second].owner = 2;
  expect(courtPlan(restored, 2)?.losses.map((l) => l.at)).toEqual([second, at]);
  restored.day += 9;
  expect(courtPlan(restored, 2)?.losses.map((l) => l.at)).toEqual([second]);
  for (const other of courtPlan(w, 2)!.estates)
    if (other !== at) w.map[other].owner = null;
  w.day += 13;
  expect(courtPlan(w, 2)?.plots).toEqual([at]);
  expect(courtBid(w, 2)).toBe(false);
  expect(p.save.gold).toBe(courtCost.gold);
  w.day++;
  expect(courtBid(w, 2)).toBe(true);
  expect(w.wonder!.at).toBe(at);
  p.court!.lostWorks![0].day = w.day + 1;
  await expect(archive()).rejects.toThrow();
  p.court!.lostWorks = [{ at: p.court!.seat, day: w.day }];
  await expect(archive()).rejects.toThrow();
});

test("A paid palisade protects only its owner's defenders and cannot be purchased twice", () => {
  const { w, p } = strongCourt();
  const price = fortCost(w, 2);
  p.save.gold += price;
  const wood = p.wood,
    stone = p.stone;
  expect(courtBid(w, 2)).toBe(true);
  const { at } = w.wonder!;
  expect(w.map[at].fortified).toBe(true);
  expect(p.save.gold).toBe(0);
  expect(p.wood).toBe(wood - fortPrice.wood);
  expect(p.stone).toBe(stone - fortPrice.stone);
  const health = () =>
    frontierOrders(w, 1, 2, at, false).field.bonus!(p.save.team[0], false)
      .health;
  const defended = health();
  w.map[at].owner = 1;
  expect(defended).toBeCloseTo(health() * 1.18);
  w.map[at].owner = 2;
  w.council!.queue = [2];
  Array.from(courtSteps(w, () => {}));
  expect(p.wood).toBe(wood - fortPrice.wood);
});
test("A court with no spare gold can add walls at dawn, but never without timber", () => {
  const { w, p } = strongCourt();
  expect(courtBid(w, 2)).toBe(true);
  const { at } = w.wonder!;
  expect(w.map[at].fortified).toBeFalsy();
  p.wood = 0;
  p.position = at;
  w.council!.queue = [2];
  Array.from(courtSteps(w, () => {}));
  expect(w.map[at].fortified).toBeFalsy();
  p.wood = fortPrice.wood;
  w.day++;
  w.council!.queue = [2];
  Array.from(courtSteps(w, () => {}));
  expect(w.map[at].fortified).toBe(true);
  expect(p.wood).toBe(0);
});
