import { it, expect } from "vitest";
import { startWorld } from "../src/kingdom/world";
import {
  courtWins,
  frontierLeader,
  frontierDawn,
  validContest,
  winsAtDawn,
} from "../src/kingdom/epic";
import { courtObjective } from "../src/kingdom/frontier";

function claimant(i: number) {
  const w = startWorld(
    0,
    false,
    false,
    undefined,
    "Front0",
    8,
    true,
    "downs",
    true,
  );
  const p = w.sides[i];
  p.wins = courtWins;
  const c = w.marches!;
  for (const at of c.sites.slice(0, 4)) w.map[at].owner = i;
  const notices: string[] = [];
  const dawn = () => {
    w.day++;
    frontierDawn(w, (t) => notices.push(t));
  };
  return { w, p, c, dawn, notices };
}
it.each([2, 3, 4, 5, 6, 7])(
  "independent court %i can earn an Epic ending",
  (i) => {
    const { w, p, dawn, notices } = claimant(i);
    expect(frontierLeader(w)).toBe(i);
    expect(courtObjective(w, i)).toBeUndefined();
    dawn();
    dawn();
    expect(winsAtDawn(w, i)).toBe(true);
    expect(w.winner).toBeUndefined();
    dawn();
    expect(w.winner).toBe(i);
    expect(notices[2]).toContain(p.court!.name);
    expect(validContest(JSON.parse(JSON.stringify(w)))).toBe(true);
    w.winner = i === 7 ? 2 : 7;
    expect(validContest(w)).toBe(false);
  },
);
it("losing a keep or seat breaks the oath and fallen or unproven houses cannot restart it", () => {
  const { w, p, c, dawn } = claimant(2);
  dawn();
  dawn();
  w.map[c.sites[0]].owner = 0;
  dawn();
  expect(c.dawns).toBe(0);
  w.map[c.sites[0]].owner = 2;
  dawn();
  expect(c.dawns).toBe(1);
  w.map[p.court!.seat].owner = 1;
  dawn();
  expect(c.dawns).toBe(0);
  w.map[p.court!.seat].owner = 2;
  p.wins--;
  dawn();
  expect(c.dawns).toBe(0);
  p.wins++;
  p.court!.fallen = true;
  dawn();
  expect(c.dawns).toBe(0);
});
it("rejects malformed or out-of-range claimants before indexing the world", () => {
  const { w, c } = claimant(2);
  c.dawns = 1;
  c.leader = 8;
  expect(validContest(w)).toBe(false);
  w.winner = 2;
  c.winner = 2;
  c.leader = 2;
  c.dawns = 3;
  c.sites[0] = -1;
  expect(validContest(w)).toBe(false);
});
