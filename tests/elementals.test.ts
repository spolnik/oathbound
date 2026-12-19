import { expect, test } from "vitest";
import { fresh, mages, wyvern, ranks, roles, isHero } from "../src/game";
import { encounter, victory, chooseTrial } from "../src/modes";
import { createBattle, simulate } from "../src/combat";
import { hasEffect, shieldHP } from "../src/status";
import { kit } from "../src/abilities";

function party(stage: number) {
  const s = fresh();
  s.xp.fill((4 + Math.floor(stage * 0.45)) * 100);
  return s;
}
const fixed = () => 0.42;
test("Mage gates pay 500 once on each climb and have exactly two Wyverns", () => {
  const save = fresh();
  for (const hard of [false, true]) {
    chooseTrial(save, "Tower", hard);
    for (let floor = 1; floor <= 100; floor++) {
      const stage = floor - 1;
      const { foes, boss } = encounter(save, "Tower", stage);
      const mage = foes.filter((id) => roles[id] === "Mage");
      expect(mage).toEqual(boss ? [mages[(floor / 10 - 1) % 4]] : []);
      expect(foes.filter((id) => id === wyvern)).toHaveLength(boss ? 2 : 0);
      expect(foes).toHaveLength(hard ? 6 : boss ? 3 : 4);
      const start = save.shards;
      victory(save, "Tower", stage);
      if (!boss) continue;
      expect(save.shards - start).toBe(500);
      victory(save, "Tower", stage);
      expect(save.shards - start).toBe(hard ? 530 : 520);
    }
  }
  for (const id of mages) {
    expect(ranks[id]).toBe(5);
    expect(isHero(id)).toBe(false);
  }
  expect(isHero(wyvern)).toBe(false);
});
test("Veyr opens with stacked Burn, heals passively and detonates just one tick per victim", () => {
  const { frames, ids } = simulate(party(9), 9, fixed, "Tower");
  const fire = ids.indexOf(mages[0]);
  const pyre = frames.find((f) => f.skill?.effect === "burn")!;
  expect(pyre.burn.slice(0, 4)).toEqual([3, 3, 3, 3]);
  const heal = frames.find((f) => f.actor === fire && f.tick === "regen")!;
  expect(heal.change[fire]).toBe(Math.round(frames[0].hp[fire] * 0.04));
  const blast = frames.findIndex((f) => f.skill?.ignite);
  expect(blast).toBeGreaterThan(0);
  for (let i = 0; i < 4; i++) {
    const tick = frames[blast + 1 + i];
    expect(tick.tick).toBe("burn");
    expect(tick.actor).toBe(fire);
    expect(tick.burn[i]).toBe(frames[blast].burn[i] - 1);
    expect(-tick.change[i]).toBe(
      Math.round(frames[blast].burn[i] * 0.03 * frames[0].hp[i]),
    );
  }
});
test("Frozen turns resolve poison, never offer an action, then thaw", () => {
  const b = createBattle(party(19), 19, fixed, "Tower");
  const turns: number[][] = [];
  while (b.turn) {
    turns.push([b.turn.round, b.turn.actor]);
    b.advance();
  }
  const i = b.frames.findIndex((f) => f.tick === "freeze");
  expect(i).toBeGreaterThan(0);
  const skipped = b.frames[i];
  expect(turns).not.toContainEqual([skipped.round, skipped.actor]);
  expect(turns).toContainEqual([skipped.round + 1, skipped.actor]);
  expect(hasEffect(skipped.statuses[skipped.actor], "freeze")).toBe(false);
  const poison = b.frames.find(
    (f) =>
      f.round === skipped.round &&
      f.tick === "poison" &&
      f.affected.includes(skipped.actor),
  )!;
  expect(
    poison.statuses[skipped.actor]
      .filter((s) => s.kind === "poison")
      .map((s) => s.source),
  ).toEqual([4, 6]);
  expect(poison.change[skipped.actor]).toBe(
    -Math.round(0.08 * b.units[skipped.actor].hp),
  );
});
test("Shield covers every ally, is depleted before HP and does not change older snapshots", () => {
  const b = createBattle(party(29), 29, fixed, "Tower");
  while (b.turn) b.advance();
  const cast = b.frames.findIndex((f) => f.skill?.effect === "shield");
  const shield = b.frames[cast];
  for (const i of [4, 5, 6])
    expect(shieldHP(shield.statuses[i])).toBe(Math.round(0.15 * b.units[i].hp));
  const next = b.frames[cast + 1];
  const hit = next.affected[0];
  expect(shieldHP(next.statuses[hit])).toBeLessThan(
    shieldHP(shield.statuses[hit]),
  );
  expect(next.hp[hit]).toBe(shield.hp[hit]);
  expect(
    b.frames
      .filter((f) => f.round === 3)
      .at(-1)!
      .statuses.flat()
      .some((s) => s.kind === "shield"),
  ).toBe(false);
});
test("Shock denies manual skill selection, keeps the basic and expires after acting", () => {
  const b = createBattle(party(39), 39, fixed, "Tower");
  while (b.turn && !b.turn.options[1].shocked) b.advance();
  const { actor, options } = b.turn!;
  expect(options[0].remaining).toBe(0);
  expect(options.slice(1).every((o) => o.shocked && o.remaining > 0)).toBe(
    true,
  );
  expect(() =>
    b.advance({ skill: 1, target: options[1].targets[0] }),
  ).toThrow();
  const n = b.frames.length;
  b.advance({ skill: 0, target: options[0].targets[0] });
  expect(b.frames[n].skill).toBe(kit(b.ids[actor])[0]);
  expect(hasEffect(b.frames[n].statuses[actor], "shock")).toBe(false);
});
