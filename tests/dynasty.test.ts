import { it, expect } from "vitest";
import {
  carryStory,
  dynasty,
  gifts,
  rivalGifts,
  siegeGifts,
  keepsake,
  nextChapter,
  type Gift,
} from "../src/kingdom/dynasty";
import { emptyBook, startWorld, recordWin } from "../src/kingdom/world";
import { campaign } from "../src/kingdom/realms";
import {
  encodeBookmark,
  readBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { remember } from "../src/kingdom/CampaignMap";
import { victoryScene } from "../src/kingdom/Story";

const grand = (i: number) =>
  startWorld(i, false, false, undefined, "River", 2, true);
const routes: [number, Gift, string?, ("freeTowns" | "wardens")?][] = [
  [0, "chair", "Conquest"],
  [0, "stools", "Coronation"],
  [0, "seals", "Surrender", "wardens"],
  [0, "ferrymen", "Surrender", "freeTowns"],
  [0, "bread", "Surrender"],
  [1, "verse"],
  [1, "bronze", "Silence"],
  [1, "lamps", "Coalition"],
  [2, "shelter"],
  [2, "lantern", "Exodus"],
  [2, "list", "Thaw"],
  [3, "blossom"],
  [3, "bench", "Concord"],
  [3, "paving", "Conquest"],
  [4, "rain"],
  [4, "rest", "Strike"],
  [4, "bell", "Breach"],
  [5, "feast"],
  [5, "chorus", "Chorus"],
  [5, "ash", "Ashes"],
];
it("links each outcome to a letter, commander and reply without importing power", () => {
  expect(
    new Set([...rivalGifts, ...siegeGifts, ...routes.map((r) => r[1])]),
  ).toEqual(new Set(Object.keys(gifts)));
  for (const [chapter, key, result, treaty] of routes) {
    const from = result ? grand(chapter) : startWorld(chapter);
    if (result)
      Object.assign(
        (from.road ??
          from.bells ??
          from.winter ??
          from.emerald ??
          from.karth ??
          from.cinder)!,
        { ending: result },
      );
    if (treaty) from.road!.terms = treaty;
    from.winner = 0;
    from.sides[0].save.gold = 99999;
    from.sides[0].save.xp.fill(100000);
    from.sides[0].save.roster.push(17);
    expect(keepsake(from)).toBe(key);
    expect(victoryScene(from)[1].length).toBeGreaterThan(30);
    expect(gifts[key][0]).toBe(chapter);
    expect(gifts[key][2].length).toBeGreaterThan(50);
    expect(gifts[key][3].length).toBeGreaterThan(50);
    const target = nextChapter(chapter);
    const before = grand(target);
    const prior = structuredClone(from);
    for (const id of campaign[target].team) {
      const fresh = structuredClone(before);
      expect(carryStory(fresh, from, id)).toBe(true);
      expect(fresh.dynasty).toEqual({
        gift: key,
        sender: from.sides[0].save.team[0],
        captain: id,
      });
      expect(fresh.sides[0].save.team[0]).toBe(id);
      expect(new Set(fresh.sides[0].save.team)).toEqual(
        new Set(before.sides[0].save.team),
      );
      expect(carryStory(fresh, from, id)).toBe(false);
      fresh.sides[0].save.team = before.sides[0].save.team;
      delete fresh.dynasty;
      fresh.log.shift();
      expect(fresh).toEqual(before);
    }
    expect(from).toEqual(prior);
  }
});
it("reads older victories in place, keeps both treaties and skips unfinished peace talks", () => {
  let book = emptyBook();
  const w = grand(0);
  w.winner = 0;
  w.road!.ending = "Surrender";
  w.road!.terms = "unsigned";
  expect(keepsake(w)).toBeUndefined();
  for (const terms of ["wardens", "freeTowns", "freeTowns"] as const) {
    const won = structuredClone(w);
    won.road!.terms = terms;
    recordWin(book, won);
    book = remember(book, won, true);
  }
  book = remember(book, grand(0), true);
  const old = structuredClone(book);
  expect([...dynasty(book, 0).keys()]).toEqual(["ferrymen", "seals"]);
  expect(book).toEqual(old);
  expect(book.records[0].wins).toBe(3);
  const oath = book.archives![0].world;
  expect(carryStory(grand(2), oath, 0)).toBe(false);
  expect(carryStory(grand(1), oath, 17)).toBe(false);
  const dayTwo = grand(1);
  dayTwo.day++;
  expect(carryStory(dayTwo, oath, 9)).toBe(false);
  oath.winner = 1;
  expect(carryStory(grand(1), oath, 9)).toBe(false);
});
it("round-trips an Emberfen callback to Ironhold and rejects mismatched imports", async () => {
  const from = grand(5),
    w = grand(0);
  from.winner = 0;
  from.cinder!.ending = "Chorus";
  expect(carryStory(w, from, 1)).toBe(true);
  const load = async () =>
    readBookmark(await encodeBookmark(snapshot(w, "Letter")));
  expect((await load()).world.dynasty).toEqual(w.dynasty);
  w.dynasty!.gift = "lantern";
  await expect(load()).rejects.toThrow();
  w.dynasty!.gift = "ash";
  w.dynasty!.captain = 42;
  await expect(load()).rejects.toThrow();
  w.dynasty!.captain = 1;
  w.dynasty!.sender = -2;
  await expect(load()).rejects.toThrow();
  delete w.dynasty;
  expect((await load()).world.dynasty).toBeUndefined();
});
