import { it, expect, vi } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  navigation,
  march,
  endDay,
  encounterAt,
  type World,
} from "../src/kingdom/world";
import {
  seekPeace,
  hostile,
  pact,
  seatOf,
  negotiate,
  protectedSite,
  foreignAid,
  summit,
} from "../src/kingdom/diplomacy";
import { courtTurns } from "../src/kingdom/frontier";
import { trade } from "../src/kingdom/warfare";
import { campaign } from "../src/kingdom/realms";
const world = (n = 8, k = 0) => startWorld(k, false, false, "human", "OATH", n);
function play(w: World) {
  const f = makeBattle(w, w.pending!, () => 0.46);
  while (f.turn) f.advance();
  return finishBattle(w, f);
}
it("leaves classic campaigns alone and gives every crown its own capital and troops", () => {
  expect(startWorld(0).council).toBeUndefined();
  for (let n = 3; n <= 8; n++)
    for (const [chapter] of campaign.entries()) {
      const w = world(n, chapter);
      expect(w.sides).toHaveLength(n);
      const seats = w.sides.map((p, i) => {
        const j = seatOf(w, i);
        expect(w.map[j].owner).toBe(i);
        expect(p.save.team).toHaveLength(4);
        return j;
      });
      expect(new Set(seats).size).toBe(n);
      expect(w.sides.filter((p) => p.save === w.sides[0].save)).toHaveLength(1);
    }
});
it("does not allow attacks, extra fees or convoy raids during a seven-day truce", () => {
  const w = world(4),
    p = w.sides[0],
    r = w.sides[1];
  r.position = 19;
  p.seen.push(19);
  expect(negotiate(w, 1, "Alliance")).toBe(false);
  expect(negotiate(w, 1, "Truce")).toBe(true);
  expect(negotiate(w, 1, "Truce")).toBe(false);
  expect(p.save.gold).toBe(350);
  expect(negotiate(w, 1, "War")).toBe(false);
  expect(navigation(w, 0).plan(19)).toBeUndefined();
  expect(march(w, 0, 19)).toBe(false);
  w.convoys = [{ side: 0, source: 20, road: [19, 18], position: 20 }];
  const gold = r.save.gold;
  trade(
    w,
    () => false,
    () => {},
  );
  expect(r.save.gold).toBe(gold);
  expect(w.convoys).toHaveLength(0);
  w.day = 7;
  expect(hostile(w, 0, 1)).toBe(false);
  w.day = 8;
  expect(hostile(w, 0, 1)).toBe(true);
  expect(encounterAt(w, 0, 19)).toBe("field");
});
it("allies trade, provide nearby support, share scouts and respect a break period", () => {
  const w = world(),
    p = w.sides[0],
    seat = seatOf(w, 2),
    near = w.map[seat].links[0];
  expect(negotiate(w, 2, "Alliance")).toBe(true);
  expect(p.save.gold).toBe(150);
  expect(protectedSite(w, 0, seat)).toBe(true);
  expect(navigation(w, 0).areas.has(seat)).toBe(false);
  expect(navigation(w, 0).plan(seat)).toBeUndefined();
  expect(foreignAid(w, 0, near, true)).toHaveLength(1);
  w.day++;
  summit(w, () => {});
  expect(p.save.gold).toBe(185);
  expect(p.seen).toContain(near);
  expect(negotiate(w, 2, "War")).toBe(false);
  expect(negotiate(w, 2, "Truce")).toBe(true);
  expect(negotiate(w, 3, "Alliance")).toBe(false);
  expect(foreignAid(w, 0, near, true)).toHaveLength(0);
});
it("attacks a foreign throne only after a declaration, uses its real party and dissolves the defeated house", () => {
  const w = world(4),
    p = w.sides[0],
    at = seatOf(w, 2);
  expect(encounterAt(w, 0, at)).toBeUndefined();
  expect(negotiate(w, 2, "War")).toBe(true);
  expect(encounterAt(w, 0, at)).toBe("border");
  p.save.xp.fill(2900);
  p.position = w.map[at].links[0];
  p.moves = 12;
  p.seen = w.map.map((_, i) => i);
  expect(march(w, 0, at)).toBe(true);
  expect(w.pending?.foreign).toBe(2);
  p.engine = "Catapult";
  expect(makeBattle(w, w.pending!).frames[0].siege?.engine).toBe("Catapult");
  expect(makeBattle(w, w.pending!).ids.slice(4)).toEqual(w.sides[2].save.team);
  const next = structuredClone(w);
  expect(play(next)?.gold).toBeGreaterThan(0);
  expect(next.sides[2].court!.fallen).toBe(true);
  expect(next.map[at].owner).toBe(0);
  expect(next.winner).toBeUndefined();
  expect(negotiate(next, 2, "Truce")).toBe(false);
});
it("resumes remaining rulers exactly once after an incoming border battle", () => {
  const w = world(3);
  negotiate(w, 2, "War");
  w.day = 10;
  const p = w.sides[0],
    r = w.sides[2];
  p.save.xp.fill(2900);
  const at = w.map[r.position].links.find(
    (i) => !["C", "D", "F"].includes(w.map[i].kind),
  )!;
  w.map[r.position].links = [at];
  p.position = at;
  courtTurns(w, () => {});
  expect(w.pending?.incoming).toBe(true);
  const next = structuredClone(w);
  play(next);
  expect(next.day).toBe(10);
  expect(next.council?.queue).toBeUndefined();
  expect(next.map[at].owner).not.toBe(2);
});
it("runs eight kingdoms for weeks across every realm, with finite income and no fallen claimants", () => {
  let seed = 5;
  const mock = vi
    .spyOn(Math, "random")
    .mockImplementation(
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    );
  try {
    for (let chapter = 0; chapter < 6; chapter++) {
      const w = world(8, chapter);
      for (let i = 0; i < 28 && w.winner === undefined; i++) {
        const before = w.day;
        endDay(w);
        for (let j = 0; w.pending && j < 15; j++) play(w);
        expect(w.pending).toBeUndefined();
        if (w.winner === undefined) expect(w.day).toBe(before + 1);
        for (const p of w.sides)
          expect(Number.isFinite(p.save.gold)).toBe(true);
        for (const v of w.map)
          if (v.owner !== null)
            expect(w.sides[v.owner].court?.fallen).not.toBe(true);
      }
      expect(w.sides.slice(2).some((p) => p.wins > 0)).toBe(true);
    }
  } finally {
    mock.mockRestore();
  }
}, 30000);

it("lets only the AI story rival pay for a ceasefire after repeated border losses", () => {
  const w = world(4),
    gold = w.sides[1].save.gold;
  expect(hostile(w, 1, 3)).toBe(true);
  seekPeace(w, 3, 1, () => {});
  expect(hostile(w, 1, 3)).toBe(true);
  w.day += 2;
  seekPeace(w, 3, 1, () => {});
  expect(pact(w, 1, 3).status).toBe("Truce");
  expect(w.sides[1].save.gold).toBe(gold - 150);
  expect(w.sides[3].save.gold).toBe(gold + 150);
  expect(w.sides[0].save.gold).toBe(500);
});
