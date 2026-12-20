import { it, expect } from "vitest";
import { createBattle } from "../src/combat";
import { fresh } from "../src/game";

const start = (siege = false) =>
  createBattle(fresh(), 0, () => 0.5, "Campaign", null, {
    foes: [12, 13, 14],
    lv: 3,
    boss: false,
    bonus: () => ({ health: 1, attack: 1 }),
    orders: [
      {
        friendly: true,
        label: "Watchmen",
        effects: ["shield", "guard"],
        turns: 2,
      },
      { friendly: false, label: "Fog", effects: ["blind", "slow"], turns: 2 },
      { friendly: true, label: "Drums", effects: ["haste"], turns: 2 },
    ],
    siege: siege
      ? {
          friendly: true,
          engine: "Ram",
          gate: 200,
          max: 200,
          tower: 8,
          force: 100,
        }
      : undefined,
  });
it("opens on all field effects without spending a turn or playing each order", () => {
  const f = start();
  expect(f.openingStep).toBe(3);
  const opening = f.frames[f.openingStep];
  for (const row of opening.statuses.slice(0, 4))
    expect(row.map((s) => s.kind)).toEqual(
      expect.arrayContaining(["shield", "guard", "haste"]),
    );
  for (const row of opening.statuses.slice(4))
    expect(row.map((s) => s.kind)).toEqual(
      expect.arrayContaining(["blind", "slow"]),
    );
  expect(f.frames).toHaveLength(f.openingStep + 1);
  expect(f.turn).toBeDefined();
  f.advance();
  expect(f.frames[f.openingStep + 1].skill).toBeDefined();
  expect(opening.statuses[0].find((s) => s.kind === "haste")?.turns).toBe(2);
});
it("retains the first siege volley and all subsequent combat events", () => {
  const f = start(true);
  expect(f.frames[f.openingStep].siege?.gate).toBe(200);
  expect(f.frames[f.openingStep + 1].volley).toBe("engine");
  expect(f.frames[f.openingStep + 2].volley).toBe("tower");
  expect(createBattle(fresh(), 0).openingStep).toBe(0);
});
