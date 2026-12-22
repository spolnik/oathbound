import { test, expect, type Page } from "@playwright/test";
import { seedWorld } from "./seedKingdom";
import { emptyBook, startWorld } from "../src/kingdom/world";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
async function save(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const result = await new Promise((resolve, reject) => {
      const req = db.transaction("game").objectStore("game").get("kingdoms-v2");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  });
}

for (const width of [1366, 390])
  test(
    "Practice wonders and preserve the existing campaign at " + width,
    async ({ page }) => {
      test.setTimeout(80000);
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.setViewportSize({ width, height: 844 });
      const book = emptyBook();
      book.games[0] = startWorld(0);
      book.games[0].day = 14;
      await seedWorld(page, book);
      const before = await save(page);
      expect(before).toBeTruthy();
      if (width === 390) {
        await page.goto("/#wonders");
        await page.reload();
      } else await click(page, "Wonders");
      await expect(page.locator("canvas[data-valley=ready]")).toHaveCount(1, {
        timeout: 16000,
      });
      await click(page, "Explore town memorials →");
      await page.getByRole("button", { name: /Ember Chalice/ }).click();
      await click(page, "Scaffolding");
      await expect(page.getByText(/One dawn after/)).toBeVisible();
      await click(page, "Wonders of the river →");
      expect(await save(page)).toEqual(before);
      await page.getByRole("button", { name: /World Tree/ }).click();
      await page.locator("#construction").fill("4");
      await expect(page.locator(".wonderTour")).toContainText("Day 4 of 7");
      await page.waitForTimeout(560);
      await page.screenshot({
        path: ".cache/riverTrial" + width + ".jpg",
        quality: 95,
      });
      await click(page, "Defend");
      await expect(page.locator(".wonderClock")).toContainText(
        "World Tree · 7d left",
      );
      await expect(page.locator(".wonderClock")).toContainText("Defend");
      await click(page, "End turn");
      await expect(page.locator(".wonderClock")).toContainText("6d left", {
        timeout: 20000,
      });
      await click(page, "Exit trial");
      await click(page, "Raid");
      await expect(page.locator(".wonderClock")).toContainText("Capture");
      await page.locator(".wonderClock").click();
      await expect(page.locator("[data-wonder=true]")).toContainText("7d", {
        timeout: 15000,
      });
      await click(page, "Realm");
      await expect(page.locator(".wonderPanel")).toContainText(
        "Cut the rival’s supply road",
      );
      await click(page, "Exit trial");
      await click(page, "Challenge the court");
      await expect(page.locator(".wonderClock")).toContainText("7d left");
      await click(page, "Realm");
      await expect(page.locator(".wonderPanel")).toContainText(
        "The Golden Hart",
      );
      await click(page, "Exit trial");
      await page
        .locator(".wonderTour aside")
        .getByRole("button", { name: /Main menu/ })
        .click();
      await expect(
        page.getByRole("button", { name: "Wonders", exact: true }),
      ).toBeVisible();
      expect(await save(page)).toEqual(before);
      expect(errors).toEqual([]);
    },
  );

test("Wonder rehearsal without 3D still supports a painted map raid", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof context>
    ) {
      if (String(args[0]).startsWith("webgl")) return null;
      return context.apply(this, args);
    } as typeof context;
  });
  await page.goto("/#wonders");
  await expect(page.locator(".tourFallback")).toContainText("painted map");
  await click(page, "Raid");
  await page.locator(".wonderClock").click();
  await expect(page.locator(".wonderMark")).toContainText("7d");
  await click(page, "Exit trial");
  expect(errors).toEqual([]);
});
