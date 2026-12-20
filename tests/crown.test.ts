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
  carryingVote,
  escortTargets,
  hireEscort,
  recallEscort,
  escortFee,
  escortAt,
  secureMajority,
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

for (const s of [0, 1] as const) {
  function isolated() {
    const w = campaign(),
      seats = w.road!.seats.slice(0, 3);
    for (const id of seats) w.map[id].owner = s;
    w.road!.pledges[s] = seats;
    for (const v of w.map) if (v.kind === "O" || v.kind === "T") v.owner = null;
    w.sides[s].save.gold = 2 * escortFee;
    return { w, seats };
  }
  it(
    "can finish a majority by carrying an isolated third seat, side " + s,
    () => {
      const { w, seats } = isolated();
      for (const kind of ["O", "T"])
        w.map.find((v) => v.kind === kind)!.owner = s;
      expect(hireEscort(w, s, 0, seats[0])).toBe(true);
      expect(hireEscort(w, s, 1, seats[1])).toBe(true);
      expect(escortTargets(w, s)).toEqual([seats[2]]);
      w.sides[s].position = seats[2];
      expect(escortTargets(w, s)).toEqual([]);
      expect(carryingVote(w, s, true)).toBe(true);
      expect(carryingVote(w, s)).toBe(false);
      expect(proclaim(w, s)).toBe(true);
      expect(carryingVote(w, s)).toBe(true);
    },
  );
  it("only lets the patron pay for each cut vote once, ruler " + s, () => {
    const {
        w,
        seats: [at, other],
      } = isolated(),
      p = w.sides[s];
    expect(delegates(w, s)).toEqual([]);
    expect(hireEscort(w, s, 0, at)).toBe(false);
    const towers = w.map.filter((v) => v.kind === "T");
    towers[0].owner = s;
    w.map.find((v) => v.kind === "O")!.owner = s;
    expect(hireEscort(w, s, 0, at)).toBe(true);
    expect(hireEscort(w, s, 0, other)).toBe(false);
    expect(hireEscort(w, s, 1, at)).toBe(false);
    expect(delegates(w, s)).toEqual([at]);
    expect(p.save.gold).toBe(escortFee);
    expect(recallEscort(w, s === 1 ? 0 : 1, 0)).toBe(false);
    const fork = structuredClone(w);
    expect(recallEscort(fork, s, 0)).toBe(true);
    expect(fork.sides[s].save.gold).toBe(escortFee);
    expect(delegates(fork, s)).toEqual([]);
    towers[1].owner = 1 - s;
    expect(delegates(w, s)).toEqual([]);
    reconcile(w, silent);
    towers[1].owner = null;
    expect(escortAt(w, s, at)).toBeUndefined();
    expect(hireEscort(w, s, 0, other)).toBe(true);
    expect(hireEscort(w, s, 1, at)).toBe(false);
    w.map[other].owner = 1 - s;
    reconcile(w, silent);
    expect(w.road!.escorts).toEqual({});
    expect(w.road!.pledges[s]).not.toContain(other);
  });
  it(
    "buys a majority only when attainable and breaks it on a tie, ruler " + s,
    () => {
      const { w, seats } = isolated();
      for (const kind of ["O", "T"])
        w.map.find((v) => v.kind === kind)!.owner = s;
      secureMajority(w, s);
      expect(w.sides[s].save.gold).toBe(2 * escortFee);
      w.sides[s].position = seats[0];
      if (s === 1) successionDawn(w, silent);
      else {
        secureMajority(w, s);
        expect(proclaim(w, s)).toBe(true);
      }
      expect(w.road!.ceremony?.side).toBe(s);
      expect(carryingVote(w, s)).toBe(true);
      const fork = structuredClone(w);
      fork.sides[s].position = seats[1];
      expect(carryingVote(fork, s)).toBe(false);
      expect(w.sides[s].save.gold).toBe(0);
      w.map.find((v) => v.kind === "O" && v.owner === null)!.owner = 1 - s;
      w.day++;
      successionDawn(w, silent);
      expect(w.road!.ceremony).toBeUndefined();
      expect(delegates(w, s)).toHaveLength(2);
    },
  );
}
it("the paid ferrymen carry just their own pledged vote while Ironhold holds the town", () => {
  const w = campaign(),
    at = w.road!.seats[0];
  w.opening!.purse = "delivered";
  w.map[at].owner = 0;
  w.road!.pledges[0] = [at];
  expect(escortAt(w, 0, at)).toBe("Ferrymen");
  expect(delegates(w, 0)).toEqual([at]);
  w.map[at].owner = 1;
  reconcile(w, silent);
  w.map[at].owner = 0;
  expect(delegates(w, 0)).toEqual([]);
});
