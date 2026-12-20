import { it, expect } from "vitest";
import {
  fresh,
  knightLevel,
  train,
  trainingQuote,
  xpAtLevel,
  awardPartyXp,
  maxLevel,
} from "../src/game";
import { startWorld } from "../src/kingdom/world";
import { welcomeRecruit } from "../src/kingdom/tavern";

const start = () => startWorld(0, false, false, undefined, "River", 2, true);
it("applies the slower Grand table to both rulers in all six Grand campaigns", () => {
  for (const p of [
    ...start().sides,
    ...startWorld(5, false, false, undefined, "River", 2, true).sides,
    ...startWorld(1, false, false, undefined, "River", 2, true).sides,
    ...startWorld(2, false, false, undefined, "River", 2, true).sides,
    ...startWorld(3, false, false, undefined, "River", 2, true).sides,
    ...startWorld(4, false, false, undefined, "River", 2, true).sides,
  ]) {
    expect(p.save.xpCurve).toBe("ironhold");
    expect(xpAtLevel(p.save, 7)).toBe(600);
    expect(xpAtLevel(p.save, 8)).toBe(708);
    expect(xpAtLevel(p.save, 9)).toBe(824);
    expect(xpAtLevel(p.save, 30)).toBe(5108);
    for (let i = 1; i <= 30; i++) {
      p.save.xp[0] = xpAtLevel(p.save, i);
      expect(knightLevel(p.save, 0)).toBe(i);
      if (i > 1) {
        p.save.xp[0]--;
        expect(knightLevel(p.save, 0)).toBe(i - 1);
      }
    }
  }
  const old = start().sides[0].save;
  delete old.xpCurve;
  for (const s of [
    old,
    fresh(),
    startWorld(0).sides[0].save,
    startWorld(1).sides[0].save,
    startWorld(2).sides[0].save,
    startWorld(3).sides[0].save,
    startWorld(4).sides[0].save,
    startWorld(5).sides[0].save,
  ]) {
    s.xp[0] = 2900;
    expect(knightLevel(s, 0)).toBe(30);
    expect(xpAtLevel(s, 8)).toBe(700);
  }
});
it("quotes exact next and maximum training costs across changing thresholds after reload", () => {
  const s = start().sides[0].save;
  s.xp[0] = 694;
  s.trainingXp = 129;
  expect(trainingQuote(s, 0)).toEqual({ cost: 14, target: 8, enabled: true });
  expect(trainingQuote(s, 0, true)).toEqual({
    cost: 14,
    target: 8,
    enabled: true,
  });
  s.trainingXp++;
  expect(trainingQuote(s, 0, true)).toEqual({
    cost: 130,
    target: 9,
    enabled: true,
  });
  train(s, 0, true);
  expect(s.trainingXp).toBe(0);
  expect(knightLevel(JSON.parse(JSON.stringify(s)), 0)).toBe(9);
  s.trainingXp = 99999;
  train(s, 0, true);
  expect(s.xp[0]).toBe(5108);
  expect(knightLevel(s, 0)).toBe(maxLevel);
  expect(trainingQuote(s, 0, true).enabled).toBe(false);
});
it("a late arrival keeps up, retains fractions and caps exactly", () => {
  const p = start().sides[0],
    s = p.save;
  s.xp.fill(5107);
  const old = [...s.roster];
  s.roster.push(11);
  welcomeRecruit(p, old);
  expect(knightLevel(s, 11)).toBeGreaterThanOrEqual(27);
  awardPartyXp(s, 0.5);
  expect(s.xpTenths?.[0]).toBe(5);
  awardPartyXp(s, 10);
  expect(s.xp[0]).toBe(5108);
  expect(s.xpTenths?.[0]).toBe(0);
  expect(awardPartyXp(s, 20)[0]).toBe(0);
});
