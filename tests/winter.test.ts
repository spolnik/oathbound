import { it, expect } from "vitest";
import {
  startWorld,
  endDay,
  ready,
  navigation,
  makeBattle,
  finishBattle,
  settle,
  march,
  supplies,
  type World,
} from "../src/kingdom/world";
import { writeDispatch } from "../src/kingdom/dispatch";
import { land } from "../src/kingdom/land";
import { landmarks } from "../src/kingdom/landmarks";
import { siegeHealth, crackKeep } from "../src/kingdom/citadels";
import { xpAtLevel } from "../src/game";
import { rallyOptions, rally } from "../src/kingdom/rally";
import { home, production } from "../src/kingdom/realms";
import {
  createWinter,
  openPass,
  brace,
  switchDay,
  sendSleds,
  dusk,
  recruits,
  enlistGuide,
  winterOrders,
  footholds,
  winterCamp,
  gateExposed,
  nextExposure,
  winterDawn,
  signalWatch,
  winterAid,
  sentSignal,
  campDay,
  siegeWeather,
  waitingOn,
} from "../src/kingdom/winter";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
const start = () => startWorld(2, false, false, undefined, "", 2, true);
const restore = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Watch")))).world;
it("assigns two villages and four distinct beacons across 64 generated maps", () => {
  for (let n = 0; n < 64; n++) {
    const b = land(2, "Winter " + n, true);
    const { lanes } = createWinter(b);
    expect(lanes).toHaveLength(2);
    const beacons = lanes.flatMap((l) => l.beacons),
      villages = lanes.map((l) => l.village);
    const tiles = landmarks(b, { beacons, villages });
    expect(new Set(beacons).size).toBe(4);
    for (const id of beacons) {
      expect(b.map[id]?.kind).toBe("T");
      expect(tiles.get(id)).toBe(0);
    }
    for (const l of lanes) {
      expect(b.map[l.village].kind).toBe("V");
      expect(b.extras.get(l.bridge)?.kind).toBe("P");
      expect(tiles.get(l.village)).toBe(2);
    }
  }
}, 15000);
it("leaves Classic and saves made before the forecast playable and rejects malformed lanes", async () => {
  const w = start();
  expect(startWorld(2).winter).toBeUndefined();
  const bad = structuredClone(w);
  bad.winter!.lanes[1].beacons[0] = bad.winter!.lanes[0].beacons[0];
  await expect(restore(bad)).rejects.toThrow();
  delete w.winter;
  expect((await restore(w)).winter).toBeUndefined();
});
it("forecasts an eight day cycle and charges once to brace a crossing for both rulers", async () => {
  const w = start(),
    p = w.sides[0],
    [a, s] = w.winter!.lanes;
  for (let d = 1; d <= 16; d++) {
    expect(openPass(w, a.bridge, d)).toBe([1, 2, 3, 7, 0].includes(d % 8));
    expect(openPass(w, s.bridge, d)).toBe([4, 5, 6, 7, 0].includes(d % 8));
  }
  expect(switchDay(w, s.bridge)).toBe(4);
  p.wood = 8;
  p.stone = 3;
  expect(brace(w, s.bridge)).toBe(false);
  p.stone++;
  expect(brace(w, s.bridge)).toBe(true);
  expect([p.wood, p.stone]).toEqual([0, 0]);
  expect(brace(w, s.bridge)).toBe(false);
  expect(switchDay(w, s.bridge)).toBe(3);
  expect(openPass(await restore(w), s.bridge, 2)).toBe(true);
});
for (const side of [0, 1] as const)
  it("keeps crossing guards when the ice clears for army " + side, () => {
    const w = start(),
      e = w.sides[side],
      b = land(2, "", true);
    const { bridge } = w.winter!.lanes[1],
      at = b.at(bridge),
      delta = side ? -2 : 2;
    e.seen = w.map.map((_, i) => i);
    e.moves = 8;
    e.position = b.ids[at - delta];
    const to = b.ids[at + delta];
    w.map.forEach((v) => (v.next = 999));
    expect(navigation(w, side).plan(bridge)).toBeUndefined();
    expect(march(w, side, bridge)).toBe(false);
    w.day = 4;
    const nav = navigation(w, side);
    expect(nav.plan(bridge)?.steps).toContain(bridge);
    expect(nav.plan(to)).toBeUndefined();
    const assault = structuredClone(w);
    expect(march(assault, side, bridge)).toBe(true);
    expect(assault.pending?.type).toBe("neutral");
    w.clearedSites = { [bridge]: 1 };
    expect(navigation(w, side).plan(to)?.steps).toContain(bridge);
  });
it("snow also cuts wagon roads after a bridge victory", () => {
  const w = start(),
    n = w.winter!.lanes[0];
  w.map.forEach((v) => {
    if (production[v.kind]) v.owner = 0;
    v.next = 999;
  });
  w.clearedSites = { [n.bridge]: 1 };
  expect(supplies(w, 0).linked.has(n.village)).toBe(true);
  w.day = 4;
  expect(supplies(w, 0).linked.has(n.village)).toBe(false);
});
it("pauses a raided convoy, pays once, recruits a guide and ends with both villages safe", async () => {
  const w = start(),
    p = w.sides[0],
    [north, south] = w.winter!.lanes;
  expect(sendSleds(w, 0)).toBe(false);
  for (const l of [north, south]) {
    p.seals.push(...l.beacons);
    w.map[l.village].owner = 0;
    (w.clearedSites ??= {})[l.bridge] = 1;
  }
  const q = { at: north.bridge, type: "neutral", attacker: 0 } as const;
  expect(winterOrders(w, q, 0)[0].effects).toContain("shield");
  expect(sendSleds(w, 0)).toBe(true);
  expect(sendSleds(w, 1)).toBe(false);
  const gems = p.save.shards;
  w.map[north.village].owner = 1;
  dusk(w);
  expect(north.stage).toBe(1);
  w.day++;
  w.map[north.village].owner = 0;
  dusk(w);
  expect(north.stage).toBe(2);
  w.map[north.village].owner = 1;
  w.day++;
  dusk(w);
  expect(north.stage).toBe(3);
  expect(p.save.shards).toBe(gems + 200);
  expect(enlistGuide(w, recruits(w)[0])).toBe(true);
  expect(recruits(w)).toEqual([]);
  expect(winterOrders(w, q, 0)).toHaveLength(2);
  w.day++;
  expect(waitingOn(w, south)).toBeUndefined();
  expect(sendSleds(w, 1)).toBe(true);
  const saved = await restore(w);
  dusk(saved);
  saved.day++;
  dusk(saved);
  expect(saved.sides[0].save.shards).toBe(gems + 400);
  expect(saved.winner).toBe(0);
  expect(saved.winter!.ending).toBe("Exodus");
});
it("requires a three-day foothold and destroys the siege camp when the player retakes the village", async () => {
  const w = start(),
    at = footholds[0];
  w.map[at].owner = 1;
  winterCamp(w, at);
  w.day = 3;
  expect(siegeWeather(w, 1)).toBe(false);
  const saved = await restore(w);
  saved.day++;
  expect(siegeWeather(saved, 1)).toBe(true);
  saved.map[at].owner = 0;
  winterCamp(saved, at);
  expect(siegeWeather(saved, 1)).toBe(false);
  saved.map[at].owner = 1;
  winterCamp(saved, at);
  saved.day = 7;
  expect(siegeWeather(saved, 1)).toBe(false);
  expect(siegeWeather(saved, 0)).toBe(true);
  saved.day = 9;
  expect(siegeWeather(saved, 1)).toBe(true);
  expect(siegeWeather(saved, 0)).toBe(false);
});

function twoTowers() {
  const w = start();
  w.sides[0].seals = [...w.winter!.lanes[0].beacons];
  w.sides[0].wood = 12;
  return w;
}
it("pays once for a signal and keeps the Queen's second camp live across a save", async () => {
  const w = twoTowers();
  for (const at of footholds) {
    w.map[at].owner = 1;
    winterCamp(w, at);
  }
  const [a, b] = footholds;
  expect(signalWatch(w, a)).toBe(false);
  w.day = 5;
  expect(signalWatch(w, a)).toBe(true);
  expect(campDay(w, a)).toBe(8);
  expect(campDay(w, b)).toBe(4);
  expect(siegeWeather(w, 1)).toBe(true);
  w.map[b].owner = 0;
  winterCamp(w, b);
  expect(siegeWeather(w, 1)).toBe(false);
  const saved = await restore(w);
  expect(saved.sides[0].wood).toBe(6);
  expect(signalWatch(saved)).toBe(false);
  expect(winterAid(saved)).toBe(0);
  saved.day = 8;
  expect(signalWatch(saved, a)).toBe(false);
  saved.day = 9;
  expect(siegeWeather(saved, 1)).toBe(true);
  expect(sentSignal(saved)).toBeUndefined();
  expect(signalWatch(saved)).toBe(true);
  expect(saved.sides[0].wood).toBe(0);
  expect(winterAid(saved)).toBe(35);
  saved.day = 17;
  expect(winterAid(saved)).toBe(0);
});
it("requires towers, timber and a valid target and never fires during combat", () => {
  const w = twoTowers(),
    p = w.sides[0];
  expect(signalWatch(w, footholds[0])).toBe(false);
  expect(signalWatch(w, home[1])).toBe(false);
  w.pending = { type: "gate", at: home[1], attacker: 0 };
  expect(signalWatch(w)).toBe(false);
  delete w.pending;
  expect(p.wood).toBe(12);
  p.wood = 5;
  expect(signalWatch(w)).toBe(false);
  p.wood = 6;
  p.seals.pop();
  expect(signalWatch(w)).toBe(false);
  expect(p.wood).toBe(6);
  delete w.winter;
  expect(signalWatch(w)).toBe(false);
});
it("restores even fallen attackers between assault waves without helping the Queen", async () => {
  for (const attacker of [0, 1] as const) {
    const w = twoTowers();
    w.day = 7;
    expect(signalWatch(w)).toBe(true);
    const p = w.sides[attacker];
    p.save.xp.fill(xpAtLevel(p.save, 50));
    const gate = { type: "gate", at: home[1 - attacker], attacker } as const;
    w.pending = gate;
    const f = makeBattle(w, gate, () => 0.42);
    while (f.turn) f.advance();
    expect(f.won).toBe(true);
    const hp = f.frames.at(-1)!.hp;
    hp[0] = 0;
    hp[1] = Math.round(f.units[1].hp * 0.5);
    settle(w, f);
    const saved = await restore(w);
    expect(saved.pending?.type).toBe("last");
    const next = saved.pending!.breach!.health;
    expect(next[0]).toBe(attacker ? 0 : 0.35);
    expect(next[1]).toBeCloseTo(attacker ? 0.5 : 0.85, 2);
    expect(Math.max(...next)).toBeLessThanOrEqual(1);
  }
});
it("remembers siege damage on both capitals, never on a field army", async () => {
  const w = twoTowers();
  const gate = { type: "gate", at: home[1], attacker: 0 } as const;
  w.pending = gate;
  const f = makeBattle(w, gate, () => 0.42);
  while (f.turn) f.advance();
  expect(f.won).toBe(false);
  finishBattle(w, f);
  for (let i = 0; i < 5; i++) crackKeep(w, 0);
  const saved = await restore(w);
  expect(siegeHealth(saved, 0)).toBe(25);
  expect(siegeHealth(saved, 1)).toBe(75);
  const next = makeBattle(saved, gate);
  expect(next.frames[0].hp[4]).toBe(Math.round(next.units[4].hp * 0.75));
  const field = makeBattle(saved, { type: "field", at: 19, attacker: 0 });
  expect(field.frames[0].hp[4]).toBe(field.units[4].hp);
  saved.winter!.cracks = [4, 0];
  await expect(restore(saved)).rejects.toThrow();
  delete saved.winter!.cracks;
  saved.winter!.signal = { day: w.day + 1 };
  await expect(restore(saved)).rejects.toThrow();
  saved.winter!.signal = { day: w.day, camp: home[1] };
  await expect(restore(saved)).rejects.toThrow();
});
for (const s of [0, 1] as const)
  it("allows one weekly rally after a winter field defeat on side " + s, () => {
    const w = start(),
      loser = w.sides[s],
      other = w.sides[1 - s];
    other.save.xp.fill(xpAtLevel(other.save, 30));
    w.pending = { type: "field", at: 19, attacker: 0 };
    const f = makeBattle(w, w.pending, () => 0.4);
    while (f.turn) f.advance();
    finishBattle(w, f);
    expect(rallyOptions(w, s, 0)?.wounded).toHaveLength(4);
    loser.save.ore = 8;
    loser.save.gold = 500;
    expect(rally(w, s, 0, "surgeons")).toBe(true);
    expect(rally(w, s, 0, "surgeons")).toBe(false);
    expect(loser.nextRally).toBe(8);
  });

it("exposes the gate early only in the supplied cycle and still requires victories and estates", async () => {
  const w = twoTowers();
  w.day = 3;
  expect(nextExposure(w)).toBe(7);
  expect(signalWatch(w)).toBe(true);
  expect(nextExposure(w)).toBe(5);
  expect(gateExposed(w, 0, 4)).toBe(false);
  expect(gateExposed(w, 0, 5)).toBe(true);
  expect(gateExposed(w, 0, 13)).toBe(false);
  const saved = await restore(w);
  saved.day = 5;
  expect(siegeWeather(saved, 0)).toBe(true);
  expect(ready(saved, 0)).toBe(false);
  saved.sides[0].wins = 18;
  for (const v of saved.map) if (production[v.kind]) v.owner = 0;
  expect(ready(saved, 0)).toBe(true);
  saved.day = 9;
  expect(ready(saved, 0)).toBe(false);
  expect(nextExposure(saved)).toBe(15);
});
it("forecasts damage from the deep freeze, applies it at dawn and never replays old storms", async () => {
  const w = twoTowers();
  w.day = 56;
  expect(gateExposed(w, 0, 57)).toBe(true);
  expect(gateExposed(w, 1, 63)).toBe(true);
  expect(siegeHealth(w, 1)).toBe(100);
  endDay(w);
  expect(w.day).toBe(57);
  expect(siegeHealth(w, 0)).toBe(75);
  expect(gateExposed(w, 0)).toBe(true);
  expect(siegeWeather(w, 1)).toBe(false);
  const saved = await restore(w);
  expect(siegeHealth(saved, 1)).toBe(75);
  saved.day = 73;
  winterDawn(saved);
  expect(siegeHealth(saved, 1)).toBe(50);
  saved.day = 89;
  winterDawn(saved);
  expect(siegeHealth(saved, 1)).toBe(25);
  delete saved.winter!.cracks;
  const legacy = await restore(saved);
  expect(siegeHealth(legacy, 1)).toBe(100);
  expect(gateExposed(legacy, 0)).toBe(false);
});
it("applies frostbite to defenders and grants the assault bonus on the correct side at both siege waves", () => {
  const w = start();
  for (const attacker of [0, 1] as const) {
    const defender = attacker === 1 ? 0 : 1;
    const gate = { type: "gate", at: home[defender], attacker } as const;
    expect(winterOrders(w, gate, attacker)).toEqual([]);
    crackKeep(w, defender);
    expect(winterOrders(w, gate, attacker)).toEqual([
      {
        friendly: false,
        label: "Frostbite",
        turns: 2,
        effects: ["slow", "rot"],
      },
    ]);
    crackKeep(w, defender);
    const last = winterOrders(w, { ...gate, type: "last" }, 0);
    expect(last[0].friendly).toBe(attacker === 1);
    expect(last[1]).toMatchObject({
      friendly: attacker === 0,
      turns: 2,
      effects: ["might", "crit"],
    });
    expect(winterOrders(w, { ...gate, type: "field" }, 0)).toEqual([]);
  }
});
it("reports an active camp and only recommends sabotage when it would work", () => {
  const w = twoTowers();
  w.day = 8;
  const at = footholds[0];
  w.map[at].owner = 1;
  w.winter!.camps = { [at]: 7 };
  writeDispatch(w, []);
  expect(w.dispatches![0].target).toBe(at);
  expect(w.dispatches![0].report).toContain("burn the engines");
  w.day = 15;
  expect(signalWatch(w)).toBe(true);
  writeDispatch(w, []);
  expect(w.dispatches![0].report).not.toContain("burn the engines");
});

it("uses the third crack to freeze the keep defenders only in the final wave", () => {
  const w = twoTowers();
  w.winter!.cracks = [3, 3];
  for (const attacker of [0, 1] as const) {
    const q = { attacker, at: home[1 - attacker], type: "gate" } as const;
    expect(
      winterOrders(w, q, attacker).some((o) => o.effects.includes("freeze")),
    ).toBe(false);
    const orders = winterOrders(w, { ...q, type: "last" }, 0);
    expect(orders.find((o) => o.effects.includes("freeze"))).toMatchObject({
      friendly: attacker === 1,
      turns: 1,
    });
  }
});
it("rewards one beacon on each route and a dispatched escort only when defending Frosthaven", () => {
  const w = twoTowers();
  const q = { attacker: 1, at: home[0], type: "gate" } as const;
  expect(winterOrders(w, q, 1)).toEqual([]);
  w.sides[0].seals.push(w.winter!.lanes[1].beacons[0]);
  expect(winterOrders(w, q, 1)).toEqual([
    {
      friendly: false,
      turns: 2,
      label: "Beacon watch",
      effects: ["shield", "counter"],
    },
  ]);
  w.winter!.lanes[0].stage = 1;
  expect(winterOrders(w, { ...q, type: "last" }, 0)[1]).toMatchObject({
    friendly: true,
    turns: 2,
    effects: ["haste", "regen"],
  });
  expect(winterOrders(w, { ...q, type: "field" }, 0)).toEqual([]);
  expect(winterOrders(w, { ...q, attacker: 0, at: home[1] }, 0)).toEqual([]);
});
