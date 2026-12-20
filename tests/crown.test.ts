import { gateStats } from "../src/kingdom/citadels";
import { land } from "../src/kingdom/land";
import { it, expect } from "vitest";
import { makeGear, weaponFor } from "../src/game";
import {
  makeBattle,
  startWorld,
  finishBattle,
  ready,
  type World,
} from "../src/kingdom/world";
import {
  reconcile,
  delegates,
  promiseSeat,
  proclaim,
  successionDawn,
  severed,
  endFieldWar,
} from "../src/kingdom/crown";
import { endingScript } from "../src/kingdom/Story";

const campaign = () => startWorld(0, false, false, undefined, "River", 2, true);
const silent = () => {};
function play(w: World) {
  const f = makeBattle(w, w.pending!, () => 0.4);
  while (f.turn) f.advance();
  finishBattle(w, f);
}
for (const side of [0, 1] as const) {
  it(
    "protects the three dawn coronation for ruler " +
      side +
      " and lets the opponent break it",
    () => {
      const w = campaign(),
        p = w.sides[side],
        c = w.road!;
      p.wood = p.stone = p.save.gold = 1000;
      const seats = c.seats.slice(0, 3);
      for (const id of seats) {
        expect(promiseSeat(w, side, id)).toBe(false);
        w.map[id].owner = side;
      }
      expect(proclaim(w, side)).toBe(false);
      for (const v of w.map) if (v.kind !== "C") v.owner = side;
      for (const id of c.seats.slice(3)) w.map[id].owner = null;
      const board = land(w.chapter, w.seed, true);
      w.clearedSites = Object.fromEntries(
        [...board.extras]
          .filter(([, v]) => v.kind === "P")
          .map(([id]) => [id, 1]),
      );
      if (!side) {
        for (const id of seats) {
          expect(promiseSeat(w, side, id)).toBe(true);
          expect(promiseSeat(w, side, id)).toBe(false);
        }
        expect(proclaim(w, side)).toBe(true);
      } else successionDawn(w, silent);
      expect(p.wood).toBe(990);
      expect(p.save.gold).toBe(580);
      expect(c.ceremony).toEqual({ side, dawn: 4 });
      const siege = structuredClone(w);
      for (const id of siege.map[seats[1]].links)
        siege.map[id].owner = 1 - side;
      expect(delegates(siege, side)).not.toContain(seats[1]);
      siege.sides[side].position = seats[1];
      expect(delegates(siege, side)).toContain(seats[1]);
      siege.sides[side].position = p.position;
      siege.day = 2;
      successionDawn(siege, silent);
      expect(siege.road!.ceremony).toBeUndefined();
      expect(siege.road!.pledges[side]).toHaveLength(3);
      const fork = structuredClone(w);
      fork.map[seats[0]].owner = 1 - side;
      reconcile(fork, silent);
      expect(fork.road!.ceremony).toBeUndefined();
      expect(fork.road!.pledges[side]).toHaveLength(2);
      for (let day = 2; day <= 4; day++) {
        w.day = fork.day = day;
        expect(w.winner).toBeUndefined();
        successionDawn(w, silent);
        successionDawn(fork, silent);
      }
      expect(w.winner).toBe(side);
      expect(w.road!.ending).toBe("Coronation");
      expect(endingScript(w, side ? 4 : 3)).toBeDefined();
      expect(fork.winner).toBeUndefined();
    },
  );
  for (const route of ["Conquest", "Surrender"]) {
    it("resolves " + route + " through real battles for ruler " + side, () => {
      const w = campaign(),
        p = w.sides[side],
        s = p.save;
      s.xp.fill(2900);
      s.gear = s.team.flatMap((owner) =>
        [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
          ...makeGear(slot, set, 6, 5, weaponFor(owner)),
          owner,
          plus: 16,
        })),
      );
      if (route === "Surrender") {
        const [a, b] = w.road!.supply[1 - side];
        w.map[a].owner = side;
        expect(endFieldWar(w, side)).toBe(false);
        w.map[b].owner = side;
        expect(severed(w, side)).toBe(2);
        w.pending = { type: "field", at: a, attacker: side };
        play(w);
      } else {
        expect(ready(w, side)).toBe(false);
        const mine = w.map.find((v) => v.kind === "O")!;
        mine.owner = side;
        expect(ready(w, side)).toBe(true);
        mine.owner = null;
        expect(ready(w, side)).toBe(false);
        p.built.push(3);
        p.upgrades = { 3: 2 };
        expect(ready(w, side)).toBe(true);
        w.pending = { type: "gate", at: side ? 18 : 26, attacker: side };
        play(w);
        expect(w.pending?.type).toBe("last");
        play(w);
      }
      expect(w.winner).toBe(side);
      expect(w.road!.ending).toBe(route);
    });
  }
}

it("weakens both royal gates when an attacker seizes supply villages", () => {
  for (const s of [0, 1] as const) {
    const w = campaign(),
      at = s ? 18 : 26;
    const before = gateStats(w, s, s, at, true);
    for (const id of w.road!.supply[1 - s]) w.map[id].owner = s;
    const after = gateStats(w, s, s, at, true);
    expect(before.max - after.max).toBe(190);
    expect(before.tower - after.tower).toBe(10);
  }
});
