import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  endDay,
  wounded,
  allowance,
  left,
  navigation,
  recallToCastle,
} from "../src/kingdom/world";
import { selectArmy, muster } from "../src/kingdom/armies";
import { heal, injure, recoveryDay, hpLoss } from "../src/kingdom/injuries";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
function defeat(side: 0 | 1 = 0, infirmary = false) {
  const w = startWorld(0),
    p = w.sides[side];
  if (infirmary) p.built.push(5);
  w.sides[1 - side].save.xp.fill(100000);
  w.pending = { type: "field", at: 19, attacker: 0 };
  const fight = makeBattle(w, w.pending, () => 0.4);
  while (fight.turn) fight.advance();
  expect(fight.won).toBe(side === 1);
  finishBattle(w, fight);
  return w;
}
for (const side of [0, 1] as const)
  it(
    "halves HP and movement for three full dawns after a defeat of ruler " +
      side,
    async () => {
      const lost = defeat(side);
      const w = (
        await readBookmark(await encodeBookmark(snapshot(lost, "Routed")))
      ).world;
      const p = w.sides[side],
        id = p.save.team[0];
      expect(wounded(w, side, id)).toBe(3);
      expect(left(p)).toBe(0);
      expect(allowance(p)).toBe(125);
      const patrol = () =>
        makeBattle(w, { type: "neutral", at: 19, attacker: side }, () => 0.4);
      const hurt = patrol().units[0].hp;
      // Keep the rival's army intact while checking successive dawns.
      w.sides[1].save.shards = 0;
      for (let day = 2; day <= 5; day++) {
        endDay(w);
        expect(w.day).toBe(day);
        expect(wounded(w, side, id)).toBe(5 - day);
        expect(left(p)).toBe(day < 5 ? 125 : 250);
        expect(allowance(p)).toBe(day < 5 ? 125 : 250);
        expect(hpLoss(p, id, day)).toBe(day < 5 ? 50 : 0);
      }
      expect(Math.abs(patrol().units[0].hp - 2 * hurt)).toBeLessThanOrEqual(1);
    },
  );
it("only slows companies with defeated knights, including replacements and odd stable bonuses", () => {
  const w = defeat(),
    p = w.sides[0];
  p.castleTier = 2;
  p.built.push(8);
  p.save.roster.push(4, 5);
  expect(muster(w, 0, [4])).toBe(true);
  endDay(w);
  expect(left(p)).toBe(187);
  expect(left(p.companies![0])).toBe(375);
  const id = p.save.team[0];
  expect(muster(w, 0, p.save.team.slice(1), 0)).toBe(true);
  expect(muster(w, 0, [4, id], 1)).toBe(true);
  expect(selectArmy(w, 0, 1)).toBe(true);
  expect(left(p)).toBe(187);
  p.position = 19;
  expect(recallToCastle(w)).toBe(true);
  expect(recoveryDay(p)).toBe(5);
  expect(left(p)).toBe(187);
  heal(p, id);
  expect(allowance(p)).toBe(375);
  expect(left(p)).toBe(187);
  expect(allowance(p, p.companies![0].team)).toBe(187);
});
it("keeps ordinary wounds separate, and respects medicine and the infirmary", () => {
  const w = defeat(0, true),
    p = w.sides[0];
  expect(recoveryDay(p)).toBe(4);
  injure(p, 4, 1, false, false);
  expect(hpLoss(p, 4, 1)).toBe(30);
  expect(allowance(p, [4])).toBe(250);
  injure(p, 4, 1, true, true);
  expect(recoveryDay(p, [4])).toBe(3);
  expect(allowance(p, [4])).toBe(125);
});
it("restores normal speed mid-route in the multi-day forecast", () => {
  const w = defeat(),
    p = w.sides[0];
  p.seen = w.map.map((_, i) => i);
  w.map.forEach((v) => (v.next = 999));
  const nav = navigation(w, 0);
  const route = nav.board.ids
    .map((id) => nav.plan(id))
    .find((r) => r && r.cost > 550 && r.cost < 590)!;
  expect(route.ends[0]).toBe(p.position);
  expect(route.days).toBe(4);
  expect(route.today).toEqual([]);
});
