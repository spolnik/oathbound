import { it, expect } from "vitest";
import {
  daily,
  currentSight,
  observed,
  navigation,
  startWorld,
} from "../src/kingdom/world";
import { land } from "../src/kingdom/land";
import { auguries } from "../src/kingdom/tales";
import { home } from "../src/kingdom/realms";
import { shipments } from "../src/kingdom/freight";
import { position } from "../src/kingdom/paint";
import { episodes, seatOfStory } from "../src/kingdom/valleys";
import { landmarks } from "../src/kingdom/landmarks";
const start = () => startWorld(0, false, false, undefined, "Highroad", 2, true);

it("distinguishes all eight regional stories across shuffled maps and preserves the opening landmarks", () => {
  for (let i = 0; i < 36; i++) {
    const board = land(0, i === 0 ? "" : "Realm" + i, true),
      cells = landmarks(board);
    expect(episodes.map((e) => cells.get(seatOfStory(board, e)))).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7,
    ]);
    expect(cells.get(72)).toBe(1);
    expect(cells.get(93)).toBe(2);
  }
  expect(landmarks(land(2, "", true)).size).toBe(0);
});

it("routes freight along shared high roads and stops sending it when a post is cut or unseen", () => {
  const w = start(),
    gold = w.opening!.payroll,
    capital = home[0];
  w.map[gold].owner = 0;
  w.map[19].owner = 0;
  w.sides[0].seen.push(19);
  const nav = navigation(w, 0),
    routes = shipments(w, nav);
  const mark = (id: number) => {
    const { x, y } = position(nav.board, id);
    return Math.round(x) + " " + Math.round(y);
  };
  expect(routes).toHaveLength(2);
  for (const route of routes) {
    expect(route.path.startsWith("M" + mark(route.from) + " ")).toBe(true);
    expect(route.path.endsWith("L" + mark(route.to))).toBe(true);
    expect(nav.supply.parent.get(route.from)).toBe(route.to);
  }
  expect(routes.some((r) => r.to === capital)).toBe(true);
  const income = daily(w, 0);
  w.sides[1].position = gold;
  expect(shipments(w, navigation(w, 0))).toEqual([]);
  expect(daily(w, 0).gold).toBeLessThan(income.gold);
  w.sides[1].position = home[1];
  expect(daily(w, 0)).toEqual(income);
  expect(shipments(w, navigation(w, 0))).toEqual(routes);
  nav.sites.delete(gold);
  expect(shipments(w, nav)).toEqual([]);
  nav.sites.set(gold, w.map[gold]);
  nav.allowed.fill(0);
  expect(shipments(w, nav)).toEqual([]);
});
it("puts a repair crew on an estate after a roaming boss takes gold, with no second production penalty", () => {
  const w = start(),
    site = w.opening!.mill;
  const was = w.map[site];
  was.owner = 0;
  const gold = w.sides[0].save.gold;
  w.day = 10;
  w.portents = { week: 2, index: 1, boss: { at: w.opening!.mill, id: 16 } };
  w.portents.boss!.at = was.links.find((i) => i !== home[0])!;
  const income = daily(w, 0);
  auguries(
    w,
    () => {},
    () => 0,
  );
  expect(w.portents.boss!.at).toBe(site);
  expect(was.repairsUntil).toBe(12);
  expect(w.sides[0].save.gold).toBe(gold - 75);
  // The boss still cuts supply. Driving it off restores deliveries at once.
  expect(daily(w, 0).wood).toBe(income.wood - 2);
  delete w.portents.boss;
  expect(daily(w, 0).wood).toBe(income.wood);
});

it("paints cross-cell crowns and towers once in the same order after a pan", async () => {
  const { indexArt } = await import("../src/kingdom/atlasDetail");
  const stamp = (x: number, y: number) => ({ x, y, paint: () => {} });
  const items = [
    stamp(401, 335),
    stamp(521, 319),
    stamp(513, 714),
    stamp(949, 616),
    stamp(427, 319),
    stamp(107, 201),
  ];
  const select = indexArt([...items]);
  const window = { left: 512, top: 304, bottom: 512, right: 609 };
  expect(select(window)).toEqual([items[1], items[4], items[0], items[2]]);
  select({ left: 1000, top: 512, bottom: 812, right: 1600 });
  expect(select(window)).toEqual([items[1], items[4], items[0], items[2]]);
});

it("keeps live fog identical to scouting for every site and travel tile", () => {
  for (const w of [startWorld(0), start()]) {
    const b = land(w.chapter, w.seed, w.grand);
    w.map.forEach((v, i) => {
      if (i % 7 === 0) v.owner = i % 2 === 0 ? 0 : 1;
    });
    w.sides[0].position = b.ids[0];
    for (const side of [0, 1] as const) {
      const truth = Uint8Array.from(b.ids, (id) =>
        Number(!!observed(w, side, id)),
      );
      expect(currentSight(w, side)).toEqual(truth);
    }
  }
});

it("paints only the actual Blackwood bell and its three sanctuaries across shuffled realms", () => {
  for (const seed of ["", "Crow", "Ferry", "Moss"]) {
    const w = startWorld(1, false, false, undefined, seed, 2, true),
      board = land(1, seed, true),
      b = w.bells!;
    expect(landmarks(board).size).toBe(0);
    const cells = landmarks(board, b);
    expect(cells.get(b.source)).toBe(0);
    expect(
      [...cells]
        .filter(([, n]) => n === 1)
        .map(([id]) => id)
        .sort(),
    ).toEqual([...b.shrines].sort());
    expect(b.verses.map((i) => cells.get(i))).toEqual([2, 2, 2]);
    expect(cells.get(home[1])).toBe(3);
    expect(cells.get(home[0])).toBe(4);
    expect(cells.get(27)).toBe(5);
    expect(cells.get(16)).toBe(5);
    expect(new Set(cells.values()).size).toBe(9);
  }
});
