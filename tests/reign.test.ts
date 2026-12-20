import { it, expect } from "vitest";
import {
  daily,
  attackPoints,
  emptyBook,
  build,
  honours,
  recordWin,
  startWorld,
  recallToCastle,
  turnSteps,
} from "../src/kingdom/world";
import { companyLimit, muster, left } from "../src/kingdom/armies";
import {
  heraldry,
  pact,
  summit,
  foreignAid,
  alliedRoad,
} from "../src/kingdom/diplomacy";
import { campaign } from "../src/kingdom/realms";
import { injure } from "../src/kingdom/injuries";
import {
  choices,
  rulers,
  edictBlock,
  issueEdict,
  trialKeys,
  type Reign,
  type Ruler,
} from "../src/kingdom/reign";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
import { keepId } from "../src/kingdom/town";
import { carryStory } from "../src/kingdom/dynasty";

function start(ruler?: Ruler, ally?: number) {
  return startWorld(
    0,
    false,
    true,
    undefined,
    "Ash",
    2,
    true,
    undefined,
    false,
    { ruler, ally, trials: [] },
  );
}
const reload = async (w: ReturnType<typeof start>) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Second")))).world;
it("leaves an ordinary game intact and gives a replay exactly one reserve", () => {
  const rules: Reign = { ruler: 47, ally: 0, trials: ["foot"] };
  const w = startWorld(
    0,
    false,
    false,
    undefined,
    "",
    2,
    true,
    undefined,
    false,
    rules,
  );
  expect(w.reign).toBeUndefined();
  expect(w.sides.length).toBe(2);
  expect(w.sides[0].save.roster).toEqual(campaign[0].team);
  expect(start().reign).toBeUndefined();
  expect(start().sides[0].save.roster).toContain(11);
  for (let i = 0; i < 6; i++)
    for (const id of rulers) {
      const next = startWorld(
        i,
        false,
        true,
        undefined,
        "",
        2,
        false,
        undefined,
        false,
        { ruler: id, trials: [] },
      );
      expect(next.sides[0].save.roster).toEqual([...campaign[i].team, id]);
      expect(next.sides[0].save.team).toEqual(campaign[i].team);
    }
});
it("opens a different pair of allied courts in every chapter and size, with trade, scouting and military aid for both", async () => {
  for (let chapter = 0; chapter < 6; chapter++)
    for (const scale of [0, 1, 2]) {
      for (let ally = 0; ally < 6; ally++) {
        const w = startWorld(
          chapter,
          false,
          true,
          undefined,
          "Ash",
          ally % 2 ? 8 : 2,
          scale !== 0,
          scale === 2 ? "wilds" : undefined,
          true,
          { ally, trials: [] },
        );
        expect(w.sides).toHaveLength(ally % 2 ? 8 : 4);
        expect(new Set(w.sides.slice(2).map((p) => p.court!.name)).size).toBe(
          w.sides.length - 2,
        );
        expect(pact(w, 2, 3).status).toBe("War");
        for (const side of [0, 1] as const) {
          const court = w.sides[side + 2];
          expect(court.court!.name).toBe(heraldry[ally ^ side][0]);
          expect(pact(w, side, 2 + side).status).toBe("Alliance");
          expect(pact(w, side, 3 - side).status).toBe("War");
          expect(alliedRoad(w, side, court.position)).toBe(true);
          expect(w.sides[side].seen).toContain(w.map[court.position].links[0]);
          expect(foreignAid(w, side, court.position, true)).toHaveLength(1);
        }
        const before = w.sides.map((p) => p.save.gold);
        w.day = 2;
        summit(w, () => {});
        expect(
          w.sides.slice(0, 4).map((p, i) => p.save.gold - before[i]),
        ).toEqual([35, 35, 35, 35]);
        if (ally === 0) expect((await reload(w)).reign).toEqual(w.reign);
      }
    }
}, 20000);
it("charges each decree once per week even after a local export, restoring only a usable benefit", async () => {
  for (const id of rulers) {
    const w = start(id),
      p = w.sides[0];
    expect(issueEdict(w)).toBe(false);
    if (id === 11) {
      for (const knight of p.save.team) injure(p, knight, 1, true, false);
      p.moves = 0;
    }
    if (id === 28) p.moves = 1.8;
    if (id === 38) expect(build(w, 0, 1)).toBe(true);
    if (id === 47) p.attacks = { day: 1, used: 1 };
    const before = structuredClone(p);
    expect(issueEdict(w)).toBe(true);
    if (id === 11) {
      expect(p.hurt).toEqual({});
      expect(p.defeatedOn).toEqual({});
      expect(p.moves).toBe(0);
      expect(p.save.gold).toBe(before.save.gold - 150);
    }
    if (id === 28) {
      expect(left(p)).toBe(250);
      expect(p.wood).toBe(before.wood - 3);
    }
    if (id === 38) {
      expect(p.work!.ready).toBe(before.work!.ready - 1);
      expect(p.save.ore).toBe(before.save.ore! - 4);
    }
    if (id === 47) {
      expect(attackPoints(w)).toBe(1);
      expect(p.save.gold).toBe(before.save.gold - 120);
    }
    const restored = await reload(w);
    expect(edictBlock(restored)).toBe("Ready day 8");
    restored.day = 7;
    expect(issueEdict(restored)).toBe(false);
    restored.day = 8;
    expect(edictBlock(restored)).not.toBe("Ready day 8");
    if (id === 28) {
      restored.sides[0].moves = 0;
      expect(issueEdict(restored)).toBe(true);
      expect(left(restored.sides[0])).toBe(75);
    }
    expect(choices(restored.reign).issued).toBeUndefined();
  }
});
it("blocks unaffordable, underground and pending decrees, and never speeds up a keep", () => {
  const w = start(38);
  const p = w.sides[0];
  p.work = { id: keepId, ready: 5 };
  expect(issueEdict(w)).toBe(false);
  p.work.id = 1;
  p.save.ore = 3;
  expect(issueEdict(w)).toBe(false);
  p.save.ore = 4;
  w.pending = { at: 0, attacker: 0, type: "neutral" };
  expect(issueEdict(w)).toBe(false);
  delete w.pending;
  w.depths = { party: {} } as typeof w.depths;
  expect(issueEdict(w)).toBe(false);
  delete w.depths;
  expect(issueEdict(w)).toBe(true);
  expect(p.save.ore).toBe(0);
});
it("combines three independent oaths without changing the rival's rules, preserving honours and letters", async () => {
  const source = start();
  source.winner = 0;
  source.road!.ending = "Coronation";
  for (let mask = 0; mask < 8; mask++) {
    const trials = trialKeys.filter((_, i) => mask & (1 << i));
    const w = startWorld(
      1,
      false,
      true,
      undefined,
      "River",
      2,
      true,
      undefined,
      false,
      { ruler: 47, trials },
    );
    expect(carryStory(w, source, 9)).toBe(true);
    const p = w.sides[0],
      standard = startWorld(1, false, true, undefined, "River", 2, true);
    const gold = daily(standard, 0).gold;
    expect(daily(w, 0).gold).toBe(
      trials.includes("levy") ? Math.floor(gold * 0.75) : gold,
    );
    expect(daily(w, 1)).toEqual(daily(standard, 1));
    p.castleTier = 3;
    w.sides[1].castleTier = 3;
    expect(companyLimit(w, 0)).toBe(trials.includes("lone") ? 1 : 3);
    expect(companyLimit(w, 1)).toBe(3);
    expect(muster(w, 0, [47])).toBe(!trials.includes("lone"));
    p.position = 19;
    expect(recallToCastle(w)).toBe(!trials.includes("foot"));
    const copy = await reload(w);
    expect(copy.dynasty?.captain).toBe(9);
    expect(copy.reign?.trials).toEqual(trials);
    copy.winner = 0;
    const book = emptyBook();
    recordWin(book, copy);
    expect(book.records[1].honours).toContain("Reign of Veska");
    expect(honours(copy)).toContain("Reign of Veska");
  }
});
it("applies the levy at dawn and rejects impossible replay snapshots", async () => {
  const w = start(28, 0);
  w.reign!.trials = ["levy"];
  w.day = 2;
  const before = w.sides[0].save.gold,
    income = daily(w, 0).gold;
  Array.from(turnSteps(w));
  expect(w.sides[0].save.gold - before).toBe(income + 35);
  for (const bad of [
    { trials: ["foot", "foot"] },
    { trials: ["nope"] },
    { ruler: 47 },
    { ally: 5 },
    { issued: 99 },
  ]) {
    const copy = structuredClone(w);
    Object.assign(copy.reign!, bad);
    await expect(reload(copy)).rejects.toThrow("intact");
  }
});
