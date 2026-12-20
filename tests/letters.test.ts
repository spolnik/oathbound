import { expect, it } from "vitest";
import {
  makeBattle,
  startWorld,
  settle,
  type World,
  type Challenge,
} from "../src/kingdom/world";
import { production, weekly } from "../src/kingdom/realms";
import { district, grandMap } from "../src/kingdom/grand";
import { episodes, regionName, seatOfStory } from "../src/kingdom/valleys";
import {
  interceptLetter,
  royalPost,
  letters,
  knownLetters,
  takeLetter,
  deliverLetter,
  readyLetter,
  addresses,
  obstruction,
  battleFavour,
  spendFavour,
  type Letter,
} from "../src/kingdom/letters";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { promiseSeat } from "../src/kingdom/crown";
import { fortify } from "../src/kingdom/warfare";

const sample = () => startWorld(0, false, false, undefined, "River", 2, true);
const letter = (id: string) => letters.find((e) => e.id === id)!;
function arrive(w: World, id: number) {
  const pos = w.map[id],
    p = w.sides[0];
  p.position = id;
  if (!p.seen.includes(id)) p.seen.push(id);
  if (production[pos.kind]) pos.owner = 0;
  else pos.next = w.day + 7;
}
function collect(w: World, e: Letter) {
  arrive(w, e.from);
  expect(takeLetter(w, e.id)).toBe(true);
}
function cash(w: World, id: string, choice: 0 | 1) {
  const e = letter(id);
  collect(w, e);
  arrive(w, e.paths[choice].at);
  expect(deliverLetter(w, id, choice)).toBe(true);
}
it("keeps all 24 starts separate, with two distinct local roads per letter, on 100 maps", () => {
  const w = sample();
  expect(letters).toHaveLength(16);
  expect(new Set(letters.map((e) => e.id)).size).toBe(16);
  expect(
    new Set(letters.flatMap((e) => e.paths.map((r) => r.ending))).size,
  ).toBe(32);
  for (let seed = 0; seed < 100; seed++) {
    w.map = grandMap(0, seed ? "Highroad" + seed : "");
    const starts = new Set<number>();
    for (const ep of episodes) {
      starts.add(seatOfStory(w, ep));
      const local = letters.filter((l) => l.district === ep.key);
      expect(local).toHaveLength(2);
      for (const e of local) {
        starts.add(e.from);
        const stops = new Set([e.from, ...e.paths.map((r) => r.at)]);
        expect(stops.size).toBe(3);
        for (const at of stops) {
          const v = w.map[at];
          expect(district(0, v.x, v.z)).toBe(regionName(w, ep));
          expect(production[v.kind] || weekly.includes(v.kind)).toBeTruthy();
        }
        for (const r of e.paths) {
          if (r.needs === "pledge") expect(w.road!.seats).toContain(r.at);
          if (r.needs || r.reward.kind === "fort")
            expect(production[w.map[r.at].kind]).toBeTruthy();
        }
      }
    }
    expect(starts.size).toBe(24);
  }
});
it("hides unscouted letters, preserves Classic and never takes remote orders", () => {
  const w = sample();
  for (const other of [
    startWorld(0),
    startWorld(1, false, false, undefined, "River", 2, true),
  ]) {
    expect(knownLetters(other)).toEqual([]);
    expect(takeLetter(other, "seam")).toBe(false);
  }
  expect(knownLetters(w).some((e) => e.id === "range")).toBe(false);
  expect(takeLetter(w, "range")).toBe(false);
  const e = letter("seam");
  expect(takeLetter(w, e.id)).toBe(false);
  arrive(w, e.from);
  w.pending = { type: "field", at: 19, attacker: 0 };
  expect(takeLetter(w, e.id)).toBe(false);
  delete w.pending;
  w.winner = 1;
  expect(takeLetter(w, e.id)).toBe(false);
  expect(w.letters).toBeUndefined();
});
for (const e of letters)
  for (const choice of [0, 1] as const) {
    it(
      e.title +
        " · honours only ending " +
        (choice + 1) +
        " after travel and reload",
      async () => {
        const w = sample(),
          r = e.paths[choice];
        expect(deliverLetter(w, e.id, choice)).toBe(false);
        collect(w, e);
        expect(addresses(w, e)).toEqual(e.paths.map((p) => p.at));
        expect(takeLetter(w, e.id)).toBe(false);
        expect(deliverLetter(w, e.id, choice)).toBe(false);
        expect(w.sides[0].seen).toEqual(
          expect.arrayContaining(addresses(w, e)),
        );
        const copy = (
          await readBookmark(await encodeBookmark(snapshot(w, "Letter")))
        ).world;
        const p = copy.sides[0],
          s = p.save;
        const stop = copy.map[r.at];
        p.position = r.at;
        if (production[stop.kind]) stop.owner = 1;
        else stop.next = copy.day;
        expect(deliverLetter(copy, e.id, choice)).toBe(false);
        arrive(copy, r.at);
        if (r.needs) {
          expect(obstruction(copy, e, r)).toBeTruthy();
          expect(deliverLetter(copy, e.id, choice)).toBe(false);
          p.wood = p.stone = s.gold = s.ore = s.shards = 1000;
          expect(
            (r.needs === "pledge" ? promiseSeat : fortify)(copy, 0, r.at),
          ).toBe(true);
        }
        expect(readyLetter(copy)).toBe(true);
        const before = {
          wood: p.wood,
          stone: p.stone,
          gold: s.gold,
          gems: s.shards,
          ore: s.ore ?? 0,
          "training XP": s.trainingXp ?? 0,
        };
        expect(deliverLetter(copy, e.id, choice)).toBe(true);
        expect(readyLetter(copy)).toBe(false);
        const a = copy.letters![e.id]!;
        expect(a.choice).toBe(choice);
        expect(addresses(copy, e)).toEqual([]);
        const g = r.reward;
        if (g.kind === "gear")
          expect(s.gear.find((i) => i.id === a.item)).toMatchObject({
            slot: g.slot,
            set: g.set,
            tier: g.tier,
            rank: 3,
            inscription: { key: g.glyph, source: e.title },
          });
        if (g.kind === "stores") {
          const after = {
            wood: p.wood,
            stone: p.stone,
            gold: s.gold,
            gems: s.shards,
            ore: s.ore,
            "training XP": s.trainingXp,
          };
          for (const key of Object.keys(g.goods) as (keyof typeof before)[])
            expect(after[key]).toBe(before[key] + g.goods[key]!);
        }
        if (g.kind === "fort") expect(stop.fortified).toBe(true);
        if (g.kind === "orders") {
          const q = (
            {
              field: { type: "field", at: 74, attacker: 1 },
              last: { type: "last", at: 26, attacker: 0 },
              gate: { type: "gate", at: 26, attacker: 0 },
              lair: { type: "neutral", at: 117, attacker: 0 },
              dungeon: { type: "neutral", at: 54, attacker: 0 },
            } satisfies Record<string, Challenge>
          )[g.battle];
          expect(battleFavour(copy, q)?.e).toBe(e);
          expect(battleFavour(copy, { ...q, replay: true })).toBeUndefined();
          expect(battleFavour(copy, { ...q, underground: 0 })).toBeUndefined();
          for (let i = 0; i < g.charges; i++) spendFavour(copy, q);
          expect(battleFavour(copy, q)).toBeUndefined();
        }
        const restored = (
          await readBookmark(await encodeBookmark(snapshot(copy, "Finished")))
        ).world;
        const original = structuredClone(restored);
        expect(deliverLetter(restored, e.id, choice)).toBe(false);
        expect(takeLetter(restored, e.id)).toBe(false);
        expect(restored).toEqual(original);
        const other = choice === 0 ? 1 : 0;
        arrive(restored, e.paths[other].at);
        expect(deliverLetter(restored, e.id, other)).toBe(false);
      },
    );
  }
it("spends one favour only when battle resolves, and starts with its effects already visible", () => {
  const w = sample();
  cash(w, "doves", 1);
  w.day++;
  cash(w, "stag", 0);
  const q: Challenge = { type: "field", at: 20, attacker: 1 };
  w.pending = q;
  expect(battleFavour(w, q)?.e.id).toBe("doves");
  const fight = makeBattle(w, q, () => 0.4);
  const first = fight.frames[fight.openingStep];
  for (const row of first.statuses.slice(0, 4))
    expect(row.map((s) => s.kind)).toEqual(
      expect.arrayContaining(["focus", "haste"]),
    );
  expect(w.letters!.doves?.used).toBeUndefined();
  while (fight.turn) fight.advance();
  settle(w, fight);
  settle(w, fight);
  expect(w.letters!.doves?.used).toBe(1);
  expect(w.letters!.stag?.used).toBeUndefined();
  spendFavour(w, q);
  expect(battleFavour(w, q)?.e.id).toBe("stag");
});
it("applies a dragon favour on the road and skips remote gear hunts", () => {
  const w = sample();
  cash(w, "egg", 1);
  const q: Challenge = { type: "neutral", at: 39, attacker: 0 };
  const replay = { ...q, replay: true };
  w.pending = replay;
  const f = makeBattle(w, replay, () => 0.4);
  while (f.turn) f.advance();
  settle(w, f);
  expect(w.letters!.egg?.used).toBeUndefined();
  expect(battleFavour(w, q)?.e.id).toBe("egg");
  expect(battleFavour(w, { ...q, attacker: 1 })).toBeUndefined();
  expect(battleFavour(w, { ...q, at: 54 })).toBeUndefined();
});

it("remembers a choice from the opening only for the matching ending", () => {
  const w = sample();
  collect(w, letter("loaf"));
  arrive(w, 105);
  w.map[105].fortified = true;
  const previous = w.sides[0].save.shards;
  w.opening!.purse = "delivered";
  const other = structuredClone(w);
  expect(deliverLetter(w, "loaf", 0)).toBe(true);
  expect(w.letters?.loaf?.memory).toContain("ferrymen");
  expect(w.sides[0].save.shards).toBe(previous + 110);
  arrive(other, 107);
  expect(deliverLetter(other, "loaf", 1)).toBe(true);
  expect(other.letters?.loaf?.memory).toBeUndefined();
  expect(other.sides[0].save.shards).toBe(previous);
});
it("resolves simultaneous favours in delivery order even if picked up in reverse", () => {
  const w = sample();
  collect(w, letter("stag"));
  collect(w, letter("doves"));
  arrive(w, 67);
  expect(deliverLetter(w, "doves", 1)).toBe(true);
  arrive(w, 74);
  expect(deliverLetter(w, "stag", 0)).toBe(true);
  const loaded = JSON.parse(JSON.stringify(w));
  expect(
    battleFavour(loaded, { attacker: 0, type: "field", at: 50 })?.e.id,
  ).toBe("doves");
});
it("pays the fort rebate once and rejects a repeated delivery", () => {
  const w = sample();
  collect(w, letter("seam"));
  arrive(w, 87);
  w.map[87].fortified = true;
  const money = w.sides[0].save.gold;
  expect(deliverLetter(w, "seam", 1)).toBe(true);
  expect(deliverLetter(w, "seam", 1)).toBe(false);
  expect(w.sides[0].save.gold).toBe(money + 180);
});

it("allows only one royal intercept per week across occupations, pledges and reloads", async () => {
  const w = sample(),
    s = w.sides[0];
  expect(royalPost(w)).toBeUndefined();
  expect(interceptLetter(w, "hart")).toBe(false);
  w.map[100].owner = 0;
  s.save.shards = 500;
  expect(promiseSeat(w, 0, 100)).toBe(true);
  expect(royalPost(w)).toBeUndefined();
  w.day = 7;
  w.map[84].owner = 0;
  expect(royalPost(w)?.available).toHaveLength(3);
  expect(interceptLetter(w, "egg")).toBe(false);
  expect(interceptLetter(w, "hart")).toBe(true);
  expect(royalPost(w)?.next).toBe(8);
  expect(w.letters?.hart?.choice).toBeUndefined();
  expect(deliverLetter(w, "hart", 1)).toBe(false);
  w.map[84].owner = 1;
  expect(royalPost(w)).toBeUndefined();
  arrive(w, 15);
  expect(promiseSeat(w, 0, 15)).toBe(true);
  const loaded = (
    await readBookmark(await encodeBookmark(snapshot(w, "Dispatches")))
  ).world;
  expect(interceptLetter(loaded, "range")).toBe(false);
  collect(loaded, letter("pie"));
  loaded.day = 8;
  expect(interceptLetter(loaded, "hart")).toBe(false);
  expect(interceptLetter(loaded, "range")).toBe(true);
  expect(royalPost(loaded)).toBeUndefined();
  arrive(loaded, 64);
  expect(deliverLetter(loaded, "hart", 1)).toBe(true);
});

it("rejects an invalid route before opening an imported chronicle", async () => {
  const w = sample();
  w.letters = { seam: { taken: 2, choice: 4 as 0 } };
  const file = await encodeBookmark(snapshot(w, "Broken route"));
  await expect(readBookmark(file)).rejects.toThrow("intact");
});
