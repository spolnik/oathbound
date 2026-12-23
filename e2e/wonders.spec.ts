import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld, siegeWins } from "../src/kingdom/world";
import {
  frontierEstate,
  courtBid,
  contestWonder,
  wonderOf,
  raiseWonder,
  wonderPlan,
} from "../src/kingdom/wonders";
import { charterWar } from "../src/kingdom/renown";
import { injure } from "../src/kingdom/injuries";
import { production } from "../src/kingdom/realms";

function lateWar(side: 0 | 1 = 0, grand = false, courts = false) {
  const book = emptyBook(),
    w = startWorld(
      0,
      false,
      false,
      "hobgoblin",
      grand ? "Fairwater" : "",
      courts ? 4 : 2,
      grand,
    ),
    p = w.sides[side];
  if (courts) {
    charterWar(w);
    for (const r of w.renown!) {
      r.opened = [1, 6, 15, 23, 32];
      r.announced = 5;
    }
    w.council!.pacts["0-2"] = { status: "War", since: 21 };
  }
  p.castleTier = 3;
  p.built = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  p.society!.charge = 16;
  p.society!.tradition = { path: "martial", rank: 2 };
  p.save.gold = 1380;
  p.wins = siegeWins(w, side);
  p.seen = w.map.map((_, i) => i);
  w.map.forEach((v, i) => {
    if (production[v.kind] && v.owner === null) v.owner = side;
    if (v.kind === "V") p.seals.push(i);
  });
  if (grand) {
    w.day = 36;
    for (const v of w.map) if (v.kind !== "C") v.next = 100;
  }
  const at = grand
    ? wonderPlan(w, side).plots[0]
    : w.map.findIndex((_, i) => frontierEstate(w, i));
  book.games[0] = w;
  return { book, w, at };
}
const click = (page: Page, name: string | RegExp) =>
  page
    .getByRole("button", { name, exact: typeof name === "string" })
    .first()
    .click({ timeout: 9500 });
for (const width of [1366, 390])
  test(
    "Commission a river wonder, locate its works and reload at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      const { book, w, at } = lateWar();
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      await click(page, "Kingdoms");
      await click(page, "Resume · Day 1");
      await click(page, /Raise the Crimson Citadel/);
      const panel = page.locator(".wonderPanel");
      await expect(panel).toContainText("Crimson Citadel");
      await panel.scrollIntoViewIfNeeded();
      await page.waitForTimeout(370);
      await page.screenshot({
        path: ".cache/wonder" + width + ".jpg",
        quality: 95,
      });
      expect(
        await page
          .locator(".civic")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await click(page, /Raise ·/);
      await panel.getByRole("button", { name: "Cancel" }).click();
      await expect(page.locator(".wonderClock")).toHaveCount(0);
      await click(page, /Raise ·/);
      await click(page, /Confirm · 1,000/);
      await expect(page.locator(".wonderClock")).toContainText("7d left");
      await panel
        .getByRole("button", { name: "Defend " + w.map[at].name })
        .click();
      await expect(page.locator(".wonderMark")).toContainText("7d");
      if (width > 400) {
        await click(page, "Explore in 3D");
        await expect(page.locator("[data-wonder=true]")).toContainText(
          "Wonder · 7d",
          { timeout: 15500 },
        );
      }
      await page.reload();
      await click(page, "Kingdoms");
      await click(page, "Resume · Day 1");
      await expect(page.locator(".wonderClock")).toContainText(w.map[at].name);
      await click(page, "Realm");
      await expect(page.locator(".tradition")).toContainText("4 glory");
      expect(errors).toEqual([]);
    },
  );
for (const side of [0, 1] as const)
  test(
    "Daybreak ends the war for the wonder builder " + side,
    async ({ page }) => {
      test.setTimeout(41000);
      const { book, w, at } = lateWar(side);
      expect(raiseWonder(w, side, at)).toBe(true);
      w.day = w.wonder!.dawn - 1;
      w.sides[1].position = side ? at : 26;
      w.sides[1].moves = 0;
      await seedWorld(page, book);
      await click(page, "Kingdoms");
      await click(page, "Resume · Day " + w.day);
      const clock = page.locator(".wonderClock");
      await expect(clock).toContainText(side ? "Capture" : "Defend");
      await expect(clock).toContainText("1d left");
      await click(page, "End turn");
      await expect(page.locator(".warEnd")).toContainText(
        side ? "Kingdom lost" : "Kingdom won",
        { timeout: 15000 },
      );
      await expect(page.locator(".warEnd")).toContainText(w.map[at].name);
      await page.screenshot({
        path: ".cache/wonderFinish" + side + ".jpg",
        quality: 93,
      });
      const shelf = page.locator(".storyShelf");
      await shelf
        .getByRole("button", {
          name: side ? /Grand Cathedral/ : /Crimson Citadel/,
        })
        .click();
      await expect(
        page.getByRole("button", { name: "Pause narration" }),
      ).toBeVisible();
      await click(page, "Continue");
      await expect(page.getByRole("dialog")).toContainText(
        side ? "father’s bell" : "third lance",
      );
      await expect(
        page.getByRole("button", { name: "Pause narration" }),
      ).toBeVisible();
    },
  );

for (const house of [
  "human",
  "hobgoblin",
  "elf",
  "dwarf",
  "elemental",
  "goblin",
  "undead",
] as const)
  test("Inspect the 3D wonder of " + house, async ({ page }) => {
    test.setTimeout(52000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const { book, w, at } = lateWar();
    w.sides[0].society!.house = house;
    expect(raiseWonder(w, 0, at)).toBe(true);
    w.day = 7;
    await page.setViewportSize({ width: 1366, height: 818 });
    await seedWorld(page, book);
    await click(page, "Kingdoms");
    await click(page, "Resume · Day 7");
    await click(page, "Explore in 3D");
    await expect(page.locator("canvas[data-valley=ready]")).toHaveCount(1, {
      timeout: 16500,
    });
    await page.locator(".wonderClock").click();
    await click(page, "Inspect wonder");
    await page.waitForTimeout(730);
    await page
      .locator(".valleyWindow")
      .screenshot({ path: ".cache/monument-" + house + ".jpg", quality: 95 });
    await expect(page.locator("[data-wonder=true]")).toBeVisible();
    expect(errors).toEqual([]);
  });

test("The preview cycles through the seven builds and plays both pages without a campaign", async ({
  page,
}) => {
  test.setTimeout(52000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setViewportSize({ width: 1366, height: 818 });
  await page.goto("/scripts/wonders.html");
  const ready = page.locator("canvas[data-valley=ready]");
  await expect(ready).toHaveCount(1, { timeout: 16000 });
  await page.waitForTimeout(720);
  await page.screenshot({ path: ".cache/wonderTour.jpg", quality: 96 });
  await page.locator("#construction").fill("3");
  await click(page, /World Tree/);
  await page.locator("#map").selectOption("3");
  await page.waitForTimeout(710);
  await page.screenshot({ path: ".cache/wonderTour3.jpg", quality: 96 });
  await click(page, "Hear the ending");
  await expect(page.getByRole("dialog")).toContainText("Both forests");
  await expect(
    page.getByRole("button", { name: "Pause narration" }),
  ).toBeVisible();
  await click(page, "Continue");
  await expect(page.getByRole("dialog")).toContainText("the far bank");
  await expect(
    page.getByRole("button", { name: "Pause narration" }),
  ).toBeVisible();
  await click(page, "Close scene");
  await page.setViewportSize({ width: 390, height: 844 });
  for (const name of [
    "Grand Cathedral",
    "Necropolis",
    "Eternal Forge",
    "Storm Spire",
    "Mechanical Colossus",
    "Crimson Citadel",
  ]) {
    await click(page, new RegExp(name));
    await page.waitForTimeout(280);
  }
  await page.locator("#construction").fill("6");
  await page.waitForTimeout(750);
  await page.screenshot({ path: ".cache/wonderTour390.jpg", quality: 96 });
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});

test("Every wonder ending has decodable local narration and the right speaker across all six campaigns", async ({
  page,
}) => {
  test.setTimeout(52000);
  await page.goto("/");
  const counts = await page.evaluate(async () => {
    const load = (path: string) =>
      import(/* @vite-ignore */ "/src/kingdom/" + path);
    const { endingScript, sceneSpeaker } = await load("Story.tsx");
    const { recording } = await load("reading.ts");
    const { banners } = await load("economy.ts");
    const tracks = new Set<string>();
    for (let chapter = 0; chapter < 6; chapter++)
      for (const house of banners)
        for (const side of [0, 1]) {
          const seat = { society: { house } },
            w = {
              chapter,
              sides: [seat, seat],
              wonder: { side, complete: true },
            };
          const [, text, quote] = endingScript(w, 3 + side);
          tracks.add(recording(text));
          tracks.add(recording(quote));
          tracks.add(recording(quote, sceneSpeaker(w, 3 + side)));
        }
    const clips = [...tracks],
      ctx = new AudioContext();
    try {
      for (let at = 0; at < clips.length; at += 6)
        await Promise.all(
          clips.slice(at, at + 6).map(async (url) => {
            const response = await fetch(url);
            if (!response.ok) throw Error(url + " missing");
            const audio = await ctx.decodeAudioData(
              await response.arrayBuffer(),
            );
            if (
              audio.duration < 1 ||
              !audio.getChannelData(0).some((sample) => Math.abs(sample) > 0.02)
            )
              throw Error(url + " silent");
          }),
        );
    } finally {
      await ctx.close();
    }
    return clips.length;
  });
  expect(counts).toBe(91);
});

test("Visiting the wonder preview from a saved map leaves the campaign unchanged", async ({
  page,
}) => {
  const { book } = lateWar();
  await seedWorld(page, book);
  await click(page, "Kingdoms");
  await click(page, "Resume · Day 1");
  await expect(page.locator(".warOrders")).toBeVisible();
  const saved = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open("oathbound");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const read = db
        .transaction("game")
        .objectStore("game")
        .get("kingdoms-v2");
      const val = await new Promise<string>((resolve, reject) => {
        read.onsuccess = () => resolve(JSON.stringify(read.result.data));
        read.onerror = () => reject(read.error);
      });
      db.close();
      return val;
    });
  const initial = await saved();
  expect(initial.length).toBeGreaterThan(100);
  await page.goto("/scripts/wonders.html");
  await click(page, /Eternal Forge/);
  await page.locator("#construction").fill("2");
  await expect(page.locator("canvas[data-valley=ready]")).toHaveCount(1, {
    timeout: 15000,
  });
  await click(page, "Hear the ending");
  await click(page, "Skip story");
  expect(await saved()).toEqual(initial);
  await page.goto("/");
  await click(page, "Kingdoms");
  await click(page, "Resume · Day 1");
  await expect(page.locator(".wonderClock")).toContainText(
    "Raise the Crimson Citadel",
  );
});

for (const cut of [false, true])
  test(
    "Grand wonder · " +
      (cut ? "blocked freight" : "supply road and victory bid"),
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      const { w, book, at } = lateWar(0, true, !cut);
      if (cut) {
        await page.setViewportSize({ width: 390, height: 844 });
        expect(raiseWonder(w, 0, at)).toBe(true);
        for (const id of w.map[at].links) w.map[id].owner = 1;
      }
      await seedWorld(page, book);
      await click(page, "Kingdoms");
      await click(page, "Resume · Day 36");
      const panel = page.locator(".wonderPanel");
      if (cut) {
        await expect(page.locator(".wonderClock")).toContainText("Road cut");
        await click(page, "Realm");
        await expect(panel).toContainText("Construction stalled");
        await expect(panel).toContainText("Supply road cut");
      } else {
        await click(page, /Raise the Crimson Citadel/);
        await expect(panel).toContainText("Supply road open");
        await expect(panel).toContainText("Hostile courts");
        await click(page, /Raise ·/);
        await click(page, /Confirm · 1,000/);
        await expect(panel).toContainText("You win on day 43");
        await expect(
          panel.locator(".wonderRoute button").first(),
        ).toBeVisible();
      }
      await panel.scrollIntoViewIfNeeded();
      await page.waitForTimeout(380);
      await page.screenshot({
        path: ".cache/river" + (cut ? "Cut" : "Works") + ".jpg",
        quality: 94,
      });
      expect(
        await page
          .locator(".civic")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await panel
        .getByRole("button", { name: "Defend " + w.map[at].name })
        .click();
      await expect(page.locator(".wonderMark")).toContainText(
        cut ? "Road cut" : "7d",
      );
      await click(page, "Explore in 3D");
      await expect(page.locator("[data-wonder=true]")).toContainText(
        cut ? "Road cut" : "Wonder · 7d",
        { timeout: 17000 },
      );
      expect(errors).toEqual([]);
    },
  );

for (const width of [1366, 390])
  test(
    "Independent court announces and wins the river at " + width,
    async ({ page }) => {
      test.setTimeout(52000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      const { book, w } = lateWar(0, true, true);
      w.day = 57;
      w.patrols = [];
      const court = w.sides[2];
      for (const v of w.map)
        if (v.owner === 0 && production[v.kind]) v.owner = 2;
      court.wins = 12;
      court.save.gold = 3180;
      expect(courtBid(w, 2)).toBe(true);
      const at = w.wonder!.at;
      court.position = at;
      w.day = w.wonder!.dawn - 1;
      w.sides[1].moves = 0;
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      await click(page, "Kingdoms");
      await click(page, "Resume · Day " + w.day);
      await expect(page.locator(".wonderClock")).toContainText("1d left");
      await click(page, /Diplomacy · 4/);
      const claim = page.locator(".courtClaim");
      await expect(claim).toContainText(w.map[at].name);
      await expect(claim).toContainText("Fortified · +18% defender health");
      await claim.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: ".cache/courtClaim" + width + ".jpg",
        quality: 94,
      });
      await claim.click();
      await expect(page.locator(".wonderMark")).toContainText("1d");
      await click(page, "Realm");
      await expect(page.locator(".wonderPanel")).toContainText(
        court.court!.name,
      );
      await page.reload();
      await click(page, "Kingdoms");
      await click(page, "Resume · Day " + w.day);
      await click(page, "End turn");
      const end = page.locator(".warEnd");
      await expect(end).toContainText("Kingdom lost", { timeout: 15000 });
      await expect(end).toContainText(court.court!.name);
      await expect(end).toContainText(wonderOf(w, 2)[0]);
      await expect(end).not.toContainText("won the frontier");
      expect(errors).toEqual([]);
    },
  );

for (const width of [1366, 390])
  test(
    "Inspect a court's retreat and locate its fallen works at " + width,
    async ({ page }) => {
      const { book, w } = lateWar(0, true, true);
      w.day = 57;
      w.patrols = [];
      const court = w.sides[2];
      for (const v of w.map)
        if (v.owner === 0 && production[v.kind]) v.owner = 2;
      court.wins = 12;
      court.save.gold = 6180;
      expect(courtBid(w, 2)).toBe(true);
      const at = w.wonder!.at;
      w.map[at].owner = 0;
      w.day++;
      delete w.map[at].fortified;
      contestWonder(w);
      injure(court, court.save.team[0], w.day, true, false);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      await seedWorld(page, book);
      await click(page, "Kingdoms");
      await click(page, "Resume · Day 58");
      await click(page, /Diplomacy · 4/);
      const loss = page.locator(".courtLoss");
      await expect(loss).toContainText(w.map[at].name);
      await expect(loss).toContainText("day 72");
      const terms = page.locator(".keepTerms").filter({ has: loss });
      await expect(terms).toContainText("Regrouping");
      await expect(terms).toContainText(
        "day " + court.hurt[court.save.team[0]],
      );
      await loss.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(330);
      await page.screenshot({
        path: ".cache/riverRetreat" + width + ".jpg",
        quality: 94,
      });
      expect(
        await terms.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await loss.click();
      await expect(page.locator(".diplomacy")).toHaveCount(0);
      expect(errors).toEqual([]);
    },
  );
