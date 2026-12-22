import { expect, test } from "vitest";
import { describe, kit } from "../src/abilities";
import { createBattle } from "../src/combat";
import { fresh, names, ranks } from "../src/game";
import { randomFor } from "../src/kingdom/land";
import { huntTrial } from "../src/trialParty";
import { present } from "../src/routes";
import { onslaught } from "../src/onslaught";

function fight(foes: number[], control?: "freeze" | "shock", skirmish = true) {
  const party = fresh();
  party.team = [10, 11, 17, 18];
  const match = createBattle(party, 0, () => 0.4, "Campaign", null, {
    foes,
    lv: 1,
    boss: false,
    skirmish,
    tactics: { terrain: "High ground", slots: [1, 0, 2, 4] },
    orders: control
      ? [{ label: "Disable", effects: [control], friendly: false, turns: 4 }]
      : [],
    bonus: (_, friendly) => ({ health: friendly ? 12 : 5, attack: 1 }),
  });
  while (match.turn && match.turn.round < 11)
    match.advance(skirmish ? { guard: true } : undefined);
  return match.frames;
}

test("every legendary and mythical opponent has a distinct enemy-only technique", () => {
  const attacks = new Set<string>();
  for (const [id] of names.entries()) {
    const skill = onslaught(id);
    expect(!!skill, names[id]).toBe(ranks[id] >= 4);
    if (!skill) continue;
    expect(skill.cooldown).toBe(ranks[id] === 5 ? 3 : 4);
    expect(describe(skill)).toContain("regardless of position");
    expect(kit(id).some((s) => s.fullBoard)).toBe(false);
    expect(attacks.has(skill.name)).toBe(false);
    attacks.add(skill.name);
  }
});

for (const [id, name] of names.entries())
  if (ranks[id] >= 4)
    test(name + " warns and reaches all four knights through terrain", () => {
      const frames = fight([id]);
      const casts = frames.filter((f) => f.skill?.fullBoard);
      expect(casts.length).toBeGreaterThanOrEqual(2);
      let previous = 0;
      for (const cast of casts) {
        expect(cast.actor).toBe(4);
        expect(cast.skill).toEqual(onslaught(id));
        expect(cast.round - previous).toBeGreaterThanOrEqual(
          previous ? cast.skill!.cooldown : 3,
        );
        expect(
          frames.some(
            (f) =>
              f.round === cast.round - 1 &&
              f.threats?.some((t) => t.actor === 4 && t.due <= cast.round),
          ),
        ).toBe(true);
        expect(cast.affected).toEqual([0, 1, 2, 3]);
        previous = cast.round;
      }
    });

for (const control of ["freeze", "shock"] as const)
  test(control + " delays a charged attack without losing it", () => {
    for (const [id, name] of names.entries())
      if (ranks[id] >= 4) {
        const frames = fight([id], control);
        expect(frames.find((f) => f.skill?.fullBoard)?.round, name).toBe(5);
      }
  });
test("multiple enemy charges stagger and preserve their own cooldowns", () => {
  const frames = fight([10, 11, 17]);
  expect(
    frames
      .filter((f) => f.skill?.fullBoard)
      .slice(0, 3)
      .map((f) => [f.actor, f.round]),
  ).toEqual([
    [4, 3],
    [5, 4],
    [6, 5],
  ]);
});

test("without hex movement, only the hostile side casts through both ranks", () => {
  const frames = fight([18, 11, 17, 10], undefined, false);
  const casts = frames.filter((f) => f.skill?.fullBoard);
  expect(casts.length).toBeGreaterThan(0);
  for (const f of casts) {
    expect(f.actor).toBeGreaterThanOrEqual(4);
    expect(f.affected).toEqual([0, 1, 2, 3]);
  }
});

test("each room arms only its own opponents and leaves the boss hazard intact", () => {
  const f = huntTrial("Forge", randomFor(23));
  while (f.turn) f.advance();
  const start = f.frames.find((x) => x.wave === 3)!.round;
  expect(f.frames.some((x) => x.hazard?.kind === "Crucible")).toBe(true);
  for (const frame of f.frames) {
    for (const t of frame.threats ?? []) {
      expect(present(t.actor, frame.wave)).toBe(true);
      expect(frame.hp[t.actor]).toBeGreaterThan(0);
      if (t.actor >= 12) expect(t.due).toBeGreaterThanOrEqual(start + 2);
    }
  }
});
