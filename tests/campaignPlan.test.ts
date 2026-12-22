import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { randomFor } from "../src/kingdom/land";
import {
  makeBattle,
  turnSteps,
  type World,
  type Challenge,
} from "../src/kingdom/world";
import { scoutBattle } from "../src/kingdom/scouting";
import { home } from "../src/kingdom/realms";
import { landmarks } from "../src/kingdom/renown";
import { activeId } from "../src/kingdom/armies";

function check(w: World, q: Challenge) {
  const before = structuredClone(w);
  const scout = scoutBattle(w, q, "Plan");
  const opening = scout.preview();
  expect(w).toEqual(before);
  const f = makeBattle(w, q, randomFor(88));
  expect(f.ids).toEqual(opening.ids);
  const first = f.frames[0];
  expect(first.vault?.positions).toEqual(opening.board.positions);
  expect(first.vault?.basalt).toEqual(opening.board.basalt);
  expect(first.vault?.danger).toEqual(opening.board.danger);
  expect(first.vault?.line?.rune).toEqual(opening.board.line?.rune);
  expect(first.vault?.wall).toEqual(opening.board.wall);
  expect(first.siege).toEqual(opening.field.siege);
  return { scout, f };
}
for (const size of ["classic", "renown"] as const)
  for (let chapter = 0; chapter < 6; chapter++) {
    test(
      size +
        " · " +
        chapter +
        " · scout, save and fight on both sides of the map",
      () => {
        const w = newCampaign(chapter, size, false, "Irongate");
        w.sides[0].formations = { 0: [5, 4, 0, 1] };
        for (const attacker of [0, 1] as const) {
          check(w, { attacker, type: "field", at: 19 });
          const gate = {
            attacker,
            type: "gate" as const,
            at: home[1 - attacker],
          };
          const { scout } = check(w, gate);
          if (!attacker) {
            const next = scout.preview([4, 1, 2, 3], "Catapult");
            w.sides[0].engine = "Catapult";
            w.sides[0].formations = { 0: next.formation };
            const applied = makeBattle(w, gate);
            expect(applied.frames[0].siege?.force).toEqual(
              next.field.siege?.force,
            );
            expect(applied.frames[0].vault?.positions).toEqual(
              next.board.positions,
            );
          }
          for (const [at, v] of w.map.entries()) {
            if (v.kind === "C") continue;
            const { scout, f } = check(w, { attacker, at, type: "neutral" });
            if (v.kind === "F" || v.kind === "D") {
              expect(f.route).toBeDefined();
              expect(
                scout
                  .preview(undefined, undefined, 2)
                  .board.positions.filter((c) => c >= 0),
              ).toHaveLength(8);
              const boss = scout.preview(undefined, undefined, 3).board;
              expect(boss.danger.length).toBeGreaterThan(0);
              if (v.kind === "D") expect(boss.line).toBeUndefined();
            }
          }
          if (w.renown)
            for (let venue = 0; venue <= 8; venue++) {
              const at = landmarks(attacker)[venue];
              for (const step of venue === 8
                ? [1, 2]
                : venue <= 1
                  ? [1, 10, 100]
                  : [1, 5, 12]) {
                const { f } = check(w, {
                  at,
                  type: "neutral",
                  attacker,
                  trial: { venue, step },
                });
                expect(!!f.frames[0].vault?.line?.rune).toBe(venue <= 1);
              }
            }
        }
      },
    );
  }

test.each(["fresh", "wounded", "committed", "undiscovered"] as const)(
  "rival gives the second company a legal expedition · %s",
  (condition) => {
    const w = newCampaign(0, "renown", false, "Irongate");
    const r = w.renown![1],
      p = w.sides[1];
    const wing = [0, 1, 2, 3];
    p.save.roster.push(...wing);
    p.save.xp.fill(2900);
    p.companies = [{ id: 1, position: home[1], team: wing, moves: 0 }];
    if (condition !== "undiscovered") r.discovered = [0];
    if (condition === "wounded") p.hurt[wing[0]] = w.day + 2;
    if (condition === "committed") {
      r.actionDay = w.day;
      r.veterans = [wing[0]];
    }
    const steps = Array.from(turnSteps(w));
    expect(r.floor).toBe(
      condition === "fresh" ? 2 : condition === "undiscovered" ? 0 : 1,
    );
    expect(
      steps.some((s) => s.captain === wing[0] && s.action.includes("Tower")),
    ).toBe(condition === "fresh");
    expect(activeId(p)).toBe(0);
  },
);
