import { test, expect } from "@playwright/test";
import { xpAtLevel } from "../src/game";
import { playOut } from "./battle";
test("Wars of Renown · walk to a landmark, fight with the campaign team and resume", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(10000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await page.goto("/");
  await click("Kingdoms");
  await page.getByLabel("Campaign size").selectOption("renown");
  await click("Begin campaign");
  await click("Skip story");
  await expect(page.locator(".rnEntry")).toContainText("0 / 500");
  await click(/Reputation ·/);
  const modal = page.getByRole("dialog", { name: "Wars of Renown" });
  await expect(modal).toContainText("Royal Dominion");
  await modal.getByRole("button", { name: /Spiral Tower/ }).click();
  await click(/Find on map/);
  await click("Capture Village");
  await expect(page.locator(".rnEntry")).toContainText("30 / 500");
  if (await page.getByRole("dialog", { name: "Campaign story" }).isVisible())
    await click("Skip story");
  await click(/Spiral Tower · Enter/);
  await expect(modal).toContainText("Floor 1");
  await click(/Battle plan · Tide rune/);
  const plan = page.getByRole("dialog", { name: "Battle plan" });
  await expect(plan).toContainText("B4");
  await plan.getByRole("button", { name: /Rowan/ }).click();
  await expect(plan.locator("[data-reachable]").first()).toBeVisible();
  await page.screenshot({
    path: ".cache/renown-tower.jpg",
    animations: "disabled",
  });
  await click("Save battle plan");
  await click("Fight");
  await expect(page.locator(".runeOrder")).toContainText("B4");
  await expect(page.locator(".arena")).toBeVisible();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Victory");
  await click("Return to map");
  await expect(page.locator(".rnEntry")).toContainText("40 / 500");
  await page.reload();
  await click(/^Continue ·/);
  await click(/Reputation ·/);
  await modal.getByRole("button", { name: /Spiral Tower/ }).click();
  await expect(modal).toContainText("Floor 2");
  await expect(modal).toContainText("Company committed until dawn");
  await click("Close");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 2");
  expect(errors).toEqual([]);
});
import type { Page } from "@playwright/test";
import { emptyBook, startWorld } from "../src/kingdom/world";
import { charterWar } from "../src/kingdom/renown";
async function seedWorld(page: Page, book: ReturnType<typeof emptyBook>) {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Kingdoms", exact: true }),
  ).toBeVisible();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "kingdoms-v2");
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, book);
}

test("Discoveries, rival records, arena lineup, Underkeep and narrated events fit on small screens", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(9000);
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const w = charterWar(startWorld(1)),
    book = emptyBook(),
    r = w.renown![0];
  r.discovered = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  r.chapters[0] = 4;
  r.floor = 9;
  r.best = r.rank = 75;
  r.amber = 6;
  r.cave = 3;
  r.opened.push(1);
  book.games[1] = w;
  book.last = 1;
  await seedWorld(page, book);
  await page.reload();
  const click = async (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).click();
  await click(/^Continue ·/);
  const modal = page.locator(".rnDialog");
  await expect(modal).toContainText("Borderlands");
  await expect(modal.locator("canvas[data-ready]")).toBeVisible({
    timeout: 15000,
  });
  if (process.env.REVIEW) {
    await page.waitForTimeout(4300);
    await page.screenshot({ path: ".cache/rn-gate.jpg" });
  }
  await click("Ride onward");
  await click(/Reputation ·/);
  const show = async (i: number) =>
    modal.locator(".rnRail button").nth(i).click();
  await show(1);
  await expect(modal).toContainText("Latest intelligence");
  await show(2);
  await expect(modal).toContainText("Floor 10");
  await show(4);
  await expect(modal).toContainText("The Gravedigger’s Tax");
  await expect(modal).toContainText("Grave Penny");
  await expect(modal).toContainText("Pay in silver");
  await click(/Open the graves/);
  await expect(modal).toContainText("Your party · Attack up");
  if (process.env.REVIEW) {
    await page.waitForTimeout(1000);
    await page.screenshot({ path: ".cache/realm-first.jpg" });
  }
  await expect(modal.getByRole("button", { name: "Fight" })).toBeEnabled();
  await show(9);
  await click(/5 ◆ Hearthhold/);
  await expect(modal).toContainText("✓ Hearthhold");
  await page.setViewportSize({ width: 390, height: 820 });
  for (let i = 0; i < 11; i++) {
    await show(i);
    expect(
      await page
        .locator(".rnPage")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThan(3);
  }
  await page.setViewportSize({ width: 1440, height: 910 });
  await show(3);
  if (process.env.REVIEW) await page.screenshot({ path: ".cache/rn-rank.jpg" });
  await expect(modal).toContainText("Tournament");
  await click("Tournament");
  await expect(modal).toContainText("Weekly tournament");
  await click("Fight");
  await expect(page.locator("canvas[data-arena=crown-arena]")).toBeVisible({
    timeout: 20000,
  });
  if (process.env.REVIEW)
    await page.screenshot({ path: ".cache/rn-arena.jpg" });
  await playOut(page);
  await click("Return to map");
  expect(errors).toEqual([]);
});

test("Starfall · a boss fight grants a named heirloom that survives reloading", async ({
  page,
}) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const w = charterWar(startWorld(3)),
    book = emptyBook(),
    r = w.renown![0],
    save = w.sides[0].save;
  for (const id of save.team) save.xp[id] = xpAtLevel(save, 30);
  r.discovered = [2, 3, 4, 5, 6];
  r.chapters[2] = 11;
  r.choices[2] = 0;
  book.games[3] = w;
  book.last = 3;
  await seedWorld(page, book);
  await page.reload();
  const click = (name: RegExp) => page.getByRole("button", { name }).click();
  await click(/^Continue ·/);
  await click(/Reputation ·/);
  await page
    .locator(".rnRail")
    .getByRole("button", { name: /The Glass Apiary/ })
    .click();
  const modal = page.locator(".rnDialog");
  await expect(modal).toContainText("Final boss · Naeris");
  await expect(modal).toContainText("Queen of Glass");
  await expect(modal).toContainText("Your party · Attack up");
  await expect(modal.locator(".rnPrize .gearArt")).toHaveCSS(
    "background-image",
    /heirlooms.webp/,
  );
  if (process.env.REVIEW) {
    await page.waitForTimeout(1100);
    await page.screenshot({ path: ".cache/realm-boss.jpg" });
  }
  await modal.locator(".rnPrize").click();
  await expect(modal.locator('canvas[data-model="heirloom-17"]')).toBeVisible({
    timeout: 15000,
  });
  await modal.locator(".rnPrize").click();
  await click(/^Fight$/);
  await expect(page.locator(".arena")).toBeVisible();
  await playOut(page);
  const loot = page.getByLabel("Battle loot");
  await expect(loot).toContainText("Queen of Glass");
  await expect(loot).toContainText("Campaign heirloom");
  await expect(loot.locator(".gearArt")).toHaveCSS(
    "background-image",
    /heirlooms.webp/,
  );
  if (process.env.REVIEW)
    await page.screenshot({ path: ".cache/realm-reward.jpg" });
  await loot.getByRole("button", { name: "Inspect in 3D" }).click();
  await expect(loot.locator('canvas[data-model="heirloom-17"]')).toBeVisible({
    timeout: 15000,
  });
  await click(/Return to map/);
  await page.reload();
  await click(/^Continue ·/);
  await click(/Reputation ·/);
  await expect(modal).toContainText("The Glass Apiary");
  await page
    .locator(".rnRail")
    .getByRole("button", { name: /The Glass Apiary/ })
    .click();
  await expect(modal).toContainText("Completed · The Glass Apiary");
  expect(errors).toEqual([]);
});
