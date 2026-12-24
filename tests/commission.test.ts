import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  finishBattle,
  attackPoints,
  replaySite,
  type World,
} from "../src/kingdom/world";
import { weaponFor, makeGear, weaponSlot } from "../src/game";
import { inscriptions } from "../src/kingdom/treasure";
import {
  huntMarks,
  validCommission,
  type Commission,
} from "../src/kingdom/commission";
import { cutRange, validJewel } from "../src/gems";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
function setup() {
  const w = startWorld(0, false, false, undefined, "River", 2, true),
    p = w.sides[0],
    s = p.save;
  const at = w.map.findIndex((v) => v.kind === "D");
  p.firstClears = [at];
  p.castleTier = 2;
  p.moves = 0;
  return { w, p, s, at };
}
function complete(w: World, win = true) {
  const s = w.sides[0].save;
  if (win) {
    s.xp.fill(2900);
    s.gear = s.team.flatMap((owner) =>
      [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
        ...makeGear(slot, set, 6, 5, weaponFor(owner)),
        owner,
        plus: 16,
      })),
    );
  }
  const f = makeBattle(w, w.pending!, () => 0.4);
  while (f.turn) f.advance();
  expect(f.won).toBe(win);
  const reward = finishBattle(w, f);
  expect(finishBattle(w, f)).toBeUndefined();
  expect(attackPoints(w)).toBe(0);
  return reward;
}
it("spends two AP once, keeps zero MP, and carries the intended weapon through an archive", async () => {
  const { w, s, at } = setup(),
    knight = s.team[1];
  const order: Commission = { kind: "weapon", knight, mark: "hunter" };
  expect(replaySite(w, at, 0, order)).toBe(true);
  order.mark = "briar";
  expect(attackPoints(w)).toBe(0);
  const restored = (
    await readBookmark(await encodeBookmark(snapshot(w, "Hunt")))
  ).world;
  const prize = complete(restored)!;
  const item = restored.sides[0].save.gear.find((g) => g.id === prize.item)!;
  expect(item).toMatchObject({
    weapon: weaponFor(knight),
    slot: weaponSlot,
    inscription: { key: "hunter" },
  });
  expect(restored.sides[0].moves).toBe(0);
  expect(restored.sides[0].save.goldsmith?.wins).toBe(1);
  expect(prize.hoard).toBeDefined();
  expect(item.inscription!.value).toBeGreaterThanOrEqual(
    inscriptions.hunter[1],
  );
  expect(item.inscription!.value).toBeLessThanOrEqual(inscriptions.hunter[2]);
  w.pending!.commission = order;
  await expect(
    readBookmark(await encodeBookmark(snapshot(w, "Bad"))),
  ).rejects.toThrow();
});
it("only allows the right hall, owner, AP and due jewel", () => {
  const { w, p, s, at } = setup();
  for (const h of [-1, 0, 1, 2])
    for (const mark of Object.keys(
      inscriptions,
    ) as (keyof typeof inscriptions)[]) {
      expect(
        validCommission(s, h, { kind: "weapon", knight: s.team[0], mark }),
      ).toBe(huntMarks[h].includes(mark));
    }
  expect(
    replaySite(w, at, 0, { kind: "weapon", knight: 999, mark: "hunter" }),
  ).toBe(false);
  expect(
    replaySite(w, at, 0, { kind: "weapon", knight: s.team[1], mark: "axe" }),
  ).toBe(false);
  expect(replaySite(w, at, 0, { kind: "jewel" })).toBe(false);
  expect(attackPoints(w)).toBe(2);
  p.castleTier = 1;
  expect(
    replaySite(w, at, 0, { kind: "weapon", knight: s.team[1], mark: "hunter" }),
  ).toBe(false);
  expect(replaySite(w, at)).toBe(true);
});
it("makes one due jewel with two full rolls alongside the relic and ordinary drop", () => {
  const { w, s, at } = setup();
  s.goldsmith = { wins: 3, target: "polaris" };
  expect(replaySite(w, at, 0, { kind: "jewel" })).toBe(true);
  const prize = complete(w)!;
  expect(
    new Set([prize.hoard, prize.jewel, prize.item].filter(Boolean)).size,
  ).toBe(3);
  const g = s.gear.find((g) => g.id === prize.jewel)!;
  expect(validJewel(g)).toBe(true);
  expect(g.jewel).toBe("polaris");
  expect(s.goldsmith.wins).toBe(4);
  for (const [key, value] of g.subs) expect(value).toBe(cutRange(0, key)[1]);
});
it("leaves the goldsmith counter intact and consumes both points after defeat", () => {
  const { w, s, at } = setup();
  s.goldsmith = { wins: 3, target: "vigil" };
  expect(replaySite(w, at, 0, { kind: "jewel" })).toBe(true);
  const bag = structuredClone(s.gear);
  expect(complete(w, false)).toBeUndefined();
  expect(s.gear).toEqual(bag);
  expect(s.goldsmith.wins).toBe(3);
});
