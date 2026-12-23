import { it, expect } from "vitest";
import { makeGear, weaponFor, canEquip } from "../src/game";
import {
  concessions,
  parley,
  refit,
  settleTerms,
  refuge,
} from "../src/kingdom/aftermath";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  startWorld,
  makeBattle,
  finishBattle,
  settle,
} from "../src/kingdom/world";
import { armies } from "../src/kingdom/armies";
import { society } from "../src/kingdom/economy";
import { home } from "../src/kingdom/realms";
const start = () => startWorld(0, false, false, undefined, "River", 2, true);
for (const winner of [0, 1] as const) {
  it(
    "strips only the routed company, draws spares first, and limits free kits for victor " +
      winner,
    () => {
      const w = start(),
        loser = winner === 0 ? 1 : 0;
      const a = w.sides[winner].save,
        b = w.sides[loser].save;
      a.xp.fill(2900);
      a.gear = a.team.flatMap((owner) =>
        [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
          ...makeGear(slot, set, 6, 5, weaponFor(owner)),
          owner,
          plus: 16,
        })),
      );
      const pieces = b.team.map((owner) => ({
        ...makeGear(6, 1, 2, 1, weaponFor(owner)),
        owner,
      }));
      const spare = makeGear(2, 1, 4, 3);
      b.gear = [...pieces, spare];
      const fort = loser ? 15 : 28;
      w.map[fort].owner = loser;
      w.pending = { type: "field", at: fort + 1, attacker: 0 };
      const fight = makeBattle(w, w.pending, () => 0.4);
      while (fight.turn) fight.advance();
      const result = finishBattle(w, fight)!;
      expect(w.sides[loser].position).toBe(fort);
      expect(
        a.gear.filter((g) => pieces.some((x) => x.id === g.id)),
      ).toHaveLength(4);
      expect(b.gear).toHaveLength(8);
      expect(
        b.gear.every((g) => g.owner !== null && canEquip(g, g.owner)),
      ).toBe(true);
      expect(spare.owner).not.toBeNull();
      if (winner === 1)
        expect(result.routed).toEqual({ at: fort, lost: 4, fitted: 8 });
      else expect(w.parley).toBeDefined();
      b.gear = [];
      expect(refit(w, loser, new Set(b.team))).toBe(0);
      expect(refuge(w, loser, fort)).toBe(home[loser]);
    },
  );
}
it("pays ransom only once from the real treasury, even on a reload", () => {
  const w = start();
  parley(w);
  const copy = JSON.parse(JSON.stringify(w));
  const [p, r] = copy.sides;
  r.save.gold = 137;
  expect(settleTerms(copy, "ransom")).toBe(true);
  expect(p.save.gold).toBe(637);
  expect(r.save.gold).toBe(0);
  expect(settleTerms(copy, "ransom")).toBe(false);
});
it("honors past mercy and transfers a real captain without duplicating a deployed knight", () => {
  const w = start(),
    [p, r] = w.sides;
  parley(w);
  const id = w.parley!.id;
  p.save.gold = 6000;
  r.save.xp[id] = 752;
  expect(settleTerms(w, "recruit")).toBe(false);
  expect(settleTerms(w, "mercy")).toBe(true);
  expect(society(w, 0).loyalty).toBe(80);
  parley(w);
  r.save.roster.push(10);
  const { price } = concessions(w)!;
  p.save.gold = price - 1;
  expect(settleTerms(w, "recruit")).toBe(false);
  p.save.gold++;
  const next = structuredClone(w);
  expect(settleTerms(next, "recruit")).toBe(true);
  expect(settleTerms(next, "recruit")).toBe(false);
  expect(next.sides[0].save.gold).toBe(0);
  expect(next.sides[1].save.gold).toBe(500 + price);
  expect(next.sides[0].save.xp[id]).toBe(752);
  expect(next.sides[0].save.roster.filter((i) => i === id)).toHaveLength(1);
  expect(next.sides[1].save.roster).not.toContain(id);
  expect(armies(next.sides[1])[0].team).toContain(10);
  expect(armies(next.sides[1])[0].team).not.toContain(id);
});
it("rejects decisions after expiry, during fighting or when a knight already serves", () => {
  const w = start();
  society(w, 1).loyalty = 60;
  parley(w);
  const id = w.parley!.id;
  w.sides[0].save.gold = 5000;
  expect(concessions(w)?.reason).toBeUndefined();
  w.sides[0].save.roster.push(id);
  expect(settleTerms(w, "recruit")).toBe(false);
  w.pending = { at: 20, type: "field", attacker: 0 };
  expect(settleTerms(w, "mercy")).toBe(false);
  delete w.pending;
  w.day = 5;
  expect(settleTerms(w, "ransom")).toBe(false);
});

for (const type of ["gate", "last"] as const) {
  it(
    "refits a repelled attacker at the " +
      type +
      " without duplicating spoils or opening a field rally",
    () => {
      const w = newCampaign(0, "grand", false, "River");
      const [player, rival] = w.sides;
      const captain = rival.save.team[0];
      const worn = {
        ...makeGear(6, 1, 5, 4, weaponFor(captain)),
        owner: captain,
      };
      const spare = makeGear(2, 1, 2, 1);
      rival.save.gear = [worn, spare];
      player.garrison = [5];
      player.save.roster.push(5);
      for (let pass = 0; pass < 2; pass++) {
        w.pending = { type, at: home[0], attacker: 1 };
        const fight = makeBattle(w, w.pending, () => 0.45);
        while (fight.turn) fight.advance();
        const result = settle(w, { ...fight, won: true });
        expect(result?.captured).toHaveLength(pass ? 2 : 1);
        expect(player.save.gear.filter((g) => g.id === worn.id)).toHaveLength(
          1,
        );
        expect(rival.save.gear.some((g) => g.id === worn.id)).toBe(false);
        expect(rival.save.gear).toHaveLength(pass ? 0 : 2);
        if (!pass) expect(spare.owner).toBe(captain);
        expect(rival.levy).toEqual([captain]);
        expect(rival.retreats).toBeUndefined();
        expect(rival.position).toBe(home[1]);
      }
    },
  );
}
it("does not rearm the garrison on the way to a last stand", () => {
  const w = newCampaign(0, "grand", false, "River"),
    rival = w.sides[1];
  rival.garrison = [5];
  rival.save.roster.push(5);
  const spare = makeGear(2, 1, 2, 1);
  rival.save.gear = [{ ...makeGear(2, 1, 5, 3), owner: 5 }, spare];
  w.pending = { type: "gate", at: home[1], attacker: 0 };
  const fight = makeBattle(w, w.pending, () => 0.45);
  while (fight.turn) fight.advance();
  settle(w, { ...fight, won: true });
  expect(w.pending?.type).toBe("last");
  expect(rival.levy).toBeUndefined();
  expect(spare.owner).toBeNull();
});
