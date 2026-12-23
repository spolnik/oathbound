import { test, expect } from "vitest";
import {
  makeBattle,
  settle,
  navigation,
  daily,
  type Challenge,
} from "../src/kingdom/world";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { home } from "../src/kingdom/realms";
import { repairCapital, repairReport } from "../src/kingdom/capitalRepairs";
import { capitalPlots, keepPlot } from "../src/kingdom/capital";
import { valleySites } from "../src/kingdom/valleySites";
import { siegeHealth } from "../src/kingdom/citadels";
import {
  snapshot,
  readBookmark,
  encodeBookmark,
} from "../src/kingdom/archives";

for (const defender of [0, 1] as const)
  for (const type of ["gate", "last"] as const)
    test(
      "Repelling an assault starts capital repairs at " +
        type +
        " for side " +
        defender,
      async () => {
        const w = newCampaign(2, "grand", false, "Beacon");
        const lord = w.sides[defender],
          attacker = defender ? 0 : 1;
        lord.built = [0, 6, 8];
        const q: Challenge = { attacker, type, at: home[defender] };
        w.pending = q;
        const fight = makeBattle(w, q, () => 0.48);
        while (fight.turn) fight.advance();
        settle(w, { ...fight, won: type === "gate" ? false : attacker === 1 });
        expect(lord.repairUntil).toEqual({ 6: 3, 8: 3 });
        expect(w.sides[attacker].repairUntil).toBeUndefined();
        expect(siegeHealth(w, defender)).toBe(75);
        const resumed = (
          await readBookmark(await encodeBookmark(snapshot(w, "Breach")))
        ).world;
        const p = resumed.sides[defender];
        expect(repairReport(p, 1)).toContain("Ramparts, Stables by day 3");
        resumed.day = 3;
        expect(repairReport(p, resumed.day)).toBe("");
        expect(siegeHealth(resumed, defender)).toBe(75);
        expect(p.built).toEqual([0, 6, 8]);
      },
    );
test("A breached gate does not start repairs before the last stand", () => {
  const w = newCampaign(0, "grand", false, "Ford");
  const q: Challenge = { attacker: 0, type: "gate", at: home[1] };
  w.pending = q;
  const fight = makeBattle(w, q, () => 0.33);
  while (fight.turn) fight.advance();
  settle(w, { ...fight, won: true });
  expect(w.pending?.type).toBe("last");
  expect(w.sides[1].repairUntil).toBeUndefined();
});
test("Overlapping repairs preserve services and a live upgrade on all six maps", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = newCampaign(chapter, "epic", false, "Rebuild"),
      lord = w.sides[0];
    expect(keepPlot(w).repair).toBe(0);
    lord.built = [];
    expect(repairCapital(w, 0)).toBe("Repairs · Keep gate by day 3");
    expect(keepPlot(w).repair).toBe(2);
    expect(capitalPlots(w).some((p) => p.repair)).toBe(false);
    w.day = 3;
    lord.built = [6, 7, 8];
    lord.castleTier = 2;
    lord.work = { id: 8, ready: 6 };
    const income = daily(w, 0);
    repairCapital(w, 0);
    expect(capitalPlots(w)[8]).toMatchObject({
      repair: 2,
      active: true,
      days: 3,
    });
    w.day++;
    repairCapital(w, 0);
    expect(
      capitalPlots(w)
        .slice(6)
        .map((p) => p.repair),
    ).toEqual([2, 2, 1]);
    expect(daily(w, 0)).toEqual(income);
    expect(lord.work).toEqual({ id: 8, ready: 6 });
    w.day++;
    expect(
      capitalPlots(w)
        .slice(6)
        .map((p) => p.repair),
    ).toEqual([1, 1, 0]);
    w.day++;
    expect(capitalPlots(w).every((p) => !p.repair)).toBe(true);
  }
});
test("An explored enemy castle only reports repairs within current sight", () => {
  const w = newCampaign(1, "grand", false, "Dark");
  const rival = home[1];
  w.sides[0].seen.push(rival);
  const nav = navigation(w, 0),
    lit = new Uint8Array(nav.board.ids.length);
  repairCapital(w, 1);
  const read = () => valleySites(w, nav, [rival], lit).get(rival)!;
  expect(read().wallRepair).toBeUndefined();
  expect(read().notes.join(" ")).not.toContain("Repairs");
  lit[nav.board.at(rival)] = 1;
  expect(read().wallRepair).toBe(2);
  w.day++;
  expect(read().wallRepair).toBe(1);
  w.day++;
  expect(read().wallRepair).toBeUndefined();
});
