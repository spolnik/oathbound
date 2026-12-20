import { it, expect, vi, afterEach } from "vitest";
import { fieldOrders } from "../src/kingdom/warfare";
import { councilOfWar, maneuverStep } from "../src/kingdom/strategy";
import { selectArmy } from "../src/kingdom/armies";
import { makeGear, weaponFor, xpAtLevel } from "../src/game";
import {
  startWorld,
  observed,
  govern,
  rallyWest,
  matchesMilitia,
  emptyBook,
  makeBattle,
  foes,
  finishBattle,
  ready,
  requiredWins,
  siegeWins,
  navigation,
  turnSteps,
  honours,
  type World,
} from "../src/kingdom/world";
import { campaign, home, production } from "../src/kingdom/realms";
import { boardFor, randomFor } from "../src/kingdom/land";
import { injure } from "../src/kingdom/injuries";
import {
  campaignFor,
  claims,
  chooseClaim,
  accordWins,
  commandOrders,
  mandateDawn,
  rivalScene,
  canRatify,
} from "../src/kingdom/counterclaim";
import {
  snapshot,
  encodeBookmark,
  readBookmark,
} from "../src/kingdom/archives";
import {
  rivalGifts,
  siegeGifts,
  dynasty,
  letterOrigin,
  carryStory,
  keepsake,
  nextChapter,
} from "../src/kingdom/dynasty";
import { unlocked, victoryScene } from "../src/kingdom/Story";
import { native } from "../src/kingdom/economy";
const east = (i = 0, grand = true, epic?: "crags" | "wilds" | "downs") =>
  startWorld(i, false, true, undefined, "River", 2, grand, epic, false, {
    rival: true,
    trials: [],
  });
const reload = async (w: World) =>
  (await readBookmark(await encodeBookmark(snapshot(w, "Crown")))).world;
function claimsReady(w: World) {
  const c = campaign[w.chapter],
    p = w.sides[0];
  p.seals = w.map
    .flatMap((v, id) => (v.kind === c.aim ? [id] : []))
    .slice(0, c.target);
  p.wins = accordWins(w);
  for (const id of w.mandate!.sites) w.map[id].owner = 0;
}
afterEach(() => vi.restoreAllMocks());
function gateRace() {
  const w = east();
  const [p, r] = w.sides;
  w.day = 15;
  claimsReady(w);
  chooseClaim(w, "force");
  for (const id of [1, 2, 3, 4, 5]) w.map[id].owner = 0;
  p.position = 93;
  r.save.roster.push(4, 5, 6, 7);
  r.companies = [
    { id: 1, team: [4, 5, 6, 7], position: 20, moves: 1, destination: 21 },
  ];
  return w;
}

it("the western crown defends with a real support wing and spends one shared beacon charge", async () => {
  const w = gateRace(),
    [player, r] = w.sides;
  expect(ready(w, 0)).toBe(true);
  expect(observed(w, 1, player.position)).toBe(true);
  const watch = rallyWest(w)!;
  expect(watch).toBe(1);
  expect(r.command).toBe(0);
  expect(r.companies![0]).toMatchObject({ position: home[1], moves: 1 });
  expect(r.companies![0].destination).toBeUndefined();
  expect(r.recalledWeek).toBe(3);
  expect(player.recalledWeek).toBeUndefined();
  expect(
    fieldOrders(w, { attacker: 0, type: "last", at: home[1] }, 0, true),
  ).toContainEqual(
    expect.objectContaining({ friendly: false, effects: ["crit"] }),
  );
  expect(councilOfWar(w, home[0], watch)).toEqual([0, 1]);
  const restored = await reload(w);
  expect(selectArmy(restored, 1, 1)).toBe(true);
  expect(maneuverStep(restored, navigation(restored, 1))).toMatchObject({
    at: home[1],
    intent: "Defending the gate",
  });
  expect(selectArmy(restored, 1, 0)).toBe(true);
  const wing = restored.sides[1].companies![0];
  wing.position = 20;
  expect(rallyWest(restored)).toBeUndefined();
  expect(wing.position).toBe(20);
  restored.day = 22;
  expect(rallyWest(restored)).toBe(1);
});

it("an unseen army, concealment, a truce or a disabled beacon cannot draw out a recall", () => {
  for (const change of [
    (w: World) => (w.sides[0].position = home[0]),
    (w: World) => (w.sides[0].ambushes = [0]),
    (w: World) => (w.sides[0].wins = 0),
    (w: World) => (w.reign!.trials = ["foot"]),
    (w: World) => (w.sides[1].hurt[4] = w.day + 1),
    (w: World) =>
      (w.council = {
        pacts: { "0-1": { status: "Truce", since: 15, expires: 22 } },
      }),
  ]) {
    const w = gateRace();
    change(w);
    expect(rallyWest(w)).toBeUndefined();
    expect(w.sides[1].recalledWeek).toBeUndefined();
    expect(w.sides[1].companies![0].position).toBe(20);
  }
  const w = gateRace();
  w.sides[1].companies![0].position = home[1];
  expect(rallyWest(w)).toBe(1);
  expect(w.sides[1].recalledWeek).toBeUndefined();
});

it("the western army marches on even days without changing the original opening", () => {
  vi.spyOn(Math, "random").mockImplementation(randomFor(51));
  for (const w of [east(0, false), startWorld(0)]) {
    w.day = 2;
    const steps = [...turnSteps(w)];
    expect(
      steps.some((s) => s.side === 1 && s.action.includes("Marching")),
    ).toBe(!!w.mandate);
  }
});

it("keeps the western militia over an untrained or undermanned garrison", () => {
  const w = gateRace(),
    r = w.sides[1];
  r.save.gold = r.save.shards = 0;
  delete r.companies;
  r.garrison = [4];
  govern(w, 1);
  expect(r.garrison?.length ?? 0).toBe(0);
  expect(matchesMilitia(w, 1, [4, 5, 6, 7])).toBe(false);
  for (const id of [4, 5, 6, 7]) r.save.xp[id] = xpAtLevel(r.save, 9);
  expect(matchesMilitia(w, 1, [4, 5, 6])).toBe(false);
  expect(matchesMilitia(w, 1, [4, 5, 6, 7])).toBe(true);
  r.hurt[4] = w.day + 1;
  expect(matchesMilitia(w, 1, [4, 5, 6, 7])).toBe(false);
});

it("keeps the original and eastern map identities distinct on all sizes", async () => {
  for (let i = 0; i < 6; i++)
    for (const size of [
      "classic",
      "grand",
      "crags",
      "wilds",
      "downs",
    ] as const) {
      const c = campaign[i],
        w = east(
          i,
          size !== "classic",
          size === "classic" || size === "grand" ? undefined : size,
        );
      const b = boardFor(w),
        original = boardFor({ ...w, reign: undefined });
      expect(campaignFor(w).enemy).toBe(c.team[0]);
      expect(campaignFor(w).citadel).toBe(c.homeland);
      for (const s of [0, 1] as const) {
        const id = home[s],
          p = w.sides[s];
        expect(b.at(id)).toBe(original.at(home[1 - s]));
        expect(b.ids[b.at(id)]).toBe(id);
        expect(w.map[id].name).toBe(s ? c.homeland : c.citadel);
        expect(w.map[id].owner).toBe(s);
        expect(p.save.team).toEqual(s ? c.team : c.rival);
        expect(p.society!.house).toBe(native(i, s ? 0 : 1));
        expect(w.map[id].links.every((k) => w.map[k].links.includes(id))).toBe(
          true,
        );
        expect(p.position).toBe(id);
      }
      const nav = navigation(w, 0);
      expect(
        [...nav.sites.keys()].some(
          (at) => at !== home[0] && nav.plan(at)?.today.length,
        ),
      ).toBe(true);
      expect(new Set(w.mandate!.sites).size).toBe(3);
      for (const id of w.mandate!.sites) {
        expect(production[w.map[id].kind]).toBeTruthy();
        expect(nav.sites.has(id)).toBe(true);
      }
      const p = w.sides[0];
      injure(p, p.save.team[0], 1, true, false);
      const copy = await reload(w);
      expect(copy.sides[0].hurt).toEqual(p.hurt);
      expect(boardFor(copy).points).toEqual(b.points);
      expect(boardFor({ ...copy, reign: undefined }).map[home[0]].name).toBe(
        c.homeland,
      );
    }
}, 30000);
it("keeps new campaigns locked and rejects mixed rulers, false peace and tampered western seats", async () => {
  for (const [won, ruler] of [
    [false, undefined],
    [true, 47],
  ] as const) {
    const w = startWorld(
      0,
      false,
      won,
      undefined,
      "River",
      2,
      true,
      undefined,
      false,
      { rival: true, ruler, trials: [] },
    );
    expect(w.mandate).toBeUndefined();
    expect(w.road).toBeDefined();
  }
  const w = east();
  expect(chooseClaim(w, "force")).toBe(false);
  expect(commandOrders(w, true)).toEqual([]);
  const m = w.mandate!;
  m.path = "force";
  await expect(reload(w)).rejects.toThrow();
  claimsReady(w);
  m.dawns = 3;
  m.peace = true;
  w.winner = 0;
  await expect(reload(w)).rejects.toThrow();
  m.path = "accord";
  m.sites[0] = home[1];
  await expect(reload(w)).rejects.toThrow();
});
it("requires consecutive dawns and allows the opposing army to interrupt talks", async () => {
  const w = east();
  claimsReady(w);
  const log: string[] = [];
  const dawn = () => mandateDawn(w, (t) => log.push(t));
  expect(chooseClaim(w, "accord")).toBe(true);
  expect(chooseClaim(w, "force")).toBe(false);
  w.sides[0].wins--;
  dawn();
  expect(w.mandate!.dawns).toBe(0);
  w.sides[0].wins++;
  dawn();
  dawn();
  expect((await reload(w)).mandate!.dawns).toBe(2);
  for (const id of w.mandate!.sites.slice(1)) w.map[id].owner = 1;
  dawn();
  expect(w.mandate!.dawns).toBe(0);
  expect(log.at(-1)).toContain("restart");
  expect(w.winner).toBeUndefined();
});
it.each([0, 1, 2, 3, 4, 5])(
  "plays the accord through the turn engine and sends the sovereign’s letter in realm %i",
  async (i) => {
    vi.spyOn(Math, "random").mockImplementation(randomFor(22 + i));
    const w = east(i);
    claimsReady(w);
    expect(chooseClaim(w, "accord")).toBe(true);
    expect(commandOrders(w, true)[0].turns).toBe(1);
    expect(canRatify(w)).toBe(true);
    for (let day = 1; day <= 3; day++) {
      Array.from(turnSteps(w));
      expect(w.mandate!.dawns).toBe(day);
      if (day !== 3) expect(w.winner).toBeUndefined();
    }
    const copy = await reload(w);
    expect(copy.winner).toBe(0);
    expect(unlocked(copy)).toEqual([0, 1, 2, 3]);
    expect(honours(copy)).toContain("Keeper of the accord");
    expect(honours(copy)).not.toContain("Conqueror");
    expect(victoryScene(copy)[1]).toBe(claims[i].accord);
    expect(rivalScene(copy, 4)[1]).toBe(claims[i].defeat);
    expect(keepsake(copy)).toBe(rivalGifts[i]);
    expect(letterOrigin(rivalGifts[i])).toBe(campaign[i].citadel);
    const j = nextChapter(i),
      next = startWorld(j);
    expect(carryStory(next, copy, campaign[j].team[0])).toBe(true);
    expect((await reload(next)).dynasty?.sender).toBe(campaign[i].enemy);
    const rival = east(j);
    expect(carryStory(rival, copy, rival.sides[0].save.team[0])).toBe(false);
  },
);
it.each([0, 1, 2, 3, 4, 5])(
  "carries siege wounds and royal orders through the last stand in realm %i",
  (i) => {
    const rng = randomFor(313 + i);
    vi.spyOn(Math, "random").mockImplementation(rng);
    const w = east(i);
    claimsReady(w);
    const p = w.sides[0],
      save = p.save;
    for (const v of w.map.filter((v) => production[v.kind]).slice(0, 5))
      v.owner = 0;
    expect(ready(w, 0)).toBe(false);
    expect(chooseClaim(w, "force")).toBe(true);
    expect(chooseClaim(w, "accord")).toBe(false);
    expect(ready(w, 0)).toBe(true);
    expect(siegeWins(w, 1)).toBe(requiredWins(w));
    expect(commandOrders(w, true)[0].turns).toBe(2);
    save.xp.fill(100000);
    save.gear = save.team.flatMap((owner) =>
      [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
        ...makeGear(slot, set, 6, 5, weaponFor(owner)),
        owner,
        plus: 16,
      })),
    );
    w.pending = { type: "gate", attacker: 0, at: home[1] };
    for (const type of ["gate", "last"]) {
      const q = w.pending!;
      expect(q.type).toBe(type);
      if (type === "last") {
        expect(q.breach?.health.length).toBe(4);
        expect(foes(w, q)).toEqual(w.sides[1].save.team);
      }
      const f = makeBattle(w, q, rng);
      expect(
        f.frames.some((frame) => frame.log.includes(claims[i].force)),
      ).toBe(true);
      while (f.turn) f.advance();
      finishBattle(w, f);
    }
    expect(w.winner).toBe(0);
    expect(victoryScene(w)[1]).toBe(claims[i].conquest);
    expect(honours(w)).toContain("Conqueror");
    expect(keepsake(w)).toBe(siegeGifts[i]);
    expect(letterOrigin(siegeGifts[i])).toBe(campaign[i].citadel);
    const book = emptyBook();
    book.games[i] = w;
    const peace = structuredClone(w);
    Object.assign(peace.mandate!, { path: "accord", peace: true, dawns: 3 });
    book.archives = [snapshot(peace, "Peace")];
    expect([...dynasty(book, i).keys()]).toEqual([
      siegeGifts[i],
      rivalGifts[i],
    ]);
  },
);
it("credits allied land, ignores visiting riders and stops counting an expired or defeated ally", async () => {
  const w = startWorld(
    0,
    false,
    true,
    undefined,
    "Charter0",
    4,
    false,
    undefined,
    false,
    { rival: true, ally: 0, trials: [] },
  );
  claimsReady(w);
  chooseClaim(w, "accord");
  const [first, second, third] = w.mandate!.sites;
  w.map[first].owner = w.map[second].owner = 2;
  w.map[third].owner = 3;
  expect(canRatify(w)).toBe(true);
  mandateDawn(w, () => {});
  const copy = await reload(w);
  expect(canRatify(copy)).toBe(true);
  copy.sides[2].court!.fallen = true;
  expect(canRatify(copy)).toBe(false);
  w.sides[2].position = third;
  w.map[second].owner = null;
  expect(canRatify(w)).toBe(false);
  w.map[second].owner = 0;
  expect(canRatify(w)).toBe(true);
  w.council!.pacts["0-2"].expires = w.day;
  mandateDawn(w, () => {});
  expect(canRatify(w)).toBe(false);
  expect(w.mandate!.dawns).toBe(0);
});
