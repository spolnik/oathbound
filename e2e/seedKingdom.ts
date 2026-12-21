import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";
import { emptyBook } from "../src/kingdom/world";
export async function seedWorld(
  page: Page,
  book: ReturnType<typeof emptyBook>,
) {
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
