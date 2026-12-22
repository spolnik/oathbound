import { it, expect } from "vitest";
import {
  startWorld,
  makeBattle,
  threatened,
  daily,
  finishBattle,
  postGuards,
} from "../src/kingdom/world";
import { campaign } from "../src/kingdom/realms";
import {
  castleTown,
  strongholds,
  specializeTown,
  siegePlan,
} from "../src/kingdom/citadels";
import { muster } from "../src/kingdom/armies";
it("preserves village objectives and permits deployment only after a siege", () => {
  campaign.forEach((_, chapter) => {
    const w = startWorld(chapter),
      p = w.sides[0];
    const sites = w.map.flatMap((v, i) => (castleTown(chapter, i) ? [i] : []));
    expect(sites).toHaveLength(2);
    expect(sites.map((i) => w.map[i].kind)).toEqual(["V", "V"]);
    expect(new Set(sites.map((i) => i % 9 > 4)).size).toBe(2);
    const at = sites[0];
    p.castleTier = 2;
    p.save.roster.push(8);
    expect(muster(w, 0, [8], undefined, at)).toBe(false);
    expect(threatened(w, at)).toBe(true);
    p.save.xp.fill(2900);
    w.pending = { at, type: "neutral", attacker: 0 };
    const before = daily(w, 0);
    const f = makeBattle(w, w.pending, () => 0.46);
    while (f.turn) f.advance();
    expect(f.won).toBe(true);
    expect(f.frames.at(-1)?.siege?.gate).toBe(0);
    finishBattle(w, f);
    expect(daily(w, 0).gold - before.gold).toBeGreaterThanOrEqual(100);
    expect(strongholds(w, 0)).toContain(at);
    expect(w.map[at].repairsUntil).toBe(w.day + 2);
    expect(threatened(w, at, 1)).toBe(true);
    expect(muster(w, 0, [8], undefined, at)).toBe(true);
    expect(p.companies?.[0].position).toBe(at);
  });
});
it("requires a tier II building, then permanently locks its charter", () => {
  const w = startWorld(0),
    p = w.sides[0];
  p.built = [0, 3, 6];
  expect(specializeTown(w, 0, 0, "Jewellers")).toBe(false);
  p.castleTier = 2;
  p.upgrades = { 0: 2, 3: 2, 6: 2 };
  const before = daily(w, 0);
  expect(specializeTown(w, 0, 0, "Steelworks")).toBe(false);
  expect(specializeTown(w, 0, 0, "Jewellers")).toBe(true);
  expect(specializeTown(w, 0, 0, "Royal mint")).toBe(false);
  expect(daily(w, 0).gems).toBe(before.gems + 20);
  expect(specializeTown(w, 0, 3, "Siege foundry")).toBe(true);
  expect(specializeTown(w, 0, 6, "Bastion")).toBe(true);
  expect(siegePlan(w, { attacker: 1, at: 18, type: "gate" }, 0)?.gate).toBe(
    235,
  );
  expect(siegePlan(w, { attacker: 0, at: 26, type: "gate" }, 0)?.force).toBe(
    130,
  );
});
it("keeps gate snapshots, shrapnel and tower volleys separate from normal combat", () => {
  const w = startWorld(0);
  w.sides[0].engine = "Catapult";
  const f = makeBattle(w, { attacker: 0, type: "gate", at: 26 });
  expect(f.frames[0].siege?.gate).toBe(120);
  expect(f.frames[0].vault?.wall?.closed).toBe(true);
  expect(f.turn?.crew).toBe("Catapult");
  f.advance({ crew: true });
  while (f.turn && !f.frames.some((x) => x.volley === "tower"))
    f.advance({ guard: true });
  const volley = f.frames.find((x) => x.volley === "engine")!;
  expect(volley.siege?.gate).toBe(73);
  expect(volley.change.filter((v) => v < 0)).toHaveLength(4);
  expect(f.frames.find((x) => x.volley === "tower")!.affected[0]).toBeLessThan(
    4,
  );
  expect(
    makeBattle(w, { attacker: 0, type: "last", at: 26 }).frames[0].siege,
  ).toBeUndefined();
});
it("turns the siege around for a player garrison", () => {
  const w = startWorld(0);
  w.sides[0].save.roster.push(8);
  postGuards(w, [8]);
  const f = makeBattle(w, { attacker: 1, type: "gate", at: 18 });
  expect(f.frames[0].siege?.friendly).toBe(false);
  expect(f.turn?.crew).toBe("Volley");
  f.advance({ crew: true });
  expect(
    f.frames.find((x) => x.volley === "tower")?.affected[0],
  ).toBeGreaterThanOrEqual(4);
});
