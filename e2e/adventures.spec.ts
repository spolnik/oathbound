import { test, expect, type Page } from "@playwright/test";
import { playOut } from "./battle";
import { adventures } from "../src/kingdom/adventures";
import { embark, storeSortie } from "../src/kingdom/sorties";
import { emptyBook } from "../src/kingdom/world";
const click = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).click();
async function open(page: Page) {
  await click(page, "Kingdoms");
  await click(page, "Short adventures");
}
test("a borrowed company can reload a committed road, camp, finish a story and read it again", async ({
  page,
}) => {
  test.setTimeout(120000);
  const t = adventures[0];
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Kingdoms", exact: true }),
  ).toBeVisible();
  await page.evaluate(
    async (data) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("oathbound");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction("game", "readwrite");
      tx.objectStore("game").put({ data, revision: 1 }, "kingdoms-v2");
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    },
    storeSortie(emptyBook(), embark(t, t.captains[0], false, 313716)),
  );
  await open(page);
  await click(page, /Continue · Battle 1/);
  await click(page, "Begin battle");
  await expect(page.locator(".arena")).toBeVisible();
  await page.reload();
  await open(page);
  await expect(page.getByText(/Battle underway/)).toBeVisible();
  await click(page, /Continue · Battle 1/);
  await playOut(page);
  await click(page, "Continue journey");
  await expect(page.locator(".taleGifts")).toContainText("Ferrymen");
  await click(page, "Wild orchard");
  await expect(page.locator(".taleOrders")).toContainText("Charcoal burners");
  await click(page, "Begin battle");
  await playOut(page);
  await click(page, "Close results");
  await click(page, "Camp · Full heal");
  await expect(page.getByRole("button", { name: "Camp used" })).toBeDisabled();
  await click(page, "Begin battle");
  await playOut(page);
  await click(page, "Read the ending");
  await expect(page.getByText(t.endings[1])).toBeVisible();
  await expect(page.getByRole("img", { name: "2 of 3 seals" })).toBeVisible();
  await click(page, "Return to adventures");
  await page.reload();
  await open(page);
  await expect(page.getByText(/1 win · 1\/2 endings/)).toBeVisible();
  await click(page, "Wild orchard");
  await expect(page.getByText(t.endings[1])).toBeVisible();
});
test("small screens can browse every realm and resume a second captain without overwriting the ride", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await open(page);
  const fits = async () =>
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
  for (const t of adventures) {
    await page.locator(".taleList button").nth(t.chapter).click();
    await expect(page.getByRole("heading", { name: t.title })).toBeVisible();
    await fits();
  }
  await click(page, /Rhaz/);
  await click(page, /Iron oath/);
  await click(page, "Ride out");
  await click(page, "Flanks");
  await click(page, "Razor ridge");
  await expect(page.getByRole("button", { name: "No camp" })).toBeDisabled();
  await fits();
  await click(page, "Short adventures");
  await click(page, "Start over");
  await click(page, "Cancel");
  await click(page, "Kingdoms");
  await click(page, "Short adventures");
  await expect(page.locator(".taleCaptain")).toContainText("Rhaz");
  await click(page, /Continue · Battle 1/);
  await expect(page.getByRole("button", { name: "Flanks" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
