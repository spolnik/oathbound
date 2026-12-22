import { test, expect } from "vitest";
import { fordTrial } from "../src/trialParty";
import { boardFor, randomFor } from "../src/kingdom/land";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle } from "../src/kingdom/world";
import { forecastReactions, extraPower } from "../src/reactions";
import { kit } from "../src/abilities";
import { cues } from "../src/battleAudio";
import { createBattle } from "../src/combat";
import { fresh, xpAtLevel } from "../src/game";
import { deploy } from "../src/kingdom/tactics";

test("Stormford previews the exact chain, poison and shatter before committing", () => {
  const f = fordTrial(randomFor(11));
  const events = ["storm", "venom", "ice"];
  f.advance({ walk: 11 });
  for (const kind of events) {
    if (kind === "ice") {
      f.advance({ guard: true });
      f.advance({ walk: 41 });
    }
    const target = kind === "ice" ? 6 : 4,
      preview = f.turn!.options[0].reactions!.find((e) => e.origin === target)!;
    expect(preview.kind).toBe(kind);
    f.advance({ skill: 0, target });
    const n = f.frames.findIndex((x) =>
      x.reactions?.some((e) => e.kind === kind),
    );
    const frame = f.frames[n],
      prior = f.frames[n - 1];
    expect(frame.reactions).toEqual([preview]);
    expect(
      cues(f.ids, frame, "impact").some(
        (c) =>
          c.sound ===
          (
            { storm: "spark", venom: "boom", ice: "chime" } as Record<
              string,
              string
            >
          )[kind],
      ),
    ).toBe(true);
    for (const hit of preview.hits) {
      expect(frame.change[hit.unit]).toBeLessThan(0);
      expect(frame.totals[hit.unit].taken - prior.totals[hit.unit].taken).toBe(
        -frame.change[hit.unit],
      );
    }
    expect(
      frame.totals[frame.actor].dealt - prior.totals[frame.actor].dealt,
    ).toBe(-frame.change.reduce((a, b) => a + b, 0));
    if (kind === "storm")
      expect(preview.hits).toEqual([{ unit: 7, power: 45 }]);
    if (kind === "venom") {
      expect(prior.statuses[4].filter((s) => s.kind === "poison")).toHaveLength(
        2,
      );
      expect(frame.statuses[4].some((s) => s.kind === "poison")).toBe(false);
      expect(preview.hits).toEqual([
        { unit: 4, power: 80 },
        { unit: 7, power: 40 },
      ]);
    }
    if (kind === "ice")
      expect(frame.statuses[6].some((s) => s.kind === "freeze")).toBe(false);
  }
});
test("oil burns once on contact even if its occupant resists the debuff", () => {
  const f = fordTrial(() => 0.999);
  f.advance({ guard: true });
  f.advance({ walk: 21 });
  const target = 6;
  // Raise resistance above Flamus’s accuracy to force the debuff roll to fail.
  f.units[target].resistance = 250;
  const skill = f.turn!.options[0];
  expect(
    skill.reactions?.some((e) => e.kind === "oil" && e.origin === target),
  ).toBe(true);
  f.advance({ skill: 0, target });
  const n = f.frames.findIndex((x) =>
    x.reactions?.some((e) => e.kind === "oil"),
  );
  const c = f.frames[n].vault!.positions[target];
  expect(f.frames[n - 1].vault!.oil).toContain(c);
  expect(f.frames[n].vault!.oil).not.toContain(c);
  expect(f.frames[n].vault!.oil).toContain(6);
  expect(f.frames[n].resisted).toContain(6);
});
test("overlapping group blasts, separated pools, healing and hammer rules", () => {
  const board = fordTrial().frames[0].vault!;
  board.positions = [2, 11, 38, 19, 24, 23, 42, 25];
  const statuses = board.positions.map(() => [
    { kind: "poison" as const, source: 0, turns: 2 },
    { kind: "freeze" as const, source: 1, turns: 1 },
  ]);
  const react = (id: number, skill: number, targets = [4, 5]) =>
    forecastReactions(
      board,
      1,
      id,
      kit(id)[skill],
      targets,
      [4, 5, 6, 7],
      statuses,
    );
  expect(react(3, 1)).toEqual([]);
  expect(react(67, 0, [6])[0].kind).toBe("ice");
  expect(react(1, 0, [6])).toEqual([]);
  const blasts = react(17, 1);
  expect(extraPower(blasts).get(4)).toBe(85);
  expect(extraPower(blasts).get(7)).toBe(65);
  board.line!.water = [23, 25];
  expect(react(63, 0, [5])).toEqual([]);
  board.line!.water = [23, 24, 25];
  expect(react(63, 0, [5])[0].hits.map((h) => h.unit)).toEqual([4, 7]);
});
test("all campaigns support neutral, bridge, Tower, arena, story, Underkeep and shrine tactics", () => {
  for (let chapter = 0; chapter < 6; chapter++) {
    const w = newCampaign(
      chapter,
      chapter % 2 ? "grand" : "epic",
      false,
      "Ember",
    );
    const at = [...boardFor(w).extras].find(([, v]) => v.kind === "P")![0];
    for (const venue of [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      const f = makeBattle(
        w,
        {
          type: "neutral",
          attacker: 0,
          at: venue === -1 ? at : 10,
          ...(venue === -1
            ? {}
            : {
                trial: {
                  venue,
                  step:
                    venue === 8 ? 1 : venue === 0 ? 10 : venue === 1 ? 98 : 12,
                },
              }),
        },
        randomFor(23 + chapter),
      );
      expect(f.skirmish || f.vault, chapter + "/" + venue).toBe(true);
      if (venue === -1) expect(f.frames[0].vault!.line!.storm).toContain(11);
      while (f.turn) f.advance();
      expect(f.frames.at(-1)?.held).not.toBe(true);
      expect(f.frames.some((x) => x.walk)).toBe(true);
      for (const x of f.frames) {
        const cells = x.vault!.positions;
        expect(new Set(cells).size).toBe(f.ids.length);
        expect(cells.every((c) => c >= 0 && c < 45)).toBe(true);
      }
    }
  }
});
test("six Tower fighters have distinct positions in one wave", () => {
  const save = fresh();
  const f = createBattle(save, 0, randomFor(8), "Tower", null, {
    foes: [64, 63, 64, 5, 7, 4],
    lv: 1,
    boss: true,
    skirmish: true,
    tactics: { terrain: "River crossing", slots: [1, 0, 2, 4] },
    bonus: () => ({ health: 1, attack: 1 }),
  });
  expect(new Set(f.frames[0].vault!.positions).size).toBe(10);
  while (f.turn) f.advance();
  expect(f.frames.some((x) => x.walk && x.actor >= 8)).toBe(true);
});

test("round nine opens blocked battlements and prevents repeated brace stalemates", () => {
  for (const [seed, level, foes] of [
    [23, 18, [5, 4, 7, 6]],
    [58, 30, [9, 8, 10, 11]],
  ] as const) {
    const party = fresh(),
      rival = fresh();
    rival.team = [...foes];
    for (const s of [party, rival]) {
      s.gear = [];
      for (const id of s.team) s.xp[id] = xpAtLevel(s, level);
    }
    const f = createBattle(party, 0, randomFor(seed), "Campaign", null, {
      skirmish: true,
      tactics: { terrain: "Battlements", slots: deploy(party.team) },
      foes: rival.team,
      lv: level,
      boss: false,
      rival,
      bonus: () => ({ health: 1, attack: 1 }),
    });
    while (f.turn) f.advance();
    const n = f.frames.findIndex((x) => x.fracture);
    expect(f.frames[n].round).toBe(9);
    expect(f.frames[n - 1].vault!.basalt).toEqual(
      f.frames[n].fracture!.collapsing,
    );
    expect(f.frames[n].vault!.basalt).toEqual([]);
    expect(f.frames.at(-1)!.round).toBeLessThan(40);
  }
});
