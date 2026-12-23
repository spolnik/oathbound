import { it, expect } from "vitest";
import { weaponFor, weaponSlot, xpAtLevel } from "../src/game";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  endDay,
  march,
  navigation,
  makeBattle,
  finishBattle,
  type World,
} from "../src/kingdom/world";
import { brace } from "../src/kingdom/winter";
import { pact } from "../src/kingdom/pacts";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { carryStory, validInheritance } from "../src/kingdom/dynasty";
import {
  blockedTrail,
  decideTrail,
  garethAvailable,
  garethTarget,
  lastNight,
  searchRoad,
  snowDawn,
  ropeTeams,
  tracks,
} from "../src/kingdom/gareth";

function start() {
  const w = newCampaign(2, "grand", false, "Waystone");
  w.day = 2;
  const save = w.sides[0].save;
  for (const id of save.team) save.xp[id] = xpAtLevel(save, 7);
  return w;
}
async function restore(w: World) {
  return (await readBookmark(await encodeBookmark(snapshot(w, "White flag"))))
    .world;
}
function depart() {
  const w = start();
  expect(decideTrail(w, "trace")).toBe(true);
  expect(garethTarget(w)).toBe(tracks.trace);
  expect(decideTrail(w, "warn")).toBe(false);
  expect(march(w, 0, tracks.trace)).toBe(true);
  expect(w.milestone?.state).toBe("fork");
  return w;
}
function ride(choice: "warn" | "hunt") {
  const w = depart();
  expect(decideTrail(w, choice)).toBe(true);
  expect(decideTrail(w, choice === "warn" ? "hunt" : "warn")).toBe(false);
  const target = tracks[choice];
  const stop = navigation(w, 0).plan(target)!.today.at(-1)!;
  expect(march(w, 0, stop)).toBe(true);
  endDay(w);
  expect(march(w, 0, target)).toBe(true);
  return w;
}
it("limits the petition to the large Frozen Pass campaigns from day two and accepts existing saves", async () => {
  for (const scale of ["grand", "epic", "classic", "renown"] as const) {
    const w = newCampaign(2, scale, false, "Ember");
    expect(garethAvailable(w)).toBe(false);
    w.day++;
    expect(garethAvailable(w)).toBe(scale === "grand" || scale === "epic");
  }
  const w = await restore(start());
  expect(w.milestone).toBeUndefined();
  w.map[tracks.warn].owner = 1;
  expect(blockedTrail(w)).toBe(tracks.warn);
  expect(decideTrail(w, "trace")).toBe(false);
  expect(pact(w, 0, 1).status).toBe("War");
});
it("binds both sides once, leaves the last day playable and expires at the following dawn", async () => {
  const w = depart(),
    gold = w.sides[0].save.gold;
  expect(lastNight(w)).toBe(8);
  while (w.day < 8) endDay(w);
  expect(pact(w, 1, 0)).toMatchObject({ status: "Truce", expires: 9 });
  expect(decideTrail(w, "trace")).toBe(false);
  expect(decideTrail(w, "warn")).toBe(true);
  const saved = await restore(w);
  endDay(saved);
  expect(saved.day).toBe(9);
  expect(pact(saved, 0, 1).status).toBe("War");
  expect(saved.milestone?.state).toBe("late");
  expect(decideTrail(saved, "trace")).toBe(false);
  expect(saved.sides[0].save.gold).toBeGreaterThanOrEqual(gold);
  expect((await restore(saved)).milestone).toEqual(saved.milestone);
});
it("rescues the drivers by road and spends only two free openings on closed lanes", async () => {
  const w = await restore(ride("warn"));
  expect(w.milestone?.state).toBe("safe");
  const p = w.sides[0],
    [north, south] = w.winter!.lanes;
  p.wood = p.stone = 0;
  expect(brace(w, north.bridge)).toBe(false);
  expect(ropeTeams(w)).toBe(2);
  expect(brace(w, south.bridge)).toBe(true);
  expect(brace(w, south.bridge)).toBe(false);
  expect(ropeTeams(w)).toBe(1);
  w.day = 4;
  expect(brace(w, north.bridge)).toBe(true);
  w.day = 6;
  expect(brace(w, north.bridge)).toBe(false);
  expect([p.wood, p.stone, ropeTeams(await restore(w))]).toEqual([0, 0, 0]);
});
it("awards exactly one matching Glacier weapon after the camp battle, including after reload", async () => {
  const w = ride("hunt"),
    save = w.sides[0].save;
  expect(w.pending?.at).toBe(tracks.hunt);
  expect(w.milestone?.state).toBe("hunt");
  const fight = makeBattle(w, w.pending!, () => 0.4);
  while (fight.turn) fight.advance();
  finishBattle(w, fight);
  const weapon = weaponFor(save.team[0]);
  expect(w.milestone).toMatchObject({ state: "taken", weapon });
  expect(save.gear).toContainEqual(
    expect.objectContaining({
      weapon,
      slot: weaponSlot,
      tier: 4,
      rank: 3,
      set: 7,
    }),
  );
  const loaded = await restore(w);
  searchRoad(loaded, tracks.hunt);
  expect(decideTrail(loaded, "hunt")).toBe(false);
  expect(loaded.sides[0].save.gear).toEqual(save.gear);
});
it("honors arrival at a held site on the last day, even for the second company", () => {
  const w = depart(),
    p = w.sides[0];
  w.day = lastNight(w);
  const leader = p.save.team.pop()!;
  p.companies = [{ id: 1, team: [leader], position: tracks.hunt, moves: 0 }];
  w.map[tracks.hunt].next = w.day + 1;
  decideTrail(w, "hunt");
  expect(w.milestone?.weapon).toBe(weaponFor(leader));
  w.day++;
  snowDawn(w);
  expect(w.milestone?.state).toBe("taken");
});
it("rejects forged rewards and future starts in imported campaigns", async () => {
  for (const m of [
    { state: "safe", route: "warn", teams: 3 },
    { state: "taken", route: "hunt", weapon: "wolf" },
    { state: "trace", start: 7 },
    { state: "late" },
    { state: "warn", route: "hunt" },
  ]) {
    const w = start();
    Object.assign(w, { milestone: { start: 2, ...m } });
    await expect(restore(w)).rejects.toThrow();
  }
});
it.each(["safe", "taken", "late"] as const)(
  "carries only a victorious %s letter into the orchard",
  async (state) => {
    const w = start();
    w.day = 10;
    w.milestone = {
      start: 2,
      state,
      ...(state === "safe"
        ? { route: "warn", teams: 1 }
        : state === "taken"
          ? { route: "hunt", weapon: "sword" }
          : {}),
    };
    const next = newCampaign(3, "grand", false, "Leaf");
    const captain = next.sides[0].save.team[0];
    expect(carryStory(next, w, captain)).toBe(false);
    w.winner = 0;
    expect(carryStory(next, w, captain)).toBe(true);
    expect((await restore(next)).dynasty?.gareth).toBe(state);
    Object.assign(next.dynasty!, { gareth: "forged" });
    expect(validInheritance(next)).toBe(false);
  },
);
