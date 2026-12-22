import { activeOn } from "../src/runework";
import { challengeBorder, pressClaim, pact } from "../src/kingdom/diplomacy";
import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import {
  crisisDawn,
  crises,
  respond,
  activeCrisis,
  crisisOrders,
  validCrises,
  eventIncome,
  rivalResponse,
} from "../src/kingdom/crises";
import { validDuels, rematchOrders } from "../src/kingdom/feuds";
import { randomFor, boardFor, isTravelPoint } from "../src/kingdom/land";
import {
  makeBattle,
  settle,
  battleTitle,
  locationName,
  foes,
  type World,
} from "../src/kingdom/world";
import { xpAtLevel, rollEquipment, makeTreasure } from "../src/game";

async function resume(w: World) {
  return (await readBookmark(await encodeBookmark(snapshot(w, "Review"))))
    .world;
}
function start(kind: number) {
  const w = newCampaign(kind, "grand", false, "Ashbury");
  w.day = 4;
  crisisDawn(w);
  activeCrisis(w)!.kind = kind;
  for (const p of w.sides.slice(0, 2)) {
    p.wood = 30;
    p.save.gold = 500;
    p.save.ore = 100;
  }
  return w;
}
test.each(crises.map((_, i) => i))(
  "event %i · expedition, deadline, rival and permanent estate",
  async (i) => {
    const w = start(i),
      team = w.sides[0].save,
      mp = w.sides[0].moves;
    for (const id of team.team) team.xp[id] = xpAtLevel(team, 50);
    expect(respond(w, 0, 0)).toBe(true);
    expect(w.sides[0].moves).toBe(mp - 1);
    expect(respond(w, 0, 1)).toBe(false);
    const next = await resume(w),
      q = next.pending!;
    expect(battleTitle(next, q)).toContain(crises[i].title);
    expect(foes(next, q)).toEqual(crises[i].foes);
    const fight = makeBattle(next, q, randomFor(15));
    if (i === 1) {
      expect(fight.vault).toBe(true);
      expect(fight.route).toBeFalsy();
      expect(fight.frames[0].vault?.danger.length).toBeGreaterThan(0);
    }
    while (fight.turn) fight.advance();
    expect(fight.won).toBe(true);
    const prize = settle(next, fight);
    expect(
      next.sides[0].save.gear.find((g) => g.id === prize?.item)?.slot,
    ).toBe(crises[i].prize);
    expect(settle(next, fight)).toBeUndefined();
    expect(respond(next, 1, 0)).toBe(false);
    next.day = 8;
    expect(rivalResponse(next)).toBeTruthy();
    expect(rivalResponse(next)).toBeUndefined();
    expect(crisisOrders(next, 0, true)).toHaveLength(1);
    next.day = 10;
    crisisDawn(next);
    expect(activeCrisis(next)).toBeUndefined();
    next.map[q.at].owner = 0;
    expect(eventIncome(next, 0)).toBe(45);
    next.map[q.at].owner = 1;
    expect(eventIncome(next, 0)).toBe(0);
    expect(eventIncome(next, 1)).toBe(45);
    next.day = 16;
    crisisDawn(next);
    expect(crisisOrders(next, 0, true)).toHaveLength(0);
    expect((await resume(next)).crises).toEqual(next.crises);
  },
);
test("all dispatches rotate, deadlines persist, both non-combat decisions charge once", () => {
  for (let i = 0; i < 6; i++)
    for (const choice of [1, 2]) {
      const w = start(i);
      expect(respond(w, 0, choice)).toBe(true);
      const save = structuredClone(w.sides[0].save);
      expect(respond(w, 0, choice)).toBe(false);
      expect(w.sides[0].save).toEqual(save);
      expect(validCrises(w)).toBe(true);
    }
  const w = newCampaign(3, "epic", false, "Rose");
  for (w.day = 1; w.day <= 76; w.day++) {
    crisisDawn(w);
    crisisDawn(w);
    if (w.day === 10) {
      expect(respond(w, 0, 1)).toBe(false);
      w.map[w.crises![0].at].owner = 0;
      expect(eventIncome(w, 0)).toBe(-20);
    }
  }
  expect(new Set(w.crises!.map((x) => x.kind)).size).toBe(6);
  expect(w.crises!.length).toBe(7);
  w.crises![0].at = -5;
  expect(validCrises(w)).toBe(false);
});
test("the dragon pact works before or after a false beacon", () => {
  for (const first of [true, false]) {
    const w = start(1);
    if (first) respond(w, 0, 2);
    respond(w, 1, 1);
    if (!first) {
      expect(crisisOrders(w, 0, true)[0].effects).toContain("burn");
      respond(w, 0, 2);
    }
    expect(w.sides[0].save.gold).toBe(340);
    expect(crisisOrders(w, 0, true)[0].effects).toEqual(["ward"]);
  }
});
test("a rematch remembers the captains and the actual items lost", async () => {
  const w = start(0),
    [a, b] = w.sides,
    us = a.save.team[0],
    them = b.save.team[0];
  for (const id of b.save.team) b.save.xp[id] = xpAtLevel(b.save, 50);
  const helm = rollEquipment(0, 0, 6, 5);
  helm.ancient = true;
  helm.rune = { pattern: "wind", half: 0 };
  const gloves = rollEquipment(3, 1, 6, 5);
  gloves.owner = us;
  gloves.rune = { pattern: "wind", half: 1 };
  a.save.gear.push(gloves);
  helm.quality = 15;
  helm.corruption = { rite: "gale", fate: "blessed" };
  const original = structuredClone(helm);
  helm.owner = us;
  const pendant = { ...makeTreasure("ashes", 4), owner: us, plus: 16 };
  a.save.gear.push(helm, pendant);
  a.position = b.position = 20;
  w.pending = { type: "field", at: 20, attacker: 0 };
  const f = makeBattle(w, w.pending, randomFor(12));
  while (f.turn) f.advance();
  expect(f.won).toBe(false);
  settle(w, f);
  expect(a.save.gear.some((g) => g.id === helm.id)).toBe(false);
  expect(b.save.gear.find((g) => g.id === helm.id)?.owner).toBe(them);
  const next = await resume(w);
  expect(validDuels(next)).toBe(true);
  expect(activeOn(next.sides[1].save, them).has("wind")).toBe(true);
  expect(activeOn(next.sides[0].save, us).has("wind")).toBe(false);
  expect(rematchOrders(next, us, them)[0]).toMatchObject({
    friendly: true,
    unit: us,
    effects: ["haste", "focus"],
  });
  expect(rematchOrders(next, a.save.team[1], them)).toEqual([]);
  expect(next.duels![0].spoils.some((g) => g.id === helm.id)).toBe(true);
  expect(next.sides[1].save.gear.find((g) => g.id === helm.id)).toMatchObject({
    ...original,
    owner: them,
  });
  expect(next.sides[0].save.gear.some((g) => g.id === pendant.id)).toBe(false);
  expect(
    next.sides[1].save.gear.find((g) => g.id === pendant.id),
  ).toMatchObject({
    treasure: "ashes",
    plus: 16,
    roll: pendant.roll,
    owner: them,
  });
});

test("a blocked frontier only challenges an established neutral court", () => {
  const w = newCampaign(1, "epic", false, "Irongate");
  w.day = 90;
  const id = w.marches!.sites[0];
  w.map[id].owner = 2;
  const press = () => challengeBorder(w, [id], () => {});
  for (const status of ["Truce", "Alliance", "Neutral"] as const) {
    w.council!.pacts["1-2"] = { status, since: status === "Neutral" ? 84 : 12 };
    expect(press()).toBeFalsy();
    expect(pact(w, 1, 2).status).toBe(status);
  }
  w.day++;
  expect(press()).toBe(true);
  expect(pact(w, 1, 2).status).toBe("War");
});

test("a faction holding both western passes can be challenged after allied protection expires", () => {
  const w = newCampaign(3, "grand", false, "NewMoon");
  w.day = 90;
  w.renown![1].opened = [1, 12, 41, 90, 90];
  w.council!.pacts["1-2"] = { status: "Alliance", since: 2 };
  const press = () => pressClaim(w, [9, 29], () => {});
  w.map[9].owner = 2;
  w.map[29].owner = 0;
  press();
  expect(pact(w, 1, 2).status).toBe("Alliance");
  w.map[29].owner = 2;
  press();
  expect(pact(w, 1, 2).status).toBe("War");
  w.council!.pacts["1-2"] = { status: "Truce", since: 88, expires: 95 };
  press();
  expect(pact(w, 1, 2).status).toBe("Truce");
});

for (const size of ["grand", "epic"] as const)
  for (const place of ["road", "extra"] as const)
    test(
      size + " field feud on a " + place + " resumes at the same map cell",
      async () => {
        const w = newCampaign(0, size, false, "Irongate");
        const b = boardFor(w);
        const at = Array.from(b.ids).find(
          (id) =>
            id >= w.map.length &&
            isTravelPoint(b, id) &&
            b.extras.has(id) === (place === "extra"),
        )!;
        expect(at).toBeGreaterThanOrEqual(w.map.length);
        expect(w.map[at]).toBeUndefined();
        for (const lord of w.sides.slice(0, 2)) lord.position = at;
        w.pending = { type: "field", at, attacker: 0 };
        const name = locationName(w, at);
        expect(name).toBeTruthy();
        expect(battleTitle(w, w.pending)).toContain(name);
        const fight = makeBattle(w, w.pending, randomFor(33));
        while (fight.turn) fight.advance();
        settle(w, fight);
        const copy = await resume(w);
        expect(copy.duels?.[0].at).toBe(at);
        expect(
          copy.renown![copy.duels![0].victor].reports.some((text) =>
            text.includes(" at " + name),
          ),
        ).toBe(true);
        for (const bad of [
          -1,
          0.5,
          w.map.length + b.ids.length,
          b.at(0) + w.map.length,
        ]) {
          copy.duels![0].at = bad;
          expect(validDuels(copy)).toBe(false);
        }
      },
    );
