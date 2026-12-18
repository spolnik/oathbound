import { test, expect } from "@playwright/test";
import { fresh } from "../src/game";

for (const width of [1366, 390])
  test("economy and slots " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    const capture = (file: string) =>
      page.screenshot({
        path: info.outputPath(file + ".png"),
        animations: "disabled",
        fullPage: true,
      });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await click("New game");
    await expect(
      page.getByRole("button", { name: "Hard", exact: true }),
    ).toBeDisabled();
    await click("Tower");
    await page.evaluate(() => {
      const img = new Image();
      img.src = "/keep.webp";
      return img.decode();
    });
    await expect(page.locator(".rewards")).toContainText("+10 XP per knight");
    await capture("tower");
    await click("Floor 2");
    await expect(page.getByText("Clear Floor 1 first")).toBeDisabled();
    await click("Floor 1");
    await click("Begin battle");
    await click("Skip");
    await expect(page.locator(".xpReport strong")).toHaveText(
      Array(4).fill("+10 XP"),
    );
    await click("Next floor");
    await click("Floor 1");
    await expect(page.locator(".rewards")).toContainText("+3.5 XP per knight");
    await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,300");
    await click("Dragon");
    await page
      .locator(".huntArt")
      .evaluate((img: HTMLImageElement) => img.decode());
    await expect(page.locator(".rewards")).toContainText("+10 XP per knight");
    await expect(page.locator(".huntArt")).toHaveAttribute(
      "src",
      "/ashwing-gallery.png",
    );
    await capture("hunt");
    await click("3D model");
    await expect(page.locator(".huntView canvas")).toHaveAttribute(
      "data-model",
      "blender",
    );
    await capture("huntModel");
    await click("Artwork");
    await click("Begin battle");
    await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
      timeout: 15000,
    });
    await expect(page.getByLabel("3D battlefield")).toBeVisible();
    await click("Pause");
    await capture("battle");
    if (width === 1366) {
      await click("Play");
      await expect(page.locator(".log h2")).toContainText("Furnace breath", {
        timeout: 15000,
      });
      await expect(page.locator(".liveTotals b").last()).not.toHaveText("0");
      await click("Pause");
      await capture("breath");
      await expect(page.getByLabel("3D battlefield")).toBeVisible();
    }
    await click("Skip");
    await expect(page.locator(".xpReport strong")).toHaveText(
      Array(4).fill("+10 XP"),
    );
    await capture("dragonRewards");
    await page.getByText("View in armory").click();
    await click("Knights");
    await click("Train");
    await expect(page.locator(".training")).toContainText("20 / 100 XP");
    await expect(page.locator(".trainActions")).toBeInViewport();
    await capture("knights");
    await click("Settings");
    await page.getByLabel("Checkpoint name").fill("Before the pass");
    await click("Save game");
    await expect(page.getByRole("dialog").getByRole("status")).toContainText(
      "Checkpoint saved",
    );
    await click("Main menu");
    await page.getByRole("button", { name: "Continue" }).waitFor();
    await capture("title");
    await click("New game");
    await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,200");
    await click("Settings");
    await click("Main menu");
    await click("Load game");
    await capture("library");
    await page.getByRole("button", { name: /Before the pass/ }).click();
    await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,300");
    await click("Tower");
    await expect(page.getByRole("heading", { name: "Floor 2" })).toBeVisible();
    await click("Begin battle");
    await click("Skip");
    await click("Next floor");
    await click("Settings");
    await click("Main menu");
    await click("Load game");
    await page
      .getByRole("button", { name: /Checkpoint.*Before the pass/ })
      .click();
    await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,300");
    expect(errors).toEqual([]);
  });

test("original profile, difficulty unlock and shared XP survive reload", async ({
  page,
}, info) => {
  const old = fresh();
  old.cleared = 14;
  old.xp.fill(2035);
  const data = JSON.parse(JSON.stringify(old));
  for (const field of [
    "trainingXp",
    "hardCleared",
    "nightmareCleared",
    "tower",
    "dragon",
    "difficulty",
  ])
    delete data[field];
  await page.goto("/");
  await page.getByRole("button", { name: "New game" }).waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open("oathbound");
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put({ data, revision: 7 }, "profile");
    await new Promise<void>((resolve) => (tx.oncomplete = () => resolve()));
    db.close();
  }, data);
  await page.reload();
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Continue");
  await expect(page.getByText("Winter Throne")).toBeVisible();
  await click("Begin battle");
  await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
    timeout: 15000,
  });
  await expect(page.getByLabel("3D battlefield")).toBeVisible();
  await click("Pause");
  await page.screenshot({ path: info.outputPath("dread-king.png") });
  await click("Skip");
  await click("Begin Hard");
  await expect(page.getByText("Outrider Camp")).toBeVisible();
  await expect(page.getByRole("button", { name: "Nightmare" })).toBeDisabled();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click("Summon");
  await page.getByRole("button", { name: /Summon ×10/ }).click();
  await expect(page.locator(".reveal")).toHaveCount(10);
  await click("Knights");
  await page.screenshot({ path: info.outputPath("training.png") });
  await page.getByRole("button", { name: /Level up.*65 XP/ }).click();
  await expect(page.locator(".training h3")).toHaveText("Level 23");
  await page.getByRole("button", { name: /^Max.*XP/ }).click();
  const level = await page.locator(".training h3").innerText();
  await page.reload();
  await click("Continue");
  await expect(page.getByRole("button", { name: "Hard" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await click("Knights");
  await expect(page.locator(".training h3")).toHaveText(level);
});
