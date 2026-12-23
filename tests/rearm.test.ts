import { test, expect, vi } from "vitest";
import { makeGear, weaponFor, canEquip, xpAtLevel } from "../src/game";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { startWorld, makeBattle, finishBattle } from "../src/kingdom/world";
import {
  rearmOffer,
  rearm,
  quartermaster,
  rearmCompany,
} from "../src/kingdom/rearm";
import {
  recordRetreat,
  rally,
  planRecovery,
  rallyOrder,
} from "../src/kingdom/rally";
import { houseSets } from "../src/kingdom/quartermaster";
import { refit } from "../src/kingdom/aftermath";
import { prices, banners, found } from "../src/kingdom/economy";

function setup() {
  const w = newCampaign(0, "renown", false, "Ridge");
  const p = w.sides[0],
    save = p.save;
  save.gold = 30000;
  save.ore = 1;
  save.gear = [];
  recordRetreat(w, 0);
  return { w, p, save };
}

for (const side of [0, 1] as const)
  for (const mode of ["grand", "renown", "epic"] as const) {
    test(
      mode +
        " · company rearmament available once at every refuge for ruler " +
        side,
      () => {
        for (let chapter = 0; chapter < 6; chapter++) {
          const w = newCampaign(chapter, mode, false, "Ridge", "story");
          const p = w.sides[side],
            s = p.save;
          s.gold = 18000;
          s.ore = 1;
          s.gear = [];
          recordRetreat(w, side);
          const offer = rearmOffer(w, side, 0, 4)!;
          expect(offer.orders).toHaveLength(16);
          expect(offer.bought).toBe(192);
          expect(offer.gold).toBe(3200 + 64 * prices(w, side, "ore").buy);
          expect(rearm(w, side, offer)).toBe(true);
          expect(s.gold).toBe(18000 - offer.gold);
          expect(s.ore).toBe(1);
          expect(s.gear).toHaveLength(16);
          expect(
            s.gear.every(
              (g) =>
                g.rank === 2 &&
                g.tier === 3 &&
                g.owner !== null &&
                canEquip(g, g.owner),
            ),
          ).toBe(true);
          expect(new Set(s.gear.map((g) => g.id)).size).toBe(16);
          const loaded = JSON.parse(JSON.stringify(w));
          expect(rearm(loaded, side, offer)).toBe(false);
          expect(rearmOffer(loaded, side, 0, 2)).toBeUndefined();
          expect(loaded.sides[side].save.gold).toBe(s.gold);
        }
      },
    );
  }
test("every faction offers its own pair and the preview spends nothing", () => {
  const { w, p, save } = setup();
  for (const house of banners) {
    p.society = found(house);
    const random = vi.spyOn(Math, "random");
    try {
      const quote = rearmOffer(w, 0, 0, 4)!;
      expect(random).not.toHaveBeenCalled();
      expect(quote.orders.map((g) => g.set).slice(0, 4)).toEqual([
        houseSets[house],
        houseSets[house],
        2,
        2,
      ]);
    } finally {
      random.mockRestore();
    }
  }
  expect(save.gear).toHaveLength(0);
  expect(save.ore).toBe(1);
  expect(save.gold).toBe(30000);
});
test("the order is atomic if unaffordable, stale, interrupted or expired", () => {
  const { w, p, save } = setup();
  const offer = rearmOffer(w, 0, 0, 2)!;
  save.gold = offer.gold - 1;
  expect(rearm(w, 0, offer)).toBe(false);
  expect(save.gold).toBe(offer.gold - 1);
  save.gold = 12000;
  w.pending = { type: "field", at: 19, attacker: 1 };
  expect(rearm(w, 0, offer)).toBe(false);
  delete w.pending;
  const home = p.position;
  p.position = 19;
  expect(rearm(w, 0, offer)).toBe(false);
  p.position = home;
  save.ore = 120;
  expect(rearm(w, 0, offer)).toBe(false);
  save.ore = 1;
  save.gear = [{ ...makeGear(2, 0, 1, 1), owner: save.team[0] }];
  expect(rearm(w, 0, offer)).toBe(false);
  expect(save.gear).toHaveLength(1);
  expect(save.gold).toBe(12000);
  save.gear = [];
  w.day = 3;
  expect(rally(w, 0, 0, "drill")).toBe(true);
  expect(rearmOffer(w, 0, 0, 2)).toEqual(offer);
  w.day++;
  expect(rallyOrder(w, 0)?.order).toBe("drill");
  expect(rearm(w, 0, offer)).toBe(false);
  expect(save.ore).toBe(1);
});
test("the quartermaster respects the actual routed squad, other commands and protected gear", () => {
  const { w, p, save } = setup();
  const id = save.team[0];
  p.companies = [{ id: 1, team: [id], position: p.position, moves: 1 }];
  save.team = save.team.slice(1);
  save.roster.push(5);
  save.team.push(5);
  recordRetreat(w, 0);
  const owner = save.team[0];
  const chest = { ...makeGear(2, 0, 1, 0), owner };
  const locked = { ...makeGear(0, 0, 5, 4), locked: true };
  const tainted = {
    ...makeGear(3, 0, 5, 4),
    corruption: { rite: "iron", fate: "fractured" } as const,
  };
  const unbound = makeGear(6, 0, 1, 0, weaponFor(id));
  delete unbound.weapon;
  save.gear = [chest, locked, tainted, unbound];
  p.levy = [owner];
  expect(refit(w, 0, new Set([owner]))).toBe(0);
  p.companies[0].team = [save.team[1]];
  save.team[1] = id;
  save.team.pop();
  save.away = [5];
  const quote = rearmOffer(w, 0, 0, 2)!;
  expect(quote.orders.map((o) => o.id)).toEqual([
    owner,
    save.team[2],
    save.team[2],
  ]);
  expect(rearm(w, 0, quote)).toBe(true);
  expect(chest.owner).toBe(owner);
  expect([locked, tainted, unbound].every((g) => g.owner === null)).toBe(true);
  expect(unbound.weapon).toBeUndefined();
  expect(p.nextRally).toBeUndefined();
});
test("the governor can rebuild without spending its construction reserve or minting a rally", () => {
  const w = startWorld(4, false, false, undefined, "River", 2, true);
  const p = w.sides[1];
  p.save.gear = [];
  p.save.ore = 96;
  recordRetreat(w, 1);
  p.save.gold = 1999;
  expect(rearmCompany(w, 1, 0)).toBe(false);
  p.save.gold = 2000;
  planRecovery(w, 1);
  expect(p.save.gold).toBe(400);
  expect(p.save.gear).toHaveLength(8);
  expect(p.retreats).toBeUndefined();
  expect(quartermaster(p, 0)?.lost.rearmed?.count).toBe(8);
  expect(p.nextRally).toBeUndefined();
  delete p.fieldLosses![0]!.post;
  expect(rearmOffer(w, 1, 0, 2)).toBeUndefined();
});
test("a second rout transfers every new piece to the victor with its original rolls", () => {
  const { w, p, save } = setup();
  const r = w.sides[1].save;
  r.xp.fill(xpAtLevel(r, 40));
  expect(rearm(w, 0, rearmOffer(w, 0, 0, 2)!)).toBe(true);
  const captured = save.gear.map((g) => ({ ...g, owner: null }));
  p.levy = [...save.team];
  w.pending = { type: "field", at: 19, attacker: 0 };
  const f = makeBattle(w, w.pending, () => 0.4);
  while (f.turn) f.advance();
  expect(f.won).toBe(false);
  finishBattle(w, f);
  expect(r.gear).toEqual(expect.arrayContaining(captured));
  expect(save.gear.some((g) => captured.some((item) => item.id === g.id))).toBe(
    false,
  );
  expect(rearmOffer(w, 0, 0, 2)).toBeDefined();
});

test("sell only surplus ore at the current exchange rate and keep the last incomplete lot", () => {
  const { w, save } = setup();
  save.ore = 157;
  save.gold = 1400;
  const quote = rearmOffer(w, 0, 0, 2, true)!;
  expect(quote.sold).toBe(60);
  expect(quote.bought).toBe(0);
  expect(quote.gold).toBe(1600 - 20 * prices(w, 0, "ore").sell);
  expect(rearm(w, 0, rearmOffer(w, 0, 0, 2)!)).toBe(false);
  expect(save.ore).toBe(157);
  expect(rearm(w, 0, quote)).toBe(true);
  expect(save.ore).toBe(1);
  expect(save.gold).toBe(1400 - quote.gold);
  expect(save.gear.length).toBe(8);
});
test("an ore-rich ruler can rebuild even when a gold purchase would fail", () => {
  const { w, save } = setup();
  save.gold = 490;
  save.ore = 740;
  planRecovery(w, 0);
  expect(save.gold).toBeGreaterThanOrEqual(400);
  expect(save.gold).toBeLessThanOrEqual(490);
  expect(save.ore).toBeLessThan(740 - 192);
  expect(save.gear.length).toBe(16);
  expect(quartermaster(w.sides[0], 0)?.lost.rearmed?.ore).toBe(740 - save.ore);
});
test("a purchase by a second company only issues the original company's gear", () => {
  const { w, p, save } = setup();
  p.companies = [{ id: 1, team: [5, 6], position: p.position, moves: 2 }];
  save.roster.push(5, 6);
  p.retreats![1] = {
    at: p.position,
    squad: [5, 6],
    until: 3,
    lost: { day: 1, against: 0, captain: 7 },
  };
  expect(rearm(w, 0, rearmOffer(w, 0, 1, 2)!)).toBe(true);
  expect(save.gear.filter((g) => g.owner === 5).map((g) => g.weapon)).toContain(
    "shield",
  );
  expect(save.gear.every((g) => g.owner === 5 || g.owner === 6)).toBe(true);
  expect(rearmOffer(w, 0, 0, 2)).toBeDefined();
});
