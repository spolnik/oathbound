import { test, expect } from "@playwright/test";
import { fresh } from "../src/game";
import { playOut } from "./battle";

test("the two new characters use their Blender models and distinct gallery pages", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name: RegExp | string) => page.getByRole("button", { name });
  await button("Gallery").click();
  await button(/^Mythical/).click();
  await expect(button(/Flamus Mythical/)).toBeVisible();
  await button("3D model").click();
  await expect(page.locator("canvas")).toHaveAttribute("data-model", "blender");
  await button("Skills").click();
  await expect(page.getByText("Heart of the forge")).toBeVisible();
  await button(/^Enemies/).click();
  await button(/Malrec Legendary/).click();
  await expect(page.locator("canvas")).toHaveAttribute("data-model", "blender");
  await expect(page.getByText("Midnight covenant")).toBeVisible();
  await expect(
    page.getByText("First encounter", { exact: false }),
  ).toContainText("Last Ascent");
});

test("Tower shows an actual loading screen, then closes results without advancing selection", async ({
  page,
}) => {
  test.setTimeout(65000);
  await page.goto("/");
  const button = (name: RegExp | string) => page.getByRole("button", { name });
  await button("New game").click();
  await button(/^Tower$/).click();
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/knights/*.glb", async (route) => {
    await wait;
    await route.continue();
  });
  await button(/Begin battle/).click();
  await expect(page.getByText("Preparing battlefield…")).toBeVisible();
  await expect(page.locator(".battleMatchup .face")).toHaveCount(8);
  release();
  await expect(page.locator(".battleLoading")).toHaveCount(0, {
    timeout: 15000,
  });
  await playOut(page);
  await button("Close battle results").click();
  await expect(page.locator(".result")).toHaveCount(0);
  await expect(button(/^Floor 1$/)).toHaveAttribute("aria-pressed", "true");
});

test("Flamus lands on the guaranteed summon and remains on the roster after reloading", async ({
  page,
}) => {
  test.setTimeout(45000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const button = (name: RegExp | string) => page.getByRole("button", { name });
  await button("New game").waitFor();
  await page.evaluate(
    async (data) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open("oathbound");
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const tx = db.transaction("game", "readwrite");
      tx.objectStore("game").put({ data, revision: 1 }, "profile");
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      db.close();
    },
    { ...fresh(), mythical: 999, epic: 19 },
  );
  await page.reload();
  await button("Continue").click();
  await button(/^Summon$/).click();
  await expect(page.getByText("Free preview")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".pity h3")).toContainText("Epic+ in 1 ·");
  await expect(page.locator(".mythicPity")).toContainText("within 1 summon");
  await button(/Summon ×1 100/).click();
  await expect(page.locator(".arrivalNames h2")).toHaveText("Flamus", {
    timeout: 15000,
  });
  await expect(page.locator(".reveal b")).toHaveText("Flamus", {
    timeout: 15000,
  });
  await expect(page.locator(".pity h3")).toContainText("Epic+ in 20 ·");
  await expect(page.locator(".mythicPity")).toContainText(
    "within 1000 summons",
  );
  await page.reload();
  await button("Continue").click();
  await button(/^Knights$/).click();
  await button(/^Flamus Ranger/).click();
  await expect(page.getByRole("heading", { name: "Flamus" })).toBeVisible();
  expect(errors).toEqual([]);
});
test("view odds and inspect a knight without repeating the draw", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).first();
  await button("New game").click();
  await button("Summon").click();
  await button("Odds & rules").click();
  await expect(page.getByRole("dialog")).toContainText("0.01%");
  await expect(page.getByRole("dialog")).toContainText("20 summons");
  await button("Close odds").click();
  await button(/Summon ×10/).click();
  const card = page.locator(".oathCard").first();
  const name = await card.locator("b").innerText();
  await card.click();
  await expect(page.getByRole("dialog")).toContainText(name);
  await button("View knight").click();
  await expect(page.locator(".identity")).toContainText(name);
  await expect(page.locator("header").getByTitle("Gems")).toHaveText("200");
});
