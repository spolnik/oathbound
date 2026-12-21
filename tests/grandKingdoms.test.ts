import { test, expect } from "vitest";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import {
  barred,
  landmarks,
  borderRoads,
  validWar,
  reputation,
  credit,
  updateBorders,
} from "../src/kingdom/renown";
import { banners, lostBanner } from "../src/kingdom/lostBanners";
import { boardFor, randomFor } from "../src/kingdom/land";
import {
  startWorld,
  makeBattle,
  foes,
  settle,
  battleTitle,
  ready,
  type World,
} from "../src/kingdom/world";
import { xpAtLevel, gearName } from "../src/game";
import {
  readBookmark,
  encodeBookmark,
  snapshot,
} from "../src/kingdom/archives";
import { proclaim } from "../src/kingdom/crown";
import { frontierDawn } from "../src/kingdom/epic";
import { enterTrial } from "../src/kingdom/trials";

async function resume(w: World) {
  return (await readBookmark(await encodeBookmark(snapshot(w, "Review"))))
    .world;
}
for (const size of ["grand", "epic"] as const) {
  test.each([0, 1, 2, 3, 4, 5])(
    "%i · " +
      size +
      " retains two crowns, independent courts, nine venues and scaled passes",
    async (chapter) => {
      const w = newCampaign(chapter, size, false, "Mariner");
      const b = boardFor(w);
      expect(w.map).toHaveLength(size === "grand" ? 135 : 247);
      expect(w.sides).toHaveLength(size === "grand" ? 4 : 6);
      expect(w.sides.slice(2).every((p) => !!p.court)).toBe(true);
      expect(w.banners).toHaveLength(6);
      expect(new Set(w.banners!.map((x) => x.banner)).size).toBe(6);
      const full = new Uint8Array(b.ids.length).fill(1);
      for (const side of [0, 1] as const) {
        const record = w.renown![side];
        const sites = landmarks(side);
        for (const at of sites.slice(0, 3))
          expect(barred(w, side, at)).toBe(false);
        expect(barred(w, side, side ? 18 : 26)).toBe(true);
        const roads = borderRoads(w, side, b, full);
        for (const [j, at] of b.points.entries())
          expect(roads[at] === 0).toBe(barred(w, side, j));
        for (let j = 0; j < 25; j++)
          credit(w, side, "quest", "test" + j, "test");
        expect(record.opened).toHaveLength(2);
        expect(ready(w, side)).toBe(false);
        Object.assign(record, {
          floor: 30,
          best: 25,
          rank: 25,
          works: [0],
          chapters: [12, 12, 12, 0, 0],
        });
        w.sides[side].castleTier = 2;
        updateBorders(w, side);
        expect(record.opened).toHaveLength(5);
        expect(barred(w, side, side ? 18 : 26)).toBe(false);
      }
      w.renown![0].discovered.push(0);
      expect(enterTrial(w, 0, 0)).toBe(true);
      const reread = await resume(w);
      expect(reread.pending?.trial).toEqual(w.pending?.trial);
      expect(reread.banners).toEqual(w.banners);
      expect(reread.council).toEqual(w.council);
    },
  );
}
test("a legendary champion and the first claimant's weapon persist through battle and reload", async () => {
  const w = newCampaign(0, "grand", false, "Saltwind");
  const again = newCampaign(0, "grand", false, "Saltwind");
  expect(again.banners).toEqual(w.banners);
  expect(newCampaign(0, "grand", false, "Starling").banners).not.toEqual(
    w.banners,
  );
  for (const secret of w.banners!) {
    const [id, title, weapon] = banners[secret.banner];
    const s = w.map[secret.at].x < 7 ? 0 : 1;
    const lord = w.sides[s];
    const team = lord.save;
    for (const id of team.team) team.xp[id] = xpAtLevel(team, 50);
    w.pending = { type: "neutral", attacker: s, at: secret.at };
    expect(battleTitle(w, w.pending)).toContain(title);
    expect(foes(w, w.pending)).toContain(id);
    const before = reputation(w.renown![s]);
    const battle = makeBattle(w, w.pending, randomFor(33));
    while (battle.turn) battle.advance();
    const drop = settle(w, battle);
    expect(battle.won, title).toBe(true);
    const item = team.gear.find((g) => g.id === drop!.item);
    expect(item?.rank).toBe(4);
    expect(gearName(item!)).toBe(weapon);
    expect(secret.claimed).toBe(s);
    expect(reputation(w.renown![s]) - before).toBeGreaterThanOrEqual(150);
    expect(lostBanner(w, secret.at)).toBeUndefined();
    expect(settle(w, battle)).toBeUndefined();
  }
  const restored = await resume(w);
  expect(restored.banners).toEqual(w.banners);
  restored.banners![1].at = restored.banners![0].at;
  expect(validWar(restored)).toBe(false);
});
test("holding frontier keeps or buying votes cannot end a combined war before Royal Dominion", () => {
  const w = newCampaign(0, "epic", false, "Iron");
  const seats = w.road!.seats.slice(0, 3);
  w.road!.pledges[0] = seats;
  for (const at of [...w.marches!.sites, ...seats]) w.map[at].owner = 0;
  expect(proclaim(w, 0)).toBe(false);
  for (let i = 0; i < 3; i++) frontierDawn(w, () => {});
  expect(w.winner).toBeUndefined();
  w.renown![0].opened = [1, 2, 3, 4, 5];
  for (let i = 0; i < 3; i++) frontierDawn(w, () => {});
  expect(w.winner).toBe(0);
  expect(
    startWorld(1, false, false, undefined, "", 2, true).renown,
  ).toBeUndefined();
  expect(newCampaign(1, "classic", false).grand).toBeUndefined();
  expect(newCampaign(1, "renown", false).map).toHaveLength(45);
});
