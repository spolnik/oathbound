import { test, expect, type Page } from "@playwright/test";
import { playOut } from "./battle";
import { gems } from "../src/modes";
import { fresh, xpAtLevel, type Save } from "../src/game";

async function start(page: Page, s: Save) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  await page.goto("/");
  await page.getByText("New game", { exact: true }).waitFor();
  await page.evaluate(async (data) => {
    localStorage.setItem("oathbound.autoBattle", "off");
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("oathbound");
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 1 }, "profile");
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, s);
  await page.reload();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  return errors;
}
for (const width of [1366, 390])
  test(
    "Save the Highcastle plan and lead the assault at " + width,
    async ({ page }) => {
      test.setTimeout(80000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 818 });
      const save = fresh();
      save.cleared = 4;
      save.xp.fill(xpAtLevel(save, 17));
      const errors = await start(page, save);
      const plan = page.getByRole("dialog", { name: "Battle plan" });
      await page.locator(".inspectPlan").click();
      await expect(plan).toContainText("Highcastle");
      await plan.getByRole("button", { name: /Catapult/ }).click();
      await plan.getByRole("button", { name: /Rowan/ }).click();
      await plan.getByRole("button", { name: /C3/ }).click();
      await expect(
        plan.getByRole("button", { name: /C3 · Rowan/ }),
      ).toBeVisible();
      expect(
        await plan.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1);
      await page.screenshot({ path: ".cache/assault-" + width + ".jpg" });
      await plan.getByText("Save battle plan").click();
      await expect(page.locator(".inspectPlan")).toContainText("Catapult");
      await page.reload();
      await page.getByRole("button", { name: "Continue", exact: true }).click();
      await page.locator(".inspectPlan").click();
      await expect(
        plan.getByRole("button", { name: /C3 · Rowan/ }),
      ).toBeVisible();
      await expect(
        plan.getByRole("button", { name: /Catapult/ }),
      ).toHaveAttribute("aria-pressed", "true");
      await page.keyboard.press("Escape");
      await page.getByText("Begin battle", { exact: true }).click();
      await expect(page.locator(".arena.inVault")).toBeVisible();
      await expect(page.locator(".field canvas")).toHaveAttribute(
        "data-arena",
        "causeway",
        { timeout: 20000 },
      );
      await expect(page.locator(".battleLoading")).toHaveCount(0, {
        timeout: 15000,
      });
      await page.screenshot({ path: ".cache/assault-board-" + width + ".jpg" });
      expect(errors).toEqual([]);
    },
  );

test("Hard Tower opens six separate enemy positions and the Tide rune", async ({
  page,
}) => {
  const s = fresh();
  s.tower = 100;
  s.towerHard = true;
  s.xp.fill(2900);
  const errors = await start(page, s);
  await page.getByRole("button", { name: "Tower", exact: true }).click();
  await page.locator(".inspectPlan").click();
  const plan = page.locator(".adventureTable");
  await expect(plan.locator("[data-side=enemy]")).toHaveCount(6);
  await expect(plan).toContainText("Tide rune");
  await page.screenshot({ path: ".cache/board-tower.jpg" });
  await plan.getByText("Save battle plan").click();
  await page.getByText("Begin battle", { exact: true }).click();
  await expect(page.locator(".arena.sixFoes.inVault")).toBeVisible();
  await expect(page.locator(".arena .runeOrder")).toContainText("Hold B4");
  await expect(page.locator(".battleLoading")).toHaveCount(0, {
    timeout: 16000,
  });
  expect(errors).toEqual([]);
});
test("Inspect each route, its separate boss room and the shifted Forge forecast", async ({
  page,
}) => {
  const s = fresh();
  const errors = await start(page, s);
  const btn = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).first();
  await btn("Dungeons").click();
  for (const name of [
    "Frozen Cathedral",
    "Necropolis",
    "Ancient Forge",
    "Dragon’s Lair",
  ]) {
    await btn(new RegExp(name)).click();
    await page.locator(".inspectPlan").click();
    const modal = page.locator(".adventureTable");
    await expect(modal.locator("[data-side=enemy]")).toHaveCount(4);
    await modal.getByText("Wave 2").click();
    await expect(modal.locator("[data-side=enemy]")).toHaveCount(4);
    await modal.getByText("Boss", { exact: true }).click();
    await expect(modal.locator("[data-side=enemy]")).toHaveCount(
      name === "Necropolis" ? 3 : 1,
    );
    await expect(modal.locator("[data-kind=danger]").first()).toBeVisible();
    if (name === "Ancient Forge") {
      await modal.getByText("Shield wall", { exact: true }).click();
      await page.screenshot({ path: ".cache/board-forge.jpg" });
    }
    await modal.getByText("Save battle plan").click();
  }
  expect(errors).toEqual([]);
});

test("Claim a rune manually, finish on Auto and retry without a duplicate first clear", async ({
  page,
}) => {
  test.setTimeout(110000);
  const s = fresh();
  s.xp.fill(1000);
  const errors = await start(page, s);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).first();
  await button("Tower").click();
  await button("Begin battle").click();
  const arena = page.locator(".arena");
  await expect(arena.locator(".runeOrder")).toBeVisible({ timeout: 15000 });
  await arena
    .getByRole("button", { name: /Move .* to rune B4/ })
    .click({ timeout: 18000 });
  await expect(button("Moved")).toBeVisible();
  await arena.getByRole("switch", { name: "Auto battle" }).click();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Victory");
  await button("Fight again").click();
  await expect(arena.locator(".runeOrder")).toBeVisible();
  await playOut(page);
  await expect(page.locator(".result")).toContainText("Victory");
  await button("Close battle results").click();
  await page.reload();
  await button("Continue").click();
  await button("Tower").click();
  await expect(page.locator(".stageTitle")).toContainText("Floor 2");
  const saved = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("oathbound");
      r.onsuccess = () => resolve(r.result);
    });
    const slot = db.transaction("game").objectStore("game").get("profile");
    const save = await new Promise<{ tower: number; shards: number }>(
      (resolve) => (slot.onsuccess = () => resolve(slot.result.data)),
    );
    db.close();
    return save;
  });
  expect(saved.tower).toBe(1);
  expect(saved.shards).toBe(s.shards + gems(0, true) + gems(0, false));
  expect(errors).toEqual([]);
});
