import { expect, test } from "vitest";
import { grandMap } from "../src/kingdom/grand";
import { left } from "../src/kingdom/armies";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";
import {
  startWorld,
  march,
  navigation,
  ready,
  siegeWins,
  type World,
} from "../src/kingdom/world";
import {
  createEmerald,
  houses,
  patron,
  greenRoads,
  sign,
  terms,
  roadWorks,
  protection,
  asylum,
  buyTime,
  breakSeal,
  emeraldDawn,
  welcome,
  envoys,
  assemble,
  courtOrders,
  pledged,
} from "../src/kingdom/emerald";

function court() {
  const w = startWorld(3, false, false, undefined, "", 2, true);
  const p = w.sides[0],
    e = w.emerald!;
  p.wood = 30;
  p.stone = 20;
  p.save.gold = 1500;
  function restore(i: number) {
    const r = e.roads[i];
    w.map[houses[i].seat].owner = 0;
    w.map[r.spring].next = 15;
    p.seals.push(r.spring);
  }
  function pledge(i: number) {
    restore(i);
    expect(sign(w, i)).toBe(true);
  }
  const dawn = (day: number) => {
    w.day = day;
    emeraldDawn(w);
  };
  return { w, p, e, restore, pledge, dawn };
}

test("the oak and springs are separate shrines on the correct banks across 64 layouts", () => {
  for (let i = 0; i < 64; i++) {
    const m = grandMap(3, i ? "Bough" + i : "");
    const e = createEmerald(m);
    const ids = [e.tree, ...e.roads.map((r) => r.spring)];
    expect(new Set(ids).size).toBe(4);
    expect(ids.every((id) => m[id].kind === "H")).toBe(true);
    expect(ids.map((id) => m[id].x > 7)).toEqual([false, false, false, true]);
    expect(houses.map((h) => m[h.seat].kind)).toEqual(["V", "V", "V"]);
  }
});

const reload = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Exile")))).world;
test("snapshots keep exiled houses, reject changed springs and accept pre-Court worlds", async () => {
  const { w, e, pledge } = court();
  expect(startWorld(3).emerald).toBeUndefined();
  pledge(0);
  w.map[9].owner = 1;
  protection(w);
  expect(asylum(w, 0)).toBe(true);
  expect((await reload(w)).emerald).toEqual(e);
  e.roads[1].spring = e.tree;
  await expect(reload(w)).rejects.toThrow("intact");
  delete w.emerald;
  expect((await reload(w)).emerald).toBeUndefined();
});

test("a pledged road charges 50 MP in both directions and respects a weekly closure", () => {
  const { w, p, e, pledge, dawn } = court(),
    spring = e.roads[0].spring;
  p.position = 9;
  expect(sign(w, 0)).toBe(false);
  pledge(0);
  expect(sign(w, 0)).toBe(false);
  expect(p.wood).toBe(22);
  expect(navigation(w, 0).plan(spring)).toMatchObject({
    steps: [spring],
    spent: 50,
  });
  expect(march(w, 0, spring)).toBe(true);
  expect(left(p)).toBe(200);
  const board = navigation(w, 0).board;
  dawn(8);
  expect(e.decree).toEqual({ house: 0, until: 11 });
  expect(greenRoads(w, 0, board).links.size).toBe(0);
  p.wood = 4;
  expect(breakSeal(w, 0)).toBe(false);
  p.wood = 5;
  expect(breakSeal(w, 0)).toBe(true);
  expect(p.wood).toBe(0);
  expect(navigation(w, 0).plan(9)).toMatchObject({ steps: [9], spent: 50 });
  dawn(15);
  dawn(18);
  expect(e.decree).toBeUndefined();
  expect(greenRoads(w, 0, board).links.size).toBe(2);
});

test("taking a shortcut to a repopulated spring still engages its guards", () => {
  const { w, p, e, pledge } = court(),
    spring = e.roads[0].spring;
  pledge(0);
  p.position = 9;
  w.map[spring].next = 0;
  expect(march(w, 0, spring)).toBe(true);
  expect(w.pending).toMatchObject({ type: "neutral", at: spring });
  expect(roadWorks(w, 0)).toBe(false);
});

test("one extension, then the house defects unless its village is recovered", () => {
  const { w, p, e, pledge, dawn } = court();
  pledge(0);
  pledge(1);
  w.map[9].owner = w.map[29].owner = 1;
  protection(w);
  expect(buyTime(w, 0)).toBe(true);
  expect(buyTime(w, 0)).toBe(false);
  expect(p.save.gold).toBe(1300);
  expect(e.roads[0].until).toBe(7);
  w.map[29].owner = 0;
  dawn(4);
  expect(e.roads[1].until).toBeUndefined();
  expect(patron(w, 0)).toBe(0);
  dawn(7);
  expect(patron(w, 0)).toBe(1);
  expect(pledged(w)).toBe(1);
  w.map[9].owner = 0;
  expect(sign(w, 0)).toBe(true);
});

test("one delegation can shelter at Starfall, keeping its vote without a shortcut", () => {
  const { w, p, e, pledge, dawn } = court();
  pledge(0);
  pledge(1);
  w.map[9].owner = w.map[29].owner = 1;
  protection(w);
  expect(asylum(w, 0)).toBe(true);
  expect(asylum(w, 1)).toBe(false);
  expect([p.wood, p.save.gold]).toEqual([16, 1100]);
  expect(patron(w, 0)).toBeUndefined();
  expect(pledged(w)).toBe(2);
  w.map[9].owner = 0;
  dawn(2);
  expect(e.asylum).toBeUndefined();
  expect(patron(w, 0)).toBe(0);
  expect(asylum(w, 1)).toBe(true);
  dawn(5);
  expect(pledged(w)).toBe(2);
});

test("a restored spring needs a company to cut or regrow the road, and regrowth costs both resources", () => {
  const { w, p, e, pledge } = court();
  pledge(0);
  expect(roadWorks(w, 0)).toBe(false);
  p.position = e.roads[0].spring;
  expect(roadWorks(w, 0)).toBe(true);
  expect(sign(w, 0)).toBe(false);
  p.stone = 4;
  expect(roadWorks(w, 0)).toBe(false);
  expect(p.wood).toBe(22);
  p.stone = 5;
  expect(roadWorks(w, 0)).toBe(true);
  expect([p.wood, p.stone]).toEqual([12, 0]);
  expect(terms(w, 0)).toBeUndefined();
});

test("even with enough victories a siege requires the eastern cut or a royal foothold", () => {
  const { w, p, e, restore } = court();
  const siege = { attacker: 0, at: 26, type: "gate" } as const;
  const rival = w.sides[1];
  for (let i = 0; i < 3; i++) restore(i);
  for (const id of [1, 2, 3, 4, 5]) w.map[id].owner = 0;
  for (const id of [10, 11, 12, 13, 14]) w.map[id].owner = 1;
  p.wins = siegeWins(w, 0);
  rival.wins = siegeWins(w, 1);
  rival.seals = [...p.seals];
  expect(ready(w, 1)).toBe(false);
  w.map[9].owner = 1;
  expect(ready(w, 1)).toBe(true);
  for (const i of [0, 1, 2]) {
    p.position = e.roads[i].spring;
    expect(roadWorks(w, i)).toBe(true);
    expect(ready(w, 0)).toBe(i === 2);
  }
  expect(courtOrders(w, siege, 0)[0].effects).toEqual(["might", "haste"]);
  p.position = e.roads[1].spring;
  expect(roadWorks(w, 1)).toBe(true);
  expect(courtOrders(w, siege, 1)[0]).toMatchObject({
    friendly: false,
    effects: ["might"],
  });
});

test("two house decisions unlock exactly one recruit or training if both are owned", () => {
  for (const own of [false, true]) {
    const { w, p, pledge } = court();
    pledge(0);
    expect(envoys(w)).toEqual([]);
    if (own) p.save.roster.push(27, 28);
    pledge(2);
    const xp = p.save.trainingXp ?? 0;
    expect(welcome(w, own ? -1 : 27)).toBe(true);
    expect(p.save.roster).toContain(27);
    expect((p.save.trainingXp ?? 0) - xp).toBe(own ? 800 : 0);
    expect(welcome(w, 28)).toBe(false);
    expect(envoys(w)).toEqual([]);
  }
});

test("leaving the oak interrupts the council and an unresolved appeal delays Concord", () => {
  const { w, p, e, pledge, dawn } = court();
  for (let i = 0; i < 3; i++) pledge(i);
  p.seals.push(e.tree);
  p.position = e.tree;
  expect(assemble(w)).toBe(true);
  p.position = 9;
  dawn(2);
  expect(e.gathering).toBeUndefined();
  p.companies = [{ id: 1, team: [27], position: e.tree, moves: 2 }];
  expect(assemble(w)).toBe(true);
  w.map[29].owner = 1;
  dawn(4);
  dawn(5);
  expect(w.winner).toBeUndefined();
  expect(asylum(w, 1)).toBe(true);
  dawn(6);
  expect(w.winner).toBe(0);
  expect(e.ending).toBe("Concord");
  expect(roadWorks(w, 0)).toBe(false);
});
