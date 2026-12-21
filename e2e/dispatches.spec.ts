import { test, expect, type Page } from "@playwright/test";
import { emptyBook } from "../src/kingdom/world";
import { newCampaign } from "../src/kingdom/grandKingdoms";
import { crisisDawn, crises } from "../src/kingdom/crises";
import { xpAtLevel } from "../src/game";
import { playOut } from "./battle";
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

for (const width of [1440, 390])
  test("Royal dispatch at " + width, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.setViewportSize({ width, height: 890 });
    const w = newCampaign(0, "grand", false, "Heron"),
      book = emptyBook();
    w.day = 4;
    crisisDawn(w);
    const e = w.crises![0];
    e.kind = width === 390 ? 1 : 0;
    for (const id of w.sides[0].save.team)
      w.sides[0].save.xp[id] = xpAtLevel(w.sides[0].save, 40);
    w.sides[0].wood = 10;
    book.games[0] = w;
    book.last = 0;
    await seedWorld(page, book);
    await page.reload();
    const click = (name: RegExp) =>
      page.getByRole("button", { name }).click({ timeout: 8000 });
    await click(/^Continue ·/);
    const btn = page.locator(".newsRibbon");
    await expect(btn).toContainText(crises[e.kind].title);
    await btn.click();
    const modal = page.getByRole("dialog", { name: "War chronicle" });
    await expect(modal).toContainText("Decide by day 9");
    await expect(modal.locator(".newsChoices button")).toHaveCount(3);
    await page.waitForTimeout(650);
    await page.screenshot({ path: ".cache/dispatch" + width + ".jpg" });
    expect(
      await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThan(3);
    if (width === 390) await click(/Light a false beacon/);
    else {
      await click(/Hold the barricade/);
      await expect(page.locator(".arena")).toBeVisible({ timeout: 15000 });
      await playOut(page);
      await expect(page.locator(".result")).toContainText("Victory");
      await click(/Return to map/);
    }
    await page.reload();
    await click(/^Continue ·/);
    await expect(btn).toContainText("Decided");
    await btn.click();
    await expect(modal).toContainText(
      width === 390 ? "Light a false beacon" : "Won",
    );
    await click(/Show on map/);
    await expect(page.locator(".dispatchMark")).toBeVisible();
    expect(errors).toEqual([]);
  });
