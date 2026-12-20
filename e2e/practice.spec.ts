import { test, expect, type Page } from "@playwright/test";
import { fresh } from "../src/game";
import { emptyBook, startWorld } from "../src/kingdom/world";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
async function snapshot(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("oathbound");
      r.onsuccess = () => resolve(r.result);
    });
    const read = db.transaction("game").objectStore("game").getAll();
    const data = await new Promise((resolve) => {
      read.onsuccess = () => resolve(read.result);
    });
    db.close();
    return data;
  });
}
test("Title practice plays the real ceremony and opens the drawn knight without creating a save", async ({
  page,
}) => {
  test.setTimeout(50000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByText("Try summoning")).toBeVisible();
  const original = await snapshot(page);
  await page.screenshot({ path: ".cache/try-menu.jpg" });
  await click(page, "Try summoning");
  await expect(page.getByText("Lighting the braziers…")).toHaveCount(0, {
    timeout: 15000,
  });
  await page.screenshot({ path: ".cache/try-hall.jpg" });
  await click(page, "Summon ×1");
  await expect(page.locator(".arrivalNames h2")).toBeVisible({
    timeout: 15000,
  });
  await expect(page.locator(".swornText b")).toBeVisible({ timeout: 15000 });
  const name = await page.locator(".swornText b").textContent();
  if (!name) throw Error("Missing summoned knight");
  await click(page, "View knight");
  await expect(page.locator(".bioHeader h2")).toHaveText(name);
  await click(page, "Back to summoning");
  await expect(page.locator(".swornText b")).toHaveText(name);
  await click(page, "Replay");
  await click(page, "Skip");
  await click(page, "Main menu");
  expect(await snapshot(page)).toEqual(original);
  expect(errors).toEqual([]);
});
test("Mobile practice allows unlimited ten-pulls, preserves real profiles and resets on exit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByText("Try summoning")).toBeVisible();
  const book = emptyBook();
  book.games[0] = startWorld(0);
  await page.evaluate(
    async ({ book, profile }) => {
      const db = await new Promise<IDBDatabase>((resolve) => {
        const r = indexedDB.open("oathbound");
        r.onsuccess = () => resolve(r.result);
      });
      const tx = db.transaction("game", "readwrite");
      tx.objectStore("game").put({ data: profile, revision: 1 }, "profile");
      tx.objectStore("game").put({ data: book, revision: 1 }, "kingdoms-v2");
      await new Promise<void>((resolve) => {
        tx.oncomplete = () => resolve();
      });
      db.close();
    },
    { book, profile: { ...fresh(), shards: 0, mythical: 999 } },
  );
  await page.reload();
  await expect(page.getByText(/Continue · The King/i)).toBeVisible();
  const before = await snapshot(page);
  await page.screenshot({ path: ".cache/try-phone-menu.jpg" });
  await click(page, "Try summoning");
  await expect(page.locator(".mythicPity")).toContainText("1000 summons");
  await expect(page.locator(".pity h3")).toContainText("Epic+ in 10");
  let rarest = 0;
  for (let i = 0; i < 3; i++) {
    await click(page, "Summon ×10");
    rarest += await page.locator(".oathCard.r4,.oathCard.r5").count();
  }
  await expect(page.locator(".oathCard")).toHaveCount(10);
  expect(rarest).toBeGreaterThan(0);
  await page.screenshot({ path: ".cache/try-phone.jpg", fullPage: true });
  await page.locator(".oathCard").first().click();
  await click(page, "View knight");
  await click(page, "Back to summoning");
  await click(page, "Close knight");
  await click(page, "Main menu");
  await click(page, "Try summoning");
  await expect(page.locator(".mythicPity")).toContainText("1000 summons");
  await expect(page.locator(".oathCard")).toHaveCount(0);
  expect(await snapshot(page)).toEqual(before);
});
