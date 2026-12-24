import { expect, it } from "vitest";
import { startWorld, navigation, march } from "../src/kingdom/world";
import { scoutReach, marchRisk, checkedStop } from "../src/kingdom/exposure";
import { left } from "../src/kingdom/armies";
for (const withdraw of [true, false])
  it("validates the stop and its MP, withdrawal " + withdraw, () => {
    const w = startWorld(0, false, false, undefined, "River", 2, true),
      [p, r] = w.sides;
    r.position = 9802;
    if (withdraw) {
      p.position = 72;
      w.map[72].next = 8;
    }
    const nav = navigation(w, 0),
      before = structuredClone(w),
      reach = scoutReach(w, 0, nav);
    const offer = marchRisk(w, nav, reach, nav.plan(72))!.cover!;
    expect(offer.withdraw).toBe(withdraw);
    expect(
      checkedStop(w, nav, 72, { ...offer, spent: offer.spent + 1 }),
    ).toBeUndefined();
    expect(
      checkedStop(w, nav, 72, { ...offer, stop: r.position }),
    ).toBeUndefined();
    expect(checkedStop(w, nav, 72, offer)).toBe(offer.stop);
    expect(marchRisk(w, nav, reach, nav.plan(offer.stop))).toBeUndefined();
    expect(w).toEqual(before);
    r.ambushes = [0];
    expect(checkedStop(w, navigation(w, 0), 72, offer)).toBeUndefined();
    delete r.ambushes;
    expect(march(w, 0, offer.stop)).toBe(true);
    expect(p.position).toBe(offer.stop);
    expect(left(p)).toBe(left(before.sides[0]) - offer.spent);
    expect(w.pending).toBeUndefined();
  });
