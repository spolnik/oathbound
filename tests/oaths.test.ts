import { it, expect } from "vitest";
import { orders, callKnight } from "../src/kingdom/orders";
import {
  validBond,
  vowPreview,
  earnBond,
  swear,
  pledge,
  tales,
  oathOrders,
} from "../src/kingdom/oaths";
import {
  startWorld,
  daily,
  supplies,
  battleOrders,
  makeBattle,
  finishBattle,
  replaySite,
} from "../src/kingdom/world";
import { banners, society, type House } from "../src/kingdom/economy";
import { home } from "../src/kingdom/realms";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
import { weaponFor, makeGear, names } from "../src/game";

function setup(h: House, s: 0 | 1) {
  const w = startWorld(
    0,
    false,
    false,
    h,
    "River",
    2,
    true,
    undefined,
    false,
    undefined,
    h,
  );
  const p = w.sides[s],
    e = society(w, s);
  p.built = [1];
  p.castleTier = 3;
  p.upgrades = { 1: 3 };
  e.charge = 30;
  const knight = callKnight(w, s, 3, orders[h].company[2][0])!;
  expect(knight).toBeDefined();
  p.save.team[3] = knight;
  return { w, p, e, knight };
}
for (const h of banners)
  for (const s of [0, 1] as const)
    it(
      h + " · one sworn pair or a real supply contract for crown " + s,
      async () => {
        const { w, p, e, knight } = setup(h, s);
        expect(earnBond(w, s, [knight, -1])).toBeUndefined();
        expect(earnBond(w, s, p.save.team)).toMatchObject({
          knight,
          witness: p.save.team[0],
        });
        expect(earnBond(w, s, [knight, p.save.team[1]])).toBeUndefined();
        expect(validBond(p, w.day)).toBe(true);
        const branch = structuredClone(w),
          b = branch.sides[s];
        expect(swear(w, s, "road")).toBe(true);
        expect(swear(w, s, "hearth")).toBe(false);
        const saved = (
          await readBookmark(await encodeBookmark(snapshot(w, "Vows")))
        ).world;
        expect(saved.sides[s].society?.bond).toEqual(e.bond);
        const calls = oathOrders(p, p.save.team, s === 0);
        expect(calls.map((o) => o.unit)).toEqual([knight, p.save.team[0]]);
        expect(calls[0]).toMatchObject({
          effects: [tales[h].road[2]],
          friendly: s === 0,
          turns: 2,
        });
        expect(oathOrders(p, p.save.team.slice(1), true)).toHaveLength(0);
        const q = battleOrders(w, { at: home[1], type: "field", attacker: 1 })
          .field.orders!;
        expect(q).toEqual(expect.arrayContaining(calls));
        const [, , site, goods, n] = tales[h].hearth;
        const at = branch.map.findIndex(
          (v) => v.kind === site && (s === 0 ? v.x < 7 : v.x > 7),
        );
        expect(at).toBeGreaterThanOrEqual(0);
        branch.map[home[s]].links = [at];
        branch.map[at].owner = s;
        const before = daily(branch, s)[goods];
        b.society!.tradition = { path: "civic", rank: 1 };
        const active = daily(branch, s)[goods];
        expect(pledge(branch, s, supplies(branch, s).linked)).toBe(true);
        expect(b.society!.bond?.choice).toBe("hearth");
        expect(daily(branch, s)[goods]).toBe(active + n);
        branch.sides[s ? 0 : 1].position = at;
        const blocked = daily(branch, s)[goods];
        delete b.society!.bond;
        expect(daily(branch, s)[goods]).toBe(blocked);
        expect(before).toBeGreaterThanOrEqual(0);
      },
    );
it("an order recruit earns a hearing in a real victory, never a remote replay", () => {
  const { w, p, e } = setup("human", 0),
    s = p.save;
  s.xp.fill(2900);
  s.gear = s.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  const at = w.map.findIndex((v) => v.kind === "D");
  p.firstClears = [at];
  function win() {
    const f = makeBattle(w, w.pending!, () => 0.4);
    while (f.turn) f.advance();
    expect(f.won).toBe(true);
    finishBattle(w, f);
  }
  expect(replaySite(w, at)).toBe(true);
  win();
  expect(e.bond).toBeUndefined();
  w.pending = {
    type: "neutral",
    attacker: 0,
    at: w.map.findIndex((v) => v.kind === "G"),
  };
  win();
  expect(e.bond?.knight).toBe(s.team[3]);
  expect(e.bond?.witness).toBe(s.team[0]);
  e.bond!.witness = e.bond!.knight;
  expect(validBond(p, w.day)).toBe(false);
});

for (const h of banners)
  it(
    "previews the actual first witness and the active field vow for " + h,
    () => {
      const { w, p, knight } = setup(h, 0);
      const original = structuredClone(w);
      const team = p.save.team;
      const alternate = [team[2], knight, team[1], team[0]];
      expect(vowPreview(w, team)).toContain(
        names[knight] + " & " + names[team[0]],
      );
      expect(vowPreview(w, alternate)).toContain(
        names[knight] + " & " + names[team[2]],
      );
      expect(vowPreview(w, team.slice(0, 3))).toContain(
        "Field " + names[knight],
      );
      expect(w).toEqual(original);
      const b = earnBond(w, 0, alternate)!;
      expect(b.witness).toBe(team[2]);
      expect(vowPreview(w, team)).toContain("Hear their petition");
      expect(swear(w, 0, "road")).toBe(true);
      expect(vowPreview(w, team)).toContain("for 2 turns");
      expect(vowPreview(w, team.slice(0, 3))).toContain("Deploy both");
      b.choice = "hearth";
      expect(vowPreview(w, team)).toBeUndefined();
    },
  );
