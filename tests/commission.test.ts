import { it, expect, vi } from "vitest";
import { hallIndex, randomFor } from "../src/kingdom/land";
import {
  startWorld,
  govern,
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
  markForecast,
  planCommission,
  huntTrade,
  perfectCuts,
  validCommission,
  type Commission,
} from "../src/kingdom/commission";
import { cutRange, validJewel, makeJewel } from "../src/gems";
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

it("compares the active mark after replacement, including a weaker backup", () => {
  const { s } = setup(),
    owner = s.team[0];
  s.gear = [0, 1, weaponSlot].map((slot) => ({
    ...makeGear(slot, 1, 3, 2, weaponFor(owner)),
    owner,
  }));
  s.gear[0].inscription = { key: "hunter", value: 13, source: "Keep" };
  s.gear[1].inscription = { key: "ward", value: 6, source: "Keep" };
  s.gear[2].inscription = { key: "ward", value: 8, source: "Keep" };
  expect(markForecast(s, owner, "hunter")).toEqual({
    current: 13,
    low: 13,
    high: 18,
    chance: 45,
    lost: { key: "ward", value: 8, after: 6 },
  });
  expect(markForecast(s, owner, "ward")).toMatchObject({
    current: 8,
    low: 6,
    high: 12,
    chance: 50,
    lost: undefined,
  });
  s.gear[0].inscription.value = 18;
  expect(markForecast(s, owner, "hunter").chance).toBe(0);
  expect(markForecast(s, owner, "briar").chance).toBe(100);
});
it("reserves the final attempt for reachable jewels and relics at the right hall", () => {
  const { s } = setup();
  s.gear = [];
  s.hoard = { wins: 7, misses: 6 };
  s.goldsmith = { wins: 2, target: "vigil" };
  expect(huntTrade(s, -1, 2).jewel).toBe("vigil");
  expect(huntTrade(s, -1, 2).treasure).toBeTruthy();
  expect(huntTrade(s, 0, 2).treasure).toBeUndefined();
  expect(planCommission(s, -1, 2)).toBeUndefined();
  expect(planCommission(s, -1, 3)).toBeUndefined();
  s.goldsmith.wins = 3;
  expect(planCommission(s, -1, 2)).toBeUndefined();
  expect(planCommission(s, 0, 2)?.kind).toBe("weapon");
  expect(planCommission(s, 0, 1)).toBeUndefined();
});
it("counts each loose weapon once and never spends a locked spare", () => {
  const { s } = setup();
  s.team = [1, 4];
  s.roster = [1, 4];
  s.gear = [{ ...makeGear(weaponSlot, 1, 3, 2, weaponFor(1)), owner: null }];
  expect(weaponFor(1)).toBe(weaponFor(4));
  expect(planCommission(s, -1, 2)).toEqual({
    kind: "weapon",
    knight: 4,
    mark: "cinder",
  });
  s.gear[0].locked = true;
  expect(planCommission(s, -1, 2)).toEqual({
    kind: "weapon",
    knight: 1,
    mark: "cinder",
  });
  s.gear[0].locked = false;
  s.team = [1];
  s.goldsmith = { wins: 3, target: "vigil" };
  expect(planCommission(s, 1, 2)).toEqual({ kind: "jewel" });
  const jewel = makeJewel("vigil", 4);
  perfectCuts(jewel);
  s.gear.push(jewel);
  expect(planCommission(s, 1, 2)).toBeUndefined();
});
it("recommends all six marks by hall, role and existing damage effects", () => {
  const { s } = setup();
  for (const [hall, knight, mark] of [
    [-1, 0, "cinder"],
    [1, 2, "briar"],
    [2, 0, "ward"],
    [2, 2, "axe"],
    [0, 3, "mercy"],
    [-1, 1, "hunter"],
  ] as const) {
    s.team = [knight];
    s.roster = [knight];
    s.gear = [];
    if (mark === "hunter")
      s.gear.push({
        ...makeGear(0, 1, 3, 2),
        owner: knight,
        inscription: { key: "briar", value: 13, source: "Keep" },
      });
    const order = planCommission(s, hall, 2);
    expect(order).toEqual({ kind: "weapon", knight, mark });
    expect(validCommission(s, hall, order!)).toBe(true);
  }
});
for (const hall of [-1, 0, 1, 2])
  for (const side of [0, 1] as const)
    it(
      "ruler " + side + " spends two points to rearm a knight at hall " + hall,
      ({ onTestFinished }) => {
        const rng = vi.spyOn(Math, "random").mockImplementation(randomFor(791));
        onTestFinished(() => {
          rng.mockRestore();
        });
        const { w } = setup();
        const at = w.map.findIndex((v, i) =>
          hall === -1
            ? v.kind === "D"
            : v.kind === "F" && hallIndex(w.chapter, i, v) === hall,
        );
        expect(at).toBeGreaterThanOrEqual(0);
        const p = w.sides[side],
          s = p.save;
        p.castleTier = 2;
        p.firstClears = [at];
        s.xp.fill(100000);
        const knight = s.team[0];
        s.gear = s.team.flatMap((owner) =>
          [2, 2, 1, 1, 3, 3, 1].flatMap((set, slot) =>
            owner === knight && slot === weaponSlot
              ? []
              : [
                  {
                    ...makeGear(slot, set, 6, 5, weaponFor(owner)),
                    owner,
                    plus: 16,
                  },
                ],
          ),
        );
        const expected = planCommission(s, hall, 2);
        expect(expected?.kind).toBe("weapon");
        const orders: unknown[] = [];
        govern(w, side, 3, (order, won) => orders.push({ order, won }));
        expect(orders).toEqual([{ order: expected, won: true }]);
        expect(
          s.gear.find((g) => g.owner === knight && g.slot === weaponSlot)
            ?.inscription?.key,
        ).toBe(expected?.kind === "weapon" ? expected.mark : undefined);
        expect(attackPoints(w, side)).toBe(0);
        expect(s.goldsmith?.wins).toBe(1);
      },
    );
