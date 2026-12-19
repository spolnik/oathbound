import { test, expect, type Page } from "@playwright/test";
import { playOut } from "./battle";
import { campaign, production } from "../src/kingdom/realms";
import { emptyBook, startWorld, requiredWins } from "../src/kingdom/world";
import { makeGear, weaponFor } from "../src/game";

function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: typeof name === "string" });
}
async function begin(page: Page, i: number) {
  await page
    .locator(".realmGrid article")
    .nth(i)
    .getByRole("button", { name: "Begin" })
    .click();
  await button(page, "Raise the banner").click();
  await expect(
    page.locator(".atlasStage canvas[data-terrain=ready]"),
  ).toBeVisible({ timeout: 10000 });
}
test("Kingdoms saves a company, pending encounter and spoils apart from Adventure", async ({
  page,
}) => {
  test.setTimeout(80000);
  page.setDefaultTimeout(7500);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (name: string | RegExp) => button(page, name).click();
  await page.goto("/");
  await click("Kingdoms");
  await begin(page, 0);
  await click("Castle");
  await page
    .locator(".construction button")
    .filter({ hasText: "Town hall" })
    .click();
  await expect(page.locator(".keepVista")).toContainText("Ready day 3");
  await click("Map");
  await click(/^Gold mine · Middle Vale/);
  await click("Capture Gold mine");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 2");
  await expect(page.getByLabel("Gold 425")).toBeVisible();
  await click("Choose party");
  await click("Select Rowan");
  await click(/Make leader/);
  await click("Save party");
  await click("End turn");
  await expect(page.locator(".warTime")).toContainText("Day 3");
  await click(/^Sawmill · Upper Reach/);
  await click("Capture Sawmill");
  await click("End turn");
  await click(/^Ruins · North Reach/);
  await click("Fight for Ruins");
  await expect(page.locator(".arena")).toBeVisible();
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Victory");
  await click("Return to map");
  await expect(page.locator(".warGoals")).toContainText("1/16");
  await click("Campaigns");
  await begin(page, 1);
  await expect(page.getByLabel("Gold 500")).toBeVisible();
  await click("Campaigns");
  await click("Main menu");
  await expect(button(page, "Continue")).toHaveCount(0);
  await page.reload();
  await click("Kingdoms");
  await click("Resume · Day 4");
  await expect(page.locator(".warGoals")).toContainText("1/16");
  await expect(page.locator(".warParty .faces button").first()).toHaveAttribute(
    "title",
    "Rowan",
  );
  await click("Knights");
  await click("Gear");
  await click("Forge");
  await click(/Craft ·/);
  await expect(page.getByRole("dialog", { name: "Forge" })).toContainText(
    "Crafted",
  );
  expect(errors).toEqual([]);
});

test("Kingdoms opens all six realms at phone width, with working map controls", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await button(page, "Kingdoms").click();
  for (const [i, c] of campaign.entries()) {
    await begin(page, i);
    await expect(page.locator(".destination h2")).toHaveText(c.homeland);
    await button(page, "Zoom in").click();
    await button(page, "Find enemy capital").click();
    await expect(page.locator(".destination h2")).toHaveText(c.citadel);
    await expect(button(page, "Siege locked")).toBeDisabled();
    await button(page, "Center company").click();
    await button(page, "End turn").click();
    await expect(page.locator(".warTime")).toContainText("Day 2");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await button(page, "Campaigns").click();
  }
  await expect(button(page, "Resume · Day 2")).toHaveCount(campaign.length);
});

test("Kingdoms keeps a victory and unlocks Veteran after a two-part siege", async ({
  page,
}) => {
  test.setTimeout(80000);
  const book = emptyBook();
  const w = startWorld(0);
  const p = w.sides[0];
  p.position = 25;
  p.seen = w.map.map((_, i) => i);
  p.seals = [10, 28];
  p.wins = requiredWins(w);
  for (const v of w.map) if (production[v.kind]) v.owner = 0;
  p.save.xp.fill(2900);
  p.save.gear = p.save.team.flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5, weaponFor(owner)),
      owner,
      plus: 16,
    })),
  );
  book.games[0] = w;
  await page.goto("/");
  await expect(button(page, "Kingdoms")).toBeVisible();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "kingdoms-v1");
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, book);
  const click = (name: string) => button(page, name).click();
  await click("Kingdoms");
  await click("Resume · Day 1");
  await click("Find enemy capital");
  await click("Begin siege");
  await playOut(page);
  await click("Face the defending army");
  await playOut(page);
  await click("End campaign");
  await expect(page.locator(".warEnd")).toContainText("Kingdom won");
  await click("Campaigns");
  await click("Main menu");
  await page.reload();
  await click("Kingdoms");
  await expect(page.locator(".honours")).toContainText("Conqueror");
  await click("Play again");
  await page.getByLabel(/Veteran/).check();
  await click("Replace campaign");
  await expect(page.locator(".warGoals")).toContainText("0/20");
  await expect(page.getByLabel("Gold 500")).toBeVisible();
});
