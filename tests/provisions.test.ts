import { it, expect } from "vitest";
import { makeGear, weaponFor } from "../src/game";
import {
  startWorld,
  march,
  navigation,
  forwardPost,
} from "../src/kingdom/world";
import { fieldOrders, fortify } from "../src/kingdom/warfare";
import { left } from "../src/kingdom/armies";
import { refit } from "../src/kingdom/aftermath";
import { home, type Side } from "../src/kingdom/realms";
function fixture(side: Side) {
  const w = startWorld(0, false, false, undefined, "Highroad", 2, true),
    p = w.sides[side];
  p.seen = w.map.map((_, i) => i);
  const pick = (x: number) =>
    w.map.findIndex((v) => v.x === (side ? 14 - x : x) && v.z === 4);
  for (let x = 2; x <= 7; x++) {
    let v = w.map[pick(x)];
    v.level = 1;
    v.kind = "G";
    v.owner = x <= 3 ? side : null;
  }
  p.position = pick(3);
  p.save.gold = 500;
  p.wood = p.stone = 6;
  return { w, p, at: pick(4), post: pick(3) };
}
for (const side of [0, 1] as const) {
  it(
    "charges the quoted supply cost and reprices fortified routes for side " +
      side,
    () => {
      const { w, p, at, post } = fixture(side);
      const snapshot = structuredClone(w);
      const nav = navigation(w, side),
        trip = nav.plan(at)!;
      const savings = side ? 160 : 140;
      expect(trip.days).toBe(1);
      expect(trip.forage!.length * 20).toBe(savings);
      expect(forwardPost(w, nav, at, trip, side)).toEqual({
        id: post,
        saved: savings,
        days: 0,
      });
      expect(w).toEqual(snapshot);
      const next = snapshot.sides[side];
      const budget = left(next);
      expect(march(snapshot, side, trip.today.at(-1)!)).toBe(true);
      expect(left(next)).toBe(budget - trip.spent);
      expect(fortify(w, side, post)).toBe(true);
      expect(fortify(w, side, post)).toBe(false);
      expect([p.save.gold, p.wood, p.stone]).toEqual([320, 3, 3]);
      const after = navigation(JSON.parse(JSON.stringify(w)), side).plan(at)!;
      expect(after.forage).toBeUndefined();
      expect(after.days).toBe(0);
      expect(after.cost).toBe(trip.cost - savings);
      expect(march(w, side, at)).toBe(true);
      expect(p.position).toBe(at);
      expect(left(p)).toBe(budget - after.cost);
    },
  );
  it(
    "supplies the home guard and the last stand from distinct villages, defender " +
      side,
    () => {
      const { w } = fixture(side),
        attacker = side === 1 ? 0 : 1,
        at = home[side];
      const p = w.sides[attacker];
      p.built = [3];
      p.upgrades = { 3: 3 };
      p.castleTier = 3;
      const orders = (type: "field" | "last") =>
        fieldOrders(w, { at, type, attacker }, side, true);
      expect(orders("field")).toContainEqual({
        label: "Home guard",
        friendly: true,
        effects: ["guard", "counter"],
        turns: 2,
      });
      const watches = () =>
        orders("last").filter((o) => o.label.endsWith(" watch"));
      expect(watches().map((o) => o.effects)).toEqual([
        ["guard", "regen"],
        ["haste", "counter"],
      ]);
      const [north, south] = w.road!.supply[side];
      w.map[north].owner = attacker;
      expect(orders("field").some((o) => o.label === "Home guard")).toBe(false);
      expect(watches().map((o) => o.effects)).toEqual([["haste", "counter"]]);
      const vanguard = () =>
        orders("last").find((o) => o.label === "Siege vanguard");
      expect(vanguard()?.effects).toEqual(["haste"]);
      w.map[north].fortified = true;
      expect(vanguard()).toMatchObject({
        friendly: false,
        effects: ["haste", "might", "crit"],
      });
      w.map[south].owner = attacker;
      expect(watches()).toEqual([]);
    },
  );
  it(
    "refits all seven slots from real spares without repeating a levy for side " +
      side,
    () => {
      const { w, p } = fixture(side);
      const id = p.save.team[0];
      p.save.gear = Array.from({ length: 7 }, (_, i) =>
        makeGear(i, 0, 1, 0, weaponFor(id)),
      );
      p.levy = [id];
      expect(refit(w, side, new Set([id]))).toBe(7);
      expect(p.save.gear.every((g) => g.owner === id)).toBe(true);
      p.save.gear = [];
      expect(refit(w, side, new Set([id]))).toBe(0);
      p.levy = [];
      expect(refit(w, side, new Set([id]))).toBe(2);
      expect(p.save.gear.map((g) => g.slot)).toEqual([6, 2]);
    },
  );
}
it("leaves Classic roads free and reduces the Grand surcharge at Stables III", () => {
  expect(navigation(startWorld(0), 0).supplied).toBeUndefined();
  const { w, p, at } = fixture(0);
  p.built = [8];
  p.upgrades = { 8: 3 };
  p.castleTier = 3;
  const nav = navigation(w, 0);
  expect(nav.supplied?.cost).toBe(5);
  expect(nav.plan(at)?.days).toBe(0);
});
it("allows only the necessary overnight camps on a long guarded approach", () => {
  const { w, p } = fixture(0);
  for (const v of w.map) {
    v.level = 5;
    v.owner = null;
    v.kind = "G";
  }
  w.map[1].owner = 0;
  p.position = 1;
  const guard = 54;
  const nav = navigation(w, 0),
    trip = nav.plan(guard)!;
  expect(trip.ends).toHaveLength(2);
  const first = trip.today.at(-1)!;
  expect(nav.board.region[nav.board.at(first)]).toBe(guard);
  expect(nav.plan(trip.steps[trip.today.length])).toBeUndefined();
  for (const stop of [...trip.ends, guard]) {
    p.moves = 2;
    expect(navigation(w, 0).plan(guard)?.today.at(-1)).toBe(stop);
    expect(march(w, 0, stop)).toBe(true);
    if (stop !== guard) {
      const stranded = navigation(w, 0);
      expect(stranded.plan(1)).toBeUndefined();
      expect(stranded.trappedBy).toBe(guard);
    }
  }
  expect(w.pending?.at).toBe(guard);
});
