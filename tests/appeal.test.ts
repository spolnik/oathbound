import { it, expect } from "vitest";
import { startWorld } from "../src/kingdom/world";
import {
  appeal,
  appealFee,
  appealOptions,
  hearingAt,
  hearingDays,
  delegates,
  proclaim,
  reconcile,
  successionDawn,
  hireEscort,
  secureMajority,
} from "../src/kingdom/crown";
import type { Side } from "../src/kingdom/realms";
function council(s: Side) {
  const w = startWorld(0, false, false, undefined, "River", 2, true);
  const c = w.road!,
    rival = s ? 0 : 1,
    [from, a, b, target] = c.seats;
  c.pledges[s] = [from];
  c.pledges[rival] = [a, b, target];
  for (const id of [a, b, target]) w.map[id].owner = rival;
  w.map[from].owner = s;
  w.sides[s].position = from;
  w.sides[s].save.gold = appealFee;
  w.sides[rival].position = target;
  for (const v of w.map) if (v.kind === "O" || v.kind === "T") v.owner = rival;
  c.escorts = { 0: { side: rival, at: a }, 1: { side: rival, at: b } };
  expect(proclaim(w, rival)).toBe(true);
  return { w, c, rival, from, a, b, target } as const;
}
for (const s of [0, 1] as const) {
  it(
    "uses a single active vote to interrupt an unescorted majority for ruler " +
      s,
    () => {
      const { w, c, rival, from, a, b, target } = council(s);
      expect(appealOptions(w, s)?.targets).toEqual([target]);
      expect(appeal(w, s, from, a)).toBe(false);
      expect(appeal(w, s, target, from)).toBe(false);
      w.sides[s].save.gold--;
      expect(appeal(w, s, from, target)).toBe(false);
      w.sides[s].save.gold++;
      expect(appeal(w, s, from, target)).toBe(true);
      expect(c.ceremony).toBeUndefined();
      expect(w.sides[s].save.gold).toBe(0);
      const copy = structuredClone(w);
      copy.day += hearingDays - 1;
      expect(delegates(copy, s)).toEqual([]);
      expect(delegates(copy, rival)).toEqual([a, b]);
      expect(proclaim(copy, rival)).toBe(false);
      copy.day++;
      expect(delegates(copy, s)).toEqual([from]);
      expect(proclaim(copy, rival)).toBe(true);
      copy.sides[s].save.gold = 900;
      expect(appeal(copy, s, from, target)).toBe(false);
      expect(copy.sides[s].save.gold).toBe(900);
    },
  );
  it(
    "ends the hearing early when a town falls without restoring the petition for ruler " +
      s,
    () => {
      const { w, c, rival, from, target } = council(s);
      expect(appeal(w, s, from, target)).toBe(true);
      w.map[from].owner = rival;
      reconcile(w, () => {});
      expect(hearingAt(w, target)).toBeUndefined();
      expect(delegates(w, rival)).toContain(target);
      expect(c.pledges[s]).toEqual([]);
      expect(c.appeals?.[s]).toBeDefined();
    },
  );
}
it("Darius waits until the second dawn and pays for a challenge", () => {
  const { w, c, from, target } = council(1);
  const records: string[] = [];
  w.day = 2;
  successionDawn(w, (t) => records.push(t));
  expect(c.ceremony?.side).toBe(0);
  w.day++;
  successionDawn(w, (t) => records.push(t));
  expect(records.join(" ")).toContain("Darius challenged");
  expect(c.ceremony).toBeUndefined();
  expect(w.sides[1].save.gold).toBe(0);
  expect(hearingAt(w, from)).toEqual({ from, against: target, until: 10 });
});
it("never spends on an escort to bypass a hearing", () => {
  const { w, c, from, target } = council(0);
  expect(appeal(w, 0, from, target)).toBe(true);
  delete c.escorts![0];
  w.sides[1].save.gold = 900;
  expect(hireEscort(w, 1, 0, target)).toBe(false);
  secureMajority(w, 1);
  expect(w.sides[1].save.gold).toBe(900);
});
it("disallows petitions after battle starts, after victory or without a majority", () => {
  const { w, c, from, target } = council(0);
  w.pending = { type: "field", at: target, attacker: 1 };
  expect(appeal(w, 0, from, target)).toBe(false);
  delete w.pending;
  w.winner = 1;
  expect(appeal(w, 0, from, target)).toBe(false);
  delete w.winner;
  delete c.escorts;
  expect(appeal(w, 0, from, target)).toBe(false);
  expect(w.sides[0].save.gold).toBe(appealFee);
});

it("protects a coronation with a fourth active vote and never charges the petitioner", () => {
  const { w, c, from, target } = council(1);
  const extra = c.seats[4];
  // Switch the petitioner's seat for the ferrymen, who can carry their own vote.
  w.map[from].owner = 0;
  w.map[extra].owner = 1;
  w.sides[1].position = extra;
  c.pledges[1] = [extra];
  c.pledges[0].push(from);
  w.opening!.purse = "delivered";
  expect(delegates(w, 0)).toHaveLength(4);
  expect(appeal(w, 1, extra, target)).toBe(false);
  w.day = 3;
  successionDawn(w, () => {});
  expect(c.ceremony?.side).toBe(0);
  expect(w.sides[1].save.gold).toBe(appealFee);
});
