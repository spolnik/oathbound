import { writeDispatch } from "../src/kingdom/dispatch";
import { chorusWatch } from "../src/kingdom/cinderWatch";
import { ashGoal } from "../src/kingdom/cinder";
import { test, expect } from "vitest";
import { crackKeep, siegeHealth } from "../src/kingdom/citadels";
import { rallyOptions, planRecovery, rallyOrder } from "../src/kingdom/rally";
import {
  startWorld,
  makeBattle,
  finishBattle,
  ready,
  holdings,
  daily,
  attackPoints,
  replaySite,
  honours,
  endDay,
  siegeWins,
  navigation,
  type World,
} from "../src/kingdom/world";
import {
  clans,
  wings,
  belfry,
  muster,
  domination,
  activeClans,
  broken,
  sky,
  wind,
  diverted,
  ashGold,
  gains,
  swear,
  lure,
  free,
  hunt,
  rally,
  cinderDawn,
  ashOffers,
  acceptClan,
  ashOrders,
  ashPriority,
  ashForecast,
} from "../src/kingdom/cinder";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { landmarks } from "../src/kingdom/landmarks";
import { grandMap } from "../src/kingdom/grand";
import { home, production } from "../src/kingdom/realms";
import { xpAtLevel, makeGear, weaponFor } from "../src/game";

function setup() {
  const w = startWorld(5, false, false, undefined, "", 2, true),
    c = w.cinder!,
    p = w.sides[0];
  function pledge() {
    p.wood = 30;
    p.save.ore = 30;
    for (const [i, h] of clans.entries()) {
      w.map[h.at].owner = 0;
      expect(swear(w, i)).toBe(true);
    }
  }
  function advance(n: number) {
    while (n--) {
      w.day++;
      cinderDawn(w);
    }
  }
  function sing() {
    pledge();
    c.voices = muster;
    for (const i of [0, 1]) {
      p.position = sky(w, i).at;
      expect(free(w, i)).toBe(true);
    }
    w.map[belfry].owner = 0;
  }
  return { w, c, p, pledge, sing, advance };
}
const reload = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Ashes")))).world;
test("one thousand layouts anchor both dragon circuits to four halls and four lairs", () => {
  for (let i = 0; i < 1000; i++) {
    const map = grandMap(5, "Cinder" + i);
    expect([...clans.map((h) => h.at), belfry].map((j) => map[j].kind)).toEqual(
      ["V", "V", "V", "V"],
    );
    const route = wings.flatMap((d) => d.route);
    expect(new Set(route).size).toBe(8);
    expect(route.filter((j) => map[j].kind === "D")).toHaveLength(4);
  }
  const { w, p } = setup();
  const b = navigation(w, 0).board;
  const art = landmarks(b, { ash: true });
  expect(
    [home[0], belfry, home[1], ...clans.map((h) => h.at)].map((j) =>
      art.get(j),
    ),
  ).toEqual([0, 1, 2, 3, 4, 5]);
  expect(wings.every((d) => d.route.every((j) => p.seen.includes(j)))).toBe(
    true,
  );
});
test("classic and pre-bond saves retain ordinary lair goals", async () => {
  const { w } = setup();
  delete w.cinder;
  for (const old of [startWorld(5), w]) {
    const run = await reload(old);
    expect(run.cinder).toBeUndefined();
    expect(swear(run, 0)).toBe(false);
    expect(hunt(run, 1)).toBe(false);
    run.sides[0].wins = 30;
    for (const v of run.map) if (production[v.kind]) v.owner = 0;
    expect(ready(run, 0)).toBe(false);
    run.sides[0].seals = [3, 39];
    expect(ready(run, 0)).toBe(true);
  }
});
test("moving dragons change battle support and the forecast matches after a full circuit", () => {
  const { w, advance } = setup();
  const duel = { type: "field", at: 11, attacker: 1 } as const;
  expect(ashOrders(w, duel, 0)[0]).toMatchObject({
    friendly: false,
    label: "Crown fire",
  });
  expect(sky(w, 0)).toMatchObject({ at: 11, until: 6, next: 3 });
  advance(5);
  expect(ashOrders(w, duel, 0)).toEqual([]);
  expect(sky(w, 0).at).toBe(3);
  advance(15);
  expect(sky(w, 0).at).toBe(11);
  expect(sky(w, 1).at).toBe(33);
});
test("clan projections match actual dawns across every wind phase and a lost pledge", () => {
  for (let day = 1; day <= 9; day++) {
    for (const secure of [undefined, 0, 1, 2]) {
      const { w, c, pledge, advance } = setup();
      pledge();
      w.day = day;
      c.voices = 37;
      c.crown = 12;
      c.sworn = [0, 1];
      w.map[clans[1].at].owner = 1;
      w.map[clans[2].at].owner = null;
      const before = JSON.stringify(w);
      const forecast = ashForecast(w, secure);
      expect(JSON.stringify(w)).toBe(before);
      if (secure !== undefined) {
        w.map[clans[secure].at].owner = 0;
        if (!c.sworn.includes(secure)) expect(swear(w, secure)).toBe(true);
      }
      let voicesDay = 0,
        crownDay = 0;
      for (let d = 0; d < muster && !(voicesDay && crownDay); d++) {
        advance(1);
        if (c.voices === muster) voicesDay ||= w.day;
        if (c.crown === domination) crownDay ||= w.day;
      }
      expect(forecast).toEqual({ voicesDay, crownDay });
      expect(ashForecast(w)).toEqual({ voicesDay: w.day, crownDay: w.day });
    }
  }
});
test("storms divert gold and halt trade through exposed halls while sworn traders keep moving", () => {
  const { w, p, advance } = setup();
  w.map[11].owner = 0;
  w.map[29].owner = 1;
  p.wood = 8;
  const before = daily(w, 0).gold;
  expect(ashGold(w, 1)).toBe(45);
  expect(ashGold(w, 0)).toBe(-45);
  expect(diverted(w, 0, 11)).toBe(true);
  expect(gains(w)).toEqual({ voices: 1, crown: 2 });
  expect(swear(w, 0)).toBe(true);
  expect(daily(w, 0).gold).toBe(before + 45);
  expect(diverted(w, 0, 11)).toBe(false);
  expect(swear(w, 0)).toBe(false);
  expect(p.wood).toBe(0);
  advance(3);
  expect(wind(w.day)).toEqual({ index: 1, shelter: 2, until: 7 });
  expect(ashGold(w, 1)).toBe(-45);
  expect(w.log[0]).toContain("Reed Crown");
  w.map[11].owner = 1;
  expect(activeClans(w)).toEqual([]);
  w.map[11].owner = 0;
  expect(activeClans(w)).toEqual([0]);
});
test("a paid lure stays through reload and rejoins the current circuit on the fourth dawn", async () => {
  const { w, p, pledge } = setup();
  expect(lure(w, 1, 0)).toBe(false);
  pledge();
  const wood = p.wood;
  expect(lure(w, 1, 0)).toBe(true);
  expect(lure(w, 1, 1)).toBe(false);
  expect(lure(w, 0, 0)).toBe(false);
  expect(p.wood).toBe(wood - 6);
  const saved = await reload(w);
  expect(sky(saved, 1)).toMatchObject({
    at: 11,
    until: 5,
    next: 33,
    lured: true,
  });
  saved.day = 5;
  cinderDawn(saved);
  expect(sky(saved, 1)).toMatchObject({ at: 33, lured: false });
});
test("a roaming hunt uses real dragon combat and pays once, leaving weekly bosses and gear attacks alone", async () => {
  const { w, p, c, pledge } = setup();
  pledge();
  expect(hunt(w, 1)).toBe(false);
  p.position = 11;
  lure(w, 1, 0);
  w.portents = { week: 1, index: 1, boss: { id: 64, at: 11 } };
  p.save.xp.fill(xpAtLevel(p.save, 30));
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  const points = attackPoints(w);
  expect(hunt(w, 1)).toBe(true);
  expect(ashOrders(w, w.pending!, 0)[0].label).toBe("Pitch smoke");
  expect(hunt(w, 1)).toBe(false);
  expect(free(w, 0)).toBe(false);
  const run = await reload(w);
  const f = makeBattle(run, run.pending!, () => 0.34);
  expect(f.hard).toBe(true);
  expect(f.ids.slice(4)).toEqual([16]);
  expect(f.route).toBeFalsy();
  while (f.turn) f.advance();
  expect(f.won).toBe(true);
  const reward = finishBattle(run, f)!;
  expect(reward).toMatchObject({ gold: 500, gems: 200, ore: 14, xp: 225 });
  expect(run.sides[0].save.gear[0].id).toBe(reward.item);
  expect(run.sides[0].save.dragonHard).toBeFalsy();
  expect(run.cinder?.voices).toBe(c.voices + 16);
  expect(run.cinder?.bonds[1]).toEqual({ fate: "Slain", gift: reward.item });
  expect(run.sides[0].save.gear[0].inscription?.source).toContain("Orruk");
  expect(attackPoints(run)).toBe(points);
  expect(run.portents!.boss?.at).toBe(11);
  expect(hunt(run, 1)).toBe(false);
  expect(finishBattle(run, f)).toBeUndefined();
  expect(rally(run)).toBe(false);
});
test("a failed hunt injures the party without removing the drake or disturbing the site", () => {
  const { w, p } = setup();
  p.position = 11;
  expect(hunt(w, 0)).toBe(true);
  const f = makeBattle(w, w.pending!, () => 0.3);
  expect(f.hard).toBe(false);
  while (f.turn) f.advance();
  expect(f.won).toBe(false);
  finishBattle(w, f);
  expect(p.position).toBe(home[0]);
  expect(p.moves).toBe(0);
  expect(p.hurt[p.save.team[0]]).toBeGreaterThan(w.day);
  expect(broken(w)).toBe(0);
  expect(w.map[11].owner).toBeNull();
});
test("an ordinary gear hunt never frees or kills a roaming dragon at the same lair", () => {
  const { w, p, advance } = setup();
  advance(5);
  p.firstClears = [3];
  expect(sky(w, 0).at).toBe(3);
  expect(replaySite(w, 3)).toBe(true);
  const f = makeBattle(w, w.pending!, () => 0.31);
  while (f.turn) f.advance();
  finishBattle(w, f);
  expect(broken(w)).toBe(0);
  expect(p.position).toBe(home[0]);
  expect(w.pending).toBeUndefined();
});
test("two held pledges, a company at the drake and the song thresholds are all required", () => {
  const { w, c, p, pledge } = setup();
  pledge();
  c.voices = 39;
  p.position = 11;
  expect(free(w, 0)).toBe(false);
  c.voices = 40;
  w.map[11].owner = 1;
  w.map[29].owner = 1;
  expect(free(w, 0)).toBe(false);
  w.map[11].owner = 0;
  expect(free(w, 0)).toBe(true);
  expect(free(w, 0)).toBe(false);
  expect(free(w, 1)).toBe(false);
  p.position = 33;
  c.voices = 83;
  expect(free(w, 1)).toBe(false);
  c.voices++;
  expect(free(w, 1)).toBe(true);
  expect(p.save.gear[0].inscription?.source).toContain("Gift of the free");
  expect(p.save.gear[0].id).toBe(c.bonds[1].gift);
  expect(hunt(w, 1)).toBe(false);
  expect(
    ashOrders(w, { type: "gate", at: 26, attacker: 0 }, 0)[0].effects,
  ).toEqual(["regen", "guard"]);
});
test("champion recruitment offers a choice once, including a fallback for existing owners", () => {
  const { w, p, pledge } = setup();
  expect(ashOffers(w)).toEqual([]);
  pledge();
  expect(ashOffers(w)).toEqual([47, 48]);
  const alt = structuredClone(w);
  expect(acceptClan(w, 48)).toBe(true);
  expect(p.save.roster).toContain(48);
  expect(acceptClan(w, 47)).toBe(false);
  alt.sides[0].save.roster.push(47, 48);
  expect(ashOffers(alt)).toEqual([-1]);
  expect(acceptClan(alt, -1)).toBe(true);
});
test("Mardok pressures the rally and taking the belfry interrupts it without erasing any pledge", async () => {
  const { w, c, sing, advance } = setup();
  sing();
  expect(rally(w)).toBe(true);
  expect(rally(w)).toBe(false);
  expect(ashPriority(w, belfry)).toBeGreaterThan(150);
  advance(2);
  w.map[belfry].owner = 1;
  advance(1);
  expect(w.winner).toBeUndefined();
  expect(c.rally).toBeUndefined();
  w.map[belfry].owner = 0;
  expect(rally(w)).toBe(true);
  const saved = await reload(w);
  for (let i = 0; i < 3; i++) endDay(saved);
  expect(saved.winner).toBe(0);
  expect(saved.cinder!.ending).toBe("Chorus");
  expect(honours(saved)).toContain("Keeper of the bells");
});
test("a mixed fate still permits a siege without lairs and Mardok must prepare his own crown", () => {
  const { w, c, p } = setup();
  c.voices = muster;
  p.wins = siegeWins(w, 0);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  expect(holdings(w, 0)).toBeGreaterThan(5);
  expect(ready(w, 0)).toBe(false);
  c.bonds = [{ fate: "Freed" }, { fate: "Slain" }];
  expect(ready(w, 0)).toBe(true);
  expect(rally(w)).toBe(false);
  expect(
    ashOrders(w, { type: "last", at: 26, attacker: 0 }, 0).map(
      (o) => o.effects,
    ),
  ).toEqual([["regen"], ["might"]]);
  for (const v of w.map) if (production[v.kind]) v.owner = 1;
  const r = w.sides[1];
  r.seals = [5, 41];
  r.wins = siegeWins(w, 1);
  c.crown = domination - 1;
  expect(ready(w, 1)).toBe(false);
  c.crown++;
  expect(ready(w, 1)).toBe(true);
});
test("invalid hunts, duplicate oaths, expired lures and impossible progress are rejected on import", async () => {
  const { w, c, p } = setup();
  p.position = 11;
  hunt(w, 0);
  w.pending!.at = 33;
  await expect(reload(w)).rejects.toThrow();
  delete w.pending;
  c.sworn = [0, 0];
  await expect(reload(w)).rejects.toThrow();
  c.sworn = [0];
  c.bonds[1].lure = { at: 11, until: w.day };
  await expect(reload(w)).rejects.toThrow();
  c.bonds[1] = {};
  c.voices = muster + 1;
  await expect(reload(w)).rejects.toThrow();
  delete w.cinder;
  w.pending = { at: 11, attacker: 0, type: "neutral", drake: 0 };
  await expect(reload(w)).rejects.toThrow();
});

for (const s of [0, 1] as const)
  test(
    "the defeated company can regroup once at a stronghold on side " + s,
    () => {
      const { w } = setup();
      const loser = w.sides[s];
      w.sides[1 - s].save.xp.fill(xpAtLevel(w.sides[1 - s].save, 30));
      w.pending = { type: "field", at: 19, attacker: 0 };
      const f = makeBattle(w, w.pending, () => 0.4);
      while (f.turn) f.advance();
      finishBattle(w, f);
      expect(rallyOptions(w, s, 0)?.wounded).toHaveLength(4);
      loser.save.ore = 4;
      loser.save.gold = 240;
      planRecovery(w, s);
      expect(rallyOrder(w, s, 0)?.order).toBe("surgeons");
      expect(loser.save.gold).toBe(0);
      expect(loser.save.team.every((id) => !loser.hurt[id])).toBe(true);
      expect(loser.nextRally).toBe(8);
    },
  );
test("a failed siege weakens only that capital across saves and never reduces field health", async () => {
  const { w } = setup();
  const gate = { at: home[1], type: "gate", attacker: 0 } as const;
  w.pending = gate;
  const fight = makeBattle(w, gate, () => 0.42);
  while (fight.turn) fight.advance();
  expect(fight.won).toBe(false);
  finishBattle(w, fight);
  const saved = await reload(w);
  expect(siegeHealth(saved, 0)).toBe(100);
  expect(siegeHealth(saved, 1)).toBe(75);
  const again = makeBattle(saved, gate, () => 0.42);
  expect(again.frames[0].hp[4]).toBe(Math.round(again.units[4].hp * 0.75));
  for (let n = 0; n < 6; n++) crackKeep(saved, 0);
  expect(siegeHealth(saved, 0)).toBe(25);
  const raid = makeBattle(
    saved,
    { at: home[0], attacker: 1, type: "gate" },
    () => 0.42,
  );
  expect(raid.frames[0].hp[4]).toBe(Math.round(raid.units[4].hp * 0.25));
  const duel = makeBattle(
    saved,
    { at: 19, attacker: 0, type: "field" },
    () => 0.42,
  );
  expect(duel.frames[0].hp[4]).toBe(duel.units[4].hp);
  expect(duel.frames[0].hp[0]).toBe(duel.units[0].hp);
});
test("opening orders, highlighted sites and dispatches follow moving targets rather than the Classic lair goal", () => {
  const { w, sing } = setup();
  expect(w.log[0]).toContain("Open Dragon bonds");
  expect(startWorld(5).log[0]).toContain("Slay two different drakes");
  expect(ashGoal(w, 3)).toBe(false);
  expect(ashGoal(w, 11)).toBe(true);
  w.day = 8;
  writeDispatch(w, []);
  expect(ashGoal(w, 3)).toBe(true);
  expect(ashGoal(w, 39)).toBe(false);
  expect(w.dispatches![0]).toMatchObject({
    target: 3,
    title: "Wings over North Cross",
  });
  sing();
  w.day = 15;
  writeDispatch(w, []);
  expect(w.dispatches![0].target).toBe(belfry);
  expect(ashGoal(w, 3)).toBe(false);
});

test("the bell watch reports live scouts and companies without exposing hidden or departed enemies", () => {
  const { w, c, p, sing } = setup();
  expect(chorusWatch(w)).toBeUndefined();
  sing();
  p.position = clans[0].at;
  const rival = w.sides[1];
  const board = navigation(w, 0).board;
  const near = board.ids[board.at(belfry) + 1];
  rival.position = near;
  const before = JSON.stringify(w);
  const watch = chorusWatch(w)!;
  expect(watch.halls).toBe(3);
  expect(watch.posts[1].guard).toBe(p.save.team[0]);
  expect(watch.danger?.at).toBe(belfry);
  expect(watch.danger?.nearby[0].captain).toBe(rival.save.team[0]);
  expect(JSON.stringify(w)).toBe(before);
  w.sightings = [
    { side: 1, company: 0, captain: rival.save.team[0], day: w.day, at: near },
  ];
  rival.ambushes = [0];
  expect(chorusWatch(w)?.danger).toBeUndefined();
  rival.position = home[1];
  rival.ambushes = [];
  expect(chorusWatch(w)?.posts[0].nearby).toHaveLength(0);
  w.map[clans[1].at].owner = 1;
  p.companies = [{ id: 1, position: belfry, moves: 1, team: [19] }];
  expect(chorusWatch(w)?.posts[0].guard).toBe(19);
  expect(chorusWatch(w)?.halls).toBe(2);
  c.bonds[0].fate = "Slain";
  expect(chorusWatch(w)).toBeUndefined();
});
