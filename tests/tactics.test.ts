import { it, expect } from "vitest";
import { createBattle } from "../src/combat";
import { startWorld, makeBattle } from "../src/kingdom/world";
import { land } from "../src/kingdom/land";
import {
  prepare,
  strikeFactor,
  valid,
  layouts,
  type Terrain,
} from "../src/kingdom/tactics";
import { frontierBattle } from "../src/kingdom/frontier";

function encounter(terrain: Terrain, slots = layouts.Flanks) {
  const p = startWorld(0).sides[0];
  p.save.xp.fill(1000);
  return createBattle(p.save, 0, () => 0.32, "Campaign", null, {
    tactics: { terrain, slots },
    foes: [14, 13, 12, 14],
    boss: false,
    lv: 1,
    bonus: () => ({ health: 1, attack: 1 }),
  });
}
it("keeps party identity, restores stored positions and handles older or invalid saves", () => {
  const w = startWorld(0),
    p = w.sides[0];
  const auto = prepare(w, 0, 18, p.save.team);
  expect(auto.terrain).toBe("Battlements");
  expect(valid(auto.slots)).toBe(true);
  p.formations = { 0: [1, 1, 3, 5] };
  expect(prepare(w, 0, 18, p.save.team)).toEqual(auto);
  p.formations[0] = [0, 4, 1, 5];
  const f = makeBattle(structuredClone(w), {
    type: "gate",
    at: 26,
    attacker: 0,
  });
  expect(f.deployment?.slots.slice(0, 4)).toEqual(p.formations[0]);
  expect(f.ids.slice(0, 4)).toEqual(p.save.team);
  expect(createBattle(p.save, 0).deployment).toBeUndefined();
});
it("permits one valid swap or move per round and preserves all previous frames", () => {
  const f = encounter("Battlements"),
    first = f.turn!,
    slots = f.deployment!.slots,
    other = (first.actor + 1) % 4;
  const original = slots.slice();
  const history = f.frames.at(-1)!;
  expect(f.reposition(-1)).toBe(false);
  expect(f.reposition(slots[first.actor])).toBe(false);
  expect(f.reposition(slots[other])).toBe(true);
  expect(slots[other]).toBe(original[first.actor]);
  expect(f.turn).toBe(first);
  expect(f.reposition(4)).toBe(false);
  expect(history.slots).toEqual(original);
  f.advance();
  expect(f.frames.at(-1)?.slots).toEqual(slots);
  while (f.turn?.round === 1) f.advance();
  expect(f.turn?.round).toBe(2);
  expect(f.reposition(4)).toBe(true);
});
it("grants cover only from a living front knight and applies ground on both sides", () => {
  const slots = [0, 3, 2, 5, 0, 3, 2, 5];
  expect(strikeFactor("High ground", slots, 5, 1, [0, 1])).toBeCloseTo(
    1.12 * 0.8,
  );
  expect(strikeFactor("High ground", slots, 5, 1, [1])).toBeCloseTo(1.12);
  expect(strikeFactor("Battlements", slots, 0, 4, [4, 5])).toBeCloseTo(
    1.06 * 0.85,
  );
});
it("resolves an occupied and an empty objective once with distinct results on Auto", () => {
  for (const layout of [layouts.Flanks, layouts.Spearhead]) {
    const f = encounter("Battlements", layout);
    while (f.turn) f.advance();
    const verdict = f.frames.filter((a) => a.log.startsWith("Objective"));
    expect(verdict.length).toBe(1);
    expect(verdict[0].goal?.status).toBe(
      layout === layouts.Flanks ? "Won" : "Lost",
    );
    if (layout === layouts.Flanks)
      expect(verdict[0].statuses[0].some((s) => s.kind === "might")).toBe(true);
    expect(f.frames[0].goal?.status).toBe("Open");
  }
});
it("marks a real enemy and awards Attack up for an early break", () => {
  const f = encounter("High ground");
  while (f.turn) f.advance();
  const win = f.frames.find((a) => a.goal?.status === "Won")!;
  expect(win.hp[win.goal!.target]).toBe(0);
  expect(win.round).toBeLessThanOrEqual(2);
});
it("sets the terrain for bridges, dungeons and foreign armies with wave-safe slots", () => {
  const w = startWorld(0, false, false, "human", "", 3);
  const bridge = [...land(0).extras].find(([, v]) => v.kind === "P")![0];
  expect(prepare(w, 0, bridge, w.sides[0].save.team).terrain).toBe(
    "River crossing",
  );
  const at = w.map.findIndex((v) => v.kind === "D");
  const f = makeBattle(w, { type: "neutral", at, attacker: 0 });
  expect(f.deployment?.terrain).toBe("Caverns");
  expect(f.deployment?.slots.length).toBe(f.ids.length);
  expect(f.deployment?.slots[12]).toBe(1);
  expect(
    frontierBattle(w, 0, 2, w.sides[2].position, false).deployment,
  ).toBeDefined();
});

it("screens the rear from direct hits, sweeps and enemy melee, then opens it on the last front death", () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.save.team = [2, 2, 2, 2];
  p.save.xp.fill(2900);
  const f = createBattle(p.save, 0, () => 0.42, "Campaign", null, {
    tactics: { terrain: "High ground", slots: [1, 3, 4, 5] },
    foes: [14, 13, 13, 13],
    boss: false,
    lv: 1,
    bonus: () => ({ health: 1, attack: 1 }),
  });
  expect(f.turn!.options[0].targets).toEqual([4]);
  expect(f.turn!.options[1].targets).toEqual([4]);
  expect(() => f.advance({ skill: 0, target: 5 })).toThrow(
    "Invalid skill or target",
  );
  let unlocked = false;
  while (f.turn) {
    if (!f.frames.at(-1)!.hp[4] && f.turn.options[0].targets.some((i) => i > 4))
      unlocked = true;
    f.advance();
  }
  expect(unlocked).toBe(true);
  const g = createBattle(
    startWorld(0).sides[0].save,
    0,
    () => 0.9,
    "Campaign",
    null,
    {
      tactics: { terrain: "High ground", slots: [1, 3, 4, 5] },
      foes: [13, 13, 13, 13],
      boss: false,
      lv: 2,
      bonus: () => ({ health: 1, attack: 1 }),
    },
  );
  let attacks = 0;
  while (g.turn) {
    if (
      [1, 3].includes(g.turn.actor) &&
      g.frames.at(-1)!.hp.slice(4).every(Boolean)
    )
      expect(g.turn.options[0].targets).toHaveLength(4);
    g.advance();
  }
  for (const [j, frame] of g.frames.entries()) {
    if (
      j === 0 ||
      frame.actor < 4 ||
      !g.frames[j - 1].hp[0] ||
      !frame.change.some((v) => v < 0)
    )
      continue;
    expect(frame.change.slice(1, 4).every((v) => v >= 0)).toBe(true);
    attacks++;
  }
  expect(attacks).toBeGreaterThan(0);
});
