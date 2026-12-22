import { test, expect } from "vitest";
import { skillArt } from "../src/SkillWheel";
import { kit } from "../src/abilities";
import { heroes } from "../src/game";

test("each hero has distinct icons that stay recognizable with gems", () => {
  for (const id of heroes) {
    const keys = kit(id).map((s, i) => skillArt(id, s, i));
    expect(new Set(keys).size, id + "").toBe(keys.length);
    for (const [i, s] of kit(id).entries())
      expect(skillArt(id, { ...s, burn: 2, group: true }, i)).toBe(keys[i]);
  }
});
import {
  hexes,
  paths,
  distance,
  newVault,
  blocked,
  rupture,
  ridges,
  roost,
  reaches,
} from "../src/vault";
import { vaultTrial } from "../src/trialParty";
import { randomFor } from "../src/kingdom/land";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { makeBattle, replaySite, settle } from "../src/kingdom/world";
import { xpAtLevel } from "../src/game";

test("reachable hexes follow the board and stop at pillars, allies and Ashwing's body", () => {
  const board = newVault(5),
    hp = board.positions.map(() => 100);
  for (const a of hexes)
    for (const b of hexes) expect(distance(a, b)).toBe(distance(b, a));
  for (let actor = 0; actor < 4; actor++) {
    const routes = paths(board, actor, hp);
    expect(routes.size).toBeGreaterThan(1);
    for (const [cell, path] of routes) {
      expect(path.length).toBeLessThanOrEqual(4);
      expect(path.at(-1)).toBe(cell);
      expect(path[0]).toBe(board.positions[actor]);
      path.slice(1).forEach((to, k) => {
        expect(distance(to, path[k])).toBe(1);
        expect(blocked(board, to)).toBe(false);
        expect(board.positions).not.toContain(to);
      });
    }
  }
  expect(reaches(12, "Guardian")).toBe(false);
  expect(reaches(12, "Cleric")).toBe(true);
  expect(reaches(roost - 2, "Reaver")).toBe(true);
});
test("manual move preserves the turn, rejects a second move, then an attack spends a cooldown", () => {
  const f = vaultTrial(() => 0.4);
  const rowan = f.turn!.actor;
  expect(rowan).toBe(1);
  const first = f.frames.at(-1)!.vault!;
  expect(() => f.advance({ walk: roost })).toThrow();
  expect(() => f.advance({ walk: 21 })).toThrow();
  const to = f.turn!.moves!.find(
    (c) => ridges.includes(c) && !first.danger.includes(c),
  )!;
  const before = f.frames.length;
  f.advance({ walk: to });
  expect(f.frames).toHaveLength(before + 1);
  expect(f.turn?.actor).toBe(rowan);
  expect(f.turn?.moves).toEqual([]);
  expect(first.positions[rowan]).not.toBe(to);
  expect(() => f.advance({ walk: 10 })).toThrow();
  f.advance({ skill: 1, target: 4 });
  expect(f.frames.at(-1)!.log).toContain("High ground");
  expect(f.turn?.actor).toBe(0);
  expect(f.turn!.options[0].targets).toEqual([]);
  expect(() => f.advance({ skill: 0, target: 4 })).toThrow();
  f.advance({ guard: true });
  expect(f.frames.at(-1)?.log).toContain("Brace");
  expect(f.frames.at(-1)?.statuses[0].some((s) => s.kind === "shield")).toBe(
    true,
  );
  while (f.turn?.round === 1) f.advance();
  expect(f.turn?.actor).toBe(rowan);
  expect(f.turn!.options[1].remaining).toBe(2);
});
test("the complete telegraph includes oil splash, falling pillars and permanent fissures", () => {
  const v = newVault(5);
  expect(v.danger).toContain(14);
  expect(v.danger).toContain(5);
  const before = v.danger.slice();
  const first = rupture(v, [1, 1, 1, 1], true);
  expect(first.hit).toEqual(before);
  expect(first.oil).toContain(14);
  expect(v.blaze).toContain(14);
  expect(v.oil).not.toContain(14);
  expect(v.sweep).toBe(true);
  const collapse = newVault(5);
  collapse.danger = [4, 5, 3];
  expect(rupture(collapse, [1, 1, 1, 1], false).collapsing).toEqual([4]);
  expect(blocked(collapse, 4)).toBe(false);
  expect(collapse.broken).toHaveLength(1);
  expect(blocked(collapse, collapse.broken[0])).toBe(true);
  expect(collapse.positions).not.toContain(collapse.broken[0]);
  for (const c of v.broken) expect(blocked(v, c)).toBe(true);
});
test("both dragon phases use the advertised tiles, Auto moves and the dragon can win against a passive company", () => {
  let wins = 0;
  for (let i = 0; i < 30; i++) {
    const f = vaultTrial(randomFor(i));
    while (f.turn) f.advance();
    wins += Number(f.won);
    const actions = f.frames.filter((x) => x.fracture);
    expect(actions.length).toBeGreaterThan(2);
    expect(f.frames.some((x) => x.warning?.includes("Phase 2"))).toBe(true);
    expect(f.frames.some((x) => x.walk)).toBe(true);
    expect(f.frames.some((x) => x.log.includes("Evaded"))).toBe(true);
    for (const x of actions) {
      const last = f.frames[f.frames.indexOf(x) - 1];
      expect(x.fracture!.hit).toEqual(last.vault!.danger);
      expect(x.affected).toEqual(
        [0, 1, 2, 3].filter(
          (j) =>
            last.hp[j] && last.vault!.danger.includes(last.vault!.positions[j]),
        ),
      );
    }
  }
  expect(wins).toBeGreaterThan(23);
  const losing = vaultTrial(() => 0.6);
  while (losing.turn) losing.advance({ guard: true });
  expect(losing.won).toBe(false);
});
test("a Grand hunt keeps its guards, enters the vault only for the boss and awards actual equipment once", () => {
  const w = newCampaign(0, "grand", false, "Ember"),
    lord = w.sides[0],
    s = lord.save;
  for (const id of s.team) s.xp[id] = xpAtLevel(s, 45);
  const at = w.map.findIndex((v) => v.kind === "D");
  lord.firstClears = [at];
  expect(replaySite(w, at)).toBe(true);
  const f = makeBattle(w, w.pending!, randomFor(33));
  expect(f.frames[0].vault?.line).toBeDefined();
  expect(f.turn?.moves?.length).toBeGreaterThan(0);
  while (f.turn) f.advance();
  expect(
    f.frames
      .filter((frame) => frame.wave !== 3)
      .every((frame) => !!frame.vault?.line),
  ).toBe(true);
  expect(
    f.frames.some(
      (frame) =>
        frame.wave === 3 && !frame.vault?.line && frame.vault?.danger.length,
    ),
  ).toBe(true);
  expect(f.won).toBe(true);
  const reward = settle(w, f);
  expect(s.gear.find((g) => g.id === reward?.hoard)?.treasure).toBe("signet");
  expect(settle(w, f)).toBeUndefined();
});
