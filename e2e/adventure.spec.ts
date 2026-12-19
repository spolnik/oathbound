import { test, expect, type Page } from "@playwright/test";
import { fresh, makeGear } from "../src/game";
import { playOut } from "./battle";

async function setup(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const s = fresh();
  s.gold = 20000;
  s.ore = 400;
  s.xp.fill(2900);
  s.gear = s.team.slice(1).flatMap((owner) =>
    [2, 2, 1, 1, 3, 3, 1].map((set, slot) => ({
      ...makeGear(slot, set, 6, 5),
      plus: 16,
      owner,
      main: set,
      subs: [],
    })),
  );
  await page.goto("/");
  await page.getByText("New game", { exact: true }).waitFor();
  await page.evaluate(async (data) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open("oathbound");
      req.onsuccess = () => resolve(req.result);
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
for (const width of [390, 1366])
  test("party, forge and wearable gear at " + width, async ({ page }, info) => {
    page.setDefaultTimeout(7500);
    test.setTimeout(80000);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 768 });
    const errors = await setup(page);
    const click = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    await click("Choose party");
    await click("Select Rowan");
    await click(/Make leader/);
    await expect(page.locator(".command")).toContainText("Rowan · +6 crit");
    await click("Save party");
    await click("Knights");
    await click("Mastery");
    await click(/Keen edge/);
    await expect(page.locator(".mastery")).toContainText("5 / 6");
    await click("Armory");
    await click("Forge");
    const dialog = page.getByRole("dialog", { name: "Forge" });
    await dialog
      .getByRole("combobox", { name: "Set", exact: true })
      .selectOption("11");
    await dialog
      .getByRole("combobox", { name: "Slot", exact: true })
      .selectOption("6");
    await dialog.getByLabel("Quality").selectOption("3");
    await click(/Craft ·/);
    await expect(dialog).toContainText("Crafted Bloodmoon Weapon");
    await click(/Reroll ·/);
    await expect(dialog).toContainText("Rerolled");
    await page.screenshot({ path: info.outputPath("smith.png") });
    await click("Close workshop");
    await click(/^Equip · Aldric/);
    await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
      "data-gear",
      "6",
      { timeout: 12000 },
    );
    await click("Loadouts");
    await click(/Save loadout A/);
    await click("Close workshop");
    await click(/^Unequip · Aldric/);
    await click("Loadouts");
    await click("Equip loadout A");
    await click("Close workshop");
    await click("Forge");
    await dialog
      .getByRole("combobox", { name: "Slot", exact: true })
      .selectOption("0");
    await click(/Craft ·/);
    await click("Close workshop");
    await click(/^Equip · Aldric/);
    await expect(page.locator(".fullKnight canvas")).toHaveAttribute(
      "data-gear",
      "0,6",
    );
    await page.locator(".fullKnight").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath("fitted.png") });
    await click("Gallery");
    await click("Previous character");
    await click("3D model");
    await expect(page.locator("canvas")).toHaveAttribute("data-gear", "0,6");
    await page.reload();
    await click("Continue");
    await click("Armory");
    await expect(page.locator(".slot .gearTile:not(.vacant)")).toHaveCount(7);
    await click("Knights");
    await click("Mastery");
    await expect(page.locator(".mastery")).toContainText("6 / 6");
    await click("Armory");
    await click("Forge");
    await dialog.getByLabel("Quality").selectOption("0");
    await click(/Craft ·/);
    await click(/^Dismantle/);
    await click(/^Confirm dismantle/);
    await expect(dialog).toContainText("Dismantled");
    expect(errors).toEqual([]);
  });
for (const [i, title] of [
  "Frozen Cathedral",
  "Necropolis",
  "Ancient Forge",
].entries())
  test(title + " boss, telegraph and spoils", async ({ page }, info) => {
    test.setTimeout(70000);
    const errors = await setup(page);
    const button = (name: string | RegExp) =>
      page
        .getByRole("button", { name, exact: typeof name === "string" })
        .first();
    await button("Dungeons").click();
    await button(new RegExp(title)).click();
    await button("Begin battle").click();
    await expect(page.locator(".field canvas")).toHaveAttribute(
      "data-arena",
      ["cathedral", "necropolis", "forge"][i],
      { timeout: 15000 },
    );
    const waves = page.locator(".waveProgress");
    await expect(waves).toContainText("Wave 1");
    await expect(page.locator(".enemy .fighter")).toHaveCount(4);
    const speed = page.getByTitle("Battle speed");
    await speed.click();
    await speed.click();
    const field = page.locator(".field canvas");
    await expect(field).toHaveAttribute("data-wave", "2", { timeout: 15000 });
    await expect(page.locator(".enemy .fighter")).toHaveCount(4);
    await expect(field).toHaveAttribute("data-wave", "3", { timeout: 15000 });
    await speed.click();
    await expect(waves).toContainText("Phase");
    await expect(page.locator(".enemy .fighter")).toHaveCount(i === 1 ? 3 : 1);
    await expect(page.locator(".unitHud").first()).toBeVisible();
    await page.screenshot({ path: info.outputPath("dungeon.png") });
    await playOut(page);
    await expect(page.locator(".result")).toContainText("Victory");
    await expect(page.locator(".prize")).toContainText(
      (i === 2 ? 5 : 1) + " ore",
    );
    await button("Next depth").click();
    await expect(button("Depth 2")).toHaveAttribute("aria-pressed", "true");
    expect(errors).toEqual([]);
  });
test("twelve crossings, resume, blessing choices and permanent rewards", async ({
  page,
}, info) => {
  test.setTimeout(240000);
  const errors = await setup(page);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: typeof name === "string" }).first();
  await button("Expedition").click();
  await button("Start expedition").click();
  for (let n = 1; n <= 12; n++) {
    await expect(page.locator(".caravan")).toContainText(
      "Crossing " + n + " / 12",
    );
    if (n % 3 === 2) {
      await page.locator(".crossing.here button.reachable").nth(1).click();
      await page
        .locator(
          ".waypoint .secondary:not(:disabled), .waypoint .blessing:not(:disabled), .waypoint .link",
        )
        .first()
        .click();
      continue;
    }
    await button("Begin battle").click();
    await playOut(page);
    await expect(page.locator(".result")).toContainText("Victory");
    if (n === 12) break;
    await button("Choose blessing").click();
    if (n === 1) {
      await page.reload();
      await button("Continue").click();
      await button("Expedition").click();
      await page.screenshot({ path: info.outputPath("choice.png") });
    }
    const choices = page.locator(".blessing");
    await expect(choices.first()).toBeVisible();
    const best = choices.filter({
      hasText: /Red Chalice|Oathkeeper|Gale|First Light|Eagle Eye|Phoenix/,
    });
    await ((await best.count()) ? best : choices).first().click();
  }
  await expect(page.locator(".result")).toContainText("Expedition complete");
  await button("Return home").click();
  await expect(page.locator(".voyageIntro")).toContainText("1 complete");
  await expect(page.locator(".resources")).toContainText("1,700");
  expect(errors).toEqual([]);
});
test("the three sovereigns have a rig, a stance and both local voice lines", async ({
  page,
}, info) => {
  test.setTimeout(80000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  await page.goto("/");
  await button("Gallery").click();
  await button("Chapter V · Monsters").click();
  for (const [i, name] of [
    "Ice Queen",
    "Lich Emperor",
    "Magma Titan",
  ].entries()) {
    await page.getByLabel("Search gallery").fill(name);
    await expect(page.locator(".bioHeader")).toContainText(name);
    if (i === 0) {
      await button("3D model").click();
      await button("Battle stance").click();
    }
    const model = page.locator(".showcase canvas");
    await expect(model).toHaveAttribute("data-model", "blender");
    await expect(model).toHaveAttribute("data-stance", "true");
    await model.screenshot({ path: info.outputPath(name + ".png") });
    for (const take of [0, 1]) {
      const loaded = page.waitForResponse((r) =>
        r.url().endsWith("/voices/" + (i + 65) + "-" + take + ".mp3"),
      );
      await button("Battle cry").click();
      expect((await loaded).ok()).toBe(true);
      await expect(model).toHaveAttribute("data-performing", "true");
      await page.waitForTimeout(800);
      await model.screenshot({
        path: info.outputPath(name + "-" + take + ".png"),
      });
      await expect(model).not.toHaveAttribute("data-performing", "true");
    }
  }
  expect(errors).toEqual([]);
});
