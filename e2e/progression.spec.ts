import { playOut } from "./battle";
import { test, expect } from "@playwright/test";
test.setTimeout(90000);
import { fresh, heroes } from "../src/game";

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
    await playOut(page);
    await expect(page.locator(".xpReport strong")).toHaveText(
      Array(4).fill("+10 XP"),
    );
    await click("Next floor");
    await click("Floor 1");
    await expect(page.locator(".rewards")).toContainText("+3.5 XP per knight");
    await expect(page.locator("header").getByTitle("Gems")).toHaveText("1,300");
    await click("Dungeons");
    await click("Dragon’s Lair");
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
    // Make the four-stack HUD assertion reproducible. A random resistance
    // roll can legitimately prevent one of the four debuffs.
    if (width === 1366)
      await page.evaluate(() => {
        const original = Math.random;
        Math.random = () => 0.5;
        window.addEventListener(
          "restore-rolls",
          () => {
            Math.random = original;
          },
          { once: true },
        );
      });
    await click("Begin battle");
    await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
      timeout: 15000,
    });
    await expect(page.getByLabel("3D battlefield")).toBeVisible();
    await click("Pause");
    await capture("battle");
    if (width === 1366) {
      await click("Play");
      await expect(page.locator(".waveProgress")).toHaveAttribute(
        "data-wave",
        "3",
        { timeout: 30000 },
      );
      await click("4×");
      await expect(page.locator(".log h2")).toContainText("Furnace breath", {
        timeout: 15000,
      });
      // Guard damage already counts toward the total. Wait for breath to hit.
      await expect(page.locator(".fighter .burn")).toHaveCount(4);
      await click("Pause");
      await expect(page.locator(".liveTotals b").last()).not.toHaveText("0");
      await expect(page.locator(".unitHud .burn")).toHaveText([
        "2",
        "2",
        "2",
        "2",
      ]);
      await expect(page.locator(".unitHud.dragon")).toBeVisible();
      await expect(page.locator(".unitHud.hostile:visible")).toHaveCount(1);
      await capture("breath");
      // Resize while paused, with the same four debuffs.
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.locator(".unitHud:visible")).toHaveCount(5);
      await capture("breath-mobile");
      await page.evaluate(() =>
        window.dispatchEvent(new Event("restore-rolls")),
      );
      await click("Switch camera angle");
      await capture("breath-diagonal-mobile");
      await page.setViewportSize({ width, height: 768 });
      await expect(page.getByLabel("3D battlefield")).toBeVisible();
    }
    await playOut(page);
    await expect(page.locator(".xpReport strong")).toHaveText(
      Array(4).fill("+10 XP"),
    );
    await capture("dragonRewards");
    await page.getByText("View in Knights").click();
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
    await playOut(page);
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
  old.cleared = 29;
  old.xp.fill(2010);
  old.roster = [...heroes];
  old.gear = old.team.flatMap((owner) =>
    [2, 0, 1, 1, 2, 3].map((main, slot) => ({
      id: owner + "-" + slot,
      owner,
      slot,
      main,
      set: [2, 2, 1, 1, 0, 0][slot],
      plus: 16,
      tier: 6,
      rank: 4,
      subs: [],
    })),
  );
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
  await expect(page.getByText("Basalt Citadel")).toBeVisible();
  await click("Begin battle");
  await expect(page.getByText("Preparing battlefield…")).toHaveCount(0, {
    timeout: 15000,
  });
  await expect(page.getByLabel("3D battlefield")).toBeVisible();
  await click("Pause");
  await page.screenshot({ path: info.outputPath("mardok.png") });
  await playOut(page);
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

test("tower rises from the first floor to the summit with a party on every landing", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByText("New game", { exact: true }).click();
  await page.getByText("Tower", { exact: true }).click();
  const floors = page.locator(".towerFloors");
  await expect(floors.getByRole("button")).toHaveCount(100);
  await expect(floors.locator(".sentries .face")).toHaveCount(390);
  await expect(floors.locator(".guardian")).toHaveCount(10);
  const current = page.getByRole("button", { name: "Floor 1", exact: true });
  await expect(current).toBeInViewport();
  await page.getByLabel("Floor range").selectOption("9");
  const summit = page.getByRole("button", { name: "Floor 100", exact: true });
  await summit.click();
  await expect(summit).toBeInViewport();
  await expect(summit).toContainText("Boss");
  await expect(page.getByText("Clear Floor 99 first")).toBeDisabled();
  await page.screenshot({
    path: info.outputPath("summit.png"),
    animations: "disabled",
  });
  await page.getByRole("button", { name: /Current floor/ }).click();
  await expect(current).toBeInViewport();
  await expect(page.getByText("Begin battle")).toBeEnabled();
});
